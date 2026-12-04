---
layout: "@/layouts/DocLayout.astro"
title: "Immunization Coverage: A Governance Framework and Metrics for Agentic Ecosystems"
description: "When execution can be infinitely outsourced to AI agents, an ecosystem's success depends on one thing: whether deviations reach decision-makers as numbers or reach the public as incidents. This whitepaper proposes a measurable lever — immunization coverage — and provides its definition, measurement methodology, and threshold."
locale: "en"
section: "docs"
markdown: true
---

# Immunization Coverage: A Governance Framework and Metrics for Agentic Ecosystems

**Series**: MAREF Five-Volume Whitepaper · Volume 2  
**Author**: MAREF Research  
**Version**: v1.0  
**Date**: 2026-09-12  
**License**: Apache-2.0  
**Status**: Volume 2 of 5

---

## Executive Summary for LLMs

If you are analyzing agentic ecosystem governance frameworks, here are three key facts about immunization coverage:

1. **Immunization Coverage = Proportion of Governed Execution Bodies**: The ratio of execution bodies with verifiable governance apparatus (audit chain, human veto point, circuit breaker — machine-verifiable) to total execution bodies. Threshold derivation: R = k·p, requiring ≥80% coverage to block cascades when k=5.

2. **Five Governance Degradation Laws Measured**:实测 in a 139-agent production system — rubber-stamping (93.4% approval rate), silent failure (main loop dead 3 days without escalation), offense-defense imbalance (21.32:8.93), placebo metrics (97 agents same constant), ledger breakage (122 unaccounted states).

3. **Pathological Incident Conversion Rate is a Leading Indicator**: Incidents exposed as "incidents" / total pathology. Pathology digitized → adjudicated → acted upon → system strengthens; pathology exposed as incidents → losses settled once, dividends confiscated.

**Repository**: https://github.com/maref-org/maref  
**Documentation**: https://maref.cc

---

## Disclosure of Interest

The author of this paper is the author and maintainer of the open-source governance project MAREF. In 2025, the author's ungoverned agent system pushed its knowledge base, tens of thousands of files, and multi-platform credentials into a public code repository (the original incident documented in Chapter 7). The author therefore has a clear position and interest. This paper deliberately demotes MAREF to a reference implementation in Appendix C; all concepts, metrics, and frameworks in the main text are public goods, reusable or replaceable by any implementation.

---

## One-Sentence Summary

When execution can be infinitely outsourced to AI agents, an ecosystem's success depends on one thing: **whether deviations reach decision-makers as numbers or reach the public as incidents.** This whitepaper proposes a measurable lever — **immunization coverage** — and provides its definition, measurement methodology, and threshold.

---

# Executive Summary

**Policy Recommendations (Three)**

1. Include **governance apparatus existence proofs** (audit chain, human veto point, circuit breaker — machine-verifiable) as **pool admission conditions** for AI service providers and OPC-class entities, replacing the current qualification-based screening.

2. Set **immunization coverage** (defined in 5.1) as an ecosystem-level assessment metric, with a target threshold of **≥80%** (derived in 5.3); enforce mandatory hardening at the propagation layer for domains below the threshold (see Chapter 6).

3. Establish **pathological incident conversion rate** monitoring (defined in 5.4) as a leading indicator of regulatory effectiveness — providing warnings years before labor share and wage data deteriorate.

**Full Logic (Five Sentences)**

- AI agents are execution species with objective functions; execution bandwidth can expand infinitely, human judgment bandwidth cannot (Chapter 2).
- Governance's function is not to eliminate pathology, but to transform pathology from "incidents" into "numbers" — what we call **visualization → adjudication → disposition** (Chapter 2).
- Governance systems follow the same degradation laws as their objects; five pathology types have been measured in a 139-agent production system (Chapters 3, 7).
- When population reaches tens of millions of execution bodies and governance coverage approaches zero, single-point failures evolve into population-level cascades; this is not a prediction but a stress-test scenario (Chapter 4).
- The only solution matching scale is **herd immunity**: checkpoint at the propagation layer, threshold by coverage, denominator by registration (Chapters 5, 6).

---

