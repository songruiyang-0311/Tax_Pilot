import test from 'node:test';
import assert from 'node:assert/strict';

import {
  calculateMedicalDeduction,
  validateFamily,
  validateRatioPair,
} from './constraintValidator.js';

const validFamily = () => ({
  spouses: {
    husband: {
      annualIncome: 300_000,
      specialDeduction: 40_000,
      prepaidTax: 25_000,
      elderCare: { enabled: true, onlyChild: false, annualDeduction: 18_000 },
    },
    wife: {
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

test('allocation ratios must total exactly 100 percent when a deduction is active', () => {
  assert.deepEqual(validateRatioPair({ husband: 1, wife: 0.5 }, true), {
    valid: false,
    message: '夫妻分配比例合计必须为100%。',
  });
  assert.deepEqual(validateRatioPair({ husband: 0.5, wife: 0.5 }, true), { valid: true });
});

test('housing loan interest and housing rent cannot be enabled together', () => {
  const family = validFamily();
  family.deductions.housingRent.enabled = true;
  const result = validateFamily(family);

  assert.equal(result.isValid, false);
  assert.ok(result.errors.some((error) => error.code === 'HOUSING_CONFLICT'));
});

test('elder-care annual deduction respects only-child and non-only-child caps', () => {
  const family = validFamily();
  family.spouses.husband.elderCare.annualDeduction = 18_001;
  let result = validateFamily(family);
  assert.ok(result.errors.some((error) => error.code === 'ELDER_CAP'));

  family.spouses.husband.elderCare.onlyChild = true;
  family.spouses.husband.elderCare.annualDeduction = 36_000;
  result = validateFamily(family);
  assert.equal(result.errors.some((error) => error.code === 'ELDER_CAP'), false);
});

test('medical deduction applies the 15000 threshold and 80000 annual cap', () => {
  assert.equal(calculateMedicalDeduction(14_000), 0);
  assert.equal(calculateMedicalDeduction(20_000), 5_000);
  assert.equal(calculateMedicalDeduction(120_000), 80_000);
});

test('negative monetary inputs are blocking errors', () => {
  const family = validFamily();
  family.spouses.wife.annualIncome = -1;
  const result = validateFamily(family);

  assert.ok(result.errors.some((error) => error.code === 'NEGATIVE_VALUE'));
});

test('deduction counts and months must stay within whole-number policy bounds', () => {
  const family = validFamily();
  family.deductions.childEducation.months = 120;
  family.deductions.infantCare.count = 1.5;
  family.deductions.housingLoan.months = 12.5;

  const result = validateFamily(family);

  assert.equal(result.isValid, false);
  assert.ok(result.errors.some((error) => error.code === 'CHILD_MONTHS_RANGE'));
  assert.ok(result.errors.some((error) => error.code === 'INFANT_COUNT_RANGE'));
  assert.ok(result.errors.some((error) => error.code === 'LOAN_MONTHS_RANGE'));
});

test('count and month activation fields must either both be zero or both be positive', () => {
  const family = validFamily();
  family.deductions.infantCare.count = 1;
  family.deductions.infantCare.months = 0;

  const result = validateFamily(family);

  assert.equal(result.isValid, false);
  assert.ok(result.errors.some((error) => error.code === 'INFANT_ACTIVE_STATE'));
});

test('housing rent standard must use an official demo tier', () => {
  const family = validFamily();
  family.deductions.housingLoan.enabled = false;
  family.deductions.housingRent.enabled = true;
  family.deductions.housingRent.months = 12;
  family.deductions.housingRent.monthlyStandard = 999;

  const result = validateFamily(family);

  assert.equal(result.isValid, false);
  assert.ok(result.errors.some((error) => error.code === 'RENT_STANDARD'));
});
