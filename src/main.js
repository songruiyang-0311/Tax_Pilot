import { optimizeFamilyTax } from './domain/familyOptimizer.js';
import { buildMarkdownReport } from './domain/reportBuilder.js';
import { cloneSample, SAMPLE_FAMILIES } from './domain/sampleFamilies.js';
import { renderApp, STEPS } from './ui/templates.js';

const root = document.querySelector('#root');
let sampleId = SAMPLE_FAMILIES[0].id;
let family = cloneSample(sampleId);
let currentStep = 0;

function setPath(target, path, value) {
  const keys = path.split('.');
  let cursor = target;
  for (const key of keys.slice(0, -1)) cursor = cursor[key];
  cursor[keys.at(-1)] = value;
}

function ratioFromValue(value) {
  if (value === 'husband') return { husband: 1, wife: 0 };
  if (value === 'wife') return { husband: 0, wife: 1 };
  return { husband: 0.5, wife: 0.5 };
}

function render({ preserveScroll = false } = {}) {
  const scrollY = window.scrollY;
  const result = optimizeFamilyTax(family);
  root.innerHTML = renderApp({ family, result, currentStep, sampleId });
  document.title = `${STEPS[currentStep].label} | TaxPilot`;
  if (preserveScroll) window.scrollTo({ top: scrollY });
  else window.scrollTo({ top: 0, behavior: 'smooth' });
}

function downloadReport() {
  const report = buildMarkdownReport(family, optimizeFamilyTax(family));
  const blob = new Blob([report], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `TaxPilot_${family.name}_合规报告.md`;
  anchor.click();
  URL.revokeObjectURL(url);
}

root.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  const step = button.dataset.step;
  if (step !== undefined) {
    currentStep = Number(step);
    render();
    return;
  }
  switch (button.dataset.action) {
    case 'previous':
      currentStep = Math.max(0, currentStep - 1);
      render();
      break;
    case 'next':
      currentStep = Math.min(STEPS.length - 1, currentStep + 1);
      render();
      break;
    case 'reset-sample':
      family = cloneSample(sampleId);
      render({ preserveScroll: true });
      break;
    case 'download-report':
      downloadReport();
      break;
    case 'print-report':
      window.print();
      break;
    default:
      break;
  }
});

root.addEventListener('change', (event) => {
  const input = event.target;
  if (input.dataset.action === 'select-sample') {
    sampleId = input.value;
    family = cloneSample(sampleId);
    currentStep = 0;
    render();
    return;
  }
  if (input.dataset.allocation) {
    setPath(family, input.dataset.allocation, ratioFromValue(input.value));
    render({ preserveScroll: true });
    return;
  }
  if (input.dataset.path) {
    let value = input.value;
    if (input.type === 'checkbox') value = input.checked;
    else if (input.type === 'number' || input.dataset.number === 'true') value = Number(value);
    setPath(family, input.dataset.path, value);
    render({ preserveScroll: true });
  }
});

render();
