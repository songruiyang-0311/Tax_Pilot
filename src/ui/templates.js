import { buildActionChecklist, buildExplanation, allocationLabel } from '../domain/reportBuilder.js';
import { POLICY_VERSION } from '../domain/policy.js';
import { SAMPLE_FAMILIES } from '../domain/sampleFamilies.js';
import { allocationValue, formatMoney, formatRate, holderLabel } from './format.js';

export const STEPS = Object.freeze([
  { label: '家庭画像', eyebrow: 'STEP 01', description: '录入夫妻收入与专项扣除' },
  { label: '扣除资格', eyebrow: 'STEP 02', description: '确认家庭事项与当前填报' },
  { label: '当前方案', eyebrow: 'STEP 03', description: '建立年度汇算比较基准' },
  { label: '优化结果', eyebrow: 'STEP 04', description: '比较合法组合与推荐理由' },
  { label: '合规报告', eyebrow: 'STEP 05', description: '形成申报清单与政策边界' },
]);

const selected = (value, expected) => value === expected ? ' selected' : '';
const checked = (value) => value ? ' checked' : '';

function numberField(label, path, value, hint = '', options = {}) {
  const { min = 0, max = '', step = 1, suffix = '元' } = options;
  return `<label class="field">
    <span class="field-label">${label}</span>
    <span class="input-wrap">
      <input type="number" data-path="${path}" value="${value}" min="${min}" ${max !== '' ? `max="${max}"` : ''} step="${step}" />
      <span class="input-suffix">${suffix}</span>
    </span>
    ${hint ? `<small>${hint}</small>` : ''}
  </label>`;
}

function toggle(label, path, value, detail) {
  return `<label class="toggle-row">
    <span><strong>${label}</strong><small>${detail}</small></span>
    <input class="toggle-input" type="checkbox" data-path="${path}"${checked(value)} />
    <span class="toggle-control" aria-hidden="true"></span>
  </label>`;
}

function allocationSelect(label, path, ratio) {
  const value = allocationValue(ratio);
  return `<label class="field field-wide">
    <span class="field-label">${label}</span>
    <select data-allocation="${path}">
      <option value="husband"${selected(value, 'husband')}>丈夫100%</option>
      <option value="split"${selected(value, 'split')}>夫妻各50%</option>
      <option value="wife"${selected(value, 'wife')}>妻子100%</option>
    </select>
  </label>`;
}

export function renderStepRail(steps, currentStep) {
  return `<nav class="step-rail" aria-label="TaxPilot流程">
    <div class="rail-brand">
      <span class="brand-mark">T</span>
      <span><strong>TaxPilot</strong><small>家庭个税协同优化器</small></span>
    </div>
    <div class="rail-steps">
      ${steps.map((step, index) => `<button class="rail-step${index === currentStep ? ' is-active' : ''}${index < currentStep ? ' is-complete' : ''}" data-step="${index}" ${index === currentStep ? 'aria-current="step"' : ''}>
        <span class="step-index">${index < currentStep ? '✓' : index + 1}</span>
        <span><strong>${step.label}</strong><small>${step.description}</small></span>
      </button>`).join('')}
    </div>
    <div class="rail-note">
      <span class="status-dot"></span>
      <span><strong>本地计算</strong><small>输入数据不会离开浏览器</small></span>
    </div>
  </nav>`;
}

function renderSpouse(spouseKey, spouse) {
  return `<article class="person-card">
    <header><span class="person-avatar">${spouseKey === 'husband' ? '夫' : '妻'}</span><span><strong>${spouse.label}</strong><small>居民个人 · 工资薪金</small></span></header>
    <div class="form-grid">
      ${numberField('全年综合所得收入', `spouses.${spouseKey}.annualIncome`, spouse.annualIncome, '演示仅处理工资薪金综合所得')}
      ${numberField('五险一金等专项扣除', `spouses.${spouseKey}.specialDeduction`, spouse.specialDeduction)}
      ${numberField('已预缴税额', `spouses.${spouseKey}.prepaidTax`, spouse.prepaidTax, '用于估算年度退税或补税')}
      ${numberField('赡养老人年度扣除', `spouses.${spouseKey}.elderCare.annualDeduction`, spouse.elderCare.annualDeduction, spouse.elderCare.onlyChild ? '独生子女演示上限36,000元' : '非独生子女个人演示上限18,000元')}
    </div>
    <div class="inline-options">
      ${toggle('享受赡养老人扣除', `spouses.${spouseKey}.elderCare.enabled`, spouse.elderCare.enabled, '资格与分摊事实由用户确认')}
      ${toggle('独生子女', `spouses.${spouseKey}.elderCare.onlyChild`, spouse.elderCare.onlyChild, '影响演示校验上限')}
    </div>
  </article>`;
}

