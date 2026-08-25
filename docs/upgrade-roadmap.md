# TaxPilot Upgrade Roadmap

This roadmap follows the project review in `TaxPilot_后期_项目优化建议与改进路线.md`. The ordering prioritizes credibility, reproducibility, and technical evidence over feature count.

## Phase 0: Repository narrative (completed in this iteration)

**Output:** An English README that positions TaxPilot as a deterministic, constraint-aware optimization engine.

**Acceptance checks:**

- The README explains the computational pipeline and optimization objective.
- It distinguishes current verified capabilities from future work.
- It documents scope, limitations, local execution, releases, and privacy.

## Phase 1: Test depth and regression coverage

**Goal:** Make policy boundaries and optimizer behavior credible to a reviewer.

**Files:**

- Add focused tests under `src/domain/` for bracket boundaries, zero-tax cases, deduction caps, ratio constraints, mutual exclusions, extreme income gaps, equal-income ties, and no-improvement cases.
- Extend `src/appShell.test.js` for blocking and warning states visible in the five-step workflow.
- Keep test fixtures in `src/domain/sampleFamilies.js` or add a dedicated fixture module when a case is reused by more than one test.
- Update `docs/test-report.md` with the exact test count and named scenario groups after the suite is run.

**Verification:**

```powershell
pnpm test:run
pnpm build
```

**Done when:** every newly added case has a deterministic expected result, the full suite passes, and the report matches the observed test count.

## Phase 2: Synthetic-household quantitative benchmark

**Goal:** Demonstrate when optimization improves on a transparent baseline.

**Files:**

- Add `scripts/benchmark.mjs` to generate a seeded set of 100-1,000 synthetic households.
- Add `scripts/benchmark.test.mjs` for seed reproducibility, schema validity, and baseline/optimized comparison invariants.
- Reuse exported domain functions from `src/domain/` rather than duplicating tax logic.
- Write machine-readable output to `benchmarks/results.json` and a concise interpretation to `benchmarks/README.md`.
- If charts are added, generate them from the JSON result and commit only final, reviewable assets.

**Required metrics:** average, median, and maximum tax reduction; percentage improved; percentage unchanged; and the distribution by income ratio.

**Verification:**

```powershell
node scripts/benchmark.mjs --seed 20260825 --count 500
node --test scripts/benchmark.test.mjs
```

**Done when:** rerunning with the same seed produces byte-stable results and the README links to a checked-in benchmark with methodology and limitations.

## Phase 3: License and portfolio metadata

**Goal:** Make reuse and attribution terms unambiguous.

**Files:**

- Add a root `LICENSE` containing the MIT text with the repository owner and year.
- Update the README license section and repository description if needed.
- Add `.github/ISSUE_TEMPLATE/bug-report.md` only if issue intake is desired; keep templates minimal and English-only.

**Verification:**

```powershell
git diff --check
git grep -n "License\|MIT"
```

**Done when:** a visitor can identify the license, copyright holder, and project purpose without reading source code.

## Phase 4: Policy and evidence traceability

**Goal:** Connect each rule, calculation, candidate, and explanation to a stable policy identifier.

**Files:**

- Extend `src/domain/policy.js` with stable rule IDs and source references.
- Add a structured `src/domain/evidence.js` module that maps rule IDs to dated source URLs and scope notes.
- Update `src/domain/reportBuilder.js` to include the rule IDs and source references that affected the selected candidate.
- Add tests in `src/domain/reportBuilder.test.js` and a dedicated evidence test for complete references and deterministic ordering.
- Update `docs/policy-sources.md` with the rule-ID table.

**Verification:**

```powershell
pnpm test:run
pnpm build
```

**Done when:** a report can answer why a candidate is legal, which rule affected it, and where that rule is documented.

## Phase 5: Portfolio visuals

**Goal:** Let a GitHub visitor understand the workflow before installing the project.

**Files:**

- Capture one input-screen screenshot, one optimization-result screenshot, and one report screenshot from synthetic data.
- Store them under `docs/assets/` with descriptive English filenames.
- Add a compact visual walkthrough to the README; do not include real personal data.

**Verification:**

- Confirm each image renders from the GitHub README.
- Check that screenshots show the sequence `Input -> Compare -> Optimize -> Explain -> Report`.

**Done when:** the first README viewport communicates the product and technical workflow without requiring a local setup.

## Phase 6: GitHub Actions CI

**Goal:** Verify every push and pull request with the same commands used locally.

**Files:**

- Add `.github/workflows/ci.yml` for a supported Node.js matrix (start with Node.js 20 and 24).
- Enable Corepack, install with the lockfile, run `pnpm test:run`, and run `pnpm build`.
- Add a README status badge only after the workflow has passed on `main`.

**Verification:**

```powershell
pnpm test:run
pnpm build
```

Then verify the workflow succeeds for both the default branch and a pull request.

## Phase 7: Optional natural-language input

**Goal:** Add convenience without weakening deterministic correctness.

**Architecture constraint:** a language model may extract a structured household profile from user text, but the existing validator, tax engine, candidate enumerator, optimizer, and evidence-backed report remain authoritative. The model must never calculate tax or bypass validation.

**Prerequisites:** Phases 1-6 complete, a fixture-based extraction evaluation set, explicit privacy handling, and a visible “review extracted fields” step before calculation.

**Defer:** RAG, vector databases, autonomous agents, and backend services until there is a demonstrated evaluation need.

## Release discipline

Each phase should be delivered as a focused commit or pull request. Update `README.md`, `docs/test-report.md`, and release notes only with observed results. Create a new version tag after the full verification suite and build pass.
