/**
 * Шапка. Настройки двора: что лежит в localStorage и что уезжает в ярлык Android через YurecNative.
 * Иконка — «yurec-app-icon»: «horror» либо всё остальное как «comedy». Имя ярлыка — «yurec-app-name»: «saga», «arthouse» или иначе «short». Оба вместе уходят в setLauncher(icon, name). Перепутать id иконки с id имени — на ярлыке будет чужая подпись или чужая картинка.
 * Вибрация — «yurec-vibrate». Включена, пока значение не «0» (пустой ключ тоже включено). Зашквар «vibr» встаёт только на явное «0».
 * Не гасить экран — «yurec-keep-awake», та же полярность: не «0» значит держать. applyKeepAwake зовёт YurecNative.setKeepScreenOn и navigator.wakeLock. Зашквар «negasni» — это как раз «0».
 * Звук — «yurec-sound», тоже «выкл» только при «0». Выключение зовёт noteRedo('requiet').
 * Навигация полок: закладки «yurec-bookmarks-nav» и цитаты «yurec-citats-nav» по умолчанию спрятаны (нужна «1»). Инфо, зашквары, ИИ и «ИИ сверху» по умолчанию видны (прячутся только «0»). Память чата «yurec-ai-keep» по умолчанию выкл.
 * Виджет: интервал «yurec-widget-interval» (1, 6, 12 или 24, иначе 24) и карточка «yurec-widget-card».
 * Ползунок читалки «yurec-reader-scrub». Разработчик «yurec-dev». Админка «yurec-admin-show» после семи тычков. Прятать рубли «yurec-hide-rub» имеет смысл только вместе с «yurec-dev».
 * Ссылки автора в открытом тексте не лежат: gateUrl XOR-распаковывает PACK солью GATE_SALT. Это не проверка кода из secret-gate, хотя соль та же константа. Ход обратный.
 * Зовут экран настроек, шапка, чат, заметки (isDeveloper, devChatUrl), unlockDeveloper из читов и лицензии.
 */

import { useCallback, useSyncExternalStore } from "react";
import { grantPaidSilent } from "@/lib/use-paid";
import { matchDev } from "@/lib/secret-gate";
import changelogJson from "@/data/changelog.json";
import { evaluateAchievements, noteRedo } from "@/lib/use-achievements";

const BOOK_NAV_KEY = "yurec-bookmarks-nav";
const CITATS_NAV_KEY = "yurec-citats-nav";
const INFO_NAV_KEY = "yurec-info-nav";
const ZASH_NAV_KEY = "yurec-zash-nav";
const AI_NAV_KEY = "yurec-ai-nav";
const AI_TOP_KEY = "yurec-ai-top";
const AI_KEEP_KEY = "yurec-ai-keep";
const WIDGET_KEY = "yurec-widget-interval";
const SCRUB_KEY = "yurec-reader-scrub";
const VIBRATE_KEY = "yurec-vibrate";
const SOUND_KEY = "yurec-sound";
const AWAKE_KEY = "yurec-keep-awake";
const DEV_KEY = "yurec-dev";
const ICON_KEY = "yurec-app-icon";
const NAME_KEY = "yurec-app-name";
const GATE_SALT = "shotman.dvor.2021";
const PACK = {
  studio: "GxwbBB5bQQEXAhoWR10eS14GHBoWCE8NQQlZDBpPXF5XXVw9LCEIUwYdBhwAG14DWnN1QQ03RR4VJ28=",
  dev: "GxwbBB5bQQEDBAAZAFFfXx4QRw0QW1BdFgJGQkceUAIfBUUOCVkMBVwcSUFXFx0DBQNXEV1XEg==",
  desk: "GxwbBB5bQQEDBAAZAFFfXx4AAA4GCE4MaTIYNiVgB3xlfwULJx8yB1YbUU9YSx8fCApSR0VbQlgCQ09TFVhfSAUBBQNCUVZDWwBb",
  script: "GxwbBB5bQQEDBAAZAFFfXx4AAA4GCE4MaTIYNiVgB3xlfwULJx8yAlxNBUMORRcfBAMIRkVbFVlRQ0xQFwpfHFdUBQISCQtCDABY",
};

/**
 * Распаковка ссылки: atob и XOR с GATE_SALT. Пустая строка, если base64 битый. Не путать с digest в secret-gate: здесь нет хеша и нет сверки кода. Чужой учёт с этим не смешивать.
 */
/** Ссылки автора не лежат открытым текстом. Соль та же, что у кодов, только ход обратный. */
export function gateUrl(packed: string): string {
  try {
    const raw = atob(packed);
    let out = "";
    for (let i = 0; i < raw.length; i++) {
      out += String.fromCharCode(raw.charCodeAt(i) ^ GATE_SALT.charCodeAt(i % GATE_SALT.length));
    }
    return out;
  } catch {
    return "";
  }
}
/**
 * Ссылка студии из PACK.studio. Зовут настройки разработчика. Слот desk/script/dev — другие адреса, перепутать константу значит открыть не тот чат. Чужой учёт с этим не смешивать.
 */

export function studioUrl() {
  return gateUrl(PACK.studio);
}
/**
 * Чат разработки в Grok из PACK.dev. Его же notes.ts кладёт в стук канала dev и отдаёт в YurecNative.notesDev. Пустая распаковка — стук откроет пустой url.
 */
export function devChatUrl() {
  return gateUrl(PACK.dev);
}
/**
 * Ссылка стола из PACK.desk. Не путать с devChatUrl. Чужой учёт с этим не смешивать.
 */
