import { DEDUCTION_RULES } from './policy.js';

const ratioTotal = (ratio) => Number(ratio?.husband || 0) + Number(ratio?.wife || 0);

export function isPeriodicDeductionActive(deduction) {
  return Number(deduction?.count) > 0 && Number(deduction?.months) > 0;
}

export function validateRatioPair(ratio, active) {
  if (!active) return { valid: true };
  const values = [Number(ratio?.husband), Number(ratio?.wife)];
  const permitted = values.every((value) => value === 0 || value === 0.5 || value === 1);
  if (!permitted || Math.abs(ratioTotal(ratio) - 1) > 0.0001) {
    return { valid: false, message: '夫妻分配比例合计必须为100%。' };
  }
  return { valid: true };
}

export function calculateMedicalDeduction(expenseAfterInsurance) {
  const expense = Math.max(0, Number(expenseAfterInsurance || 0));
  return Math.min(
    DEDUCTION_RULES.medical.annualCap,
    Math.max(0, expense - DEDUCTION_RULES.medical.threshold),
  );
}

function monetaryValues(family) {
  const values = [];
  for (const spouseKey of ['husband', 'wife']) {
    const spouse = family.spouses[spouseKey];
    values.push(
      ['全年收入', spouse.annualIncome],
      ['五险一金等专项扣除', spouse.specialDeduction],
      ['已预缴税额', spouse.prepaidTax],
      ['赡养老人年度扣除', spouse.elderCare?.annualDeduction || 0],
    );
  }
  values.push(
    ['大病医疗医保后个人负担', family.deductions.medical.expenseAfterInsurance],
  );
  return values;
}

function validateWholeNumber(errors, { value, min, max, code, label }) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < min || number > max) {
    errors.push({ code, message: `${label}必须为${min}至${max}之间的整数。` });
  }
}

function validatePeriodicDeduction(errors, deduction, prefix, label, rules) {
  validateWholeNumber(errors, {
    value: deduction.count,
    min: 0,
    max: rules.maxCount,
    code: `${prefix}_COUNT_RANGE`,
    label: `${label}人数`,
  });
  validateWholeNumber(errors, {
    value: deduction.months,
    min: 0,
    max: rules.maxMonths,
    code: `${prefix}_MONTHS_RANGE`,
    label: `${label}扣除月数`,
  });

  const count = Number(deduction.count);
  const months = Number(deduction.months);
  if (Number.isFinite(count) && Number.isFinite(months) && (count === 0) !== (months === 0)) {
    errors.push({
      code: `${prefix}_ACTIVE_STATE`,
      message: `${label}人数与扣除月数必须同时为0，或同时大于0。`,
    });
  }
}

