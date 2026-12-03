"""
MAREF Governance State Machine

10-state Gray code state machine with entropy-based governance,
single-bit transitions, and pickle-safe snapshot/restore.

Key properties:
- Each transition changes exactly ONE bit — prevents race conditions
- HALT state is terminal and absorbing (no outgoing edges)
- Entropy profile: INIT(0) → ACT(4) → HALT(0) forming a mountain curve
- force_stabilize() uses BFS to find shortest path to STABILIZE
"""

from __future__ import annotations

import fcntl
import hashlib
import json
import logging
import os
import time
import uuid
from collections.abc import Callable
from pathlib import Path
from threading import RLock
from typing import Any

from maref.governance.audit_signer import (
    AuditKeyMissingError,
    LocalHmacSigner,
    resolve_audit_signer,
)
from maref.governance import GovernanceDeniedError
from maref.governance.constants import (
    ENTROPY_LEVELS as _ENTROPY_LEVELS_INT,
)
from maref.governance.constants import (
    compute_valid_transitions as _compute_valid_transitions,
)
from maref.governance.types import (
    GovernanceState,
    StateMachineSnapshot,
    StateTransition,
)

logger = logging.getLogger(__name__)


def _default_audit_log_path() -> Path:
    """Return default audit log path.

    v0.54 G6: no longer falls back to cwd when parent is missing — that fallback
    let tests escape the MAREF_AUDIT_PATH isolation and pollute the repo root.
    """
    try:
        from maref._paths import get_governance_base

        base = get_governance_base()
    except Exception:
        base = Path(os.environ.get("MAREF_AUDIT_PATH", ".governance")).resolve()
    candidate = base / "governance_audit.jsonl"
    try:
        candidate.parent.mkdir(parents=True, exist_ok=True)
    except OSError:
        pass
    return candidate


def _actor_audit_log_path(actor: str) -> Path:
    """Return shard audit log path for a specific actor."""
    try:
        from maref._paths import get_governance_base

        base = get_governance_base()
    except Exception:
        base = Path(os.environ.get("MAREF_AUDIT_PATH", ".governance")).resolve()
    safe_actor = actor.replace("-", "_").replace("/", "_")
    shard = base / f"governance_audit_{safe_actor}.jsonl"
    return shard


def _append_record_locked(fh, record: dict[str, Any]) -> None:
    """Append a JSON record to an open file handle with POSIX advisory lock.

    Falls back to an unlocked write for non-lockable streams (e.g. stdout).
    """
    locked = False
    try:
        fcntl.flock(fh.fileno(), fcntl.LOCK_EX)
        locked = True
    except OSError:
        pass
    try:
        payload = json.dumps(record, ensure_ascii=False, default=str) + "\n"
        try:
            fh.write(payload)
        except TypeError:
            # Binary-mode handle (defensive): write encoded bytes.
            fh.write(payload.encode("utf-8"))
        fh.flush()
    finally:
        if locked:
            try:
                fcntl.flock(fh.fileno(), fcntl.LOCK_UN)
            except OSError:
                pass


def _last_chain_hash(log_path: Path) -> str:
    """Read the last non-empty record's chain_hash without scanning the full file.

    Seeks to the file tail (last 64KB, audit lines are small) and walks
    backwards to the first complete JSON line — O(1) instead of O(n).
    """
    try:
        with open(log_path, "rb") as fh:
            fh.seek(0, os.SEEK_END)
            size = fh.tell()
            if size == 0:
                return ""
            chunk_size = min(size, 65536)
            fh.seek(size - chunk_size)
            tail = fh.read(chunk_size).decode("utf-8", errors="replace")
        for line in reversed(tail.splitlines()):
            line = line.strip()
            if not line:
                continue
            try:
                prev = json.loads(line)
                # 旁路写入的无链记录（如 ipk_fsm 事件）不能作为链尾：用其 id
                # 当 previous_hash 会让下一条记录指向没有 chain_hash 的节点，
                # 验证器跳过该节点后必然报断链（历史 22 处断点根因）。
                value = prev.get("chain_hash") or ""
                if value:
                    return value
                continue
            except json.JSONDecodeError:
                # Only a line truncated at the seek boundary can fail to parse
                continue
    except OSError:
        pass
    return ""


