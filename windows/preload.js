const { contextBridge } = require("electron");

// Мост в страницу: имя оболочки и версия из аргументов main.js.
// Зачем: renderer без Node всё равно видит __YUREC_SHELL__.
// Когда: Electron грузит preload до index.html.
// Нельзя сломать: version — это app.getVersion(), не номер двора из www.
// Ещё нельзя отдавать в страницу весь process: только эти два поля.
let ver = "";
// Запасное имя оболочки, если main.js не передал --yurec-shell.
// darwin — это Macintosh: без этой ветки Мак назвался бы linux.
let shell = process.platform === "win32" ? "win" : process.platform === "darwin" ? "mac" : "linux";
for (let i = 0; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (a.indexOf("--yurec-ver=") === 0) ver = a.slice(12);
  if (a.indexOf("--yurec-shell=") === 0) shell = a.slice(14);
}
contextBridge.exposeInMainWorld("__YUREC_SHELL__", { name: shell, version: ver });