export function validateFamily(family) {
  const errors = [];
  const warnings = [];
  const assumptions = [
    '演示仅适用于中国大陆居民个人工资薪金综合所得年度汇算。',
    '住房、赡养老人和大病医疗资格由用户依据真实事实确认，系统仅校验演示范围内的金额与分配约束。',
    '住房租金按夫妻同一主要工作城市、仅一方享受的单住房场景建模。',
    '大病医疗每次仅录入一名家庭成员的医保后个人负担，不合并多名成员费用。',
  ];

  for (const [label, value] of monetaryValues(family)) {
    if (!Number.isFinite(Number(value)) || Number(value) < 0) {
      errors.push({ code: 'NEGATIVE_VALUE', message: `${label}不能为负数或非数字。` });
    }
  }

  const child = family.deductions.childEducation;
  validatePeriodicDeduction(errors, child, 'CHILD', '子女教育', DEDUCTION_RULES.childEducation);
  const childRatio = validateRatioPair(child.current, isPeriodicDeductionActive(child));
  if (!childRatio.valid) {
    errors.push({ code: 'CHILD_RATIO', message: `子女教育：${childRatio.message}` });
  }

  const infant = family.deductions.infantCare;
  validatePeriodicDeduction(errors, infant, 'INFANT', '婴幼儿照护', DEDUCTION_RULES.infantCare);
  const infantRatio = validateRatioPair(infant.current, isPeriodicDeductionActive(infant));
  if (!infantRatio.valid) {
    errors.push({ code: 'INFANT_RATIO', message: `婴幼儿照护：${infantRatio.message}` });
  }

  if (family.deductions.housingLoan.enabled && family.deductions.housingRent.enabled) {
    errors.push({
      code: 'HOUSING_CONFLICT',
      message: '住房贷款利息与住房租金在本演示口径下不可同时享受，请保留一项。',
    });
  }

  for (const [deduction, code, label] of [
    [family.deductions.housingLoan, 'LOAN_MONTHS_RANGE', '住房贷款扣除月数'],
    [family.deductions.housingRent, 'RENT_MONTHS_RANGE', '住房租金扣除月数'],
  ]) {
    if (!deduction.enabled) continue;
    validateWholeNumber(errors, { value: deduction.months, min: 1, max: 12, code, label });
    if (!['husband', 'wife'].includes(deduction.currentHolder)) {
      errors.push({ code: 'HOUSING_HOLDER', message: `${label.replace('扣除月数', '')}必须指定夫妻一方填报。` });
    }
  }

  if (family.deductions.housingRent.enabled
    && !DEDUCTION_RULES.housingRent.monthlyStandards.includes(Number(family.deductions.housingRent.monthlyStandard))) {
    errors.push({ code: 'RENT_STANDARD', message: '住房租金月度标准必须选择1,500元、1,100元或800元。' });
  }

  for (const spouseKey of ['husband', 'wife']) {
    const spouse = family.spouses[spouseKey];
    const elder = spouse.elderCare;
    if (!elder?.enabled) continue;
    const cap = elder.onlyChild
      ? DEDUCTION_RULES.elderCare.onlyChildAnnualCap
      : DEDUCTION_RULES.elderCare.nonOnlyChildAnnualCap;
    if (Number(elder.annualDeduction) > cap) {
      errors.push({
        code: 'ELDER_CAP',
        message: `${spouse.label || spouseKey}赡养老人年度扣除超过演示上限${cap.toLocaleString('zh-CN')}元。`,
      });
    }
  }

  const medicalExpense = Number(family.deductions.medical.expenseAfterInsurance || 0);
  if (calculateMedicalDeduction(medicalExpense) > 0
    && !['husband', 'wife'].includes(family.deductions.medical.currentHolder)) {
    errors.push({ code: 'MEDICAL_HOLDER', message: '大病医疗扣除必须指定夫妻一方填报。' });
  }
  if (medicalExpense > 0 && calculateMedicalDeduction(medicalExpense) === 0) {
    warnings.push({
      code: 'MEDICAL_THRESHOLD',
      message: '大病医疗医保后个人负担未超过15,000元，本演示计算的可扣除额为0。',
    });
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    assumptions,
  };
}

export function validateCandidatePlan(plan, family) {
  const errors = [];
  const childActive = isPeriodicDeductionActive(family.deductions.childEducation);
  const infantActive = isPeriodicDeductionActive(family.deductions.infantCare);
  for (const [key, active, label] of [
    ['childEducation', childActive, '子女教育'],
    ['infantCare', infantActive, '婴幼儿照护'],
  ]) {
    const result = validateRatioPair(plan[key], active);
    if (!result.valid) errors.push({ code: `${key.toUpperCase()}_RATIO`, message: `${label}：${result.message}` });
  }
  const housingActive = family.deductions.housingLoan.enabled || family.deductions.housingRent.enabled;
  if (housingActive && !['husband', 'wife'].includes(plan.housingHolder)) {
    errors.push({ code: 'HOUSING_HOLDER', message: '住房扣除必须由夫妻一方填报。' });
  }
  const medicalActive = calculateMedicalDeduction(family.deductions.medical.expenseAfterInsurance) > 0;
  if (medicalActive && !['husband', 'wife'].includes(plan.medicalHolder)) {
    errors.push({ code: 'MEDICAL_HOLDER', message: '大病医疗扣除必须指定填报人。' });
  }
  return { isValid: errors.length === 0, errors };
}
