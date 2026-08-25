# TaxPilot

TaxPilot is a deterministic annual individual-income-tax planning demo for dual-income families in mainland China. It compares lawful allocation choices for eligible additional deductions and explains the recommended configuration, estimated tax difference, assumptions, and filing checklist.

> This project is an educational prototype, not tax, legal, accounting, or filing advice. Always confirm current rules and evidence with the official Individual Income Tax app, the online tax bureau, or a qualified professional.

## What it does

- Captures household income, prepayments, social-insurance and housing inputs.
- Validates deduction eligibility, mutual exclusions, ratios, and annual caps.
- Calculates annual comprehensive-income tax with a versioned demo policy.
- Enumerates lawful candidate configurations, ranks them, and explains the result.
- Produces a printable or downloadable Markdown compliance report.
- Runs as a browser app and as Electron or Tauri Windows desktop builds.

## Architecture

```text
household input -> policy validation -> tax engine -> candidate enumeration
                 -> optimizer/ranking -> explanation and report
```

The core is implemented as dependency-free ES modules. See `src/domain/` for policy, calculation, validation, optimization, and report modules.

## Quick start

Requirements: Node.js 20+ (Node.js 24 is also supported) and pnpm.

```powershell
corepack enable
pnpm install
pnpm test:run
pnpm build
pnpm dev
```

Open `http://127.0.0.1:4173`. The app runs entirely in the browser; family data is kept in memory and is not sent to a backend.

Desktop commands: `pnpm desktop:electron`, `pnpm desktop:tauri`, `pnpm desktop:all`, and `pnpm release:assemble`.

## Demo workflow

1. Enter the family profile and annual income details.
2. Configure children, housing, medical, and elder-support deductions.
3. Review current tax and estimated refund or additional payment.
4. Compare lawful alternatives and inspect the recommendation rationale.
5. Download or print the compliance report and action checklist.

The built-in examples cover income-unequal, income-similar, and constraint-risk households.

## Scope and limitations

The current model is labelled `2026-demo-v1` and covers resident individuals with comprehensive employment income. It does not verify employment relationships, income classification, housing or kinship evidence, sibling allocation agreements, or receipt authenticity. Housing rent is modelled as one primary work city with one spouse claiming; multiple-city rent is outside the demo scope. Medical expenses are entered for one family member at a time.

See the English documentation in [`docs/`](docs/) for policy sources, feasibility notes, and test evidence.

## Releases

Windows desktop binaries are published separately as GitHub Release assets. The `release/` directory contains the manifest and SHA-256 checksums. Verify a downloaded asset with `Get-FileHash .\\TaxPilot-*.exe -Algorithm SHA256`.

## Privacy and security

TaxPilot has no server component, analytics, or remote tax API. Do not enter real taxpayer information into a public demonstration environment. Review the policy version and supporting documents before adapting the calculator for production use.

## License

No open-source license has been declared yet. Until a license is added, all rights are reserved by the repository owner.
