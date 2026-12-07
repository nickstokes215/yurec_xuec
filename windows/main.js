const { app, BrowserWindow, Menu, shell } = require("electron");
const path = require("path");
const fs = require("fs");

// Оболочка Electron «Жизнь Юрца» (Windows, Linux, mac).
// Зачем: открыть локальный www/index.html без меню и без Node на странице.
// Когда: electron стартует из windows/ после того, как www уже лежит рядом.
// Нельзя сломать: версия окна берётся из app.getVersion() (package.json).
// Номер двора на экране живёт внутри www — этот файл его не подменяет.
// Ещё нельзя включать nodeIntegration: двор не должен видеть Node.
const VER = app.getVersion();
const SHELL = process.platform === "win32" ? "win" : process.platform === "darwin" ? "mac" : "linux";
app.setName("Жизнь Юрца");
app.setAppUserModelId("ru.yurec.xuec");

// Окно телефона: грузит www и прокидывает версию оболочки, не версию двора.
function createWindow() {
  const icon = path.join(__dirname, "icon.png");
  const win = new BrowserWindow({
    width: 420,
    height: 860,
    minWidth: 360,
    minHeight: 640,
    backgroundColor: "#0B0B0C",
    autoHideMenuBar: true,
    icon: fs.existsSync(icon) ? icon : undefined,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      additionalArguments: ["--yurec-ver=" + VER, "--yurec-shell=" + SHELL],
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  win.setMenuBarVisibility(false);
  win.loadFile(path.join(__dirname, "www", "index.html"));

  // Та же версия, что app.getVersion(). Номер на экране двора всё равно берётся из www.
  const flag =
    "window.__NATIVE_SHELL__='" +
    SHELL +
    "';window.__SHELL_VER__='" +
    String(VER).replace(/\\/g, "").replace(/'/g, "") +
    "';";
  win.webContents.on("dom-ready", () => {
    win.webContents.executeJavaScript(flag).catch(() => {});
  });

  // Чужие http/tel/mailto уходят в систему. file двора остаётся внутри окна.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url) || /^(tel|mailto|sms):/i.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (e, url) => {
    if (url.startsWith("file:") || url.startsWith("blob:") || url.startsWith("about:")) return;
    e.preventDefault();
    if (/^https?:/i.test(url) || /^(tel|mailto|sms):/i.test(url)) shell.openExternal(url);
  });
}

// Меню приложения гасится: у двора своя навигация внутри www.
app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  createWindow();
});
app.on("window-all-closed", () => app.quit());
