/**
 * Шапка. Живая партия «Юрца игры». Снимок расклада — ключ RUN_KEY «yurec-svoya-run» (версия 3 или 4). Чужие вопросы — USED_KEY «yurec-svoya-used».
 * Зал и перья пишет через svoya-stats, не своими строками. Уроки: «yurec-svoya-lessons» (какие раунды уже показали) и «yurec-svoya-lesson»=«1», когда закрыты 1, 2 и 3. Второй ключ ждёт зашквар «svoyaurok» и learn-gate.
 * Вопросы подгружает data/svoya.ts с /game/svoya-q.json. dealRun без svoyaReady вернёт null — пак ещё не в памяти.
 * Порог пера — SVOYA_FEATHER_MIN (5000) в svoya-meta. Сдача перо не даёт и в зал не идёт. Зовут маршрут game.svoya. Перепутать run с hall — незаконченная партия затрёт книгу рекордов.
 */

import { ROUND_CATS, ROUND_VALS, SVOYA_CATS, svoyaById, svoyaPool, svoyaReady, type SvoyaQ } from "@/data/svoya";
import { SVOYA_FEATHER_MIN, svoyaStory, type SvoyaPrizeId } from "@/data/svoya-meta";
import { evaluateAchievements } from "@/lib/use-achievements";
import {
  emitSvoya,
  readHall,
  readJson,
  HALL_KEY,
  PLAYS_KEY,
  RUN_KEY,
  USED_KEY,
  HALL_CAP,
  rememberFeather,
  type SvoyaHall,
} from "@/lib/svoya-stats";
/**
 * Клетка табло: тема, тир, номинал, qid, порядок ответов ord, флаги кота или аукциона. Хранится внутри run, отдельного ключа нет. Чужой учёт с этим не смешивать.
 */

export type SvoyaCell = {
  cat: string;
  t: number;
  v: number;
  qid: string;
  row?: number;
  ord?: number[];
  done?: boolean;
  ok?: boolean;
  kind?: "cat" | "auc";
  stolen?: string;
  bark?: string;
  bet?: number;
};
/**
 * Раунд: номер, темы, клетки, номиналы, необязательный x2 за чистый проход. Чужой учёт с этим не смешивать.
 */

export type SvoyaRound = {
  n: number;
  cats: string[];
  cells: SvoyaCell[];
  values: number[];
  x2?: boolean;
};
/**
 * Финал: тема, вопрос, ставка, ord. Появляется, когда обычные раунды закрыты и счёт больше нуля.
 */

export type SvoyaFinal = {
  cat: string;
  qid: string;
  bet: number;
  ord?: number[];
  done?: boolean;
  ok?: boolean;
};
/**
 * Вся партия версии 3 (три раунда) или 4 (укороченное шоу). ended, forfeit, prize, story. В ключ пишется целиком через writeRun. Чужой учёт с этим не смешивать.
 */

export type SvoyaRun = {
  v: 3 | 4;
  round: number;
  score: number;
  right: number;
  wrong: number;
  started: number;
  usedCats: string[];
  rounds: SvoyaRound[];
  last?: number;
  final?: SvoyaFinal | null;
  skippedFinal?: boolean;
  forfeit?: boolean;
  story?: string;
  ended?: boolean;
  prize?: SvoyaPrizeId;
  aim?: SvoyaPrizeId | "random";
  note?: string;
};
/**
 * Тип строки зала из svoya-stats. Здесь не хранится. Чужой учёт с этим не смешивать.
 */

export type { SvoyaHall };
/**
 * Реэкспорт учёта, чтобы экран партии брал зал и перья рядом с раскладом. Ключи те же, второй записи нет.
 */
export { readHall, bestScore, playsCount, wipeSvoya, unlockAllFeathers } from "@/lib/svoya-stats";
/**
 * Реэкспорт поиска вопроса. Пустой пак — undefined, answerCell тогда тоже null. Чужой учёт с этим не смешивать.
 */
export { svoyaById };

