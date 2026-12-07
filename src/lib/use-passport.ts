/**
 * Шапка. Сборка «паспорта двора» для экрана, не отдельный сейв. collectPassport читает чужие ключи и ничего не пишет.
 * Берёт полку, концовки «yurec-game-endings:*» (старый день мигрирует), победы и поражения av/ark, зашквары «yurec-achievements», лицензию, перья и счёт «Юрца игры», рекорды Юртриса и сто к одному.
 * Формат строк — подписи для карточки. Перепутать источник — в паспорте окажется чужая цифра, а настоящий ключ останется цел, потому что запись тут запрещена.
 */

import { stories } from "@/data/catalog";
import { CROSSWORDS } from "@/data/crossword";
import { LEVELS, AV_CHAIN, ARK_CHAIN } from "@/data/game";
import { bestScore as svoyaBest, playsCount as svoyaPlays, readFeathers } from "@/lib/svoya-stats";
import { ACH_TOTAL } from "@/data/achievements";
import { formatSpan } from "@/lib/game-stats";

const QUEST_IDS = ["day", "olimpik", "tsar", "mirage", "dinner"] as const;
const AV_LABEL: Record<string, string> = {
  povar: "Повар",
  lysy: "Лысый хер",
  yasher: "Бабка-ящер",
  batya: "Батя",
  sveta: "Светлана",
  kostya: "Костя",
};

function slugs(key: string): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || "[]") as unknown;
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function endings(id: string): string[] {
  if (id === "day") {
    try {
      if (!localStorage.getItem("yurec-game-endings:day")) {
        const old = localStorage.getItem("yurec-game-endings");
        if (old) localStorage.setItem("yurec-game-endings:day", old);
      }
    } catch {
      /* ignore */
    }
  }
  return slugs(`yurec-game-endings:${id}`);
}

function wins(key: string): Record<string, number> {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || "{}") as unknown;
    return raw && typeof raw === "object" ? (raw as Record<string, number>) : {};
  } catch {
    return {};
  }
}

type AvRow = { w?: number; l?: number; best?: number | null };
type AvStats = {
  bestStreak?: number;
  [id: string]: AvRow | number | undefined;
};

function avStats(): AvStats {
  try {
    const raw = JSON.parse(localStorage.getItem("yurec-av-stats") || "{}") as unknown;
    return raw && typeof raw === "object" ? (raw as AvStats) : {};
  } catch {
    return {};
  }
}

function arkStats(): Record<string, { w?: number; l?: number; best?: number | null }> {
  try {
    const raw = JSON.parse(localStorage.getItem("yurec-ark-stats") || "{}") as unknown;
    return raw && typeof raw === "object" ? (raw as Record<string, { w?: number; l?: number; best?: number | null }>) : {};
  } catch {
    return {};
  }
}

function jsonNum(key: string): number {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as unknown;
    return typeof parsed === "number" && Number.isFinite(parsed) ? parsed : 0;
  } catch {
    return 0;
  }
}

function jsonLen(key: string): number {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || "[]") as unknown;
    return Array.isArray(raw) ? raw.length : 0;
  } catch {
    return 0;
  }
}

function ruNoun(n: number, one: string, few: string, many: string): string {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return `${n} ${many}`;
  if (b === 1) return `${n} ${one}`;
  if (b >= 2 && b <= 4) return `${n} ${few}`;
  return `${n} ${many}`;
}
/**
 * Одна строка паспорта: подпись k, значение v, необязательное золото. Это не ключ хранилища. Чужой учёт с этим не смешивать.
 */

export type PassportRow = { k: string; v: string; gold?: boolean };
/**
 * Набор блоков паспорта, который рисует экран. Поля не сериализуют обратно. Чужой учёт с этим не смешивать.
 */

export type PassportData = {
  rows: PassportRow[];
  lines: string[];
};
/**
 * Снимок на сейчас. Каждый заход перечитывает localStorage. Кэш модуля не держит, чтобы справка и продажа медалей были видны сразу. Чужой учёт с этим не смешивать.
 */

