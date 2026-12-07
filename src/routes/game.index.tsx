/*
 * Роут /game/ — хаб шести игр двора.
 * Откуда открывается: вкладка «Игры». Отсюда же паспорт двора.
 * Игры: квест, кроссворды, Помойкобол (av), Алконоид (ark), Юртрис (yt), «Юрца игра» (svoya).
 * Счёт на карточках берётся из своих хранилищ и событий. Порядок карточек — useGameOrder.
 * Долгий зажим двигает карточку. Ссылка «Открыть» не должна сработать, если жест уже съеден.
 * Нельзя сломать: id в catalog и поле to. Хаб — единственное место, где шесть игр собраны вместе.
 * Помойкобол слушает yurec-av-wins, Алконоид — yurec-ark-wins, Юртрис — yurec-yt, перья — yurec-svoya.
 */

import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { LEVELS, QUEST_COVER, CROSSWORDS_COVER, AV_COVER, AV_CHAIN, avBeatenCount, ARK_COVER, ARK_CHAIN, arkBeatenCount, YT_COVER, AV_HUB_BLURB, ARK_HUB_BLURB, QUEST_HUB_BLURB, CROSSWORD_HUB_BLURB } from "@/data/game";
import { SVOYA_COVER, SVOYA_HUB_BLURB } from "@/data/svoya-meta";
import { bestScore, readFeathers } from "@/lib/svoya-stats";
import { CROSSWORDS } from "@/data/crossword";
import { useAllEndings } from "@/lib/use-game";
import { openZoom } from "@/lib/zoom";
import { isVibrateOn } from "@/lib/use-settings";
import { setGameOrder, useGameOrder, type GameHubId } from "@/lib/use-game-order";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/game/")({ component: GamesHub });

// Тот же порог, что у героев: зажим узнаётся одной рукой на всех досках.
const HOLD_MS = 400;

// Карточка хаба. to — куда ведёт «Открыть». score — чужой счёт, хаб его только показывает.
type GameMeta = {
  id: GameHubId;
  to: "/game/quest" | "/game/crosswords" | "/game/av" | "/game/ark" | "/game/yt" | "/game/svoya";
  cover: string;
  title: string;
  score?: string;
  blurb?: string;
};