def _last_chain_hash_from_fh(fh) -> str:
    """Read the last complete record's chain_hash from an open file handle.

    Caller must hold an exclusive lock so that ``previous_hash`` and the
    subsequent append are atomic across processes.
    """
    try:
        fh.seek(0, os.SEEK_END)
        size = fh.tell()
        if size == 0:
            return ""
        chunk_size = min(size, 65536)
        fh.seek(size - chunk_size)
        tail = fh.read(chunk_size).decode("utf-8", errors="replace")
        for line in reversed(tail.splitlines()):
            line = line.strip()
            if not line:
                continue
            try:
                prev = json.loads(line)
            except json.JSONDecodeError:
                continue
            value = prev.get("chain_hash") or ""
            if value:
                return value
    except OSError:
        pass
    return ""


def _write_hmac_missing_alert() -> None:
    """fail-closed 显式告警（G7-2）：审计 key 缺失时写 stderr + notification，禁止静默。"""
    import sys

    msg = (
        "MAREF_HMAC_SECRET_KEY not set and no .maraf_hmac_key found — "
        "governance audit write FAILED (fail-closed). Configure key or sidecar "
        "will silently lose audit capability."
    )
    print(msg, file=sys.stderr)
    try:
        # 尝试写 notification（meta_monitor 会读到并告警）
        notif_dir = Path(
            os.environ.get(
                "MAREF_NOTIFICATIONS_DIR",
                str(Path.cwd() / "notifications"),
            )
        )
        notif_dir.mkdir(parents=True, exist_ok=True)
        notif = {
            "title": "HMAC key missing",
            "severity": "critical",
            "message": msg,
            "subsystem": "audit-chain",
            "timestamp": time.time(),
        }
        name = f"{int(time.time())}_audit-chain_critical.json"
        (notif_dir / name).write_text(json.dumps(notif))
    except OSError:
        pass


def audit_tier(from_state: "GovernanceState", to_state: "GovernanceState") -> str:
    """Return the audit tier ("A" | "B" | "C") for a transition edge.

    2026-12-03 人类决定（Q1/Q2）：
    - 进入 ACT 的边留 Tier A（审计失败不得开始未记录的执行）
    - ACT -> VERIFY 留 Tier A（「操作执行完毕」凭证不可丢）
    - ACT -> ANALYZE / ACT -> DECIDE 降 Tier C（仅重新分析/决策，无外部效果）
    - 进入 HALT 的边一律 Tier A
    - 其余 Tier C；Tier B 暂为空集
    """
    if to_state is GovernanceState.HALT:
        return "A"
    if to_state is GovernanceState.ACT:
        return "A"
    if from_state is GovernanceState.ACT:
        return "A" if to_state is GovernanceState.VERIFY else "C"
    return "C"


