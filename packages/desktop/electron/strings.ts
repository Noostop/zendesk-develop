/**
 * 应用内文案常量，便于维护与多语言扩展
 */
import type { App } from "electron";

export const APP_NAME = "Zendesk 调试工具";

/** 关于对话框 - 根据运行时版本生成 */
export function getAboutDetail(app: App): string {
  return [
    `版本 ${app.getVersion()}`,
    `Electron ${process.versions.electron} · Chromium ${process.versions.chrome} · Node.js ${process.versions.node}`,
    "",
    "【简介】",
    "基于 node-zendesk 的 Zendesk API 工单创建调试工具，用于本地调试工单创建接口、验证字段配置与 Payload 结构。",
    "",
    "【功能】",
    "• 字段选择：20+ 工单字段可选，支持基础/扩展/高级/远程自定义分组",
    "• 动态表单：根据所选字段自动生成预览表单，支持多选、下拉、关联查询",
    "• 调试面板：Request Payload 与 Response 实时预览，耗时统计",
    "• 历史记录：请求/响应持久化，支持查看、复制、筛选",
    "• 账号管理：多账号切换，API Token 认证",
    "",
    "【技术栈】",
    "Electron + Vite + React 18 + Tailwind CSS v4 + node-zendesk + electron-store",
    "",
    "【数据存储】",
    "账号与配置：electron-store（用户数据目录）",
    "历史记录：{userData}/zendesk-debugger-data/history.json",
    "",
    "【参考】",
    "• node-zendesk - https://github.com/blakmatrix/node-zendesk",
    "• Zendesk API - https://developer.zendesk.com/api-reference/ticketing/tickets/tickets/",
  ].join("\n");
}

/** 使用说明对话框内容 */
export const HELP_CONTENT = `【调试】
• 字段选择：左侧分「基础 / 扩展 / 高级 / 远程自定义」四组，勾选要包含的工单字段；支持搜索过滤
• 表单配置：可保存多套字段配置（如「测试用」「生产用」），在「列表」标签快速切换
• 预览表单：中间根据所选字段动态生成表单，填写后点击「发送」创建工单
• 调试面板：右侧实时显示 Request Payload 与 Response，含耗时统计；可对照 API 文档校验结构

【历史记录】
• 每次创建请求的请求/响应会自动持久化到本地
• 支持按时间查看、复制 JSON、筛选；便于回溯与问题排查

【账号管理】
• 添加账号需填写：显示名称、子域（如 xxx 或 xxx.zendesk.com）、邮箱、API Token
• Token 获取：Zendesk 后台 → Admin → API → Token → 创建
• 支持多账号，顶部下拉切换；编辑时可留空 Token 表示不修改
• Token 输入框右侧小眼睛可切换显示/隐藏

【快捷操作】
• F1：打开本使用说明
• 关闭窗口：最小化到系统托盘，进程继续运行；托盘左键恢复、右键菜单退出

【数据存储】
• 账号与表单配置：electron-store（用户数据目录）
• 历史记录：{userData}/zendesk-debugger-data/history.json`;

/** macOS 原生关于面板版权信息 */
export const ABOUT_COPYRIGHT = "基于 node-zendesk 的 Zendesk API 工单调试工具";
