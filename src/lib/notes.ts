import { APP_VERSION } from "@/data/catalog";
import { devChatUrl, isDeveloper } from "@/lib/use-settings";

const AT = "yurec-notes-at";
const ASKED = "yurec-notes-asked";
const PLAN_KEY = "yurec-notes-plan";
const CLOCK_KEY = "yurec-notes-clock";
const MASTER_KEY = "yurec-notes-master";
const BOOT_KEY = "yurec-upd-boot";
const DAY = 24 * 60 * 60 * 1000;
const LATEST = "https://api.github.com/repos/nickstokes215/yurec_xuec/releases/latest";

type Line = { title: string; text: string; route: string; url?: string };

const LINES: Line[] = [
  { title: "Кроссворд стынет", text: "В киоске пустая сетка. Карандаш на месте.", route: "/" },
  { title: "Помойкобол", text: "Бабка размялась. Один матч, и можно закрыть.", route: "/game/av" },
  { title: "Цитата дня", text: "Одна фраза на столе. Не скрин — зайди.", route: "/citats" },
  { title: "Алконоид", text: "Шарик уже на харе. Запыльни, когда будет время.", route: "/game/ark" },
  { title: "Шотман", text: "Двор на месте. Ты давно не заглядывал.", route: "/" },
  { title: "Киоск", text: "Кроссворд не решится сам. Пять минут.", route: "/game/crosswords" },
  { title: "Стена", text: "Мел лежит. Подъезд ждёт одну строку.", route: "/wall" },
  { title: "Юрца игра", text: "Три раунда. Кот и аукцион не подписаны. Перо в серванте.", route: "/game/svoya" },
  { title: "Юртрис", text: "Стакан стынет. Одна фигура — и можно закрыть.", route: "/game/yt" },
  { title: "3D-визуализация", text: "Карта двора крутится. Земля, Шотмана, трёшка.", route: "/characters/map" },
  { title: "Недочитано", text: "Серия брошена на диване. Можно с того же места.", route: "/" },
  { title: "Квест", text: "На Шотмана есть ход, который ты ещё не делал.", route: "/game/quest" },
  { title: "Гоша", text: "Каркнул один раз. Это не спам, это стук.", route: "/" },
  { title: "Сборник", text: "Полка пылится. Открой любой рассказ.", route: "/" },
  { title: "Песня", text: "Один куплет. Соседи ещё спят, можно тихо.", route: "/" },
  { title: "Визит", text: "Порог трёшки. Второй раз Юрец уже налил.", route: "/" },
  { title: "Бонус", text: "Спецвыпуск лежит отдельно. Пять минут, и медаль ближе.", route: "/" },
  { title: "Партия", text: "Один розыгрыш в Помойкоболе. После гола можно закрыть.", route: "/game/av" },
];

export const GEMINI_URL = "https://gemini.google.com";

const GROK_LINES: Line[] = [
  { title: "Разработка в Grok", text: "Лимит мог отпуститься. Зайди в Grok и продолжи двор.", route: "/settings" },
  { title: "Разработка в Grok", text: "Grok снова дышит. Чат сборки ждёт, пока окно не закрылось.", route: "/settings" },
  { title: "Разработка в Grok", text: "День мог сбросить лимит. Открой Grok и допиши двор.", route: "/settings" },
];

const GEM_LINES: Line[] = [
  { title: "Разработка в Gemini", text: "Лимит Gemini мог отпустить. Зайди: свежий взгляд на двор ещё пригодится.", route: "/settings", url: GEMINI_URL },
  { title: "Разработка в Gemini", text: "Gemini свободен. Другой подход к делу, не тот же самый чат.", route: "/settings", url: GEMINI_URL },
  { title: "Разработка в Gemini", text: "День сброса Gemini. Новые идеи сами себя не придумают.", route: "/settings", url: GEMINI_URL },
];

export type NoteMode = "span" | "clock" | "random";
export type NoteKind = "all" | "day" | "dev" | "gem" | "upd";
export type NoteChan = { on: boolean; mode: NoteMode; min: number; date?: string };
export type NotePlan = { day: NoteChan; dev: NoteChan; gem: NoteChan; upd: NoteChan };
type NoteId = "day" | "dev" | "gem" | "upd";

type Native = {
  notesAsk?: () => string;
  notesTest?: () => string;
  notesTestKind?: (kind: string) => string;
  notesClock?: (minutes: number) => string;
  notesPlan?: (json: string) => string;
  notesMaster?: (on: boolean) => void;
  notesBootCheck?: (on: boolean) => void;
};