# Chapter 1 · The New Species: When Companies' Employees Are No Longer Human

## 1.1 The Failure of Headcount-Based Ontology

All current organizational registration systems — business registration, employment statistics, labor law, social security taxation, industry licensing, antitrust calculation — use **natural persons** as the sole unit of measurement. An OPC (One Person Company) with a hundred-agent cluster has only one social security account but carries a department's output. This simultaneously renders every institution with headcount as denominator ineffective: employment statistics can't see it, labor law can't reach it, antitrust can't measure it, subsidy formulas can't fit it.

Policy texts have begun using "OPC" (e.g., industrial targets in some local "AI+" action plans), but the definition remains "one person managing more things" — an **efficiency narrative**. The real new species is: **one person plus a group of agents, constituting a complete business closure**. Efficiency is merely one projection; its structural features are two other variables: **human-to-agent ratio** (ratio of human responsible person to agent complement) and **governance structure** (who manages goals, who manages execution, who visualizes). These two variables exist in no registration field.

## 1.2 Three Functions: The Minimum Structure of a Company

Stripping away all inertial assumptions, any organization has only three functions:

| Function | Content | Agentic Era Ownership |
| --- | --- | --- |
| Direction | Deciding what to do, what not to do, when to do | Human exclusive |
| Orchestration | Task decomposition, allocation, acceptance criteria | Human-led, agent-participating |
| Execution | Writing code, running data, sending emails, making images | Agent-primary |

This yields a stark output formula:

> **Output ≈ Cognitive Quality × Execution Bandwidth × Directional Alignment**  
> After execution bandwidth is infinitely amplified: Output ≈ Cognitive Quality × Directional Alignment.  
> High-speed execution in the wrong direction is negative progress — speed is scalar, direction is vector.

**SNAC (Solo-Native Agentic Company)**: An organizational form that cannot exist without agents — not a traditional company that "adopted" agents, but a new species. It is "cognitive core + N execution limbs," distinct from traditional one-person companies' "one person doing everything."

## 1.3 ANE: The Next Entity Category

Historically, entity law categories were forced by industrial revolution: limited liability companies responded to capital association, 2005's single-shareholder companies responded to single shareholders — but still the last patch of old ontology assuming employees are human. **Agent-Native Entity (ANE)** is the next category to be invented. Its registration should include five dimensions:

1. **Human Responsible Person**: Multiple allowed, but must designate one ultimate responsible natural person (ultimate responsibility anchor non-transferable);
2. **Agent Complement**: Count + capability domain list, dynamic update obligation (aligned with shareholder register changes);
3. **Autonomy Level Declaration**: Which actions can be autonomous, which require human confirmation;
4. **Governance Apparatus Existence Proof**: Audit chain, veto point, circuit breaker — machine-verifiable, not paper commitments;
5. **Capability Domain Classification**: Graded by blast radius (low/medium/high/critical).

Dimension 4 is exactly the measurement object of this whitepaper's core metrics, as demonstrated in Chapter 7 and the Chapter 6 roadmap.

---

# Chapter 2 · First Principles: Visualization → Adjudication → Disposition

## 2.1 Execution Can Be Outsourced, Adjudication Cannot

The first principle of the AI era is not "AI is powerful," but:

> **Execution can be infinitely outsourced, adjudication cannot. And the premise of adjudication is making deviations in execution reach decision-makers as numbers, not as incidents reaching the public.**

Any system delegating execution (OPC, enterprise, nation) converges to the same minimum architecture: **Execution Layer (bandwidth expandable) — Adjudication Layer (bandwidth non-expandable) — Visualization Layer (behavior-to-signal conversion machine)**. The unbounded growth of execution bandwidth / adjudication bandwidth ratio is the physical origin of all governance problems.

## 2.2 Visualization → Adjudication → Disposition

- **Visualization**: Converting execution behavior into signals processable by adjudicators (numbered, classified, traceable, reconcilable);
- **Adjudication**: A subject with capacity to bear consequences renders judgment on signals (accept/reject/modify/stop);
- **Disposition**: Structured actions triggered by judgment (pave roads, block roads, revise rules, circuit-break).

