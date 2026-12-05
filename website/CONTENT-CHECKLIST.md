# Content Audit Checklist

This checklist ensures all public-facing content on maref.cc is accurate, verifiable, and compliant with our content standards.

## Pre-Publication Checklist

### 1. Version Numbers

- [ ] Version number matches `pyproject.toml` (single source of truth)
- [ ] Run `bash apps/maref-cc/scripts/sync-versions.sh --dry-run` to verify
- [ ] No hardcoded version numbers in `.astro` or `.md` files

### 2. Factual Claims

- [ ] All statistics have verifiable sources (GitHub API, CI logs, etc.)
- [ ] Test counts match actual `pytest --co` output
- [ ] GitHub stars/forks match actual repo data
- [ ] Performance benchmarks have reproducible test cases

### 3. Comparative Claims

- [ ] No "first/only" claims without evidence links
- [ ] Competitive comparisons include methodology disclosure
- [ ] Scores are based on objective criteria, not subjective ratings
- [ ] Comparison data is dated (e.g., "as of 2026-08")

### 4. Technical Accuracy

- [ ] Code examples compile and run
- [ ] API references match actual implementation
- [ ] Architecture diagrams reflect current codebase
- [ ] Feature descriptions match actual capabilities

### 5. Legal/Compliance

- [ ] No unauthorized use of trademarks
- [ ] Proper attribution for third-party content
- [ ] Compliance claims have supporting evidence
- [ ] Privacy policy matches actual data collection

## Prohibited Claims

The following claims are prohibited without explicit evidence:

1. **"First/Only open-source framework"** - Unless you can cite a specific comparison study
2. **"100% secure/safe"** - No system can make this guarantee
3. **"Eliminates all risks"** - Governance reduces, not eliminates risk
4. **"Industry-leading"** - Unless backed by independent benchmarks
5. **"Production-proven"** - Unless you have case studies with real deployments

## Evidence Requirements

For each factual claim, provide:

| Claim Type | Required Evidence |
|------------|-------------------|
| Test count | `pytest --co` output or CI log |
| GitHub stars | GitHub API response |
| Performance | Benchmark script + raw data |
| Compliance | Audit report or certification |
| Case study | Customer quote + deployment details |

## Review Process

1. **Self-review**: Author checks all items above
2. **Peer review**: Another team member verifies claims
3. **CI check**: `content-consistency-check.yml` runs automatically
4. **Final approval**: Merge only after all checks pass

## Post-Publication Monitoring

- Weekly: Run `sync-versions.sh` to catch drift
- Monthly: Audit all comparative claims for accuracy
- Quarterly: Update competitive comparison data

---

*Last updated: 2026-09-12*
*Owner: MAREF Engineering Team*
