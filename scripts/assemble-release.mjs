import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { copyFile, mkdir, open, readFile, stat, writeFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

function createArtifactSpecs(version) {
  return [
  {
    label: 'Electron 便携版',
    source: `release/electron/TaxPilot-Electron-Portable-${version}-x64.exe`,
    target: `electron/TaxPilot-Electron-Portable-${version}-x64.exe`,
  },
  {
    label: 'Electron 安装版',
    source: `release/electron/TaxPilot-Electron-Setup-${version}-x64.exe`,
    target: `electron/TaxPilot-Electron-Setup-${version}-x64.exe`,
  },
  {
    label: 'Tauri 安装版',
    source: `desktop/tauri/src-tauri/target/x86_64-pc-windows-msvc/release/bundle/nsis/TaxPilot Tauri_${version}_x64-setup.exe`,
    target: `tauri/TaxPilot-Tauri-Setup-${version}-x64.exe`,
  },
  {
    label: 'Tauri 独立版',
    source: 'desktop/tauri/src-tauri/target/x86_64-pc-windows-msvc/release/TaxPilot-Tauri.exe',
    target: 'tauri/TaxPilot-Tauri.exe',
  },
  ];
}

async function readJson(path) {
  return JSON.parse(await readFile(path, 'utf8'));
}

async function readReleaseVersion(rootDir) {
  const rootVersion = (await readJson(join(rootDir, 'package.json'))).version;
  if (typeof rootVersion !== 'string' || rootVersion.length === 0) {
    throw new Error('Root package.json must declare a version');
  }

  const versionSources = [
    'desktop/electron/package.json',
    'desktop/tauri/package.json',
    'desktop/tauri/src-tauri/tauri.conf.json',
  ];
  for (const relativePath of versionSources) {
    const version = (await readJson(join(rootDir, ...relativePath.split('/')))).version;
    if (version !== rootVersion) {
      throw new Error(`${relativePath} version ${version} does not match root version ${rootVersion}`);
    }
  }
  return rootVersion;
}

async function readPeMetadata(path) {
  const handle = await open(path, 'r');
  try {
    const { size } = await handle.stat();
    const dosHeader = Buffer.alloc(64);
    const { bytesRead } = await handle.read(dosHeader, 0, dosHeader.length, 0);
    if (bytesRead < 2 || dosHeader.toString('ascii', 0, 2) !== 'MZ') {
      throw new Error(`${path} does not have an MZ header`);
    }
    if (bytesRead !== dosHeader.length) {
      throw new Error(`${path} has an invalid PE header`);
    }

    const peOffset = dosHeader.readUInt32LE(0x3c);
    if (peOffset < dosHeader.length || peOffset + 26 > size) {
      throw new Error(`${path} has an invalid PE header`);
    }

    const peHeader = Buffer.alloc(26);
    const peRead = await handle.read(peHeader, 0, peHeader.length, peOffset);
    const peSignature = peHeader.toString('binary', 0, 4);
    const numberOfSections = peHeader.readUInt16LE(6);
    const optionalHeaderSize = peHeader.readUInt16LE(20);
    const optionalHeaderMagic = peHeader.readUInt16LE(24);
    if (
      peRead.bytesRead !== peHeader.length
      || peSignature !== 'PE\0\0'
      || numberOfSections === 0
      || optionalHeaderSize < 2
      || peOffset + 24 + optionalHeaderSize > size
      || ![0x10b, 0x20b].includes(optionalHeaderMagic)
    ) {
      throw new Error(`${path} has an invalid PE header`);
    }

    return { machine: peHeader.readUInt16LE(4) };
  } finally {
    await handle.close();
  }
}

async function assertX64Runtime(path) {
  const { machine } = await readPeMetadata(path);
  if (machine !== 0x8664) {
    throw new Error(`${basename(path)} must be x64 (PE machine 0x8664), found 0x${machine.toString(16)}`);
  }
}

async function sha256(path) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) {
    hash.update(chunk);
  }
  return hash.digest('hex');
}

function createReadme(artifacts, version) {
  const rows = artifacts
    .map(({ label, relativePath, size }) => `| ${label} | \`${relativePath}\` | ${(size / 1024 / 1024).toFixed(1)} MB |`)
    .join('\n');

  return `# TaxPilot Windows 桌面版交付包

## 推荐交付文件

- Electron 安装版：\`electron/TaxPilot-Electron-Setup-${version}-x64.exe\`
- Tauri 安装版：\`tauri/TaxPilot-Tauri-Setup-${version}-x64.exe\`

便携版/独立版无需安装，适合现场演示或 U 盘携带。四个程序均内置同一份 TaxPilot 前端与税务计算逻辑，计算在本机完成，不会上传家庭数据。

| 版本 | 文件 | 大小 |
| --- | --- | ---: |
${rows}

## 运行环境

- Windows 10/11 x64。
- Tauri 版依赖 Microsoft Edge WebView2；Windows 10/11 通常已预装，缺失时请安装微软官方 WebView2 Runtime。
- 本次竞赛演示包未购买代码签名证书。首次运行时 Windows SmartScreen 可能显示“Windows 已保护你的电脑”，确认文件来自本交付目录并核对哈希后，可选择“更多信息”再点击“仍要运行”。

## 完整性校验

\`SHA256SUMS.txt\` 记录四个 EXE 的 SHA-256。PowerShell 可执行：

\`\`\`powershell
Get-FileHash .\\electron\\TaxPilot-Electron-Setup-${version}-x64.exe -Algorithm SHA256
Get-FileHash .\\tauri\\TaxPilot-Tauri-Setup-${version}-x64.exe -Algorithm SHA256
\`\`\`
`;
}

export async function assembleRelease(rootDir) {
  const version = await readReleaseVersion(rootDir);
  const artifactSpecs = createArtifactSpecs(version);
  const releaseDir = join(rootDir, 'release', `TaxPilot-Windows-${version}`);

  for (const spec of artifactSpecs) {
    await readPeMetadata(join(rootDir, spec.source));
  }
  await assertX64Runtime(join(rootDir, 'release/electron/win-unpacked/TaxPilot Electron.exe'));
  await assertX64Runtime(
    join(rootDir, 'desktop/tauri/src-tauri/target/x86_64-pc-windows-msvc/release/TaxPilot-Tauri.exe'),
  );

  const artifacts = [];
  for (const spec of artifactSpecs) {
    const sourcePath = join(rootDir, spec.source);
    const targetPath = join(releaseDir, ...spec.target.split('/'));
    await mkdir(dirname(targetPath), { recursive: true });
    if (resolve(sourcePath) !== resolve(targetPath)) {
      await copyFile(sourcePath, targetPath);
    }
    const { size } = await stat(targetPath);
    artifacts.push({
      label: spec.label,
      relativePath: spec.target,
      size,
      sha256: await sha256(targetPath),
    });
  }

  const checksums = `${artifacts.map(({ relativePath, sha256: digest }) => `${digest}  ${relativePath}`).join('\n')}\n`;
  await writeFile(join(releaseDir, 'SHA256SUMS.txt'), checksums, 'utf8');
  await writeFile(join(releaseDir, 'README.md'), createReadme(artifacts, version), 'utf8');
  return { artifacts };
}

const invokedPath = process.argv[1] ? resolve(process.argv[1]) : '';
if (invokedPath === resolve(fileURLToPath(import.meta.url))) {
  const rootDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const { artifacts } = await assembleRelease(rootDir);
  for (const artifact of artifacts) {
    console.log(`${artifact.sha256}  ${artifact.relativePath}`);
  }
}
