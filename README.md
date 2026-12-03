# MyCodium

通过 GitHub Actions 直接从上游 [`microsoft/vscode`](https://github.com/microsoft/vscode) 源码编译自定义 Windows 版本（类 VSCodium）：接入 [Open VSX](https://open-vsx.org/) 插件市场、不包含微软闭源遥测端点，且无需解决 VSCodium 跨版本补丁冲突。

## 快速使用（GitHub Actions）

1. 打开仓库的 **Actions** 页面。
2. 在左侧选择 **`Build Custom Code-OSS (Windows)`**。
3. 点击右上角 **Run workflow**：
   - `vscode_tag`：输入目标 VS Code Git Tag（例如 `1.149.0`）。
   - `arch`：选择目标架构（`x64` 或 `arm64`）。
4. 等待构建完成（通常耗时 **30～50 分钟**），在本次运行页面底部的 **Artifacts** 中下载生成的 `MyCodium-win32-<arch>-<tag>.zip`。
5. 解压后运行目录内的可执行文件（`MyCodium.exe` / `Code - OSS.exe`）即可使用。

## 配置说明

工作流文件位于 [`.github/workflows/build-win.yaml`](.github/workflows/build-win.yaml)，主要步骤包括：

1. **清理 Runner 磁盘空间**：标准 GitHub-hosted Windows Runner 剩余空间约 14 GB，构建前先删除预装的大体积组件（Android SDK、SeleniumWebDrivers、dotnet packs、ghcup、Strawberry 等）避免 `ENOSPC`。
2. **浅克隆源码**：拉取指定 tag 的 `microsoft/vscode`。
3. **自动匹配 Node.js 版本**：读取 `vscode/.nvmrc` 安装对应 Node.js。
4. **修改 `product.json`**：
   - 将名称与数据目录改为 `MyCodium` / `.mycodium`，避免与已安装的官方 VS Code 冲突；
   - 将 `extensionsGallery` 指向 Open VSX；
   - 不注入微软遥测端点。
5. **编译与打包**：设置 `NODE_OPTIONS="--max-old-space-size=8192"` 防止 OOM，自动识别 `pnpm-lock.yaml`（新版 VS Code 使用 `pnpm`，按 `package.json` 中 `packageManager` 字段安装对应版本并执行 `pnpm install --frozen-lockfile` 和 `pnpm run gulp "vscode-win32-<arch>-min"`；旧版自动回退 `npm ci`），再用 `7z` 打包为便携版 ZIP 并上传为 Artifact。

## 可选与避坑提示

- **想要 `.exe` 安装程序而非 `.zip` 便携版**：
  可在 `.github/workflows/build-win.yaml` 第 5 步 `vscode-win32-${{ inputs.arch }}-min` 之后追加：
  ```bash
  pnpm run gulp "vscode-win32-${{ inputs.arch }}-inno-updater"
  pnpm run gulp "vscode-win32-${{ inputs.arch }}-user-setup"
  ```
  生成的用户版安装程序位于 `vscode/.build/win32-<arch>/user-setup/VSCodeSetup.exe`。
- **GitHub Actions 额度**：
  - **Public 仓库**免费不限时；
  - **Private 仓库**的 Windows runner 按 **2 倍分钟数**扣减月度免费额度。
- **Windows SmartScreen 弹窗**：
  自编译二进制没有微软代码签名证书，首次在 Windows 运行时 SmartScreen 可能提示「Windows 已保护你的电脑」，点击 **「更多信息」→「仍要运行」** 即可。
- **磁盘空间不足（`ENOSPC`）**：
  如果后续上游版本体积继续增长，可在第 1 步清理脚本中进一步移除 `C:\hostedtoolcache` 内未使用的旧版本缓存或多余工具。
