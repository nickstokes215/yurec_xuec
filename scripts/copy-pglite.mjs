// Копирует wasm/data PGlite в функцию Vercel после сборки.
// Зачем: серверная функция не видит node_modules, а движку нужны эти файлы.
// Когда: пост-шаг деплоя, если есть и dist PGlite, и каталог __server.func.
// Нельзя сломать: нет одного из каталогов — тихий выход 0, не ошибка сборки.
// Ещё нельзя тащить сюда лишние файлы: только wasm, data и tar.gz.
import { copyFileSync, existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

const src = "node_modules/@electric-sql/pglite/dist";
const dest = ".vercel/output/functions/__server.func/_libs";
if (!existsSync(dest) || !existsSync(src)) process.exit(0);
// Берёт только бинарники движка. JS бандла этот цикл не касается.
for (const f of readdirSync(src)) {
  if (/\.(wasm|data|tar\.gz)$/i.test(f)) {
    copyFileSync(join(src, f), join(dest, f));
  }
}
