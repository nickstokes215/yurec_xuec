/*
 * Роут /zashkvary — зашквары двора. Это достижения, не цитатник.
 * Откуда открывается: пункт меню и ссылка из «Инфо». Цитатник «Зашквары Юрца» — соседний /citats.
 * Список ACHIEVEMENTS и обложки берутся из src/data/achievements. Что открыто — useAchievements.
 * Просмотр ворона (isAchPeek) временный, до перезахода. Обнуление стирает медали, не прогресс чтения и побед.
 * Нельзя сломать: слово подтверждения «обнулиться» и запрет скролла под модалкой. Иначе медали сгорят с одного тапа.
 * Закрытая медаль показывает замок и намёк, не название. Не подписывай закрытое — это и есть сюрприз.
 */

import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { ACH_COVER, ACH_LOCKED, ACH_PITCH, ACH_TOTAL, ACHIEVEMENTS, type Achievement } from "@/data/achievements";
import { useAchievements, isAchPeek, setAchPeek, wipeAchievements } from "@/lib/use-achievements";
import { openZoom } from "@/lib/zoom";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/zashkvary")({ component: ZashkvaryPage });

// Дата открытия медали. Пустой ts — медаль без времени, строку не рисуем.
function formatWhen(ts: number) {
  if (!ts) return "";
  try {
    return new Date(ts).toLocaleString("ru-RU", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

// Доска медалей. Открытие само считается в use-achievements, здесь только показ и обнуление.
function ZashkvaryPage() {
  const { opened, when, count } = useAchievements();
  const peek = isAchPeek();
  const [pick, setPick] = useState<Achievement | null>(null);
  const [wipeOpen, setWipeOpen] = useState(false);
  const [wipeWord, setWipeWord] = useState("");
  const [wipeErr, setWipeErr] = useState(false);
  const [wipeDone, setWipeDone] = useState("");
  const pickOpen = pick ? opened(pick.id) : false;

  useEffect(() => {
    if (!pick && !wipeOpen) return;
    const html = document.documentElement;
    const body = document.body;
    const y = window.scrollY;
    // Модалка не должна уезжать вместе со страницей. Запоминаем scrollY и возвращаем его при закрытии.
    html.classList.add("modal-lock");
    body.style.top = `-${y}px`;
    const block = (e: TouchEvent) => {
      const t = e.target as HTMLElement | null;
      // Внутри карточки палец можно двигать. По тёмному фону — нет, иначе под модалкой едет доска.
      if (t && t.closest(".ach-modal-card")) return;
      e.preventDefault();
    };
    document.addEventListener("touchmove", block, { passive: false });
    return () => {
      html.classList.remove("modal-lock");
      body.style.top = "";
      document.removeEventListener("touchmove", block);
      window.scrollTo(0, y);
    };
  }, [pick, wipeOpen]);

  return (
    <main className="px-4 pt-4 pb-10 wide:px-6">
      <Link to="/about" className="inline-flex h-10 items-center gap-1.5 text-sm text-muted">
        <ArrowLeft className="size-4" />
        Назад в Инфо
      </Link>
      <button
        type="button"
        onClick={() => openZoom(ACH_COVER)}
        className="mx-auto mt-3 block w-full max-w-[22rem]"
        aria-label="Открыть обложку: Зашквары двора"
      >
        <img
          src={ACH_COVER}
          alt="Зашквары двора"
          className="aspect-square w-full rounded-2xl object-cover shadow-[0_0_0_1px_rgba(255,255,255,0.08)]"
        />
      </button>
      <p className="mt-5 text-center text-[11px] font-medium tracking-[0.16em] text-muted uppercase">Инфо</p>
      <h2 className="mt-1 text-center font-sans text-2xl font-semibold leading-tight">Зашквары двора</h2>
      <p className="mt-2 font-serif text-[16px] leading-relaxed text-muted">{ACH_PITCH}</p>
      <p className="mt-4 text-center text-[12px] tabular-nums text-subtle">
        открыто {count} / {ACH_TOTAL}
        {peek ? <span className="block mt-1 text-[11px] text-[#c9a227]">просмотр ворона · до перезахода</span> : null}
      </p>
      <ul className="ach-board mt-4" data-tour="zash-board">
        {ACHIEVEMENTS.map((a) => {
          const on = opened(a.id);
          return (
            <li key={a.id}>
              <button
                type="button"
                onClick={() => setPick(a)}
                className={cn(
                  "flex h-full w-full flex-col overflow-hidden rounded-2xl bg-surface text-left shadow-[0_0_0_1px_rgba(255,255,255,0.06)]",
                  on && "shadow-[0_0_0_1px_rgba(201,162,39,0.45)]",
                )}
              >
                <span className="relative aspect-square w-full overflow-hidden bg-elevated">
                  <img
                    src={on ? a.photo : ACH_LOCKED}
                    alt=""
                    className={cn("h-full w-full object-cover", !on && "ach-locked-img")}
                  />
                  {!on ? (
                    <span className="ach-lock-label">???</span>
                  ) : null}
                </span>
                <span className={cn("block px-2.5 py-2 text-center text-[12px] font-semibold leading-tight", on ? "text-gold" : "text-subtle")}>
                  {on ? a.title : "Закрыто"}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        onClick={() => {
          setWipeWord("");
          setWipeErr(false);
          setWipeOpen(true);
        }}
        className="mt-8 flex h-12 w-full items-center justify-center rounded-2xl bg-elevated text-sm font-medium text-danger"
      >
        Обнулиться
      </button>
      {wipeDone ? <p className="mt-2 text-center text-[12px] text-subtle">{wipeDone}</p> : null}

      {wipeOpen ? (
        <div
          className="ach-modal fixed inset-0 z-[120] grid place-items-center bg-void/80 px-6"
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.target === e.currentTarget && setWipeOpen(false)}
        >
          <form
            className="ach-modal-card w-full max-w-[340px] rounded-2xl bg-surface px-4 py-4 shadow-[0_0_0_1px_rgba(255,255,255,0.08)]"
            onSubmit={(e) => {
              e.preventDefault();
              // Слово-замок. Любая другая фраза не трогает список. Регистр не важен, пробелы по краям снимаются.
              if (wipeWord.trim().toLowerCase() !== "обнулиться") {
                setWipeErr(true);
                return;
              }
              // Стираются только медали. Прочитанное и победы в играх остаются, старые медали сами не вернутся.
              wipeAchievements();
              setAchPeek(false);
              setWipeOpen(false);
              setWipeDone("Список пуст. Двор продал медали.");
            }}
          >
            <p className="text-center font-sans text-[15px] font-semibold">Медали продадут</p>
            <p className="mt-2 text-center text-[13px] leading-relaxed text-subtle">
              Это не шутка. Весь список исчезнет. Двор забудет, за что они висели. Прочитанное и победы в играх останутся, но старые медали сами не вернутся — только за новые дела.
            </p>
            <p className="mt-2 text-center text-[13px] text-fg">Напиши слово обнулиться.</p>
            <input
              autoFocus
              value={wipeWord}
              onChange={(e) => {
                setWipeWord(e.target.value);
                setWipeErr(false);
              }}
              autoComplete="off"
              placeholder="обнулиться"
              className="mt-3 h-12 w-full rounded-xl bg-elevated px-3 text-center text-sm"
            />
            {wipeErr ? <p className="mt-2 text-center text-[12px] text-danger">Не то слово. Нужно ровно: обнулиться.</p> : null}
            <div className="mt-4 flex gap-2">
              <button type="button" onClick={() => setWipeOpen(false)} className="h-11 flex-1 rounded-xl bg-elevated text-sm font-medium">
                Отмена
              </button>
              <button type="submit" className="h-11 flex-1 rounded-xl bg-gold text-sm font-medium text-gold-fg">
                Обнулить
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {pick ? (
        <div
          className="ach-modal fixed inset-0 z-[120] grid place-items-center bg-void/80 px-6"
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.target === e.currentTarget && setPick(null)}
          onTouchMove={(e) => {
            if (!(e.target as HTMLElement).closest(".ach-modal-card")) e.preventDefault();
          }}
        >
          <div className="ach-modal-card w-full max-w-[340px] overflow-hidden rounded-2xl bg-surface shadow-[0_0_0_1px_rgba(255,255,255,0.08)]">
            <img src={pickOpen ? pick.photo : ACH_LOCKED} alt="" className="aspect-square w-full object-cover" />
            <div className="px-4 py-4">
              <p className="text-center text-[11px] font-medium tracking-[0.14em] text-muted uppercase">
                {pickOpen ? "Зашквар открыт" : "Пока закрыто"}
              </p>
              <h3 className="mt-1 text-center font-sans text-xl font-semibold leading-tight">
                {pickOpen ? pick.title : "???"}
              </h3>
              <p className="mt-2 text-center font-serif text-[15px] leading-relaxed text-muted">
                {pickOpen ? pick.flavor : pick.hint}
              </p>
              {pickOpen && when(pick.id) ? (
                <p className="mt-2 text-center text-[11px] tabular-nums text-subtle">{formatWhen(when(pick.id))}</p>
              ) : null}
              <button
                type="button"
                onClick={() => setPick(null)}
                className="mt-4 flex h-11 w-full items-center justify-center rounded-xl bg-elevated text-sm font-medium"
              >
                Закрыть
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
