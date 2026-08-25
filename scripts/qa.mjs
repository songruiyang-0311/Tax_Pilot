import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const runtimeModules = process.env.CODEX_NODE_MODULES
  || 'C:\\Users\\AlexDavitz\\.cache\\codex-runtimes\\codex-primary-runtime\\dependencies\\node\\node_modules';
const { chromium } = require(join(runtimeModules, 'playwright'));
const url = process.env.TAXPILOT_URL || 'http://127.0.0.1:4173';
const chrome = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const output = join(process.cwd(), 'tmp', 'qa');
await mkdir(output, { recursive: true });

const browser = process.env.CDP_URL
  ? await chromium.connectOverCDP(process.env.CDP_URL)
  : await chromium.launch({ executablePath: chrome, headless: true });
const consoleErrors = [];

async function attachDiagnostics(page) {
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => consoleErrors.push(error.message));
}

async function assertNoHorizontalOverflow(page, label) {
  const result = await page.evaluate(() => ({
    viewport: window.innerWidth,
    document: document.documentElement.scrollWidth,
  }));
  assert.ok(result.document <= result.viewport + 1, `${label} horizontal overflow: ${JSON.stringify(result)}`);
}

const desktopContext = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true });
const desktop = await desktopContext.newPage();
await attachDiagnostics(desktop);
await desktop.goto(url, { waitUntil: 'networkidle' });
await desktop.getByRole('heading', { name: '家庭画像', exact: true }).waitFor();
assert.equal(await desktop.locator('input[data-path="spouses.husband.annualIncome"]').inputValue(), '300000');
await assertNoHorizontalOverflow(desktop, 'desktop profile');

await desktop.locator('button[data-step="3"]').click();
await desktop.getByText('预计家庭税负减少 1,200 元').waitFor();
await desktop.screenshot({ path: join(output, 'desktop-result.png'), fullPage: true });
await assertNoHorizontalOverflow(desktop, 'desktop result');

await desktop.locator('button[data-step="4"]').click();
await desktop.getByText('家庭年度汇算行动报告').waitFor();
const downloadPromise = desktop.waitForEvent('download');
await desktop.locator('[data-action="download-report"]').click();
const download = await downloadPromise;
assert.match(download.suggestedFilename(), /TaxPilot_.*_合规报告\.md/);
await desktop.screenshot({ path: join(output, 'desktop-report.png'), fullPage: true });

await desktop.locator('[data-action="select-sample"]').selectOption('compliance-risk');
await desktop.locator('button[data-step="2"]').click();
await desktop.getByText('先修正资料，再进行家庭优化').waitFor();
assert.match(await desktop.locator('.risk-panel').innerText(), /住房贷款利息与住房租金/);
await desktop.screenshot({ path: join(output, 'desktop-risk.png'), fullPage: true });

const mobileContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
const mobile = await mobileContext.newPage();
await attachDiagnostics(mobile);
await mobile.goto(url, { waitUntil: 'networkidle' });
await mobile.locator('button[data-step="3"]').click();
await mobile.getByText('预计家庭税负减少 1,200 元').waitFor();
await assertNoHorizontalOverflow(mobile, 'mobile result');
await mobile.screenshot({ path: join(output, 'mobile-result.png'), fullPage: true });

await browser.close();
assert.deepEqual(consoleErrors, [], `Browser console errors: ${consoleErrors.join(' | ')}`);
console.log(JSON.stringify({
  url,
  screenshots: [
    'tmp/qa/desktop-result.png',
    'tmp/qa/desktop-report.png',
    'tmp/qa/desktop-risk.png',
    'tmp/qa/mobile-result.png',
  ],
  consoleErrors,
  download: 'verified',
  overflow: 'none',
}, null, 2));
