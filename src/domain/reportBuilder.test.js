import test from 'node:test';
import assert from 'node:assert/strict';

import { optimizeFamilyTax } from './familyOptimizer.js';
import { buildExplanation, buildMarkdownReport } from './reportBuilder.js';

const family = {
  id: 'income-gap',
  name: '收入差异型家庭',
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
};

test('explanation identifies the changed deduction and quantified benefit', () => {
  const result = optimizeFamilyTax(family);
  const explanation = buildExplanation(family, result);

  assert.ok(explanation.some((line) => line.includes('子女教育')));
  assert.ok(explanation.some((line) => line.includes('1,200')));
  assert.ok(explanation.some((line) => line.includes('边际税率')));
});

test('Markdown report contains tax comparison, policy version, assumptions and filing checklist', () => {
  const result = optimizeFamilyTax(family);
  const report = buildMarkdownReport(family, result);

  assert.match(report, /^# TaxPilot 家庭个税协同优化报告/m);
  assert.match(report, /2026-demo-v1/);
  assert.match(report, /18,460/);
  assert.match(report, /17,260/);
  assert.match(report, /夫妻双方个人所得税 APP/);
  assert.match(report, /演示仅适用于中国大陆居民个人/);
  assert.match(report, /最终以个人所得税 APP/);
});

test('Markdown report carries non-blocking policy warnings into the deliverable', () => {
  const warningFamily = structuredClone(family);
  warningFamily.deductions.medical.expenseAfterInsurance = 10_000;
  const result = optimizeFamilyTax(warningFamily);
  const report = buildMarkdownReport(warningFamily, result);

  assert.match(report, /风险提示/);
  assert.match(report, /未超过15,000元/);
});