export function deskUrl() {
  return gateUrl(PACK.desk);
}
/**
 * Ссылка сценария из PACK.script. Не путать со studioUrl. Чужой учёт с этим не смешивать.
 */
export function scriptUrl() {
  return gateUrl(PACK.script);
}

const ADMIN_SHOW_KEY = "yurec-admin-show";
const adminShowListeners = new Set<() => void>();
let adminTapN = 0;
let adminTapAt = 0;
/**
 * «yurec-admin-show» === «1». Семь тычков уже потрачены. Не путать с «yurec-dev»: админка и лицензия разработчика — разные ключи. Чужой учёт с этим не смешивать.
 */

export function readAdminShown() {
  try {
    return localStorage.getItem(ADMIN_SHOW_KEY) === "1";
  } catch {
    return false;
  }
}

/**
 * Счётчик тычков по строке версии живёт в памяти модуля (сброс, если пауза больше двух секунд). На седьмом пишет «yurec-admin-show» и шлёт «yurec-matrix». Это не localStorage-счётчик, перезагрузка обнуляет недожатую серию.
 */
/** Семь тычков подряд по строке версии, как в системных настройках Android. */
export function bumpAdminTap(): string {
  if (readAdminShown()) return "Не нужно. Админка уже открыта.";
  const now = Date.now();
  if (now - adminTapAt > 2000) adminTapN = 0;
  adminTapAt = now;
  adminTapN += 1;
  const left = 7 - adminTapN;
  if (left <= 0) {
    adminTapN = 0;
    try {
      localStorage.setItem(ADMIN_SHOW_KEY, "1");
    } catch {
      /* память закрыта */
    }
    for (const fn of adminShowListeners) fn();
    try {
      window.dispatchEvent(new Event("yurec-matrix"));
    } catch {
      /* нет окна */
    }
    return "Админка открыта.";
  }
  if (left < 5) return left === 1 ? "Ещё один шаг до админки." : "Ещё " + left + " шага до админки.";
  return "";
}
/**
 * Снимает «yurec-admin-show» и шлёт «yurec-rain». Лицензию «yurec-dev» не трогает.
 */

export function hideAdmin() {
  try {
    localStorage.removeItem(ADMIN_SHOW_KEY);
  } catch {
    /* память закрыта */
  }
  adminTapN = 0;
  adminTapAt = 0;
  for (const fn of adminShowListeners) fn();
  try {
    window.dispatchEvent(new Event("yurec-rain"));
  } catch {
    /* нет окна */
  }
}
/**
 * Хук видимости админки. Слушает только свой набор, не «yurec-dev-changed». Чужой учёт с этим не смешивать.
 */

export function useAdminShown() {
  return useSyncExternalStore(
    (fn) => {
      adminShowListeners.add(fn);
      return () => adminShowListeners.delete(fn);
    },
    readAdminShown,
    () => false,
  );
}
/**
 * Страница релизов GitHub. Это не ключ хранилища. Журнал обновлений в notes.ts ходит в API, а эта константа — куда ведёт кнопка.
 */
export const UPDATE_URL = "https://github.com/nickstokes215/yurec_xuec/releases";
/**
 * Пост Telegram про обновление. Не путать с SUPPORT_TG. Чужой учёт с этим не смешивать.
 */
export const TG_UPDATE_URL = "https://t.me/yurec_xuec/479";
/**
 * Личка поддержки. openSupportMail сюда не пишет — почта отдельно, SUPPORT_MAIL. Чужой учёт с этим не смешивать.
 */
export const SUPPORT_TG = "https://t.me/nick_stokes";
/**
 * Адрес письма об ошибке. openSupportMail отдаёт его в YurecNative.openMail.
 */
export const SUPPORT_MAIL = "nickstokes215@gmail.com";

const bookListeners = new Set<() => void>();
const citatsListeners = new Set<() => void>();
const infoListeners = new Set<() => void>();
const zashListeners = new Set<() => void>();
const aiListeners = new Set<() => void>();
const aiTopListeners = new Set<() => void>();
const aiKeepListeners = new Set<() => void>();
const widgetListeners = new Set<() => void>();
const scrubListeners = new Set<() => void>();
const vibeListeners = new Set<() => void>();
const soundListeners = new Set<() => void>();
const awakeListeners = new Set<() => void>();
const devListeners = new Set<() => void>();
const iconListeners = new Set<() => void>();
const nameListeners = new Set<() => void>();
let bookCache: boolean | undefined;
let citatsCache: boolean | undefined;
let infoCache: boolean | undefined;
let zashCache: boolean | undefined;
let aiCache: boolean | undefined;
let aiTopCache: boolean | undefined;
let aiKeepCache: boolean | undefined;
let widgetCache: WidgetHours | undefined;
let scrubCache: boolean | undefined;
let vibeCache: boolean | undefined;
let soundCache: boolean | undefined;
let awakeCache: boolean | undefined;
let devCache: boolean | undefined;
let iconCache: AppIconId | undefined;
let nameCache: AppNameId | undefined;
/**
 * Только «comedy» и «horror». В «yurec-app-icon» пишется эта строка. Имя ярлыка сюда класть нельзя. Чужой учёт с этим не смешивать.
 */

export type AppIconId = "comedy" | "horror";
/**
 * «short», «saga» или «arthouse». Ключ «yurec-app-name». Не путать с подписью иконки в APP_ICONS. Чужой учёт с этим не смешивать.
 */
export type AppNameId = "short" | "saga" | "arthouse";
/**
 * Часы виджета: 1, 6, 12 или 24. Ключ «yurec-widget-interval» хранит число строкой. Чужой учёт с этим не смешивать.
 */
