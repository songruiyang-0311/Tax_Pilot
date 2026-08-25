# TaxPilot Windows 桌面版交付包

## 推荐交付文件

- Electron 安装版：`electron/TaxPilot-Electron-Setup-0.1.0-x64.exe`
- Tauri 安装版：`tauri/TaxPilot-Tauri-Setup-0.1.0-x64.exe`

便携版/独立版无需安装，适合现场演示或 U 盘携带。四个程序均内置同一份 TaxPilot 前端与税务计算逻辑，计算在本机完成，不会上传家庭数据。

| 版本 | 文件 | 大小 |
| --- | --- | ---: |
| Electron 便携版 | `electron/TaxPilot-Electron-Portable-0.1.0-x64.exe` | 97.1 MB |
| Electron 安装版 | `electron/TaxPilot-Electron-Setup-0.1.0-x64.exe` | 97.3 MB |
| Tauri 安装版 | `tauri/TaxPilot-Tauri-Setup-0.1.0-x64.exe` | 1.8 MB |
| Tauri 独立版 | `tauri/TaxPilot-Tauri.exe` | 8.2 MB |

## 运行环境

- Windows 10/11 x64。
- Tauri 版依赖 Microsoft Edge WebView2；Windows 10/11 通常已预装，缺失时请安装微软官方 WebView2 Runtime。
- 本次竞赛演示包未购买代码签名证书。首次运行时 Windows SmartScreen 可能显示“Windows 已保护你的电脑”，确认文件来自本交付目录并核对哈希后，可选择“更多信息”再点击“仍要运行”。

## 完整性校验

`SHA256SUMS.txt` 记录四个 EXE 的 SHA-256。PowerShell 可执行：

```powershell
Get-FileHash .\electron\TaxPilot-Electron-Setup-0.1.0-x64.exe -Algorithm SHA256
Get-FileHash .\tauri\TaxPilot-Tauri-Setup-0.1.0-x64.exe -Algorithm SHA256
```
