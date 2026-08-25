import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { assembleRelease } from './assemble-release.mjs';

async function writeFixture(root, relativePath, contents) {
  const absolutePath = join(root, relativePath);
  await mkdir(dirname(absolutePath), { recursive: true });
  await writeFile(absolutePath, contents);
}

function createPeFixture(machine = 0x8664) {
  const peOffset = 0x80;
  const fixture = Buffer.alloc(0x200);
  fixture.write('MZ', 0, 'ascii');
  fixture.writeUInt32LE(peOffset, 0x3c);
  fixture.write('PE\0\0', peOffset, 'binary');
  fixture.writeUInt16LE(machine, peOffset + 4);
  fixture.writeUInt16LE(1, peOffset + 6);
  fixture.writeUInt16LE(machine === 0x8664 ? 0xf0 : 0xe0, peOffset + 20);
  fixture.writeUInt16LE(machine === 0x8664 ? 0x20b : 0x10b, peOffset + 24);
  return fixture;
}

async function writeValidBuildOutputs(root) {
  const x64Executable = createPeFixture();
  const installerStub = createPeFixture(0x14c);
  await writeFixture(root, 'package.json', JSON.stringify({ version: '0.1.0' }));
  await writeFixture(root, 'desktop/electron/package.json', JSON.stringify({ version: '0.1.0' }));
  await writeFixture(root, 'desktop/tauri/package.json', JSON.stringify({ version: '0.1.0' }));
  await writeFixture(
    root,
    'desktop/tauri/src-tauri/tauri.conf.json',
    JSON.stringify({ version: '0.1.0' }),
  );
  await writeFixture(root, 'release/electron/TaxPilot-Electron-Setup-0.1.0-x64.exe', installerStub);
  await writeFixture(root, 'release/electron/TaxPilot-Electron-Portable-0.1.0-x64.exe', installerStub);
  await writeFixture(root, 'release/electron/win-unpacked/TaxPilot Electron.exe', x64Executable);
  await writeFixture(
    root,
    'desktop/tauri/src-tauri/target/x86_64-pc-windows-msvc/release/TaxPilot-Tauri.exe',
    x64Executable,
  );
  await writeFixture(
    root,
    'desktop/tauri/src-tauri/target/x86_64-pc-windows-msvc/release/bundle/nsis/TaxPilot Tauri_0.1.0_x64-setup.exe',
    installerStub,
  );
}

test('assembles stable desktop artifacts with hashes and delivery notes', async () => {
  const root = await mkdtemp(join(tmpdir(), 'taxpilot-release-'));
  await writeValidBuildOutputs(root);

  const result = await assembleRelease(root);
  const deliveryDir = join(root, 'release/TaxPilot-Windows-0.1.0');

  assert.equal(result.artifacts.length, 4);
  assert.deepEqual(
    result.artifacts.map(({ relativePath }) => relativePath),
    [
      'electron/TaxPilot-Electron-Portable-0.1.0-x64.exe',
      'electron/TaxPilot-Electron-Setup-0.1.0-x64.exe',
      'tauri/TaxPilot-Tauri-Setup-0.1.0-x64.exe',
      'tauri/TaxPilot-Tauri.exe',
    ],
  );

  assert.deepEqual(
    (await readdir(deliveryDir)).sort(),
    ['README.md', 'SHA256SUMS.txt', 'electron', 'tauri'],
  );
  assert.deepEqual(
    (await readdir(join(deliveryDir, 'electron'))).sort(),
    [
      'TaxPilot-Electron-Portable-0.1.0-x64.exe',
      'TaxPilot-Electron-Setup-0.1.0-x64.exe',
    ],
  );
  assert.deepEqual(
    (await readdir(join(deliveryDir, 'tauri'))).sort(),
    ['TaxPilot-Tauri-Setup-0.1.0-x64.exe', 'TaxPilot-Tauri.exe'],
  );

  const checksums = await readFile(join(deliveryDir, 'SHA256SUMS.txt'), 'utf8');
  assert.equal(checksums.trim().split('\n').length, 4);
  assert.match(checksums, /^[a-f0-9]{64}  electron\/TaxPilot-Electron-Portable-0\.1\.0-x64\.exe/m);
  assert.match(checksums, /^[a-f0-9]{64}  tauri\/TaxPilot-Tauri-Setup-0\.1\.0-x64\.exe/m);

  const readme = await readFile(join(deliveryDir, 'README.md'), 'utf8');
  assert.match(readme, /Electron 安装版/);
  assert.match(readme, /Tauri 安装版/);
  assert.match(readme, /SmartScreen/);
  assert.match(readme, /SHA256SUMS\.txt/);
});

test('rejects a mislabeled executable before publishing checksums', async () => {
  const root = await mkdtemp(join(tmpdir(), 'taxpilot-release-invalid-'));
  await writeValidBuildOutputs(root);
  await writeFixture(
    root,
    'desktop/tauri/src-tauri/target/x86_64-pc-windows-msvc/release/bundle/nsis/TaxPilot Tauri_0.1.0_x64-setup.exe',
    Buffer.from('not an executable'),
  );

  await assert.rejects(() => assembleRelease(root), /does not have an MZ header/);
});

test('rejects an MZ-prefixed file without a valid PE header', async () => {
  const root = await mkdtemp(join(tmpdir(), 'taxpilot-release-fake-pe-'));
  await writeValidBuildOutputs(root);
  await writeFixture(
    root,
    'desktop/tauri/src-tauri/target/x86_64-pc-windows-msvc/release/bundle/nsis/TaxPilot Tauri_0.1.0_x64-setup.exe',
    Buffer.from('MZ fixture executable'),
  );

  await assert.rejects(() => assembleRelease(root), /invalid PE header/);
});

test('rejects a non-x64 Tauri runtime even when its filename says x64', async () => {
  const root = await mkdtemp(join(tmpdir(), 'taxpilot-release-wrong-arch-'));
  await writeValidBuildOutputs(root);
  await writeFixture(
    root,
    'desktop/tauri/src-tauri/target/x86_64-pc-windows-msvc/release/TaxPilot-Tauri.exe',
    createPeFixture(0x14c),
  );

  await assert.rejects(() => assembleRelease(root), /TaxPilot-Tauri\.exe must be x64/);
});

test('rejects mismatched desktop versions before selecting artifacts', async () => {
  const root = await mkdtemp(join(tmpdir(), 'taxpilot-release-version-'));
  await writeValidBuildOutputs(root);
  await writeFixture(root, 'desktop/tauri/package.json', JSON.stringify({ version: '0.2.0' }));

  await assert.rejects(
    () => assembleRelease(root),
    /desktop\/tauri\/package\.json version 0\.2\.0 does not match root version 0\.1\.0/,
  );
});