export type WidgetHours = 1 | 6 | 12 | 24;
/**
 * Подписи для экрана настроек. id должен совпасть с тем, что принимает setWidgetHours, иначе мост получит чужой интервал. Чужой учёт с этим не смешивать.
 */
export const WIDGET_HOURS: { id: WidgetHours; label: string }[] = [
  { id: 1, label: "1 ч" },
  { id: 6, label: "6 ч" },
  { id: 12, label: "12 ч" },
  { id: 24, label: "24 ч" },
];
/**
 * Две картинки ярлыка. src с версией из changelog, чтобы кэш не держал старый jpg. id уходит в setAppIcon. Чужой учёт с этим не смешивать.
 */
export const APP_ICONS: { id: AppIconId; label: string; src: string }[] = [
  { id: "comedy", label: "Комедийная сага", src: `/icons/comedy.jpg?v=${changelogJson.version}` },
  { id: "horror", label: "Артхаусный хоррор", src: `/icons/horror.jpg?v=${changelogJson.version}` },
];
/**
 * Три подписи ярлыка и document.title. id уходит в setAppName. Длинная подпись — это label, в хранилище лежит короткий id. Чужой учёт с этим не смешивать.
 */
export const APP_NAMES: { id: AppNameId; label: string }[] = [
  { id: "short", label: "Жизнь Юрца" },
  { id: "saga", label: "Жизнь Юрца: Комедийная сага" },
  { id: "arthouse", label: "Жизнь Юрца: Артхаусный хоррор" },
];

