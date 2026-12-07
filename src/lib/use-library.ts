/**
 * Шапка. Закладки и «где остановился» на клиенте. Закладки — «yurec-bookmarks» (массив slug). Последнее место — «yurec-last» {slug, percent}.
 * Если в превью есть пользователь, список ещё зеркалится в серверные функции library.ts. Ошибка сети оставляет локальную копию. В APK сервер не исполняется, живёт только localStorage.
 * persistProgress пишет «yurec-last» не чаще, чем имеет смысл, и с 90% зовёт markStoryRead, если можно. На сервер шлёт реже.
 * Перепутать закладку и полку прочитанного — сердечко начнёт ставить зашквар «прочитано» или наоборот.
 */

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { listBookmarks, listProgress, saveProgress, toggleBookmark } from "@/lib/library";
import { markStoryRead, canAutoMark } from "@/lib/use-read";
import { evaluateAchievements } from "@/lib/use-achievements";

const BOOK_KEY = "yurec-bookmarks";
const LAST_KEY = "yurec-last";

let lastSent = { slug: "", at: 0, percent: -1 };
let lastLocal = { slug: "", at: 0, percent: -1 };
const lastListeners = new Set<() => void>();

function emitLast() {
  lastListeners.forEach((fn) => fn());
}

function readList(key: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}
/**
 * Пара slug и percent. Её ждут «продолжить» и крик двора. Процент числом, не строкой.
 */

export type LastRead = { slug: string; percent: number };

let snapRaw: string | null | undefined;
let snapVal: LastRead | null = null;

function parseLast(raw: string | null): LastRead | null {
  if (!raw) return null;
  const parsed = JSON.parse(raw) as LastRead;
  const percent = Number(parsed?.percent);
  if (parsed && typeof parsed.slug === "string" && Number.isFinite(percent)) {
    return { slug: parsed.slug, percent };
  }
  return null;
}
/**
 * Читает «yurec-last» с кэшем сырой строки. Битый JSON — null. На сервере null. Чужой учёт с этим не смешивать.
 */

export function readLast(): LastRead | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(LAST_KEY);
    if (raw === snapRaw) return snapVal;
    snapRaw = raw;
    snapVal = parseLast(raw);
    return snapVal;
  } catch {
    snapRaw = null;
    snapVal = null;
    return null;
  }
}
/**
 * Пишет «yurec-last» и будит подписчиков. Процент не зажимает — это делает вызывающий. Чужой учёт с этим не смешивать.
 */

export function writeLast(slug: string, percent: number) {
  try {
    localStorage.setItem(LAST_KEY, JSON.stringify({ slug, percent }));
  } catch {
    /* ignore */
  }
  emitLast();
}

function subscribeLast(cb: () => void) {
  lastListeners.add(cb);
  if (typeof window !== "undefined") window.addEventListener("storage", cb);
  return () => {
    lastListeners.delete(cb);
    if (typeof window !== "undefined") window.removeEventListener("storage", cb);
  };
}
/**
 * Хук последнего места. Слушает и storage, чтобы другая вкладка тоже увидела. Чужой учёт с этим не смешивать.
 */

export function useLastRead() {
  return useSyncExternalStore(subscribeLast, readLast, () => null);
}
/**
 * Локальный список сразу, серверный — когда пользователь превью догрузился. toggle пишет ключ и evaluateAchievements (медаль закладки). Серверная ошибка локальное не откатывает. Чужой учёт с этим не смешивать.
 */

export function useBookmarks() {
  const { user, isPending } = useCurrentUserState();
  const [slugs, setSlugs] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setSlugs(readList(BOOK_KEY));
    setReady(true);
  }, []);

  useEffect(() => {
    if (isPending || !user) return;
    void listBookmarks()
      .then((rows) => {
        const next = rows.map((r) => r.story_slug);
        setSlugs(next);
        try {
          localStorage.setItem(BOOK_KEY, JSON.stringify(next));
        } catch {
          /* ignore */
        }
      })
      .catch(() => {
        /* keep local */
      });
  }, [user, isPending]);

  const has = useCallback((slug: string) => slugs.includes(slug), [slugs]);

  const toggle = useCallback(
    async (slug: string) => {
      const next = slugs.includes(slug) ? slugs.filter((s) => s !== slug) : [slug, ...slugs];
      setSlugs(next);
      try {
        localStorage.setItem(BOOK_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      try {
        evaluateAchievements();
      } catch {
        /* ignore */
      }
      if (user) {
        try {
          await toggleBookmark({ data: slug });
        } catch {
          /* local copy remains */
        }
      }
    },
    [slugs, user],
  );

  return { slugs, has, toggle, ready };
}
/**
 * Ниже 3% не пишет. С 90% и без skip помечает рассказ прочитанным. Локально — если скачок, другой slug или прошло 400 мс. На сервер — если вошли и не спамили чаще 2,5 с. Чужой учёт с этим не смешивать.
 */

export function persistProgress(slug: string, percent: number, signedIn: boolean) {
  if (percent < 3) return;
  if (percent >= 90 && canAutoMark(slug)) markStoryRead(slug);
  const now = Date.now();
  const jump = Math.abs(percent - lastLocal.percent);
  if (
    lastLocal.slug !== slug ||
    jump >= 2 ||
    percent >= 98 ||
    now - lastLocal.at > 400
  ) {
    lastLocal = { slug, at: now, percent };
    writeLast(slug, percent);
  }
  if (!signedIn) return;
  if (
    lastSent.slug === slug &&
    now - lastSent.at < 2500 &&
    Math.abs(percent - lastSent.percent) < 10 &&
    percent < 98
  ) {
    return;
  }
  lastSent = { slug, at: now, percent };
  void saveProgress({ data: { slug, percent } }).catch(() => undefined);
}
/**
 * Что показать кнопке «продолжить»: серверная свежая запись превью, иначе локальная. Совсем малый или почти полный процент отсекает usableLast. Чужой учёт с этим не смешивать.
 */

export function useContinueStory() {
  const { user, isPending } = useCurrentUserState();
  const local = useLastRead();
  const [remote, setRemote] = useState<LastRead | null>(null);

  useEffect(() => {
    if (isPending || !user) return;
    void listProgress()
      .then((rows) => {
        const top = rows[0];
        if (top) setRemote({ slug: top.story_slug, percent: top.percent });
      })
      .catch(() => undefined);
  }, [user, isPending]);

  const pick = usableLast(remote) ?? usableLast(local);
  return pick;
}

function usableLast(x: LastRead | null): LastRead | null {
  if (!x || !x.slug) return null;
  if (x.percent <= 3 || x.percent >= 99) return null;
  return x;
}
