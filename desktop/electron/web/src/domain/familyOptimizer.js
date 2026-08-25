import { DEDUCTION_RULES } from './policy.js';
import { calculateAnnualTax } from './taxCalculator.js';
import {
  calculateMedicalDeduction,
  isPeriodicDeductionActive,
  validateCandidatePlan,
  validateFamily,
} from './constraintValidator.js';

const RATIO_OPTIONS = Object.freeze([
  { husband: 1, wife: 0 },
  { husband: 0.5, wife: 0.5 },
  { husband: 0, wife: 1 },
]);

const inactiveRatio = Object.freeze({ husband: 0, wife: 0 });

function currentPlanFromFamily(family) {
  const housingActive = family.deductions.housingLoan.enabled || family.deductions.housingRent.enabled;
  const medicalActive = calculateMedicalDeduction(family.deductions.medical.expenseAfterInsurance) > 0;
  return {
    childEducation: isPeriodicDeductionActive(family.deductions.childEducation)
      ? { ...family.deductions.childEducation.current }
      : { ...inactiveRatio },
    infantCare: isPeriodicDeductionActive(family.deductions.infantCare)
      ? { ...family.deductions.infantCare.current }
      : { ...inactiveRatio },
    housingHolder: housingActive
      ? (family.deductions.housingLoan.enabled
        ? family.deductions.housingLoan.currentHolder
        : family.deductions.housingRent.currentHolder)
      : 'none',
    medicalHolder: medicalActive ? family.deductions.medical.currentHolder : 'none',
  };
}

function sameRatio(left, right) {
  return left.husband === right.husband && left.wife === right.wife;
}

function countChanges(plan, current) {
  let changes = 0;
  if (!sameRatio(plan.childEducation, current.childEducation)) changes += 1;
  if (!sameRatio(plan.infantCare, current.infantCare)) changes += 1;
  if (plan.housingHolder !== current.housingHolder) changes += 1;
  if (plan.medicalHolder !== current.medicalHolder) changes += 1;
  return changes;
}

function deductionAmounts(family, plan) {
  const childTotal = Number(family.deductions.childEducation.count || 0)
    * Number(family.deductions.childEducation.months || 0)
    * DEDUCTION_RULES.childEducation.monthlyPerChild;
  const infantTotal = Number(family.deductions.infantCare.count || 0)
    * Number(family.deductions.infantCare.months || 0)
    * DEDUCTION_RULES.infantCare.monthlyPerChild;
  const housingTotal = family.deductions.housingLoan.enabled
    ? Number(family.deductions.housingLoan.months || 0) * DEDUCTION_RULES.housingLoan.monthly
    : family.deductions.housingRent.enabled
      ? Number(family.deductions.housingRent.months || 0) * Number(family.deductions.housingRent.monthlyStandard || 0)
      : 0;
  const medicalTotal = calculateMedicalDeduction(family.deductions.medical.expenseAfterInsurance);

  const totals = { husband: 0, wife: 0 };
  for (const spouseKey of ['husband', 'wife']) {
    totals[spouseKey] += childTotal * plan.childEducation[spouseKey];
    totals[spouseKey] += infantTotal * plan.infantCare[spouseKey];
    const elderCare = family.spouses[spouseKey].elderCare;
    if (elderCare?.enabled) totals[spouseKey] += Number(elderCare.annualDeduction || 0);
  }
  if (plan.housingHolder !== 'none') totals[plan.housingHolder] += housingTotal;
  if (plan.medicalHolder !== 'none') totals[plan.medicalHolder] += medicalTotal;
  return totals;
}

export function evaluateFamilyPlan(family, plan) {
  const validation = validateCandidatePlan(plan, family);
  const current = currentPlanFromFamily(family);
  const amounts = deductionAmounts(family, plan);
  const spouses = {};

  for (const spouseKey of ['husband', 'wife']) {
    const spouse = family.spouses[spouseKey];
    spouses[spouseKey] = calculateAnnualTax({
      annualIncome: spouse.annualIncome,
      specialDeduction: spouse.specialDeduction,
      additionalDeduction: amounts[spouseKey],
      otherDeduction: 0,
      prepaidTax: spouse.prepaidTax,
    });
  }

  const familyTotalTax = spouses.husband.taxPayable + spouses.wife.taxPayable;
  return {
    id: [
      `c${plan.childEducation.husband}`,
      `i${plan.infantCare.husband}`,
      `h${plan.housingHolder}`,
      `m${plan.medicalHolder}`,
    ].join('-'),
    plan,
    validation,
    deductions: amounts,
    spouses,
    familyTotalTax,
    familyRefundOrAdditionalTax:
      spouses.husband.refundOrAdditionalTax + spouses.wife.refundOrAdditionalTax,
    changes: countChanges(plan, current),
  };
}

export function evaluateCurrentPlan(family) {
  return evaluateFamilyPlan(family, currentPlanFromFamily(family));
}

export function generateCandidatePlans(family) {
  const childOptions = isPeriodicDeductionActive(family.deductions.childEducation) ? RATIO_OPTIONS : [inactiveRatio];
  const infantOptions = isPeriodicDeductionActive(family.deductions.infantCare) ? RATIO_OPTIONS : [inactiveRatio];
  const housingActive = family.deductions.housingLoan.enabled || family.deductions.housingRent.enabled;
  const housingOptions = housingActive ? ['husband', 'wife'] : ['none'];
  const medicalActive = calculateMedicalDeduction(family.deductions.medical.expenseAfterInsurance) > 0;
  const medicalOptions = medicalActive ? ['husband', 'wife'] : ['none'];
  const plans = [];

  for (const childEducation of childOptions) {
    for (const infantCare of infantOptions) {
      for (const housingHolder of housingOptions) {
        for (const medicalHolder of medicalOptions) {
          const rawPlan = {
            childEducation: { ...childEducation },
            infantCare: { ...infantCare },
            housingHolder,
            medicalHolder,
          };
          const evaluated = evaluateFamilyPlan(family, rawPlan);
          if (evaluated.validation.isValid) plans.push(evaluated);
        }
      }
    }
  }
  return plans;
}

export function optimizeFamilyTax(family) {
  const validation = validateFamily(family);
  if (!validation.isValid) {
    return {
      blocked: true,
      validation,
      currentPlan: null,
      recommendedPlan: null,
      alternatives: [],
      savings: 0,
    };
  }

  const currentPlan = evaluateCurrentPlan(family);
  if (!currentPlan.validation.isValid) {
    return {
      blocked: true,
      validation: {
        ...validation,
        isValid: false,
        errors: [...validation.errors, ...currentPlan.validation.errors],
      },
      currentPlan: null,
      recommendedPlan: null,
      alternatives: [],
      savings: 0,
    };
  }
  const evaluated = generateCandidatePlans(family).sort((left, right) =>
    left.familyTotalTax - right.familyTotalTax
      || left.changes - right.changes
      || left.id.localeCompare(right.id),
  );
  const recommendedPlan = evaluated[0];

  return {
    blocked: false,
    validation,
    currentPlan,
    recommendedPlan,
    alternatives: evaluated.slice(1, 4),
    evaluatedPlanCount: evaluated.length,
    savings: currentPlan.familyTotalTax - recommendedPlan.familyTotalTax,
  };
}
