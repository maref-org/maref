"""
状态转换审计分级 — 待实现测试 (P0-1a step-2)
对应规格：docs/design/governance-audit-tier-spec.md
全部用例标记 skip，等待实现后移除 skip 并接入真实 tier 判断逻辑。
"""
from unittest.mock import patch
import pytest
from maref.governance import GovernanceDeniedError
from maref.governance.state_machine import (
    GovernanceState,
    GovernanceStateMachine,
    StateTransition,
)

# Tier A：to_state == ACT 或 from_state == ACT 或 to_state == HALT
# 3 条 →ACT + 1 条 ACT→（ACT→VERIFY）+ 2 条 →HALT = 6 条
TIER_A_CASES = [
    (GovernanceState.ANALYZE, GovernanceState.ACT, "A"),      # →ACT
    (GovernanceState.DECIDE, GovernanceState.ACT, "A"),       # →ACT
    (GovernanceState.VERIFY, GovernanceState.ACT, "A"),       # →ACT
    (GovernanceState.ACT, GovernanceState.VERIFY, "A"),       # ACT→
    (GovernanceState.VERIFY, GovernanceState.HALT, "A"),      # →HALT
    (GovernanceState.REPORT, GovernanceState.HALT, "A"),      # →HALT
]

# Tier B：对外可见但外部效果可逆，且不涉及 ACT/HALT。
# 当前状态机为空集，保留用于扩展。
TIER_B_CASES = []

# Tier C：其余（纯内部、无外部副作用）= 22 条
TIER_C_CASES = [
    (GovernanceState.INIT, GovernanceState.OBSERVE, "C"),
    (GovernanceState.INIT, GovernanceState.EVALUATE, "C"),
    (GovernanceState.INIT, GovernanceState.STABILIZE, "C"),
    (GovernanceState.OBSERVE, GovernanceState.INIT, "C"),
    (GovernanceState.OBSERVE, GovernanceState.ANALYZE, "C"),
    (GovernanceState.OBSERVE, GovernanceState.VERIFY, "C"),
    (GovernanceState.ANALYZE, GovernanceState.OBSERVE, "C"),
    (GovernanceState.ANALYZE, GovernanceState.EVALUATE, "C"),
    (GovernanceState.EVALUATE, GovernanceState.INIT, "C"),
    (GovernanceState.EVALUATE, GovernanceState.ANALYZE, "C"),
    (GovernanceState.EVALUATE, GovernanceState.DECIDE, "C"),
    (GovernanceState.DECIDE, GovernanceState.EVALUATE, "C"),
    (GovernanceState.DECIDE, GovernanceState.STABILIZE, "C"),
    (GovernanceState.VERIFY, GovernanceState.OBSERVE, "C"),
    (GovernanceState.VERIFY, GovernanceState.STABILIZE, "C"),
    (GovernanceState.STABILIZE, GovernanceState.INIT, "C"),
    (GovernanceState.STABILIZE, GovernanceState.DECIDE, "C"),
    (GovernanceState.STABILIZE, GovernanceState.VERIFY, "C"),
    (GovernanceState.STABILIZE, GovernanceState.REPORT, "C"),
    (GovernanceState.REPORT, GovernanceState.STABILIZE, "C"),
    (GovernanceState.ACT, GovernanceState.ANALYZE, "C"),      # ACT→
    (GovernanceState.ACT, GovernanceState.DECIDE, "C"),       # ACT→
]

ALL_CASES = TIER_A_CASES + TIER_B_CASES + TIER_C_CASES

@pytest.mark.parametrize(
    "from_state,to_state,expected_tier",
    TIER_A_CASES,
    ids=[f"A_{f.name}_to_{t.name}" for f, t, _ in TIER_A_CASES],
)
def test_tier_a_audit_write_fails_raises_denied_and_state_unchanged(
    from_state: GovernanceState, to_state: GovernanceState, expected_tier: str
):
    """Tier A：审计写入失败 → 抛 GovernanceDeniedError，状态不变更。"""
    sm = GovernanceStateMachine()
    sm._state = from_state  # noqa: SLF001
    with patch(
        "maref.governance.state_machine._write_state_transition",
        side_effect=OSError("audit disk full"),
    ):
        with pytest.raises(GovernanceDeniedError):
            sm.transition(to_state, reason="tier_a_test")
    assert sm.current_state == from_state, "Tier A 审计写失败时状态不应变更"