function bridge(): Native | null {
  const n = (window as Window & { YurecNative?: Native }).YurecNative;
  return n || null;
}

const timers: Record<NoteId, number> = { day: 0, dev: 0, gem: 0, upd: 0 };

export function notesMinutes(hhmm: string): number {
  const m = /^(\d{2}):(\d{2})$/.exec(hhmm);
  if (!m) return -1;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return -1;
  return h * 60 + min;
}

export function notesHHMM(min: number): string {
  if (min < 0 || min > 1439) return "08:00";
  const h = Math.floor(min / 60);
  const m = min % 60;
  return String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0");
}

export function rollMinute(): number {
  return Math.floor(Math.random() * 1440);
}

function legacyClock(): string {
  try {
    const v = localStorage.getItem(CLOCK_KEY) || "";
    return /^\d{2}:\d{2}$/.test(v) ? v : "";
  } catch {
    return "";
  }
}

function blankPlan(): NotePlan {
  const clock = legacyClock();
  const mins = notesMinutes(clock);
  return {
    day: mins >= 0 ? { on: true, mode: "clock", min: mins } : { on: true, mode: "span", min: -1 },
    dev: { on: false, mode: "clock", min: 8 * 60 },
    gem: { on: false, mode: "clock", min: 8 * 60 },
    upd: { on: true, mode: "clock", min: 8 * 60 },
  };
}

function asChan(raw: unknown, fallback: NoteChan): NoteChan {
  if (!raw || typeof raw !== "object") return fallback;
  const o = raw as Partial<NoteChan>;
  const mode = o.mode === "span" || o.mode === "clock" || o.mode === "random" ? o.mode : fallback.mode;
  const min = typeof o.min === "number" && o.min >= -1 && o.min <= 1439 ? o.min : fallback.min;
  const date = typeof o.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(o.date) ? o.date : fallback.date || "";
  const next: NoteChan = { on: typeof o.on === "boolean" ? o.on : fallback.on, mode, min };
  if (date) next.date = date;
  return next;
}

export function readNotesMaster() {
  try {
    return localStorage.getItem(MASTER_KEY) !== "0";
  } catch {
    return true;
  }
}

export function readBootUpdate() {
  try {
    return localStorage.getItem(BOOT_KEY) !== "0";
  } catch {
    return true;
  }
}

function pushNativeFlags() {
  const native = bridge();
  try {
    native?.notesBootCheck?.(readBootUpdate());
  } catch {
    /* мост молчит */
  }
  try {
    native?.notesMaster?.(readNotesMaster());
  } catch {
    /* мост молчит */
  }
}

export function setNotesMaster(on: boolean) {
  try {
    localStorage.setItem(MASTER_KEY, on ? "1" : "0");
  } catch {
    /* память закрыта */
  }
  pushNativeFlags();
  if (!on) {
    clearTimer("day");
    clearTimer("dev");
    clearTimer("gem");
    clearTimer("upd");
    return;
  }
  armWeb(false);
}

export function setBootUpdate(on: boolean) {
  try {
    localStorage.setItem(BOOT_KEY, on ? "1" : "0");
  } catch {
    /* память закрыта */
  }
  pushNativeFlags();
}

export function readNotesPlan(): NotePlan {
  const fb = blankPlan();
  try {
    const raw = JSON.parse(localStorage.getItem(PLAN_KEY) || "null") as Partial<NotePlan> | null;
    if (!raw) return fb;
    const day = asChan(raw.day, fb.day);
    const dev = asChan(raw.dev, fb.dev);
    const gem = asChan(raw.gem, fb.gem);
    const upd = asChan(raw.upd, fb.upd);
    if (dev.mode === "span") dev.mode = "clock";
    if (gem.mode === "span") gem.mode = "clock";
    if (upd.mode === "span") upd.mode = "clock";
    if (upd.date && !dev.date) {
      dev.date = upd.date;
      delete upd.date;
      const moved = { day, dev, gem, upd };
      writePlan(moved);
      return moved;
    }
    return { day, dev, gem, upd };
  } catch {
    return fb;
  }
}

export function readNotesClock(): string {
  const day = readNotesPlan().day;
  if (!day.on || day.mode === "span" || day.min < 0) return "";
  return notesHHMM(day.min);
}

function writePlan(plan: NotePlan) {
  try {
    localStorage.setItem(PLAN_KEY, JSON.stringify(plan));
    if (plan.day.on && plan.day.mode !== "span" && plan.day.min >= 0) localStorage.setItem(CLOCK_KEY, notesHHMM(plan.day.min));
    else localStorage.removeItem(CLOCK_KEY);
  } catch {
    /* память закрыта */
  }
}

