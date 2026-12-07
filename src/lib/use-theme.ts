/**
 * Шапка. Тема оформления. Ключ «yurec-theme»: light, dark, black, sepia, negative, eink или system. Пусто и мусор — dark.
 * system смотрит prefers-color-scheme. На документ вешается data-theme уже разрешённым значением, не словом system.
 * Зашквар черноты ждёт именно «black». Смена темы зовёт noteFlag и, для чёрной, noteRedo('reblack'). Не путать с иконкой horror в «yurec-app-icon».
 */

import { useCallback, useEffect, useSyncExternalStore } from "react";

import { noteFlag, noteRedo } from "@/lib/use-achievements";
/**
 * Семь значений, включая system. В ключ пишется выбор, не вычисленная тема. Чужой учёт с этим не смешивать.
 */

export type ThemeChoice = "light" | "dark" | "black" | "sepia" | "negative" | "eink" | "system";
/**
 * Тема без system. Её видит CSS. Чёрная — и выбор black, и system в тёмной ОС, но зашквар смотрит сырой ключ.
 */
export type ThemeResolved = "light" | "dark" | "black" | "sepia" | "negative" | "eink";

const KEY = "yurec-theme";
const listeners = new Set<() => void>();
let cache: ThemeChoice | undefined;

function emit() {
  for (const fn of listeners) fn();
}

function readChoice(): ThemeChoice {
  if (cache) return cache;
  try {
    const v = localStorage.getItem(KEY);
    if (v === "light" || v === "dark" || v === "black" || v === "sepia" || v === "negative" || v === "eink" || v === "system") cache = v;
    else cache = "dark";
  } catch {
    cache = "dark";
  }
  return cache;
}
/**
 * Выбор → конкретная тема. system падает в dark, если matchMedia недоступен. Чужой учёт с этим не смешивать.
 */

export function resolveTheme(choice: ThemeChoice = readChoice()): ThemeResolved {
  if (choice === "system") {
    try {
      return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
    } catch {
      return "dark";
    }
  }
  return choice;
}
/**
 * Ставит data-theme на html. Ключ не пишет. Зовут при старте и после setTheme. Чужой учёт с этим не смешивать.
 */

export function applyTheme(choice?: ThemeChoice) {
  const resolved = resolveTheme(choice ?? readChoice());
  const root = document.documentElement;
  root.setAttribute("data-theme", resolved);
  root.style.colorScheme = resolved === "dark" || resolved === "black" || resolved === "sepia" ? "dark" : "light";
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    const color =
      resolved === "light" ? "#e7dfd0" :
      resolved === "black" ? "#000000" :
      resolved === "sepia" ? "#2a1d14" :
      resolved === "negative" ? "#f4f4f3" :
      resolved === "eink" ? "#f7f4ec" :
      "#0b0b0c";
    meta.setAttribute("content", color);
  }
}
/**
 * Пишет «yurec-theme», применяет, зовёт зашквары. Чужое слово readChoice потом прочитает как dark и затрёт при следующей записи.
 */

export function setTheme(next: ThemeChoice) {
  cache = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    /* ignore */
  }
  applyTheme(next);
  emit();
  try {
    noteFlag("theme");
    if (next === "black") noteRedo("reblack");
  } catch {
    /* ignore */
  }
}
/**
 * Только light ↔ dark. С black, sepia и остальных прыгает в light. Не крутит весь список. Чужой учёт с этим не смешивать.
 */

export function cycleLightDark() {
  const now = resolveTheme();
  setTheme(now === "light" ? "dark" : "light");
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
/**
 * Хук выбора и разрешённой темы. Серверный снимок dark.
 */

export function useTheme() {
  const choice = useSyncExternalStore(subscribe, readChoice, () => "dark" as ThemeChoice);
  const resolved = resolveTheme(choice);
  useEffect(() => {
    applyTheme(choice);
    if (choice !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: light)");
    const on = () => applyTheme("system");
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [choice]);
  const set = useCallback((v: ThemeChoice) => setTheme(v), []);
  const cycle = useCallback(() => cycleLightDark(), []);
  return { choice, resolved, set, cycle };
}
