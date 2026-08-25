import {
  BASIC_DEDUCTION_ANNUAL,
  TAX_BRACKETS,
} from './policy.js';

const roundMoney = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

export function findTaxBracket(taxableIncome) {
  const normalized = Math.max(0, Number(taxableIncome) || 0);
  return TAX_BRACKETS.find(({ upperBound }) => normalized <= upperBound);
}

export function calculateTaxFromTaxableIncome(taxableIncome) {
  const normalized = Math.max(0, Number(taxableIncome) || 0);
  if (normalized === 0) return 0;
  const bracket = findTaxBracket(normalized);
  return roundMoney(Math.max(0, normalized * bracket.rate - bracket.quickDeduction));
}

export function calculateAnnualTax(input) {
  const taxableIncome = Math.max(
    0,
    Number(input.annualIncome || 0)
      - BASIC_DEDUCTION_ANNUAL
      - Number(input.specialDeduction || 0)
      - Number(input.additionalDeduction || 0)
      - Number(input.otherDeduction || 0),
  );
  const taxPayable = calculateTaxFromTaxableIncome(taxableIncome);
  const prepaidTax = Number(input.prepaidTax || 0);

  return {
    taxableIncome: roundMoney(taxableIncome),
    taxPayable,
    prepaidTax: roundMoney(prepaidTax),
    refundOrAdditionalTax: roundMoney(taxPayable - prepaidTax),
    marginalRate: taxableIncome === 0 ? 0 : findTaxBracket(taxableIncome).rate,
  };
}
