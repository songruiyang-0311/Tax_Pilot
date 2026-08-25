import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);

function requiredFile(relativePath) {
  const absolutePath = join(root, relativePath);
  assert.equal(existsSync(absolutePath), true, `Missing desktop contract file: ${relativePath}`);
  return absolutePath;
}

function readJson(relativePath) {
  return JSON.parse(readFileSync(requiredFile(relativePath), 'utf8'));
}

test('web entry declares a restrictive desktop-compatible CSP', () => {
  const html = readFileSync(join(root, 'index.html'), 'utf8');

  assert.match(html, /http-equiv="Content-Security-Policy"/);
  assert.match(html, /script-src 'self'/);
  assert.match(html, /style-src 'self' 'unsafe-inline'/);
  assert.match(html, /object-src 'none'/);
});

test('shared desktop icon source uses the TaxPilot identity', () => {
  const icon = readFileSync(requiredFile('desktop/assets/taxpilot-icon.svg'), 'utf8');

  assert.match(icon, /TaxPilot desktop icon/);
  assert.match(icon, /#07543b/i);
});

test('Electron manifest defines stable Windows installer and portable artifacts', () => {
  const manifest = readJson('desktop/electron/package.json');

  assert.equal(manifest.main, 'main.cjs');
  assert.equal(manifest.scripts.postinstall, 'node node_modules/electron/install.js');
  assert.equal(manifest.scripts.build, 'npm run sync-web && electron-builder --win --x64');
  assert.equal(manifest.build.appId, 'com.taxpilot.familyoptimizer.electron');
  assert.equal(manifest.build.electronDist, 'node_modules/electron/dist');
  assert.deepEqual(manifest.build.win.target.map(({ target }) => target), ['nsis', 'portable']);
  assert.equal(manifest.build.nsis.perMachine, false);
  assert.equal(manifest.build.nsis.artifactName, 'TaxPilot-Electron-Setup-${version}-${arch}.${ext}');
  assert.equal(manifest.build.portable.artifactName, 'TaxPilot-Electron-Portable-${version}-${arch}.${ext}');
});

test('Electron uses an isolated npm dependency chain without pnpm security exceptions', () => {
  const rootManifest = readJson('package.json');
  const manifest = readJson('desktop/electron/package.json');

  assert.equal(manifest.packageManager, 'npm@11.11.0');
  assert.equal(rootManifest.scripts['desktop:electron'], 'npm --prefix desktop/electron run build');
  assert.equal(existsSync(join(root, 'desktop/electron/.npmrc')), false);
  assert.equal(existsSync(join(root, 'desktop/electron/pnpm-workspace.yaml')), false);
});

test('Electron BrowserWindow contract disables privileged renderer access', () => {
  const modulePath = requiredFile('desktop/electron/window-options.cjs');
  const { createWindowOptions } = require(modulePath);
  const options = createWindowOptions({ iconPath: 'icon.ico', smokeTest: true });

  assert.equal(options.show, false);
  assert.equal(options.webPreferences.contextIsolation, true);
  assert.equal(options.webPreferences.nodeIntegration, false);
  assert.equal(options.webPreferences.sandbox, true);
  assert.equal(options.webPreferences.webSecurity, true);
});

test('Tauri configuration embeds dist with a current-user NSIS bundle', () => {
  const manifest = readJson('desktop/tauri/package.json');
  const config = readJson('desktop/tauri/src-tauri/tauri.conf.json');

  assert.equal(manifest.scripts.icon, 'tauri icon ../assets/taxpilot-icon.svg');
  assert.equal(
    manifest.scripts.build,
    'pnpm --dir ../.. build && tauri build --target x86_64-pc-windows-msvc',
  );
  assert.equal(config.identifier, 'com.taxpilot.familyoptimizer.tauri');
  assert.equal(config.build.frontendDist, '../../../dist');
  assert.equal(config.app.windows.length, 1);
  assert.equal(config.app.windows[0].label, 'main');
  assert.deepEqual(config.bundle.targets, ['nsis']);
  assert.equal(config.bundle.windows.nsis.installMode, 'currentUser');
});

test('Tauri capability does not grant shell, filesystem, HTTP, or upload access', () => {
  const capability = readJson('desktop/tauri/src-tauri/capabilities/default.json');
  const permissions = capability.permissions.join(' ');

  assert.deepEqual(capability.windows, ['main']);
  assert.doesNotMatch(permissions, /shell|fs|http|upload/i);
});
