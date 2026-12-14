/**
 * Новогодняя атмосфера поверх темы оформления.
 * С 25 декабря по 14 января тема включается сама. Напоминаний нет.
 * «yurec-ny-any» — ручное включение в любой другой день. На сезон не влияет.
 * «yurec-ny-mute» — снять тему только внутри сезона. Вне сезона ключ стирается.
 * Старый «yurec-ny» = on переносится в any. Старый off сезон больше не глушит.
 * Нельзя сломать: это не data-theme. Светлая, тёмная и E-ink остаются как были.
 */

import { useEffect, useState } from "react";
import { noteFlag } from "@/lib/use-achievements";

const NY_ANY_KEY = "yurec-ny-any";
const NY_MUTE_KEY = "yurec-ny-mute";

/** Правда с 25 декабря по 14 января включительно. Год не важен. */
export function nySeason(d = new Date()) {
  const m = d.getMonth();
  const day = d.getDate();
  if (m === 11 && day >= 25) return true;
  if (m === 0 && day <= 14) return true;
  return false;
}

/** Старый общий тумблер больше не хозяин сезона. */
export function nyMigrate() {
  try {
    const old = localStorage.getItem("yurec-ny");
    if (old === "on") localStorage.setItem(NY_ANY_KEY, "1");
    if (old) localStorage.removeItem("yurec-ny");
    if (!nySeason()) localStorage.removeItem(NY_MUTE_KEY);
  } catch {
    /* чужое хранилище — живём без ключей */
  }
}

/** Ручное включение вне праздников. */
export function nyAny() {
  nyMigrate();
  try {
    return localStorage.getItem(NY_ANY_KEY) === "1";
  } catch {
    return false;
  }
}

/** Снять праздник. Правда только внутри сезона. */
export function nyMute() {
  nyMigrate();
  if (!nySeason()) return false;
  try {
    return localStorage.getItem(NY_MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

/** В сезон горит сама, если не сняли. Вне сезона — только «В любой день». */
export function nyOn() {
  if (nySeason()) return !nyMute();
  return nyAny();
}

function pingNy() {
  try {
    window.dispatchEvent(new Event("yurec-ny"));
  } catch {
    /* старый браузер без Event */
  }
}

/** Ручной пункт. Медаль «Каждый день» ставится, только если сейчас не сезон. */
export function toggleNyAny() {
  localStorage.setItem(NY_ANY_KEY, nyAny() ? "0" : "1");
  if (localStorage.getItem(NY_ANY_KEY) === "1" && !nySeason()) noteFlag("nyall");
  pingNy();
}

/** Второй пункт. Вне сезона молчит: кнопка серая. */
export function toggleNyMute() {
  if (!nySeason()) return;
  localStorage.setItem(NY_MUTE_KEY, nyMute() ? "0" : "1");
  pingNy();
}

/** Медали календаря. Ёлка сюда не входит. */
export function noteNyCalendar() {
  if (nySeason() && nyOn()) noteFlag("nydvor");
  const now = new Date();
  if (now.getMonth() === 0 && now.getDate() === 1) noteFlag("nytoast");
}

/** Тап по ёлке. Медаль «Иголка в пальце», один раз. */
export function touchNyTree() {
  noteFlag("nyelka");
}

/** Состояние обоих пунктов. Слушает yurec-ny, чтобы шапка и карточка не разъехались. */
export function useNy() {
  const [rev, setRev] = useState(0);
  useEffect(() => {
    const sync = () => {
      nyMigrate();
      setRev((v) => v + 1);
      noteNyCalendar();
    };
    sync();
    window.addEventListener("yurec-ny", sync);
    return () => window.removeEventListener("yurec-ny", sync);
  }, []);
  void rev;
  nyMigrate();
  const season = nySeason();
  return {
    on: nyOn(),
    any: nyAny(),
    mute: nyMute(),
    season,
    toggleAny: toggleNyAny,
    toggleMute: toggleNyMute,
  };
}
