import test from 'node:test';
import assert from 'node:assert/strict';

import {
  evaluateCurrentPlan,
  generateCandidatePlans,
  optimizeFamilyTax,
} from './familyOptimizer.js';
import { validateFamily } from './constraintValidator.js';

const incomeGapFamily = () => ({
  id: 'income-gap',
  name: '收入差异型家庭',
  spouses: {
    husband: {
      label: '丈夫',
      annualIncome: 300_000,
      specialDeduction: 40_000,
      prepaidTax: 25_000,
      elderCare: { enabled: true, onlyChild: false, annualDeduction: 18_000 },
    },
    wife: {
      label: '妻子',
      annualIncome: 160_000,
      specialDeduction: 25_000,
      prepaidTax: 8_000,
      elderCare: { enabled: false, onlyChild: false, annualDeduction: 0 },
    },
  },
  deductions: {
    childEducation: { count: 1, months: 12, current: { husband: 0.5, wife: 0.5 } },
    infantCare: { count: 0, months: 0, current: { husband: 0, wife: 0 } },
    housingLoan: { enabled: true, months: 12, currentHolder: 'husband' },
    housingRent: { enabled: false, months: 0, monthlyStandard: 1_500, currentHolder: 'wife' },
    medical: { expenseAfterInsurance: 0, currentHolder: 'husband' },
  },
});

test('optimizer assigns child education to the higher marginal-rate spouse in the supplied case', () => {
  const family = incomeGapFamily();
  const current = evaluateCurrentPlan(family);
  const result = optimizeFamilyTax(family);

  assert.deepEqual(result.recommendedPlan.plan.childEducation, { husband: 1, wife: 0 });
  assert.equal(current.familyTotalTax, 18_460);
  assert.equal(result.recommendedPlan.familyTotalTax, 17_260);
  assert.equal(result.savings, 1_200);
});

test('candidate generator produces only legal allocation plans', () => {
  const family = incomeGapFamily();
  const candidates = generateCandidatePlans(family);

  assert.equal(candidates.length, 6);
  assert.ok(candidates.every((plan) => plan.validation.isValid));
  assert.equal(validateFamily(family).isValid, true);
});

test('when total tax ties, optimizer prefers the current allocation with zero changes', () => {
  const family = incomeGapFamily();
  family.spouses.husband.annualIncome = 220_000;
  family.spouses.husband.specialDeduction = 30_000;
  family.spouses.husband.elderCare = { enabled: false, onlyChild: false, annualDeduction: 0 };
  family.spouses.wife.annualIncome = 220_000;
  family.spouses.wife.specialDeduction = 30_000;
  family.deductions.housingLoan.enabled = false;

  const result = optimizeFamilyTax(family);

  assert.equal(result.recommendedPlan.changes, 0);
  assert.deepEqual(result.recommendedPlan.plan.childEducation, { husband: 0.5, wife: 0.5 });
});

test('disabled elder-care entry is not included even if a stale amount remains', () => {
  const family = incomeGapFamily();
  family.spouses.husband.elderCare.enabled = false;
  const current = evaluateCurrentPlan(family);

  assert.equal(current.deductions.husband, 24_000);
  assert.equal(current.familyTotalTax, 22_060);
});

test('optimizer blocks a partially activated deduction instead of evaluating contradictory plans', () => {
  const family = incomeGapFamily();
  family.deductions.infantCare.count = 1;
  family.deductions.infantCare.months = 0;

  const result = optimizeFamilyTax(family);

  assert.equal(result.blocked, true);
  assert.equal(result.currentPlan, null);
  assert.equal(result.alternatives.length, 0);
});
