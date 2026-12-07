/**
 * Шапка. Кегль и гарнитура читалки. Размер — «yurec-font» (число, по умолчанию 19, рамки 8…32). Откуда взяли — «yurec-font-src». Гарнитура — «yurec-font-face».
 * Зашквар «shrift» смотрит, что «yurec-font» не пустой и не «19». Запись дефолта 19 медаль не даст. Не путать со шрифтом открытки в «yurec-postcard».
 * Старый комментарий про www/app.js оставлен: ключи те же. Зовут читалку и настройки. Чужой учёт с этим не смешивать.
 */

import { useSyncExternalStore } from "react";

/**
 * Имя ключа размера, строка «yurec-font». Экспорт, чтобы зашквар и читалка не плодили второе имя. Чужой учёт с этим не смешивать.
 */
/** Размер и стиль текста рассказа. Те же ключи, что в www/app.js. */
export const FONT_KEY = "yurec-font";
const SRC_KEY = "yurec-font-src";
const FACE_KEY = "yurec-font-face";
/**
 * Нижняя граница кегля. Ниже clamp не пустит. Чужой учёт с этим не смешивать.
 */
export const FONT_MIN = 8;
/**
 * Верхняя граница. Выше не пишется. Чужой учёт с этим не смешивать.
 */
export const FONT_MAX = 32;
/**
 * 19. Сброс возвращает сюда. Зашквар считает 19 «ещё не трогали».
 */
export const FONT_DEFAULT = 19;
/**
 * slider, keys или reset. Пишется в «yurec-font-src». reset ещё и размер ставит на 19.
 */

export type FontSource = "slider" | "keys" | "reset";
/**
 * Набор гарнитур и css-стеков. id уходит в «yurec-font-face». Чужой id читается как default. Чужой учёт с этим не смешивать.
 */

export const FONT_FACES = [
  { id: "default", label: "Стандартный", stack: '"Noto Serif", Georgia, serif' },
  { id: "system", label: "Системный", stack: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' },
  { id: "roboto", label: "Roboto", stack: 'Roboto, "Noto Sans", Arial, sans-serif' },
  { id: "arial", label: "Arial", stack: "Arial, Helvetica, sans-serif" },
  { id: "georgia", label: "Georgia", stack: "Georgia, serif" },
  { id: "times", label: "Times", stack: '"Times New Roman", Times, serif' },
  { id: "verdana", label: "Verdana", stack: "Verdana, Geneva, sans-serif" },
  { id: "trebuchet", label: "Trebuchet", stack: '"Trebuchet MS", sans-serif' },
  { id: "courier", label: "Courier", stack: '"Courier New", Courier, monospace' },
  { id: "palatino", label: "Palatino", stack: 'Palatino, "Palatino Linotype", "Book Antiqua", serif' },
  { id: "ubuntu", label: "Ubuntu", stack: '"Yurec Ubuntu", Ubuntu, sans-serif' },
  { id: "comic", label: "Comic", stack: '"Comic Sans MS", "Yurec Comic", "Comic Sans", cursive' },
] as const;
/**
 * Объединение id из FONT_FACES. Не путать с PostFont открытки. Чужой учёт с этим не смешивать.
 */

export type FontFaceId = (typeof FONT_FACES)[number]["id"];

const listeners = new Set<() => void>();
let size = FONT_DEFAULT;
let source: FontSource = "reset";
let face: FontFaceId = "default";

function clamp(n: number) {
  if (!Number.isFinite(n)) return FONT_DEFAULT;
  return Math.max(FONT_MIN, Math.min(FONT_MAX, Math.round(n)));
}
/**
 * Находит строку гарнитуры или первую. Не пишет ключ. Чужой учёт с этим не смешивать.
 */

export function fontFaceById(id?: string) {
  return FONT_FACES.find((f) => f.id === id) || FONT_FACES[0];
}

function readStored() {
  try {
    const n = Number(localStorage.getItem(FONT_KEY));
    size = n >= FONT_MIN && n <= FONT_MAX ? Math.round(n) : FONT_DEFAULT;
    const s = localStorage.getItem(SRC_KEY);
    source = s === "slider" || s === "keys" || s === "reset" ? s : "reset";
    face = fontFaceById(localStorage.getItem(FACE_KEY) || "").id;
  } catch {
    size = FONT_DEFAULT;
    source = "reset";
    face = "default";
  }
}

readStored();

function emit() {
  for (const fn of listeners) fn();
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
/**
 * Пишет размер и источник. reset игнорирует переданное число и берёт 19. Потом emit.
 */

export function setReaderFont(n: number, src: FontSource) {
  size = src === "reset" ? FONT_DEFAULT : clamp(n);
  source = src;
  try {
    localStorage.setItem(FONT_KEY, String(size));
    localStorage.setItem(SRC_KEY, src);
  } catch {
    /* память закрыта */
  }
  emit();
}
/**
 * Пишет только гарнитуру. Размер не трогает. Чужой учёт с этим не смешивать.
 */

export function setReaderFace(id: string) {
  face = fontFaceById(id).id;
  try {
    localStorage.setItem(FACE_KEY, face);
  } catch {
    /* память закрыта */
  }
  emit();
}
/**
 * Хук size, source, face. До гидрации — дефолты. Подписка общая на оба ключа. Чужой учёт с этим не смешивать.
 */

export function useReaderFont() {
  const value = useSyncExternalStore(subscribe, () => size, () => FONT_DEFAULT);
  const src = useSyncExternalStore(subscribe, () => source, () => "reset" as FontSource);
  const faceId = useSyncExternalStore(subscribe, () => face, () => "default" as FontFaceId);
  return { size: value, source: src, face: faceId };
}