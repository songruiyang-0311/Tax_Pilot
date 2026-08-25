import test from 'node:test';
import assert from 'node:assert/strict';

import { SAMPLE_FAMILIES } from './domain/sampleFamilies.js';
import { optimizeFamilyTax } from './domain/familyOptimizer.js';
import {
  STEPS,
  renderCurrentPlan,
  renderEligibility,
  renderOptimization,
  renderReport,
  renderStepRail,
} from './ui/templates.js';

test('default sample is a ready-to-run income-gap household', () => {
  const family = structuredClone(SAMPLE_FAMILIES[0]);
  const result = optimizeFamilyTax(family);

  assert.equal(family.name, '收入差异型家庭');
  assert.equal(result.blocked, false);
  assert.equal(result.savings, 1_200);
});

test('step rail exposes all five workflow stages and marks the current one', () => {
  const markup = renderStepRail(STEPS, 2);

  for (const label of ['家庭画像', '扣除资格', '当前方案', '优化结果', '合规报告']) {
    assert.match(markup, new RegExp(label));
  }
  assert.match(markup, /aria-current="step"/);
});

test('current and optimization views show the expected quantified result', () => {
  const family = structuredClone(SAMPLE_FAMILIES[0]);
  const result = optimizeFamilyTax(family);

  assert.match(renderCurrentPlan(family, result), /18,460/);
  const optimization = renderOptimization(family, result);
  assert.match(optimization, /17,260/);
  assert.match(optimization, /1,200/);
  assert.match(optimization, /合法组合/);
});

test('invalid loan-rent sample renders a blocking policy alert', () => {
  const family = structuredClone(SAMPLE_FAMILIES[2]);
  const result = optimizeFamilyTax(family);
  const markup = renderCurrentPlan(family, result);

  assert.equal(result.blocked, true);
  assert.match(markup, /住房贷款利息与住房租金/);
  assert.match(markup, /先修正资料/);
});

test('report view contains download and print controls', () => {
  const family = structuredClone(SAMPLE_FAMILIES[0]);
  const result = optimizeFamilyTax(family);
  const markup = renderReport(family, result);

  assert.match(markup, /data-action="download-report"/);
  assert.match(markup, /data-action="print-report"/);
  assert.match(markup, /年度汇算行动清单/);
});

test('eligibility view binds rent holder separately and surfaces validation feedback', () => {
  const family = structuredClone(SAMPLE_FAMILIES[0]);
  family.deductions.housingLoan.enabled = false;
  family.deductions.housingRent.enabled = true;
  family.deductions.housingRent.months = 12;
  family.deductions.medical.expenseAfterInsurance = 10_000;
  const result = optimizeFamilyTax(family);

  const markup = renderEligibility(family, result);

  assert.match(markup, /data-path="deductions\.housingRent\.currentHolder"/);
  assert.match(markup, /未超过15,000元/);
});