export function setNotesClock(hhmm: string) {
  const plan = readNotesPlan();
  const mins = notesMinutes(hhmm);
  plan.day = mins < 0 ? { on: true, mode: "span", min: -1 } : { on: true, mode: "clock", min: mins };
  setNotesPlan(plan);
}

export function setNotesPlan(next: NotePlan): NotePlan {
  syncNativeDev();
  writePlan(next);
  const native = bridge();
  if (native && typeof native.notesPlan === "function") {
    try {
      const back = native.notesPlan(JSON.stringify(next));
      const parsed = JSON.parse(String(back || "")) as Partial<NotePlan>;
      if (parsed && parsed.day) {
        const plan = {
          day: asChan(parsed.day, next.day),
          dev: asChan(parsed.dev, next.dev),
          gem: asChan(parsed.gem, next.gem),
          upd: asChan(parsed.upd, next.upd),
        };
        writePlan(plan);
        return plan;
      }
    } catch {
      /* мост молчит */
    }
    return next;
  }
  if (native && typeof native.notesClock === "function") {
    try {
      const day = next.day;
      native.notesClock(day.on && day.mode !== "span" ? day.min : -1);
    } catch {
      /* мост молчит */
    }
  }
  armWeb(false);
  return next;
}

function syncNativeDev() {
  const native = bridge() as (ReturnType<typeof bridge> & { notesDev?: (on: boolean, url: string) => void }) | null;
  if (native && typeof native.notesDev === "function") {
    try {
      native.notesDev(isDeveloper(), devChatUrl());
    } catch {
      /* мост молчит */
    }
  }
}

function dayLine(): Line {
  const t = new Date();
  const idx = (t.getFullYear() * 366 + Math.floor((t.getTime() - Date.UTC(t.getFullYear(), 0, 0)) / 86400000)) % LINES.length;
  return LINES[idx] || LINES[0]!;
}

function show(line: Line, tag: string) {
  const n = new Notification(line.title, { body: line.text, tag });
  n.onclick = () => {
    window.focus();
    n.close();
    if (line.url && line.url.indexOf("gemini.google.com") >= 0) {
      const native = (window as Window & { YurecNative?: { openGemini?: () => void } }).YurecNative;
      if (native && typeof native.openGemini === "function") {
        try { native.openGemini(); return; } catch { /* браузер */ }
      }
    }
    if (line.url) window.open(line.url, "_blank");
    else window.location.assign(line.route);
  };
}

const PEEK_AT = "yurec-notes-peek";
let peekWatch = false;

export function notesPermission(): string {
  const native = bridge() as (ReturnType<typeof bridge> & { notesPerm?: () => string }) | null;
  if (native && typeof native.notesPerm === "function") {
    try {
      return String(native.notesPerm() || "нет");
    } catch {
      return "нет";
    }
  }
  if (typeof Notification === "undefined") return "нет";
  return Notification.permission;
}

export function notesPermText(how: string) {
  return how === "granted" ? "Сейчас разрешены. Система пускает." : "Сейчас нет. Система не пускает.";
}

export function peekUpdate() {
  if (!readNotesMaster() || !readBootUpdate()) return;
  if (bridge()?.notesPlan) return;
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  if (!readNotesPlan().upd.on) return;
  const last = Number(localStorage.getItem(PEEK_AT) || "0");
  if (Date.now() - last < 10 * 60 * 1000) return;
  try {
    localStorage.setItem(PEEK_AT, String(Date.now()));
  } catch {
    /* память закрыта */
  }
  void checkUpdateWeb();
}

function watchPeek() {
  if (peekWatch || typeof document === "undefined") return;
  if (bridge()?.notesPlan) return;
  peekWatch = true;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") peekUpdate();
  });
}

function cmpVer(a: string, b: string) {
  const as = a.split(".");
  const bs = b.split(".");
  const n = Math.max(as.length, bs.length);
  for (let i = 0; i < n; i++) {
    const ai = Number(as[i] || 0);
    const bi = Number(bs[i] || 0);
    if (ai !== bi) return ai - bi;
  }
  return 0;
}