export function renderFamilyProfile(family) {
  return `<section class="content-section">
    <div class="section-heading"><div><p class="eyebrow">夫妻信息</p><h2>建立家庭年度汇算基线</h2></div><p>金额均为年度口径。Demo 不采集身份证、银行卡或真实医疗明细。</p></div>
    <div class="person-grid">
      ${renderSpouse('husband', family.spouses.husband)}
      ${renderSpouse('wife', family.spouses.wife)}
    </div>
  </section>`;
}

function renderValidationFeedback(validation) {
  if (!validation) return '';
  const groups = [
    ['error', '需修正', validation.errors],
    ['warning', '请注意', validation.warnings],
  ].filter(([, , items]) => items.length > 0);
  if (groups.length === 0) {
    return '<div class="validation-feedback is-success"><strong>硬约束校验通过</strong><span>当前输入可以进入方案比较。</span></div>';
  }
  return groups.map(([tone, title, items]) => `<div class="validation-feedback is-${tone}" role="${tone === 'error' ? 'alert' : 'status'}"><strong>${title}</strong><ul>${items.map((item) => `<li>${item.message}</li>`).join('')}</ul></div>`).join('');
}

export function renderEligibility(family, result) {
  const d = family.deductions;
  return `<section class="content-section">
    <div class="section-heading"><div><p class="eyebrow">家庭事项</p><h2>把政策条件转换为可执行约束</h2></div><p>先判断能否享受，再比较由谁填报；系统不会通过改变收入性质来降低税负。</p></div>
    ${renderValidationFeedback(result?.validation)}
    <div class="rule-section">
      <div class="rule-title"><span class="rule-code">01</span><div><h3>子女教育与婴幼儿照护</h3><p>一方100%或夫妻各50%，同一项目比例合计必须为100%。</p></div></div>
      <div class="form-grid form-grid-3">
        ${numberField('接受教育子女数', 'deductions.childEducation.count', d.childEducation.count, '', { max: 6, suffix: '名' })}
        ${numberField('本年度扣除月数', 'deductions.childEducation.months', d.childEducation.months, '', { max: 12, suffix: '月' })}
        ${allocationSelect('当前子女教育分配', 'deductions.childEducation.current', d.childEducation.current)}
        ${numberField('3岁以下婴幼儿数', 'deductions.infantCare.count', d.infantCare.count, '', { max: 6, suffix: '名' })}
        ${numberField('本年度扣除月数', 'deductions.infantCare.months', d.infantCare.months, '', { max: 12, suffix: '月' })}
        ${allocationSelect('当前婴幼儿照护分配', 'deductions.infantCare.current', d.infantCare.current)}
      </div>
    </div>
    <div class="rule-section">
      <div class="rule-title"><span class="rule-code">02</span><div><h3>住房相关扣除</h3><p>住房贷款利息与住房租金在本 Demo 口径下互斥。</p></div></div>
      <div class="split-controls">
        <div class="toggle-stack">
          ${toggle('住房贷款利息', 'deductions.housingLoan.enabled', d.housingLoan.enabled, '1,000元/月；资格条件由用户确认')}
          ${toggle('住房租金', 'deductions.housingRent.enabled', d.housingRent.enabled, '按城市标准模拟；与贷款利息互斥')}
        </div>
        <div class="form-grid">
          ${numberField('贷款扣除月数', 'deductions.housingLoan.months', d.housingLoan.months, '', { max: 12, suffix: '月' })}
          <label class="field"><span class="field-label">贷款当前填报人</span><select data-path="deductions.housingLoan.currentHolder"><option value="husband"${selected(d.housingLoan.currentHolder, 'husband')}>丈夫</option><option value="wife"${selected(d.housingLoan.currentHolder, 'wife')}>妻子</option></select></label>
          <label class="field"><span class="field-label">租金月度标准</span><select data-path="deductions.housingRent.monthlyStandard" data-number="true"><option value="1500"${selected(d.housingRent.monthlyStandard, 1500)}>1,500元</option><option value="1100"${selected(d.housingRent.monthlyStandard, 1100)}>1,100元</option><option value="800"${selected(d.housingRent.monthlyStandard, 800)}>800元</option></select></label>
          ${numberField('租金扣除月数', 'deductions.housingRent.months', d.housingRent.months, '', { max: 12, suffix: '月' })}
          <label class="field"><span class="field-label">租金当前填报人</span><select data-path="deductions.housingRent.currentHolder"><option value="husband"${selected(d.housingRent.currentHolder, 'husband')}>丈夫</option><option value="wife"${selected(d.housingRent.currentHolder, 'wife')}>妻子</option></select></label>
        </div>
      </div>
    </div>
    <div class="rule-section">
      <div class="rule-title"><span class="rule-code">03</span><div><h3>大病医疗</h3><p>单名家庭成员医保目录范围内个人负担超过15,000元部分据实扣除，演示年度上限80,000元。</p></div></div>
      <div class="form-grid">
        ${numberField('医保后个人负担金额', 'deductions.medical.expenseAfterInsurance', d.medical.expenseAfterInsurance)}
        <label class="field"><span class="field-label">当前填报人</span><select data-path="deductions.medical.currentHolder"><option value="husband"${selected(d.medical.currentHolder, 'husband')}>丈夫</option><option value="wife"${selected(d.medical.currentHolder, 'wife')}>妻子</option></select></label>
      </div>
    </div>
  </section>`;
}