function emit(set: Set<() => void>) {
  for (const fn of set) fn();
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

function readBookmarksNav(): boolean {
  if (bookCache !== undefined) return bookCache;
  try {
    bookCache = localStorage.getItem(BOOK_NAV_KEY) === "1";
  } catch {
    bookCache = false;
  }
  return bookCache;
}
/**
 * «yurec-bookmarks-nav»: «1» показать, «0» спрятать. По умолчанию спрятано, потому что чтение ждёт именно «1». Перепутать полярность с инфо-меню — полка закладок оживёт у всех.
 */

export function setBookmarksNav(on: boolean) {
  bookCache = on;
  try {
    localStorage.setItem(BOOK_NAV_KEY, on ? "1" : "0");
  } catch {
    /* ignore */
  }
  emit(bookListeners);
}

function readCitatsNav(): boolean {
  if (citatsCache !== undefined) return citatsCache;
  try {
    citatsCache = localStorage.getItem(CITATS_NAV_KEY) === "1";
  } catch {
    citatsCache = false;
  }
  return citatsCache;
}
/**
 * «yurec-citats-nav», та же полярность, что у закладок: по умолчанию выкл. Чужой учёт с этим не смешивать.
 */

export function setCitatsNav(on: boolean) {
  citatsCache = on;
  try {
    localStorage.setItem(CITATS_NAV_KEY, on ? "1" : "0");
  } catch {
    /* ignore */
  }
  emit(citatsListeners);
}

function readInfoNav(): boolean {
  if (infoCache !== undefined) return infoCache;
  try {
    infoCache = localStorage.getItem(INFO_NAV_KEY) !== "0";
  } catch {
    infoCache = true;
  }
  return infoCache;
}
/**
 * «yurec-info-nav». По умолчанию включено: всё, кроме «0». Это обратная полярность относительно закладок.
 */

export function setInfoNav(on: boolean) {
  infoCache = on;
  try {
    localStorage.setItem(INFO_NAV_KEY, on ? "1" : "0");
  } catch {
    /* ignore */
  }
  emit(infoListeners);
}

function readZashNav(): boolean {
  if (zashCache !== undefined) return zashCache;
  try {
    zashCache = localStorage.getItem(ZASH_NAV_KEY) !== "0";
  } catch {
    zashCache = true;
  }
  return zashCache;
}
/**
 * «yurec-zash-nav». Пункт зашкваров, по умолчанию виден (не «0»). Не путать с самим списком медалей «yurec-achievements». Чужой учёт с этим не смешивать.
 */

export function setZashNav(on: boolean) {
  zashCache = on;
  try {
    localStorage.setItem(ZASH_NAV_KEY, on ? "1" : "0");
  } catch {
    /* ignore */
  }
  emit(zashListeners);
}

function readAiNav(): boolean {
  if (aiCache !== undefined) return aiCache;
  try {
    aiCache = localStorage.getItem(AI_NAV_KEY) !== "0";
  } catch {
    aiCache = true;
  }
  return aiCache;
}
/**
 * «yurec-ai-nav». Пункт чата в меню, по умолчанию виден. Это не журнал «yurec-ai-log» и не «yurec-ai-keep». Чужой учёт с этим не смешивать.
 */

export function setAiNav(on: boolean) {
  aiCache = on;
  try {
    localStorage.setItem(AI_NAV_KEY, on ? "1" : "0");
  } catch {
    /* ignore */
  }
  emit(aiListeners);
}

function readAiTop(): boolean {
  if (aiTopCache !== undefined) return aiTopCache;
  try {
    aiTopCache = localStorage.getItem(AI_TOP_KEY) !== "0";
  } catch {
    aiTopCache = true;
  }
  return aiTopCache;
}
/**
 * «yurec-ai-top». Блок ИИ сверху, по умолчанию виден. Отдельный ключ от «yurec-ai-nav». Чужой учёт с этим не смешивать.
 */

export function setAiTop(on: boolean) {
  aiTopCache = on;
  try {
    localStorage.setItem(AI_TOP_KEY, on ? "1" : "0");
  } catch {
    /* ignore */
  }
  emit(aiTopListeners);
}

function readAiKeep(): boolean {
  if (aiKeepCache !== undefined) return aiKeepCache;
  try {
    aiKeepCache = localStorage.getItem(AI_KEEP_KEY) === "1";
  } catch {
    aiKeepCache = false;
  }
  return aiKeepCache;
}
/**
 * «yurec-ai-keep» === «1» значит помнить переписку в localStorage. Иначе yurec-chat-store берёт sessionStorage. Выкл по умолчанию. Перепутать с «yurec-ai-nav» — скроется пункт меню, а журнал останется.
 */

export function setAiKeep(on: boolean) {
  aiKeepCache = on;
  try {
    localStorage.setItem(AI_KEEP_KEY, on ? "1" : "0");
  } catch {
    /* ignore */
  }
  emit(aiKeepListeners);
}

function readWidgetHours(): WidgetHours {
  if (widgetCache !== undefined) return widgetCache;
  try {
    const n = Number(localStorage.getItem(WIDGET_KEY) || "24");
    widgetCache = n === 1 || n === 6 || n === 12 || n === 24 ? n : 24;
  } catch {
    widgetCache = 24;
  }
  return widgetCache;
}
/**
 * Пишет «yurec-widget-interval» и, если мост умеет, YurecNative.setWidgetInterval. Чужое число readWidgetHours превратит в 24. Чужой учёт с этим не смешивать.
 */

export function setWidgetHours(h: WidgetHours) {
  widgetCache = h;
  try {
    localStorage.setItem(WIDGET_KEY, String(h));
  } catch {
    /* ignore */
  }
  try {
    const native = (window as Window & { YurecNative?: { setWidgetInterval?: (n: number) => void } }).YurecNative;
    if (native && typeof native.setWidgetInterval === "function") native.setWidgetInterval(h);
  } catch {
    /* ignore */
  }
  emit(widgetListeners);
}

const WIDGET_CARD_KEY = "yurec-widget-card";
/**
 * «yurec-widget-card» === «1». Карточка виджета, не интервал. Зашквар «vidzhet» смотрит этот ключ или непустой интервал. Чужой учёт с этим не смешивать.
 */

export function readWidgetCard() {
  try {
    return localStorage.getItem(WIDGET_CARD_KEY) === "1";
  } catch {
    return false;
  }
}
/**
 * Пишет карточку и зовёт YurecNative.setWidgetCard. Своего emit нет — хук на это не подписан, экран читает функцию напрямую.
 */

export function setWidgetCard(on: boolean) {
  try {
    localStorage.setItem(WIDGET_CARD_KEY, on ? "1" : "0");
  } catch {
    /* ignore */
  }
  try {
    const native = (window as Window & { YurecNative?: { setWidgetCard?: (on: boolean) => void } }).YurecNative;
    if (native && typeof native.setWidgetCard === "function") native.setWidgetCard(on);
  } catch {
    /* ignore */
  }
}
/**
 * Просит систему закрепить виджет цитаты. «web» — моста нет, «need» и «old» приходят от Android. В localStorage само не пишет. Чужой учёт с этим не смешивать.
 */

export function pinQuoteWidget(): "ok" | "need" | "old" | "web" {
  const native = (window as Window & { YurecNative?: { pinQuoteWidget?: () => string | void } }).YurecNative;
  if (native && typeof native.pinQuoteWidget === "function") {
    const r = native.pinQuoteWidget();
    if (r === "need" || r === "old") return r;
    return "ok";
  }
  return "web";
}
/**
 * То же для голосового виджета. Не путать с pinQuoteWidget: у моста разные методы. Чужой учёт с этим не смешивать.
 */

export function pinVoiceWidget(): "ok" | "need" | "old" | "web" {
  const native = (window as Window & { YurecNative?: { pinVoiceWidget?: () => string | void } }).YurecNative;
  if (native && typeof native.pinVoiceWidget === "function") {
    const r = native.pinVoiceWidget();
    if (r === "need" || r === "old") return r;
    return "ok";
  }
  return "web";
}

function readScrub(): boolean {
  if (scrubCache !== undefined) return scrubCache;
  try {
    scrubCache = localStorage.getItem(SCRUB_KEY) === "1";
  } catch {
    scrubCache = false;
  }
  return scrubCache;
}
/**
 * «yurec-reader-scrub» === «1» показывает полосу перемотки. По умолчанию выкл. Это не размер шрифта «yurec-font». Чужой учёт с этим не смешивать.
 */

export function setReaderScrub(on: boolean) {
  scrubCache = on;
  try {
    localStorage.setItem(SCRUB_KEY, on ? "1" : "0");
  } catch {
    /* ignore */
  }
  emit(scrubListeners);
}

function readVibrate(): boolean {
  if (vibeCache !== undefined) return vibeCache;
  try {
    vibeCache = localStorage.getItem(VIBRATE_KEY) !== "0";
  } catch {
    vibeCache = true;
  }
  return vibeCache;
}
/**
 * Чтение вибрации. Истина, пока «yurec-vibrate» не равен «0». Пусто — вибрация ещё включена.
 */

export function isVibrateOn() {
  return readVibrate();
}
/**
 * Пишет «1» или «0» в «yurec-vibrate». Зашквар «vibr» ждёт именно «0». Строка «false» вибрацию не выключит и медаль не даст.
 */

export function setVibrateOn(on: boolean) {
  vibeCache = on;
  try {
    localStorage.setItem(VIBRATE_KEY, on ? "1" : "0");
  } catch {
    /* ignore */
  }
  emit(vibeListeners);
}

function readSound(): boolean {
  if (soundCache !== undefined) return soundCache;
  try {
    soundCache = localStorage.getItem(SOUND_KEY) !== "0";
  } catch {
    soundCache = true;
  }
  return soundCache;
}
/**
 * Звук включён, пока «yurec-sound» не «0». Тот же приём, что у вибрации и «не гасить».
 */

export function isSoundOn() {
  return readSound();
}
/**
 * Пишет звук, потом evaluateAchievements. Выключение ещё зовёт noteRedo('requiet') — повтор жеста после продажи медалей.
 */

export function setSoundOn(on: boolean) {
  soundCache = on;
  try {
    localStorage.setItem(SOUND_KEY, on ? "1" : "0");
  } catch {
    /* ignore */
  }
  emit(soundListeners);
  try {
    evaluateAchievements();
    if (!on) noteRedo("requiet");
  } catch {
    /* ignore */
  }
}

function readKeepAwake(): boolean {
  if (awakeCache !== undefined) return awakeCache;
  try {
    awakeCache = localStorage.getItem(AWAKE_KEY) !== "0";
  } catch {
    awakeCache = true;
  }
  return awakeCache;
}

type NativeBridge = { setKeepScreenOn?: (on: boolean) => void };
let wakeSentinel: WakeLockSentinel | null = null;
let wakeBound = false;
/**
 * Берёт «yurec-keep-awake» и отдаёт его мосту setKeepScreenOn плюс wakeLock «screen». Выкл отпускает sentinel. Повторный заход на видимую вкладку нужен, потому что замок слетает в фоне. Не пишет ключ сам.
 */

export function applyKeepAwake() {
  const on = readKeepAwake();
  try {
    const native = (window as Window & { YurecNative?: NativeBridge }).YurecNative;
    if (native && typeof native.setKeepScreenOn === "function") native.setKeepScreenOn(on);
  } catch {
    /* ignore */
  }
  if (!on) {
    const hold = wakeSentinel;
    wakeSentinel = null;
    if (hold) {
      try {
        void hold.release();
      } catch {
        /* ignore */
      }
    }
    return;
  }
  if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
  try {
    const lock = navigator.wakeLock;
    if (!lock) return;
    void lock.request("screen").then((sent) => {
      if (!readKeepAwake()) {
        try {
          void sent.release();
        } catch {
          /* ignore */
        }
        return;
      }
      wakeSentinel = sent;
      sent.addEventListener("release", () => {
        if (wakeSentinel === sent) wakeSentinel = null;
      });
    }).catch(() => {
      /* preview / no permission */
    });
  } catch {
    /* ignore */
  }
}
/**
 * Пишет «1» или «0» и сразу applyKeepAwake. Зашквар «negasni» — это выключение, значение «0». Не путать с «yurec-sound». Чужой учёт с этим не смешивать.
 */

export function setKeepAwakeOn(on: boolean) {
  awakeCache = on;
  try {
    localStorage.setItem(AWAKE_KEY, on ? "1" : "0");
  } catch {
    /* ignore */
  }
  emit(awakeListeners);
  applyKeepAwake();
}

if (typeof window !== "undefined" && !wakeBound) {
  wakeBound = true;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") applyKeepAwake();
  });
}

