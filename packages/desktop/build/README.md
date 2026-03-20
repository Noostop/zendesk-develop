# 应用图标（Electron / 桌面端规范）

## 文件

| 文件 | 用途 |
|------|------|
| `icon.svg` | 矢量母版，可编辑后重新导出 PNG |
| `icon.png` | **1024×1024** 主图，供 `electron-builder` 生成 Windows `.ico`、macOS `.icns` 等 |

## 规范摘要

1. **尺寸**：主 PNG 建议 **1024×1024**（最低不宜低于 **512×512**）。
2. **安全区**：重要图形宜放在中间约 **80%** 区域内，系统圆角/遮罩会吃掉边缘。
3. **格式**：PNG（透明或实心底均可）；本套图为圆角矩形实心底，小尺寸下更清晰。
4. **修改流程**：编辑 `icon.svg` → 运行 `pnpm icon`（在 `packages/desktop` 目录）→ 提交更新后的 `icon.png`。

## 与打包配置

`package.json` 的 `build.icon` 指向 `build/icon.png`，`pnpm build` / `pnpm build:win` 时会自动使用。