function renderRiskPanel(validation) {
  return `<section class="risk-panel" role="alert">
    <div class="risk-symbol">!</div>
    <div><p class="eyebrow">政策校验未通过</p><h2>先修正资料，再进行家庭优化</h2>
      <ul>${validation.errors.map((error) => `<li>${error.message}</li>`).join('')}</ul>
      <p>TaxPilot 不会为不满足硬约束的方案计算“最优税额”。</p>
    </div>
  </section>`;
}

function metric(label, value, note, tone = '') {
  return `<article class="metric ${tone}"><span>${label}</span><strong>${value}</strong><small>${note}</small></article>`;
}

function taxTable(plan) {
  return `<div class="table-wrap"><table><thead><tr><th>成员</th><th>应纳税所得额</th><th>边际税率</th><th>应纳税额</th><th>预计退/补税</th></tr></thead><tbody>
    ${['husband', 'wife'].map((key) => `<tr><td>${key === 'husband' ? '丈夫' : '妻子'}</td><td>${formatMoney(plan.spouses[key].taxableIncome)}元</td><td>${formatRate(plan.spouses[key].marginalRate)}</td><td>${formatMoney(plan.spouses[key].taxPayable)}元</td><td class="${plan.spouses[key].refundOrAdditionalTax <= 0 ? 'positive-text' : 'risk-text'}">${plan.spouses[key].refundOrAdditionalTax <= 0 ? '预计退税' : '预计补税'} ${formatMoney(Math.abs(plan.spouses[key].refundOrAdditionalTax))}元</td></tr>`).join('')}
  </tbody></table></div>`;
}

