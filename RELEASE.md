# Zendesk 调试工具 v0.1.0

基于 node-zendesk 的 Zendesk API 工单创建调试工具，用于本地调试工单创建接口、验证字段配置与 Payload 结构。

## 下载

构建产物位于 `packages/desktop/release/`：

- **macOS (Apple Silicon)**：`Zendesk 调试工具-0.1.0-arm64.dmg`、`Zendesk 调试工具-0.1.0-arm64-mac.zip`
- **macOS (Intel)**：`Zendesk 调试工具-0.1.0.dmg`、`Zendesk 调试工具-0.1.0-mac.zip`
- **Windows**：NSIS 安装包、便携版（.exe）

---

## 功能概览

### 调试

- **字段选择**：20+ 工单字段可选，支持基础 / 扩展 / 高级 / 远程自定义分组
- **表单配置**：保存多套字段配置（如「测试用」「生产用」），支持重命名、快速切换
- **测试数据保存**：表单配置可保存测试数据，切换配置时自动填充，无需重复填写
- **预览表单**：根据所选字段动态生成表单，支持多选、下拉、关联查询（User/Organization/Ticket）
- **调试面板**：Request Payload 与 Response 实时预览，耗时统计，支持复制

### 历史记录

- 每次创建请求的请求/响应自动持久化到本地
- **按账号过滤**：仅显示当前选中账号的创建记录
- 支持按时间查看、复制 JSON、Request/Response 分 Tab 展示

### 账号管理

- 多账号切换，API Token 认证
- 支持添加、编辑、删除账号
- 子域自动规范化（支持 `xxx` 或 `xxx.zendesk.com`）

### 体验优化

- **浅色 / 深色主题**：顶部一键切换
- **手动刷新**：主题旁刷新按钮，带旋转动画
- **二次确认**：清空表单、删除表单配置、删除账号等操作均需弹窗确认
- **无账号引导**：调试页、历史页在无账号时显示添加引导
- **错误处理**：字段加载失败、历史加载失败均有提示；全局 Error Boundary 防止白屏

---

## 技术栈

- Electron 33 + Vite 6 + React 18
- React Router v7
- Tailwind CSS v4 + Radix UI
- node-zendesk + electron-store

---

## 数据存储

| 类型 | 位置 |
|------|------|
| 账号、表单配置 | electron-store（用户数据目录） |
| 历史记录 | `{userData}/zendesk-debugger-data/history.json` |

---

## 系统要求

- **macOS**：10.12+
- **Windows**：Windows 10 及以上（x64）

---

## 快捷操作

- **F1**：打开使用说明
- **关闭窗口**：最小化到系统托盘，进程继续运行；托盘左键恢复、右键菜单退出