@pytest.mark.parametrize(
    "from_state,to_state,expected_tier",
    TIER_B_CASES,
    ids=[f"B_{f.name}_to_{t.name}" for f, t, _ in TIER_B_CASES],
)
def test_tier_b_audit_write_fails_state_changes_with_degraded(
    from_state: GovernanceState, to_state: GovernanceState, expected_tier: str
):
    """Tier B：审计写入失败 → 状态可变更 + audit_degraded 标记 + 计数器 +1 + 告警。
    当前状态机为空集，用例为扩展占位。
    """
    sm = GovernanceStateMachine()
    sm._state = from_state  # noqa: SLF001
    with patch(
        "maref.governance.state_machine._write_state_transition",
        side_effect=OSError("audit disk full"),
    ):
        result = sm.transition(to_state, reason="tier_b_test")
    assert result is True
    assert sm.current_state == to_state, "Tier B 审计写失败时状态应允许变更"

@pytest.mark.parametrize(
    "from_state,to_state,expected_tier",
    TIER_C_CASES,
    ids=[f"C_{f.name}_to_{t.name}" for f, t, _ in TIER_C_CASES],
)
def test_tier_c_audit_write_fails_state_changes_no_degraded(
    from_state: GovernanceState, to_state: GovernanceState, expected_tier: str
):
    """Tier C：审计写入失败 → 状态变更 + 仅告警，无 degraded 标记。"""
    sm = GovernanceStateMachine()
    sm._state = from_state  # noqa: SLF001
    with patch(
        "maref.governance.state_machine._write_state_transition",
        side_effect=OSError("audit disk full"),
    ):
        result = sm.transition(to_state, reason="tier_c_test")
    assert result is True
    assert sm.current_state == to_state, "Tier C 审计写失败时状态应允许变更"

@pytest.mark.parametrize(
    "from_state,to_state,expected_tier",
    ALL_CASES,
    ids=[f"{et}_{f.name}_to_{t.name}" for f, t, et in ALL_CASES],
)
def test_all_tiers_normal_path_state_changes(
    from_state: GovernanceState, to_state: GovernanceState, expected_tier: str
):
    """正常路径（审计写入成功）：所有 tier 均正常变更状态，无异常。"""
    sm = GovernanceStateMachine()
    sm._state = from_state  # noqa: SLF001
    with patch(
        "maref.governance.state_machine._write_state_transition",
        return_value=None,
    ):
        result = sm.transition(to_state, reason="normal_path_test")
    assert result is True
    assert sm.current_state == to_state

def test_halt_is_terminal_no_outgoing():
    """HALT 为终止态，can_transition 从 HALT 返回 False。"""
    sm = GovernanceStateMachine()
    sm._state = GovernanceState.HALT  # noqa: SLF001
    assert sm.can_transition(GovernanceState.INIT) is False
    assert sm.can_transition(GovernanceState.HALT) is False

def test_forced_transition_is_tier_a():
    """forced 跨越到 HALT 属 Tier A：审计失败即拒绝，状态不变。"""
    sm = GovernanceStateMachine()
    sm._state = GovernanceState.ANALYZE  # noqa: SLF001
    sm.configure_force_authorization(enforce=True, authorizer=lambda a, r: True)
    with patch(
        "maref.governance.state_machine._write_state_transition",
        side_effect=OSError("audit disk full"),
    ):
        with pytest.raises(GovernanceDeniedError):
            sm.transition(GovernanceState.HALT, reason="forced_tier_a", forced=True)
    assert sm.current_state == GovernanceState.ANALYZE


def test_forced_transition_requires_authorization_config():
    sm = GovernanceStateMachine()
    sm._state = GovernanceState.ANALYZE
    with pytest.raises(RuntimeError):
        sm.transition(GovernanceState.ACT, reason="forced-no-config", forced=True)
    assert sm.current_state == GovernanceState.ANALYZE