def _write_state_transition(event: StateTransition, actor: str = "state_machine") -> bool:
    """Append a state_transition record to the audit log (best-effort).

    Writes to both the global log and a per-actor shard for isolation.
    Uses POSIX advisory locks to prevent inter-process corruption.

    v0.50 W1-S1 (A9): fail-closed — when ``MAREF_HMAC_SECRET_KEY`` is not set,
    refuse to write an unsigned chain instead of silently degrading to a bare
    SHA-256 hash (tamperable). Aligns with ``AuditLogger`` (audit.py:220).

    v0.54 G6: when running under pytest, tag the record with a test marker so
    production audit pollution can be identified and purged.
    """
    if os.environ.get("PYTEST_CURRENT_TEST"):
        actor = f"{actor}:test"
    # P0-3: 签署后端可配置。默认本地 HMAC（与历史字节一致）；设置
    # MAREF_AUDIT_SIGNER_URL 后改由外部签署服务完成，密钥不入 agent 进程。
    signer = resolve_audit_signer()
    log_path = _default_audit_log_path()
    shard_path = _actor_audit_log_path(actor)
    record: dict[str, Any] | None = None
    try:
        # Fail closed before creating/opening the audit file: a missing key
        # must not leave an empty governance_audit.jsonl behind.
        if isinstance(signer, LocalHmacSigner) and not signer.has_key:
            raise AuditKeyMissingError("no local HMAC key available")
        log_path.parent.mkdir(parents=True, exist_ok=True)
        # 关键修复（T1.4）：读取 previous_hash 与 append 必须在同一把
        # 跨进程文件锁内完成，否则并发写入会各自基于旧尾哈希分叉。
        with open(log_path, "a+b") as f:
            fcntl.flock(f.fileno(), fcntl.LOCK_EX)
            try:
                previous_hash = _last_chain_hash_from_fh(f)

                payload_dict = {
                    "id": f"audit_{uuid.uuid4().hex[:8]}",
                    "timestamp": time.time(),
                    "event_type": "state_transition",
                    "actor": actor,
                    "action": f"{event.from_state.name}_to_{event.to_state.name}",
                    "details": event.reason
                    or f"Gray code transition {event.from_state.name} → {event.to_state.name}",
                    "metadata": {
                        "from_state": event.from_state.name,
                        "from_state_id": event.from_state.value,
                        "to_state": event.to_state.name,
                        "to_state_id": event.to_state.value,
                        "entropy_before": _ENTROPY_LEVELS.get(event.from_state, 0),
                        "entropy_after": _ENTROPY_LEVELS.get(event.to_state, 0),
                        "previous_hash": previous_hash,
                    },
                    "previous_hash": previous_hash,
                    # 与 AuditLogger._payload_for_signing 的默认字段对齐，
                    # 使新记录可被统一验证器校验。
                    "layer": "governance",
                }
                # 与 AuditLogger 的 canonical payload 对齐（sorted keys），
                # 新记录可被统一验证器直接校验。
                payload = json.dumps(payload_dict, sort_keys=True, ensure_ascii=False, default=str)
                signature = signer.sign(payload.encode())
                chain_hash = hashlib.sha256(
                    previous_hash.encode("utf-8") + payload.encode("utf-8")
                ).hexdigest()

                record = dict(payload_dict)
                record["chain_hash"] = chain_hash
                if signer.backend_name == "local-hmac":
                    record["hmac_signature"] = signature
                    record["signature_alg"] = "hmac-sha256"
                else:
                    # Remote signer: keep the signature in its own field so a
                    # verifier never mistakes it for a local HMAC digest.
                    record["external_signature"] = signature
                    record["signature_alg"] = "external"
                record["signer_backend"] = signer.backend_name

                f.seek(0, os.SEEK_END)
                f.write(
                    (json.dumps(record, ensure_ascii=False, default=str) + "\n").encode("utf-8")
                )
                f.flush()
            finally:
                fcntl.flock(f.fileno(), fcntl.LOCK_UN)

        # Per-actor shard (isolation; duplicate copy, not a separate chain)
        shard_path.parent.mkdir(parents=True, exist_ok=True)
        with open(shard_path, "a") as f:
            _append_record_locked(f, record)
    except AuditKeyMissingError:
        _write_hmac_missing_alert()
        raise ValueError(
            "MAREF_HMAC_SECRET_KEY is not set — refusing to write unauthenticated "
            "governance audit chain (fail-closed). Set MAREF_HMAC_SECRET_KEY or "
            "route through AuditLogger with an Ed25519 keypair."
        ) from None
    except (OSError, IOError):
        logger.exception("Audit write failed, degraded; falling back to stdout")
        import sys

        if record is None:
            record = {
                "event_type": "audit_write_error",
                "actor": actor,
                "timestamp": time.time(),
                "chain_hash": "",
                "previous_hash": "",
            }
        try:
            _append_record_locked(sys.stdout, record)
        except Exception:  # 兜底本身失败也不能影响主流程
            logger.exception("stdout audit fallback failed")
        return False


