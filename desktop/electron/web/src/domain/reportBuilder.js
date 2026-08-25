import { POLICY_VERSION } from './policy.js';

const money = (value) => Number(value || 0).toLocaleString('zh-CN', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const percent = (value) => `${Math.round(Number(value || 0) * 100)}%`;

export function allocationLabel(ratio) {
  if (ratio.husband === 1) return '丈夫100%';
  if (ratio.wife === 1) return '妻子100%';
  if (ratio.husband === 0.5 && ratio.wife === 0.5) return '夫妻各50%';
  return '不适用';
}

export function buildExplanation(family, result) {
  if (result.blocked) {
    return result.validation.errors.map((error) => `计算已暂停：${error.message}`);
  }

  const lines = [];
  const current = result.currentPlan;
  const recommended = result.recommendedPlan;
  const currentChild = current.plan.childEducation;
  const recommendedChild = recommended.plan.childEducation;

  if (allocationLabel(currentChild) !== allocationLabel(recommendedChild)) {
    const husbandRate = current.spouses.husband.marginalRate;
    const wifeRate = current.spouses.wife.marginalRate;
    const holder = recommendedChild.husband === 1 ? '丈夫' : recommendedChild.wife === 1 ? '妻子' : '夫妻双方';
    lines.push(
      `建议将子女教育调整为${allocationLabel(recommendedChild)}。当前方案下丈夫边际税率为${percent(husbandRate)}，妻子为${percent(wifeRate)}；将扣除配置给${holder}后，系统对双方税额进行了完整重算。`,
    );
  }

  if (current.plan.housingHolder !== recommended.plan.housingHolder) {
    const holder = recommended.plan.housingHolder === 'husband' ? '丈夫' : '妻子';
    lines.push(`建议由${holder}填报住房相关扣除；推荐结果已计入双方扣除后的税率档位变化。`);
  }

  if (current.plan.medicalHolder !== recommended.plan.medicalHolder) {
    const holder = recommended.plan.medicalHolder === 'husband' ? '丈夫' : '妻子';
    lines.push(`建议由${holder}在年度汇算时填报家庭大病医疗扣除，并保留医保结算与费用凭证。`);
  }

  if (result.savings > 0) {
    lines.push(`相比当前方案，推荐方案预计降低家庭应纳税额${money(result.savings)}元。`);
  } else {
    lines.push('当前申报方式已是本演示规则范围内的最低家庭税负方案，无需为追求形式上的优化而调整。');
  }

  lines.push(`系统共复核${result.evaluatedPlanCount}个合法组合；税负相同时优先选择改动更少的方案。`);
  return lines;
}

export function buildActionChecklist(family) {
  const items = [
    '核对夫妻双方个人所得税 APP 中的收入、专项扣除和已预缴税额。',
    '确认夫妻双方对同一扣除项目的填报比例一致，避免重复申报。',
  ];
  if (family.deductions.childEducation.count > 0) {
    items.push('核对子女身份、受教育阶段和扣除年度，保留相关信息。');
  }
  if (family.deductions.infantCare.count > 0) {
    items.push('核对婴幼儿出生信息及扣除月份。');
  }
  if (family.deductions.housingLoan.enabled) {
    items.push('核对首套住房贷款条件、贷款合同和扣除期限。');
  }
  if (family.deductions.housingRent.enabled) {
    items.push('核对主要工作城市、家庭住房情况和住房租赁合同。');
  }
  if (family.spouses.husband.elderCare.enabled || family.spouses.wife.elderCare.enabled) {
    items.push('核对被赡养人年龄、亲属关系及非独生子女分摊约定。');
  }
  if (family.deductions.medical.expenseAfterInsurance > 0) {
    items.push('在年度汇算时核对医保结算记录和大病医疗可扣除金额。');
  }
  items.push('提交前再次核对政策适用年度；最终以个人所得税 APP 和主管税务机关口径为准。');
  return items;
}

export function buildMarkdownReport(family, result) {
  if (result.blocked) {
    const errors = result.validation.errors.map((error) => `- ${error.message}`).join('\n');
    return `# TaxPilot 家庭个税协同优化报告\n\n计算因合规校验未通过而暂停。\n\n${errors}\n`;
  }

  const explanation = buildExplanation(family, result);
  const checklist = buildActionChecklist(family);
  const assumptions = result.validation.assumptions;
  const warnings = result.validation.warnings;
  const current = result.currentPlan;
  const recommended = result.recommendedPlan;

  return `# TaxPilot 家庭个税协同优化报告

**案例：** ${family.name}  
**政策规则版本：** ${POLICY_VERSION}  
**生成口径：** 本地确定性规则计算

## 1. 家庭税负对比

| 指标 | 当前方案 | 推荐方案 |
|---|---:|---:|
| 丈夫应纳税额 | ${money(current.spouses.husband.taxPayable)}元 | ${money(recommended.spouses.husband.taxPayable)}元 |
| 妻子应纳税额 | ${money(current.spouses.wife.taxPayable)}元 | ${money(recommended.spouses.wife.taxPayable)}元 |
| 家庭总税负 | ${money(current.familyTotalTax)}元 | ${money(recommended.familyTotalTax)}元 |
| 相比当前方案 | - | 节税${money(result.savings)}元 |

## 2. 推荐配置

- 子女教育：${allocationLabel(recommended.plan.childEducation)}
- 婴幼儿照护：${allocationLabel(recommended.plan.infantCare)}
- 住房相关扣除：${recommended.plan.housingHolder === 'none' ? '不适用' : recommended.plan.housingHolder === 'husband' ? '丈夫填报' : '妻子填报'}
- 大病医疗：${recommended.plan.medicalHolder === 'none' ? '不适用' : recommended.plan.medicalHolder === 'husband' ? '丈夫填报' : '妻子填报'}

## 3. 推荐理由

${explanation.map((line) => `- ${line}`).join('\n')}

## 4. 年度汇算行动清单

${checklist.map((item) => `- [ ] ${item}`).join('\n')}

${warnings.length ? `## 5. 风险提示

${warnings.map((item) => `- ${item.message}`).join('\n')}

` : ''}## ${warnings.length ? '6' : '5'}. 适用假设与边界

${assumptions.map((item) => `- ${item}`).join('\n')}
- 本报告不判断劳动关系、收入性质、住房资格或赡养事实真伪。
- 本报告使用模拟数据，不构成个性化税务意见。

> 重要提示：本工具用于年度汇算前的模拟与合规检查，最终以个人所得税 APP、自然人电子税务局及主管税务机关的适用口径为准。
`;
}
