# Automated Test Report

The project uses the Node.js built-in test runner with test isolation disabled. The suite covers tax calculation boundaries, policy constraints, household optimization, report generation, desktop contracts, and key workbench states.

Representative cases include:

- seven-bracket tax rates and zero-tax lower bounds;
- refund/additional-payment reconciliation against prepayments;
- deduction allocation ratios and housing mutual exclusion;
- elder-support and medical caps;
- invalid numeric input and domain boundaries;
- legal-candidate filtering and stable tie-breaking;
- disabled deductions, incomplete periodic inputs, and risk-state rendering;
- report policy-version, assumptions, warnings, download, and print sections.

Run the checks before publishing:

```powershell
pnpm test:run
pnpm build
```