function readDev(): boolean {
  if (devCache !== undefined) return devCache;
  try {
    devCache = localStorage.getItem(DEV_KEY) === "1";
  } catch {
    devCache = false;
  }
  return devCache;
}

function onDevChanged() {
  devCache = undefined;
  emit(devListeners);
}

if (typeof window !== "undefined") {
  window.addEventListener("yurec-dev-changed", onDevChanged);
}
/**
 * Сверяет ввод через matchDev (секрет в этом файле не лежит). Успех пишет «yurec-dev»=«1», тихо включает лицензию grantPaidSilent и зовёт notesDev(true, devChatUrl()). Потом «yurec-license-changed», салют и «yurec-matrix». Чужой код возвращает false и ключ не трогает.
 */

export function unlockDeveloper(input: string): boolean {
  const ok = matchDev(input);
  if (!ok) return false;
  devCache = true;
  try {
    localStorage.setItem(DEV_KEY, "1");
  } catch {
    /* ignore */
  }
  grantPaidSilent();
  try {
    const native = (window as Window & { YurecNative?: { notesDev?: (on: boolean, url: string) => void } }).YurecNative;
    if (native && typeof native.notesDev === "function") native.notesDev(true, devChatUrl());
  } catch {
    /* мост молчит */
  }
  later(() => {
    emit(devListeners);
    window.dispatchEvent(new Event("yurec-license-changed"));
    window.dispatchEvent(new Event("yurec-fireworks"));
    window.dispatchEvent(new Event("yurec-matrix"));
  });
  return true;
}

function readIcon(): AppIconId {
  if (iconCache) return iconCache;
  try {
    iconCache = localStorage.getItem(ICON_KEY) === "horror" ? "horror" : "comedy";
  } catch {
    iconCache = "comedy";
  }
  return iconCache;
}

function parseName(raw: string | null): AppNameId {
  if (raw === "saga" || raw === "arthouse") return raw;
  return "short";
}

function readName(): AppNameId {
  if (nameCache) return nameCache;
  try {
    nameCache = parseName(localStorage.getItem(NAME_KEY));
  } catch {
    nameCache = "short";
  }
  return nameCache;
}