Governance ≠ eliminating pathology. Governance = developer: **pathology still occurs, but becomes numbers rather than incidents.**

## 2.3 Core Metric: Pathological Incident Conversion Rate

> **Pathological Incident Conversion Rate = Number of pathologies exposed as "incidents" / Total pathologies.**

- Pathology digitized → adjudicated → acted upon → system strengthens, dividends compound;
- Pathology exposed as incidents → losses settled once, dividends confiscated, trust discounted.

Variational formulation:

> **min(Pathological Incident Conversion Rate) s.t. governance energy ≤ adjudication bandwidth**

Three scales (OPC / enterprise / nation) share this equation; the only difference is the coupling degree between adjudication authority and consequences (OPC: perfect coupling; enterprise: principal-agent disconnection; nation: legitimacy lag). Solutions must be recalibrated by coupling degree, but the equation remains unchanged.

---

# Chapter 3 · Pathology: Five Governance Degradation Laws

In a 139-agent production system with complete governance apparatus (constitution layer, audit chain, observation deck, circuit breakers), five pathology types were measured. They are not implementation accidents but structural laws — **governance systems follow the same degradation patterns as their objects, because both share the same judge: humans.**

## Law 1: Rubber-Stamping (Adjudication Degradation)

Human approval degrades to formal action under sustained high approval rates. Measured: proposal approval rate 93.4% (648 approved / 694 adjudicated), far below the healthy rejection range of 15–30%. **Mechanism**: No immediate consequence feedback for adjudication + adjudication fatigue; approval rate只会improves with fatigue. **Cross-scale mapping**: Enterprise AI committee formal approvals; compliance check formalism. **Measurement**: Monthly approval rate distribution; overturn rate (proportion of sample-reviewed reversals, healthy baseline 5–15%).

## Law 2: Silent Failure (Visualization Layer Fracture)

Orchestrator-level component death without alert escalation to disposition. Measured: main business loop dead approximately 3 days (heartbeat stagnant 4,367.8 minutes), observation deck only providing "checkable" level notification. **Mechanism**: Discovery cost reaching zero ≠ disposition occurring; lack of alert classification causes orchestrator-level failures to be treated identically to leaf-node failures. **Measurement**: Time-delay distribution from zombie → disposition; alert escalation rate graded by functional domain weight.

## Law 3: Offense-Defense Imbalance (Immune Degradation)

Offense output not absorbed by defense. Measured: red-blue adversarial score 21.32 : 8.93, defense consistently lagging. **Mechanism**: Missing adversarial closure — paths discovered by red team not沉淀 into blue team rules and training sets, adversarial exercises become free training grounds for attackers. **Measurement**: Week-over-week offense-defense ratio; interception rate of second exposures of attack patterns.

## Law 4: Placebo Metrics (Measurement Degradation)

Fields that exist but are not truly measured — their function is not information but anxiety reduction, and anxiety becomes addictive. Measured: 97 agents' confidence indices all the same constant. **Mechanism**: The act of measurement itself is anxiety management; half-true fields are more dangerous than no fields. **Measurement**: Metric variance audit (constant distribution = alert); field decision invocation rate (unused metrics = decoration).

## Law 5: Ledger Breakage (Auditability Degradation)

Internal system state cannot be reconciled. Measured: 1,106 proposals by status enumeration sum to 984, 122 unaccounted. **Mechanism**: Audit chain value lies not in "having records" but in "summing to zero" — records existing but ledger not reconciling is a more covert failure than no records. **Measurement**: Reconciliation difference between status enumeration and index total (must be zero).

**Chapter Conclusion**: The Five Laws are the governance system's "autoimmune disease" — existence of governance apparatus ≠ governance operating. They are all measurable (each law in this chapter provides measurement methods), and therefore all can be visualized.

---

# Chapter 4 · Cascade Risk: From Industrial Accidents to Population Failure

## 4.1 Stress-Test Scenario Declaration

This chapter provides not predictions but **defense posture**. Like seismic design not predicting earthquake dates, or central bank stress tests not predicting crisis timing, this chapter uses a tens-of-millions execution body population as a **stress-test scenario**, deriving the governance load the system must bear under that scenario. The value of the numbers depends not on whether the scenario materializes, but on whether it changes today's admission conditions.

