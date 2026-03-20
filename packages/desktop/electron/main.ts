import {
  app,
  BrowserWindow,
  Menu,
  Tray,
  nativeImage,
  dialog,
  type NativeImage,
} from "electron";
import fs from "fs";
import path from "path";
import { registerIpcHandlers } from "./ipc";
import { buildApplicationMenu } from "./menu";
import {
  APP_NAME,
  getAboutDetail,
  HELP_CONTENT,
  ABOUT_COPYRIGHT,
} from "./strings";

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let isQuitting = false;

function getIconPath(): string | undefined {
  const iconPath = path.join(__dirname, "../build/icon.png");
  return fs.existsSync(iconPath) ? iconPath : undefined;
}

function createTrayIcon(): NativeImage | undefined {
  const iconPath = getIconPath();
  if (!iconPath) return undefined;
  try {
    const img = nativeImage.createFromPath(iconPath);
    if (img.isEmpty()) return undefined;
    return img.resize({ width: 16, height: 16 });
  } catch {
    return undefined;
  }
}

function createTray() {
  if (tray) return;
  const icon = createTrayIcon();
  if (!icon) {
    console.warn("[tray] 未找到 build/icon.png，跳过系统托盘");
    return;
  }
  tray = new Tray(icon);
  tray.setToolTip(APP_NAME);

  const showMain = () => {
    if (!mainWindow) {
      createWindow();
      return;
    }
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  };

  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: "显示主窗口", click: () => showMain() },
      { type: "separator" },
      { label: "退出", click: () => app.quit() },
    ]),
  );
  tray.on("click", () => showMain());
}

function showAboutDialog() {
  const opts = {
    type: "info" as const,
    title: `关于 ${APP_NAME}`,
    message: APP_NAME,
    detail: getAboutDetail(app),
  };
  const parent = mainWindow ?? BrowserWindow.getFocusedWindow();
  parent ? dialog.showMessageBox(parent, opts) : dialog.showMessageBox(opts);
}

function showHelpDialog() {
  const opts = {
    type: "info" as const,
    title: "使用说明",
    message: `${APP_NAME} - 使用说明`,
    detail: HELP_CONTENT,
  };
  const parent = mainWindow ?? BrowserWindow.getFocusedWindow();
  parent ? dialog.showMessageBox(parent, opts) : dialog.showMessageBox(opts);
}

function createWindow() {
  const icon = getIconPath();
  mainWindow = new BrowserWindow({
    width: 1600,
    height: 1000,
    minWidth: 1200,
    minHeight: 800,
    backgroundColor: "#f9fafb",
    ...(icon ? { icon } : {}),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
    title: APP_NAME,
    show: false,
  });

  mainWindow.once("ready-to-show", () => mainWindow?.show());

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, "../dist/index.html"));
  }

  mainWindow.on("close", (e) => {
    if (isQuitting) return;
    if (!tray) return;
    e.preventDefault();
    mainWindow?.hide();
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

app.setName(APP_NAME);

if (process.platform === "darwin") {
  app.setAboutPanelOptions({
    applicationName: APP_NAME,
    applicationVersion: app.getVersion(),
    copyright: ABOUT_COPYRIGHT,
  });
}

app.on("before-quit", () => {
  isQuitting = true;
});

app.whenReady().then(() => {
  registerIpcHandlers();
  buildApplicationMenu({
    onHelp: showHelpDialog,
    onAbout: showAboutDialog,
  });
  createTray();
  createWindow();

  app.on("activate", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    } else {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (!tray) app.quit();
});
