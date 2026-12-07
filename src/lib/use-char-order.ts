/**
 * Шапка. Свой порядок героев по группам. Один ключ «yurec-char-order»: объект group → массив id.
 * mergeCharOrder не теряет новых героев из кода и выкидывает id, которых больше нет. Пустой объект ключ удаляет.
 * Зовут списки персонажей. Перепутать с «yurec-game-order» — герои встанут в порядке игр. Чужой учёт с этим не смешивать.
 */

import { useCallback, useSyncExternalStore } from "react";
import { charactersForGroup, type Character } from "@/data/catalog";

const KEY = "yurec-char-order";
const listeners = new Set<() => void>();
let cache: Record<string, string[]> | undefined;

function emit() {
  cache = undefined;
  for (const fn of listeners) fn();
  try {
    window.dispatchEvent(new Event("yurec-char-order"));
  } catch {
    /* ignore */
  }
}

function readAll(): Record<string, string[]> {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : {};
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const out: Record<string, string[]> = {};
      for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
        if (Array.isArray(v)) out[k] = v.filter((x): x is string => typeof x === "string");
      }
      cache = out;
      return out;
    }
  } catch {
    /* ignore */
  }
  cache = {};
  return cache;
}

function writeAll(map: Record<string, string[]>) {
  cache = map;
  try {
    if (Object.keys(map).length === 0) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, JSON.stringify(map));
  } catch {
    /* ignore */
  }
  emit();
}
/**
 * Склейка сохранённого порядка и заводского. Сначала живые сохранённые, потом новенькие, которых в сейве не было. Чужой id из сейва отбрасывается.
 */

export function mergeCharOrder(saved: string[] | undefined, factory: string[]): string[] {
  const factorySet = new Set(factory);
  const seen = new Set<string>();
  const kept: string[] = [];
  if (saved) {
    for (const id of saved) {
      if (factorySet.has(id) && !seen.has(id)) {
        kept.push(id);
        seen.add(id);
      }
    }
  }
  const result = kept.slice();
  for (let i = 0; i < factory.length; i++) {
    const id = factory[i];
    if (seen.has(id)) continue;
    let insertAt = result.length;
    for (let j = i + 1; j < factory.length; j++) {
      const idx = result.indexOf(factory[j]);
      if (idx !== -1) {
        insertAt = idx;
        break;
      }
    }
    result.splice(insertAt, 0, id);
    seen.add(id);
  }
  return result;
}
/**
 * Герои группы уже в порядке пользователя. Группа обязана совпасть с charactersForGroup. Чужой учёт с этим не смешивать.
 */

export function orderedCharacters(group: string): Character[] {
  const factory = charactersForGroup(group);
  const saved = readAll()[group];
  if (!saved || !saved.length) return factory;
  const map = new Map(factory.map((c) => [c.id, c]));
  return mergeCharOrder(saved, factory.map((c) => c.id))
    .map((id) => map.get(id))
    .filter((c): c is Character => Boolean(c));
}
/**
 * Пишет порядок одной группы, остальные не затирает. Потом событие «yurec-char-order». Чужой учёт с этим не смешивать.
 */

export function setGroupOrder(group: string, ids: string[]) {
  const all = { ...readAll() };
  all[group] = ids.slice();
  writeAll(all);
}
/**
 * Снимает весь ключ. Все группы снова заводские. Чужой учёт с этим не смешивать.
 */

export function resetCharOrder() {
  cache = {};
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  emit();
}
/**
 * Хук чтения и записи. Серверный снимок — заводской порядок, без ключа. Чужой учёт с этим не смешивать.
 */

export function useCharOrder() {
  const stamp = useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => JSON.stringify(readAll()),
    () => "",
  );
  const custom = stamp !== "{}" && stamp !== "";
  const reset = useCallback(() => resetCharOrder(), []);
  return { custom, reset, stamp };
}
