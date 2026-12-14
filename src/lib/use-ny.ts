/**
 * Новогодняя атмосфера поверх темы оформления. Ключ «yurec-ny»: auto, on или off.
 * auto — сама с 25 декабря по 14 января включительно. on — каждый день. off — никогда.
 * Нельзя сломать: это не data-theme. Светлая, тёмная и E-ink остаются как были.
 * Флаги медалей те же, что в телефонной оболочке: nydvor, nyall, nytoast, nyelka.
 */

import { useEffect, useState } from "react";
import { noteFlag } from "@/lib/use-achievements";

const NY_KEY = "yurec-ny";

/** Правда с 25 декабря по 14 января включительно. Год не важен. */
export function nySeason(d = new Date()) {
  const m = d.getMonth();
  const day = d.getDate();
  if (m === 11 && day >= 25) return true;
  if (m === 0 && day <= 14) return true;
  return false;
}

/** Что записал человек. Пусто и мусор — auto, календарь решает сам. */
export function readNyMode(): "auto" | "on" | "off" {
  try {
    const v = localStorage.getItem(NY_KEY);
    if (v === "on" || v === "off" || v === "auto") return v;
  } catch {
    /* чужой режим хранения — как будто ключа нет */
  }
  return "auto";
}

/** Тема сейчас видна. on всегда, off никогда, auto только в сезон. */
export function nyOn(d = new Date()) {
  const mode = readNyMode();
  if (mode === "on") return true;
  if (mode === "off") return false;
  return nySeason(d);
}

/**
 * Тумблер. Выключение пишет off даже в сезон, само не вернётся.
 * Включение в сезон возвращает auto. Включение вне сезона пишет on — Новый год каждый день.
 */
export function toggleNy() {
  if (nyOn()) localStorage.setItem(NY_KEY, "off");
  else if (nySeason()) localStorage.setItem(NY_KEY, "auto");
  else localStorage.setItem(NY_KEY, "on");
  try {
    window.dispatchEvent(new Event("yurec-ny"));
  } catch {
    /* старый браузер без Event — оболочка всё равно перечитает ключ при следующем заходе */
  }
}

/** Ставит медали, которые зависят от календаря и режима, не от тапа по ёлке. */
export function noteNyCalendar() {
  if (nySeason() && readNyMode() !== "off") noteFlag("nydvor");
  if (readNyMode() === "on" && !nySeason()) noteFlag("nyall");
  const now = new Date();
  if (now.getMonth() === 0 && now.getDate() === 1) noteFlag("nytoast");
}

/** Тап по ёлке. Медаль «Иголка в пальце», один раз. */
export function touchNyTree() {
  noteFlag("nyelka");
}
export function useNy() {
  const [mode, setMode] = useState<"auto" | "on" | "off">("auto");
  const [on, setOn] = useState(false);
  useEffect(() => {
    const sync = () => {
      setMode(readNyMode());
      setOn(nyOn());
      noteNyCalendar();
    };
    sync();
    window.addEventListener("yurec-ny", sync);
    return () => window.removeEventListener("yurec-ny", sync);
  }, []);
  return { mode, on, toggle: () => { toggleNy(); } };
}
