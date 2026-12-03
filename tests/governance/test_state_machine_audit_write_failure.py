"""收窄 _write_state_transition 的宽捕获范围。

只验证这一处行为变更：
- 非 IO 异常（RuntimeError）不再被静默吞掉，会从 _write_state_transition 传播出来。
- OSError/IOError 仍走原有 stdout 回退，不向上抛出。
"""
from __future__ import annotations

from pathlib import Path
from unittest.mock import patch

import pytest

from maref.governance.audit_signer import LocalHmacSigner
from maref.governance.state_machine import (
    GovernanceState,
    StateTransition,
    _write_state_transition,
)

_AUDIT_PATH = Path("/tmp/state_machine_audit_write_failure_audit.jsonl")


def _make_event() -> StateTransition:
    return StateTransition(
        from_state=GovernanceState.INIT,
        to_state=GovernanceState.ACT,
        reason="unit-test",
    )


def _signer() -> LocalHmacSigner:
    return LocalHmacSigner(key=b"unit-test-key")


def test_non_io_error_propagates():
    """非 IO 异常不再被 except (OSError, IOError) 捕获，应向上传播。"""
    event = _make_event()
    with patch(
        "maref.governance.state_machine.resolve_audit_signer",
        return_value=_signer(),
    ), patch(
        "maref.governance.state_machine._default_audit_log_path",
        return_value=_AUDIT_PATH,
    ), patch("builtins.open", side_effect=RuntimeError("audit disk gone")):
        with pytest.raises(RuntimeError, match="audit disk gone"):
            _write_state_transition(event)


def test_os_error_falls_back():
    """OSError 仍走原有 stdout 回退，不向上抛出。"""
    event = _make_event()
    with patch(
        "maref.governance.state_machine.resolve_audit_signer",
        return_value=_signer(),
    ), patch(
        "maref.governance.state_machine._default_audit_log_path",
        return_value=_AUDIT_PATH,
    ), patch("builtins.open", side_effect=OSError("disk full")):
        # 不应向上抛出：被收窄的 except (OSError, IOError) 捕获后回退到 stdout
        _write_state_transition(event)