function applyFavicon(id: AppIconId) {
  try {
    const href = id === "horror" ? "/icons/horror.jpg" : "/icons/comedy.jpg";
    let link = document.querySelector("link[rel='icon']") as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    link.type = "image/jpeg";
    link.href = href;
  } catch {
    /* ignore */
  }
}

function applyDocumentTitle(id: AppNameId) {
  try {
    const row = APP_NAMES.find((x) => x.id === id) || APP_NAMES[0];
    document.title = row.label;
  } catch {
    /* ignore */
  }
}

type LauncherNative = { setLauncher?: (icon: string, name: string) => void; setAppIcon?: (id: string) => void };

function pushLauncher(icon: AppIconId, name: AppNameId) {
  applyFavicon(icon);
  applyDocumentTitle(name);
  try {
    const native = (window as Window & { YurecNative?: LauncherNative }).YurecNative;
    if (native && typeof native.setLauncher === "function") native.setLauncher(icon, name);
    else if (native && typeof native.setAppIcon === "function") native.setAppIcon(icon);
  } catch {
    /* ignore */
  }
}
/**
 * Пишет «yurec-app-icon» и pushLauncher вместе с текущим именем. horror дополнительно noteRedo('rehorror') и пересчёт медалей. id имени сюда класть нельзя.
 */

export function setAppIcon(id: AppIconId) {
  iconCache = id === "horror" ? "horror" : "comedy";
  try {
    localStorage.setItem(ICON_KEY, iconCache);
  } catch {
    /* ignore */
  }
  pushLauncher(iconCache, readName());
  emit(iconListeners);
  try {
    evaluateAchievements();
    if (iconCache === "horror") noteRedo("rehorror");
  } catch {
    /* ignore */
  }
}
/**
 * Пишет «yurec-app-name» (только saga, arthouse или short) и обновляет ярлык с текущей иконкой. Длинную русскую подпись в ключ не кладёт — её берёт APP_NAMES.
 */

export function setAppName(id: AppNameId) {
  nameCache = parseName(id);
  try {
    localStorage.setItem(NAME_KEY, nameCache);
  } catch {
    /* ignore */
  }
  pushLauncher(readIcon(), nameCache);
  emit(nameListeners);
}
/**
 * На старте снова пушит сохранённые иконку и имя, плюс интервал и карточку виджета. Зовут при запуске оболочки. Если вызвать до чтения ключей, уедут значения по умолчанию.
 */

export function applyStoredIcon() {
  pushLauncher(readIcon(), readName());
  try {
    const native = (window as Window & { YurecNative?: { setWidgetInterval?: (n: number) => void } }).YurecNative;
    if (native && typeof native.setWidgetInterval === "function") native.setWidgetInterval(readWidgetHours());
    const card = (window as Window & { YurecNative?: { setWidgetCard?: (on: boolean) => void } }).YurecNative;
    if (card && typeof card.setWidgetCard === "function") card.setWidgetCard(readWidgetCard());
  } catch {
    /* ignore */
  }
}
/**
 * Хук id иконки и setter. Серверный снимок — comedy. Чужой учёт с этим не смешивать.
 */

export function useAppIcon() {
  const id = useSyncExternalStore(
    (fn) => {
      iconListeners.add(fn);
      return () => iconListeners.delete(fn);
    },
    readIcon,
    () => "comedy" as AppIconId,
  );
  const set = useCallback((v: AppIconId) => setAppIcon(v), []);
  return { id, set };
}
/**
 * Хук id имени ярлыка. Серверный снимок — short. Не путать с useAppIcon. Чужой учёт с этим не смешивать.
 */

export function useAppName() {
  const id = useSyncExternalStore(
    (fn) => {
      nameListeners.add(fn);
      return () => nameListeners.delete(fn);
    },
    readName,
    () => "short" as AppNameId,
  );
  const set = useCallback((v: AppNameId) => setAppName(v), []);
  return { id, set };
}
/**
 * «yurec-dev» === «1». Читают заметки, чтобы молчать каналам Grok и Gemini. Лицензия «yurec-license» сама по себе разработчика не включает. Чужой учёт с этим не смешивать.
 */

export function isDeveloper() {
  return readDev();
}

const HIDE_RUB_KEY = "yurec-hide-rub";
const hideRubListeners = new Set<() => void>();
/**
 * Прятать цены можно только разработчику: оба ключа «yurec-dev» и «yurec-hide-rub» равны «1». Один hide без dev ничего не прячет. Чужой учёт с этим не смешивать.
 */

export function readHideRub() {
  try {
    return localStorage.getItem(DEV_KEY) === "1" && localStorage.getItem(HIDE_RUB_KEY) === "1";
  } catch {
    return false;
  }
}
/**
 * Пишет «yurec-hide-rub». Проверку dev не делает — её делает чтение.
 */

export function setHideRub(on: boolean) {
  try {
    localStorage.setItem(HIDE_RUB_KEY, on ? "1" : "0");
  } catch {
    /* память закрыта */
  }
  for (const fn of hideRubListeners) fn();
}
/**
 * Хук прятанья рублей. Слушает ещё «yurec-license-changed», потому что dev мог сняться вместе с лицензией.
 */

export function useHideRub() {
  return useSyncExternalStore(
    (fn) => {
      hideRubListeners.add(fn);
      const bump = () => fn();
      window.addEventListener("yurec-license-changed", bump);
      return () => {
        hideRubListeners.delete(fn);
        window.removeEventListener("yurec-license-changed", bump);
      };
    },
    readHideRub,
    () => false,
  );
}
/**
 * Хук полки закладок в меню. show читает «yurec-bookmarks-nav». Чужой учёт с этим не смешивать.
 */