_ENTROPY_LEVELS: dict[GovernanceState, int] = {
    GovernanceState(s): e for s, e in _ENTROPY_LEVELS_INT.items()
}


_VALID_TRANSITIONS: dict[GovernanceState, list[GovernanceState]] = {
    GovernanceState(s): [GovernanceState(t) for t in targets]
    for s, targets in _compute_valid_transitions().items()
}


class GovernanceStateMachine:
    """
    MAREF governance state machine.

    Manages agent lifecycle through 10 Gray code states with
    entropy-based governance decisions. Supports callback
    registration for external observers and pickle-safe
    snapshot/restore for persistence.

    Usage:
        sm = GovernanceStateMachine()
        sm.transition(GovernanceState.OBSERVE, "start monitoring")
        snapshot = sm.snapshot()
        # ... later ...
        sm2 = GovernanceStateMachine.restore(snapshot)
    """

    def __init__(self) -> None:
        self._state: GovernanceState = GovernanceState.INIT
        self._history: list[StateTransition] = []
        self._callbacks: list[Callable[[StateTransition], None]] = []
        self._entropy_history: list[int] = []
        self._transition_count: int = 0
        self._lock: RLock = RLock()
        self._force_authorizer: Callable[[str, str], bool] | None = None
        self._enforce_force_authorization: bool = False
        self._audit_degraded: bool = False
        self._audit_degraded_count: int = 0

    # --- Properties ---

    @property
    def current_state(self) -> GovernanceState:
        """Current governance state."""
        return self._state

    @property
    def current_entropy(self) -> int:
        """Current entropy level (0-4)."""
        return _ENTROPY_LEVELS[self._state]

    @property
    def transition_count(self) -> int:
        """Total number of successful transitions."""
        return self._transition_count

    @property
    def valid_next_states(self) -> list[GovernanceState]:
        """List of valid next states from current state."""
        return list(_VALID_TRANSITIONS[self._state])

    # --- Callbacks ---

    def add_callback(self, callback: Callable[[StateTransition], None]) -> None:
        """Register a callback invoked on each successful transition."""
        self._callbacks.append(callback)

    def remove_callback(self, callback: Callable[[StateTransition], None]) -> None:
        """Remove a previously registered callback."""
        if callback in self._callbacks:
            self._callbacks.remove(callback)

    # --- Transition ---

    def can_transition(self, target: GovernanceState) -> bool:
        """Check if transition to target is valid from current state."""
        if self._state == GovernanceState.HALT:
            return False
        return target in _VALID_TRANSITIONS[self._state]

    def transition(
        self,
        target: GovernanceState,
        reason: str = "",
        forced: bool = False,
        actor: str = "state_machine",
    ) -> bool:
        """
        Attempt to transition to target state.

        Returns True if the transition was accepted.

        v0.50 W1-S1 (A9): the audit chain is written before the state change
        is committed, so a fail-closed (missing HMAC key) audit write aborts
        the transition without mutating the state machine.

        Args:
            forced: When True, bypasses ``can_transition`` restrictions and
                executes the transition even across edges not in
                ``_VALID_TRANSITIONS``. Requires force authorization via
                ``_check_force_authorization`` (the same gate used by
                ``force_stabilize``/``force_halt``); authorization failure
                raises :class:`PermissionError` and no transition is
                performed. When False, behavior is byte-for-byte identical
                to the historical implementation: illegal transitions return
                False with no exception and no side effect.
            actor: Audit actor recorded on the written
                :class:`StateTransition`. Defaults to ``"state_machine"``,
                matching ``_write_state_transition``'s existing default.
                Only when the caller passes an explicit actor does the
                recorded actor differ.

        Force semantics (v0.50 W1-S2 / A12):
        - forced=False: historical behavior unchanged; invalid edges return False.
        - forced=True with HALT as current state: always False (HALT is terminal).
        - forced=True otherwise: requires configure_force_authorization(enforce=True,
          authorizer=...); if not configured raises RuntimeError; if denied raises
          PermissionError; if allowed bypasses can_transition but still writes audit.
        - actor defaults to "state_machine" to keep audit records unchanged for
          ordinary transitions.
        """
        with self._lock:
            if forced and self._state == GovernanceState.HALT:
                # HALT 为终止态，不可通过 forced 复活
                return False
            if forced:
                if not self._enforce_force_authorization:
                    raise RuntimeError(
                        "forced transition requires force authorization to be configured; "
                        "call configure_force_authorization(enforce=True, authorizer=...) first"
                    )
                self._check_force_authorization(actor, reason)
            elif not self.can_transition(target):
                return False

            event = StateTransition(
                from_state=self._state,
                to_state=target,
                reason=reason,
            )

            try:
                wrote = _write_state_transition(event, actor=actor)
            except (OSError, IOError):
                wrote = False
            if wrote is False:
                tier = audit_tier(self._state, target)
                if tier == "A":
                    raise GovernanceDeniedError(
                        f"Audit write failed for tier-A transition "
                        f"{self._state.name}->{target.name}; transition denied"
                    )
                if tier == "B":
                    self._audit_degraded = True
                    self._audit_degraded_count = getattr(self, "_audit_degraded_count", 0) + 1
                    event.metadata["audit_degraded"] = True
                    event.metadata["audit_tier"] = "B"
                    logger.warning(
                        "Audit write failed for tier-B transition %s->%s; state change allowed (degraded)",
                        self._state.name, target.name,
                    )
                else:  # Tier C
                    logger.warning(
                        "Audit write failed for tier-C transition %s->%s; state change allowed",
                        self._state.name, target.name,
                    )

            self._state = target
            self._history.append(event)
            self._entropy_history.append(self.current_entropy)
            self._transition_count += 1

            self._notify_callbacks(event)
            return True

    # --- Force Operations ---

    def configure_force_authorization(
        self,
        enforce: bool,
        authorizer: Callable[[str, str], bool] | None,
    ) -> None:
        """Configure authorization for force operations (v0.50 W1-S2 / A12).

        Args:
            enforce: When True, force operations require an actor approved by
                ``authorizer``; unauthorized calls raise :class:`PermissionError`.
            authorizer: Callable ``(actor, reason) -> bool`` deciding whether the
                actor is allowed to force-transition. Must be provided when
                ``enforce`` is True.

        Raises:
            RuntimeError: If ``enforce`` is True but ``authorizer`` is None.
        """
        if enforce and authorizer is None:
            raise RuntimeError("force_authorization enforce=True requires an authorizer callable")
        self._enforce_force_authorization = enforce
        self._force_authorizer = authorizer

    def _check_force_authorization(self, actor: str, reason: str) -> None:
        """Raise PermissionError when force authorization is enforced and denied."""
        if not self._enforce_force_authorization:
            return
        if self._force_authorizer is None:
            raise RuntimeError("force authorization enforced but authorizer is unset")
        if not self._force_authorizer(actor, reason):
            raise PermissionError(
                f"Force operation denied: actor {actor!r} not authorized to "
                f"force-transition (reason={reason!r})"
            )

    def force_stabilize(
        self, reason: str = "entropy_threshold", actor: str = "state_machine"
    ) -> bool:
        """
        Force transition to STABILIZE via BFS shortest path.

        Can reach STABILIZE from any non-HALT state by walking
        through valid intermediate states.

        v0.50 W1-S2 (A12): when force authorization is enforced, requires an
        actor approved by the configured authorizer.
        """
        self._check_force_authorization(actor, reason)
        with self._lock:
            if self._state == GovernanceState.HALT:
                return False
            if self.can_transition(GovernanceState.STABILIZE):
                return self.transition(GovernanceState.STABILIZE, reason)
            return self._bfs_to(GovernanceState.STABILIZE, reason)

    def force_halt(self, reason: str = "emergency", actor: str = "state_machine") -> bool:
        """Force transition to HALT via BFS shortest path."""
        self._check_force_authorization(actor, reason)
        with self._lock:
            if self._state == GovernanceState.HALT:
                return False
            if self.can_transition(GovernanceState.HALT):
                return self.transition(GovernanceState.HALT, reason)
            if self.can_transition(GovernanceState.REPORT):
                self.transition(GovernanceState.REPORT, "pre_halt")
                if self.can_transition(GovernanceState.HALT):
                    return self.transition(GovernanceState.HALT, reason)
            return self._bfs_to(GovernanceState.HALT, reason)

    def _bfs_to(self, target: GovernanceState, reason: str) -> bool:
        """Find and execute shortest path to target via BFS."""
        visited: set[GovernanceState] = {self._state}
        queue: list[tuple[GovernanceState, list[GovernanceState]]] = [(self._state, [])]
        while queue:
            current, path = queue.pop(0)
            for neighbor in _VALID_TRANSITIONS[current]:
                if neighbor in visited:
                    continue
                if neighbor == target:
                    for intermediate in path:
                        self.transition(intermediate, reason)
                    return self.transition(target, reason)
                visited.add(neighbor)
                queue.append((neighbor, path + [neighbor]))
        return False

    # --- History & Statistics ---

    def get_history(self) -> list[StateTransition]:
        """Return a copy of the full transition history."""
        return list(self._history)

    def get_entropy_trend(self) -> dict[str, float]:
        """Return entropy statistics (mean, max, current)."""
        if not self._entropy_history:
            return {"mean": 0.0, "max": 0.0, "current": 0.0}
        return {
            "mean": sum(self._entropy_history) / len(self._entropy_history),
            "max": float(max(self._entropy_history)),
            "current": float(self.current_entropy),
        }

    def is_terminal(self) -> bool:
        """True if the state machine has reached a terminal state."""
        return self._state == GovernanceState.HALT

    def get_valid_next_states(self) -> list[GovernanceState]:
        """List of valid next states from current state (deprecated, use valid_next_states)."""
        return self.valid_next_states

    # --- Snapshot / Restore ---

    def health_check(self) -> dict[str, Any]:
        """Export runtime health state for MAS-TS-001 D4 auditing."""
        return {
            "current_state": self._state.name,
            "current_entropy": float(self.current_entropy),
            "transition_count": self._transition_count,
            "is_terminal": self.is_terminal(),
            "valid_next_states": [s.name for s in self.valid_next_states],
            "entropy_trend": self.get_entropy_trend(),
        }

    def snapshot(self) -> StateMachineSnapshot:
        """Create a pickle-safe snapshot of the current state machine."""
        return StateMachineSnapshot(
            current_state=self._state,
            current_entropy=self.current_entropy,
            entropy_history=list(self._entropy_history),
            history_length=len(self._history),
            transition_count=self._transition_count,
            valid_next_states=list(self.valid_next_states),
            is_terminal=self.is_terminal(),
            history_entries=[
                {"from_state": t.from_state.name, "to_state": t.to_state.name, "reason": t.reason}
                for t in self._history[-200:]
            ],
        )

    @classmethod
    def restore(cls, snapshot: StateMachineSnapshot) -> GovernanceStateMachine:
        """Restore a state machine from a previously taken snapshot.

        v0.50 W1-S3 (A8): rebuild the transition history chain from
        ``snapshot.history_entries`` so audit traceability survives a restore.
        """
        sm = cls()
        sm._state = snapshot.current_state
        sm._entropy_history = list(snapshot.entropy_history)
        sm._transition_count = snapshot.transition_count
        sm._history = [
            StateTransition(
                from_state=GovernanceState[entry["from_state"]],
                to_state=GovernanceState[entry["to_state"]],
                reason=entry.get("reason", ""),
            )
            for entry in snapshot.history_entries
        ]
        return sm

    # --- Internal ---

    def _notify_callbacks(self, event: StateTransition) -> None:
        for cb in self._callbacks:
            try:
                cb(event)
            except Exception:
                logger.exception("Callback %s failed, isolating", getattr(cb, "__name__", str(cb)))

    def __repr__(self) -> str:
        return (
            f"GovernanceStateMachine(state={self._state.name}, "
            f"entropy={self.current_entropy}, "
            f"transitions={self._transition_count})"
        )