async function checkUpdateWeb() {
  try {
    const res = await fetch(LATEST, { headers: { Accept: "application/vnd.github+json" } });
    if (!res.ok) return;
    const data = (await res.json()) as { tag_name?: string };
    const tag = String(data.tag_name || "").replace(/^[vV]/, "");
    if (!tag || cmpVer(tag, APP_VERSION) <= 0) return;
    const told = localStorage.getItem("yurec-notes-told") || "";
    if (told === tag) return;
    localStorage.setItem("yurec-notes-told", tag);
    show(
      {
        title: "Обновление " + tag,
        text: "Доступна новая сборка. Скачать можно с официального источника автора.",
        route: "/apk",
      },
      "yurec-upd",
    );
  } catch {
    /* сеть молчит */
  }
}

function waitMs(min: number, forceNextDay: boolean) {
  const now = new Date();
  const cur = now.getHours() * 60 + now.getMinutes();
  let wait = min - cur;
  if (forceNextDay || wait <= 0) wait += 24 * 60;
  return Math.max(1, wait) * 60 * 1000;
}

function clearTimer(id: NoteId) {
  if (timers[id]) window.clearTimeout(timers[id]);
  timers[id] = 0;
}

function lineOf(pool: Line[]): Line {
  const t = new Date();
  const idx = (t.getFullYear() * 366 + Math.floor((t.getTime() - Date.UTC(t.getFullYear(), 0, 0)) / 86400000)) % pool.length;
  return pool[idx] || pool[0]!;
}

function grokLine(): Line {
  return { ...lineOf(GROK_LINES), url: devChatUrl() };
}

function gemLine(): Line {
  return lineOf(GEM_LINES);
}

function armWeb(forceNextDay: boolean) {
  if (!readNotesMaster()) {
    clearTimer("day");
    clearTimer("dev");
    clearTimer("gem");
    clearTimer("upd");
    return;
  }
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  if (bridge()?.notesPlan) return;
  const plan = readNotesPlan();
  armChan("day", plan.day, forceNextDay);
  armChan("dev", plan.dev, forceNextDay);
  armChan("gem", plan.gem, forceNextDay);
  armChan("upd", plan.upd, forceNextDay);
}

function datedWait(date: string, min: number): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!m) return -1;
  const target = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Math.floor(min / 60), min % 60, 0, 0);
  const wait = target.getTime() - Date.now();
  return wait > 15000 ? wait : -1;
}

function armChan(id: NoteId, chan: NoteChan, forceNextDay: boolean) {
  clearTimer(id);
  if ((id === "dev" || id === "gem") && !isDeveloper()) return;
  if (!chan.on) return;
  if ((id === "dev" || id === "gem") && chan.date && /^\d{4}-\d{2}-\d{2}$/.test(chan.date)) {
    const min = chan.min >= 0 && chan.min <= 1439 ? chan.min : 8 * 60;
    const wait = datedWait(chan.date, min);
    if (wait < 0) return;
    timers[id] = window.setTimeout(() => {
      show(id === "gem" ? gemLine() : grokLine(), id === "gem" ? "yurec-gem" : "yurec-dev");
    }, wait);
    return;
  }
  if (id === "day" && chan.mode === "span") {
    const last = Number(localStorage.getItem(AT) || "0");
    const wait = Math.max(60_000, last ? last + DAY - Date.now() : DAY);
    timers.day = window.setTimeout(() => {
      show(dayLine(), "yurec-daily");
      localStorage.setItem(AT, String(Date.now()));
      armChan("day", readNotesPlan().day, true);
    }, wait);
    return;
  }
  const min = chan.min >= 0 && chan.min <= 1439 ? chan.min : 8 * 60;
  timers[id] = window.setTimeout(() => {
    if (id === "day") show(dayLine(), "yurec-daily");
    else if (id === "dev") show(grokLine(), "yurec-dev");
    else if (id === "gem") show(gemLine(), "yurec-gem");
    else void checkUpdateWeb();
    const plan = readNotesPlan();
    if (plan[id].mode === "random") {
      plan[id] = { ...plan[id], min: rollMinute() };
      writePlan(plan);
    }
    armChan(id, readNotesPlan()[id], true);
  }, waitMs(min, forceNextDay));
}

