export const SAMPLE_FAMILIES = Object.freeze([
  {
    id: 'income-gap',
    name: '收入差异型家庭',
    description: '夫妻边际税率不同，适合展示家庭协同配置的量化价值。',
    spouses: {
      husband: {
        label: '丈夫', annualIncome: 300_000, specialDeduction: 40_000, prepaidTax: 25_000,
        elderCare: { enabled: true, onlyChild: false, annualDeduction: 18_000 },
      },
      wife: {
        label: '妻子', annualIncome: 160_000, specialDeduction: 25_000, prepaidTax: 8_000,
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
  },
  {
    id: 'balanced-income',
    name: '收入接近型家庭',
    description: '夫妻收入和扣除接近，用于证明系统不会制造无意义调整。',
    spouses: {
      husband: {
        label: '丈夫', annualIncome: 220_000, specialDeduction: 30_000, prepaidTax: 12_000,
        elderCare: { enabled: false, onlyChild: false, annualDeduction: 0 },
      },
      wife: {
        label: '妻子', annualIncome: 220_000, specialDeduction: 30_000, prepaidTax: 12_000,
        elderCare: { enabled: false, onlyChild: false, annualDeduction: 0 },
      },
    },
    deductions: {
      childEducation: { count: 1, months: 12, current: { husband: 0.5, wife: 0.5 } },
      infantCare: { count: 0, months: 0, current: { husband: 0, wife: 0 } },
      housingLoan: { enabled: false, months: 0, currentHolder: 'husband' },
      housingRent: { enabled: false, months: 0, monthlyStandard: 1_500, currentHolder: 'wife' },
      medical: { expenseAfterInsurance: 0, currentHolder: 'husband' },
    },
  },
  {
    id: 'compliance-risk',
    name: '合规风险型家庭',
    description: '故意同时启用住房贷款利息与住房租金，展示政策拦截能力。',
    spouses: {
      husband: {
        label: '丈夫', annualIncome: 280_000, specialDeduction: 38_000, prepaidTax: 22_000,
        elderCare: { enabled: false, onlyChild: false, annualDeduction: 0 },
      },
      wife: {
        label: '妻子', annualIncome: 190_000, specialDeduction: 28_000, prepaidTax: 9_000,
        elderCare: { enabled: false, onlyChild: false, annualDeduction: 0 },
      },
    },
    deductions: {
      childEducation: { count: 1, months: 12, current: { husband: 0.5, wife: 0.5 } },
      infantCare: { count: 0, months: 0, current: { husband: 0, wife: 0 } },
      housingLoan: { enabled: true, months: 12, currentHolder: 'husband' },
      housingRent: { enabled: true, months: 12, monthlyStandard: 1_500, currentHolder: 'wife' },
      medical: { expenseAfterInsurance: 0, currentHolder: 'husband' },
    },
  },
]);

export function cloneSample(sampleId = SAMPLE_FAMILIES[0].id) {
  const sample = SAMPLE_FAMILIES.find(({ id }) => id === sampleId) || SAMPLE_FAMILIES[0];
  return structuredClone(sample);
}