// Собирает шесть карточек в сохранённом порядке. Нет id в каталоге — карточка просто не рисуется.
function GamesHub() {
  const all = useAllEndings();
  const order = useGameOrder();
  const avOpen = useSyncExternalStore(
    (fn) => {
      window.addEventListener("storage", fn);
      window.addEventListener("yurec-av-wins", fn);
      return () => {
        window.removeEventListener("storage", fn);
        window.removeEventListener("yurec-av-wins", fn);
      };
    },
    // Помойкобол. На сервере 0, чтобы гидрация не выдумала чужие победы.
    avBeatenCount,
    () => 0,
  );
  const arkOpen = useSyncExternalStore(
    (fn) => {
      window.addEventListener("storage", fn);
      window.addEventListener("yurec-ark-wins", fn);
      return () => {
        window.removeEventListener("storage", fn);
        window.removeEventListener("yurec-ark-wins", fn);
      };
    },
    // Алконоид. Своё событие, не общее с Помойкоболом — счётчики не смешиваются.
    arkBeatenCount,
    () => 0,
  );
  const ytLine = useSyncExternalStore(
    (fn) => {
      window.addEventListener("storage", fn);
      window.addEventListener("yurec-yt", fn);
      return () => {
        window.removeEventListener("storage", fn);
        window.removeEventListener("yurec-yt", fn);
      };
    },
    () => {
      try {
        const clears = JSON.parse(localStorage.getItem("yurec-yt-clears") || "{}") as Record<string, number>;
        let n = 0;
        // Юртрис пишет уровень то числом, то строкой. Считаем оба, иначе «пройдено» врёт.
        for (let i = 1; i <= 10; i++) if (clears[i] || clears[String(i)]) n += 1;
        const hall = JSON.parse(localStorage.getItem("yurec-yt-scores") || "[]") as { score?: number }[];
        const best = Array.isArray(hall) ? hall.reduce((m, row) => Math.max(m, row.score || 0), 0) : 0;
        return `пройдено: ${n} / 10\nрекорд: ${best}`;
      } catch {
        return "пройдено: 0 / 10\nрекорд: 0";
      }
    },
    () => "пройдено: 0 / 10\nрекорд: 0",
  );
  const svoyaLine = useSyncExternalStore(
    (fn) => {
      window.addEventListener("storage", fn);
      window.addEventListener("yurec-svoya", fn);
      return () => {
        window.removeEventListener("storage", fn);
        window.removeEventListener("yurec-svoya", fn);
      };
    },
    // «Юрца игра»: перья — собранные призы, рекорд — лучший счёт. Это не концовки квеста.
    () => `перья: ${readFeathers().length} / 10\nрекорд: ${bestScore()}`,
    () => "перья: 0 / 10\nрекорд: 0",
  );
  const questOpen = LEVELS.reduce((n, l) => n + ((all[l.id]?.length ?? 0) >= l.endings.length && l.endings.length > 0 ? 1 : 0), 0);
  const questTotal = LEVELS.length;
  const cwOpen = CROSSWORDS.reduce((n, cw) => n + (all[cw.id]?.length ?? 0), 0);
  const catalog: Record<GameHubId, GameMeta> = {
    quest: {
      id: "quest",
      to: "/game/quest",
      cover: QUEST_COVER,
      title: "Юрцовский квест",
      score: `пройдено: ${questOpen} / ${questTotal}`,
      blurb: QUEST_HUB_BLURB,
    },
    crosswords: {
      id: "crosswords",
      to: "/game/crosswords",
      cover: CROSSWORDS_COVER,
      title: "Шотманские кроссворды",
      score: `разгадано: ${cwOpen} / ${CROSSWORDS.length}`,
      blurb: CROSSWORD_HUB_BLURB,
    },
    av: { id: "av", to: "/game/av", cover: AV_COVER, title: "Помойкобол", score: `отбито: ${avOpen} / ${AV_CHAIN.length}`, blurb: AV_HUB_BLURB },
    ark: { id: "ark", to: "/game/ark", cover: ARK_COVER, title: "Алконоид", score: `разбито: ${arkOpen} / ${ARK_CHAIN.length}`, blurb: ARK_HUB_BLURB },
    yt: { id: "yt", to: "/game/yt", cover: YT_COVER, title: "Юртрис", score: ytLine, blurb: "Ламповый тетрис девяностых. Фигурки — цвета героев Шотмана. Десять уровней: сначала скорость, потом мусор снизу." },
    svoya: { id: "svoya", to: "/game/svoya", cover: SVOYA_COVER, title: "Юрца игра", score: svoyaLine, blurb: SVOYA_HUB_BLURB },
  };
  const list = order.ids.map((id) => catalog[id]).filter((g): g is GameMeta => !!g);

  return (
    <main className="px-4 pt-4 pb-10 wide:px-6">
      <p className="text-[11px] font-medium tracking-[0.16em] text-muted uppercase">Игры</p>
      <h2 className="mt-1 font-sans text-2xl font-semibold leading-tight">Игры двора</h2>
      <p className="mt-2 font-serif text-[16px] leading-relaxed text-muted">
        Шесть игр. На телефоне столбик, на планшете — два ряда. Зажми карточку — перетащи любимую наверх.
      </p>
      <Link
        to="/passport"
        data-tour="game-pass"
        className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-[#1a140c] px-4 py-3 shadow-[0_0_0_1px_#e3b341]"
      >
        <div className="min-w-0">
          <p className="text-[11px] font-medium tracking-[0.16em] text-[#e3b341] uppercase">Справка</p>
          <p className="truncate text-[16px] font-semibold">Паспорт двора</p>
          <p className="mt-0.5 text-[13px] text-muted">Что уже прочитано, отбито и разгадано.</p>
        </div>
        <span className="shrink-0 text-subtle">▸</span>
      </Link>
      <GameGrid list={list} />
    </main>
  );
}

// Перестановка карточек. Жест общий с героями, класс char-dragging тоже общий — не заводи второй.
function GameGrid({ list }: { list: GameMeta[] }) {
  const listRef = useRef(list);
  listRef.current = list;
  const [dragId, setDragId] = useState<string | null>(null);
  const dragIdRef = useRef<string | null>(null);
  const hold = useRef(0);
  const start = useRef({ x: 0, y: 0 });
  const swallowed = useRef(false);

  function clearHold() {
    if (hold.current) {
      window.clearTimeout(hold.current);
      hold.current = 0;
    }
  }

  function stopDrag() {
    clearHold();
    if (!dragIdRef.current) return;
    dragIdRef.current = null;
    setDragId(null);
    document.body.classList.remove("char-dragging");
  }

  function startDrag(id: string) {
    hold.current = 0;
    dragIdRef.current = id;
    swallowed.current = true;
    setDragId(id);
    document.body.classList.add("char-dragging");
    try {
      if (isVibrateOn()) navigator.vibrate?.(18);
    } catch {
      /* ignore */
    }
  }

  // Тянущую карточку исключаем из попадания, иначе она не уедет на чужое место.
  function hitGid(x: number, y: number) {
    const skipId = dragIdRef.current;
    const skip = skipId ? (document.querySelector(`[data-gid="${skipId}"]`) as HTMLElement | null) : null;
    const prev = skip?.style.pointerEvents ?? "";
    if (skip) skip.style.pointerEvents = "none";
    const hit = document.elementFromPoint(x, y)?.closest("[data-gid]") as HTMLElement | null;
    if (skip) skip.style.pointerEvents = prev;
    return hit?.getAttribute("data-gid") ?? null;
  }

  function moveAt(x: number, y: number) {
    const id = dragIdRef.current;
    if (id) {
      const over = hitGid(x, y);
      if (!over || over === id) return;
      const ids = listRef.current.map((g) => g.id);
      const from = ids.indexOf(id as GameHubId);
      const to = ids.indexOf(over as GameHubId);
      if (from < 0 || to < 0 || from === to) return;
      ids.splice(from, 1);
      ids.splice(to, 0, id as GameHubId);
      setGameOrder(ids);
      return;
    }
    const dx = x - start.current.x;
    const dy = y - start.current.y;
    if (dx * dx + dy * dy > 144) clearHold();
  }

  useEffect(() => {
    function onScroll() {
      if (!dragIdRef.current) clearHold();
    }
    function onPointerMove(e: PointerEvent) {
      if (e.pointerType !== "mouse") return;
      if (dragIdRef.current) e.preventDefault();
      moveAt(e.clientX, e.clientY);
    }
    function onPointerUp() {
      stopDrag();
    }
    function onPointerCancel() {
      if (hold.current || dragIdRef.current) return;
      stopDrag();
    }
    function onTouchMove(e: TouchEvent) {
      const t = e.touches[0] || e.changedTouches[0];
      if (!t) return;
      if (dragIdRef.current && e.cancelable) e.preventDefault();
      moveAt(t.clientX, t.clientY);
    }
    function onTouchEnd() {
      stopDrag();
    }
    function onTouchCancel() {
      if (hold.current || dragIdRef.current) return;
      stopDrag();
    }
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("pointermove", onPointerMove, { passive: false });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerCancel);
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd);
    window.addEventListener("touchcancel", onTouchCancel);
    return () => {
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerCancel);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchCancel);
      document.body.classList.remove("char-dragging");
    };
  }, []);

  return (
    <ul className="game-board mt-4">
      {list.map((g, i) => (
        <li key={g.id} data-gid={g.id} data-tour={i === 0 ? "game-card" : undefined} className={cn(dragId === g.id && "is-dragging")}>
          <article
            className={cn(
              "game-row overflow-hidden rounded-2xl bg-surface shadow-[0_0_0_1px_rgba(255,255,255,0.06)]",
              dragId === g.id && "relative z-10 scale-[1.03] shadow-[0_12px_28px_rgba(0,0,0,0.45)]",
            )}
            onPointerDown={(e) => {
              if (e.button != null && e.button !== 0) return;
              start.current = { x: e.clientX, y: e.clientY };
              swallowed.current = false;
              clearHold();
              const id = g.id;
              hold.current = window.setTimeout(() => startDrag(id), HOLD_MS);
            }}
            onContextMenu={(e) => e.preventDefault()}
            style={{ touchAction: "pan-y" }}
          >
            <button
              type="button"
              onClick={() => {
                // Зажим съел жест — зум обложки не открываем.
                if (swallowed.current) return;
                openZoom(g.cover);
              }}
              className="game-row-pic"
              aria-label={`Открыть обложку: ${g.title}`}
            >
              <img src={g.cover} alt="" loading="lazy" decoding="async" draggable={false} />
            </button>
            <div className="game-row-body">
              <h3 className="font-sans text-[17px] font-semibold leading-tight">{g.title}</h3>
              {g.score ? <p className="mt-0.5 text-[11px] tabular-nums whitespace-pre-line text-subtle">{g.score}</p> : null}
              {g.blurb ? <p className="game-row-blurb">{g.blurb}</p> : null}
              <Link
                to={g.to}
                className="mt-2 grid h-10 w-full place-items-center rounded-xl bg-hero text-sm font-medium text-hero-fg"
                onClick={(e) => {
                  // И ссылку «Открыть» тоже гасим, пока палец ещё в перетаскивании.
                  if (swallowed.current) {
                    e.preventDefault();
                    return;
                  }
                }}
                onPointerDown={(e) => e.stopPropagation()}
              >
                Открыть
              </Link>
            </div>
          </article>
        </li>
      ))}
    </ul>
  );
}