function shuffle<T>(list: T[]): T[] {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

function shuffleOrd(): number[] {
  return shuffle([0, 1, 2, 3]);
}

function readUsed(): string[] {
  const list = readJson<unknown>(USED_KEY, []);
  return Array.isArray(list) ? list.filter((x): x is string => typeof x === "string") : [];
}

function writeUsed(ids: string[]) {
  try {
    localStorage.setItem(USED_KEY, JSON.stringify(ids.slice(-10000)));
  } catch {
    /* ignore */
  }
}

function pickQ(cat: string, tier: number, used: Set<string>, bag: string[]): string {
  const pool = svoyaPool(cat, tier);
  const free = pool.filter((q) => !used.has(q.id));
  const pickFrom = free.length ? free : pool.slice();
  if (!free.length && bag.length) {
    const pos = new Map(bag.map((id, i) => [id, i]));
    pickFrom.sort((a, b) => (pos.get(a.id) ?? -1) - (pos.get(b.id) ?? -1));
    const pick = pickFrom[0];
    if (pick) {
      used.add(pick.id);
      bag.push(pick.id);
      return pick.id;
    }
  }
  const pick = pickFrom[Math.floor(Math.random() * pickFrom.length)] || pool[0];
  if (!pick) return `${cat}:${tier}:00`;
  used.add(pick.id);
  bag.push(pick.id);
  return pick.id;
}
/**
 * Читает «yurec-svoya-run». Принимает только v 3 или 4 и массив rounds. Иначе null, как будто партии нет. Битый JSON не бросает. Чужой учёт с этим не смешивать.
 */

export function readRun(): SvoyaRun | null {
  const run = readJson<SvoyaRun | null>(RUN_KEY, null);
  if (!run || (run.v !== 3 && run.v !== 4) || !Array.isArray(run.rounds)) return null;
  return run;
}
/**
 * Пишет run или снимает ключ, если передали null. Потом emitSvoya. clearRun зовёт это с null.
 */

export function writeRun(run: SvoyaRun | null) {
  try {
    if (!run) localStorage.removeItem(RUN_KEY);
    else localStorage.setItem(RUN_KEY, JSON.stringify(run));
  } catch {
    /* ignore */
  }
  emitSvoya();
}
/**
 * Раунд по полю round (1…3) или последний, если номер уже вне шкалы (финал). null без партии. Чужой учёт с этим не смешивать.
 */

export function currentRound(run = readRun()): SvoyaRound | null {
  if (!run) return null;
  if (run.round < 1 || run.round > 3) return run.rounds[run.rounds.length - 1] || null;
  return run.rounds[run.round - 1] || null;
}
/**
 * В текущем раунде ещё есть клетка без done. Финал этой функцией не меряют.
 */

export function roundOpen(run = readRun()): boolean {
  const r = currentRound(run);
  return !!r && r.cells.some((c) => !c.done);
}

function dealRound(n: number, usedCats: string[], used: Set<string>, bag: string[]): SvoyaRound {
  const values = ROUND_VALS[n - 1] || ROUND_VALS[0]!;
  const nCats = ROUND_CATS[n - 1] || 5;
  const left = SVOYA_CATS.map((c) => c.id).filter((id) => !usedCats.includes(id));
  const pool = left.length >= nCats ? left : SVOYA_CATS.map((c) => c.id);
  const cats = shuffle(pool).slice(0, nCats);
  const allIds = SVOYA_CATS.map((c) => c.id);
  const cells: SvoyaCell[] = [];
  for (const cat of cats) {
    for (let t = 1; t <= 5; t++) {
      cells.push({ cat, t, v: values[t - 1] || t * 100, qid: "", ord: shuffleOrd() });
    }
  }
  const order = shuffle(cells.map((_, i) => i));
  const nCat = 1 + Math.floor(Math.random() * 3);
  const nAuc = 1 + Math.floor(Math.random() * 3);
  const catAt = new Set(order.slice(0, nCat));
  const aucAt = new Set(order.slice(nCat, nCat + nAuc));
  cells.forEach((cell, i) => {
    let qCat = cell.cat;
    if (catAt.has(i)) {
      const stolen = shuffle(allIds.filter((id) => id !== cell.cat))[0];
      cell.kind = "cat";
      cell.stolen = stolen;
      qCat = stolen || cell.cat;
      cell.v *= 2;
      cell.bark = "Кот в мешке. Тема слиняла, номинал удвоен. На табло этого не было.";
    } else if (aucAt.has(i)) {
      cell.kind = "auc";
      cell.bark = "Аукцион. Цена от номинала и выше. Ошибёшься — ставка сгорит.";
    }
    cell.qid = pickQ(qCat, cell.t, used, bag);
  });
  return { n, cats, cells, values };
}

function dealShow(n: number, usedCats: string[], used: Set<string>, bag: string[]): SvoyaRound {
  const spec = n === 1
    ? { cats: 4, tiers: [1, 3, 5], values: [100, 300, 500] }
    : { cats: 4, tiers: [2, 4, 5], values: [200, 600, 1200] };
  const nCats = spec.cats;
  const left = SVOYA_CATS.map((c) => c.id).filter((id) => !usedCats.includes(id));
  const pool = left.length >= nCats ? left : SVOYA_CATS.map((c) => c.id);
  const cats = shuffle(pool).slice(0, nCats);
  const slots: { cat: string; t: number; row: number; v: number }[] = [];
  for (const cat of cats) {
    spec.tiers.forEach((t, row) => slots.push({ cat, t, row, v: spec.values[row] || 100 }));
  }
  const spice = shuffle(slots.map((_, i) => i));
  const catAt = spice[0] ?? 0;
  const aucAt = spice[1] ?? 1;
  const cells: SvoyaCell[] = slots.map((slot, i) => {
    let qCat = slot.cat;
    let kind: SvoyaCell["kind"];
    let stolen: string | undefined;
    let v = slot.v;
    let bark: string | undefined;
    if (i === catAt) {
      kind = "cat";
      const others = SVOYA_CATS.map((c) => c.id).filter((id) => id !== slot.cat);
      stolen = shuffle(others)[0];
      qCat = stolen || slot.cat;
      v = slot.v * 2;
      bark = "Кот в мешке. Тема слиняла, номинал удвоен. Гоша в курсе, ты нет.";
    } else if (i === aucAt) {
      kind = "auc";
      bark = "Аукцион. Цена от номинала и выше. Ошибёшься — ставка сгорит.";
    }
    return {
      cat: slot.cat,
      t: slot.t,
      row: slot.row,
      v,
      qid: pickQ(qCat, slot.t, used, bag),
      ord: shuffleOrd(),
      kind,
      stolen,
      bark,
    };
  });
  return { n, cats, cells, values: spec.values };
}

const PRIZE_IDS: SvoyaPrizeId[] = ["yurec", "gosha", "tolik", "shotman", "nlo", "sveta", "zina", "lysy", "tsar", "batya"];

function rollPrize(): SvoyaPrizeId {
  return PRIZE_IDS[Math.floor(Math.random() * PRIZE_IDS.length)]!;
}

function grantPrize(run: SvoyaRun) {
  if (run.score < SVOYA_FEATHER_MIN || run.forfeit || run.prize) return;
  const aim = run.aim && run.aim !== "random" ? run.aim : rollPrize();
  run.prize = aim;
  rememberFeather(aim);
}

const LESSON_SEEN = "yurec-svoya-lessons";
const LESSON_FLAG = "yurec-svoya-lesson";
/**
 * Помечает номер раунда в «yurec-svoya-lessons». Когда стоят 1, 2 и 3, один раз пишет «yurec-svoya-lesson» и зовёт evaluateAchievements. Не путать с learn-gate: тот читает тот же флаг «1», но свой done-ключ другой.
 */

export function ackSvoyaLesson(round: number) {
  try {
    const raw = JSON.parse(localStorage.getItem(LESSON_SEEN) || "{}") as Record<string, number>;
    const seen = raw && typeof raw === "object" ? raw : {};
    seen[String(round)] = 1;
    localStorage.setItem(LESSON_SEEN, JSON.stringify(seen));
    if (seen["1"] && seen["2"] && seen["3"] && localStorage.getItem(LESSON_FLAG) !== "1") {
      localStorage.setItem(LESSON_FLAG, "1");
      evaluateAchievements();
    }
  } catch {
    /* ignore */
  }
}
/**
 * Новая партия с первого раунда, v 3. Нужен загруженный пак вопросов. Копит used. aim — какое перо просили или random. Старый run затирается. Чужой учёт с этим не смешивать.
 */

export function dealRun(aim?: SvoyaPrizeId | "random"): SvoyaRun | null {
  if (!svoyaReady()) return null;
  const used = new Set(readUsed());
  const bag = [...readUsed()];
  const r1 = dealRound(1, [], used, bag);
  writeUsed(bag);
  const run: SvoyaRun = {
    v: 3,
    last: 3,
    round: 1,
    score: 0,
    right: 0,
    wrong: 0,
    started: Date.now(),
    usedCats: r1.cats.slice(),
    rounds: [r1],
    final: null,
    aim: aim || "random",
  };
  writeRun(run);
  return run;
}
/**
 * Закрытый раунд → следующий, либо финал, либо конец без финала, если счёт не положительный. Незакрытые клетки не перепрыгивает.
 */

export function advanceRound(): SvoyaRun | null {
  const run = readRun();
  if (!run) return null;
  const cur = currentRound(run);
  if (!cur || cur.cells.some((c) => !c.done)) return run;
  const last = run.last || (run.v === 4 ? 2 : 3);
  if (run.round === last) {
    if (run.score <= 0) {
      run.skippedFinal = true;
      run.ended = true;
      run.story = svoyaStory(run.score, run.started + run.score);
      writeRun(run);
      return run;
    }
    const used = new Set(readUsed());
    const bag = [...readUsed()];
    const left = SVOYA_CATS.map((c) => c.id).filter((id) => !run.usedCats.includes(id));
    const cat = (left.length ? shuffle(left) : shuffle(SVOYA_CATS.map((c) => c.id)))[0]!;
    run.final = { cat, qid: pickQ(cat, 5, used, bag), bet: 0, ord: shuffleOrd() };
    run.round = 4;
    writeUsed(bag);
    writeRun(run);
    return run;
  }
  if (run.round < last) {
    run.note = "";
    const used = new Set(readUsed());
    const bag = [...readUsed()];
    const next = run.v === 4
      ? dealShow(run.round + 1, run.usedCats, used, bag)
      : dealRound(run.round + 1, run.usedCats, used, bag);
    run.rounds.push(next);
    run.usedCats = run.usedCats.concat(next.cats);
    run.round += 1;
    writeUsed(bag);
    writeRun(run);
  }
  return run;
}
/**
 * Ответ по индексу, не по тексту. Верно — плюс ставки или номинала, мимо — минус. Чистый раунд один раз удваивает счёт (x2). Финал закрывает партию, пишет story и может выдать перо. Повторный ответ по закрытой клетке даёт delta 0.
 */

export function answerCell(qid: string, pick: number): { run: SvoyaRun; q: SvoyaQ; correct: boolean; delta: number } | null {
  const run = readRun();
  const q = svoyaById(qid);
  if (!run || !q) return null;
  if (run.round === 4 && run.final && run.final.qid === qid) {
    if (run.final.done) return { run, q, correct: false, delta: 0 };
    const correct = pick === q.ok;
    const bet = Math.max(0, Math.min(run.final.bet, Math.max(0, run.score)));
    const delta = correct ? bet : -bet;
    run.final.done = true;
    run.final.ok = correct;
    run.score += delta;
    if (correct) run.right += 1;
    else run.wrong += 1;
    run.ended = true;
    run.story = svoyaStory(run.score, run.started + run.score);
    grantPrize(run);
    writeRun(run);
    return { run, q, correct, delta };
  }
  const round = currentRound(run);
  const cell = round?.cells.find((c) => c.qid === qid);
  if (!cell || cell.done) return { run, q, correct: false, delta: 0 };
  const correct = pick === q.ok;
  cell.done = true;
  cell.ok = correct;
  const stake = cell.kind === "auc" ? (cell.bet ?? cell.v) : cell.v;
  const delta = correct ? stake : -stake;
  run.score += delta;
  if (correct) run.right += 1;
  else run.wrong += 1;
  if (round && round.cells.every((c) => c.done && c.ok) && !round.x2) {
    round.x2 = true;
    run.score *= 2;
    run.note = "Чистый раунд. Баланс удвоен.";
  }
  writeRun(run);
  return { run, q, correct, delta };
}
/**
 * Ставка аукциона: не ниже номинала и не выше max(номинал, текущий счёт). Не аукцион и уже закрытая клетка — run без правок ставки.
 */

export function setAuctionBet(qid: string, bet: number): SvoyaRun | null {
  const run = readRun();
  const cell = currentRound(run)?.cells.find((c) => c.qid === qid);
  if (!run || !cell || cell.kind !== "auc" || cell.done) return run;
  const floor = cell.v;
  const ceil = Math.max(floor, run.score);
  cell.bet = Math.max(floor, Math.min(ceil, Math.floor(bet) || floor));
  writeRun(run);
  return run;
}
/**
 * Сдача. ended и skippedFinal, перо не выдаётся, зал не пополняется. story фиксированный. Повтор по уже конченой партии ничего не меняет.
 */

export function forfeitRun(): SvoyaRun | null {
  const run = readRun();
  if (!run || run.ended) return run;
  run.forfeit = true;
  run.ended = true;
  run.skippedFinal = true;
  run.story = "Юрец встал посреди табло и сказал: сдаюсь. Перо осталось в серванте. В книгу рекордов этот стыд не пишут.";
  writeRun(run);
  return run;
}
/**
 * Ставка финала от 0 до текущего счёта. После done уже не двигается.
 */

export function setFinalBet(bet: number): SvoyaRun | null {
  const run = readRun();
  if (!run?.final || run.final.done) return run;
  const max = Math.max(0, run.score);
  run.final.bet = Math.max(0, Math.min(max, Math.floor(bet) || 0));
  writeRun(run);
  return run;
}
/**
 * Пускает ли очко в зал: пока строк меньше HALL_CAP — да, иначе только если строго выше худшей. Равенство худшего не пускает. Чужой учёт с этим не смешивать.
 */

export function qualifies(score: number): boolean {
  const hall = readHall();
  if (hall.length < HALL_CAP) return true;
  return score > (hall[hall.length - 1]?.score ?? -Infinity);
}
/**
 * Добавляет имя (до 16 знаков, пустое → «Юрец») и срезает зал до потолка. Пишет HALL_KEY. Сдачу сюда звать нельзя — экран сам не должен. Чужой учёт с этим не смешивать.
 */

export function submitHall(name: string, score: number): SvoyaHall[] {
  const hall = readHall();
  hall.push({ name: (name || "Юрец").trim().slice(0, 16) || "Юрец", score, at: Date.now() });
  hall.sort((a, b) => b.score - a.score || a.at - b.at);
  const next = hall.slice(0, HALL_CAP);
  try {
    localStorage.setItem(HALL_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  emitSvoya();
  return next;
}
/**
 * Плюс один к «yurec-svoya-plays» и emit. Сдача партию в этот счётчик не добавляет — кнопку зовёт экран только на честный заход. Зашквары читают playsCount.
 */

export function bumpPlays() {
  try {
    const n = Number(localStorage.getItem(PLAYS_KEY) || "0") + 1;
    localStorage.setItem(PLAYS_KEY, String(n));
  } catch {
    /* ignore */
  }
  emitSvoya();
}
/**
 * Снимает только run. Зал, перья и used остаются. Это не wipeSvoya. Чужой учёт с этим не смешивать.
 */

export function clearRun() {
  writeRun(null);
}
/**
 * Порядок четырёх ответов на клетке или финале. Нет партии — 0,1,2,3. Экран не должен сортировать ответы заново, иначе подсветка верного разъедется с ok.
 */

export function cellOrd(qid: string, run = readRun()): number[] {
  if (!run) return [0, 1, 2, 3];
  if (run.round === 4 && run.final?.qid === qid) return run.final.ord || [0, 1, 2, 3];
  const cell = currentRound(run)?.cells.find((c) => c.qid === qid);
  return cell?.ord || [0, 1, 2, 3];
}