export function renderCurrentPlan(family, result) {
  if (result.blocked) return renderRiskPanel(result.validation);
  const current = result.currentPlan;
  return `<section class="content-section">
    <div class="section-heading"><div><p class="eyebrow">当前填报基准</p><h2>先看家庭现在处于什么位置</h2></div><p>预扣预缴不等于年度最终税额；以下结果按全年综合所得重新计算。</p></div>
    <div class="metric-grid">
      ${metric('家庭总税负', `${formatMoney(current.familyTotalTax)}元`, '夫妻应纳税额合计')}
      ${metric('家庭预缴合计', `${formatMoney(family.spouses.husband.prepaidTax + family.spouses.wife.prepaidTax)}元`, '用于估算退补税')}
      ${metric('预计家庭退/补税', `${formatMoney(Math.abs(current.familyRefundOrAdditionalTax))}元`, current.familyRefundOrAdditionalTax <= 0 ? '预计合计退税' : '预计合计补税', current.familyRefundOrAdditionalTax <= 0 ? 'positive' : 'risk')}
    </div>
    <div class="subsection-heading"><h3>成员计算明细</h3><span>政策版本 ${POLICY_VERSION}</span></div>
    ${taxTable(current)}
    <div class="allocation-strip"><span><small>子女教育</small><strong>${allocationLabel(current.plan.childEducation)}</strong></span><span><small>婴幼儿照护</small><strong>${allocationLabel(current.plan.infantCare)}</strong></span><span><small>住房相关</small><strong>${holderLabel(current.plan.housingHolder)}</strong></span><span><small>大病医疗</small><strong>${holderLabel(current.plan.medicalHolder)}</strong></span></div>
  </section>`;
}

export function renderOptimization(family, result) {
  if (result.blocked) return renderRiskPanel(result.validation);
  const current = result.currentPlan;
  const recommended = result.recommendedPlan;
  const maxTax = Math.max(current.familyTotalTax, recommended.familyTotalTax, 1);
  const explanations = buildExplanation(family, result);
  return `<section class="content-section">
    ${result.validation.warnings.length ? renderValidationFeedback({ errors: [], warnings: result.validation.warnings }) : ''}
    <div class="result-banner"><div><p class="eyebrow">已完成合规约束求解</p><h2>${result.savings > 0 ? `预计家庭税负减少 ${formatMoney(result.savings)} 元` : '当前方案已处于最低税负'}</h2><p>系统复核${result.evaluatedPlanCount}个合法组合，并在税负相同时优先保留改动更少的方案。</p></div><span class="result-stamp">推荐</span></div>
    <div class="metric-grid">
      ${metric('当前家庭税负', `${formatMoney(current.familyTotalTax)}元`, '作为比较基准')}
      ${metric('推荐家庭税负', `${formatMoney(recommended.familyTotalTax)}元`, '完整重算后的结果', 'positive')}
      ${metric('合法组合', `${result.evaluatedPlanCount}个`, '非法组合不会进入排序')}
    </div>
    <div class="comparison-layout">
      <div class="comparison-chart"><h3>家庭税负对比</h3>
        <div class="bar-row"><span>当前方案</span><div class="bar-track"><div class="bar current" style="width:${(current.familyTotalTax / maxTax) * 100}%"></div></div><strong>${formatMoney(current.familyTotalTax)}元</strong></div>
        <div class="bar-row"><span>推荐方案</span><div class="bar-track"><div class="bar recommended" style="width:${(recommended.familyTotalTax / maxTax) * 100}%"></div></div><strong>${formatMoney(recommended.familyTotalTax)}元</strong></div>
      </div>
      <div class="recommendation-box"><h3>推荐配置</h3><dl><div><dt>子女教育</dt><dd>${allocationLabel(recommended.plan.childEducation)}</dd></div><div><dt>婴幼儿照护</dt><dd>${allocationLabel(recommended.plan.infantCare)}</dd></div><div><dt>住房相关</dt><dd>${holderLabel(recommended.plan.housingHolder)}</dd></div><div><dt>大病医疗</dt><dd>${holderLabel(recommended.plan.medicalHolder)}</dd></div></dl></div>
    </div>
    <div class="explanation-panel"><p class="eyebrow">为什么这样推荐</p><ol>${explanations.map((line) => `<li>${line}</li>`).join('')}</ol></div>
    <div class="subsection-heading"><h3>最接近的备选方案</h3><span>用于反事实比较</span></div>
    <div class="alternative-list">${result.alternatives.map((item, index) => `<article><span>0${index + 2}</span><div><strong>家庭税负 ${formatMoney(item.familyTotalTax)}元</strong><small>子女教育：${allocationLabel(item.plan.childEducation)} · 住房：${holderLabel(item.plan.housingHolder)}</small></div><em>比推荐方案高 ${formatMoney(item.familyTotalTax - recommended.familyTotalTax)}元</em></article>`).join('')}</div>
  </section>`;
}

