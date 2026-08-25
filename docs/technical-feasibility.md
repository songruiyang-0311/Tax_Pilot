# Technical Feasibility

TaxPilot deliberately uses a dependency-light static architecture. A versioned policy table and pure functions are easier to test and explain than a model-generated tax answer. Candidate enumeration is small (normally at most 36 combinations), so every candidate can be recalculated in the browser.

## Design decisions

- Seven-bracket annual tax calculation is a pure function with boundary tests.
- Constraint validation handles ratios, caps, mutual exclusions, and invalid input.
- The optimizer enumerates candidates, fully recalculates both spouses, then applies a stable lexicographic ranking: valid candidates first, minimum household tax, fewest changes from the current filing, then a stable identifier.
- Reports are generated from structured results and can be downloaded or printed without a backend.
- No AI, telemetry, remote tax API, database, or persistent household storage is required.

## Deliberate scope limits

The demo excludes labor-income classification, non-resident and foreign income, annual-bonus comparison, pension lifecycle modelling, direct tax-system integration, and automated verification of housing, kinship, education, medical, or receipt evidence. These boundaries keep the demonstration deterministic and auditable.

## Production follow-up

Before production use, have tax professionals review the policy matrix and golden cases, version every policy update, add end-to-end tests, and connect each output claim to a dated source. Never treat the demo result as a filing decision without independent verification.
