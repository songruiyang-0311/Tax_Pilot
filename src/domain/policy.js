export const POLICY_VERSION = '2026-demo-v1';
export const BASIC_DEDUCTION_ANNUAL = 60_000;

export const TAX_BRACKETS = Object.freeze([
  { upperBound: 36_000, rate: 0.03, quickDeduction: 0 },
  { upperBound: 144_000, rate: 0.10, quickDeduction: 2_520 },
  { upperBound: 300_000, rate: 0.20, quickDeduction: 16_920 },
  { upperBound: 420_000, rate: 0.25, quickDeduction: 31_920 },
  { upperBound: 660_000, rate: 0.30, quickDeduction: 52_920 },
  { upperBound: 960_000, rate: 0.35, quickDeduction: 85_920 },
  { upperBound: Number.POSITIVE_INFINITY, rate: 0.45, quickDeduction: 181_920 },
]);

export const DEDUCTION_RULES = Object.freeze({
  childEducation: { monthlyPerChild: 2_000, maxCount: 6, maxMonths: 12 },
  infantCare: { monthlyPerChild: 2_000, maxCount: 6, maxMonths: 12 },
  housingLoan: { monthly: 1_000 },
  housingRent: { monthlyStandards: Object.freeze([1_500, 1_100, 800]) },
  elderCare: {
    onlyChildAnnualCap: 36_000,
    nonOnlyChildAnnualCap: 18_000,
  },
  medical: {
    threshold: 15_000,
    annualCap: 80_000,
  },
});