export function useBookmarksNav() {
  const show = useSyncExternalStore(
    (fn) => {
      bookListeners.add(fn);
      return () => bookListeners.delete(fn);
    },
    readBookmarksNav,
    () => false,
  );
  const set = useCallback((v: boolean) => setBookmarksNav(v), []);
  return { show, set };
}
/**
 * Хук пункта цитат. Ключ «yurec-citats-nav». Чужой учёт с этим не смешивать.
 */

export function useCitatsNav() {
  const show = useSyncExternalStore(
    (fn) => {
      citatsListeners.add(fn);
      return () => citatsListeners.delete(fn);
    },
    readCitatsNav,
    () => false,
  );
  const set = useCallback((v: boolean) => setCitatsNav(v), []);
  return { show, set };
}
/**
 * Хук инфо-меню. Ключ «yurec-info-nav», по умолчанию true. Чужой учёт с этим не смешивать.
 */

export function useInfoNav() {
  const show = useSyncExternalStore(
    (fn) => {
      infoListeners.add(fn);
      return () => infoListeners.delete(fn);
    },
    readInfoNav,
    () => true,
  );
  const set = useCallback((v: boolean) => setInfoNav(v), []);
  return { show, set };
}
/**
 * Хук пункта зашкваров в меню. Это видимость пункта, не список медалей. Чужой учёт с этим не смешивать.
 */

export function useZashNav() {
  const show = useSyncExternalStore(
    (fn) => {
      zashListeners.add(fn);
      return () => zashListeners.delete(fn);
    },
    readZashNav,
    () => true,
  );
  const set = useCallback((v: boolean) => setZashNav(v), []);
  return { show, set };
}
/**
 * Хук пункта ИИ. Ключ «yurec-ai-nav». Чужой учёт с этим не смешивать.
 */

export function useAiNav() {
  const show = useSyncExternalStore(
    (fn) => {
      aiListeners.add(fn);
      return () => aiListeners.delete(fn);
    },
    readAiNav,
    () => true,
  );
  const set = useCallback((v: boolean) => setAiNav(v), []);
  return { show, set };
}
/**
 * Хук верхнего блока ИИ. Ключ «yurec-ai-top». Чужой учёт с этим не смешивать.
 */

export function useAiTop() {
  const show = useSyncExternalStore(
    (fn) => {
      aiTopListeners.add(fn);
      return () => aiTopListeners.delete(fn);
    },
    readAiTop,
    () => true,
  );
  const set = useCallback((v: boolean) => setAiTop(v), []);
  return { show, set };
}
/**
 * Хук «помнить чат». Ключ «yurec-ai-keep». От него же зависит, localStorage или sessionStorage возьмёт журнал.
 */

export function useAiKeep() {
  const on = useSyncExternalStore(
    (fn) => {
      aiKeepListeners.add(fn);
      return () => aiKeepListeners.delete(fn);
    },
    readAiKeep,
    () => false,
  );
  const set = useCallback((v: boolean) => setAiKeep(v), []);
  return { on, set };
}
/**
 * Хук интервала виджета. Серверный снимок 24. Чужой учёт с этим не смешивать.
 */

export function useWidgetHours() {
  const hours = useSyncExternalStore(
    (fn) => {
      widgetListeners.add(fn);
      return () => widgetListeners.delete(fn);
    },
    readWidgetHours,
    () => 24 as WidgetHours,
  );
  const set = useCallback((v: WidgetHours) => setWidgetHours(v), []);
  return { hours, set };
}
/**
 * Хук полосы читалки. Ключ «yurec-reader-scrub». Чужой учёт с этим не смешивать.
 */

export function useReaderScrub() {
  const show = useSyncExternalStore(
    (fn) => {
      scrubListeners.add(fn);
      return () => scrubListeners.delete(fn);
    },
    readScrub,
    () => false,
  );
  const set = useCallback((v: boolean) => setReaderScrub(v), []);
  return { show, set };
}
/**
 * Хук вибрации. По умолчанию включена. Чужой учёт с этим не смешивать.
 */

export function useVibrate() {
  const on = useSyncExternalStore(
    (fn) => {
      vibeListeners.add(fn);
      return () => vibeListeners.delete(fn);
    },
    readVibrate,
    () => true,
  );
  const set = useCallback((v: boolean) => setVibrateOn(v), []);
  return { on, set };
}
/**
 * Хук звука. По умолчанию включён. Выключение связано с зашкваром тишины.
 */

export function useSound() {
  const on = useSyncExternalStore(
    (fn) => {
      soundListeners.add(fn);
      return () => soundListeners.delete(fn);
    },
    readSound,
    () => true,
  );
  const set = useCallback((v: boolean) => setSoundOn(v), []);
  return { on, set };
}
/**
 * Хук «не гасить экран». Setter пишет ключ и берёт wake lock. По умолчанию экран держат.
 */

export function useKeepAwake() {
  const on = useSyncExternalStore(
    (fn) => {
      awakeListeners.add(fn);
      return () => awakeListeners.delete(fn);
    },
    readKeepAwake,
    () => true,
  );
  const set = useCallback((v: boolean) => setKeepAwakeOn(v), []);
  return { on, set };
}
/**
 * Хук режима разработчика: on и unlock(строка). unlock зовёт unlockDeveloper, сам хеш не считает.
 */