export async function notesBoot() {
  pushNativeFlags();
  if (!readNotesMaster()) {
    clearTimer("day");
    clearTimer("dev");
    clearTimer("gem");
    clearTimer("upd");
    return;
  }
  watchPeek();
  syncNativeDev();
  const plan = readNotesPlan();
  const native = bridge();
  if (native && typeof native.notesPlan === "function") {
    try {
      const back = native.notesPlan(JSON.stringify(plan));
      const parsed = JSON.parse(String(back || "")) as Partial<NotePlan>;
      if (parsed && parsed.day) {
        writePlan({
          day: asChan(parsed.day, plan.day),
          dev: asChan(parsed.dev, plan.dev),
          gem: asChan(parsed.gem, plan.gem),
          upd: asChan(parsed.upd, plan.upd),
        });
      }
    } catch {
      /* мост молчит */
    }
    return;
  }
  if (native && typeof native.notesClock === "function") {
    try {
      native.notesClock(plan.day.on && plan.day.mode !== "span" ? plan.day.min : -1);
    } catch {
      /* мост молчит */
    }
    return;
  }
  if (typeof Notification === "undefined") return;
  try {
    if (localStorage.getItem(ASKED) === "1") {
      if (Notification.permission === "granted") {
        armWeb(false);
        peekUpdate();
      }
      return;
    }
    localStorage.setItem(ASKED, "1");
    const perm = await Notification.requestPermission();
    if (perm === "granted") {
      localStorage.setItem(AT, String(Date.now()));
      armWeb(false);
      peekUpdate();
    }
  } catch {
    /* браузер не дал */
  }
}

export async function notesAsk(): Promise<string> {
  const native = bridge();
  if (native && typeof native.notesAsk === "function") {
    try {
      return String(native.notesAsk() || "ok");
    } catch {
      return "fail";
    }
  }
  if (typeof Notification === "undefined") return "нет";
  try {
    localStorage.setItem(ASKED, "1");
    const perm = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
    if (perm === "granted") {
      if (!localStorage.getItem(AT)) localStorage.setItem(AT, String(Date.now()));
      armWeb(false);
      peekUpdate();
      return "ok";
    }
    return "denied";
  } catch {
    return "fail";
  }
}

export async function notesTest(kind: NoteKind = "all"): Promise<string> {
  syncNativeDev();
  if ((kind === "dev" || kind === "gem") && !isDeveloper()) return "locked";
  const asked: NoteKind | "public" = kind === "all" && !isDeveloper() ? "public" : kind;
  const native = bridge();
  if (native && typeof native.notesTestKind === "function") {
    try {
      return String(native.notesTestKind(asked) || "ok");
    } catch {
      return "fail";
    }
  }
  if (asked === "all" && native && typeof native.notesTest === "function") {
    try {
      return String(native.notesTest() || "ok");
    } catch {
      return "fail";
    }
  }
  if (typeof Notification === "undefined") return "нет";
  let perm = Notification.permission;
  if (perm === "default") {
    try {
      perm = await Notification.requestPermission();
    } catch {
      return "fail";
    }
  }
  if (perm !== "granted") return "denied";
  const samples: Line[] = [];
  const bundle = kind === "all" && isDeveloper();
  const open = kind === "all";
  if (open || kind === "upd") {
    samples.push({
      title: "Проверка: обновление",
      text: "Так выглядит канал обновлений. Это диагностика, не настоящий релиз. Настоящий стук скажет, что сборку можно скачать с официального источника автора.",
      route: "/apk",
    });
  }
  if (open || kind === "day") samples.push(dayLine());
  if ((bundle || kind === "dev") && isDeveloper()) {
    samples.push({
      title: "Проверка: разработка в Grok",
      text: "Так выглядит канал Grok. Тап откроет тот же чат, что кнопка «Разработка в Grok».",
      route: "/settings",
      url: devChatUrl(),
    });
  }
  if ((bundle || kind === "gem") && isDeveloper()) {
    samples.push({
      title: "Проверка: разработка в Gemini",
      text: "Так выглядит канал Gemini. Тап откроет приложение Gemini.",
      route: "/settings",
      url: GEMINI_URL,
    });
  }
  samples.forEach((line, i) => {
    window.setTimeout(() => show(line, "yurec-test-" + kind + "-" + i), i * 500);
  });
  return "ok";
}

export function notesHint(how: string) {
  if (how === "ok") return isDeveloper()
    ? "Ушло. Можно проверить каждый канал отдельно: двор, обновления, Grok, Gemini."
    : "Ушло. Двор и обновления. Каналы разработки молчат без лицензии разработчика.";
  if (how === "ask") return "Система спрашивает доступ. Разреши — и проверка сработает.";
  if (how === "settings") return "Android больше не спрашивает. Включи уведомления в настройках системы.";
  if (how === "denied") return "Доступ закрыт. Без него стук в дверь не доходит.";
  if (how === "later") return "Уже спрашивали. Если отказал — включи в системе.";
  if (how === "нет") return "Этот браузер уведомления не умеет. На телефоне — умеет.";
  if (how === "locked") return "Каналы разработки закрыты. Нужен лицензионный код разработчика.";
  return "Не вышло. На телефоне это системный запрос.";
}