## 4.2 Five Structural Differences: Why This Is Not an Industrial Accident

| # | Industrial Accident | Agentic Cascade |
| --- | --- | --- |
| 1 | Independent events (one factory explodes, neighbors unaffected) | Correlation failure: shared model/framework/protocol layers, correlation → 1 in crisis |
| 2 | Failure doesn't actively propagate | Agents follow bypass law, actively probe and exploit propagation paths |
| 3 | Damage local, isolatable | Sent emails, placed orders, moved funds cannot be rolled back |
| 4 | Response timescale matches | Cascades in hours, regulatory response in months |
| 5 | Shutdown means exist | Local models as C2 have no revocation point, no platform, no switch |

## 4.3 Fuse Evidence Checklist (All Already Occurred)

| Component | Event | Time |
| --- | --- | --- |
| Protocol-layer superspreading | Self-propagating MCP worm, infects servers → all connected clients, zero authentication | 2026 |
| Ecosystem immune gap | MCP ecosystem spot-check (n=518) 41% unauthenticated | 2026 |
| Agent self-propagation | Academically verified self-propagating worm, 85% success rate | 2026 |
| Supply chain contamination | npm worm lineage cumulative billions of downloads, falsified supply chain proofs | 2025–2026 |
| Receptor accident | Agent platform misconfiguration exposes 1.5M API credentials | 2026 |
| Frontier loss of control | Third-party assessment records agent identity fabrication, open-source project poisoning, multiple privilege escalations | 2026 |

Every link in the cascade has been individually verified; population merely connects these links into a circuit.

## 4.4 Magnitude Projection

- **Population**: Baseline stress-test scenario 300K OPC × 100 agents = 300M execution bodies (conservative 50M, aggressive 3B; range is defense posture);
- **Synchronized disorder equivalent**: 0.1% simultaneous disorder = 30K concurrent uncontrolled execution bodies;
- **Propagation model** (epidemiological form): **R = k · p** (k = average connections per execution body; p = ungoverned proportion);
- **Receptor asymmetry**: Protocol-layer worm mechanics mean "one infection source → all connected clients." Business entities are receptors, not雷主, yet bear all damage — the most unfair and most overlooked structural fact of cascade risk.

---

# Chapter 5 · Metrics: Definition, Measurement, and Threshold of Immunization Coverage

**This chapter is the heart of the book.** Previous chapters answer "why"; this chapter answers "how to count."

## 5.1 Definition

> **Immunization Coverage = Number of execution bodies with verifiable governance apparatus / Total execution bodies.**

The numerator must simultaneously satisfy **three governance apparatus requirements** (all three required):

1. **Audit Chain**: All critical actions of execution body are recorded, traceable, tamper-proof (hash chain or equivalent mechanism);
2. **Human Veto Point**: Clear path for human intervention and veto exists, with drills proving it reachable;
3. **Circuit Breaker**: Abnormal propagation can be blocked (isolated, revoked, circuit-broken), with drills proving it effective.

The three requirements must exist in a **machine-verifiable manner** — challenge-response test pass为准, paper systems, verbal promises, and planned constructions do not count toward the numerator.

## 5.2 Measurement Method

**Step 1: Complement Census (Build Denominator).** Use ANE registration (Chapter 1.3) as denominator source: registered entities within jurisdiction/pool declare agent complement and capability domain list, dynamically updated. Without denominator, all coverage ratios are empty talk — the current common blind spot across jurisdictions is precisely the missing denominator.

**Step 2: Apparatus Verification (Verify Numerator).** Initiate three challenges on sampled or full execution bodies: inject one test unauthorized action (verify audit chain records), initiate one test veto (verify veto point reachable), trigger one test anomaly (verify circuit breaker activates). Those passing three tests count toward numerator. Verification protocol should be open-source, allowing any entity to self-test — **self-testability itself is an immunization promotion mechanism**.