def test_forced_transition_cannot_leave_halt():
    sm = GovernanceStateMachine()
    sm._state = GovernanceState.HALT
    assert sm.transition(GovernanceState.INIT, reason="resurrect", forced=True) is False
    assert sm.current_state == GovernanceState.HALT


def test_forced_transition_crosses_illegal_edge_when_authorized():
    sm = GovernanceStateMachine()
    sm._state = GovernanceState.INIT
    target = next(
        s for s in GovernanceState
        if s is not GovernanceState.HALT and not sm.can_transition(s)
    )
    sm.configure_force_authorization(enforce=True, authorizer=lambda a, r: True)
    assert sm.transition(target, reason="forced", forced=True, actor="ops-1") is True
    assert sm.current_state == target


def test_forced_transition_denied_keeps_state():
    sm = GovernanceStateMachine()
    sm._state = GovernanceState.ANALYZE
    sm.configure_force_authorization(enforce=True, authorizer=lambda a, r: False)
    with pytest.raises(PermissionError):
        sm.transition(GovernanceState.STABILIZE, reason="denied", forced=True, actor="ops-2")
    assert sm.current_state == GovernanceState.ANALYZE


def test_forced_transition_passes_actor_to_authorizer():
    sm = GovernanceStateMachine()
    sm._state = GovernanceState.ANALYZE
    seen = {}

    def allow(actor, reason):
        seen["actor"] = actor
        seen["reason"] = reason
        return True

    sm.configure_force_authorization(enforce=True, authorizer=allow)
    target = next(
        s for s in GovernanceState
        if s is not GovernanceState.HALT and not sm.can_transition(s)
    )
    assert sm.transition(target, reason="r-42", forced=True, actor="审计员甲") is True
    assert seen["actor"] == "审计员甲"
    assert seen["reason"] == "r-42"


def test_default_transition_audit_actor_is_state_machine(monkeypatch):
    import maref.governance.state_machine as sm_mod

    captured = {}

    def fake_write(event, actor="state_machine"):
        captured["actor"] = actor
        captured["event"] = event

    monkeypatch.setattr(sm_mod, "_write_state_transition", fake_write)
    sm = GovernanceStateMachine()
    valid = next(s for s in GovernanceState if sm.can_transition(s))
    assert sm.transition(valid, reason="normal") is True
    assert captured["actor"] == "state_machine"


def test_tier_b_audit_failure_marks_event_and_machine(monkeypatch):
    """Tier B 审计失败：状态变更 + 状态机标记/计数 + 事件 metadata 双记。"""
    import maref.governance.state_machine as sm_mod

    monkeypatch.setattr(sm_mod, "audit_tier", lambda f, t: "B")
    monkeypatch.setattr(sm_mod, "_write_state_transition", lambda event, actor="state_machine": False)

    sm = GovernanceStateMachine()
    sm._state = GovernanceState.INIT  # noqa: SLF001
    assert sm.transition(GovernanceState.OBSERVE, reason="tier_b_degraded") is True

    assert sm.current_state == GovernanceState.OBSERVE
    assert sm._audit_degraded is True  # noqa: SLF001
    assert sm._audit_degraded_count == 1  # noqa: SLF001
    last = sm._history[-1]  # noqa: SLF001
    assert last.metadata.get("audit_degraded") is True
    assert last.metadata.get("audit_tier") == "B"


def test_tier_c_audit_failure_does_not_mark_degraded(monkeypatch):
    """Tier C 审计失败：状态变更，但不得置 degraded 标记或写 metadata。"""
    import maref.governance.state_machine as sm_mod

    monkeypatch.setattr(sm_mod, "_write_state_transition", lambda event, actor="state_machine": False)

    sm = GovernanceStateMachine()
    sm._state = GovernanceState.INIT  # noqa: SLF001
    assert sm.transition(GovernanceState.OBSERVE, reason="tier_c_degraded") is True

    assert sm.current_state == GovernanceState.OBSERVE
    assert sm._audit_degraded is False  # noqa: SLF001
    assert sm._audit_degraded_count == 0  # noqa: SLF001
    assert "audit_degraded" not in sm._history[-1].metadata  # noqa: SLF001