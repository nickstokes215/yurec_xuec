/**
 * Шапка. Полка прочитанного. Ключ «yurec-read» — массив slug. Отказ от автопометки — «yurec-read-skip».
 * markStoryRead снимает slug из skip, кладёт в начало полки и зовёт noteSeen (зашквар после продажи медалей считает только новое).
 * unmarkStoryRead убирает из полки и добавляет в skip, чтобы прокрутка до 90% не поставила галочку снова.
 * Зовут карточки рассказов и use-library. Перепутать ключи — автопометка и ручная полка станут одним списком.
 */

import { useSyncExternalStore } from "react";
import { noteSeen } from "@/lib/use-achievements";

const KEY = "yurec-read";
const SKIP = "yurec-read-skip";

const listeners = new Set<() => void>();

function emit() {
  for (const fn of listeners) fn();
  try {
    window.dispatchEvent(new Event("yurec-progress"));
  } catch {
    /* ignore */
  }
}

function readArr(key: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function writeArr(key: string, list: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    /* ignore */
  }
}
/**
 * slug есть в «yurec-read». Регистр важен. Это не закладка «yurec-bookmarks». Чужой учёт с этим не смешивать.
 */

export function isStoryRead(slug: string): boolean {
  return readArr(KEY).includes(slug);
}
/**
 * Можно ли самому поставить прочитано. false, если slug в skip. persistProgress смотрит это на 90%. Чужой учёт с этим не смешивать.
 */

export function canAutoMark(slug: string): boolean {
  return !readArr(SKIP).includes(slug);
}
/**
 * Пишет полку и чистит skip, затем noteSeen и «yurec-progress». Пустой slug выходит. Повтор не дублирует элемент. Чужой учёт с этим не смешивать.
 */

export function markStoryRead(slug: string) {
  if (!slug) return;
  const read = readArr(KEY);
  const skip = readArr(SKIP).filter((s) => s !== slug);
  writeArr(SKIP, skip);
  if (!read.includes(slug)) writeArr(KEY, [slug, ...read]);
  noteSeen(slug);
  emit();
}
/**
 * Снимает с полки и прячет в skip. Зашквар уже выданный назад не забирает. Чужой учёт с этим не смешивать.
 */

export function unmarkStoryRead(slug: string) {
  if (!slug) return;
  writeArr(KEY, readArr(KEY).filter((s) => s !== slug));
  const skip = readArr(SKIP);
  if (!skip.includes(slug)) writeArr(SKIP, [slug, ...skip]);
  emit();
}
/**
 * Ручной переключатель. Возвращает новое состояние: true если стало прочитано. Чужой учёт с этим не смешивать.
 */

export function toggleStoryRead(slug: string): boolean {
  if (isStoryRead(slug)) {
    unmarkStoryRead(slug);
    return false;
  }
  markStoryRead(slug);
  return true;
}
/**
 * Оба массива пустые. Закладки и медали не стирает. После продажи seen в мете тоже не чистит — это другой ключ. Чужой учёт с этим не смешивать.
 */

export function clearAllRead() {
  writeArr(KEY, []);
  writeArr(SKIP, []);
  emit();
}
/**
 * Длина полки. Зашквары считают её сами через свой readSlugs, не через эту функцию, но число должно сходиться.
 */

export function readCount() {
  return readArr(KEY).length;
}
/**
 * Хук длины. Серверный снимок 0. Чужой учёт с этим не смешивать.
 */

export function useReadCount() {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    readCount,
    () => 0,
  );
}
/**
 * Хук одной галочки. slug замыкается в подписке. Чужой slug не загорится. Чужой учёт с этим не смешивать.
 */

export function useStoryRead(slug: string) {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    () => isStoryRead(slug),
    () => false,
  );
}