export function useDeveloper() {
  const on = useSyncExternalStore(
    (fn) => {
      devListeners.add(fn);
      return () => devListeners.delete(fn);
    },
    readDev,
    () => false,
  );
  const unlock = useCallback((v: string) => unlockDeveloper(v), []);
  return { on, unlock };
}
/**
 * Номер дозвона королю двора, строка «962». openKingDial отдаёт её мосту или в tel:. Это не ключ хранилища.
 */

export const KING_TEL = "962";
/**
 * Сначала YurecNative.openDial(KING_TEL), иначе location tel:. false только если оба пути бросили. Номер не меняет. Чужой учёт с этим не смешивать.
 */

export function openKingDial(): boolean {
  try {
    const native = (
      window as Window & {
        YurecNative?: { openDial?: (number: string) => void };
      }
    ).YurecNative;
    if (native && typeof native.openDial === "function") {
      native.openDial(KING_TEL);
      return true;
    }
  } catch {
    /* ignore */
  }
  try {
    window.location.href = "tel:" + KING_TEL;
    return true;
  } catch {
    return false;
  }
}
/**
 * YurecNative.openMail на SUPPORT_MAIL. false, если моста нет — веб-почту сама не открывает, это делает вызывающий. Чужой учёт с этим не смешивать.
 */

export function openSupportMail(subject: string, body: string): boolean {
  try {
    const native = (
      window as Window & {
        YurecNative?: { openMail?: (to: string, subject: string, body: string) => void };
      }
    ).YurecNative;
    if (native && typeof native.openMail === "function") {
      native.openMail(SUPPORT_MAIL, subject, body);
      return true;
    }
  } catch {
    /* ignore */
  }
  return false;
}
/**
 * Текст для бага: мост deviceInfo плюс UA, память, сеть, экран, тема, лицензия. Лицензию читает из «yurec-license» и «yurec-dev», но не пишет. Пустой сбор — строка «браузер». Чужой учёт с этим не смешивать.
 */

export function deviceInfoBlock() {
  const lines: string[] = [];
  try {
    const native = (window as Window & { YurecNative?: { deviceInfo?: () => string } }).YurecNative;
    if (native && typeof native.deviceInfo === "function") {
      const s = native.deviceInfo();
      if (s) lines.push(...String(s).split(/\n+/).filter(Boolean));
    }
  } catch {
    /* ignore */
  }
  try {
    const n = navigator as Navigator & { deviceMemory?: number; connection?: { effectiveType?: string; downlink?: number; rtt?: number } };
    if (!lines.some((x) => x.startsWith("UA:") || x.startsWith("Браузер:"))) {
      if (n.userAgent) lines.push("UA: " + n.userAgent);
    }
    if (n.platform) lines.push("Платформа: " + n.platform);
    if (n.language) lines.push("Язык: " + n.language + (n.languages ? " (" + Array.from(n.languages).join(", ") + ")" : ""));
    if (typeof n.hardwareConcurrency === "number") lines.push("Потоки CPU: " + n.hardwareConcurrency);
    if (typeof n.deviceMemory === "number") lines.push("ОЗУ (оценка): " + n.deviceMemory + " ГБ");
    if (n.connection) {
      const c = n.connection;
      const bits = [c.effectiveType, c.downlink ? c.downlink + " Мбит/с" : "", c.rtt ? "rtt " + c.rtt + " мс" : ""].filter(Boolean);
      if (bits.length) lines.push("Сеть: " + bits.join(" · "));
    }
    lines.push("Онлайн: " + (n.onLine ? "да" : "нет"));
    const s = window.screen;
    lines.push(
      "Экран JS: " +
        s.width +
        "×" +
        s.height +
        " · окно " +
        window.innerWidth +
        "×" +
        window.innerHeight +
        " · dpr " +
        (window.devicePixelRatio || 1),
    );
    if (window.visualViewport) {
      lines.push("visualViewport: " + Math.round(window.visualViewport.width) + "×" + Math.round(window.visualViewport.height));
    }
    lines.push("Касания: " + (n.maxTouchPoints || 0));
    try {
      lines.push("Пояс: " + Intl.DateTimeFormat().resolvedOptions().timeZone);
    } catch {
      /* ignore */
    }
    const theme = document.documentElement.getAttribute("data-theme") || "";
    const wide = document.documentElement.getAttribute("data-wide") || "";
    if (theme) lines.push("Тема: " + theme);
    if (wide) lines.push("Широкий экран: " + (wide === "1" ? "да" : "нет"));
    try {
      const paid = localStorage.getItem("yurec-license");
      const dev = localStorage.getItem("yurec-dev");
      lines.push("Лицензия: " + (dev === "1" ? "разработчик" : paid ? "есть" : "нет"));
    } catch {
      /* ignore */
    }
  } catch {
    /* ignore */
  }
  if (!lines.length) return "браузер";
  const seen = new Set<string>();
  return lines.filter((l) => {
    if (seen.has(l)) return false;
    seen.add(l);
    return true;
  }).join("\n");
}
/**
 * Склеивает текст бага, версию из meta yurec-version и deviceInfoBlock. В хранилище не пишет. Зовут форму ошибки. Чужой учёт с этим не смешивать.
 */

export function buildBugBody(text: string) {
  const device = deviceInfoBlock();
  const ver = (() => {
    try {
      return document.querySelector("meta[name='yurec-version']")?.getAttribute("content") || "";
    } catch {
      return "";
    }
  })();
  return (
    "Баг в «Жизнь Юрца»\n\n" +
    text.trim() +
    "\n\n— — —\n" +
    (ver ? "Версия: " + ver + "\n" : "") +
    device +
    "\n\n(Если есть скриншот или запись экрана — прикрепите к письму или пришлите следом в Telegram.)"
  );
}