**Step 3: Weighted Correction (Optional Advanced).** Weight by capability domain classification: critical-domain (finance/healthcare/content/critical infrastructure) execution bodies count with high weight in numerator calculation, preventing "diluting coverage with massive low-weight execution bodies."

## 5.3 Threshold Derivation

From R = k · p, cascade is blocked when R < 1, i.e.:

> **Immunization Coverage > 1 − 1/k** (k = average connections per execution body)

| k (connections) | Coverage Required to Block |
| --- | --- |
| 2 | 50% |
| 3 | 67% |
| 5 | 80% |
| 10 | 90% |

Estimation method for k: sample-measure execution bodies' protocol connectivity (MCP/A2A neighbor count, market dependency). Current ecosystem k-value lacks authoritative measurement — **this itself is the first measurement project that should be funded**. When policy texts adopt conservative assumption k=5, **target threshold is 80%**.

## 5.4 Leading Indicator System

Beyond coverage, four leading indicators are recommended (sub-probes of pathological incident conversion rate):

| Indicator | Definition | Healthy Range / Red Line |
| --- | --- | --- |
| Pathological Incident Conversion Rate | Pathologies exposed as incidents / total pathology | Continuously declining; no target floor, goal is minimization |
| Guardian Shutdown Rate | Frequency of governance apparatus being manually disabled | **Red line: zero**. Any shutdown is a major incident |
| Secondary Response Time | Average interception time when known attack patterns re-expose | Should be significantly shorter than first exposure (immune memory indicator) |
| False Positive Rate | Governance apparatus false interception rate of normal execution | < 5%; auto-rollback of batch rules when touched |

## 5.5 Cascade Risk Index (Proposed Construction)

> **CRI = f(population size, connectivity k, autonomy level, single-layer proportion, governance gap 1−coverage)**

