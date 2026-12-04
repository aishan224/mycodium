# YLCodium

通过 GitHub Actions 直接从上游 [`microsoft/vscode`](https://github.com/microsoft/vscode) 源码编译自定义 Windows 版本（类 VSCodium）：接入 [Open VSX](https://open-vsx.org/) 插件市场、不包含微软闭源遥测端点，且无需解决 VSCodium 跨版本补丁冲突。

## 快速使用（GitHub Actions）

1. 打开仓库的 **Actions** 页面。
2. 在左侧选择 **`Build YLCodium (Windows)`**。
3. 点击右上角 **Run workflow**：
   - `vscode_tag`：输入目标 VS Code Git Tag（例如 `1.149.0`）。
   - `arch`：选择目标架构（`x64` 或 `arm64`）。
4. 等待构建完成，在本次运行页面底部的 **Artifacts** 中按需下载：
   - **`YLCodiumUserSetup-<arch>-<tag>`**：用户版安装程序（推荐，免管理员权限，安装到 `%LOCALAPPDATA%\Programs\YLCodium`）
   - **`YLCodiumSetup-<arch>-<tag>`**：系统版安装程序（需管理员权限，安装到 `C:\Program Files\YLCodium`）
   - **`YLCodium-win32-<arch>-<tag>-portable`**：便携版 ZIP（解压即用；在根目录新建 `data` 文件夹可启用 Portable Mode）

## 配置与目录说明

工作流文件位于 [`.github/workflows/build-win.yaml`](.github/workflows/build-win.yaml)，主要配置如下：

- **应用名称 / CLI / 协议**：`YLCodium` / `ylcodium` / `ylcodium://`
- **插件与共享目录**：`~/.vscode-yl/extensions`（`dataFolderName`）、`~/.vscode-yl-shared`（`sharedDataFolderName`）、远程服务端 `~/.vscode-yl-server`（完全与官方 VS Code / VSCodium 隔离）
- **用户配置目录**：`%APPDATA%\YLCodium`
- **插件市场**：Open VSX（`https://open-vsx.org/vscode/gallery`）
- **自定义图标**：VS Code 经典纯蓝三阶折带风格 YLCodium 专属图标（透明底、`#0065A9` / `#007ACC` / `#1F9CF0`，[`assets/icon.svg`](assets/icon.svg) + [`assets/win32/`](assets/win32/) 全套 `.ico` / `.png` / 多 DPI Inno Setup 安装向导 `.bmp`、窗口左上角/Welcome 标签页 `code-icon.svg` 及空编辑器水印 SVG；如需修改图标，编辑 `assets/icon.svg` 后运行 `./scripts/generate-icons.sh` 即可重新生成）
- **内置 AI 与隐私默认开关**：通过 [`scripts/configure.mjs`](scripts/configure.mjs) 清理 `product.json` 中的遥测/实验字段（保留 `defaultChatAgent` 避免 1.149+ 引导模块启动报错），并参考 VSCodium 容错修改以下内置默认值（不维护易冲突的源码补丁，后续仍可在 `settings.json` 中手动覆写）：
  - `chat.disableAIFeatures`: `true`（关闭内置 Copilot / AI 界面）
  - `chat.titleBar.openInAgentsWindow.enabled`: `false`（隐藏标题栏 Open in Agents 按钮）
  - `telemetry.telemetryLevel`: `"off"`、`telemetry.feedback.enabled`: `false`、`telemetry.editStats.enabled`: `false`（全面关闭遥测与反馈统计）
  - `workbench.enableExperiments`: `false`、`workbench.settings.enableNaturalLanguageSearch`: `false`（关闭 A/B 实验与云端设置检索）
  - `update.mode`: `"none"`（关闭自编译版无效的内置更新检查）
  - `extensions.verifySignature`: `false`（关闭微软市场专属 VSIX 签名校验，避免 Open VSX 安装扩展报错）
- **构建流程**：自动清理 Runner 磁盘空间 → 检出本仓库 → 浅克隆指定 tag → 按 `.nvmrc` 安装 Node.js → 执行 `scripts/configure.mjs`（注入品牌/图标/默认配置）→ 将 Windows SDK 的 `signtool.exe` 加入 `PATH` → 自动识别 `pnpm` / `npm` 编译 `min`、`inno-updater`、`user-setup`、`system-setup` → 分别上传三个 Artifact。

## 注意事项

- **GitHub Actions 额度**：
  - **Public 仓库**免费不限时；
  - **Private 仓库**的 Windows runner 按 **2 倍分钟数**扣减月度免费额度。
- **Windows SmartScreen 弹窗**：
  自编译二进制没有微软代码签名证书，首次在 Windows 运行安装包或主程序时 SmartScreen 可能提示「Windows 已保护你的电脑」，点击 **「更多信息」→「仍要运行」** 即可。
- **磁盘空间不足（`ENOSPC`）**：
  如果后续上游版本体积继续增长，可在第 1 步清理脚本中进一步移除 `C:\hostedtoolcache` 内未使用的旧版本缓存或多余工具。
