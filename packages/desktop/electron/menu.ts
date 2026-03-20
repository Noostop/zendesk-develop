/**
 * 应用菜单构建，中文菜单栏
 */
import { app, Menu, MenuItemConstructorOptions } from "electron";
import { APP_NAME } from "./strings";

export function buildApplicationMenu(options: {
  onHelp: () => void;
  onAbout: () => void;
}) {
  const { onHelp, onAbout } = options;
  const isMac = process.platform === "darwin";

  const template: MenuItemConstructorOptions[] = [
    ...(isMac
      ? [
          {
            label: APP_NAME,
            submenu: [
              { role: "about" as const, label: `关于 ${APP_NAME}` },
              { type: "separator" as const },
              { role: "services" as const, label: "服务" },
              { type: "separator" as const },
              { role: "hide" as const, label: "隐藏" },
              { role: "hideOthers" as const, label: "隐藏其他" },
              { role: "unhide" as const, label: "显示全部" },
              { type: "separator" as const },
              {
                label: "退出",
                accelerator: "Command+Q",
                click: () => app.quit(),
              },
            ],
          },
        ]
      : []),
    {
      label: "文件",
      submenu: [
        ...(isMac
          ? [{ role: "close" as const, label: "关闭窗口" }]
          : [
              {
                label: "退出",
                accelerator: "Ctrl+Q",
                click: () => app.quit(),
              },
            ]),
      ],
    },
    {
      label: "编辑",
      submenu: [
        { role: "undo" as const, label: "撤销" },
        { role: "redo" as const, label: "重做" },
        { type: "separator" as const },
        { role: "cut" as const, label: "剪切" },
        { role: "copy" as const, label: "复制" },
        { role: "paste" as const, label: "粘贴" },
        ...(isMac
          ? [
              { role: "pasteAndMatchStyle" as const, label: "粘贴并匹配样式" },
              { role: "delete" as const, label: "删除" },
              { role: "selectAll" as const, label: "全选" },
            ]
          : [
              { role: "delete" as const, label: "删除" },
              { type: "separator" as const },
              { role: "selectAll" as const, label: "全选" },
            ]),
      ],
    },
    {
      label: "视图",
      submenu: [
        { role: "reload" as const, label: "重新加载" },
        { role: "forceReload" as const, label: "强制重新加载" },
        { role: "toggleDevTools" as const, label: "开发者工具" },
        { type: "separator" as const },
        { role: "resetZoom" as const, label: "实际大小" },
        { role: "zoomIn" as const, label: "放大" },
        { role: "zoomOut" as const, label: "缩小" },
        { type: "separator" as const },
        { role: "togglefullscreen" as const, label: "切换全屏" },
      ],
    },
    {
      label: "窗口",
      submenu: [
        { role: "minimize" as const, label: "最小化" },
        { role: "zoom" as const, label: isMac ? "缩放" : "最大化" },
        ...(isMac
          ? [
              { type: "separator" as const },
              { role: "front" as const, label: "前置全部窗口" },
            ]
          : []),
      ],
    },
    {
      label: "帮助",
      submenu: [
        {
          label: "使用说明",
          accelerator: "F1",
          click: onHelp,
        },
        {
          label: `关于 ${APP_NAME}`,
          accelerator: "Command+I",
          click: onAbout,
        },
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}