export function collectPassport(): PassportData {
  const read = new Set(slugs("yurec-read"));
  const ep = stories.filter((s) => s.kind === "episode");
  const vis = stories.filter((s) => s.kind === "visit");
  const song = stories.filter((s) => s.kind === "song");
  const sms = stories.filter((s) => s.kind === "sms");
  const epN = ep.filter((s) => read.has(s.slug)).length;
  const visN = vis.filter((s) => read.has(s.slug)).length;
  const songN = song.filter((s) => read.has(s.slug)).length;
  const smsN = sms.filter((s) => read.has(s.slug)).length;

  const questDone = QUEST_IDS.filter((id) => endings(id).length > 0).length;
  const questEnds = QUEST_IDS.reduce((n, id) => n + endings(id).length, 0);
  const questMax = LEVELS.reduce((n, l) => n + l.endings.length, 0);

  const cwN = CROSSWORDS.filter((cw) => endings(cw.id).length > 0).length;

  const av = wins("yurec-av-wins");
  const avN = AV_CHAIN.filter((id) => Number(av[id]) > 0).length;
  const ast = avStats();
  let svetaBest: number | null = null;
  const sv = ast.sveta;
  if (sv && typeof sv === "object" && typeof sv.best === "number" && sv.best > 0) svetaBest = sv.best;
  let avBest: { id: string; ms: number } | null = null;
  for (const id of AV_CHAIN) {
    const row = ast[id];
    const b = row && typeof row === "object" && typeof row.best === "number" ? row.best : null;
    if (b != null && (avBest == null || b < avBest.ms)) avBest = { id, ms: b };
  }

  const ark = wins("yurec-ark-wins");
  const arkN = ARK_CHAIN.filter((id) => Number(ark[id]) > 0).length;
  const kst = arkStats();
  let arkBest: number | null = null;
  for (const id of ARK_CHAIN) {
    const b = kst[id]?.best;
    if (typeof b === "number" && (arkBest == null || b < arkBest)) arkBest = b;
  }

  let achN = 0;
  try {
    const raw = JSON.parse(localStorage.getItem("yurec-achievements") || "{}") as Record<string, unknown>;
    achN = Object.keys(raw).filter((k) => raw[k]).length;
  } catch {
    achN = 0;
  }

  let paid = false;
  let dev = false;
  try {
    paid = localStorage.getItem("yurec-license") === "1";
    dev = localStorage.getItem("yurec-dev") === "1";
  } catch {
    /* ignore */
  }

  const feathers = readFeathers().length;
  let ytN = 0;
  let ytBest = 0;
  try {
    const clears = JSON.parse(localStorage.getItem("yurec-yt-clears") || "{}") as Record<string, number>;
    for (let i = 1; i <= 10; i++) if (clears[i] || clears[String(i)]) ytN += 1;
    const hall = JSON.parse(localStorage.getItem("yurec-yt-scores") || "[]") as { score?: number }[];
    if (Array.isArray(hall)) for (const row of hall) ytBest = Math.max(ytBest, Number(row?.score) || 0);
  } catch {
    /* память закрыта */
  }
  let stoBest = 0;
  let stoN = 0;
  try {
    const hall = JSON.parse(localStorage.getItem("yurec_100to1_records_v6") || "[]") as { score?: number }[];
    if (Array.isArray(hall)) for (const row of hall) stoBest = Math.max(stoBest, Number(row?.score) || 0);
    stoN = jsonLen("yurec_100to1_bar_v6");
  } catch {
    /* память закрыта */
  }
  const worldBest = jsonNum("yurec-world-best");
  const goshaBest = jsonNum("yurec-world-gosha-best");
  const vodkaBest = jsonNum("yurec-world-vodka-best");
  const worldPins = jsonLen("yurec-world-visited");
  const wallN = jsonLen("yurec-wall");

  const rows: PassportRow[] = [
    { k: "Серии", v: `${epN} / ${ep.length}`, gold: epN === ep.length && ep.length > 0 },
    { k: "Песни", v: `${songN} / ${song.length}` },
    { k: "Визиты", v: `${visN} / ${vis.length}` },
    { k: "Бонусы", v: `${smsN} / ${sms.length}` },
    { k: "Квест", v: `уровней ${questDone} / ${QUEST_IDS.length}` },
    { k: "Концовки квеста", v: `${questEnds} / ${questMax}` },
    { k: "Кроссворды", v: `${cwN} / ${CROSSWORDS.length}`, gold: cwN === CROSSWORDS.length },
    { k: "Помойкобол", v: `${avN} / ${AV_CHAIN.length}`, gold: avN === AV_CHAIN.length },
    { k: "Алконоид", v: `${arkN} / ${ARK_CHAIN.length}`, gold: arkN === ARK_CHAIN.length },
    { k: "Юрца игра", v: `${svoyaPlays() ? `рекорд ${svoyaBest()}` : "ещё не играл"}, перья ${feathers} / 10`, gold: feathers >= 10 || svoyaBest() >= 15000 },
    { k: "Юртрис", v: `пройдено ${ytN} / 10${ytBest ? `, рекорд ${ytBest}` : ""}`, gold: ytN >= 10 },
    { k: "100 к 1 бутылке", v: `рекорд ${stoBest}, бутылок ${Math.min(stoN, 10)} / 10`, gold: stoN >= 10 },
    { k: "Мир Юрца", v: `патруль ${worldBest}, точек ${worldPins}`, gold: worldPins > 0 },
    { k: "Стена подъезда", v: wallN ? ruNoun(wallN, "надпись", "надписи", "надписей") : "мел ещё сухой", gold: wallN >= 10 },
    { k: "Зашквары двора", v: `${achN} / ${ACH_TOTAL}`, gold: achN >= ACH_TOTAL },
    { k: "Лицензия", v: dev ? "Разработчик" : paid ? "Приобретена" : "Гость двора", gold: paid || dev },
  ];

  const lines: string[] = [];
  if (svetaBest != null) lines.push(`Быстрее всего уделал Светку — ${formatSpan(svetaBest)}.`);
  if (avBest && avBest.id !== "sveta") {
    lines.push(`Рекорд Помойкобола: ${AV_LABEL[avBest.id] || avBest.id} за ${formatSpan(avBest.ms)}.`);
  }
  if (arkBest != null) lines.push(`Алконоид, лучший заход — ${formatSpan(arkBest)}.`);
  const svBest = svoyaBest();
  if (svBest > 0) lines.push(`Юрца игра, лучший счёт — ${svBest}.`);
  if (ytBest > 0) lines.push(`Юртрис, лучший счёт — ${ytBest}.`);
  if (stoBest > 0) lines.push(`«100 к 1 бутылке», лучший счёт — ${stoBest}.`);
  if (worldBest > 0) lines.push(`Мир Юрца, патруль — ${worldBest}.`);
  if (goshaBest > 0) lines.push(`Гошу в мире Юрца ловили на ${goshaBest}.`);
  if (vodkaBest > 0) lines.push(`Водку в мире Юрца отстояли на ${vodkaBest}.`);
  const streak = typeof ast.bestStreak === "number" ? ast.bestStreak : 0;
  if (streak > 1) lines.push(`Максимальная серия побед в Помойкоболе — ${streak}.`);
  if (!lines.length) lines.push("Двор ещё ничего не запомнил. Читай, бей, разгадывай.");

  return { rows, lines };
}
