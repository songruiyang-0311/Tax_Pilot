import test from 'node:test';
import assert from 'node:assert/strict';

import {
  calculateAnnualTax,
  calculateTaxFromTaxableIncome,
  findTaxBracket,
} from './taxCalculator.js';

test('taxable income at or below zero produces no tax', () => {
  const result = calculateAnnualTax({
    annualIncome: 50_000,
    specialDeduction: 0,
    additionalDeduction: 0,
    otherDeduction: 0,
    prepaidTax: 0,
  });

  assert.equal(result.taxableIncome, 0);
  assert.equal(result.taxPayable, 0);
  assert.equal(result.marginalRate, 0);
});

test('all seven annual comprehensive-income brackets use the correct quick deduction', () => {
  const cases = [
    [36_000, 1_080, 0.03],
    [100_000, 7_480, 0.10],
    [200_000, 23_080, 0.20],
    [350_000, 55_580, 0.25],
    [500_000, 97_080, 0.30],
    [800_000, 194_080, 0.35],
    [1_000_000, 268_080, 0.45],
  ];

  for (const [taxableIncome, expectedTax, expectedRate] of cases) {
    assert.equal(calculateTaxFromTaxableIncome(taxableIncome), expectedTax);
    assert.equal(findTaxBracket(taxableIncome).rate, expectedRate);
  }
});

test('annual tax result reports refund or additional tax as payable less prepaid', () => {
  const result = calculateAnnualTax({
    annualIncome: 300_000,
    specialDeduction: 40_000,
    additionalDeduction: 36_000,
    otherDeduction: 0,
    prepaidTax: 25_000,
  });

  assert.deepEqual(result, {
    taxableIncome: 164_000,
    taxPayable: 15_880,
    prepaidTax: 25_000,
    refundOrAdditionalTax: -9_120,
    marginalRate: 0.20,
  });
});
