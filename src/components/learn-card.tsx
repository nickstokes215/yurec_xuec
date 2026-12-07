// Карточка «Обучение» и хук перерисовки. Хук берёт game.svoya.tsx.
// Саму карточку не выкидывать: её место — меню игр. Выключатель живёт только после пройденного урока.
import { useEffect, useState } from "react";
import { learnDone, learnMark, learnOff, learnSetOff } from "@/lib/learn-gate";

// Счётчик, чтобы меню перечитало learn-gate, когда урок где-то ещё отметили.
export function useLearnTick() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const fn = () => setN((x) => x + 1);
    window.addEventListener("yurec-learn", fn);
    return () => window.removeEventListener("yurec-learn", fn);
  }, []);
  return n;
}

// id — ключ игры в learn-gate. lesson — текст, если урок не встроен в саму игру. bare — узкая кнопка в меню.
export function LearnCard({
  id,
  lesson,
  bare,
}: {
  id: string;
  lesson?: string;
  bare?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [tick, setTick] = useState(0);
  const done = learnDone(id);
  const off = learnOff(id);
  void tick;

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={
          bare
            ? "av-info"
            : "mt-2 grid h-12 w-full place-items-center rounded-xl bg-[#3d5c4a] text-sm font-medium text-[#eaf3e4]"
        }
      >
        Обучение
      </button>
    );
  }

  return (
    <div className="mt-2 rounded-2xl bg-elevated px-4 py-4 text-left shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
      <p className="font-sans text-[15px] font-semibold">Обучение</p>
      <p className="mt-2 text-[13px] leading-relaxed text-subtle">
        Подсказки и «Как играть» можно выключить. Кнопка живая только после того, как урок пройден до конца хотя бы один раз.
      </p>
      {off ? (
        <p className="mt-2 text-[13px] leading-relaxed text-gold">Сейчас выключено. Подсказок и инструкции нет.</p>
      ) : lesson ? (
        <p className="mt-2 text-[13px] leading-relaxed text-fg">{lesson}</p>
      ) : (
        <p className="mt-2 text-[13px] leading-relaxed text-fg">
          Урок сам открывается в игре. Дойди его до конца — и здесь появится выключатель.
        </p>
      )}
      {done ? (
        <button
          type="button"
          onClick={() => {
            learnSetOff(id, !off);
            setTick((n) => n + 1);
          }}
          className="mt-3 grid h-11 w-full place-items-center rounded-xl bg-[#229ed9] text-sm font-medium text-white"
        >
          {off ? "Включить обучение" : "Выключить обучение"}
        </button>
      ) : lesson ? (
        <button
          type="button"
          onClick={() => {
            learnMark(id);
            setTick((n) => n + 1);
          }}
          className="mt-3 grid h-11 w-full place-items-center rounded-xl bg-gold text-sm font-medium text-gold-fg"
        >
          Урок пройден
        </button>
      ) : (
        <p className="mt-3 text-center text-[12px] text-subtle">Сначала закрой урок в игре. Пока выключить нельзя.</p>
      )}
      <button
        type="button"
        onClick={() => setOpen(false)}
        className="mt-2 grid h-11 w-full place-items-center rounded-xl bg-surface text-sm font-medium"
      >
        Назад
      </button>
    </div>
  );
}
