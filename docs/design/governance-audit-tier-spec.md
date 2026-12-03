# 状态转换审计分级 — 可执行规格
**产物**: <WT>/docs/design/governance-audit-tier-spec.md
**工作树**: 取证于仓库工作树
**状态**: 待实现 (P0-1a step-2)
**源码**: 严禁修改任何源码，本文档仅为实现指南
---
## 1. 问题
当前 `GovernanceStateMachine.transition()` 在调用 `_write_state_transition(event)`（state_machine.py:415）后，若审计写入失败，该方法会捕获 `OSError/IOError` 并落回 stdout（state_machine.py:301-313，fail-open 行为）。这意味着审计写盘失败时，状态机仍然正常变更，审计链 silently 降级。
审计写失败的处置不应一律 fail-open 或一律 fail-closed，应按转换的安全权重分级：
- 对安全关键转换（对外执行、吸收态）：审计写失败必须阻断状态变更（fail-closed）
- 对可恢复的内部转换：审计写失败可允许状态变更，但需标记降级并告警
- 对纯内部可逆转换：审计写失败仅告警，不标记降级
---
## 2. 判定规则（修正版）
维度：**外部效果是否可逆**（不是状态机能否回退）。ACT 是「对外执行」，执行一旦发生，外部世界已改变，状态机回退无法撤销外部效果 → 外部效果不可逆。

分类规则（严格按此，不要自行扩展）：
- **Tier A**：满足任一
  - `to_state == ACT`（进入执行，产生外部效果）
  - `from_state == ACT`（离开执行，是对外可见的回滚动作，其审计同样不可替代）
  - `to_state == HALT`（吸收态，不可逆）
  - `forced == True`（待新增参数，见第 7 节）
- **Tier B**：对外可见但外部效果可逆，且不涉及 ACT/HALT。**本状态机当前为空集**，保留档位说明用途。
- **Tier C**：其余（纯内部、无外部副作用）

删除 `ACT_IS_EXTERNALLY_VISIBLE` 参数（修正版不再需要它，因为 ACT 已按「外部效果不可逆」直接归 A）。
---
## 3. 转换矩阵（实际存在的转换 → tier）
基于 `_VALID_TRANSITIONS`（state_machine.py:321-324，由 `compute_valid_transitions()` 生成，单-bit Gray Code 边）：
| from → to | tier | 依据 |
|---|---|---|
| INIT → OBSERVE | Tier C | 纯内部，不涉及 ACT/HALT |
| INIT → EVALUATE | Tier C | 纯内部，不涉及 ACT/HALT |
| INIT → STABILIZE | Tier C | 纯内部，不涉及 ACT/HALT |
| OBSERVE → INIT | Tier C | 纯内部，不涉及 ACT/HALT |
| OBSERVE → ANALYZE | Tier C | 纯内部，不涉及 ACT/HALT |
| OBSERVE → VERIFY | Tier C | 纯内部，不涉及 ACT/HALT |
| ANALYZE → OBSERVE | Tier C | 纯内部，不涉及 ACT/HALT |
| ANALYZE → EVALUATE | Tier C | 纯内部，不涉及 ACT/HALT |
| ANALYZE → ACT | Tier A | to_state == ACT，进入执行产生外部效果 |
| EVALUATE → INIT | Tier C | 纯内部，不涉及 ACT/HALT |
| EVALUATE → ANALYZE | Tier C | 纯内部，不涉及 ACT/HALT |
| EVALUATE → DECIDE | Tier C | 纯内部，不涉及 ACT/HALT |
| DECIDE → EVALUATE | Tier C | 纯内部，不涉及 ACT/HALT |
| DECIDE → ACT | Tier A | to_state == ACT，进入执行产生外部效果 |
| DECIDE → STABILIZE | Tier C | 纯内部，不涉及 ACT/HALT |
| ACT → ANALYZE | Tier C | 已决定（2026-12-03）：仅重新分析/决策，无外部效果，降 C |
| ACT → DECIDE | Tier C | 已决定（2026-12-03）：仅重新分析/决策，无外部效果，降 C |
| ACT → VERIFY | Tier A | from_state == ACT，离开执行是对外可见回滚动作 |
| VERIFY → OBSERVE | Tier C | 纯内部，不涉及 ACT/HALT |
| VERIFY → ACT | Tier A | to_state == ACT，进入执行产生外部效果 |
| VERIFY → STABILIZE | Tier C | 纯内部，不涉及 ACT/HALT |
| VERIFY → HALT | Tier A | to_state == HALT，吸收态不可逆 |
| STABILIZE → INIT | Tier C | 纯内部，不涉及 ACT/HALT |
| STABILIZE → DECIDE | Tier C | 纯内部，不涉及 ACT/HALT |
| STABILIZE → VERIFY | Tier C | 纯内部，不涉及 ACT/HALT |
| STABILIZE → REPORT | Tier C | 纯内部，不涉及 ACT/HALT |
| REPORT → STABILIZE | Tier C | 纯内部，不涉及 ACT/HALT |
| REPORT → HALT | Tier A | to_state == HALT，吸收态不可逆 |

