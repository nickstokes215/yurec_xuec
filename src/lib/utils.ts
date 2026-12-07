/**
 * Шапка. Мелочь оболочки. cn — классы Tailwind. Возврат назад — sessionStorage «yurec-return», не localStorage: закрыл вкладку — снова на корень.
 * rememberReturn пишет только полку, видео, прессу, сохранённое, цитаты, игры и героев. Страницу рассказа не запоминает, чтобы «назад» не зациклился.
 * Зовут шапка. Перепутать с «yurec-last» — кнопка назад откроет процент чтения вместо раздела.
 */

import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
/**
 * Склеивает классы. Хранилища нет. Путать с темой нечего. Чужой учёт с этим не смешивать.
 */

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const RETURN_KEY = "yurec-return";
/**
 * Кладёт путь в «yurec-return», если раздел из белого списка. /story игнорирует. Чужой путь не затирает прошлый.
 */

export function rememberReturn(path: string) {
  if (path.startsWith("/story")) return;
  const keep =
    path === "/" ||
    path.startsWith("/videos") ||
    path.startsWith("/press") ||
    path.startsWith("/saved") ||
    path.startsWith("/citats") ||
    path.startsWith("/game") ||
    path.startsWith("/characters");
  if (!keep) return;
  try {
    sessionStorage.setItem(RETURN_KEY, path);
  } catch {
    /* ignore */
  }
}
/**
 * Читает тот же ключ или «/». Ошибка хранилища тоже «/». Чужой учёт с этим не смешивать.
 */

export function getReturnPath() {
  try {
    return sessionStorage.getItem(RETURN_KEY) || "/";
  } catch {
    return "/";
  }
}