export function renderReport(family, result) {
  if (result.blocked) return renderRiskPanel(result.validation);
  const explanations = buildExplanation(family, result);
  const checklist = buildActionChecklist(family);
  return `<section class="content-section report-view">
    <div class="report-toolbar"><div><p class="eyebrow">可交付结果</p><h2>家庭年度汇算行动报告</h2></div><div><button class="button secondary" data-action="print-report">打印 / 另存 PDF</button><button class="button primary" data-action="download-report">↓ 下载 Markdown</button></div></div>
    <article class="report-sheet" id="report-sheet">
      <header><div><span class="report-logo">T</span><strong>TaxPilot</strong></div><span>${POLICY_VERSION}</span></header>
      <div class="report-title"><p>家庭个税协同优化报告</p><h2>${family.name}</h2><small>本地确定性规则计算 · 模拟数据</small></div>
      <div class="report-summary"><span><small>当前税负</small><strong>${formatMoney(result.currentPlan.familyTotalTax)}元</strong></span><span><small>推荐税负</small><strong>${formatMoney(result.recommendedPlan.familyTotalTax)}元</strong></span><span><small>预计节税</small><strong>${formatMoney(result.savings)}元</strong></span></div>
      <section><h3>推荐理由</h3><ol>${explanations.map((line) => `<li>${line}</li>`).join('')}</ol></section>
      <section><h3>年度汇算行动清单</h3><ul class="checklist">${checklist.map((item) => `<li><span></span>${item}</li>`).join('')}</ul></section>
      ${result.validation.warnings.length ? `<section><h3>风险提示</h3><ul>${result.validation.warnings.map((item) => `<li>${item.message}</li>`).join('')}</ul></section>` : ''}
      <section class="assumption-box"><h3>适用假设与边界</h3><ul>${result.validation.assumptions.map((item) => `<li>${item}</li>`).join('')}<li>本报告使用模拟数据，不构成个性化税务意见。</li></ul></section>
      <footer>最终以个人所得税 APP、自然人电子税务局及主管税务机关适用口径为准。</footer>
    </article>
  </section>`;
}

function renderSampleSelect(sampleId) {
  return `<label class="sample-select"><span>演示案例</span><select data-action="select-sample">${SAMPLE_FAMILIES.map((sample) => `<option value="${sample.id}"${selected(sample.id, sampleId)}>${sample.name}</option>`).join('')}</select></label>`;
}

export function renderApp({ family, result, currentStep, sampleId }) {
  const step = STEPS[currentStep];
  const renderers = [renderFamilyProfile, renderEligibility, renderCurrentPlan, renderOptimization, renderReport];
  const content = renderers[currentStep](family, result);
  return `<div class="app-shell">
    ${renderStepRail(STEPS, currentStep)}
    <main class="workspace">
      <header class="workspace-header"><div><p class="eyebrow">${step.eyebrow}</p><h1>${step.label}</h1><p>${step.description}</p></div>${renderSampleSelect(sampleId)}</header>
      <div class="sample-context"><span>${family.name}</span><p>${family.description}</p><button class="text-button" data-action="reset-sample">恢复示例数据</button></div>
      <div class="workspace-content">${content}</div>
      <footer class="workspace-nav">
        <button class="button secondary" data-action="previous"${currentStep === 0 ? ' disabled' : ''}>← 上一步</button>
        <span>${currentStep + 1} / ${STEPS.length}</span>
        <button class="button primary" data-action="next"${currentStep === STEPS.length - 1 ? ' disabled' : ''}>${currentStep === 2 ? '生成优化方案' : '下一步'} →</button>
      </footer>
    </main>
  </div>`;
}