HALT 无出边，不存在 HALT → * 的转换。

Tier 统计：Tier A = 6（3 条 →ACT + 1 条 ACT→ + 2 条 →HALT），Tier B = 0（空集），Tier C = 22。
---
## 4. 每个 tier 的期望行为
审计写入失败（mock OSError / 真实写盘失败）时：
- **Tier A**：抛 `GovernanceDeniedError`，状态不变更（fail-closed）。审计写失败必须阻断转换。Tier A 抛出的 `GovernanceDeniedError` 复用既有定义 `src/maref/governance/decorators.py:31`，导入路径 `from maref.governance import GovernanceDeniedError`，无需新建异常类。
- **Tier B**：状态可变更，`record` 标记 `audit_degraded=True`，计数器 +1，触发告警。（当前 Tier B 为空集，保留用于扩展）
- **Tier C**：状态变更，仅告警，不标记 `audit_degraded`，不增加计数器。
---
## 5. 实现钩子
应改动的具体位置（仅供参考，本次不修改源码）：
1. **`_write_state_transition`** (state_machine.py:206-313)：当前 `except (OSError, IOError)` 分支落回 stdout（fail-open）。建议改为返回显式失败标志，或抛 `AuditWriteFailed` 异常，由调用方按 tier 决策。
2. **`transition()`** (state_machine.py:394-423)：在调用 `_write_state_transition(event)` 之后、`self._state = target` 之前（当前第 417 行），插入 tier 判断：
   - 先按 `audit_tier(from_state, to_state)` 判定 tier（已移除 `forced` 参数，待第 7 节新增）
   - 若审计写失败且 tier == A：抛 `GovernanceDeniedError`，不执行 `self._state = target`
   - 若审计写失败且 tier == B：执行状态变更，并在 event/StateTransition 中设置 `audit_degraded=True`（或单独维护 `audit_degraded` 计数器）
   - 若审计写失败且 tier == C：执行状态变更，仅记录告警日志
建议新增函数：
```python
def audit_tier(from_state: GovernanceState, to_state: GovernanceState) -> str:
    if to_state == GovernanceState.HALT:
        return "A"
    ACT = GovernanceState.ACT
    if from_state == ACT or to_state == ACT:
        return "A"
    return "C"
```
---
## 6. 验收标准（可机器判定）
1. 所有 Tier A 用例：mock 审计写入抛 `OSError` → 期望 `GovernanceDeniedError` 被抛出，且 `state_machine.current_state` 未变更。
2. 所有 Tier B 用例：mock 审计写入抛 `OSError` → 期望状态已变更，且出现 `audit_degraded=True` 标记（或等价计数器 +1）。（当前 Tier B 为空集，无实际用例）
3. 所有 Tier C 用例：mock 审计写入抛 `OSError` → 期望状态已变更，且无 `audit_degraded` 标记。
4. 正常路径（审计写入成功）：所有 tier 均正常变更状态，无异常。
5. HALT 为终止态：`can_transition(任意目标)` 从 HALT 返回 False。
6. 测试文件全部用例加 `@pytest.mark.skip(reason="pending P0-1a step-2 implementation")`，collect-only 时全部标记为 skipped。
---
## 7. 未决项（需人类决定）
| 项目 | 说明 | 默认值 |
|---|---|---|
| `forced` 参数是否新增 | 已决定：新增 `forced: bool = False`，且 `forced=True` 时必须通过 `_check_force_authorization`（与 `force_stabilize`/`force_halt` 同一套授权门禁）。 | 已决定 |
| ACT 外部效果确认 | 已决定（2026-12-03）：ACT 生产中产生对外执行效果，→ACT 三条边留 Tier A。 | 已决定 |
| ACT→ 回滚动作过严确认 | 已决定（2026-12-03）：ACT→VERIFY 留 Tier A（「操作执行完毕」凭证不可丢）；ACT→ANALYZE/DECIDE 降 Tier C（仅重新分析/决策，无外部效果）。 | 已决定 |
| Tier B 的 `audit_degraded` 载体 | 已决定（2026-12-03）：状态机字段 `_audit_degraded`(bool) + `_audit_degraded_count`(int)，并在 `StateTransition.metadata` 写入 `{"audit_degraded": true, "audit_tier": "B"}` | 已决定 |
| Tier B 告警通道 | 写 stderr、notification 文件，还是调用回调 | 未定 |