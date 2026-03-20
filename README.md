# Zendesk 调试工具

基于 node-zendesk 的 Zendesk API 工单创建调试工具，支持自定义字段选择、动态表单、Payload 预览与本地记录。

## 技术栈

- Electron + Vite + React 18
- React Router v7
- shadcn/ui + Tailwind CSS v4
- node-zendesk
- electron-store

## 快速开始

### 环境要求

- Node.js 20+
- pnpm 10+

### 安装

```bash
# 安装依赖
pnpm install

# 若 electron 未正确安装（启动报错 "Electron failed to install correctly"），需批准构建脚本：
pnpm approve-builds
# 在交互中选择 electron，按空格选中后回车确认

# 然后重新安装
pnpm install
```

### 开发

```bash
# 从项目根目录
pnpm dev

# 或进入 desktop 包
cd packages/desktop && pnpm dev
```

### 构建

```bash
# 当前系统默认（在 mac 上会打 mac 包，在 win 上会打 win 包）
pnpm build

# 仅在 macOS 上：打 dmg + zip（arm64 / x64 各一套）
pnpm build:mac

# 交叉编译 Windows（可在 macOS 上执行）
pnpm build:win

# 输出均在 packages/desktop/release/
```

**是否需要清理 `release/`？** 一般**不必**。`electron-builder` 会覆盖同名产物（如新版安装包）。若只想保留当前一次构建、或旧文件名里还带旧「产品名」时，可手动删除 `packages/desktop/release/` 后再打包。

## 桌面端行为

- **菜单栏**：应用菜单为中文（文件 / 编辑 / 视图 / 窗口 / 帮助；macOS 另有应用菜单）。
- **关闭窗口**：点击关闭会**最小化到系统托盘**（需存在 `build/icon.png`），进程继续运行；在托盘菜单选「退出」或菜单栏「退出」可完全退出。

## 功能

- **字段选择器**：从 20+ Zendesk 工单字段中勾选需要的字段
- **动态预览表单**：根据所选字段自动生成表单
- **调试面板**：Request Payload 预览、Response 展示、耗时统计
- **账号管理**：添加/删除 Zendesk 账号（subdomain + username + API Token）
- **历史记录**：每次创建请求的请求/响应持久化到本地

## 数据存储

- 账号：electron-store（用户数据目录）
- 历史记录：`{userData}/zendesk-debugger-data/history.json`

## 参考

- [node-zendesk](https://github.com/blakmatrix/node-zendesk)
- [Zendesk API - Create Ticket](https://developer.zendesk.com/api-reference/ticketing/tickets/tickets/#create-ticket)
