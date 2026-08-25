# TaxPilot

**A deterministic, constraint-aware tax optimization engine for dual-income households in China.**

TaxPilot models lawful additional-deduction allocations between spouses, calculates annual comprehensive-income tax deterministically, searches the feasible allocation space, and produces an explainable recommendation with an evidence-oriented report.

> This is an educational software prototype, not tax, legal, accounting, or filing advice. Confirm current rules and supporting evidence with the official Individual Income Tax app, the online tax bureau, or a qualified professional.

## Why this project is technically interesting

TaxPilot is intentionally more than a tax calculator or an LLM wrapper. Its core pipeline is a reproducible computational system:

```text
Household modeling
        -> policy validation
        -> deterministic tax engine
        -> constraint-aware candidate enumeration
        -> optimization and ranking
        -> explainable recommendation
        -> compliance-oriented report
```

The allocation problem can be expressed as:

```text
minimize    Tax(x)
subject to  x belongs to the policy-feasible set F
```

Here, `x` is a lawful allocation of eligible deductions between household members, `F` contains all candidates that satisfy the policy constraints, and `Tax(x)` is the fully recalculated household tax for that candidate.

## Technical highlights

- **Deterministic tax calculation**: explicit brackets and quick deductions; runtime results do not depend on an AI model or network service.
- **Constraint-aware validation**: ratios, annual caps, mutual exclusions, numeric bounds, and incomplete activation states are checked before optimization.
- **Exhaustive candidate enumeration**: every feasible allocation is recalculated, rather than using a shortcut such as giving every deduction to the higher earner.
- **Stable optimization and ranking**: candidates are ranked by validity, minimum household tax, minimum change from the current filing, and a stable identifier.
- **Versioned policy model**: `2026-demo-v1` makes the rule set explicit and separates policy assumptions from calculation code.
- **Explainability by construction**: recommendations are generated from structured differences, marginal-rate effects, warnings, assumptions, and filing actions.
- **Local-first architecture**: browser and desktop builds calculate locally without a backend, database, analytics, or remote tax API.
- **Automated regression tests**: the Node.js suite covers tax boundaries, deduction constraints, optimization behavior, reports, and desktop contracts.

## Product workflow

1. Enter a synthetic household profile and annual income details.
2. Configure children, housing, medical, and elder-support deductions.
3. Review current tax and estimated refund or additional payment.
4. Compare feasible alternatives and inspect the recommendation rationale.
5. Download or print the report and filing checklist.

Built-in examples cover income-unequal, income-similar, and constraint-risk households. This project is designed for reproducible demonstrations; do not enter real taxpayer information into a public environment.

## Architecture and source map

The core is implemented as dependency-light ES modules:

- `src/domain/policy.js` — policy version, brackets, deduction parameters, and rule metadata.
- `src/domain/taxCalculator.js` — annual comprehensive-income tax calculation.
- `src/domain/constraintValidator.js` — input, ratio, cap, and mutual-exclusion validation.
- `src/domain/familyOptimizer.js` — candidate generation, full recalculation, and ranking.
- `src/domain/reportBuilder.js` — structured explanations and Markdown report output.
- `src/ui/` and `src/main.js` — the five-step workbench and browser interactions.
- `scripts/` — static build, local server, desktop contracts, and release assembly.
- `docs/` — policy sources, technical feasibility notes, and test evidence.

## Quick start

Requirements: Node.js 20+ (Node.js 24 is also supported) and pnpm.

```powershell
corepack enable
pnpm install
pnpm test:run
pnpm build
pnpm dev
```

Open `http://127.0.0.1:4173` after the development server starts. Desktop commands are:

```powershell
pnpm desktop:electron
pnpm desktop:tauri
pnpm desktop:all
pnpm release:assemble
```

## Current verification

The published `v0.1.0` snapshot includes the existing automated suite and a successful static build. Run the commands below locally before making changes or publishing a new release:

```powershell
pnpm test:run
pnpm build
```

The next verification milestone is a broader edge-case suite and a quantitative benchmark over synthetic households. Those results will be reported only after they are generated and checked into the repository.

## Policy scope and limitations

The current model is labelled `2026-demo-v1` and covers resident individuals with comprehensive employment income. It does not verify employment relationships, income classification, housing or kinship evidence, sibling allocation agreements, or receipt authenticity. Housing rent is modelled as one primary work city with one spouse claiming; multiple-city rent is outside the demo scope. Medical expenses are entered for one family member at a time.

See [`docs/policy-sources.md`](docs/policy-sources.md), [`docs/technical-feasibility.md`](docs/technical-feasibility.md), and [`docs/test-report.md`](docs/test-report.md).

## Releases

Windows desktop binaries are published separately as GitHub Release assets. The `release/` directory contains the release manifest and SHA-256 checksums. Verify a downloaded asset with:

```powershell
Get-FileHash .\\TaxPilot-*.exe -Algorithm SHA256
```

## Roadmap

The upgrade sequence is deliberately focused on credibility and reproducibility:

1. Expand automated edge-case and regression coverage.
2. Add a synthetic-household benchmark comparing baseline and optimized allocations.
3. Add explicit MIT licensing and contributor-facing project metadata.
4. Trace rule IDs from policy sources through calculations, candidates, and explanations.
5. Add screenshots or a short demo GIF for portfolio readers.
6. Add GitHub Actions for install, test, build, and artifact checks.
7. Consider a natural-language input layer only after the deterministic engine remains the sole authority for tax calculations.

RAG, vector databases, agent orchestration, and extra UI features are intentionally lower priority until the evaluation and evidence layers are stronger.

## Privacy and security

TaxPilot has no server component, analytics, or remote tax API. Review the policy version and supporting documents before adapting the calculator for production use.

## License

The current repository has not yet declared an open-source license. A permissive license, such as MIT, is planned before the project is presented as reusable open source.
