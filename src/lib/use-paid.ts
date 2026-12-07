/**
 * Шапка. Лицензия двора, не код разработчика. Код сверяет matchPaid в secret-gate, слово здесь не хранится.
 * Ключ «yurec-license» = «1». Разовый салют — «yurec-celebrate» = «1», его съедает consumeCelebrate.
 * unlockPaid пишет оба ключа. grantPaidSilent пишет только лицензию (так делает режим разработчика, без второго салюта).
 * lockPaid снимает лицензию, салют и ещё «yurec-dev», гасит notesDev. Перепутать lock и unlock — двор снова станет гостем, а каналы Grok замолчат.
 * Запись уезжает в следующий тик (later), чтобы Android WebView не размонтировал поле ввода в тот же keydown. Зовут paid-gate, донат, фейерверк, читы, license-key.
 * Серверный снимок usePaid всегда false: в APK правду держит localStorage, не сессия превью.
 */

import { useCallback, useSyncExternalStore } from "react";
import { noteRedo } from "@/lib/use-achievements";
import { matchPaid } from "@/lib/secret-gate";

const KEY = "yurec-license";
const CELEBRATE = "yurec-celebrate";

let cache: boolean | undefined;
const listeners = new Set<() => void>();

function emit() {
  for (const fn of listeners) fn();
}

function readPaid(): boolean {
  if (cache !== undefined) return cache;
  try {
    cache = localStorage.getItem(KEY) === "1";
  } catch {
    cache = false;
  }
  return cache;
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

function later(fn: () => void) {
  window.setTimeout(() => {
    try {
      fn();
    } catch {
      /* ignore */
    }
  }, 0);
}
/**
 * matchPaid, затем «yurec-license» и «yurec-celebrate». noteRedo('relic') в следующем тике. Ложный код ключ не трогает. Не пишет «yurec-dev». Чужой учёт с этим не смешивать.
 */

export function unlockPaid(input: string): boolean {
  const ok = matchPaid(input);
  if (!ok) return false;
  cache = true;
  try {
    localStorage.setItem(KEY, "1");
    localStorage.setItem(CELEBRATE, "1");
  } catch {
    /* ignore */
  }
  // Не размонтировать поле ввода в том же тике, что и keydown/input —
  // на Android WebView это нативный краш.
  later(() => {
    emit();
    noteRedo("relic");
  });
  return true;
}
/**
 * Снимает лицензию, салют и «yurec-dev», молчит мосту notesDev(false). Шлёт «yurec-license-changed» и «yurec-dev-changed». Это полный замок, не только рубль.
 */

export function lockPaid() {
  cache = false;
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem(CELEBRATE);
    localStorage.removeItem("yurec-dev");
  } catch {
    /* ignore */
  }
  try {
    const native = (window as Window & { YurecNative?: { notesDev?: (on: boolean, url: string) => void } }).YurecNative;
    if (native && typeof native.notesDev === "function") native.notesDev(false, "");
  } catch {
    /* мост молчит */
  }
  later(() => {
    emit();
    try {
      window.dispatchEvent(new Event("yurec-license-changed"));
      window.dispatchEvent(new Event("yurec-dev-changed"));
    } catch {
      /* ignore */
    }
  });
}
/**
 * Один раз читает «yurec-celebrate» и сразу удаляет. Фейерверк должен звать это один раз, иначе салют повторится на каждом заходе. Чужой учёт с этим не смешивать.
 */

export function consumeCelebrate(): boolean {
  try {
    if (localStorage.getItem(CELEBRATE) === "1") {
      localStorage.removeItem(CELEBRATE);
      return true;
    }
  } catch {
    /* ignore */
  }
  return false;
}
/**
 * Лицензия без ключа celebrate. Её зовёт unlockDeveloper. Повторный салют не ставит. Всё равно noteRedo('relic').
 */

export function grantPaidSilent() {
  cache = true;
  try {
    localStorage.setItem(KEY, "1");
  } catch {
    /* ignore */
  }
  later(() => {
    emit();
    noteRedo("relic");
  });
}

const getServerPaid = () => false;
/**
 * Хук {paid, unlock, lock}. Подписка на emit. На сервере paid всегда false — не класть этот снимок в ключ. Чужой учёт с этим не смешивать.
 */

export function usePaid() {
  const paid = useSyncExternalStore(subscribe, readPaid, getServerPaid);
  const unlock = useCallback((value: string) => unlockPaid(value), []);
  const lock = useCallback(() => lockPaid(), []);
  return { paid, unlock, lock };
}
