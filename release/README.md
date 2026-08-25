# TaxPilot Windows Release Assets

The four Windows binaries for version `0.1.0` are published as GitHub Release assets rather than tracked in the source tree. They contain the same front-end and tax-calculation logic and perform calculations locally.

| Variant | Asset |
| --- | --- |
| Electron portable | `electron/TaxPilot-Electron-Portable-0.1.0-x64.exe` |
| Electron installer | `electron/TaxPilot-Electron-Setup-0.1.0-x64.exe` |
| Tauri installer | `tauri/TaxPilot-Tauri-Setup-0.1.0-x64.exe` |
| Tauri standalone | `tauri/TaxPilot-Tauri.exe` |

Windows 10/11 x64 is required. The Tauri build uses Microsoft Edge WebView2. The binaries are unsigned; verify `SHA256SUMS.txt` before running them.