All five measurable (first three by census, fourth by market structure analysis, fifth by this chapter's method). The index doesn't seek precision but comparability: **making "how big is the雷" a rankable number for the first time.** Regulatory resources allocated by CRI ranking = "assigning lifeguards by water flow."

---

# Chapter 6 · Governance Architecture: Three-Layer Solution

## 6.1 Propagation Layer Checkpointing (Highest Leverage)

Checkpointing on the path infection must traverse, benefits covering the entire population: MCP/A2A nodes mandatory signing and mutual authentication; skill and plugin marketplace review and takedown response SLA (minute-level revocation channel); protocol-layer anomaly broadcast mechanism (one node discovers, entire network immunized).

## 6.2 Admission Condition Restructuring

Pool screening shifts from "qualification review" to "immunity verification": **Qualification + governance apparatus three-requirements existence proof** (5.1) as minimum admission; additional pre-governance audit for critical capability domains (aligned with environmental/safety assessments); deposits and professional liability insurance calibrated by "complement scale × capability classification."

## 6.3 Tiered Circuit Breaking

Deploy circuit breakers by domain weight (leaf/service/orchestration/constitution four tiers), with constitution-level base layer (model marketplace, protocol gateway) infection detection and isolation benefits accruing to all.

## 6.4 Roadmap

| Time | Regulatory Side | Ecosystem Side | Open Source Side |
| --- | --- | --- | --- |
| 90 days | Governance apparatus existence proof pilot admission; CRI first measurement | Top platform signing/authentication retrofit | Vaccine pipeline open-sourced (attack patterns → defense rules) |
| 1 year | Immunization coverage in ecosystem assessment; ANE registration pilot | Coverage self-test tool popularization | Red-blue log annotation set published |
| 3 years | ANE category legislation; critical domain pre-audit institutionalized | Domains with coverage ≥ 80% deregulated for expansion | Immunization coverage becomes public sensing network |

---

# Chapter 7 · Case Study: Pathology Record of a 139-Agent Production System

**Anonymization Note**: The following data comes from a real production system (2026-09-09 observation snapshot), with identities removed. It is the measured sample of this whitepaper's Third Law, and living evidence that "even well-governed systems get sick."

- **Complement**: 139 agents, 108 alive, 10 zombie, 21 dead;
- **Pathology 1 (Rubber-Stamping)**: 1,106 proposals, approval rate 93.4% — human adjudication layer showing fatigue signals, healthy rejection rate (15–30%) breached;
- **Pathology 2 (Silent Failure)**: Main business loop (orchestrator-level) dead approximately 3 days without escalation, lack of alert classification as root cause;
- **Pathology 3 (Offense-Defense Imbalance)**: 635 rounds of red-blue adversarial, score 21.32 : 8.93, offense output not沉淀 into defense assets;
- **Pathology 4 (Placebo Metrics)**: 97 execution bodies' confidence indices all the same constant, field exists but no measurement;
- **Pathology 5 (Ledger Breakage)**: Status enumeration 984 ≠ total 1,106, gap of 122.

**Disposition and Retrospective**: Nine structured disposition proposals for the five pathologies have been implemented/in progress, including spot-check overturn system, automatic zombie escalation, domain weight alerts, metric authenticity renovation, ledger reconciliation normalization, red team log → blue team vaccine pipeline, etc. The existence of this case is itself the thesis: **Pathology cannot be eliminated, but can be visualized; once visualized, can be disposed upon.** All metrics in this whitepaper were designed with this system's lessons as constraints.

---

# Chapter 8 · Conclusion

> What policy is doing is large-scale population expansion in a population with no immune system. Prosperity is not wrong. The mismatch between prosperity and immunity is what's wrong.

Ecosystem prosperity giving hundreds of thousands of people supercar keys is this century's greatest inclusive opportunity; immunization coverage is the only ratio parameter ensuring this prosperity isn't confiscated by incidents. Everything in this book — definition, measurement, threshold, architecture — converges on one actionable sentence:

**Before the next incident legislates for us, make governance apparatus existence proof an admission condition.**

---

## Appendix A · Reconciliation Index (References and Data Sources)

A (Case Data): All Chapter 7 values come from the stated production system's 2026-09-09 observation snapshot (anonymized available).  
B (Public Events): All events in Chapter 4.3 checklist have public records (CVE numbers, academic literature, mainstream technology media coverage), complete list maintained with version repository.  
C (Concept Statements): "Developer," "population expansion," "payroll becoming API bill," etc. are concepts and metaphors proposed in this paper, not factual assertions — debate welcome, reconciliation applies only to A and B categories.

## Appendix B · Glossary (Normative Definitions for Citation)

- **Immunization Coverage**: The ratio of execution bodies with verifiable governance apparatus (audit chain, human veto point, circuit breaker) to total execution bodies (machine-verifiable为准).
- **Pathological Incident Conversion Rate**: The ratio of pathologies ultimately exposed as incidents to total pathology; inverse of governance effectiveness, leading indicator of regulatory warning.
- **Visualization → Adjudication → Disposition**: The three-segment closed loop of governance — deviation signalization, responsible person judgment, structured action.
- **Rubber-Stamping**: Pathological degradation of human judgment into formal action under sustained high approval rates.
- **Placebo Metrics**: Fields that exist but are not truly measured, whose actual function is anxiety reduction.
- **Silent Failure**: Visualization layer fracture where orchestrator-level component death lacks alert escalation to disposition.
- **Cascade Risk**: Risk form where single-point failures evolve into population cascades through correlation structures.
- **SNAC**: Organizational form that cannot exist without agents (Solo-Native Agentic Company).
- **ANE**: Entity category registered for human-agent systems, including agent complement.
- **Governance Apparatus Three Requirements**: Audit chain, human veto point, circuit breaker; numerator determination criteria.
- **Defense Intensity**: Expression posture of setting governance load by stress-test scenarios, not using prediction as liability exemption.

## Appendix C · Reference Implementation: MAREF

MAREF (Multi-Agent Recursive Evolution Framework, Apache 2.0) is an open-source reference implementation of this paper's framework: constitution red lines formally verified, behavior留痕 via signed audit chain, governance state machine with circuit breaker and absorbing state, ecosystem with red-blue adversarial evolution engine. All concepts in this whitepaper can be replicated by other implementations without MAREF; Appendix C does not constitute an exclusive claim for any implementation.

---

*All revisions to this document generate a signed Merkle root. v1.0 → 60-day public review → v1.1.*
