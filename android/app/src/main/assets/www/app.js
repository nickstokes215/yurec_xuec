/*
  «Жизнь Юрца» — телефонная APK-оболочка на WebView/Cordova. Это не React и не сборка компонентов.
  Экраны собираются строками HTML в этом файле и вставляются в #app. Стили — в styles.css.

  Откуда данные:
  - data.js генерируется сборкой. Руками его не править: рассказы, ролики, герои, пресса, цитаты,
    оффлайн-список, достижения и объект APP приезжают оттуда заново.
  - Игры лежат отдельно в game/*.js (и json вопросов). Оболочка только монтирует их:
    YurecAv, YurecArk, YurecYt, YurecSto, YurecWorld. Логику матча ищут там, не здесь.
  - Версия живёт в мета index.html и в истории изменений (APP.history / changelog).
    В этот файл номер руками не вписывают.

  Карта файла. Номера строк плывут от комментариев, ищите имя функции:
  - Оффлайн: offlineItemForVideo … bindOfflineBtns и window.yurecOfflineEvent. Кэш отдаёт натив YurecNative.
  - Маршруты: route и go читают и пишут location.hash. paint — единственный перерисовщик экрана.
    parentPath и yurecBack — аппаратная «назад». tabKey решает вкладку дока.
  - Зашквары: достижения ACH_* (noteAch*, achQualified, evaluateAchievements, renderZashkvary).
  - Настройки: renderSettings и bindSettings. Тема, шрифт, док, виджеты, бэкап, уведомления.
  - Игры: квест g* и renderGame*, кроссворды cw*, хаб renderGamesHub, аркады renderAv и соседи,
    «Своя игра» svoya*.
  - Мир: карта renderYardMap, погружение openYardWorld и closeYardWorld.
  - Обновление: план notes*, сверка cmpVer, разовый peekNotesUpdate.

  cmpVer сравнивает номера по числам, не как строки. Иначе «1.9» кажется новее, чем «1.10».
  closeYardWorld: если оверлея #yw-overlay нет и ywHandle пуст — сразу return.
  Иначе setImmersive(false) снимет погружение у чужого экрана, хотя мира на нём не было.

  Полифиллы includes, startsWith и find ниже нужны старому WebView. Не выкидывать.
*/

const KIND_LABEL = {
  episode: "Серия",
  visit: "Визит",
  sms: "Спецвыпуск",
  song: "Песня"
};
const KINDS = [
  ["all", "Все"],
  ["episode", "Серии"],
  ["song", "Песни"],
  ["visit", "Визиты"],
  ["sms", "Бонусы"]
];
const YT = "https://www.youtube.com/@yurec_xuec/videos";
const YT_SHORTS = "https://www.youtube.com/@yurec_xuec/shorts";
const TG = "https://t.me/yurec_xuec";
/* Ключи состояния на телефоне: всё, что оболочка помнит между запусками в localStorage. Строку ключа не переименовывать без миграции старых установок. */
const BOOK_KEY = "yurec-bookmarks";
const LAST_KEY = "yurec-last";
const FONT_KEY = "yurec-font";
const PAPER_KEY = "yurec-paper";
const THEME_KEY = "yurec-theme";
const BOOK_NAV_KEY = "yurec-bookmarks-nav";
const CITATS_NAV_KEY = "yurec-citats-nav";
const INFO_NAV_KEY = "yurec-info-nav";
const ZASH_NAV_KEY = "yurec-zash-nav";
const AI_NAV_KEY = "yurec-ai-nav";
const AI_TOP_KEY = "yurec-ai-top";
const AI_KEEP_KEY = "yurec-ai-keep";
const WIDGET_KEY = "yurec-widget-interval";
const HERO_KEY = "yurec-hero-interval";
const SCRUB_KEY = "yurec-reader-scrub";
const VIBRATE_KEY = "yurec-vibrate";
const SOUND_KEY = "yurec-sound";
const AWAKE_KEY = "yurec-keep-awake";
const GAME_ORDER_KEY = "yurec-game-order";
const DEV_KEY = "yurec-dev";
const ICON_KEY = "yurec-app-icon";
const NAME_KEY = "yurec-app-name";
const ACH_KEY = "yurec-achievements";
const EGG_KEY = "yurec-egg";
const SORT_KEY = "yurec-sort-mode";
const SORT_LEGACY = "yurec-newest";
const GSAVE_LEGACY = "yurec-game-save";
const GEND_LEGACY = "yurec-game-endings";
const PAID_KEY = "yurec-license";
const TOUR_KEY = "yurec-tour";
const READ_KEY = "yurec-read";
const READ_SKIP = "yurec-read-skip";
var GATE_SALT = "shotman.dvor.2021";
var PACK = {
  studio: "GxwbBB5bQQEXAhoWR10eS14GHBoWCE8NQQlZDBpPXF5XXVw9LCEIUwYdBhwAG14DWnN1QQ03RR4VJ28=",
  dev: "GxwbBB5bQQEDBAAZAFFfXx4QRw0QW1BdFgJGQkceUAIfBUUOCVkMBVwcSUFXFx0DBQNXEV1XEg==",
  desk: "GxwbBB5bQQEDBAAZAFFfXx4AAA4GCE4MaTIYNiVgB3xlfwULJx8yB1YbUU9YSx8fCApSR0VbQlgCQ09TFVhfSAUBBQNCUVZDWwBb",
  script: "GxwbBB5bQQEDBAAZAFFfXx4AAA4GCE4MaTIYNiVgB3xlfwULJx8yAlxNBUMORRcfBAMIRkVbFVlRQ0xQFwpfHFdUBQISCQtCDABY"
};
// gateUrl: Расшифровывает base64-ссылку xor-ом с GATE_SALT. Зовут studioUrl, devChatUrl, deskUrl и scriptUrl.
function gateUrl(packed) {
  try {
    var raw = atob(packed);
    var out = "";
    var i;
    for (i = 0; i < raw.length; i++) {
      out += String.fromCharCode(raw.charCodeAt(i) ^ GATE_SALT.charCodeAt(i % GATE_SALT.length));
    }
    return out;
  } catch (e) { return ""; }
}
// studioUrl: Ссылка на студию из PACK.studio через gateUrl. Саму строку в коде не светит.
function studioUrl() { return gateUrl(PACK.studio); }
// devChatUrl: Ссылка на чат разработчика из PACK.dev. Её зовут syncNotesDev и проверка уведомлений.
function devChatUrl() { return gateUrl(PACK.dev); }
// deskUrl: Ссылка на стол разработчика из PACK.desk через gateUrl.
function deskUrl() { return gateUrl(PACK.desk); }
// scriptUrl: Ссылка на сценарий из PACK.script через gateUrl.
function scriptUrl() { return gateUrl(PACK.script); }
const UPDATE_URL = "https://github.com/nickstokes215/yurec_xuec/releases";
const TG_UPDATE_URL = "https://t.me/yurec_xuec/479";
// Имя на витрине: yurec_xuec_2.00.apk. Номер читается в момент нажатия, когда APP уже из data.js.
// Нельзя звать на загрузке файла: до boot в APP ещё запасной номер.
function githubPkg(ext) {
  var ver = (typeof APP !== "undefined" && APP && APP.version) || "2.00";
  return "https://github.com/nickstokes215/yurec_xuec/releases/download/" + ver + "/yurec_xuec_" + ver + "." + ext;
}
const GITHUB_WEB_URL = "https://nickstokes215.github.io/yurec_xuec/";
const PEEK_KEY = "yurec-ach-peek";
const SUPPORT_TG = "https://t.me/nick_stokes";
const SUPPORT_MAIL = "nickstokes215@gmail.com";
const BANNER = {
  all: "og.jpg",
  episode: "banners/episode.jpg",
  song: "banners/song.jpg",
  visit: "banners/visit.jpg",
  sms: "banners/sms.jpg"
};
var chipMap = {};

if (!String.prototype.includes) {
  String.prototype.includes = function (s) { return this.indexOf(s) !== -1; };
}
if (!Array.prototype.includes) {
  Array.prototype.includes = function (s) { return this.indexOf(s) !== -1; };
}
if (!String.prototype.startsWith) {
  String.prototype.startsWith = function (s) { return this.indexOf(s) === 0; };
}
if (!Array.prototype.find) {
  Array.prototype.find = function (fn) {
    for (var i = 0; i < this.length; i++) if (fn(this[i], i, this)) return this[i];
  };
}

var APP = { version: "1.65.16", buildAt: "22.10.2026, 02:10 МСК", history: [] };
// syncWideLayout: Ставит html[data-wide]: 1, если ширина от 560. Её зовут resize и YurecLayout.
function syncWideLayout(forced) {
  var w = typeof forced === "number" ? forced : 0;
  var h = 0;
  if (!w) {
    w = Math.max(document.documentElement.clientWidth || 0, window.innerWidth || 0);
    h = Math.max(document.documentElement.clientHeight || 0, window.innerHeight || 0);
    if (window.visualViewport && window.visualViewport.width) {
      w = Math.max(w, window.visualViewport.width);
      h = Math.max(h, window.visualViewport.height || 0);
    }
    if (window.YurecScreen && window.YurecScreen.w) w = Math.max(w, window.YurecScreen.w);
  }
  if (!h) h = Math.max(document.documentElement.clientHeight || 0, window.innerHeight || 0);
  var ratio = h > 0 ? w / h : 1;
  var isWide = w >= 600;
  var isFold = isWide && ratio > 0.75 && ratio < 1.35;
  document.documentElement.setAttribute("data-wide", isWide ? "1" : "0");
  document.documentElement.setAttribute("data-fold", isFold ? "1" : "0");
}
window.YurecLayout = syncWideLayout;
try {
  window.addEventListener("resize", function () { syncWideLayout(); });
  window.addEventListener("orientationchange", function () { setTimeout(syncWideLayout, 80); });
  if (window.visualViewport) window.visualViewport.addEventListener("resize", function () { syncWideLayout(); });
} catch (eWide) {}
syncWideLayout();
var stories = [];
var videos = [];
var GAME = null;
var LEVELS = [];
var CHARACTERS = [];
var PRESS = [];
var QUOTES = [];
var CITATS = [];
var chatMode = "yurec";
var chatLog = null;
var chatDraft = "";
var chatBusy = false;
// Клавиатуру поднимаем только после чипа, случайного или отправки. Просто открыть чат — нет.
var chatHoldFocus = false;
var chatSelecting = false;
var chatPicked = [];
var chatShareOpen = false;
var chatNote = "";
var chatWipeAsk = false;
var chatWipeTimer = 0;
var qAudio = null;
var qOrder = [];
var qPos = 0;
var qLoop = false;
var Q_VOL_KEY = "yurec-quote-vol";
var state = { q: "", mq: "", kind: "all", sort: "old", returnTo: "/", cgroup: "all", cqi: 0, ylayer: "peter", ypin: null };
var gPhase = "title";
var gLevelId = "";
var gNode = "wake";
var gStats = {};
var gSteps = 0;
var gForceTop = false;
var donateAgain = false;
var offBoxOpen = false;
var wipeReadAsk = false;
var wipeCharAsk = false;
var wipeGamesAsk = false;
var wipeBakAsk = false;
var wipeChatAsk = false;
var bakNote = "";
var widgetNote = "";
var heroNote = "";
var voiceNote = "";
var settingsQuery = "";
var notesNote = "";
var adminNote = "";
var bakErr = "";
var OFFLINE = { items: [], cached: {}, prog: {}, err: {}, busy: "" };
var offOpen = false;
var aboutEgg = false;
var aboutTaps = { n: 0, t: 0 };

// offlineItemForVideo: Ищет оффлайн-запись по videoId ролика. Нет совпадения — null.
function offlineItemForVideo(v) {
  var items = OFFLINE.items || [];
  var i, o;
  if (!v) return null;
  for (i = 0; i < items.length; i++) {
    o = items[i];
    if (o.videoId && o.videoId === v.id) return o;
  }
  return null;
}
// offlineItemForStory: Ищет оффлайн-запись рассказа по youtubeId, иначе по slug и kind.
function offlineItemForStory(s) {
  var items = OFFLINE.items || [];
  var i, o;
  if (!s) return null;
  if (s.youtubeId) {
    for (i = 0; i < items.length; i++) {
      o = items[i];
      if (o.videoId === s.youtubeId) return o;
    }
  }
  if (s.slug) {
    for (i = 0; i < items.length; i++) {
      o = items[i];
      if (o.storySlug === s.slug && o.kind === s.kind) return o;
    }
  }
  return null;
}
// offlineBtnHtml: Кнопка «Скачать», процент или «Оффлайн» для карточки. Текст зависит от OFFLINE.busy, prog и cached.
function offlineBtnHtml(item) {
  if (!item) return "";
  var id = item.id;
  if (OFFLINE.busy === id) {
    var p = OFFLINE.prog[id] || 0;
    return '<button type="button" class="btn dl" data-off="' + esc(id) + '">' + p + "%</button>";
  }
  if (OFFLINE.cached[id]) return '<button type="button" class="btn off" data-off="' + esc(id) + '">Оффлайн</button>';
  var err = OFFLINE.err[id];
  return '<button type="button" class="btn dl" data-off="' + esc(id) + '" title="' + esc(err || item.title) + '">' + (err ? "Ещё раз" : "Скачать") + "</button>";
}
// syncNativeCache: Подтягивает уже скачанные id из YurecNative.cachedJson в OFFLINE.cached. Зовут при boot.
function syncNativeCache() {
  try {
    if (!window.YurecNative || !window.YurecNative.cachedJson) return;
    var ids = JSON.parse(window.YurecNative.cachedJson() || "[]");
    var i;
    for (i = 0; i < ids.length; i++) OFFLINE.cached[ids[i]] = true;
  } catch (e) {}
}
// offlineCodeLabel: Подпись типа файла: звонок, визит, Shorts или исходный code.
function offlineCodeLabel(item) {
  if (!item) return "";
  var kind = String(item.kind || "");
  var code = String(item.code || "").toUpperCase();
  if (kind === "call" || code === "ЗВОНОК") return "Звонок";
  if (kind === "visit" || code.indexOf("VISIT") === 0) return "Визит";
  if (kind === "short" || code === "SHORT") return "Shorts";
  return item.code || "";
}
// mediaStamp: Строка кода и длительности. У фото код без длительности. Берёт displayEpisodeCode.
function mediaStamp(item) {
  var code = displayEpisodeCode(item && item.code, item && item.title) || (item && item.code) || "";
  if ((item && item.mediaType === "image") || String((item && item.code) || "").toUpperCase() === "ФОТО") return code;
  var d = item && item.duration;
  if (d && code) return code + " · " + d;
  return d || code || "";
}
// itemIsAudio: Правда, если это mp3 или kind call. От этого зависит тег плеера.
function itemIsAudio(item) {
  if (!item) return false;
  if (item.ext === "mp3" || item.kind === "call") return true;
  return /\.mp3$/i.test(item.file || "");
}
// ensureOffPlayer: Создаёт #off-player один раз: закрыть, чужой плеер, video и audio. Возвращает узел.
function ensureOffPlayer(isAudio) {
  var el = document.getElementById("off-player");
  if (!el) {
    el = document.createElement("div");
    el.id = "off-player";
    el.className = "off-player";
    el.innerHTML = '<div class="off-bar">' +
      '<button type="button" class="btn bar" id="off-close">Закрыть</button>' +
      "<b id=\"off-title\"></b>" +
      '<button type="button" class="btn bar" id="off-ext">Другой плеер</button></div>';
    document.body.appendChild(el);
    document.getElementById("off-close").addEventListener("click", closeOffPlayer);
    document.getElementById("off-ext").addEventListener("click", function () {
      var id = el.getAttribute("data-id") || "";
      if (window.YurecNative && window.YurecNative.playExternal) window.YurecNative.playExternal(id);
    });
  }
  var media = document.getElementById("off-video");
  var want = isAudio ? "AUDIO" : "VIDEO";
  if (!media || media.tagName !== want) {
    if (media) media.parentNode.removeChild(media);
    media = document.createElement(isAudio ? "audio" : "video");
    media.id = "off-video";
    media.controls = true;
    if (!isAudio) media.setAttribute("playsinline", "");
    el.appendChild(media);
  }
  return el;
}
// closeOffPlayer: Ставит паузу, сбрасывает src и прячет #off-player. Флаг offOpen гаснет.
function closeOffPlayer() {
  var el = document.getElementById("off-player");
  var v = document.getElementById("off-video");
  if (v) { try { v.pause(); v.removeAttribute("src"); v.load(); } catch (e) {} }
  if (el) { el.className = "off-player"; el.style.display = "none"; }
  offOpen = false;
}
// openOffPlayer: Берёт playUrl у натива и включает video или audio. Нет адреса — playExternal.
function openOffPlayer(id, title) {
  var url = "";
  try { if (window.YurecNative && window.YurecNative.playUrl) url = window.YurecNative.playUrl(id) || ""; } catch (e) {}
  if (!url) {
    if (window.YurecNative && window.YurecNative.playExternal) window.YurecNative.playExternal(id);
    return;
  }
  var item = null, i;
  for (i = 0; i < OFFLINE.items.length; i++) if (OFFLINE.items[i].id === id) item = OFFLINE.items[i];
  var el = ensureOffPlayer(itemIsAudio(item));
  el.setAttribute("data-id", id);
  var t = document.getElementById("off-title");
  if (t) t.textContent = title || "Оффлайн";
  var v = document.getElementById("off-video");
  if (v) { v.src = url; try { v.play(); } catch (e) {} }
  el.className = "off-player on";
  el.style.display = "flex";
  offOpen = true;
}
// offPlayerMode: Режим плеера из localStorage yurec-off-player: ext или in. По умолчанию встроенный.
function offPlayerMode() {
  try { return localStorage.getItem("yurec-off-player") === "ext" ? "ext" : "in"; } catch (e) { return "in"; }
}
// setOffPlayerMode: Пишет режим плеера в yurec-off-player. Зовут с экрана оффлайна.
function setOffPlayerMode(mode) {
  try { localStorage.setItem("yurec-off-player", mode); } catch (e) {}
}
// playOfflineItem: Если режим ext — чужой плеер, иначе openOffPlayer. Зовут clickOffline.
function playOfflineItem(id, title) {
  if (offPlayerMode() === "ext") {
    if (window.YurecNative && window.YurecNative.playExternal) window.YurecNative.playExternal(id);
    return;
  }
  openOffPlayer(id, title);
}
// formatBytes: Байты в «Б», «КБ», «МБ» или «ГБ» с запятой. Зовут экран оффлайна и модалка «скачать всё».
function formatBytes(n) {
  n = Number(n) || 0;
  if (n >= 1073741824) return (n / 1073741824).toFixed(2).replace(".", ",") + " ГБ";
  if (n >= 1048576) return Math.round(n / 1048576) + " МБ";
  if (n >= 1024) return Math.round(n / 1024) + " КБ";
  return n + " Б";
}
// offlineHave: Сколько пунктов OFFLINE.items уже в cached. Зовут renderOffline и плашка на пожертвовании.
function offlineHave() {
  var n = 0, i, items = OFFLINE.items || [];
  for (i = 0; i < items.length; i++) if (OFFLINE.cached[items[i].id]) n++;
  return n;
}
// packBytes: Сумма size у всех оффлайн-файлов, ещё не глядя, скачаны ли они.
function packBytes() {
  var s = 0, i, items = OFFLINE.items || [];
  for (i = 0; i < items.length; i++) s += Number(items[i].size) || 0;
  return s;
}
// renderOfflineBox: Ссылка «Оффлайн-доступ · N из M» на #/offline. Её ставит renderDonate.
function renderOfflineBox() {
  var have = offlineHave();
  var total = (OFFLINE.items || []).length;
  return '<a class="btn off wide" href="#/offline" style="margin-top:16px">Оффлайн-доступ · ' + have + " из " + total + "</a>";
}

// renderOffline: Экран #/offline: режим плеера, объём и список с кнопками. Оболочка shell.
function renderOffline() {
  var have = offlineHave();
  var total = (OFFLINE.items || []).length;
  var ext = offPlayerMode() === "ext";
  var html = '<a class="back" href="#/donate">← Назад к пожертвованию</a>' +
    '<p class="kicker" style="margin-top:16px">О приложении</p>' +
    '<h2 style="font-size:28px;margin-top:4px">Оффлайн-доступ</h2>' +
    '<p class="muted" style="margin-top:8px">' + have + " из " + total + " · пакет " + formatBytes(packBytes()) + "</p>" +
    '<div class="pswitch-box">' +
      '<p class="kicker" style="text-align:center">Как смотреть видео</p>' +
      '<button type="button" class="pswitch" id="off-player-mode" role="switch" aria-checked="' + (ext ? "true" : "false") + '">' +
        '<span class="' + (ext ? "" : "on") + '">Встроенный плеер</span>' +
        '<span class="' + (ext ? "on" : "") + '">Другой плеер</span>' +
      "</button>" +
      '<p class="subtle" style="text-align:center">' + (ext ? "Ролик откроется через внешний медиаплеер устройства." : "Ролик запустится во встроенном проигрывателе внутри приложения.") + "</p>" +
    "</div>" +
    '<button type="button" class="btn dl wide" id="off-all" style="margin-top:24px">Скачать всё</button>';
  var i, item, id;
  for (i = 0; i < OFFLINE.items.length; i++) {
    item = OFFLINE.items[i];
    id = item.id;
    html += '<div class="off-row"><b>' + esc(item.title) + "</b><span>" + esc(offlineCodeLabel(item)) + " · " + formatBytes(item.size);
    if (item.duration) html += " · " + esc(item.duration);
    if (OFFLINE.busy === id) html += " · " + (OFFLINE.prog[id] || 0) + "%";
    if (OFFLINE.err[id]) html += " · " + esc(OFFLINE.err[id]);
    html += "</span><div class=\"links\">";
    if (OFFLINE.cached[id]) {
      html += '<button type="button" class="btn off" data-off-play="' + esc(id) + '">' + (item.kind === "call" || /\.mp3$/i.test(item.file || "") ? "Слушать" : "Смотреть") + "</button>";
      html += '<button type="button" class="btn danger" data-off-del="' + esc(id) + '">Удалить</button>';
    } else {
      html += offlineBtnHtml(item);
    }
    html += "</div></div>";
  }
  return shell(html, "about");
}

// clickOffline: Клик по скачиванию: без лицензии openPaidModal, иначе play или YurecNative.download.
function clickOffline(id) {
  if (!isPaid()) {
    openPaidModal();
    return;
  }
  var items = OFFLINE.items || [];
  var item = null, i;
  for (i = 0; i < items.length; i++) if (items[i].id === id) item = items[i];
  if (!item) return;
  if (OFFLINE.busy === id) {
    if (window.YurecNative && window.YurecNative.cancel) window.YurecNative.cancel(id);
    OFFLINE.busy = "";
    paintOfflineButtons();
    bindOfflineBtns();
    return;
  }
  if (OFFLINE.cached[id]) {
    playOfflineItem(id, item.title);
    return;
  }
  OFFLINE.busy = id;
  OFFLINE.prog[id] = 0;
  OFFLINE.err[id] = "";
  paintOfflineButtons();
  bindOfflineBtns();
  if (window.YurecNative && window.YurecNative.download) {
    window.YurecNative.download(JSON.stringify({ id: item.id, url: item.url, size: item.size, sha256: item.sha256, ext: item.ext || (/\.mp3$/i.test(item.file || "") || item.kind === "call" ? "mp3" : "mp4") }));
  } else {
    OFFLINE.err[id] = "Скачивание только в приложении Android";
    OFFLINE.busy = "";
    paintOfflineButtons();
    bindOfflineBtns();
  }
}
// paintOfflineButtons: Перерисовывает кнопки [data-off], не трогая весь экран. Зовут событие кэша.
function paintOfflineButtons() {
  var nodes = document.querySelectorAll("[data-off]");
  var i, btn, id, item, html, wrap;
  for (i = 0; i < nodes.length; i++) {
    btn = nodes[i];
    id = btn.getAttribute("data-off");
    item = null;
    for (var j = 0; j < OFFLINE.items.length; j++) if (OFFLINE.items[j].id === id) item = OFFLINE.items[j];
    if (!item) continue;
    html = offlineBtnHtml(item);
    wrap = document.createElement("div");
    wrap.innerHTML = html;
    if (wrap.firstChild) btn.parentNode.replaceChild(wrap.firstChild, btn);
  }
}
// bindOfflineBtns: Вешает клик [data-off] на clickOffline. Зовут paint и медиа.
function bindOfflineBtns() {
  var nodes = document.querySelectorAll("[data-off]");
  var i;
  for (i = 0; i < nodes.length; i++) {
    nodes[i].addEventListener("click", function (e) {
      e.preventDefault();
      clickOffline(this.getAttribute("data-off"));
    });
  }
}
window.yurecOfflineEvent = function (ev) {
  if (!ev || !ev.id) return;
  if (ev.state === "downloading") {
    OFFLINE.busy = ev.id;
    OFFLINE.prog[ev.id] = ev.progress || 0;
    OFFLINE.err[ev.id] = "";
  } else if (ev.state === "cached") {
    OFFLINE.cached[ev.id] = true;
    if (OFFLINE.busy === ev.id) OFFLINE.busy = "";
    OFFLINE.prog[ev.id] = 100;
    OFFLINE.err[ev.id] = "";
  } else if (ev.state === "error") {
    if (OFFLINE.busy === ev.id) OFFLINE.busy = "";
    OFFLINE.err[ev.id] = ev.error || "Ошибка";
  } else {
    if (OFFLINE.busy === ev.id) OFFLINE.busy = "";
    if (ev.state === "idle") OFFLINE.cached[ev.id] = false;
  }
  if (route().indexOf("/offline") === 0 || route().indexOf("/donate") === 0) {
    paint();
    return;
  }
  paintOfflineButtons();
  bindOfflineBtns();
};


// $: Короткий querySelector. Корень по умолчанию document. Зовут почти все bind*.
function $(sel, root) {
  return (root || document).querySelector(sel);
}
// esc: Экранирует & < > ". Весь HTML оболочки идёт через неё, иначе ломается разметка.
function esc(s) {
  var amp = String.fromCharCode(38);
  return String(s == null ? "" : s)
    .split(amp).join(amp + "amp;")
    .split(String.fromCharCode(60)).join(amp + "lt;")
    .split(String.fromCharCode(62)).join(amp + "gt;")
    .split(String.fromCharCode(34)).join(amp + "quot;");
}
// fold: Поиск: нижний регистр и ё/Ё становятся е. Зовут filtered и подсветка в тексте.
function fold(s) {
  return String(s == null ? "" : s).toLowerCase().split("ё").join("е").split("Ё").join("е");
}
// ruCount: Склонение «N рассказов» и соседних типов. Внутри form. Зовут шапка ленты.
function ruCount(n, kind) {
  var n10 = n % 10, n100 = n % 100;
  // form: Внутри ruCount: одна форма, несколько или много. Смотрит n10 и n100 снаружи.
  function form(one, few, many) {
    if (n10 === 1 && n100 !== 11) return n + " " + one;
    if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return n + " " + few;
    return n + " " + many;
  }
  if (kind === "all") return form("публикация", "публикации", "публикаций");
  if (kind === "episode") return form("рассказ", "рассказа", "рассказов");
  if (kind === "song") return form("песня", "песни", "песен");
  if (kind === "visit") return form("визит", "визита", "визитов");
  return form("бонус", "бонуса", "бонусов");
}
// route: Текущий hash без решётки, всегда с ведущим /. Её зовут paint и «назад».
function route() {
  var h = (location.hash || "#/").replace(/^#/, "") || "/";
  return h.charAt(0) === "/" ? h : "/" + h;
}
// go: Пишет location.hash. Решётку в начале срезает. Отсюда идут все переходы оболочки.
function go(path) {
  location.hash = path.charAt(0) === "#" ? path.slice(1) : path;
}
// books: Список slug закладок из BOOK_KEY (yurec-bookmarks). Битый JSON — пустой массив.
function books() {
  try {
    var raw = JSON.parse(localStorage.getItem(BOOK_KEY) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch (e) {
    return [];
  }
}
// setBooks: Пишет закладки в BOOK_KEY и зовёт evaluateAchievements.
function setBooks(list) {
  try { localStorage.setItem(BOOK_KEY, JSON.stringify(list)); } catch (e) {}
  try { evaluateAchievements(); } catch (e2) {}
}
// isDev: Правда, если DEV_KEY (yurec-dev) равен 1. Лицензия разработчика, не обычная оплата.
function isDev() {
  try { return localStorage.getItem(DEV_KEY) === "1"; } catch (e) { return false; }
}
// isPaid: Правда для разработчика или если PAID_KEY (yurec-license) равен 1.
function isPaid() {
  try {
    if (localStorage.getItem(DEV_KEY) === "1") return true;
    return localStorage.getItem(PAID_KEY) === "1";
  } catch (e) { return false; }
}
// hideRubOn: Прятать рублёвые цены: только у разработчика и при yurec-hide-rub = 1.
function hideRubOn() {
  try { return isDev() && localStorage.getItem("yurec-hide-rub") === "1"; } catch (e) { return false; }
}
// setHideRub: Пишет yurec-hide-rub. Флаг виден лишь пока isDev.
function setHideRub(on) {
  try { localStorage.setItem("yurec-hide-rub", on ? "1" : "0"); } catch (e) {}
}
var ADMIN_SHOW_KEY = "yurec-admin-show";
var adminTapN = 0;
var adminTapAt = 0;
var verNote = "";
// adminShown: Админка уже открыта: ADMIN_SHOW_KEY (yurec-admin-show) равен 1.
function adminShown() {
  try { return localStorage.getItem(ADMIN_SHOW_KEY) === "1"; } catch (e) { return false; }
}
// bumpAdminTap: Семь нажатий версии за 2 секунды открывают админку и шлют yurec-matrix. Зовут onVersionTap.
function bumpAdminTap() {
  if (adminShown()) return "Не нужно. Админка уже открыта.";
  var now = Date.now();
  if (now - adminTapAt > 2000) adminTapN = 0;
  adminTapAt = now;
  adminTapN += 1;
  var left = 7 - adminTapN;
  if (left <= 0) {
    adminTapN = 0;
    try { localStorage.setItem(ADMIN_SHOW_KEY, "1"); } catch (e) {}
    try { window.dispatchEvent(new Event("yurec-matrix")); } catch (e2) {}
    return "Админка открыта.";
  }
  if (left < 5) return left === 1 ? "Ещё один шаг до админки." : "Ещё " + left + " шага до админки.";
  return "";
}
// hideAdmin: Стирает ADMIN_SHOW_KEY и шлёт yurec-rain. Счётчик тапов обнуляется.
function hideAdmin() {
  try { localStorage.removeItem(ADMIN_SHOW_KEY); } catch (e) {}
  adminTapN = 0;
  adminTapAt = 0;
  verNote = "";
  try { window.dispatchEvent(new Event("yurec-rain")); } catch (e2) {}
}
// onVersionTap: Тап по версии на «О приложении»: bumpAdminTap, тост и paint.
function onVersionTap() {
  var line = bumpAdminTap();
  if (!line) return;
  verNote = line;
  try { if (window.YurecNative && window.YurecNative.toast) window.YurecNative.toast(line); } catch (e) {}
  paint();
}
// yardToast: Короткий текст в adminNote и нативный toast, если он есть.
function yardToast(text) {
  adminNote = text;
  try { if (window.YurecNative && window.YurecNative.toast) window.YurecNative.toast(text); } catch (e) {}
}
// devGate: Вход в режим разработчика: isDev идёт по пути, оплаченный видит тост, остальные — openDevModal.
function devGate(go) {
  if (isDev()) { adminNote = ""; go(); return; }
  if (isPaid()) { yardToast("Эта функция предназначена для разработчика."); paint(); return; }
  openDevModal();
}
// tryUnlock: Ключ: сначала dev через unlockDeveloper, иначе PAID_KEY. Ложный ключ — false.
function tryUnlock(v) {
  var s = String(v == null ? "" : v).replace(/^\s+|\s+$/g, "");
  if (window.YurecGate && window.YurecGate.dev(s)) return unlockDeveloper(s);
  if (!(window.YurecGate && window.YurecGate.paid(s))) return false;
  try { localStorage.setItem(PAID_KEY, "1"); } catch (e) {}
  try { noteAchRedo("relic"); } catch (e2) {}
  return true;
}
// unlockDeveloper: Пишет DEV_KEY и PAID_KEY, если YurecGate.dev узнал ключ. Зовут модалки.
function unlockDeveloper(v) {
  var s = String(v == null ? "" : v).replace(/^\s+|\s+$/g, "");
  if (!(window.YurecGate && window.YurecGate.dev(s))) return false;
  try {
    localStorage.setItem(DEV_KEY, "1");
    localStorage.setItem(PAID_KEY, "1");
  } catch (e) {}
  try { noteAchRedo("relic"); } catch (e2) {}
  syncNotesDev();
  try { window.dispatchEvent(new Event("yurec-matrix")); } catch (e3) {}
  return true;
}
// lockPaid: Снимает PAID_KEY, yurec-celebrate и DEV_KEY, затем syncNotesDev. Доступ закрыт.
function lockPaid() {
  try {
    localStorage.removeItem(PAID_KEY);
    localStorage.removeItem("yurec-celebrate");
    localStorage.removeItem(DEV_KEY);
  } catch (e) {}
  syncNotesDev();
}
// readAppIcon: Иконка лаунчера из ICON_KEY: horror или comedy.
function readAppIcon() {
  try { return localStorage.getItem(ICON_KEY) === "horror" ? "horror" : "comedy"; } catch (e) { return "comedy"; }
}
// readAppName: Имя из NAME_KEY: saga, arthouse или короткое по умолчанию.
function readAppName() {
  try {
    var n = localStorage.getItem(NAME_KEY);
    if (n === "saga" || n === "arthouse") return n;
  } catch (e) {}
  return "short";
}
// appNameLabel: Человеческая подпись имени: сага, артхаус или просто «Жизнь Юрца».
function appNameLabel(id) {
  if (id === "saga") return "Жизнь Юрца: Комедийная сага";
  if (id === "arthouse") return "Жизнь Юрца: Артхаусный хоррор";
  return "Жизнь Юрца";
}
// pushLauncher: Ставит document.title и зовёт YurecNative.setLauncher. Иконку и имя берёт как есть.
function pushLauncher(icon, name) {
  try { document.title = appNameLabel(name); } catch (e) {}
  try {
    if (window.YurecNative && typeof window.YurecNative.setLauncher === "function") {
      window.YurecNative.setLauncher(icon, name);
    } else if (window.YurecNative && typeof window.YurecNative.setAppIcon === "function") {
      window.YurecNative.setAppIcon(icon);
    }
  } catch (e) {}
}
// setAppIcon: Пишет ICON_KEY и сразу pushLauncher. Потом достижения.
function setAppIcon(id) {
  var v = id === "horror" ? "horror" : "comedy";
  try { localStorage.setItem(ICON_KEY, v); } catch (e) {}
  pushLauncher(v, readAppName());
  try { evaluateAchievements(); } catch (e2) {}
  if (v === "horror") { try { noteAchRedo("rehorror"); } catch (e3) {} }
}
// setAppName: Пишет NAME_KEY (short, saga, arthouse) и pushLauncher.
function setAppName(id) {
  var v = (id === "saga" || id === "arthouse") ? id : "short";
  try { localStorage.setItem(NAME_KEY, v); } catch (e) {}
  pushLauncher(readAppIcon(), v);
}
// applyStoredIcon: При старте отдаёт нативу иконку, имя, интервалы виджетов и карточку цитаты.
function applyStoredIcon() {
  pushLauncher(readAppIcon(), readAppName());
  try {
    if (window.YurecNative && typeof window.YurecNative.setWidgetInterval === "function") {
      window.YurecNative.setWidgetInterval(readWidgetHours());
    }
    if (window.YurecNative && typeof window.YurecNative.setWidgetCard === "function") {
      window.YurecNative.setWidgetCard(widgetCardOn());
    }
    if (window.YurecNative && typeof window.YurecNative.setHeroInterval === "function") {
      window.YurecNative.setHeroInterval(readHeroHours());
    }
    syncNotesDev();
  } catch (e) {}
}
// readWidgetHours: Интервал виджета цитат из WIDGET_KEY: 1, 6, 12 или 24 часа.
function readWidgetHours() {
  try {
    var n = Number(localStorage.getItem(WIDGET_KEY) || "24");
    if (n === 1 || n === 6 || n === 12 || n === 24) return n;
  } catch (e) {}
  return 24;
}
// setWidgetHours: Пишет WIDGET_KEY и YurecNative.setWidgetInterval.
function setWidgetHours(h) {
  if (h !== 1 && h !== 6 && h !== 12) h = 24;
  try { localStorage.setItem(WIDGET_KEY, String(h)); } catch (e) {}
  try {
    if (window.YurecNative && typeof window.YurecNative.setWidgetInterval === "function") {
      window.YurecNative.setWidgetInterval(h);
    }
  } catch (e2) {}
}
// widgetCardOn: Карточка цитаты на виджете: yurec-widget-card равен 1.
function widgetCardOn() {
  try { return localStorage.getItem("yurec-widget-card") === "1"; } catch (e) { return false; }
}
// setWidgetCard: Пишет yurec-widget-card и зовёт setWidgetCard у натива.
function setWidgetCard(on) {
  try { localStorage.setItem("yurec-widget-card", on ? "1" : "0"); } catch (e) {}
  try {
    if (window.YurecNative && typeof window.YurecNative.setWidgetCard === "function") {
      window.YurecNative.setWidgetCard(!!on);
    }
  } catch (e2) {}
}
// pinQuoteWidget: Просит натив закрепить виджет цитаты. need и old — отказ системы.
function pinQuoteWidget() {
  try {
    if (window.YurecNative && typeof window.YurecNative.pinQuoteWidget === "function") {
      var r = window.YurecNative.pinQuoteWidget();
      if (r === "need" || r === "old") return r;
      return "ok";
    }
  } catch (e) {}
  return "web";
}
// readHeroHours: Интервал виджета героя из HERO_KEY: 1, 6, 12 или 24.
function readHeroHours() {
  try {
    var n = Number(localStorage.getItem(HERO_KEY) || "24");
    if (n === 1 || n === 6 || n === 12 || n === 24) return n;
  } catch (e) {}
  return 24;
}
// setHeroHours: Пишет HERO_KEY и YurecNative.setHeroInterval.
function setHeroHours(h) {
  if (h !== 1 && h !== 6 && h !== 12) h = 24;
  try { localStorage.setItem(HERO_KEY, String(h)); } catch (e) {}
  try {
    if (window.YurecNative && typeof window.YurecNative.setHeroInterval === "function") {
      window.YurecNative.setHeroInterval(h);
    }
  } catch (e2) {}
}
// heroHourBtn: Кнопка частоты героя. Класс on, если часы совпали с readHeroHours.
function heroHourBtn(h, label) {
  var on = readHeroHours() === h;
  return '<button type="button" class="freq-btn' + (on ? " on" : "") + '" data-hero-h="' + h + '">' + label + "</button>";
}
// pinHeroWidget: Просит натив закрепить виджет героя. Ответы need и old не считает успехом.
function pinHeroWidget() {
  try {
    if (window.YurecNative && typeof window.YurecNative.pinHeroWidget === "function") {
      var r = window.YurecNative.pinHeroWidget();
      if (r === "need" || r === "old") return r;
      return "ok";
    }
  } catch (e) {}
  return "web";
}
// pinVoiceWidget: Просит натив закрепить голосовой виджет. Та же тройка ответов, что у цитаты.
function pinVoiceWidget() {
  try {
    if (window.YurecNative && typeof window.YurecNative.pinVoiceWidget === "function") {
      var r = window.YurecNative.pinVoiceWidget();
      if (r === "need" || r === "old") return r;
      return "ok";
    }
  } catch (e) {}
  return "web";
}
// brandMeta: Картинка и кикер шапки: хоррор или комедия, по readAppIcon.
function brandMeta() {
  if (readAppIcon() === "horror") return { src: "icons/horror.jpg", kicker: "Артхаусный хоррор" };
  return { src: "icons/comedy.jpg", kicker: "Комедийная сага" };
}
// showBookNav: Пункт «Закладки» в доке: BOOK_NAV_KEY равен 1. По умолчанию спрятан.
function showBookNav() {
  try { return localStorage.getItem(BOOK_NAV_KEY) === "1"; } catch (e) { return false; }
}
// setBookNav: Пишет BOOK_NAV_KEY. 1 показывает закладки в нижней панели.
function setBookNav(on) {
  try { localStorage.setItem(BOOK_NAV_KEY, on ? "1" : "0"); } catch (e) {}
}
// showCitatsNav: Пункт цитатника: CITATS_NAV_KEY равен 1. По умолчанию выключен.
function showCitatsNav() {
  try { return localStorage.getItem(CITATS_NAV_KEY) === "1"; } catch (e) { return false; }
}
// setCitatsNav: Пишет CITATS_NAV_KEY.
function setCitatsNav(on) {
  try { localStorage.setItem(CITATS_NAV_KEY, on ? "1" : "0"); } catch (e) {}
}
// showInfoNav: Пункт «Инфо»: INFO_NAV_KEY не равен 0. По умолчанию виден.
function showInfoNav() {
  try { return localStorage.getItem(INFO_NAV_KEY) !== "0"; } catch (e) { return true; }
}
// setInfoNav: Пишет INFO_NAV_KEY. 0 прячет «Инфо» из дока.
function setInfoNav(on) {
  try { localStorage.setItem(INFO_NAV_KEY, on ? "1" : "0"); } catch (e) {}
}
// showZashNav: Пункт зашкваров: ZASH_NAV_KEY не равен 0. По умолчанию виден.
function showZashNav() {
  try { return localStorage.getItem(ZASH_NAV_KEY) !== "0"; } catch (e) { return true; }
}
// setZashNav: Пишет ZASH_NAV_KEY.
function setZashNav(on) {
  try { localStorage.setItem(ZASH_NAV_KEY, on ? "1" : "0"); } catch (e) {}
}
// showAiNav: Пункт чата: AI_NAV_KEY не равен 0. По умолчанию виден.
function showAiNav() {
  try { return localStorage.getItem(AI_NAV_KEY) !== "0"; } catch (e) { return true; }
}
// setAiNav: Пишет AI_NAV_KEY.
function setAiNav(on) {
  try { localStorage.setItem(AI_NAV_KEY, on ? "1" : "0"); } catch (e) {}
}
// showAiTop: Чат липнет сверху: AI_TOP_KEY не равен 0.
function showAiTop() {
  try { return localStorage.getItem(AI_TOP_KEY) !== "0"; } catch (e) { return true; }
}
// setAiTop: Пишет AI_TOP_KEY.
function setAiTop(on) {
  try { localStorage.setItem(AI_TOP_KEY, on ? "1" : "0"); } catch (e) {}
}
// showAiKeep: Хранить переписку после выхода: AI_KEEP_KEY равен 1. Иначе только sessionStorage.
function showAiKeep() {
  try { return localStorage.getItem(AI_KEEP_KEY) === "1"; } catch (e) { return false; }
}
// setAiKeep: Включая, копирует yurec-ai-log из сессии в localStorage, если там ещё пусто. Пишет AI_KEEP_KEY.
function setAiKeep(on) {
  try {
    if (on) {
      var cur = sessionStorage.getItem("yurec-ai-log");
      if (cur && !localStorage.getItem("yurec-ai-log")) localStorage.setItem("yurec-ai-log", cur);
    }
    localStorage.setItem(AI_KEEP_KEY, on ? "1" : "0");
  } catch (e) {}
}
// chatStore: Куда писать лог чата: localStorage при showAiKeep, иначе sessionStorage.
function chatStore() {
  try { return showAiKeep() ? localStorage : sessionStorage; } catch (e) { return sessionStorage; }
}
// showScrub: Ползунок читалки: SCRUB_KEY равен 1. По умолчанию выключен.
function showScrub() {
  try { return localStorage.getItem(SCRUB_KEY) === "1"; } catch (e) { return false; }
}
// setScrub: Пишет SCRUB_KEY.
function setScrub(on) {
  try { localStorage.setItem(SCRUB_KEY, on ? "1" : "0"); } catch (e) {}
}
// showVibrate: Вибро: VIBRATE_KEY не равен 0. По умолчанию включено.
function showVibrate() {
  try { return localStorage.getItem(VIBRATE_KEY) !== "0"; } catch (e) { return true; }
}
// haptic: Короткий виброотклик на нажатие. Уважает VIBRATE_KEY.
function haptic(ms) {
  if (!showVibrate() || !navigator.vibrate) return;
  try { navigator.vibrate(ms || 12); } catch (e) {}
}
// setVibrate: Пишет VIBRATE_KEY.
function setVibrate(on) {
  try { localStorage.setItem(VIBRATE_KEY, on ? "1" : "0"); } catch (e) {}
}
// showSound: Звук: SOUND_KEY не равен 0. По умолчанию включён.
function showSound() {
  try { return localStorage.getItem(SOUND_KEY) !== "0"; } catch (e) { return true; }
}
// setSound: Пишет SOUND_KEY. Выключение отмечает достижение requiet на повтор.
function setSound(on) {
  try { localStorage.setItem(SOUND_KEY, on ? "1" : "0"); } catch (e) {}
  try { evaluateAchievements(); } catch (e2) {}
  if (!on) { try { noteAchRedo("requiet"); } catch (e3) {} }
}
// showKeepAwake: Не гасить экран: AWAKE_KEY не равен 0. По умолчанию включено.
function showKeepAwake() {
  try { return localStorage.getItem(AWAKE_KEY) !== "0"; } catch (e) { return true; }
}
// setKeepAwake: Пишет AWAKE_KEY и сразу applyKeepAwake.
function setKeepAwake(on) {
  try { localStorage.setItem(AWAKE_KEY, on ? "1" : "0"); } catch (e) {}
  applyKeepAwake();
}
// applyKeepAwake: Просит натив или Wake Lock, чтобы экран не гас. Снимает, если выключено.
function applyKeepAwake() {
  var on = showKeepAwake();
  try {
    if (window.YurecNative && typeof window.YurecNative.setKeepScreenOn === "function") {
      window.YurecNative.setKeepScreenOn(on);
    }
  } catch (e) {}
  try {
    if (!on) {
      if (window._yurecWake) {
        try { window._yurecWake.release(); } catch (e2) {}
        window._yurecWake = null;
      }
      return;
    }
    if (document.visibilityState !== "visible") return;
    if (!navigator.wakeLock || !navigator.wakeLock.request) return;
    navigator.wakeLock.request("screen").then(function (sent) {
      if (!showKeepAwake()) {
        try { sent.release(); } catch (e3) {}
        return;
      }
      window._yurecWake = sent;
      sent.addEventListener("release", function () {
        if (window._yurecWake === sent) window._yurecWake = null;
      });
    }).catch(function () {});
  } catch (e) {}
}
var GAME_FACTORY = ["quest", "crosswords", "av", "ark", "svoya", "yt", "sto"];
// readGameOrder: Порядок плиток игр из GAME_ORDER_KEY. Не массив — пусто, значит заводской порядок.
function readGameOrder() {
  try {
    var raw = localStorage.getItem(GAME_ORDER_KEY);
    var parsed = raw ? JSON.parse(raw) : null;
    if (Array.isArray(parsed)) return parsed.filter(function (x) { return typeof x === "string"; });
  } catch (e) {}
  return [];
}
// orderedGameIds: Список id игр: сохранённый порядок, затем недостающие из GAME_FACTORY.
function orderedGameIds() {
  var saved = readGameOrder();
  var seen = {};
  var out = [];
  var i, id;
  for (i = 0; i < saved.length; i++) {
    id = saved[i];
    if (GAME_FACTORY.indexOf(id) >= 0 && !seen[id]) { out.push(id); seen[id] = 1; }
  }
  for (i = 0; i < GAME_FACTORY.length; i++) {
    id = GAME_FACTORY[i];
    if (!seen[id]) out.push(id);
  }
  return out;
}
// setGameOrder: Пишет новый порядок в GAME_ORDER_KEY. Пустой или заводской ключ стирает.
function setGameOrder(ids) {
  var next = orderedGameIds();
  if (ids && ids.length) {
    var seen = {};
    next = [];
    var i, id;
    for (i = 0; i < ids.length; i++) {
      id = ids[i];
      if (GAME_FACTORY.indexOf(id) >= 0 && !seen[id]) { next.push(id); seen[id] = 1; }
    }
    for (i = 0; i < GAME_FACTORY.length; i++) {
      id = GAME_FACTORY[i];
      if (!seen[id]) next.push(id);
    }
  }
  var same = next.length === GAME_FACTORY.length;
  for (var j = 0; j < next.length; j++) if (next[j] !== GAME_FACTORY[j]) same = false;
  try {
    if (same) localStorage.removeItem(GAME_ORDER_KEY);
    else localStorage.setItem(GAME_ORDER_KEY, JSON.stringify(next));
  } catch (e) {}
}
// resetGameOrder: Удаляет GAME_ORDER_KEY. Плитки возвращаются к GAME_FACTORY.
function resetGameOrder() {
  try { localStorage.removeItem(GAME_ORDER_KEY); } catch (e) {}
}
// hasCustomGameOrder: Правда, если текущий порядок хоть в одном месте не совпал с GAME_FACTORY.
function hasCustomGameOrder() {
  var ids = orderedGameIds();
  for (var i = 0; i < GAME_FACTORY.length; i++) if (ids[i] !== GAME_FACTORY[i]) return true;
  return false;
}
// readTheme: Тема из THEME_KEY. Старый PAPER_KEY = 1 читается как light. Иначе dark.
function readTheme() {
  try {
    var v = localStorage.getItem(THEME_KEY);
    if (v === "light" || v === "dark" || v === "black" || v === "sepia" || v === "negative" || v === "eink" || v === "system") return v;
    if (localStorage.getItem(PAPER_KEY) === "1") return "light";
  } catch (e) {}
  return "dark";
}
// resolveTheme: system смотрит prefers-color-scheme. Остальные имена отдаёт как есть.
function resolveTheme(choice) {
  choice = choice || readTheme();
  if (choice === "system") {
    try {
      return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
    } catch (e) { return "dark"; }
  }
  return choice;
}
// applyTheme: Ставит html[data-theme] и colorScheme. Светлая, негатив и eink — светлая схема.
function applyTheme(choice) {
  var resolved = resolveTheme(choice);
  var root = document.documentElement;
  root.setAttribute("data-theme", resolved);
  try { root.style.colorScheme = (resolved === "light" || resolved === "negative" || resolved === "eink") ? "light" : "dark"; } catch (e) {}
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    var color = resolved === "light" ? "#e7dfd0" : resolved === "black" ? "#000000" : resolved === "sepia" ? "#2a1d14" : resolved === "negative" ? "#f4f4f3" : resolved === "eink" ? "#f7f4ec" : "#0b0b0c";
    meta.setAttribute("content", color);
  }
}
// setTheme: Пишет THEME_KEY, красит экран и отмечает достижение. Чёрная тема ещё и reblack.
function setTheme(next) {
  try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
  applyTheme(next);
  try { noteAchFlag("theme"); } catch (e2) {}
  if (next === "black") { try { noteAchRedo("reblack"); } catch (e3) {} }
}
// cycleTheme: Короткий переключатель: светлая становится тёмной и наоборот. Зовут шапку.
function cycleTheme() {
  setTheme(resolveTheme() === "light" ? "dark" : "light");
}
// deviceInfoLine: Первая строка паспорта устройства. Если натива нет — «браузер».
function deviceInfoLine() {
  return (deviceInfoBlock().split("\n")[0] || "браузер");
}
// deviceInfoBlock: Многострочный паспорт для бага: натив, экран, тема, лицензия yurec-license и yurec-dev.
function deviceInfoBlock() {
  var lines = [];
  try {
    if (window.YurecNative && typeof window.YurecNative.deviceInfo === "function") {
      var s = window.YurecNative.deviceInfo();
      if (s) {
        var nativeLines = String(s).split(/\n+/);
        for (var i = 0; i < nativeLines.length; i++) if (nativeLines[i]) lines.push(nativeLines[i]);
      }
    }
  } catch (e) {}
  try {
    var n = navigator;
    var ua = n.userAgent || "";
    var hasUa = false;
    for (var u = 0; u < lines.length; u++) if (lines[u].indexOf("UA:") === 0 || lines[u].indexOf("Браузер:") === 0) hasUa = true;
    if (!hasUa && ua) lines.push("UA: " + ua);
    if (n.platform) lines.push("Платформа: " + n.platform);
    if (n.language) lines.push("Язык: " + n.language + (n.languages ? " (" + Array.prototype.join.call(n.languages, ", ") + ")" : ""));
    if (typeof n.hardwareConcurrency === "number") lines.push("Потоки CPU: " + n.hardwareConcurrency);
    if (typeof n.deviceMemory === "number") lines.push("ОЗУ (оценка): " + n.deviceMemory + " ГБ");
    if (n.connection) {
      var c = n.connection;
      var bits = [];
      if (c.effectiveType) bits.push(c.effectiveType);
      if (c.downlink) bits.push(c.downlink + " Мбит/с");
      if (c.rtt) bits.push("rtt " + c.rtt + " мс");
      if (bits.length) lines.push("Сеть: " + bits.join(" · "));
    }
    lines.push("Онлайн: " + (n.onLine ? "да" : "нет"));
    var sc = window.screen;
    lines.push("Экран JS: " + sc.width + "×" + sc.height + " · окно " + window.innerWidth + "×" + window.innerHeight + " · dpr " + (window.devicePixelRatio || 1));
    if (window.visualViewport) {
      lines.push("visualViewport: " + Math.round(window.visualViewport.width) + "×" + Math.round(window.visualViewport.height));
    }
    lines.push("Касания: " + (n.maxTouchPoints || 0));
    try { lines.push("Пояс: " + Intl.DateTimeFormat().resolvedOptions().timeZone); } catch (tz) {}
    var theme = document.documentElement.getAttribute("data-theme") || "";
    var wide = document.documentElement.getAttribute("data-wide") || "";
    if (theme) lines.push("Тема: " + theme);
    if (wide) lines.push("Широкий экран: " + (wide === "1" ? "да" : "нет"));
    try {
      var paid = localStorage.getItem("yurec-license");
      var dev = localStorage.getItem("yurec-dev");
      lines.push("Лицензия: " + (dev === "1" ? "разработчик" : paid ? "есть" : "нет"));
    } catch (lic) {}
  } catch (e2) {}
  if (!lines.length) return "браузер";
  var seen = {};
  var out = [];
  for (var k = 0; k < lines.length; k++) {
    if (seen[lines[k]]) continue;
    seen[lines[k]] = 1;
    out.push(lines[k]);
  }
  return out.join("\n");
}
// buildBugBody: Текст письма о баге: жалоба, версия APP и deviceInfoBlock. Ссылку не открывает.
function buildBugBody(text) {
  var ver = (APP && APP.version) ? APP.version : "1.50.4";
  return "Баг в «Жизнь Юрца»\n\n" + String(text || "").replace(/^\s+|\s+$/g, "") +
    "\n\n— — —\n" +
    (ver ? "Версия: " + ver + "\n" : "") +
    deviceInfoBlock() +
    "\n\n(Если есть скриншот или запись экрана — прикрепите к письму или пришлите следом в Telegram.)";
}
// readSlugs: Прочитанные slug из READ_KEY. Битый JSON — пустой список.
function readSlugs() {
  try {
    var raw = JSON.parse(localStorage.getItem(READ_KEY) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch (e) { return []; }
}
// readSkip: Slug, которые нельзя пометить сами собой: READ_SKIP.
function readSkip() {
  try {
    var raw = JSON.parse(localStorage.getItem(READ_SKIP) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch (e) { return []; }
}
// isRead: Рассказ уже в READ_KEY. Зовут плашка «прочитано».
function isRead(slug) {
  return readSlugs().indexOf(slug) !== -1;
}
// canAutoMark: Автопометка разрешена, если slug нет в READ_SKIP.
function canAutoMark(slug) {
  return readSkip().indexOf(slug) === -1;
}
// markRead: Кладёт slug в начало READ_KEY и убирает из READ_SKIP. Без force уважает canAutoMark.
function markRead(slug, force) {
  if (!slug) return;
  if (!force && !canAutoMark(slug)) return;
  var list = readSlugs();
  if (list.indexOf(slug) === -1) list.unshift(slug);
  var skip = readSkip().filter(function (s) { return s !== slug; });
  try {
    localStorage.setItem(READ_KEY, JSON.stringify(list));
    localStorage.setItem(READ_SKIP, JSON.stringify(skip));
  } catch (e) {}
  try { noteAchSeen(slug); } catch (eSeen) {}
}
// unmarkRead: Убирает slug из READ_KEY и запрещает автопометку через READ_SKIP.
function unmarkRead(slug) {
  if (!slug) return;
  var list = readSlugs().filter(function (s) { return s !== slug; });
  var skip = readSkip();
  if (skip.indexOf(slug) === -1) skip.unshift(slug);
  try {
    localStorage.setItem(READ_KEY, JSON.stringify(list));
    localStorage.setItem(READ_SKIP, JSON.stringify(skip));
  } catch (e) {}
}
// toggleRead: isRead решает: снять или поставить отметку. Зовут плашка и читалка.
function toggleRead(slug) {
  if (isRead(slug)) unmarkRead(slug);
  else markRead(slug, true);
}
// clearAllRead: Обнуляет READ_KEY и READ_SKIP. Кнопка «забыть прочитанное» в настройках.
function clearAllRead() {
  try {
    localStorage.setItem(READ_KEY, "[]");
    localStorage.setItem(READ_SKIP, "[]");
  } catch (e) {}
}
// readCount: Сколько slug в READ_KEY. Для счётчика в настройках.
function readCount() {
  return readSlugs().length;
}
// formatSpan: Миллисекунды в «N сек» или «M мин S сек». Зовут вкус кроссворда и квеста.
function formatSpan(ms) {
  var sec = Math.max(0, Math.round(ms / 1000));
  if (sec < 60) return sec + " сек";
  var m = Math.floor(sec / 60);
  var s = sec % 60;
  if (s === 0) return m + " мин";
  return m + " мин " + s + " сек";
}
// rankByMs: Звание по минутам: пороги 1, 3, 5 и дальше. Имена передают снаружи.
function rankByMs(ms, names) {
  var min = ms / 60000;
  if (min < 1) return names[0];
  if (min < 3) return names[1];
  if (min < 5) return names[2];
  if (min < 7) return names[3];
  return names[4];
}
// crosswordFlavor: Фраза после кроссворда: звание и хвост. Время берёт из таймера.
function crosswordFlavor(ms) {
  var rank = rankByMs(ms, ["читер", "читатель", "задрот", "зануда", "алкаш"]);
  var tail = {
    "читер": "Гоша даже клюв не успел открыть.",
    "читатель": "Газету «Вечерний Шотман» вы, видимо, всё-таки читаете.",
    "задрот": "Сетка стала личной обидой. Уважаем.",
    "зануда": "Золотое слово уже стыдилось за вас.",
    "алкаш": "Пока вы думали, Юрец успел сбегать в ларёк дважды."
  };
  return "На этот раз вы потратили " + formatSpan(ms) + " на разгадывание кроссворда! Звание: " + rank + ". " + tail[rank];
}
// questFlavor: Фраза после квеста. Пороги те же, звания другие: от ясновидца до вытрезвителя.
function questFlavor(ms) {
  var rank = rankByMs(ms, ["ясновидец", "гуляка", "сменщик", "вахтёр", "пациент вытрезвителя"]);
  var tail = {
    "ясновидец": "Юрец орёт, что вы подглядывали в сценарий.",
    "гуляка": "Двор пройден без лишней драмы. Почти.",
    "сменщик": "Как смена в «Олимпике», только без линолеума.",
    "вахтёр": "Сидели долго, чай остыл, концовка всё равно та же.",
    "пациент вытрезвителя": "Маршрут потерялся между шагом и рюмкой."
  };
  return "Этот заход занял " + formatSpan(ms) + ". Звание: " + rank + ". " + tail[rank];
}
// cwStartKey: Ключ старта таймера кроссворда: yurec-cw-t: плюс id.
function cwStartKey(id) { return "yurec-cw-t:" + id; }
// cwLastKey: Ключ лучшего или последнего времени кроссворда: yurec-cw-last: плюс id.
function cwLastKey(id) { return "yurec-cw-last:" + id; }
// qStartKey: Ключ старта таймера квеста: yurec-quest-t: плюс id.
function qStartKey(id) { return "yurec-quest-t:" + id; }
// qLastKey: Ключ времени квеста: yurec-quest-last: плюс id.
function qLastKey(id) { return "yurec-quest-last:" + id; }
// readTimer: Число из localStorage по ключу. Пустое и нечисло — null.
function readTimer(key) {
  try {
    var n = Number(localStorage.getItem(key) || "");
    return isFinite(n) && n > 0 ? n : null;
  } catch (e) { return null; }
}
// writeTimer: Пишет число таймера строкой. Ключ передают снаружи.
function writeTimer(key, n) {
  try { localStorage.setItem(key, String(n)); } catch (e) {}
}
// dropTimer: Удаляет ключ таймера. Зовут сброс кроссворда и квеста.
function dropTimer(key) {
  try { localStorage.removeItem(key); } catch (e) {}
}
// startCwTimer: Ставит старт, если его ещё нет или просят restart. Ключ cwStartKey.
function startCwTimer(id, restart) {
  if (restart || readTimer(cwStartKey(id)) == null) writeTimer(cwStartKey(id), Date.now());
}
// finishCwTimer: Считает миллисекунды, пишет cwLastKey и снимает старт. Нет старта — берёт прошлое.
function finishCwTimer(id) {
  var start = readTimer(cwStartKey(id));
  var ms = start ? Math.max(0, Date.now() - start) : readTimer(cwLastKey(id));
  if (ms == null) return null;
  writeTimer(cwLastKey(id), ms);
  dropTimer(cwStartKey(id));
  return ms;
}
// readCwLast: Последнее время кроссворда через readTimer(cwLastKey).
function readCwLast(id) { return readTimer(cwLastKey(id)); }
// clearCwTimer: Стирает старт и финиш таймера кроссворда.
function clearCwTimer(id) { dropTimer(cwStartKey(id)); dropTimer(cwLastKey(id)); }
// startQuestTimer: Ставит старт квеста в qStartKey. Повтор без restart не затирает.
function startQuestTimer(id, restart) {
  if (restart || readTimer(qStartKey(id)) == null) writeTimer(qStartKey(id), Date.now());
}
// finishQuestTimer: Фиксирует время квеста в qLastKey и снимает старт.
function finishQuestTimer(id) {
  var start = readTimer(qStartKey(id));
  var ms = start ? Math.max(0, Date.now() - start) : readTimer(qLastKey(id));
  if (ms == null) return null;
  writeTimer(qLastKey(id), ms);
  dropTimer(qStartKey(id));
  return ms;
}
// readQuestLast: Последнее время квеста через qLastKey.
function readQuestLast(id) { return readTimer(qLastKey(id)); }
// clearQuestTimer: Стирает оба ключа таймера квеста. Зовут doWipeLevel.
function clearQuestTimer(id) { dropTimer(qStartKey(id)); dropTimer(qLastKey(id)); }
// licenseLabel: Подпись лицензии: разработчик, приобретена или отсутствует.
function licenseLabel() {
  if (isDev()) return "Разработчик";
  if (isPaid()) return "Приобретена";
  return "Отсутствует";
}
// parseEpisodeCode: Достаёт сезон, серию, букву и тизер из кода или заголовка. Нет S/E — null.
function parseEpisodeCode(code, title) {
  var src = String(code || "") + " " + String(title || "");
  var m = src.match(/s\s*(\d+)\s*e\s*(\d+)([a-z])?/i);
  if (!m) return null;
  var teaser = /\(тизер\)|\bтизер\b/i.test(src) ? 0 : 1;
  var suffix = m[3] ? m[3].toLowerCase().charCodeAt(0) - 96 : 0;
  return { season: Number(m[1]), episode: Number(m[2]), suffix: suffix, teaser: teaser };
}
// displayEpisodeCode: Красивый код серии вроде s01e02a. Без разбора возвращает исходный code.
function displayEpisodeCode(code, title) {
  var k = parseEpisodeCode(code, title);
  if (!k) return code || "";
  var letter = k.suffix ? String.fromCharCode(96 + k.suffix) : "";
  var s = String(k.season);
  var e = String(k.episode);
  if (s.length < 2) s = "0" + s;
  if (e.length < 2) e = "0" + e;
  return "s" + s + "e" + e + letter;
}
// episodeRank: Число для сортировки серий: сезон, серия, суффикс, тизер. Не серия — null.
function episodeRank(code, title) {
  var k = parseEpisodeCode(code, title);
  if (!k) return null;
  return k.season * 1000000 + k.episode * 1000 + k.suffix * 10 + k.teaser;
}
// isEpisodeItem: Это серия, если kind не чужой и episodeRank разобрал код.
function isEpisodeItem(item) {
  if (item.kind && item.kind !== "episode") return false;
  return episodeRank(item.code, item.title) != null;
}
// alphaTitle: Заголовок без префикса SxEy, для алфавитной сортировки.
function alphaTitle(item) {
  return String(item.title || "").replace(/s\s*\d+\s*e\s*\d+[a-z]?\s*[—\-:.]?\s*/i, "").replace(/^\s+|\s+$/g, "");
}
// applyOrder: Сортирует ленту: az, za, новые или старые. Серии идут своим рангом, остальное по дате.
function applyOrder(list, mode) {
  var copy = list.slice();
  var i, d;
  if (mode === "az" || mode === "za") {
    copy.sort(function (a, b) {
      var t = alphaTitle(a).localeCompare(alphaTitle(b), "ru");
      return mode === "za" ? -t : t;
    });
    return copy;
  }
  var newest = mode === "new";
  var episodes = [];
  var others = [];
  for (i = 0; i < copy.length; i++) {
    if (isEpisodeItem(copy[i])) episodes.push(copy[i]);
    else others.push(copy[i]);
  }
  // byDateTitle: Внутри applyOrder: сначала дата, потом заголовок по-русски. rev переворачивает дату.
  function byDateTitle(a, b, rev) {
    d = String(a.date || "").localeCompare(String(b.date || ""));
    if (d) return rev ? -d : d;
    return String(a.title || "").localeCompare(String(b.title || ""), "ru");
  }
  if (!others.length) {
    copy.sort(function (a, b) {
      var ra = episodeRank(a.code, a.title);
      var rb = episodeRank(b.code, b.title);
      if (ra != null && rb != null && ra !== rb) return newest ? rb - ra : ra - rb;
      return byDateTitle(a, b, newest);
    });
    return copy;
  }
  if (!episodes.length) {
    copy.sort(function (a, b) { return byDateTitle(a, b, newest); });
    return copy;
  }
  episodes.sort(function (a, b) {
    return (episodeRank(a.code, a.title) || 0) - (episodeRank(b.code, b.title) || 0);
  });
  others.sort(function (a, b) { return byDateTitle(a, b, false); });
  var result = episodes.slice();
  for (i = 0; i < others.length; i++) {
    var extra = others[i];
    var idx = result.length;
    var j;
    for (j = 0; j < result.length; j++) {
      if (isEpisodeItem(result[j]) && String(result[j].date || "") > String(extra.date || "")) {
        idx = j;
        break;
      }
    }
    result.splice(idx, 0, extra);
  }
  return newest ? result.reverse() : result;
}
// channelForCat: Куда вести «на канал»: видео на YouTube, шорты и песни на Shorts, прочее в Telegram.
function channelForCat(id) {
  if (id === "video") return { href: YT, kind: "yt" };
  if (id === "shorts" || id === "songs") return { href: YT_SHORTS, kind: "yt" };
  return { href: TG, kind: "tg" };
}
// formatCode: Бейдж карточки: код серии или KIND_LABEL.
function formatCode(s) {
  return s.kind === "episode" ? displayEpisodeCode(s.code, s.title) : (KIND_LABEL[s.kind] || s.kind);
}
// bySlug: Рассказ из stories по slug. Нет — undefined.
function bySlug(slug) {
  return stories.find(function (s) { return s.slug === slug; });
}
// filtered: Лента дома: фильтр kind и поиск через fold, затем applyOrder по state.sort.
function filtered() {
  var q = fold(state.q).replace(/^\s+|\s+$/g, "");
  var list = stories.filter(function (s) {
    if (state.kind !== "all" && s.kind !== state.kind) return false;
    if (!q) return true;
    var blob = fold(
      [s.title, s.code, s.excerpt, s.body, (s.tags || []).join(" ")].join("\n")
    );
    return blob.indexOf(q) !== -1;
  });
  return applyOrder(list, state.sort);
}

// videoCover: Путь обложки ролика: thumb, кадр серии или пусто у фото.
function videoCover(v) {
  if (v.thumb) return String(v.thumb).replace(/^\//, "").replace(/\?.*$/, "");
  if (v.mediaType === "image") return "";
  if (v.kind === "episode" && v.code) {
    var t = String(v.title || "");
    if (t.indexOf("тизер") !== -1) return "thumbs/" + v.code + "-teaser.jpg";
    return "thumbs/" + v.code + ".jpg";
  }
  if (v.storySlug) return "thumbs/" + v.storySlug + ".jpg";
  return "";
}
// ytRemoteThumb: Запасной кадр YouTube: i.ytimg.com hqdefault.
function ytRemoteThumb(id) {
  return "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg";
}
// coverLast: Последний запас обложки: баннер песни или серии из BANNER.
function coverLast(kind) {
  if (kind === "song") return BANNER.song;
  return BANNER.episode;
}
// yurecCoverErr: Если картинка не встала, шагает на data-fb, потом на data-last. Дальше сдаётся.
function yurecCoverErr(img) {
  if (!img) return;
  var step = img.getAttribute("data-cover-step") || "0";
  if (step === "0") {
    var fb = img.getAttribute("data-fb");
    if (fb) {
      img.setAttribute("data-cover-step", "1");
      img.src = fb;
      img.setAttribute("data-zoom", fb);
      return;
    }
  }
  img.setAttribute("data-cover-step", "2");
  img.onerror = null;
  var last = img.getAttribute("data-last");
  if (last) {
    img.src = last;
    img.setAttribute("data-zoom", last);
  }
}
// coverImgHtml: Тег img с цепочкой запасных src. Ошибку ловит yurecCoverErr.
function coverImgHtml(v, cls) {
  var src = videoCover(v);
  if (!src) return "";
  var fb = v.id && v.mediaType !== "image" ? ytRemoteThumb(v.id) : "";
  var last = coverLast(v.kind);
  var html = '<img src="' + esc(src) + '" alt="" referrerpolicy="no-referrer" decoding="async" data-zoom="' + esc(src) + '"';
  if (cls) html += ' class="' + cls + '"';
  if (fb) html += ' data-fb="' + esc(fb) + '"';
  html += ' data-last="' + esc(last) + '" onerror="yurecCoverErr(this)" />';
  return html;
}

// formatRuDate: ISO-дата в ДД.ММ.ГГГГ. Кривой строке отдаёт как есть.
function formatRuDate(iso) {
  var p = String(iso || "").split("-");
  if (p.length < 3) return iso || "";
  return p[2] + "." + p[1] + "." + p[0];
}
// pressTitle: «Выпуск №N от даты» и заголовок, если он есть.
function pressTitle(issue) {
  var base = "Выпуск №" + issue.number + " от " + formatRuDate(issue.date);
  return issue.headline ? base + " — " + issue.headline : base;
}
// sortLabel: Подпись кнопки сортировки: новые, А-Я, Я-А или старые.
function sortLabel() {
  if (state.sort === "new") return "↑ Новые";
  if (state.sort === "az") return "А↓Я";
  if (state.sort === "za") return "Я↑А";
  return "↓ Старые";
}
// cycleSort: Крутит state.sort old→new→az→za и пишет SORT_KEY.
function cycleSort() {
  var order = ["old", "new", "az", "za"];
  var i = order.indexOf(state.sort);
  state.sort = order[(i + 1) % order.length];
  try { localStorage.setItem(SORT_KEY, state.sort); } catch (e) {}
}

// iconSun: SVG солнца для светлой темы в шапке.
function iconSun() {
  return '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
}
// iconMoon: SVG луны для тёмной темы.
function iconMoon() {
  return '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 14.5A8.5 8.5 0 1 1 9.5 3 7 7 0 0 0 21 14.5z"/></svg>';
}
// iconGear: SVG шестерёнки. Идёт в шапку настроек.
function iconGear() {
  return '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';
}
// iconSpark: SVG искры. Мелкий знак в оболочке.
function iconSpark() {
  return '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/><path d="M20 2v4"/><path d="M22 4h-4"/><circle cx="4" cy="20" r="2"/></svg>';
}
// iconBook: SVG закладки: залитая, если on, иначе контур.
function iconBook(on) {
  if (on) {
    return '<svg class="i" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/></svg>';
  }
  return '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/></svg>';
}
// navIco: Обёртка svg для иконки дока. path передают снаружи.
function navIco(inner) {
  return '<span class="navico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + inner + "</svg></span>";
}

// readPillHtml: Кнопка «прочитано» или «не прочитано» с data-read-toggle.
function readPillHtml(slug) {
  var read = isRead(slug);
  return '<button type="button" class="read-pill' + (read ? "" : " off") + '" data-read-toggle="' + esc(slug) + '">' +
    (read ? "прочитано" : "не прочитано") + "</button>";
}
// card: Карточка рассказа: бейдж, плашка прочтения, дата. Ссылка на #/story/.
function card(s) {
  return '<a class="card" href="#/story/' + esc(s.slug) + '">' +
    '<div class="meta"><span class="meta-left"><span class="badge' + (s.kind === "episode" ? " ep" : "") + '">' + esc(formatCode(s)) + "</span>" +
    readPillHtml(s.slug) +
    "</span><span>" +
    s.minutes + " мин" + (s.youtubeId ? (s.kind === "song" ? " · музыка" : " · видео") : "") + "</span></div>" +
    "<h2>" + esc(s.title) + "</h2>" +
    '<p class="excerpt">' + esc(s.excerpt) + "</p>" +
    (s.kind === "sms" && s.youtubeId ? '<img class="card-cover" src="thumbs/' + esc(s.slug) + '.jpg" alt="" />' : "") +
    "</a>";
}

// shell: Каркас экрана: шапка, низ и вкладки. Что видно в доке, решают show*Nav.
function shell(inner, active, mediaCat, flags) {
  flags = flags || {};
  // onNav: Внутри shell: класс on у пункта дока, если id совпал с active.
  function onNav(id) { return active === id ? "on" : ""; }
  // onMedia: Внутри shell: класс on у подвкладки медиа, если id совпал с mediaCat.
  function onMedia(id) { return mediaCat === id ? "on" : ""; }
  var isMedia = active === "videos";
  var sub = "";
  var showMediaBar = true;
  try { showMediaBar = localStorage.getItem("yurec-media-bar") !== "0"; } catch (e) {}
  if (isMedia && showMediaBar) {
    sub = '<nav class="subnav" aria-label="Разделы медиа">' +
      '<a href="#/videos/video" class="' + onMedia("video") + '" aria-label="Видео">' +
        navIco('<rect x="2" y="2" width="20" height="20" rx="2.5"/><path d="M7 2v20M17 2v20M2 7h5M2 12h20M2 17h5M17 7h5M17 17h5"/>') +
        "<span>Видео</span></a>" +
      '<a href="#/videos/shorts" class="' + onMedia("shorts") + '" aria-label="Shorts">' +
        navIco('<rect x="7" y="2" width="10" height="20" rx="2"/>') +
        "<span>Shorts</span></a>" +
      '<a href="#/videos/songs" class="' + onMedia("songs") + '" aria-label="Песни">' +
        navIco('<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>') +
        "<span>Песни</span></a>" +
      '<a href="#/videos/cards" class="' + onMedia("cards") + '" aria-label="Открытки">' +
        navIco('<path d="M4 4h16v16H4z"/><path d="M4 8h16"/><circle cx="8" cy="12" r="1.5"/>') +
        "<span>Открытки</span></a>" +
      '<a href="#/videos/press" class="' + onMedia("press") + '" aria-label="Газета">' +
        navIco('<path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M18 14h-8M15 18h-5M10 6h8v4h-8V6Z"/>') +
        "<span>Газета</span></a>" +
      '<a href="#/videos/call" class="' + onMedia("call") + '" aria-label="Звонки">' +
        navIco('<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/>') +
        "<span>Звонки</span></a>" +
      '<a href="#/videos/other" class="' + onMedia("other") + '" aria-label="Другое">' +
        navIco('<rect x="3" y="5" width="14" height="14" rx="2"/><circle cx="9.5" cy="10.5" r="1.5"/><path d="m21 15-5-5-3 3-4-4"/><path d="M21 11v8a2 2 0 0 1-2 2H7"/>') +
        "<span>Другое</span></a>" +
      "</nav>";
  }
  var light = resolveTheme() === "light";
  var booksOn = showBookNav();
  var citatsOn = showCitatsNav();
  var infoOn = showInfoNav();
  var zashOn = showZashNav();
  var aiOn = showAiNav();
  var nNav = 4 + (citatsOn ? 1 : 0) + (aiOn ? 1 : 0) + (booksOn ? 1 : 0) + (zashOn ? 1 : 0) + (infoOn ? 1 : 0);
  var navMod = nNav >= 9 ? " nav-9" : nNav >= 8 ? " nav-8" : nNav >= 7 ? " nav-7" : nNav === 6 ? "" : nNav === 5 ? " nav-5" : " nav-4";
  var brand = brandMeta();
  var header = '<header class="top">' +
      '<button type="button" class="brandbtn" data-tour="brand" data-zoom="' + brand.src + '" aria-label="Открыть баннер">' +
        '<img src="' + brand.src + '" alt="" />' +
        '<div><div class="kicker">' + brand.kicker + '</div><div class="brand">Жизнь Юрца</div></div>' +
      "</button>" +
      '<div class="top-actions">' +
        (hideRubOn() ? "" : (isPaid()
          ? '<span class="iconbtn is-off" aria-disabled="true" title="Лицензия уже есть"><span class="rub">₽</span></span>'
          : '<a class="iconbtn" href="#/donate" aria-label="Лицензия"><span class="rub">₽</span></a>')) +
        (showAiTop() ? '<a class="iconbtn" href="#/chat" aria-label="Юрец AI">' + iconSpark() + "</a>" : "") +
        '<button type="button" class="iconbtn" id="theme-btn" aria-label="Тема оформления">' + (light ? iconMoon() : iconSun()) + "</button>" +
        '<a class="iconbtn" href="#/settings" data-tour="settings" aria-label="Настройки">' + iconGear() + "</a>" +
      "</div></header>";
  var nav = '<nav class="nav' + navMod + '">' +
    '<a href="#/" data-tour="nav:/" class="' + onNav("home") + '">' + navIco('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>') + "<span>Сборник</span></a>";
  if (citatsOn) {
    nav += '<a href="#/citats" class="' + onNav("citats") + '">' + navIco('<path d="M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z"/><path d="M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z"/>') + "<span>Цитатник</span></a>";
  }
  nav += '<a href="#/videos" data-tour="nav:/videos" class="' + onNav("videos") + '">' + navIco('<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18M8 6V4M16 6V4"/>') + "<span>Медиа</span></a>" +
    '<a href="#/game" data-tour="nav:/game" class="' + onNav("game") + '"><span class="navico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/><circle cx="7" cy="7" r=".9" fill="currentColor" stroke="none"/><circle cx="17" cy="17" r=".9" fill="currentColor" stroke="none"/></svg></span><span>Игры</span></a>';
  if (aiOn) {
    nav += '<a href="#/chat" data-tour="nav:/chat" class="' + onNav("chat") + '"><span class="navico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/><path d="M20 2v4"/><path d="M22 4h-4"/><circle cx="4" cy="20" r="2"/></svg></span><span>Юрец AI</span></a>';
  }
  nav += '<a href="#/characters" data-tour="nav:/characters" class="' + onNav("chars") + '">' + navIco('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>') + "<span>Герои</span></a>";
  if (booksOn) {
    nav += '<a href="#/saved" class="' + onNav("saved") + '">' + navIco('<path d="M19 21l-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>') + "<span>Закладки</span></a>";
  }
  if (zashOn) {
    nav += '<a href="#/zashkvary" data-tour="nav:/zashkvary" class="' + onNav("zash") + '">' + navIco('<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>') + "<span>Зашквары</span></a>";
  }
  if (infoOn) {
    nav += '<a href="#/about" class="' + onNav("about") + '">' + navIco('<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>') + "<span>Инфо</span></a>";
  }
  nav += "</nav>";
  var hideDock = !!flags.hideDock;
  return '<div class="app' + (isMedia ? " media" : "") + (active === "chat" ? " chat" : "") + (hideDock ? " av-play" : "") + '">' +
    header +
    '<div class="page">' + inner + "</div>" +
    (hideDock ? "" : '<div class="dock">' + sub + nav + "</div>") +
    '<button type="button" class="totop" id="totop" aria-label="Наверх">↑</button></div>';
}

// citatOfDay: Цитата на сессию. Не повторяет yurec-citat-last и тут же его переписывает.
function citatOfDay() {
  if (!CITATS || !CITATS.length) return null;
  if (window._yurecSessionCitat) return window._yurecSessionCitat;
  var last = "";
  try { last = localStorage.getItem("yurec-citat-last") || ""; } catch (e) {}
  var pool = [], i;
  for (i = 0; i < CITATS.length; i++) if (CITATS[i].id !== last) pool.push(CITATS[i]);
  if (!pool.length) pool = CITATS;
  var pick = pool[Math.floor(Math.random() * pool.length)];
  window._yurecSessionCitat = pick;
  try { if (pick && pick.id) localStorage.setItem("yurec-citat-last", pick.id); } catch (e2) {}
  return pick;
}

var walkAt = -1;
var WALK = [
  { layer: "yard", pin: "larek", title: "Ларёк", text: "Жёлтая лампочка, окошко 24/7. Пенсионный фонд «Путинки». Юрец берёт сдачу орлом и идёт дальше.", voice: "quotes/yurec-legenda.mp3" },
  { layer: "yard", pin: "pomoyka", title: "Помойка", text: "Три бака слева. Казна двора. Гоша уже смотрит, кто что выбросил. Отсюда холодильник не закрывается.", voice: "quotes/gosha-revel.mp3" },
  { layer: "flat", pin: "fridge", title: "Трёшка", text: "Подъезд пройден. Холодильник нараспашку: капуста, кефир, империя. Можно разуваться. Можно не разуваться.", voice: "quotes/yurec-dlya-svetki.mp3" }
];
// yardHoliday: Правда в новогодние, 23 февраля и весь июль. Для приветствия двора.
function yardHoliday(d) {
  var m = d.getMonth(), day = d.getDate();
  if (m === 0 && day === 1) return true;
  if (m === 1 && day === 23) return true;
  if (m === 6) return true;
  return false;
}
// nySeason: Новый год двора. С 25 декабря по 14 января включительно, каждый год.
// Нельзя сломать: это не тема оформления. data-theme остаётся светлой, тёмной или E-ink.
function nySeason(d) {
  d = d || new Date();
  var m = d.getMonth(), day = d.getDate();
  if (m === 11 && day >= 25) return true;
  if (m === 0 && day <= 14) return true;
  return false;
}
var NY_ANY_KEY = "yurec-ny-any";
var NY_MUTE_KEY = "yurec-ny-mute";
// nyMigrate: Старый ключ yurec-ny больше не решает сезон.
// «on» переносится в «в любой день». «off» выбрасывается: праздник включается сам.
// Вне 25 декабря — 14 января принудительное выключение стирается, иначе следующий год молчал бы.
function nyMigrate() {
  try {
    var old = localStorage.getItem("yurec-ny");
    if (old === "on") localStorage.setItem(NY_ANY_KEY, "1");
    if (old) localStorage.removeItem("yurec-ny");
    if (!nySeason(new Date())) localStorage.removeItem(NY_MUTE_KEY);
  } catch (e) {}
}
// nyAny: Ручное включение вне праздников. На сам интервал не влияет.
function nyAny() {
  nyMigrate();
  try { return localStorage.getItem(NY_ANY_KEY) === "1"; } catch (e) { return false; }
}
// nyMute: Принудительно снять тему, и только пока идут праздничные дни.
function nyMute() {
  nyMigrate();
  if (!nySeason(new Date())) return false;
  try { return localStorage.getItem(NY_MUTE_KEY) === "1"; } catch (e) { return false; }
}
// nyOn: В сезон тема горит сама, если её не сняли вторым пунктом.
// Вне сезона горит только «В любой день». Напоминаний нет.
function nyOn() {
  if (nySeason(new Date())) return !nyMute();
  return nyAny();
}
// toggleNyAny: Включает или снимает ручной праздник. Медаль «Каждый день» — только вне сезона.
function toggleNyAny() {
  try { localStorage.setItem(NY_ANY_KEY, nyAny() ? "0" : "1"); } catch (e) {}
  try {
    if (localStorage.getItem(NY_ANY_KEY) === "1" && !nySeason(new Date())) noteAchFlag("nyall");
  } catch (e2) {}
  applyNy();
}
// toggleNyMute: Второй пункт. Вне сезона ничего не делает: кнопка серая.
function toggleNyMute() {
  if (!nySeason(new Date())) return;
  try { localStorage.setItem(NY_MUTE_KEY, nyMute() ? "0" : "1"); } catch (e) {}
  applyNy();
}
// nyTreeSvg: Маленькая ёлка в углу. Не картинка: так она не спорит с темой оформления.
function nyTreeSvg() {
  return '<svg viewBox="0 0 64 78" aria-hidden="true">' +
    '<polygon points="32,6 50,30 44,30 56,50 8,50 20,30 14,30" fill="#1c6b38"/>' +
    '<polygon points="32,16 46,36 18,36" fill="#24824a"/>' +
    '<rect x="28" y="50" width="8" height="12" rx="1" fill="#6b3a1d"/>' +
    '<circle cx="32" cy="8" r="3" fill="#e8c547"/>' +
    '<circle cx="24" cy="28" r="2.2" fill="#d24b4b"/>' +
    '<circle cx="40" cy="26" r="2.2" fill="#e8c547"/>' +
    '<circle cx="30" cy="40" r="2.2" fill="#4aa3d8"/>' +
    '<circle cx="44" cy="42" r="2.2" fill="#d24b4b"/>' +
    "</svg>";
}
// nyDedSvg: Маленький Дед Мороз в правом углу. Не кнопка: нажатия проходят сквозь него.
function nyDedSvg() {
  return '<svg viewBox="0 0 48 64" aria-hidden="true">' +
    '<polygon points="24,1 32,14 16,14" fill="#b42318"/>' +
    '<circle cx="24" cy="3" r="2.2" fill="#f4f4f4"/>' +
    '<circle cx="24" cy="22" r="7" fill="#f3d2b3"/>' +
    '<path d="M15 24c1 7 17 7 18 0-1 8-4 11-9 11s-8-3-9-11z" fill="#f7f7f7"/>' +
    '<rect x="14" y="33" width="20" height="20" rx="6" fill="#b42318"/>' +
    '<rect x="22" y="33" width="4" height="20" fill="#f4f4f4"/>' +
    '<rect x="10" y="53" width="10" height="6" rx="2" fill="#2a2a2a"/>' +
    '<rect x="28" y="53" width="10" height="6" rx="2" fill="#2a2a2a"/>' +
    "</svg>";
}
// applyNy: Вешает data-ny и слой снега. Слой один на body, не внутри экрана: переход его не сносит.
// Медали календаря ставятся здесь же. Ёлку трогают отдельно.
function applyNy() {
  var on = nyOn();
  document.documentElement.setAttribute("data-ny", on ? "1" : "0");
  var layer = document.getElementById("ny-layer");
  if (!on) {
    if (layer && layer.parentNode) layer.parentNode.removeChild(layer);
  } else if (!layer) {
    layer = document.createElement("div");
    layer.id = "ny-layer";
    layer.className = "ny-layer";
    var gar = document.createElement("div");
    gar.className = "ny-garland";
    gar.setAttribute("aria-hidden", "true");
    var i, bulb, flake, snow, tree;
    for (i = 0; i < 16; i++) {
      bulb = document.createElement("i");
      bulb.className = "ny-bulb";
      bulb.style.animationDelay = (i * 0.18) + "s";
      gar.appendChild(bulb);
    }
    snow = document.createElement("div");
    snow.className = "ny-snow";
    snow.setAttribute("aria-hidden", "true");
    for (i = 0; i < 16; i++) {
      flake = document.createElement("span");
      flake.className = "ny-flake";
      flake.style.left = (Math.random() * 100) + "%";
      flake.style.animationDelay = (Math.random() * -12) + "s";
      flake.style.animationDuration = (10 + Math.random() * 8) + "s";
      flake.style.fontSize = (9 + Math.random() * 8) + "px";
      flake.textContent = "❄";
      snow.appendChild(flake);
    }
    tree = document.createElement("button");
    tree.type = "button";
    tree.className = "ny-tree";
    tree.setAttribute("aria-label", "Новогодняя ёлка");
    tree.innerHTML = nyTreeSvg();
    tree.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      try { noteAchFlag("nyelka"); } catch (err) {}
    });
    var ded = document.createElement("div");
    ded.className = "ny-ded";
    ded.setAttribute("aria-hidden", "true");
    ded.innerHTML = nyDedSvg();
    var boomA = document.createElement("span");
    boomA.className = "ny-boom a";
    var boomB = document.createElement("span");
    boomB.className = "ny-boom b";
    layer.appendChild(gar);
    layer.appendChild(snow);
    layer.appendChild(boomA);
    layer.appendChild(boomB);
    layer.appendChild(tree);
    layer.appendChild(ded);
    document.body.appendChild(layer);
  }
  try {
    if (nySeason(new Date()) && nyOn()) noteAchFlag("nydvor");
    var now = new Date();
    if (now.getMonth() === 0 && now.getDate() === 1) noteAchFlag("nytoast");
  } catch (eNy) {}
}
// bdaySeason: Только 15 января. Каждый год.
function bdaySeason(d) {
  d = d || new Date();
  return d.getMonth() === 0 && d.getDate() === 15;
}
var BDAY_ANY_KEY = "yurec-bday-any";
var BDAY_MUTE_KEY = "yurec-bday-mute";
function bdayAny() {
  try { return localStorage.getItem(BDAY_ANY_KEY) === "1"; } catch (e) { return false; }
}
function bdayMute() {
  if (!bdaySeason(new Date())) return false;
  try { return localStorage.getItem(BDAY_MUTE_KEY) === "1"; } catch (e) { return false; }
}
function bdayOn() {
  if (bdaySeason(new Date())) return !bdayMute();
  return bdayAny();
}
function toggleBdayAny() {
  try { localStorage.setItem(BDAY_ANY_KEY, bdayAny() ? "0" : "1"); } catch (e) {}
  applyBday();
}
function toggleBdayMute() {
  if (!bdaySeason(new Date())) return;
  try { localStorage.setItem(BDAY_MUTE_KEY, bdayMute() ? "0" : "1"); } catch (e) {}
  applyBday();
}
function applyBday() {
  var on = bdayOn();
  document.documentElement.setAttribute("data-bday", on ? "1" : "0");
  var layer = document.getElementById("bday-layer");
  if (!on) {
    if (layer && layer.parentNode) layer.parentNode.removeChild(layer);
    return;
  }
  if (layer) return;
  layer = document.createElement("div");
  layer.id = "bday-layer";
  layer.className = "bday-layer";
  // Шары
  var bal = document.createElement("div");
  bal.className = "bday-balloons";
  bal.setAttribute("aria-hidden", "true");
  for (var i = 0; i < 7; i++) {
    var b = document.createElement("span");
    b.className = "bday-balloon";
    b.style.left = (8 + i * 13) + "%";
    b.style.animationDelay = (i * 0.4) + "s";
    b.style.background = ["#d24b4b","#e8c547","#4aa3d8","#7bc47f","#c47bc4"][i % 5];
    bal.appendChild(b);
  }
  // Ворон вместо гирлянды
  var raven = document.createElement("button");
  raven.type = "button";
  raven.className = "bday-raven";
  raven.setAttribute("aria-label", "Ворон над баком");
  raven.innerHTML = "🦅";
  raven.addEventListener("click", function (e) {
    e.preventDefault();
    e.stopPropagation();
    try { noteAchFlag("bdayvoron"); } catch (err) {}
  });
  // Бутылки и кефир
  var bottles = document.createElement("div");
  bottles.className = "bday-bottles";
  bottles.innerHTML = '<span class="bday-bot">🍾</span><span class="bday-kef" style="pointer-events:auto;cursor:pointer">🥛</span><span class="bday-bot">🍾</span>';
  var kef = bottles.querySelector(".bday-kef");
  if (kef) kef.addEventListener("click", function (e) {
    e.preventDefault(); e.stopPropagation();
    try { noteAchFlag("bdaykefir"); } catch (err) {}
  });
  // Шары кликабельны
  var bals = bal.querySelectorAll(".bday-balloon");
  for (var bi = 0; bi < bals.length; bi++) {
    bals[bi].style.pointerEvents = "auto";
    bals[bi].style.cursor = "pointer";
    bals[bi].addEventListener("click", function (e) {
      e.preventDefault(); e.stopPropagation();
      try { noteAchFlag("bdayshar"); } catch (err) {}
    });
  }
  // Коробки
  var boxes = document.createElement("div");
  boxes.className = "bday-boxes";
  boxes.setAttribute("aria-hidden", "true");
  boxes.innerHTML = '<span>📦</span><span>🎁</span><span>📦</span>';
  layer.appendChild(bal);
  layer.appendChild(raven);
  layer.appendChild(bottles);
  layer.appendChild(boxes);
  document.body.appendChild(layer);
  try {
    if (bdaySeason(new Date()) && bdayOn()) noteAchFlag("bdayin");
  } catch (e) {}
}

// Праздничные сценки Нового года и Дня рождения.
// Просмотр всех новогодних даёт медаль. Приветствие с фото показывается один раз после принятия истории.
var NY_ANIMS = [
  { id: "tree", title: "Новогодняя ёлка", text: "Ёлка в углу. Иголка уже в пальце, но медаль ещё нет.", emoji: "🎄" },
  { id: "cake", title: "Праздничный торт", text: "Свечи горят. Юрец орёт, что торт из кефира, но все делают вид, что не слышат.", emoji: "🎂" },
  { id: "olivie", title: "Салат Оливье", text: "Горошек, картошка, майонез. Гоша уже смотрит, кто сколько положил.", emoji: "🥗" },
  { id: "speech", title: "Новогодняя речь", text: "Телевизор орёт. Юрец орёт громче. Президент уже закончил, двор ещё нет.", emoji: "📺" },
  { id: "salute", title: "Салют над Шотманом", text: "В небе цветное. Соседи уже стучат. Юрец говорит — это погоны.", emoji: "🎆" },
  { id: "champagne", title: "Путинка в полночь", text: "Пробка улетела. Рюмка не ждала. С Новым годом, Шотман.", emoji: "🍾" }
];
var BDAY_ANIMS = [
  { id: "bdaycake", title: "Торт на Шотмана", text: "Свечи кривые, кефир просрочен, но двор поёт. С днём рождения, Юрец.", emoji: "🎂" },
  { id: "bdayraven", title: "Ворон с подарком", text: "Гоша принёс коробку. Внутри кефир. Юрец орёт, что так и надо.", emoji: "🦅" }
];
function nyAnimsSeen() {
  try { return JSON.parse(localStorage.getItem("yurec-ny-anims") || "[]"); } catch (e) { return []; }
}
function markNyAnim(id) {
  var seen = nyAnimsSeen();
  if (seen.indexOf(id) < 0) seen.push(id);
  try { localStorage.setItem("yurec-ny-anims", JSON.stringify(seen)); } catch (e) {}
  if (seen.length >= NY_ANIMS.length) {
    try { noteAchFlag("nyallanim"); } catch (e2) {}
  }
}

// holidaySpot: Триггер сценки при посещении раздела. Не в настройках — в самом дворе.
var HOLIDAY_SPOTS = ["/videos", "/characters", "/game", "/citats", "/about"];
function maybePlayHolidayAnim(path) {
  if (!path) return;
  var hit = false, i;
  for (i = 0; i < HOLIDAY_SPOTS.length; i++) if (path.indexOf(HOLIDAY_SPOTS[i]) === 0) hit = true;
  if (!hit) return;
  var seen = nyAnimsSeen();
  if (seen.length >= NY_ANIMS.length) return;
  var unseen = [];
  for (i = 0; i < NY_ANIMS.length; i++) if (seen.indexOf(NY_ANIMS[i].id) < 0) unseen.push(NY_ANIMS[i]);
  if (!unseen.length) return;
  var pick = unseen[Math.floor(Math.random() * unseen.length)];
  window.setTimeout(function(){ showHolidayAnim(NY_ANIMS, pick.id); }, 400);
}
function showHolidayAnim(list, id) {
  var item = null, i;
  for (i = 0; i < list.length; i++) if (list[i].id === id) item = list[i];
  if (!item) return;
  var root = document.createElement("div");
  root.className = "holiday-anim";
  root.innerHTML = '<div class="ha-scene">' + item.emoji + '</div><h3>' + esc(item.title) + '</h3><p>' + esc(item.text) + '</p><button type="button" class="btn wide gold" id="ha-close">Закрыть</button>';
  document.body.appendChild(root);
  try { lockModal(true); } catch (e) {}
  document.getElementById("ha-close").onclick = function () {
    if (root.parentNode) root.parentNode.removeChild(root);
    try { lockModal(false); } catch (e2) {}
  };
  if (list === NY_ANIMS) markNyAnim(id);
}
function showNyGreeting() {
  if (document.getElementById("ny-greeting")) return;
  var root = document.createElement("div");
  root.id = "ny-greeting";
  root.className = "ny-greeting";
  root.innerHTML = '<img src="ny-greeting.jpg" alt="С Новым годом" /><div class="ny-greet-text">С НОВЫМ ГОДОМ</div><button type="button" class="btn wide gold" id="ny-greet-ok">Во двор</button>';
  document.body.appendChild(root);
  try { lockModal(true); } catch (e) {}
  document.getElementById("ny-greet-ok").onclick = function () {
    if (root.parentNode) root.parentNode.removeChild(root);
    try { lockModal(false); } catch (e2) {}
    try { noteAchFlag("nyprivet"); } catch (e3) {}
  };
}
// nyHintAny: Подпись под «В любой день». Сезон этим пунктом не выключается.
function nyHintAny() {
  if (nyAny() && !nySeason(new Date())) return "Включено руками. Праздник горит и вне календаря.";
  return "Ручное включение в любой другой день. С 25 декабря по 14 января тема загорается сама, этот пункт на те дни не влияет.";
}
// yardMorning: Короткая фраза дня по календарю. Обычный день зависит от дня недели.
function yardMorning(d) {
  d = d || new Date();
  var m = d.getMonth(), day = d.getDate();
  if (m === 0 && day === 1) return "С Новым, Шотман. Ёлка подождёт. Рюмка — нет.";
  if (nyOn() && nySeason(d)) return "Гирлянда на баке. Снег делает вид, что это погоны.";
  if (nyOn() && nyAny()) return "Новый год не кончился. Юрец так и задумал, когда включил его вне календаря.";
  if (m === 1 && day === 23) return "Двадцать третье. Батя салютовал бы дробью. Юрец салютует «Путинкой».";
  if (m === 6) return "Июльская жара. Окно открыто, ор идёт на весь Невский район.";
  var months = ["Январь. Батарея молчит, ор нет.","Февраль. Двор серый, «Путинка» прозрачная.","Март. Снег сдался, линолеум ещё нет.","Апрель. Лужи стали характером.","Май. Ёлка всё ещё в углу. Это уже стиль.","Июнь. Комары и Гоша делят антенну.","Июль. Жара. Бак пахнет сильнее легенды.","Август. Асфальт липнет к тапку.","Сентябрь. Киоск снова шуршит газетой.","Октябрь. Темнеет рано, ор слышно дальше.","Ноябрь. Шотман мокрый. Империя в носках.","Декабрь. Снег на баке. Юрец говорит — это погоны."];
  var week = ["Воскресенье. Двор выходной, Юрец нет.","Понедельник. Сосед уже стучит. Рано.","Вторник. Обычное утро, необычный ор.","Среда. Середина. Рюмка считает себя завтраком.","Четверг. До выходных как до Искровского.","Пятница. Киоск ставит кроссворд посвежее.","Суббота. Помойка богаче, чем в будни."];
  return months[m] + " " + week[d.getDay()];
}
// wwwEndings: Концовки игры из yurec-game-endings:id. У crossword ещё читает старый ключ без суффикса.
function wwwEndings(id) {
  try {
    var raw = localStorage.getItem("yurec-game-endings:" + id);
    if (!raw && id === "crossword") raw = localStorage.getItem("yurec-game-endings");
    var arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) && arr.length > 0;
  } catch (e) { return false; }
}
// wwwWins: Объект побед из JSON по ключу. Битый — пустой объект.
function wwwWins(key) {
  try {
    var raw = JSON.parse(localStorage.getItem(key) || "{}");
    return raw && typeof raw === "object" ? raw : {};
  } catch (e) { return {}; }
}
// readWall: Записки стены из yurec-wall. Не массив — пусто.
function readWall() {
  try {
    var raw = JSON.parse(localStorage.getItem("yurec-wall") || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch (e) { return []; }
}
// writeWall: Пишет yurec-wall, не длиннее 40 записей.
function writeWall(list) {
  try { localStorage.setItem("yurec-wall", JSON.stringify(list.slice(0, 40))); } catch (e) {}
}
// takeShout: Один выкрик за сессию, если тур уже был. Смотрит чтения, достижения, лицензию и игры.
function takeShout() {
  try {
    if (sessionStorage.getItem("yurec-shout-seen") === "1") return "";
    var tourMark = localStorage.getItem(TOUR_KEY);
    if (tourOn || (tourMark !== "1" && tourMark !== "2")) return "";
  } catch (e) { return ""; }
  var pool = [];
  var cws = window.YUREC_CROSSWORDS || [];
  var empty = [], i, n = 0;
  for (i = 0; i < cws.length; i++) if (!wwwEndings(cws[i].id)) empty.push(cws[i]);
  if (empty.length) {
    pool.push({ id: "cw-" + empty[0].id, text: empty[0].title + " до сих пор пустой." });
    if (empty.length > 3) pool.push({ id: "cw-n", text: "В киоске пустых сеток: " + empty.length + ". Карандаш стынет." });
  } else if (cws.length) pool.push({ id: "cw-all", text: "Киоск закрыт. Все кроссворды уже орёт «готово»." });
  var av = wwwWins("yurec-av-wins");
  var ark = wwwWins("yurec-ark-wins");
  if (!(Number(av.yasher) > 0)) pool.push({ id: "yasher", text: "Бабку не отбил." });
  if (!(Number(av.batya) > 0)) pool.push({ id: "batya", text: "Батя ещё с дробью. Купол не проверял." });
  if (!(Number(av.sveta) > 0)) pool.push({ id: "sveta", text: "Светка в Максидоме. Поцелуй так и висит." });
  var arkAny = false, k;
  for (k in ark) if (Number(ark[k]) > 0) arkAny = true;
  if (!arkAny) pool.push({ id: "ark", text: "Харя ещё не ракетка. Алконоид пылится." });
  var read = [];
  try { read = JSON.parse(localStorage.getItem("yurec-read") || "[]"); } catch (e2) { read = []; }
  if (!Array.isArray(read)) read = [];
  var stories = window.STORIES || [];
  var left = 0, set = {};
  for (i = 0; i < read.length; i++) set[read[i]] = 1;
  for (i = 0; i < stories.length; i++) if (!set[stories[i].slug]) left++;
  if (!read.length) pool.push({ id: "read0", text: "Ни одной серии. Двор думает, ты почтальон." });
  else if (left > 0) pool.push({ id: "readn", text: "Недочитано " + left + ". Полка уже орёт." });
  else if (stories.length) pool.push({ id: "readdone", text: "Сборник дочитан. Юрец не верит и орёт ещё раз." });
  try {
    var ach = JSON.parse(localStorage.getItem("yurec-achievements") || "{}");
    n = ach && typeof ach === "object" ? Object.keys(ach).length : 0;
    if (n < 50) pool.push({ id: "ach", text: "Зашкваров " + n + ". Остальные сами не откроются." });
  } catch (e3) {}
  try {
    if (localStorage.getItem("yurec-license") !== "1" && localStorage.getItem("yurec-dev") !== "1") {
      pool.push({ id: "vest", text: "Жилетка не куплена. Двор считает тебя гостем." });
    }
  } catch (e4) {}
  var wall = readWall();
  if (!wall.length) pool.push({ id: "wall", text: "Стена в подъезде голая. Мел лежит. Пиши." });
  else pool.push({ id: "wall-n", text: "На стене " + wall.length + " надписей. Сосед уже читает." });
  try {
    var last = JSON.parse(localStorage.getItem("yurec-last") || "null");
    if (last && last.slug && last.percent > 3 && last.percent < 99) {
      var st = bySlug(last.slug);
      if (st) pool.push({ id: "cont", text: "«" + st.title + "» брошен на " + Math.round(last.percent) + "%." });
    }
  } catch (e5) {}
  try {
    if (Number(localStorage.getItem("yurec-svoya-plays") || "0") < 1) pool.push({ id: "svoya", text: "«Юрца игра» пылится. Темы сами не откроются." });
  } catch (e6) {}
  if (!pool.length) pool.push({ id: "ok", text: "Двор на месте. Ты тоже. Это уже прогресс." });
  var prev = "";
  try { prev = localStorage.getItem("yurec-shout-last") || ""; } catch (e7) {}
  var fresh = [];
  for (i = 0; i < pool.length; i++) if (pool[i].id !== prev) fresh.push(pool[i]);
  var src = fresh.length ? fresh : pool;
  var pick = src[Math.floor(Math.random() * src.length)];
  try {
    localStorage.setItem("yurec-shout-last", pick.id);
    sessionStorage.setItem("yurec-shout-seen", "1");
  } catch (e8) {}
  return pick.text;
}
// maybeShout: Показывает плашку выкрика, кроме экранов матча. Повторно не ставит, если #shout-pop уже есть.
function maybeShout() {
  var r = route();
  if (r.indexOf("/game/av") === 0 || r.indexOf("/game/ark") === 0 || r.indexOf("/game/yt") === 0 || r.indexOf("/game/sto") === 0) return;
  if (document.getElementById("shout-pop")) return;
  var text = takeShout();
  if (!text) return;
  var b = document.createElement("button");
  b.id = "shout-pop";
  b.className = "shout";
  b.innerHTML = "<b>Юрец с порога</b><span>" + esc(text) + "</span>";
  b.addEventListener("click", function () {
    clearTimeout(timer);
    if (b.parentNode) b.parentNode.removeChild(b);
  });
  var timer = setTimeout(function () { if (b.parentNode) b.parentNode.removeChild(b); }, 10000);
  document.body.appendChild(b);
}

// Праздничные открытки. Массив: id, title, showOn (MM-DD), image, text, medal.
// Автопоказ только в свой день. Ручной просмотр в Медиа → Открытки выдаёт медаль в любой день.
var POSTCARDS = [
  {
    id: "ny31",
    title: "С Новым годом, Шотман",
    showOn: "12-31",
    image: "ny-greeting.jpg",
    medal: "nyprivet",
    text: "Юрец за новогодним столом. Ворон на плече, Путинка в руке, овощи с помойки уже в тазу. Двор открылся, ор пошёл. С Новым годом, Шотман. Ёлка подождёт, рюмка нет."
  },
  {
    id: "nyjan1",
    title: "Чокнулся с вороном",
    showOn: "01-01",
    image: "postcards/ny-jan1.jpg",
    medal: "nyjan1",
    text: "Юрец затарился овощами с помойки ещё вчера и сегодня на полном серьёзе пытается чокнуться «Ревэлом» с вороном на своём плече. На столе вместо нормального оливье грустят гнилые картошка, свёкла и капуста. С облезлой ёлки сыплются последние иголки, советский ковёр держит на себе остатки новогоднего чуда, а Гоша смотрит на бутылку так, будто уже всё понял. С Новым годом, Шотман. Рюмка не ждала, ворон тоже."
  }
];
function postcardById(id) {
  var i;
  for (i = 0; i < POSTCARDS.length; i++) if (POSTCARDS[i].id === id) return POSTCARDS[i];
  return null;
}
function todayMMDD() {
  var d = new Date();
  var m = d.getMonth() + 1, day = d.getDate();
  return (m < 10 ? "0" : "") + m + "-" + (day < 10 ? "0" : "") + day;
}
function postcardShown(id) {
  try { return localStorage.getItem("yurec-pc-shown-" + id) === "1"; } catch (e) { return false; }
}
function markPostcardShown(id) {
  try { localStorage.setItem("yurec-pc-shown-" + id, "1"); } catch (e) {}
}
// awardPostcardMedal: Выдаёт медаль открытки, если ещё не было. Дубли не ставит.
function awardPostcardMedal(pc) {
  if (!pc || !pc.medal) return;
  try { noteAchFlag(pc.medal); } catch (e) {}
}
function showPostcard(pc, fromAuto) {
  if (!pc || document.getElementById("pc-root")) return;
  if (fromAuto) markPostcardShown(pc.id);
  awardPostcardMedal(pc);
  var root = document.createElement("div");
  root.id = "pc-root";
  root.className = "ny-greeting";
  root.innerHTML = '<img src="' + esc(pc.image) + '" alt="' + esc(pc.title) + '" />' +
    '<div class="ny-greet-text">' + esc(pc.title) + '</div>' +
    '<p class="subtle" style="max-width:340px;margin:8px 16px;text-align:center;color:#e8d9b0">' + esc(pc.text) + '</p>' +
    '<button type="button" class="btn wide gold" id="pc-ok">Во двор</button>';
  document.body.appendChild(root);
  try { lockModal(true); } catch (e) {}
  document.getElementById("pc-ok").onclick = function () {
    if (root.parentNode) root.parentNode.removeChild(root);
    try { lockModal(false); } catch (e2) {}
  };
}
function maybeShowPostcard() {
  var today = todayMMDD();
  var i, pc;
  for (i = 0; i < POSTCARDS.length; i++) {
    pc = POSTCARDS[i];
    if (pc.showOn === today && !postcardShown(pc.id)) {
      window.setTimeout(function () { showPostcard(pc, true); }, 600);
      return;
    }
  }
}
// readPostcard: Настройки открытки из yurec-postcard: шрифт, текст, фото, формат, путь. Дыры заполняет сама.
function readPostcard() {
  var d = { on: true, font: "random", textMode: "day", customText: "", image: "speaker", customImage: "", format: "jpg", path: "Yurec_Xuec", paper: "random", pattern: "random", roll: 1, quote: 100, author: 100, caption: 100, stamp: 100, photo: 100, plate: 100, frame: 100 };
  try {
    var o = JSON.parse(localStorage.getItem("yurec-postcard") || "null");
    if (o && typeof o === "object") {
      if (o.on === false) d.on = false;
      if (o.font) d.font = o.font;
      if (o.textMode === "custom" || o.textMode === "day") d.textMode = o.textMode;
      if (typeof o.customText === "string") d.customText = String(o.customText).slice(0, 280);
      if (o.image === "speaker" || o.image === "yurec" || o.image === "custom" || o.image === "none") d.image = o.image;
      if (typeof o.customImage === "string" && o.customImage.indexOf("data:image/") === 0) d.customImage = o.customImage;
      if (o.format === "png" || o.format === "jpg") d.format = o.format;
      if (typeof o.path === "string") d.path = cleanPostPath(o.path);
      if (o.paper) d.paper = o.paper;
      if (o.pattern) d.pattern = o.pattern;
      if (o.roll > 0) d.roll = Math.floor(o.roll);
      d.quote = postNum(o.quote, 50, 180);
      d.author = postNum(o.author, 50, 200);
      d.caption = postNum(o.caption, 50, 200);
      d.stamp = postNum(o.stamp, 40, 200);
      d.photo = postNum(o.photo, 40, 150);
      d.plate = postNum(o.plate, 60, 170);
      d.frame = postNum(o.frame, 30, 220);
    }
  } catch (e) {}
  return d;
}
// postNum: Число открытки в границах min и max. Мусор становится 100.
function postNum(v, min, max) {
  var n = Number(v);
  if (!n || isNaN(n)) return 100;
  n = Math.round(n);
  if (n < min) return min;
  if (n > max) return max;
  return n;
}
// cleanPostPath: Чистит папку открытки: без .. и чужих знаков, не длиннее 80. Пусто — Yurec_Xuec.
function cleanPostPath(raw) {
  var s = String(raw || "").replace(/\\/g, "/").trim().replace(/^\/+/, "").replace(/\.\./g, "");
  s = s.replace(/[^0-9A-Za-zА-Яа-яЁё _./-]/g, "").replace(/\/+/g, "/").replace(/\/$/, "");
  s = s.slice(0, 80).trim();
  return s || "Yurec_Xuec";
}
// writePostcard: Накладывает patch на yurec-postcard. Путь прогоняет через cleanPostPath.
function writePostcard(patch) {
  var d = readPostcard();
  var k;
  for (k in patch) if (Object.prototype.hasOwnProperty.call(patch, k)) d[k] = patch[k];
  d.path = cleanPostPath(d.path);
  d.customText = String(d.customText || "").slice(0, 280);
  if (String(d.customImage || "").indexOf("data:image/") !== 0) d.customImage = "";
  try { localStorage.setItem("yurec-postcard", JSON.stringify(d)); }
  catch (e) {
    d.customImage = "";
    try { localStorage.setItem("yurec-postcard", JSON.stringify(d)); } catch (e2) {}
  }
  return d;
}
// postFolder: Папка Pictures/ плюс путь открытки. Для подписи в настройках и шаринга.
function postFolder(prefs) {
  return "Pictures/" + cleanPostPath((prefs || readPostcard()).path);
}
// postRng: Генератор 0..1 от зерна. Один и тот же seed даёт ту же открытку.
function postRng(seed) {
  var s = seed >>> 0 || 1;
  return function () {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
// postOne: Случайный элемент списка от rng. Зовут сборку открытки.
function postOne(list, rng) { return list[Math.floor(rng() * list.length)]; }
// postRound: Скруглённый прямоугольник на canvas. Общая обводка карточки.
function postRound(ctx, x, y, w, h, r) {
  var rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
// postWrap: Режет текст на строки по ширине. Длинное слово дробит pushChunks.
function postWrap(ctx, text, max) {
  var words = String(text || "").split(/\s+/);
  var lines = [], line = "", i, w, tryLine, cur, ch, next;
  // pushChunks: Внутри postWrap: слово шире колонки режется по буквам.
  function pushChunks(word) {
    if (ctx.measureText(word).width <= max) { lines.push(word); return; }
    cur = "";
    for (var n = 0; n < word.length; n++) {
      ch = word.charAt(n);
      next = cur + ch;
      if (ctx.measureText(next).width > max && cur) { lines.push(cur); cur = ch; }
      else cur = next;
    }
    if (cur) lines.push(cur);
  }
  for (i = 0; i < words.length; i++) {
    w = words[i];
    if (!w) continue;
    tryLine = line ? line + " " + w : w;
    if (ctx.measureText(tryLine).width <= max) { line = tryLine; continue; }
    if (line) lines.push(line);
    if (ctx.measureText(w).width <= max) line = w;
    else { line = ""; pushChunks(w); }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [String(text || "")];
}
// postPattern: Узор фона открытки по имени: звёзды и остальные заливки. Рисует в текущий ctx.
function postPattern(ctx, name, ink, rng) {
  var i, x, y;
  ctx.save();
  if (name === "stars") {
    ctx.fillStyle = ink;
    for (i = 0; i < 42; i++) {
      ctx.globalAlpha = 0.18 + rng() * 0.45;
      x = 30 + rng() * 1020; y = 30 + rng() * 1380;
      ctx.fillRect(x, y, 2, 9);
      ctx.fillRect(x - 3.5, y + 3.5, 9, 2);
    }
  } else if (name === "dust") {
    ctx.fillStyle = ink;
    for (i = 0; i < 160; i++) {
      ctx.globalAlpha = 0.05 + rng() * 0.16;
      ctx.beginPath();
      ctx.arc(rng() * 1080, rng() * 1440, 1 + rng() * 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (name === "lines") {
    ctx.strokeStyle = ink; ctx.globalAlpha = 0.14; ctx.lineWidth = 1;
    for (y = 90; y < 1380; y += 34) { ctx.beginPath(); ctx.moveTo(80, y); ctx.lineTo(1000, y); ctx.stroke(); }
  } else if (name === "rain") {
    ctx.strokeStyle = ink; ctx.globalAlpha = 0.22; ctx.lineWidth = 2;
    for (i = 0; i < 64; i++) {
      x = rng() * 1080; y = rng() * 1440;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 16, y + 42); ctx.stroke();
    }
  } else if (name === "blots") {
    ctx.fillStyle = ink;
    for (i = 0; i < 10; i++) {
      ctx.globalAlpha = 0.06 + rng() * 0.08;
      ctx.beginPath();
      ctx.arc(rng() * 1080, rng() * 1440, 24 + rng() * 80, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (name === "bars") {
    ctx.fillStyle = ink; ctx.globalAlpha = 0.08;
    for (i = 0; i < 7; i++) ctx.fillRect(0, rng() * 1440, 1080, 6 + rng() * 16);
  } else if (name === "sun") {
    ctx.fillStyle = ink; ctx.globalAlpha = 0.12;
    ctx.beginPath(); ctx.arc(860, 240, 170, 0, Math.PI * 2); ctx.fill();
  } else if (name === "grid") {
    ctx.strokeStyle = ink; ctx.globalAlpha = 0.1; ctx.lineWidth = 2;
    for (i = -6; i < 16; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 100, 0); ctx.lineTo(i * 100 + 640, 1440);
      ctx.moveTo(i * 100, 1440); ctx.lineTo(i * 100 + 640, 0);
      ctx.stroke();
    }
  }
  ctx.restore();
}
// postCover: Фото на всю рамку с обрезкой по центру, без полей.
function postCover(ctx, img, x, y, w, h) {
  var s = Math.max(w / img.width, h / img.height);
  var dw = img.width * s, dh = img.height * s;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}
// postContainFrame: Вписывает фото в пределы, сохраняя пропорции. photoK меняет масштаб.
function postContainFrame(img, photoK) {
  var maxW = Math.min(980, Math.round(920 * Math.max(0.55, photoK)));
  var maxH = Math.min(760, Math.round(700 * Math.max(0.55, photoK)));
  var aw = img.width || 1, ah = img.height || 1;
  var w = maxW, h = Math.round(w * ah / aw);
  if (h > maxH) { h = maxH; w = Math.round(h * aw / ah); }
  if (w < 120) w = 120;
  if (h < 120) h = 120;
  return { w: w, h: h };
}
// postHits: Точка близко к прямоугольнику. Нужно, чтобы штамп не сел на лицо.
function postHits(x, y, rect, r, pad) {
  var nx = Math.max(rect.x - pad, Math.min(x, rect.x + rect.w + pad));
  var ny = Math.max(rect.y - pad, Math.min(y, rect.y + rect.h + pad));
  var dx = x - nx, dy = y - ny;
  return dx * dx + dy * dy < (r + 4) * (r + 4);
}
// postStampSpot: Ищет место для штампа вокруг фото, где postHits ещё молчит.
function postStampSpot(rng, plate, photo, r, inset) {
  var cands = [];
  if (photo) {
    cands.push([photo.x + r * 0.7, photo.y + r * 0.7]);
    cands.push([photo.x + photo.w - r * 0.7, photo.y + r * 0.7]);
    cands.push([photo.x + r * 0.85, photo.y + Math.min(photo.h * 0.22, r * 1.3)]);
    cands.push([photo.x + photo.w - r * 0.85, photo.y + Math.min(photo.h * 0.22, r * 1.3)]);
  }
  cands.push([150, 160], [930, 160], [160, 1280]);
  var i, j, tmp;
  for (i = cands.length - 1; i > 0; i--) {
    j = Math.floor(rng() * (i + 1));
    tmp = cands[i]; cands[i] = cands[j]; cands[j] = tmp;
  }
  var cap = { x: 640, y: 1440 - inset - 90, w: 440, h: 120 };
  for (i = 0; i < cands.length; i++) {
    var x = cands[i][0], y = cands[i][1];
    if (x < r + 10 || y < r + 10 || x > 1080 - r - 10 || y > 1440 - r - 10) continue;
    if (postHits(x, y, plate, r, 10)) continue;
    if (postHits(x, y, cap, r, 0)) continue;
    return [x, y];
  }
  return [Math.max(r + 16, inset + 24), Math.max(r + 16, inset + 24)];
}
// paintPostcard: Рисует всю открытку: бумага, узор, фото, текст, штамп. Зерно держит вид.
function paintPostcard(ctx, img, text, speaker, prefs, seed, scene) {
  var papers = [
    { id: "night", a: "#14110c", b: "#3a2a16", ink: "#f6f0e4", mute: "#e8c547", stamp: "#c43b6e" },
    { id: "chalk", a: "#1a2618", b: "#31422c", ink: "#e7f0d8", mute: "#d5e4c4", stamp: "#e8c547" },
    { id: "news", a: "#f4ead6", b: "#e2d0ae", ink: "#241910", mute: "#7a2e2e", stamp: "#9a3030" },
    { id: "rain", a: "#0d2233", b: "#1c4664", ink: "#e8f4fb", mute: "#9ad4ea", stamp: "#e8c547" },
    { id: "rust", a: "#3b2214", b: "#8a4b28", ink: "#fff4e8", mute: "#f0c27a", stamp: "#1a120c" },
    { id: "fridge", a: "#d7eef3", b: "#8fb9c6", ink: "#102830", mute: "#14586e", stamp: "#c43b6e" },
    { id: "soviet", a: "#6d1c28", b: "#2c0c12", ink: "#f8e7c4", mute: "#f0d78c", stamp: "#f4efe4" },
    { id: "lino", a: "#241c16", b: "#4a3a28", ink: "#f4efe4", mute: "#c9a227", stamp: "#c43b6e" },
    { id: "night", a: "#12101a", b: "#2c2640", ink: "#f4efe8", mute: "#d8c6f2", stamp: "#e8c547" },
    { id: "rain", a: "#10211c", b: "#0c1412", ink: "#e7f3ec", mute: "#b7d7c4", stamp: "#c9a227" }
  ];
  var fonts = {
    serif: "italic {s}px Georgia, 'Times New Roman', serif",
    mono: "{s}px 'Courier New', monospace",
    script: "{s}px 'Segoe Print', 'Comic Sans MS', cursive",
    sans: "700 {s}px sans-serif",
    book: "italic 600 {s}px Palatino, Georgia, serif"
  };
  var patterns = ["stars", "dust", "lines", "rain", "blots", "bars", "sun", "grid", "quiet"];
  var rng = postRng(seed);
  var pool = [], i;
  if (prefs.paper && prefs.paper !== "random") {
    for (i = 0; i < papers.length; i++) if (papers[i].id === prefs.paper) pool.push(papers[i]);
  }
  if (!pool.length) pool = papers;
  var paper = postOne(pool, rng);
  var pattern = (!prefs.pattern || prefs.pattern === "random") ? postOne(patterns, rng) : prefs.pattern;
  var fontKey = (!prefs.font || prefs.font === "random") ? postOne(["serif", "book", "script", "mono", "sans"], rng) : prefs.font;
  if (!fonts[fontKey]) fontKey = "serif";
  var ang = rng() * Math.PI * 2;
  var g = ctx.createLinearGradient(540 - Math.cos(ang) * 800, 720 - Math.sin(ang) * 900, 540 + Math.cos(ang) * 800, 720 + Math.sin(ang) * 900);
  g.addColorStop(0, paper.a); g.addColorStop(1, paper.b);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1440);
  if (scene) {
    ctx.save(); ctx.globalAlpha = 0.42; postCover(ctx, scene, 0, 0, 1080, 1440); ctx.restore();
    ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = paper.a; ctx.fillRect(0, 0, 1080, 1440); ctx.restore();
  }
  postPattern(ctx, pattern, paper.ink, rng);
  var vig = ctx.createRadialGradient(540, 700, 380, 540, 720, 980);
  vig.addColorStop(0, "rgba(0,0,0,0)"); vig.addColorStop(1, "rgba(0,0,0,0.22)");
  ctx.fillStyle = vig; ctx.fillRect(0, 0, 1080, 1440);
  var frameK = (prefs.frame || 100) / 100;
  var inset = Math.round(40 * Math.max(0.45, Math.min(frameK, 1.8)));
  ctx.strokeStyle = paper.mute; ctx.lineWidth = Math.max(2, 8 * frameK); ctx.strokeRect(inset, inset, 1080 - inset * 2, 1440 - inset * 2);
  if (rng() < 0.55) { ctx.lineWidth = Math.max(1, 2 * frameK); ctx.strokeRect(inset + 18, inset + 18, 1080 - (inset + 18) * 2, 1440 - (inset + 18) * 2); }
  var photoK = (prefs.photo || 100) / 100;
  var hasImg = !!img;
  var fitted = hasImg ? postContainFrame(img, photoK) : { w: Math.round(840 * Math.min(photoK, 1.2)), h: Math.round(500 * Math.min(photoK, 1.2)) };
  var photoW = fitted.w, photoH = fitted.h;
  var photoX = Math.round((1080 - photoW) / 2);
  var photoY = Math.round(110 + 36 * Math.min(photoK, 1.3));
  if (hasImg) {
    ctx.save(); postRound(ctx, photoX, photoY, photoW, photoH, 28); ctx.clip();
    ctx.drawImage(img, photoX, photoY, photoW, photoH); ctx.restore();
    ctx.strokeStyle = paper.mute; ctx.lineWidth = 8;
    postRound(ctx, photoX, photoY, photoW, photoH, 28); ctx.stroke();
  }
  var zoneTop = hasImg ? photoY + photoH + 36 : 280;
  var zoneH = Math.max(220, 1380 - zoneTop);
  var maxW = Math.min(900, Math.round(840 * Math.max(0.7, photoK)));
  var quoted = "«" + String(text || "").trim() + "»";
  var fontTpl = fonts[fontKey];
  var qK = (prefs.quote || 100) / 100;
  var size = Math.round((hasImg ? 64 : 86) * qK);
  if (size < 18) size = 18;
  if (size > 150) size = 150;
  ctx.font = fontTpl.replace("{s}", String(size));
  var lines = postWrap(ctx, quoted, maxW);
  var step = Math.round(size * 1.28);
  var block = lines.length * step;
  var plateK = (prefs.plate || 100) / 100;
  var plateH = Math.round(Math.min(zoneH, Math.max(block + 88, hasImg ? 280 : block + 72)) * plateK);
  if (plateH > zoneH) plateH = zoneH;
  var plateY = hasImg ? zoneTop : zoneTop + Math.max(0, (zoneH - plateH) / 2);
  var plateX = Math.round((1080 - maxW) / 2) - 20;
  var plateW = maxW + 40;
  ctx.save(); ctx.globalAlpha = 0.82; ctx.fillStyle = paper.a;
  postRound(ctx, plateX, plateY, plateW, plateH, 28); ctx.fill(); ctx.restore();
  ctx.strokeStyle = paper.mute; ctx.globalAlpha = 0.55; ctx.lineWidth = 2;
  postRound(ctx, plateX, plateY, plateW, plateH, 28); ctx.stroke();
  ctx.globalAlpha = 1;
  var authorPx = Math.round(36 * (prefs.author || 100) / 100);
  if (authorPx < 16) authorPx = 16;
  ctx.save();
  postRound(ctx, plateX, plateY, plateW, plateH, 28);
  ctx.clip();
  ctx.fillStyle = paper.mute; ctx.textAlign = "center";
  ctx.font = "600 " + authorPx + "px sans-serif";
  ctx.fillText(String(speaker || "Юрец").toUpperCase(), 540, plateY + authorPx + 16);
  ctx.fillStyle = paper.ink;
  ctx.font = fontTpl.replace("{s}", String(size));
  var textTop = plateY + authorPx + 16 + Math.max(18, (plateH - authorPx - 16 - block) / 2) + size;
  var textBottom = plateY + plateH - 12;
  var ty;
  for (i = 0; i < lines.length; i++) {
    ty = textTop + i * step;
    if (ty > textBottom) break;
    ctx.fillText(lines[i], 540, ty);
  }
  ctx.restore();
  var stampK = (prefs.stamp || 100) / 100;
  var stampR = 118 * stampK;
  var spot = postStampSpot(rng, { x: plateX, y: plateY, w: plateW, h: plateH }, hasImg ? { x: photoX, y: photoY, w: photoW, h: photoH } : null, stampR, inset);
  ctx.save();
  ctx.translate(spot[0], spot[1]);
  ctx.rotate(-0.7 + rng() * 1.4);
  ctx.beginPath(); ctx.arc(0, 0, 118 * stampK, 0, Math.PI * 2);
  ctx.strokeStyle = paper.stamp; ctx.lineWidth = Math.max(3, 8 * stampK); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 96 * stampK, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = paper.stamp; ctx.textAlign = "center";
  ctx.font = "700 " + Math.round(28 * stampK) + "px sans-serif"; ctx.fillText("ШОТМАН", 0, Math.round(6 * stampK));
  ctx.font = "600 " + Math.round(16 * stampK) + "px sans-serif";
  ctx.fillText(postOne(["НЕВСКИЙ", "ДВОР", "ОРЁТ", "147", String(new Date().getFullYear())], rng), 0, Math.round(32 * stampK));
  ctx.restore();
  var capPx = Math.round(42 * (prefs.caption || 100) / 100);
  if (capPx < 16) capPx = 16;
  ctx.fillStyle = paper.mute;
  ctx.font = "700 " + capPx + "px sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("Жизнь Юрца", 1080 - inset - 28, 1440 - inset - Math.round(capPx * 0.32));
}
// charPhotoSrc: Путь фото героя из CHARACTERS. Нет фото — пустая строка.
function charPhotoSrc(id) {
  var i;
  for (i = 0; i < CHARACTERS.length; i++) {
    if (CHARACTERS[i].id === id && CHARACTERS[i].photo) return photoSrc(CHARACTERS[i].photo);
  }
  return "";
}
// yurecFaceSrc: Лицо Юрца: roll 0 — карточка героя, иначе postcards/face-N.
function yurecFaceSrc(roll) {
  var n = Math.abs(Number(roll) || 1) % 7;
  if (n === 0) return charPhotoSrc("yurec");
  return "postcards/face-" + n + ".jpg";
}
// postSceneSrc: Фон сцены postcards/scene-1..4 от зерна.
function postSceneSrc(seed) {
  return "postcards/scene-" + ((Math.abs(seed) % 4) + 1) + ".jpg";
}
// postImageSrc: Какое фото ляжет на открытку: ничьё, своё, Юрец или герой реплики.
function postImageSrc(prefs, speakerId) {
  if (prefs.image === "none") return "";
  if (prefs.image === "custom") return prefs.customImage || "";
  if (prefs.image === "yurec" || speakerId === "yurec") return yurecFaceSrc(prefs.roll);
  return charPhotoSrc(speakerId) || yurecFaceSrc(prefs.roll);
}
// loadPostPair: Грузит две картинки и зовёт done. Битый src не роняет вторую.
function loadPostPair(a, b, done) {
  var left = 2, ia = null, ib = null;
  // fin: Внутри loadPostPair: когда обе попытки кончились, зовёт done.
  function fin() { if (--left <= 0) done(ia, ib); }
  // one: Внутри loadPostPair: одна картинка. Ошибка всё равно зовёт fin.
  function one(src, set) {
    if (!src) { fin(); return; }
    var im = new Image();
    im.onload = function () { set(im); fin(); };
    im.onerror = function () { fin(); };
    im.src = src;
  }
  one(a, function (im) { ia = im; });
  one(b, function (im) { ib = im; });
}
// postBody: Текст открытки: свой, если режим custom и строка не пустая, иначе цитата дня.
function postBody(prefs, dayText) {
  if (prefs.textMode === "custom" && String(prefs.customText || "").trim()) return String(prefs.customText).trim();
  return dayText;
}
// shrinkPostFile: Ужимает выбранный файл в jpeg через canvas и отдаёт data-url в done.
function shrinkPostFile(file, done) {
  var reader = new FileReader();
  reader.onload = function () {
    var im = new Image();
    im.onload = function () {
      var max = 720;
      var s = Math.min(1, max / Math.max(im.width, im.height));
      var c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(im.width * s));
      c.height = Math.max(1, Math.round(im.height * s));
      var x = c.getContext("2d");
      if (!x) { done(""); return; }
      x.drawImage(im, 0, 0, c.width, c.height);
      done(c.toDataURL("image/jpeg", 0.82));
    };
    im.onerror = function () { done(""); };
    im.src = String(reader.result || "");
  };
  reader.onerror = function () { done(""); };
  reader.readAsDataURL(file);
}
// drawPostPreview: Рисует превью #post-preview из текущих настроек. Зовут bindPostcard.
function drawPostPreview() {
  var canvas = document.getElementById("post-preview");
  if (!canvas || !canvas.getContext) return;
  var prefs = readPostcard();
  canvas.width = 1080;
  canvas.height = 1440;
  var ctx = canvas.getContext("2d");
  var body = postBody(prefs, "Двор орёт, а Юрец уже в подъезде. Кто не верит — пусть сам послушает.");
  var seed = (prefs.roll * 10007 + 3) >>> 0;
  var src = postImageSrc(prefs, "yurec");
  loadPostPair(src, postSceneSrc(seed), function (img, scene) {
    paintPostcard(ctx, img, body, "Юрец", prefs, seed, scene);
  });
}
// postChip: Кнопка-чип открытки. Класс on, если значение уже выбрано.
function postChip(key, val, label, cur) {
  return '<button type="button" class="post-chip' + (cur === val ? " on" : "") + '" data-post="' + key + '" data-val="' + val + '">' + label + "</button>";
}
// postScaleRow: Ползунок масштаба с подписью процентов.
function postScaleRow(key, label, min, max, val) {
  return '<label class="post-scale"><span>' + label + ' <b data-scale-lab="' + key + '">' + val + '%</b></span>' +
    '<input type="range" min="' + min + '" max="' + max + '" value="' + val + '" data-scale="' + key + '" /></label>';
}
// postcardSettingsHtml: Карточка «Открытка» в настройках: чипы, путь, ползунки.
function postcardSettingsHtml() {
  var p = readPostcard();
  var html = '<section class="set-card" data-tour="set-post">' +
    '<p class="set-head">' + setIco('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 15l5-5 4 4 3-3 5 5"/>') + "Открытка</p>" +
    '<p class="subtle">Цитата дня собирается в карточку. Текст и фото одной ширины. Фон, узор и шрифт можно закрепить или оставить случайными.</p>' +
    '<button type="button" class="set-switch" data-post="on" role="switch" aria-checked="' + (p.on ? "true" : "false") + '">' +
      '<span>Режим открытки</span><span class="pill' + (p.on ? " on" : "") + '">' + (p.on ? "включён" : "выключен") + "</span></button>";
  if (!p.on) return html + "</section>";
  html +=
    '<p class="subtle" style="margin-top:14px">Шрифт</p><div class="post-chips">' +
      postChip("font", "random", "Случайный", p.font) +
      postChip("font", "serif", "Антиква", p.font) +
      postChip("font", "book", "Книжный", p.font) +
      postChip("font", "script", "Рукопись", p.font) +
      postChip("font", "mono", "Машинопись", p.font) +
      postChip("font", "sans", "Гротеск", p.font) +
    "</div>" +
    '<p class="subtle" style="margin-top:14px">Текст</p><div class="post-chips">' +
      postChip("textMode", "day", "Цитата дня", p.textMode) +
      postChip("textMode", "custom", "Свой", p.textMode) +
    "</div>" +
    (p.textMode === "custom"
      ? '<textarea id="post-text" class="post-area" maxlength="280" placeholder="Своя фраза на открытку">' + esc(p.customText) + "</textarea>"
      : '<p class="subtle">Берётся цитата дня. Свой текст подставит то, что напишешь.</p>') +
    '<p class="subtle" style="margin-top:14px">Картинка</p><div class="post-chips">' +
      postChip("image", "speaker", "Кто сказал", p.image) +
      postChip("image", "yurec", "Юрец", p.image) +
      postChip("image", "custom", "Своя", p.image) +
      postChip("image", "none", "Без фото", p.image) +
    "</div>" +
    (p.image === "custom"
      ? '<input id="post-file" type="file" accept="image/*" style="display:none" /><button type="button" class="btn wide gold" id="post-file-btn">' + (p.customImage ? "Заменить картинку" : "Выбрать картинку") + "</button>"
      : "") +
    '<p class="subtle" style="margin-top:14px">Формат</p><div class="post-chips">' +
      postChip("format", "jpg", "JPG", p.format) +
      postChip("format", "png", "PNG", p.format) +
    "</div>" +
    '<p class="subtle" style="margin-top:14px">Фон</p><div class="post-chips">' +
      postChip("paper", "random", "Случайный", p.paper) +
      postChip("paper", "night", "Ночь", p.paper) +
      postChip("paper", "chalk", "Мел", p.paper) +
      postChip("paper", "news", "Газета", p.paper) +
      postChip("paper", "rain", "Дождь", p.paper) +
      postChip("paper", "rust", "Ржавчина", p.paper) +
      postChip("paper", "fridge", "Холодильник", p.paper) +
      postChip("paper", "soviet", "Советский", p.paper) +
      postChip("paper", "lino", "Линолеум", p.paper) +
    "</div>" +
    '<p class="subtle" style="margin-top:14px">Узор</p><div class="post-chips">' +
      postChip("pattern", "random", "Случайный", p.pattern) +
      postChip("pattern", "stars", "Звёзды", p.pattern) +
      postChip("pattern", "dust", "Пыль", p.pattern) +
      postChip("pattern", "lines", "Линейка", p.pattern) +
      postChip("pattern", "rain", "Дождь", p.pattern) +
      postChip("pattern", "blots", "Пятна", p.pattern) +
      postChip("pattern", "bars", "Полосы", p.pattern) +
      postChip("pattern", "sun", "Солнце", p.pattern) +
      postChip("pattern", "grid", "Клетка", p.pattern) +
      postChip("pattern", "quiet", "Тихо", p.pattern) +
    "</div>" +
    '<p class="subtle" style="margin-top:14px">Папка</p>' +
    '<p class="subtle">Куда класть в галерее. По умолчанию Pictures/Yurec_Xuec.</p>' +
    '<input id="post-path" class="post-path" value="' + esc(p.path) + '" />' +
    '<p class="subtle" id="post-path-lab">' + esc(postFolder(p)) + "</p>" +
    '<p class="subtle" style="margin-top:14px">Размеры. Тяни ползунок — превью внизу меняется сразу.</p>' +
    postScaleRow("quote", "Шрифт цитаты", 50, 180, p.quote) +
    postScaleRow("author", "Шрифт автора", 50, 200, p.author) +
    postScaleRow("caption", "Шрифт подписи", 50, 200, p.caption) +
    postScaleRow("stamp", "Размер печати", 40, 200, p.stamp) +
    postScaleRow("photo", "Размер картинки", 40, 150, p.photo) +
    postScaleRow("plate", "Фон текста", 60, 170, p.plate) +
    postScaleRow("frame", "Рамка", 30, 220, p.frame) +
    '<canvas id="post-preview" class="post-preview" width="1080" height="1440"></canvas>' +
    '<button type="button" class="btn wide gold" data-post="roll">Другой вариант</button>' +
  "</section>";
  return html;
}
// bindPostcard: Клики чипов, ползунки и файл фото пишут yurec-postcard и зовут drawPostPreview.
function bindPostcard() {
  var nodes = document.querySelectorAll("[data-post]");
  var i;
  for (i = 0; i < nodes.length; i++) {
    nodes[i].addEventListener("click", function () {
      var key = this.getAttribute("data-post");
      var val = this.getAttribute("data-val");
      if (key === "roll") {
        writePostcard({ roll: (readPostcard().roll || 1) + 1 });
        drawPostPreview();
        return;
      }
      if (key === "on") {
        writePostcard({ on: !readPostcard().on });
        paint();
        return;
      }
      var patch = {};
      patch[key] = val;
      writePostcard(patch);
      paint();
    });
  }
  var area = document.getElementById("post-text");
  if (area) area.addEventListener("input", function () {
    writePostcard({ customText: area.value });
    drawPostPreview();
  });
  var path = document.getElementById("post-path");
  if (path) path.addEventListener("change", function () {
    var next = writePostcard({ path: path.value });
    path.value = next.path;
    var lab = document.getElementById("post-path-lab");
    if (lab) lab.textContent = postFolder(next);
  });
  var file = document.getElementById("post-file");
  on($("#post-file-btn"), "click", function () { if (file) file.click(); });
  if (file) file.addEventListener("change", function () {
    var f = file.files && file.files[0];
    file.value = "";
    if (!f) return;
    shrinkPostFile(f, function (url) {
      if (!url) return;
      writePostcard({ customImage: url, image: "custom" });
      paint();
    });
  });
  var scales = document.querySelectorAll("[data-scale]");
  var si;
  for (si = 0; si < scales.length; si++) {
    scales[si].addEventListener("input", function () {
      var key = this.getAttribute("data-scale");
      var n = Number(this.value);
      var patch = {};
      patch[key] = n;
      writePostcard(patch);
      var lab = document.querySelector('[data-scale-lab="' + key + '"]');
      if (lab) lab.textContent = n + "%";
      drawPostPreview();
    });
  }
  drawPostPreview();
}
// sharePostcard: Собирает jpg или png и отдаёт нативу либо скачивает. forceRandom мешает зерно.
function sharePostcard(text, speaker, speakerId, done, forceRandom) {
  var prefs = readPostcard();
  if (forceRandom) {
    prefs = {
      on: true,
      font: "random",
      textMode: prefs.textMode,
      customText: prefs.customText,
      image: prefs.image,
      customImage: prefs.customImage,
      format: prefs.format,
      path: prefs.path,
      paper: "random",
      pattern: "random",
      roll: ((Date.now() / 1000) | 0) + (prefs.roll || 1)
    };
  }
  var folder = postFolder(prefs);
  if (!forceRandom && !prefs.on) { if (done) done("off"); return; }
  var canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1440;
  var ctx = canvas.getContext("2d");
  if (!ctx) { if (done) done("fail"); return; }
  var body = postBody(prefs, text);
  var ext = prefs.format === "png" ? "png" : "jpg";
  var mime = ext === "png" ? "image/png" : "image/jpeg";
  // finish: Внутри sharePostcard: blob в файл или savePostcard. Пустой blob — fail.
  function finish(blob) {
    if (!blob) { if (done) done("fail"); return; }
    var reader = new FileReader();
    reader.onload = function () {
      var raw = String(reader.result || "");
      var b64 = raw.indexOf(",") >= 0 ? raw.split(",")[1] : raw;
      var saved = false;
      var meta = JSON.stringify({ folder: cleanPostPath(prefs.path), ext: ext, mime: mime });
      try {
        if (window.YurecNative && typeof window.YurecNative.savePostcard === "function") {
          saved = window.YurecNative.savePostcard(b64, meta) === "ok";
        }
      } catch (e) {
        try {
          if (window.YurecNative && typeof window.YurecNative.savePostcard === "function") {
            saved = window.YurecNative.savePostcard(b64) === "ok";
          }
        } catch (e2) {}
      }
      var file = new File([blob], "shotman-otkrytka." + ext, { type: mime });
      var shared = false;
      if (!saved && navigator.canShare && navigator.canShare({ files: [file] }) && navigator.share) {
        shared = true;
        navigator.share({ files: [file], title: "Открытка со Шотмана", text: body }).catch(function () {});
      } else if (!saved) {
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = "shotman-otkrytka." + ext;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
      }
      if (done) done(saved ? "gallery" : shared ? "shared" : "file");
    };
    reader.readAsDataURL(blob);
  }
  // paint: Внутри sharePostcard: рисует открытку и кладёт её в blob. Это не роутер paint.
  function paint(img, scene) {
    paintPostcard(ctx, img, body, speaker, prefs, seed, scene);
    canvas.toBlob(finish, mime, ext === "png" ? undefined : 0.92);
  }
  var seed = (Date.now() ^ (prefs.roll * 997)) >>> 0;
  var src = postImageSrc(prefs, speakerId);
  loadPostPair(src, postSceneSrc(seed), paint);
}
// widgetPostcard: Открытка для виджета: цитата дня или свой текст, затем sharePostcard.
function widgetPostcard(text, speaker) {
  var day = citatOfDay();
  var line = String(text || (day && day.text) || "").replace(/^\s+|\s+$/g, "");
  var who = String(speaker || (day && day.speaker) || "Юрец");
  var whoId = (day && day.speaker === who && day.speakerId) ? day.speakerId : "yurec";
  if (!line) return;
  sharePostcard(line, who, whoId, function (how) {
    var note = how === "gallery" ? "Открытка в галерее" : (how === "file" || how === "shared" ? "Открытка собрана" : "Открытка не сохранилась");
    try { if (window.YurecNative && window.YurecNative.toast) window.YurecNative.toast(note); } catch (e) {}
    if (how === "gallery" || how === "file" || how === "shared") {
      try { if (window.YurecNative && window.YurecNative.hush) window.YurecNative.hush(); } catch (e2) {}
    }
  }, true);
}
// lockCopy: Снимает выделение вне полей ввода. Копировать можно только текст рассказа и input.
function lockCopy() {
  document.addEventListener("selectionchange", function () {
    var sel = window.getSelection();
    if (!sel || sel.isCollapsed) return;
    var node = sel.anchorNode;
    var el = node && node.nodeType === 3 ? node.parentElement : node;
    if (!el || !el.closest) return;
    if (el.closest(".reader .body, .story-copy, input, textarea")) return;
    try { sel.removeAllRanges(); } catch (e) {}
  });
  document.addEventListener("contextmenu", function (e) {
    var el = e.target;
    if (el && el.closest && el.closest(".reader .body, .story-copy, input, textarea")) return;
    e.preventDefault();
  });
}
// playWalkVoice: Голос прогулки, если SOUND не выключен. Один Audio на всё окно.
function playWalkVoice(src) {
  try { if (localStorage.getItem("yurec-sound") === "0") return; } catch (e) {}
  if (!src) return;
  try {
    if (!window._walkAudio) window._walkAudio = new Audio();
    window._walkAudio.src = src;
    window._walkAudio.play().catch(function () {});
  } catch (e2) {}
}
// renderWall: Экран стены подъезда из yurec-wall. Назад ведёт к героям.
function renderWall() {
  var notes = readWall();
  var html = '<a class="back" href="#/characters">← К героям</a>';
  html += '<p class="kicker" style="margin-top:12px">Подъезд</p><h2 style="font-size:28px;margin-top:6px">Стена</h2>';
  html += '<p class="muted" style="font-family:var(--serif);font-size:16px;line-height:1.55;margin-top:8px">Мел только на этом телефоне. Чужих комментариев нет. Надписи уезжают вместе со справкой из настроек.</p>';
  html += '<section class="wall"><a class="paradnaya-go" href="#/paradnaya">Посетить парадную</a><ul style="list-style:none;padding:0;margin:0">';
  if (!notes.length) html += '<li><p class="muted">Стена голая. Сосед ещё не видел.</p></li>';
  for (var i = 0; i < notes.length; i++) {
    html += '<li><p>' + esc(notes[i].text) + '</p><button type="button" class="x" data-wall="' + esc(notes[i].id) + '" aria-label="Стереть">×</button></li>';
  }
  html += '</ul><form id="wall-form"><input id="wall-in" maxlength="120" placeholder="Написать мелом…" /><button type="submit">Мел</button></form></section>';
  return shell(html, "chars");
}
// bindWall: Форма стены: режет пробелы, пишет yurec-wall и перерисовывает.
function bindWall() {
  var form = document.getElementById("wall-form");
  if (form) form.addEventListener("submit", function (e) {
    e.preventDefault();
    var inp = document.getElementById("wall-in");
    var t = String((inp && inp.value) || "").replace(/\s+/g, " ").replace(/^\s+|\s+$/g, "").slice(0, 120);
    if (!t) return;
    var next = [{ id: String(Date.now()), text: t, at: Date.now() }].concat(readWall()).slice(0, 40);
    writeWall(next);
    paint();
  });
  var xs = document.querySelectorAll("[data-wall]");
  for (var i = 0; i < xs.length; i++) xs[i].addEventListener("click", function () {
    var id = this.getAttribute("data-wall");
    writeWall(readWall().filter(function (n) { return String(n.id) !== id; }));
    paint();
  });
}
// renderParadnaya: Полноэкранный iframe game/paradnaya. Назад — на стену.
function renderParadnaya() {
  var v = (APP && APP.version) ? APP.version : "";
  return '<div class="paradnaya-page"><a class="paradnaya-back" href="#/wall">← К стене</a><iframe class="paradnaya-frame" src="game/paradnaya.html' + (v ? ("?v=" + v) : "") + '" title="Парадная из нулевых"></iframe></div>';
}
// renderHome: Главная: продолжить LAST_KEY, приветствие, цитата дня и открытка.
function renderHome() {
  var list = filtered();
  var last = null;
  try { last = JSON.parse(localStorage.getItem(LAST_KEY) || "null"); } catch (e) {}
  var cont = last ? bySlug(last.slug) : null;
  var bsrc = BANNER[state.kind] || BANNER.all;
  var html = '<section class="hero" data-zoom="' + bsrc + '" role="button" aria-label="Открыть баннер"><img src="' + bsrc + '" alt="" /><div class="cap">' +
    '<div class="kicker">Сборник рассказов</div><h2>Жизнь Юрца</h2>' +
    '<p class="muted">рассказы · ролики · песни · игры</p></div></section>';
  html += '<p class="morn">' + esc(yardMorning()) + "</p>";
  if (CITATS && CITATS.length) {
    var qd = citatOfDay();
    if (qd) {
      html += '<div class="card quote-day" data-tour="citat-day">' +
        '<a href="#/citats">' +
        '<div class="kicker">Цитата дня</div>' +
        '<p class="quote-text">«' + esc(qd.text) + '»</p>' +
        '<p class="subtle">' + esc(qd.speaker) + " · " + CITATS.length + " в цитатнике</p></a>" +
        (readPostcard().on
          ? '<button type="button" class="post-link" id="post-day" data-txt="' + esc(qd.text) + '" data-who="' + esc(qd.speaker) + '" data-id="' + esc(qd.speakerId || "") + '">Открытка</button>' +
            '<p class="post-note" id="post-note" hidden></p>'
          : "") +
        "</div>";
    }
  }
  if (cont && last && last.percent > 3 && last.percent < 99) {
    html += '<a class="card" href="#/story/' + esc(cont.slug) + '"><div class="kicker">Продолжить</div><h2>' +
      esc(cont.title) + "</h2></a>";
  }
  html += '<div class="home-sticky" data-tour="home-tools">';
  html += '<input class="search" id="q" placeholder="Найти Юрца, Зинаиду, Гошу…" value="' + esc(state.q) + '" />';
  html += '<div class="chips" id="chips">';
  for (var i = 0; i < KINDS.length; i++) {
    var id = KINDS[i][0];
    var label = KINDS[i][1];
    html += '<button class="chip' + (state.kind === id ? " on" : "") + '" data-kind="' + id + '">' + label + "</button>";
  }
  html += '<button class="chip" id="rand">Случайный</button></div>';
  html += '<div class="statrow"><span class="stat">' + ruCount(list.length, state.kind) + "</span>" +
    '<div class="sort-actions"><button class="chip sort-chip" id="sort">' + sortLabel() + "</button>" +
    '<a class="btn tg" href="' + TG + '">Канал</a></div></div></div>';
  html += '<div id="list" class="board">';
  if (!list.length) html += '<p class="empty">По этому запросу на Шотмана тишина.</p>';
  else for (var j = 0; j < list.length; j++) html += card(list[j]);
  html += "</div>";
  return shell(html, "home");
}

// parseSms: Режет текст SMS на вступление и реплики. Формат строки смотрит по началу.
function parseSms(body) {
  var lines = String(body || "").split("\n");
  var intro = [];
  var messages = [];
  var cur = null;
  var started = false;
  var dateRe = /^(\d{1,2} [а-яёА-ЯЁ]+ \d{4}, \d{1,2}:\d{2})(?:\s*[:—]\s*(.*))?$/;
  for (var i = 0; i < lines.length; i++) {
    var line = lines[i].replace(/^\s+|\s+$/g, "");
    var m = line.match(dateRe);
    if (m) {
      if (cur && cur.text) messages.push(cur);
      cur = { at: m[1], text: m[2] ? m[2].replace(/^\s+|\s+$/g, "") : "" };
      started = true;
    } else if (!started) {
      if (line) intro.push(line);
    } else if (!line) {
      if (cur && cur.text) { messages.push(cur); cur = null; }
    } else if (cur) {
      cur.text = cur.text ? cur.text + "\n" + line : line;
    }
  }
  if (cur && cur.text) messages.push(cur);
  return { intro: intro, messages: messages };
}

var storyFind = { slug: "", q: "", i: 0, n: 0 };

// markEsc: Подсветка поиска в куске текста через fold. Нет запроса — просто esc.
function markEsc(text, q, acc) {
  var raw = String(text || "");
  if (!q) return esc(raw);
  var fq = fold(q);
  var ft = fold(raw);
  if (!fq) return esc(raw);
  var html = "";
  var last = 0;
  var i = 0;
  while (i <= ft.length - fq.length) {
    var p = ft.indexOf(fq, i);
    if (p < 0) break;
    html += esc(raw.slice(last, p));
    var cls = acc.n === acc.cur ? "find-cur" : "find-hit";
    html += '<mark class="' + cls + '" data-find="' + acc.n + '">' + esc(raw.slice(p, p + fq.length)) + "</mark>";
    acc.n += 1;
    last = p + fq.length;
    i = last;
  }
  html += esc(raw.slice(last));
  return html;
}

var STORY_PLACES = [
  "строительный гипермаркет «Олимпик»",
  "строительного гипермаркета «Олимпик»",
  "строительный магазин «Олимпик»",
  "строительного магазина «Олимпик»",
  "строймага «Олимпик»",
  "строймаге «Олимпик»",
  "улица Шотмана",
  "улице Шотмана",
  "улицы Шотмана",
  "улицу Шотмана",
  "переулок Челиева",
  "переулке Челиева",
  "переулка Челиева",
  "Искровский проспект",
  "Искровском проспекте",
  "Искровского проспекта",
  "Невский район",
  "Невском районе",
  "Невского района",
  "Санкт-Петербург",
  "Центр занятости",
  "Центре занятости",
  "Центра занятости",
  "Красного & Белого",
  "Красное & Белое",
  "ларёк Анжелы",
  "ларьке Анжелы",
  "ларька Анжелы",
  "шавермечная",
  "шавермечную",
  "шавермечной",
  "Максидоме",
  "Максидома",
  "Максидом",
  "Пятёрочке",
  "Пятёрочки",
  "Пятёрочку",
  "Пятёрочка",
  "«Олимпик»",
  '"Олимпик"',
  "Олимпика",
  "Олимпике",
  "Олимпик",
  "Дикси",
  "МФЦ",
  "«Лента»",
  '"Лента"',
  "«Магнит»",
  '"Магнит"',
  "Магните",
  "Шотмана",
  "Челиева",
  "Ленты"
].slice().sort(function (a, b) { return b.length - a.length; });

// isStoryLetter: Буква или цифра, включая ё. Граница слова для мест в тексте.
function isStoryLetter(ch) {
  return /[A-Za-zА-Яа-яЁё0-9]/.test(ch || "");
}

// collectPlaceRanges: Диапазоны имён мест из STORY_PLACES, не задевая середину слова.
function collectPlaceRanges(text) {
  var used = [];
  var i;
  for (i = 0; i < text.length; i++) used[i] = 0;
  var out = [];
  var n, p, ok, k;
  for (n = 0; n < STORY_PLACES.length; n++) {
    var needle = STORY_PLACES[n];
    i = 0;
    while (i <= text.length - needle.length) {
      p = text.indexOf(needle, i);
      if (p < 0) break;
      ok = !isStoryLetter(text.charAt(p - 1)) && !isStoryLetter(text.charAt(p + needle.length));
      if (ok) {
        for (k = p; k < p + needle.length; k++) if (used[k]) { ok = false; break; }
      }
      if (ok) {
        for (k = p; k < p + needle.length; k++) used[k] = 1;
        out.push([p, p + needle.length]);
      }
      i = p + 1;
    }
  }
  out.sort(function (a, b) { return a[0] - b[0]; });
  return out;
}

// collectQuoteRanges: Диапазоны «ёлочек» и прямых кавычек. Их потом рисуют курсивом.
function collectQuoteRanges(text) {
  var out = [];
  var re = /«[^»]{1,500}»|"[^"]{1,500}"/g;
  var m;
  while ((m = re.exec(text))) {
    if (m[0].length >= 3) out.push([m.index, m.index + m[0].length]);
  }
  return out;
}

// isSceneHead: Абзац-шапка сцены: короткий, без тире и без глаголов речи.
function isSceneHead(p) {
  var s = String(p || "").replace(/^\s+|\s+$/g, "");
  if (!s || s.indexOf("\n") >= 0 || s.length > 92 || s.length < 4 || s.charAt(0) === "—") return false;
  if (/сказала|хмыкнула|вопит/.test(s)) return false;
  if (/^(Санкт-Петербург|Петербург,|\d{4} год|Январ|Феврал|Март |Март:|Апрел|Май \d|Июн|Июл|Август|Сентябр|Октябр|Ноябр|Декабр|Раннее |Поздн|Глубокая ночь|Ночь |Утро |Вечер|День |Через |Спустя |На следующий|Лебединый трип|Максидом как|Финал сцены|Шутка|Эпилог:|Версия \d|Мысли Юрца|Одноразовый анекдот|Рабочие будни|Условия работы|Туалет и еда|Разговоры с Женей|Любовь в пещерном|Середина декабря|Ноябрь-декабрь|ЧЕРНОВИК|📰|Склад |Погрузочная зона|Строительный гипермаркет)/.test(s)) return true;
  if (/^(Январ|Феврал|Март|Апрел|Май|Июн|Июл|Август|Сентябр|Октябр|Ноябр|Декабр).{0,40}: /.test(s) && s.length < 85) return true;
  if (/^\d{4} год: /.test(s)) return true;
  return false;
}

// inRange: Индекс диапазона, куда целиком попал кусок. Мимо — минус один.
function inRange(ranges, a, b) {
  var i;
  for (i = 0; i < ranges.length; i++) {
    if (a >= ranges[i][0] && b <= ranges[i][1]) return i;
  }
  return -1;
}

// formatEsc: HTML абзаца: поиск, курсив цитат и жирные места. Счёт попаданий копит acc.
function formatEsc(raw, q, acc) {
  var text = String(raw || "");
  var marks = [];
  if (q) {
    var fq = fold(q);
    var ft = fold(text);
    if (fq) {
      var i = 0;
      while (i <= ft.length - fq.length) {
        var p = ft.indexOf(fq, i);
        if (p < 0) break;
        marks.push([p, p + fq.length]);
        i = p + fq.length;
      }
    }
  }
  var quotes = collectQuoteRanges(text);
  var places = collectPlaceRanges(text);
  var bounds = { 0: 1 };
  bounds[text.length] = 1;
  // addB: Внутри formatEsc: ставит границы разреза текста в словарь bounds.
  function addB(a, b) { bounds[a] = 1; bounds[b] = 1; }
  var r;
  for (r = 0; r < marks.length; r++) addB(marks[r][0], marks[r][1]);
  for (r = 0; r < quotes.length; r++) addB(quotes[r][0], quotes[r][1]);
  for (r = 0; r < places.length; r++) addB(places[r][0], places[r][1]);
  var pts = Object.keys(bounds).map(Number).sort(function (a, b) { return a - b; });
  var html = "";
  var startN = acc.n;
  for (r = 0; r < pts.length - 1; r++) {
    var a = pts[r];
    var b = pts[r + 1];
    if (a >= b) continue;
    var slice = text.slice(a, b);
    if (!slice) continue;
    var italic = inRange(quotes, a, b) >= 0;
    var bold = inRange(places, a, b) >= 0;
    var mi = inRange(marks, a, b);
    var piece = esc(slice);
    if (mi >= 0) {
      var cls = (startN + mi) === acc.cur ? "find-cur" : "find-hit";
      piece = '<mark class="' + cls + '" data-find="' + (startN + mi) + '">' + piece + "</mark>";
    }
    if (bold) piece = "<b>" + piece + "</b>";
    if (italic) piece = "<i>" + piece + "</i>";
    html += piece;
  }
  acc.n = startN + marks.length;
  return html;
}

// storyBodyHtml: Тело рассказа: SMS отдельно, сцены и абзацы через formatEsc.
function storyBodyHtml(s, q, cur) {
  var acc = { n: 0, cur: cur || 0 };
  var html = "";
  var ii, p;
  if (s.kind === "sms") {
    var sms = parseSms(s.body);
    if (!sms.messages.length) {
      var chunks0 = String(s.body || "").split(/\n{2,}/);
      for (ii = 0; ii < chunks0.length; ii++) {
        p = chunks0[ii].replace(/^\s+|\s+$/g, "");
        if (p) html += "<p" + (isSceneHead(p) ? ' class="scene-head"' : "") + ">" + formatEsc(p, q, acc) + "</p>";
      }
    } else {
      for (ii = 0; ii < sms.intro.length; ii++) {
        html += "<p" + (isSceneHead(sms.intro[ii]) ? ' class="scene-head"' : "") + ">" + formatEsc(sms.intro[ii], q, acc) + "</p>";
      }
      html += '<p class="subtle" style="margin:8px 0 12px">' + sms.messages.length + " SMS · Fly</p>";
      html += '<ol class="sms">';
      for (ii = 0; ii < sms.messages.length; ii++) {
        html += '<li><span class="when">' + esc(sms.messages[ii].at) + '</span><span class="bubble">' +
          formatEsc(sms.messages[ii].text, q, acc) + "</span></li>";
      }
      html += "</ol>";
    }
  } else {
    var chunks = String(s.body || "").split(/\n{2,}/);
    for (var i = 0; i < chunks.length; i++) {
      p = chunks[i].replace(/^\s+|\s+$/g, "");
      if (!p) continue;
      if (/^слушать на (youtube|ютуб)/i.test(p)) continue;
      html += "<p" + (isSceneHead(p) ? ' class="scene-head"' : "") + ">" + formatEsc(p, q, acc) + "</p>";
    }
  }
  storyFind.n = acc.n;
  return html;
}

// jumpToFind: Прокручивает читалку к текущей mark.find-cur.
function jumpToFind() {
  var el = document.querySelector("mark.find-cur");
  if (!el) el = document.querySelector('mark[data-find="' + storyFind.i + '"]');
  var reader = document.getElementById("reader");
  if (!el || !reader) return;
  var top = el.getBoundingClientRect().top - reader.getBoundingClientRect().top + reader.scrollTop;
  var next = top - reader.clientHeight / 2 + el.offsetHeight / 2;
  if (next < 0) next = 0;
  var max = reader.scrollHeight - reader.clientHeight;
  if (next > max) next = max;
  reader.scrollTop = next;
}
// applyStoryFind: Пересобирает тело с подсветкой и прыгает к совпадению. Номер крутится по кругу.
function applyStoryFind() {
  var body = $("#body");
  var s = bySlug(storyFind.slug);
  if (!body || !s) return;
  if (storyFind.n > 0) storyFind.i = ((storyFind.i % storyFind.n) + storyFind.n) % storyFind.n;
  else storyFind.i = 0;
  body.innerHTML = storyBodyHtml(s, storyFind.q, storyFind.i);
  var stat = $("#findstat");
  if (stat) {
    var q = String(storyFind.q || "").replace(/^\s+|\s+$/g, "");
    if (!q) stat.textContent = "";
    else if (!storyFind.n) stat.textContent = "нет";
    else stat.textContent = (storyFind.i + 1) + " / " + storyFind.n;
  }
  var next = $("#findnext");
  if (next) next.style.display = String(storyFind.q || "").replace(/^\s+|\s+$/g, "") ? "" : "none";
  if (storyFind.n > 0) {
    jumpToFind();
    window.requestAnimationFrame(jumpToFind);
    window.setTimeout(jumpToFind, 140);
  }
}

// readFontSize: Кегль из FONT_KEY, от 8 до 32. Мусор становится 19.
function readFontSize() {
  var n = 19;
  try { n = Number(localStorage.getItem(FONT_KEY) || 19); } catch (e) {}
  if (!(n >= 8 && n <= 32)) n = 19;
  return Math.round(n);
}

// readFontSource: Откуда кегль: slider, keys или reset. Ключ yurec-font-src.
function readFontSource() {
  var s = "reset";
  try { s = localStorage.getItem("yurec-font-src") || "reset"; } catch (e) {}
  if (s !== "slider" && s !== "keys") s = "reset";
  return s;
}

// readFontFace: Гарнитура из yurec-font-face. Нет в списке — default.
function readFontFace() {
  var id = "default";
  try { id = localStorage.getItem("yurec-font-face") || "default"; } catch (e) {}
  var faces = fontFaces();
  var i;
  for (i = 0; i < faces.length; i++) if (faces[i].id === id) return faces[i];
  return faces[0];
}
// fontFaces: Список гарнитур читалки: id, подпись и stack. Сюда добавлять новый шрифт.
function fontFaces() {
  return [
    { id: "default", label: "Стандартный", stack: '"Noto Serif", Georgia, serif' },
    { id: "system", label: "Системный", stack: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif' },
    { id: "roboto", label: "Roboto", stack: 'Roboto, "Noto Sans", Arial, sans-serif' },
    { id: "arial", label: "Arial", stack: "Arial, Helvetica, sans-serif" },
    { id: "georgia", label: "Georgia", stack: "Georgia, serif" },
    { id: "times", label: "Times", stack: '"Times New Roman", Times, serif' },
    { id: "verdana", label: "Verdana", stack: "Verdana, Geneva, sans-serif" },
    { id: "trebuchet", label: "Trebuchet", stack: '"Trebuchet MS", sans-serif' },
    { id: "courier", label: "Courier", stack: '"Courier New", Courier, monospace' },
    { id: "palatino", label: "Palatino", stack: 'Palatino, "Palatino Linotype", "Book Antiqua", serif' },
    { id: "ubuntu", label: "Ubuntu", stack: '"Yurec Ubuntu", Ubuntu, sans-serif' },
    { id: "comic", label: "Comic", stack: '"Comic Sans MS", "Yurec Comic", "Comic Sans", cursive' }
  ];
}
// writeFontFace: Пишет yurec-font-face, только если id есть в fontFaces.
function writeFontFace(id) {
  var face = readFontFace();
  var faces = fontFaces(), i;
  for (i = 0; i < faces.length; i++) if (faces[i].id === id) face = faces[i];
  try { localStorage.setItem("yurec-font-face", face.id); } catch (e) {}
  return face;
}
// writeFontSize: Пишет FONT_KEY и yurec-font-src. reset всегда ставит 19.
function writeFontSize(n, src) {
  var next = src === "reset" ? 19 : Math.max(8, Math.min(32, Math.round(Number(n) || 19)));
  try {
    localStorage.setItem(FONT_KEY, String(next));
    localStorage.setItem("yurec-font-src", src === "slider" || src === "keys" ? src : "reset");
  } catch (e) {}
  return next;
}

// renderStory: Экран рассказа: шапка, тело, закладка, шрифт и оффлайн. Нет slug — пустая заглушка.
function renderStory(slug) {
  var s = bySlug(slug);
  if (!s) return shell('<p class="empty">Этого рассказа нет. <a href="#/">Назад</a></p>', "home");
  if (storyFind.slug !== s.slug) {
    storyFind.slug = s.slug;
    storyFind.q = String(state.q || "").replace(/^\s+|\s+$/g, "");
    storyFind.i = 0;
    storyFind.n = 0;
  }
  var saved = books().indexOf(s.slug) !== -1;
  var paper = resolveTheme() === "light";
  var scrubOn = showScrub();
  var font = readFontSize();
  var bodyHtml = storyBodyHtml(s, storyFind.q, storyFind.i);
  var findStat = "";
  var qshow = String(storyFind.q || "").replace(/^\s+|\s+$/g, "");
  if (qshow) findStat = storyFind.n ? (storyFind.i + 1) + " / " + storyFind.n : "нет";
  var findBar = '<div class="findbar sticky-find">' +
    '<input class="search" id="findq" placeholder="Найти в рассказе…" value="' + esc(storyFind.q) + '" aria-label="Найти в рассказе" />' +
    '<span id="findstat" class="subtle">' + esc(findStat) + "</span>" +
    '<button type="button" class="btn ghost" id="findnext"' + (qshow ? "" : ' style="display:none"') + ">Далее</button></div>";
  var eps = stories.filter(function (x) { return x.kind === "episode"; });
  var idx = -1;
  for (var k = 0; k < eps.length; k++) if (eps[k].slug === s.slug) idx = k;
  var prev = idx > 0 ? eps[idx - 1] : null;
  var next = idx >= 0 && idx < eps.length - 1 ? eps[idx + 1] : null;
  var links = '<div class="links row3">';
  var ytLbl = "YouTube";
  var tgLbl = "Telegram";
  var ytHtml = "";
  var tgHtml = "";
  if (s.paid) {
    if (isPaid()) {
      var href = s.youtubeId ? ("https://www.youtube.com/watch?v=" + esc(s.youtubeId)) : YT;
      ytHtml = '<a class="btn yt" href="' + href + '">' + ytLbl + "</a>";
    } else {
      ytHtml = '<button class="btn yt" id="paid-open">' + ytLbl + "</button>";
    }
  } else if (s.youtubeId) {
    ytHtml = '<a class="btn yt" href="https://www.youtube.com/watch?v=' + esc(s.youtubeId) + '">' + ytLbl + "</a>";
  }
  if (s.telegramUrl) tgHtml = '<a class="btn tg" href="' + esc(s.telegramUrl) + '">' + tgLbl + "</a>";
  else if (s.telegramId) tgHtml = '<a class="btn tg" href="' + TG + "/" + s.telegramId + '">' + tgLbl + "</a>";
  else tgHtml = '<span class="btn ghost">Telegram</span>';
  links += tgHtml + ytHtml;
  links += offlineBtnHtml(offlineItemForStory(s));
  links += "</div>";
  if (s.kind === "sms" && s.youtubeId) {
    links += '<a class="yt-cover" href="https://www.youtube.com/watch?v=' + esc(s.youtubeId) + '"><img src="thumbs/' + esc(s.slug) + '.jpg" alt="" /></a>';
  }
  var nav = '<nav class="links" style="margin-top:32px">';
  if (prev) nav += '<a class="btn ghost" href="#/story/' + esc(prev.slug) + '">← ' + esc(prev.title) + "</a>";
  if (next) nav += '<a class="btn ghost" href="#/story/' + esc(next.slug) + '">' + esc(next.title) + " →</a>";
  nav += "</nav>";
  return '<div class="reader' + (paper ? " paper" : "") + (scrubOn ? " has-scrub" : "") + '" id="reader">' +
    '<header class="rbar">' +
    '<button class="iconbtn" id="back" aria-label="Назад">←</button>' +
    '<div style="min-width:0;flex:1"><div class="kicker' + (s.kind === "episode" ? " ep" : "") + '">' + esc(formatCode(s)) + "</div>" +
    '<div class="brand" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(s.title) + "</div></div>" +
    '<button class="iconbtn" id="font" aria-label="Шрифт">A±</button>' +
    '<button class="iconbtn" id="paper" aria-label="Тема оформления">' +
    (paper ? iconMoon() : iconSun()) + "</button>" +
    '<button class="iconbtn" id="book" aria-label="Закладка">' + iconBook(saved) + "</button>" +
    "</header><article class='article'>" +
    '<p class="kicker">' + esc(KIND_LABEL[s.kind] || "") + (s.date ? " · " + esc(formatRuDate(s.date)) : "") + "</p>" +
    "<h1>" + esc(s.title) + "</h1>" +
    '<p class="muted">' + s.minutes + " мин " +
    '<button type="button" class="read-pill' + (isRead(s.slug) ? "" : " off") + '" id="read-toggle">' +
    (isRead(s.slug) ? "прочитано" : "не прочитано") + "</button></p>" +
    links +
    findBar +
    '<div class="body" id="body" style="font-size:' + font + "px;font-family:" + readFontFace().stack + '">' + bodyHtml + "</div>" +
    nav + "</article>" +
    (scrubOn ? '<div class="rscrub" id="rscrub" aria-hidden="true"><i class="rscrub-track"><b class="rscrub-thumb" id="rscrub-thumb"></b></i></div>' : "") +
    '<button type="button" class="totop" id="totop" aria-label="Наверх">↑</button></div>';
}

// mediaCats: Плитки архива: видео, шорты, песни, газета и остальные. Картинки лежат в media/.
function mediaCats() {
  return [
    { id: "video", kind: "episode", label: "Видео", kicker: "Радуга", image: "media/tile-video.jpg", hint: "серии" },
    { id: "shorts", kind: "short", label: "Shorts", kicker: "Лента", image: "media/tile-shorts.jpg", hint: "шортсы" },
    { id: "songs", kind: "song", label: "Песни", kicker: "Магнитофон", image: "media/tile-songs.jpg", hint: "песни" },
    { id: "cards", kind: "cards", label: "Открытки", kicker: "Почта зашквара", image: "media/tile-cards.jpg", hint: "открытки" },
    { id: "press", kind: "press", label: "Газета", kicker: "Пресса", image: "media/tile-press.jpg", hint: "выпуски" },
    { id: "call", kind: "call", label: "Звонки", kicker: "Трубка", image: "media/tile-calls.jpg", hint: "записи" },
    { id: "other", kind: "other", label: "Другое", kicker: "Альбом", image: "media/tile-other.jpg", hint: "приколы" }
  ];
}
// mediaByCat: Ролики videos, чей kind совпал с плиткой. Чужой id — пустой список.
function mediaByCat(id) {
  var cat = null, i, list = [];
  var cats = mediaCats();
  for (i = 0; i < cats.length; i++) if (cats[i].id === id) cat = cats[i];
  if (!cat) return list;
  if (id === "press") return PRESS.slice();
  if (id === "cards") return POSTCARDS.slice();
  for (i = 0; i < videos.length; i++) if (videos[i].kind === cat.kind) list.push(videos[i]);
  return list;
}
// ruMediaCount: Склонение счётчика плитки: серии, шорты, песни, выпуски.
function ruMediaCount(n, id) {
  if (id === "video") return n === 1 ? "1 серия" : (n < 5 ? n + " серии" : n + " серий");
  if (id === "shorts") return n === 1 ? "1 шортс" : n + " шортсов";
  if (id === "songs") return n === 1 ? "1 песня" : (n < 5 ? n + " песни" : n + " песен");
  if (id === "cards") return n === 1 ? "1 открытка" : (n < 5 ? n + " открытки" : n + " открыток");
  if (id === "press") return n === 1 ? "1 выпуск" : (n < 5 ? n + " выпуска" : n + " выпусков");
  if (id === "call") return n === 1 ? "1 звонок" : (n < 5 ? n + " звонка" : n + " звонков");
  return n === 1 ? "1 прикол" : (n < 5 ? n + " прикола" : n + " приколов");
}
// applyMediaOrder: Тот же applyOrder, что у ленты, для роликов.
function applyMediaOrder(list) {
  return applyOrder(list, state.sort);
}
// matchTitle: Поиск по заголовку, коду и kicker через fold.
function matchTitle(item, q) {
  if (!q) return true;
  return fold((item.title || "") + " " + (item.code || "") + " " + (item.kicker || "")).indexOf(q) !== -1;
}
// searchMediaList: Фильтрует список медиа строкой state.mq. Пустой запрос отдаёт всё.
function searchMediaList(list) {
  var q = fold(state.mq || "").replace(/^\s+|\s+$/g, "");
  if (!q) return list;
  var out = [];
  for (var i = 0; i < list.length; i++) if (matchTitle(list[i], q)) out.push(list[i]);
  return out;
}
// ytUrl: Ссылка YouTube: shorts или watch, по kind.
function ytUrl(v) {
  if (v.kind === "short") return "https://www.youtube.com/shorts/" + v.id;
  return "https://www.youtube.com/watch?v=" + v.id;
}
// isPhoto: Ролик на самом деле фото: mediaType image.
function isPhoto(v) {
  return v.mediaType === "image";
}

// renderMediaHub: Хаб #/videos: поиск и плитки разделов.
function renderMediaHub() {
  var q = fold(state.mq || "").replace(/^\s+|\s+$/g, "");
  var html = '<p class="kicker">Архив Шотмана</p><h2 style="font-size:28px;margin-top:6px">Медиа</h2>' +
    '<p class="muted" style="font-family:var(--serif);font-size:16px;line-height:1.6;margin-top:10px">Серии, шортсы, песни, газета, звонки и прочий угар. Жми плитку — внутри своя полка.</p>';
  html += '<div class="home-sticky" style="margin-top:8px"><input class="search" id="mq" placeholder="Найти по названию…" value="' + esc(state.mq || "") + '" /></div>';
  if (q) {
    var vids = searchMediaList(videos);
    var press = searchMediaList(PRESS);
    html += '<p class="stat">' + (vids.length + press.length) + " по запросу</p><div id=\"list\" class=\"board\">";
    if (!vids.length && !press.length) html += '<p class="empty">По этому запросу на Шотмана тишина.</p>';
    else {
      var i;
      for (i = 0; i < vids.length; i++) html += renderMediaCard(vids[i]);
      for (i = 0; i < press.length; i++) html += renderMediaCard(press[i], i);
    }
    html += "</div>";
    return shell(html, "videos");
  }
  html += '<div class="mgrid" data-tour="media-grid">';
  var cats = mediaCats();
  for (var i = 0; i < cats.length; i++) {
    var c = cats[i];
    var n = mediaByCat(c.id).length;
    if (c.id === "cards") {
      html += '<a class="mtile" href="#/videos/cards">' +
        '<img src="' + esc(c.image) + '" alt="" />' +
        '<div class="cap"><div class="kicker">' + esc(c.kicker) + "</div><b>" + esc(c.label) +
        "</b><span>Открыток: " + n + "</span></div></a>";
    } else {
      html += '<a class="mtile" href="#/videos/' + c.id + '">' +
        '<img src="' + esc(c.image) + '" alt="" />' +
        '<div class="cap"><div class="kicker">' + esc(c.kicker) + "</div><b>" + esc(c.label) +
        "</b><span>" + ruMediaCount(n, c.id) + "</span></div></a>";
    }
  }
  html += "</div>";
  return shell(html, "videos");
}

// renderMediaCard: Карточка ролика, фото или выпуска газеты. У выпуска своя ссылка на #/press/.
function renderMediaCard(v, i) {
  if (v.pages) {
    return '<a class="vcard issue-card' + (i % 2 ? " zebra" : "") + '" href="#/press/' + esc(v.id) + '">' +
      '<div class="pad"><h2>' + esc(pressTitle(v)) + "</h2></div></a>";
  }
  if (isPhoto(v)) {
    var src = v.kind === "call" ? "" : videoCover(v);
    var html = '<article class="vcard">';
    if (src) html += coverImgHtml(v, v.kind === "press" ? "scan" : "");
    html += '<div class="pad"><div class="meta-left"><div class="kicker' + (parseEpisodeCode(v.code, v.title) ? " ep" : "") + '">' + esc(mediaStamp(v)) + "</div>" +
      (v.storySlug ? readPillHtml(v.storySlug) : "") +
      "</div><h2>" + esc(v.title) + "</h2>";
    if (v.caption) html += '<p class="excerpt" style="-webkit-line-clamp:6">' + esc(v.caption) + "</p>";
    html += '<div class="links">';
    if (v.telegramId) html += '<a class="btn tg" href="' + TG + "/" + v.telegramId + '">' + (v.kind === "call" ? "Слушать" : "Пост в Telegram") + "</a>";
    if (v.storySlug) html += '<a class="btn ghost" href="#/story/' + esc(v.storySlug) + '">Читать</a>';
    if (v.kind === "call") html += offlineBtnHtml(offlineItemForVideo(v));
    html += "</div></div></article>";
    return html;
  }
  var watch = ytUrl(v);
  var portrait = v.kind === "short" && !v.thumb;
  var html = '<article class="vcard">' +
    coverImgHtml(v, portrait ? "portrait" : "") +
    '<div class="pad"><div class="meta-left"><div class="kicker' + (parseEpisodeCode(v.code, v.title) ? " ep" : "") + '">' + esc(mediaStamp(v)) + "</div>" +
    (v.storySlug ? readPillHtml(v.storySlug) : "") +
    "</div><h2>" + esc(v.title) + "</h2>" +
    '<div class="links">';
  if (v.storySlug && v.kind !== "short") html += '<a class="btn tg" href="#/story/' + esc(v.storySlug) + '">' + (v.kind === "song" ? "Текст" : "Читать") + "</a>";
  else if (v.telegramId) html += '<a class="btn tg" href="' + TG + "/" + v.telegramId + '">Пост в Telegram</a>';
  html += '<a class="btn yt" href="' + watch + '">' + (v.kind === "song" ? "Слушать" : "Смотреть") + "</a>";
  html += offlineBtnHtml(offlineItemForVideo(v));
  html += "</div></div></article>";
  return html;
}

// renderPostcards: Архив открыток. Ручной просмотр выдаёт медаль в любой день.
function renderPostcards() {
  var html = '<div class="sticky-sort media-sort">' +
    "<div><a class=\"back\" href=\"#/videos\">← Медиа</a>" +
    "<h2>Открытки</h2></div>" +
    '<p class="subtle">Праздничные открытки двора. Откроешь — медаль в зашкварах, даже если не тот день.</p></div>' +
    '<div class="board">';
  var i, pc;
  for (i = 0; i < POSTCARDS.length; i++) {
    pc = POSTCARDS[i];
    html += '<a class="vcard" href="#/videos/cards/' + esc(pc.id) + '" style="display:flex;gap:12px;align-items:center">' +
      '<img src="' + esc(pc.image) + '" alt="" style="width:72px;height:72px;object-fit:cover;border-radius:10px;flex-shrink:0" />' +
      '<div class="pad" style="flex:1"><div class="kicker">' + esc(pc.showOn) + '</div><h2 style="margin:0">' + esc(pc.title) + '</h2></div></a>';
  }
  html += "</div>";
  return shell(html, "videos", "cards");
}
// renderPostcardView: Одна открытка. Выдаёт медаль принудительно.
function renderPostcardView(id) {
  var pc = postcardById(id);
  if (!pc) return renderPostcards();
  awardPostcardMedal(pc);
  var html = '<a class="back" href="#/videos/cards">← К открыткам</a>' +
    '<p class="kicker" style="margin-top:12px">' + esc(pc.showOn) + '</p>' +
    '<h2 style="font-size:24px;margin-top:4px">' + esc(pc.title) + '</h2>' +
    '<img src="' + esc(pc.image) + '" alt="" style="width:100%;border-radius:16px;margin-top:12px" />' +
    '<p class="subtle" style="margin-top:12px;line-height:1.5">' + esc(pc.text) + '</p>';
  return shell(html, "videos", "cards");
}
// renderVideos: Раздел медиа по catId. Без id зовёт хаб. Сортировка и канал сверху.
function renderVideos(catId) {
  if (!catId) return renderMediaHub();
  var cats = mediaCats();
  var cat = null, i;
  for (i = 0; i < cats.length; i++) if (cats[i].id === catId) cat = cats[i];
  if (!cat) return renderMediaHub();
  if (catId === "cards") return renderPostcards();
  var list = applyMediaOrder(searchMediaList(mediaByCat(catId)));
  var ch = channelForCat(catId);
  var html = '<div class="sticky-sort media-sort">' +
    "<div><a class=\"back\" href=\"#/videos\">← Медиа</a>" +
    "<h2>" + esc(cat.label) + "</h2></div>" +
    '<input class="search" id="mq" placeholder="Найти по названию…" value="' + esc(state.mq || "") + '" />' +
    '<div class="statrow" style="margin:8px 0 0">' +
    '<span class="stat">' + esc(cat.kicker) + " · " + list.length + "</span>" +
    '<div class="sort-actions">' +
    '<button class="chip sort-chip" id="sort">' + sortLabel() + "</button>" +
    '<a class="btn ' + ch.kind + '" href="' + ch.href + '">Канал</a></div></div></div>';
  if (!list.length) html += '<p class="empty">' + (fold(state.mq || "").replace(/^\s+|\s+$/g, "") ? "По этому запросу на Шотмана тишина." : "Пока пусто. Юрец ещё не начудил.") + "</p>";
  else if (catId === "press") {
    html += '<div class="press-list">';
    for (i = 0; i < list.length; i++) html += renderMediaCard(list[i], i);
    html += "</div>";
  } else {
    html += '<div class="board">';
    for (i = 0; i < list.length; i++) html += renderMediaCard(list[i], i);
    html += "</div>";
  }
  return shell(html, "videos", catId);
}

// renderPressIssue: Один выпуск: страницы и подписи. Нет id — заглушка и ссылка к газете.
function renderPressIssue(id) {
  var issue = null, i;
  for (i = 0; i < PRESS.length; i++) if (String(PRESS[i].id) === String(id)) issue = PRESS[i];
  if (!issue) {
    return shell('<p class="empty">Этого выпуска в киоске нет.</p><a class="btn" href="#/videos/press">К газете</a>', "videos", "press");
  }
  var page = issue.pages[0];
  var src = String(page.src || "").replace(/^\//, "");
  var html = '<a class="back" href="#/videos/press">← К киоску</a>' +
    '<p class="kicker" style="margin-top:16px">' + esc(issue.kicker) + "</p>" +
    '<h2 style="font-size:28px;margin-top:4px">' + esc(pressTitle(issue)) + "</h2>" +
    '<p class="subtle" id="pager-topn" style="margin-top:8px">1 из ' + issue.pages.length + "</p>" +
    '<div class="paper-frame paper-stage" id="pager">' +
      '<img class="paper-preview paper-leaf" id="pager-img" src="' + esc(src) + '" alt="" />' +
    "</div>" +
    '<div class="paper-nav">' +
      '<button type="button" class="paper-arr" id="pager-prev" aria-label="Предыдущая полоса">‹</button>' +
      '<div class="paper-meta"><div class="kicker" id="pager-title">' + esc(page.title || "") + "</div>" +
      '<p class="subtle" id="pager-n">1 / ' + issue.pages.length + "</p></div>" +
      '<button type="button" class="paper-arr" id="pager-next" aria-label="Следующая полоса">›</button>' +
    "</div>" +
    '<p class="muted" id="pager-cap" style="font-family:var(--serif);font-size:14px;margin-top:8px">' + esc(page.caption || "") + "</p>";
  return shell(html, "videos", "press");
}

// bindPress: Листание выпуска: кнопки и свайп. Внутри show, applyPage и указатели.
function bindPress() {
  var id = decodeURIComponent((route().split("/")[2] || "").split("?")[0]);
  var issue = null, i;
  for (i = 0; i < PRESS.length; i++) if (String(PRESS[i].id) === String(id)) issue = PRESS[i];
  if (!issue) return;
  var n = issue.pages.length;
  var page = 0;
  var x0 = 0, y0 = 0, dx = 0, dy = 0, dragging = false, swiped = false, flipping = false;
  // show: Внутри bindPress: смена страницы с анимацией переворота. Без dir листает сразу.
  function show(idx, dir) {
    if (idx < 0 || idx >= n) return;
    var img = $("#pager-img");
    if (img && dir) {
      if (flipping) return;
      flipping = true;
      img.className = "paper-preview paper-leaf " + (dir === 1 ? "turn-next" : "turn-prev");
      window.setTimeout(function () {
        page = idx;
        applyPage();
      }, 220);
      window.setTimeout(function () {
        if (img) img.className = "paper-preview paper-leaf";
        flipping = false;
      }, 480);
      return;
    }
    page = idx;
    applyPage();
  }
  // applyPage: Внутри bindPress: подставляет src, номер и подпись текущей полосы.
  function applyPage() {
    var p = issue.pages[page];
    var src = String(p.src || "").replace(/^\//, "");
    var img = $("#pager-img");
    if (img) {
      img.src = src;
      img.removeAttribute("data-zoom");
    }
    var lab = $("#pager-n");
    if (lab) lab.textContent = (page + 1) + " / " + n;
    var t = $("#pager-title");
    if (t) t.textContent = p.title || "";
    var c = $("#pager-cap");
    if (c) c.textContent = p.caption || "";
    var prev = $("#pager-prev");
    var next = $("#pager-next");
    if (prev) prev.disabled = page === 0;
    if (next) next.disabled = page === n - 1;
    var topn = $("#pager-topn");
    if (topn) topn.textContent = (page + 1) + " из " + n;
  }
  show(0);
  var prevBtn = $("#pager-prev");
  var nextBtn = $("#pager-next");
  if (prevBtn) prevBtn.addEventListener("click", function (e) {
    e.preventDefault();
    e.stopPropagation();
    show(page - 1, -1);
  });
  if (nextBtn) nextBtn.addEventListener("click", function (e) {
    e.preventDefault();
    e.stopPropagation();
    show(page + 1, 1);
  });
  var pager = $("#pager");
  var img = $("#pager-img");
  if (img) img.removeAttribute("data-zoom");
  // ptrStart: Внутри bindPress: начало жеста, запоминает точку.
  function ptrStart(x, y) { dragging = true; swiped = false; x0 = x; y0 = y; dx = 0; dy = 0; }
  // ptrMove: Внутри bindPress: копит сдвиг, пока палец на полосе.
  function ptrMove(x, y) { if (!dragging) return; dx = x - x0; dy = y - y0; }
  // ptrEnd: Внутри bindPress: горизонтальный сдвиг больше 40 листает полосу.
  function ptrEnd() {
    if (!dragging) return;
    dragging = false;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) + 8) {
      swiped = true;
      if (dx < 0) show(page + 1, 1);
      else show(page - 1, -1);
    }
  }
  if (pager) {
    pager.addEventListener("pointerdown", function (e) { ptrStart(e.clientX, e.clientY); });
    pager.addEventListener("pointermove", function (e) { ptrMove(e.clientX, e.clientY); });
    pager.addEventListener("pointerup", ptrEnd);
    pager.addEventListener("pointercancel", ptrEnd);
    pager.addEventListener("touchstart", function (e) {
      if (!e.touches || !e.touches.length) return;
      ptrStart(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    pager.addEventListener("touchmove", function (e) {
      if (!e.touches || !e.touches.length) return;
      ptrMove(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    pager.addEventListener("touchend", ptrEnd);
  }
  if (img) img.addEventListener("click", function (e) {
    e.preventDefault();
    e.stopPropagation();
    if (swiped) { swiped = false; return; }
    var srcs = [];
    var i;
    for (i = 0; i < n; i++) srcs.push(String(issue.pages[i].src || "").replace(/^\//, ""));
    openZoom(String(img.getAttribute("src") || ""), srcs, page, function (idx) { show(idx); });
  });
}

// burstFireworks: Салют поверх экрана. Слушает событие после оплаты. Старый слой снимает.
function burstFireworks() {
  try {
    var root = document.getElementById("fw-dom");
    if (root && root.parentNode) root.parentNode.removeChild(root);
    root = document.createElement("div");
    root.id = "fw-dom";
    root.setAttribute("aria-hidden", "true");
    root.setAttribute("data-testid", "fireworks");
    root.style.cssText = "position:fixed;inset:0;z-index:120;pointer-events:none;overflow:hidden;";
    var colors = ["#e8c547", "#f4e4a1", "#ff6b4a", "#ffffff", "#c43b6e", "#8a9a4a"];
    var burst, i, a, dist, s, color, cx, cy, n;
    n = 8;
    for (burst = 0; burst < 6; burst++) {
      cx = 16 + Math.random() * 68;
      cy = 14 + Math.random() * 36;
      color = colors[burst % colors.length];
      for (i = 0; i < n; i++) {
        a = (Math.PI * 2 * i) / n + Math.random() * 0.2;
        dist = 4 + Math.random() * 7;
        s = document.createElement("span");
        s.className = "fw-spark";
        s.style.left = (cx + Math.cos(a) * dist) + "%";
        s.style.top = (cy + Math.sin(a) * dist * 0.55) + "%";
        s.style.background = color;
        s.style.animationDelay = burst * 140 + "ms";
        root.appendChild(s);
      }
    }
    document.body.appendChild(root);
    window.setTimeout(function () {
      var el = document.getElementById("fw-dom");
      if (el && el.parentNode) el.parentNode.removeChild(el);
    }, 2400);
  } catch (e) {}
}

// burstRain: Дождь поверх экрана. Его шлёт hideAdmin и сбросы.
function burstRain() {
  try {
    var root = document.getElementById("rain-dom");
    if (root && root.parentNode) root.parentNode.removeChild(root);
    root = document.createElement("div");
    root.id = "rain-dom";
    root.className = "rain-layer";
    root.setAttribute("aria-hidden", "true");
    root.setAttribute("data-testid", "rain");
    var i, d;
    for (i = 0; i < 42; i++) {
      d = document.createElement("span");
      d.className = "rain-drop";
      d.style.left = (Math.random() * 100) + "%";
      d.style.height = (12 + Math.random() * 16) + "px";
      d.style.animationDelay = (Math.random() * 400) + "ms";
      d.style.animationDuration = (700 + Math.random() * 700) + "ms";
      root.appendChild(d);
    }
    document.body.appendChild(root);
    window.setTimeout(function () {
      var el = document.getElementById("rain-dom");
      if (el && el.parentNode) el.parentNode.removeChild(el);
    }, 2200);
  } catch (e) {}
}

// burstMatrix: Матрица поверх экрана. Её включает открытие админки.
function burstMatrix() {
  try {
    var old = document.getElementById("matrix-dom");
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var root = document.createElement("div");
    root.id = "matrix-dom";
    root.className = "matrix-layer";
    root.setAttribute("aria-hidden", "true");
    var glyphs = "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン01";
    var i, k, s, col, text;
    for (i = 0; i < 26; i++) {
      text = "";
      for (k = 0; k < 16 + Math.floor(Math.random() * 12); k++) text += glyphs.charAt(Math.floor(Math.random() * glyphs.length)) + "\n";
      col = document.createElement("span");
      col.className = "matrix-col";
      col.textContent = text;
      col.style.left = ((i / 26) * 100) + "%";
      col.style.animationDelay = (Math.random() * 500) + "ms";
      col.style.animationDuration = (800 + Math.random() * 1100) + "ms";
      root.appendChild(col);
    }
    document.body.appendChild(root);
    window.setTimeout(function () {
      var el = document.getElementById("matrix-dom");
      if (el && el.parentNode) el.parentNode.removeChild(el);
    }, 3000);
  } catch (e2) {}
}

var ACH_ITEMS = [
  { id: "rjumka", title: "Первая рюмка", flavor: "Горло обожгло. Сага началась. Дальше — только громче.", hint: "Дочитай любой рассказ и поставь «прочитано»." },
  { id: "serii", title: "Царь линолеума", flavor: "Все серии внутри. Песни можешь орать отдельно — это уже не считается.", hint: "Прочитай все серии саги. Визиты и песни — не серии." },
  { id: "vizity", title: "Гость трёшки", flavor: "Два раза переступил порог. Третий раз Юрец уже будет звать сам.", hint: "Прочитай оба визита к Юрцу." },
  { id: "pesni", title: "Горловар", flavor: "Все припевы внутри. Соседи вызвали участкового — голос признали уликой.", hint: "Прочитай все песни саги." },
  { id: "bonus", title: "Fly пиликнул", flavor: "Кнопочный бог ответил. Юрец орёт, что это шифровка ФСБ.", hint: "Прочитай все спецвыпуски и бонусы." },
  { id: "kvest", title: "Я — Юрец", flavor: "Шкуру надел. Логика осталась в ларьке.", hint: "Пройди любой уровень Юрцовского квеста до любой концовки." },
  { id: "questall", title: "Пять шкур", flavor: "Пять раз был Юрцом. Шестой уже не отличить от оригинала.", hint: "Пройди все пять уровней квеста хотя бы до одной концовки каждый." },
  { id: "revel", title: "Каркнуть", flavor: "Гоша открыл небо. Юрец орёт, что знал с первой клетки.", hint: "Сложи золотое слово в кроссворде №1." },
  { id: "kiosk", title: "Киоск на Шотмана", flavor: "Двадцать сеток. Киоск больше не смеётся.", hint: "Разгадай все кроссворды киоска. Все двадцать." },
  { id: "povar", title: "Колобок", flavor: "Повар улетел в помойку. Первый колобок — самый вкусный.", hint: "Выиграй первый уровень Помойкобола." },
  { id: "yasher", title: "Язык из бака", flavor: "Ящер не достал. Бак остался голодный, двор рукоплещет.", hint: "Уделай Бабку-ящера в Помойкоболе." },
  { id: "fsb", title: "Купол ФСБ", flavor: "Батя пальнул. Фольга выдержала. Медаль уже в кармане.", hint: "Уделай Батю в Помойкоболе." },
  { id: "sveta", title: "Поцелуй Светки", flavor: "Королева Максидома упала. Поцелуи сами нашли рот.", hint: "Уделай Светлану в Помойкоболе." },
  { id: "zerkalo", title: "Зеркало Кости", flavor: "Выиграл у себя. Это уже не спорт — это диагноз.", hint: "Дойди до Кости в Помойкоболе и выиграй." },
  { id: "avall", title: "Шесть помоек", flavor: "Колобков больше нет. Ворота пустые, двор орёт «легенда».", hint: "Пройди все шесть уровней Помойкобола." },
  { id: "alk", title: "Харя-ракетка", flavor: "Лицо стало платформой. Кирпичи сами виноваты.", hint: "Разнеси хотя бы один двор в Алконоиде." },
  { id: "drob", title: "Дробь Бати", flavor: "Залп прошёл мимо. Батя ещё придёт, но медаль уже твоя.", hint: "Пройди девятый уровень Алконоида. Там Батя." },
  { id: "arkall", title: "Алконавт", flavor: "Десять дворов в пыль. Харя ещё служит ракеткой.", hint: "Пройди все десять уровней Алконоида." },
  { id: "zhilet", title: "Жилетка куплена", flavor: "Ключ «Легенда» подошёл. Жилетка блестит, двор завидует.", hint: "Введи лицензионный ключ. Без него двор считает тебя гостем." },
  { id: "groza", title: "Гроза над Шотманом", flavor: "Пять тычков — и сага показала второе лицо. Артхаус сам себя не включит.", hint: "Потыкай название саги в разделе «О приложении». Не сразу." }
];
var achWait = [];
var achShowing = false;

var ACH_META_KEY = "yurec-ach-meta";
var ACH_BASE_KEY = "yurec-ach-base";
// emptyAchMeta: Пустые мета-достижения: флаги, счёт цитат, герои, увиденное и повторы.
function emptyAchMeta() { return { f: {}, quotes: 0, chars: {}, seen: [], replay: {} }; }
// readAchMeta: Мета из ACH_META_KEY. Дыры заменяет пустыми полями, не падает.
function readAchMeta() {
  try {
    var raw = JSON.parse(localStorage.getItem(ACH_META_KEY) || "{}");
    return {
      f: raw.f && typeof raw.f === "object" ? raw.f : {},
      quotes: Number(raw.quotes) || 0,
      chars: raw.chars && typeof raw.chars === "object" ? raw.chars : {},
      seen: Array.isArray(raw.seen) ? raw.seen : [],
      replay: raw.replay && typeof raw.replay === "object" ? raw.replay : {}
    };
  } catch (e) { return emptyAchMeta(); }
}
// writeAchMeta: Пишет ACH_META_KEY целиком.
function writeAchMeta(m) {
  try { localStorage.setItem(ACH_META_KEY, JSON.stringify(m)); } catch (e) {}
}
// noteAchFlag: Ставит время флага, если его ещё не было, и пересчитывает достижения.
function noteAchFlag(id) {
  var m = readAchMeta();
  if (!m.f[id]) {
    m.f[id] = Date.now();
    writeAchMeta(m);
  }
  evaluateAchievements();
}
// noteAchQuote: Плюс один к счётчику прослушанных цитат и пересчёт.
function noteAchQuote() {
  var m = readAchMeta();
  m.quotes = (m.quotes || 0) + 1;
  writeAchMeta(m);
  evaluateAchievements();
}
// noteAchChar: Первый заход к герою пишет время в мета и пересчитывает.
function noteAchChar(id) {
  if (!id) return;
  var m = readAchMeta();
  if (!m.chars[id]) {
    m.chars[id] = Date.now();
    writeAchMeta(m);
  }
  evaluateAchievements();
}
// noteAchVisit: Визит маршрута: флаги экранов и первый заход в карточку героя. Удерживает yurec-ach-hold.
function noteAchVisit(path) {
  var p = String(path || "").split("?")[0];
  if (p.length > 1 && p.charAt(p.length - 1) === "/") p = p.slice(0, -1);
  try {
    var hold = sessionStorage.getItem("yurec-ach-hold") || "";
    if (hold && hold === p) return;
    if (hold) sessionStorage.removeItem("yurec-ach-hold");
  } catch (eHold) {}
  if (p === "/characters/map" || p.indexOf("/characters/map/") === 0) noteAchFlag("map");
  else if (p === "/citats" || p.indexOf("/citats/") === 0) noteAchFlag("citats");
  else if (p === "/settings") noteAchFlag("settings");
  else if (p === "/passport") noteAchFlag("passport");
  else if (p === "/donate") noteAchFlag("donate");
  else if (p === "/changelog") noteAchFlag("journal");
  else if (p === "/offline") noteAchFlag("offline");
  else if (p === "/zashkvary") noteAchFlag("zash");
  else if (p === "/wall") noteAchFlag("wall");
  else if (p === "/ideas") noteAchFlag("ideas");
  else if (p === "/channel") noteAchFlag("channel");
  else if (p === "/videos/shorts") noteAchFlag("shorts");
  else if (p === "/videos/call") noteAchFlag("calls");
  else if (p === "/game/sto") noteAchFlag("sto");
  else if (p === "/game/yt") noteAchFlag("yt");
  else if (p.indexOf("/press/") === 0 || p === "/videos/press") noteAchFlag("press");
  else if (p.indexOf("/characters/") === 0 && p !== "/characters/" && p !== "/characters") {
    var cid = decodeURIComponent((p.split("/")[2] || "").split("?")[0]);
    if (cid && cid !== "map") noteAchChar(cid);
  }
}

// achSrc: Путь картинки достижения с ?v= версии, чтобы WebView не держал старый кэш.
function achSrc(id) {
  var v = (APP && APP.version) ? APP.version : "";
  var p = (id === "cover" || id === "locked") ? ("achievements/" + id + ".jpg") : ("achievements/" + id + ".jpg");
  return p + (v ? ("?v=" + v) : "");
}
// readAchStore: Открытые достижения из ACH_KEY. Битый JSON — пустой объект.
function readAchStore() {
  try {
    var raw = JSON.parse(localStorage.getItem(ACH_KEY) || "{}");
    return raw && typeof raw === "object" ? raw : {};
  } catch (e) { return {}; }
}
// writeAchStore: Пишет ACH_KEY.
function writeAchStore(s) {
  try { localStorage.setItem(ACH_KEY, JSON.stringify(s)); } catch (e) {}
}
// isAchPeek: Режим «все открыты» на сессию: PEEK_KEY в sessionStorage.
function isAchPeek() {
  try { return sessionStorage.getItem(PEEK_KEY) === "1"; } catch (e) { return false; }
}
// setAchPeek: Включает или снимает PEEK_KEY. Это подгляд, не настоящая запись.
function setAchPeek(on) {
  try {
    if (on) sessionStorage.setItem(PEEK_KEY, "1");
    else sessionStorage.removeItem(PEEK_KEY);
  } catch (e) {}
}
// isAchieved: Достижение открыто в сторе или включён подгляд.
function isAchieved(id) {
  if (isAchPeek()) return true;
  return !!readAchStore()[id];
}
// achCount: Сколько пунктов ACH_ITEMS уже открыто. Подгляд считает все.
function achCount() {
  if (isAchPeek()) return ACH_ITEMS.length;
  var s = readAchStore(), n = 0, i;
  for (i = 0; i < ACH_ITEMS.length; i++) if (s[ACH_ITEMS[i].id]) n++;
  return n;
}
// wipeAchievements: Стирает прогресс зашкваров и связанные ключи, но помнит базу для «с нуля».
function wipeAchievements() {
  var ends = {};
  var buckets = ["day", "olimpik", "tsar", "mirage", "dinner", "crossword"];
  var cws = window.YUREC_CROSSWORDS || [];
  var i, id;
  for (i = 0; i < cws.length; i++) if (cws[i] && cws[i].id) buckets.push(cws[i].id);
  for (i = 0; i < buckets.length; i++) ends[buckets[i]] = endingsRaw(buckets[i]);
  var paid = false, theme = "", icon = "", sound = "", chat = false;
  try {
    paid = localStorage.getItem(PAID_KEY) === "1" || localStorage.getItem(DEV_KEY) === "1";
    theme = localStorage.getItem(THEME_KEY) || "";
    icon = localStorage.getItem(ICON_KEY) || "";
    sound = localStorage.getItem(SOUND_KEY) || "";
  } catch (e) {}
  try {
    var log = JSON.parse(localStorage.getItem("yurec-ai-log") || sessionStorage.getItem("yurec-ai-log") || "[]");
    if (Array.isArray(log)) for (i = 0; i < log.length; i++) if (log[i] && log[i].role === "user") chat = true;
  } catch (e2) {}
  if (readAchMeta().f.chat) chat = true;
  var base = {
    v: 1,
    read: readSlugs(),
    books: books(),
    av: winsOf("yurec-av-wins"),
    ark: winsOf("yurec-ark-wins"),
    ends: ends,
    plays: Number(localStorage.getItem("yurec-svoya-plays") || "0") || 0,
    loss: achLossCount(),
    egg: localStorage.getItem(EGG_KEY) === "1",
    paid: paid,
    theme: theme,
    icon: icon,
    sound: sound,
    chat: chat
  };
  try {
    localStorage.setItem(ACH_BASE_KEY, JSON.stringify(base));
    localStorage.setItem(ACH_KEY, "{}");
    localStorage.setItem(ACH_META_KEY, JSON.stringify(emptyAchMeta()));
  } catch (e3) {}
  try {
    sessionStorage.setItem("yurec-ach-hold", (route() || "/"));
    sessionStorage.removeItem(PEEK_KEY);
  } catch (e4) {}
}
// endingsRaw: Сырые концовки yurec-game-endings:id. Для day ещё переносит старый ключ.
function endingsRaw(id) {
  try {
    if (id === "day" && !localStorage.getItem("yurec-game-endings:day")) {
      var old = localStorage.getItem("yurec-game-endings");
      if (old) localStorage.setItem("yurec-game-endings:day", old);
    }
    var raw = JSON.parse(localStorage.getItem("yurec-game-endings:" + id) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch (e) { return []; }
}
// achBase: Снимок базы ACH_BASE_KEY версии 1. Нет или чужая версия — null.
function achBase() {
  try {
    var raw = JSON.parse(localStorage.getItem(ACH_BASE_KEY) || "null");
    if (!raw || raw.v !== 1) return null;
    return raw;
  } catch (e) { return null; }
}
// endingsOf: Концовки с учётом базы: старые плюс новые после сброса. Для условий достижений.
function endingsOf(id) {
  var cur = endingsRaw(id);
  var b = achBase();
  if (!b) return cur;
  var prev = (b.ends && b.ends[id]) || [];
  var prevSet = {};
  var i, fresh = [];
  for (i = 0; i < prev.length; i++) prevSet[prev[i]] = 1;
  for (i = 0; i < cur.length; i++) if (!prevSet[cur[i]]) fresh.push(cur[i]);
  var meta = readAchMeta();
  var extra = meta.replay && meta.replay[id] ? Number(meta.replay[id]) : 0;
  for (i = 0; i < extra; i++) fresh.push("~" + i);
  return fresh;
}
// noteAchReplay: Плюс повтор прохождения корзины, только если база уже есть.
function noteAchReplay(bucket) {
  if (!bucket || !achBase()) return;
  var m = readAchMeta();
  if (!m.replay) m.replay = {};
  m.replay[bucket] = (Number(m.replay[bucket]) || 0) + 1;
  writeAchMeta(m);
  evaluateAchievements();
}
// noteAchSeen: Помечает рассказ увиденным после базы. Повтор того же slug не считает.
function noteAchSeen(slug) {
  if (!slug || !achBase()) return;
  var m = readAchMeta();
  var i;
  for (i = 0; i < m.seen.length; i++) if (m.seen[i] === slug) return;
  m.seen.push(slug);
  writeAchMeta(m);
  evaluateAchievements();
}
// noteAchRedo: Повтор флага после базы. Без базы молчит, чтобы не выдать старое за новое.
function noteAchRedo(id) {
  if (!id || !achBase()) return;
  noteAchFlag(id);
}
// achLossCount: Сумма поражений из yurec-av-stats и yurec-ark-stats.
function achLossCount() {
  var n = 0, k;
  try {
    var avs = JSON.parse(localStorage.getItem("yurec-av-stats") || "{}");
    var arks = JSON.parse(localStorage.getItem("yurec-ark-stats") || "{}");
    for (k in avs) if (avs[k] && typeof avs[k] === "object") n += Number(avs[k].l) || 0;
    for (k in arks) if (arks[k] && typeof arks[k] === "object") n += Number(arks[k].l) || 0;
  } catch (e) {}
  return n;
}
// liveWins: Победы минус то, что уже было в базе. Для достижений «после сброса».
function liveWins(key, prev) {
  var cur = winsOf(key);
  if (!prev) return cur;
  var out = {}, k, d;
  for (k in cur) if (Object.prototype.hasOwnProperty.call(cur, k)) {
    d = Number(cur[k]) - Number(prev[k] || 0);
    if (d > 0) out[k] = d;
  }
  return out;
}
// winsOf: Объект побед по ключу. Пустой или битый — {}.
function winsOf(key) {
  try {
    var raw = JSON.parse(localStorage.getItem(key) || "{}");
    return raw && typeof raw === "object" ? raw : {};
  } catch (e) { return {}; }
}
// achLs: Строка localStorage или пусто. Мелочь для условий достижений.
function achLs(key) {
  try { return localStorage.getItem(key) || ""; } catch (e) { return ""; }
}
// achArr: JSON-массив по ключу. Не массив — пусто.
function achArr(key) {
  try {
    var raw = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch (e) { return []; }
}
// achMax: Максимум поля в массиве объектов. Нет чисел — 0.
function achMax(key, field) {
  var arr = achArr(key), i, n, best = 0;
  for (i = 0; i < arr.length; i++) {
    if (!arr[i] || typeof arr[i] !== "object") continue;
    n = Number(arr[i][field]);
    if (n > best) best = n;
  }
  return best;
}
// achLoss: Сумма поля l в объекте статистики. Битый JSON — 0.
function achLoss(key) {
  var n = 0, k, raw;
  try { raw = JSON.parse(localStorage.getItem(key) || "{}"); } catch (e) { return 0; }
  for (k in raw) if (raw[k] && typeof raw[k] === "object") n += Number(raw[k].l) || 0;
  return n;
}
// achParaChalk: Правда, если в yurec_paradnaya_final_chalk_v1 уже есть мел.
function achParaChalk() {
  try {
    var raw = JSON.parse(localStorage.getItem("yurec_paradnaya_final_chalk_v1") || "{}");
    return raw && typeof raw === "object" && Object.keys(raw).length > 0;
  } catch (e) { return false; }
}
// achPinPrefix: Была ли булавка мира с таким префиксом в yurec-world-visited.
function achPinPrefix(prefix) {
  var arr = achArr("yurec-world-visited"), i;
  for (i = 0; i < arr.length; i++) if (String(arr[i]).indexOf(prefix) === 0) return true;
  return false;
}
// achWorldNum: Число из ключа мира: голое или JSON. Мусор — 0.
function achWorldNum(key) {
  var raw = achLs(key).replace(/^\s+|\s+$/g, "");
  if (!raw) return 0;
  var n = Number(raw);
  if (!isNaN(n)) return n;
  try {
    var v = JSON.parse(raw);
    return typeof v === "number" ? v : Number(v) || 0;
  } catch (e) { return 0; }
}
// achHasPrize: Приз Ящера уже в yurec-yt-prizes.
function achHasPrize(pid) {
  return achArr("yurec-yt-prizes").indexOf(pid) !== -1;
}
// achExtra: Особые условия зашкваров, которым мало общего счётчика. Смотрит перья, зал, кроссворды.
function achExtra(id, readSize, chars) {
  var feathers, hall, i, top = 0, cws, solved, quests, bestEnds, ends, ch;
  chars = chars || {};
  if (id === "perya" || id === "porog" || id === "magistr" || id === "pyatpartiy") {
    feathers = achArr("yurec-svoya-feathers");
    hall = achArr("yurec-svoya-hall");
    for (i = 0; i < hall.length; i++) if (hall[i] && Number(hall[i].score) > top) top = Number(hall[i].score);
  }
  if (id === "perya") return feathers.length >= 10;
  if (id === "porog") return top >= 5000;
  if (id === "magistr") return top >= 15000;
  if (id === "pyatpartiy") return Number(achLs("yurec-svoya-plays") || "0") >= 5;
  if (id === "yturok") return achLs("yurec-yt-seen-tut") === "1";
  if (id === "ytline") return achHasPrize("first-line");
  if (id === "ytquad") return achHasPrize("yurtris-quad");
  if (id === "ytpyat") return achMax("yurec-yt-scores", "score") >= 5000;
  if (id === "ytdesyat") return achMax("yurec-yt-scores", "score") >= 10000;
  if (id === "ytimp") {
    if (achHasPrize("champion-10")) return true;
    try { return !!JSON.parse(achLs("yurec-yt-clears") || "{}")["10"]; } catch (e1) { return false; }
  }
  if (id === "stoigra") return !!readAchMeta().f.sto;
  if (id === "stourok") return achLs("yurec-sto-lesson") === "1";
  if (id === "stoimya") return achArr("yurec_100to1_records_v6").length >= 1;
  if (id === "stodva") return achMax("yurec_100to1_records_v6", "score") >= 150;
  if (id === "butylka") return achArr("yurec_100to1_bar_v6").length >= 1;
  if (id === "barotkryt") return achArr("yurec_100to1_bar_v6").length >= 10;
  if (id === "desyatpor") return achLoss("yurec-av-stats") + achLoss("yurec-ark-stats") >= 10;
  if (id === "zhalost") return achLoss("yurec-ark-stats") >= 3;
  if (id === "desyatsetok") {
    cws = window.YUREC_CROSSWORDS || [];
    solved = 0;
    for (i = 0; i < cws.length; i++) if (endingsOf(cws[i].id).length) solved++;
    return solved >= 10;
  }
  if (id === "trifinal") {
    quests = ["day", "olimpik", "tsar", "mirage", "dinner"];
    bestEnds = 0;
    for (i = 0; i < quests.length; i++) {
      ends = endingsOf(quests[i]).length;
      if (ends > bestEnds) bestEnds = ends;
    }
    return bestEnds >= 3;
  }
  if (id === "poldvora") return Object.keys(chars).length >= 15;
  ch = readAchMeta().f || {};
  if (id === "stena") return !!ch.wall;
  if (id === "idei") return !!ch.ideas;
  if (id === "kanal") return !!ch.channel;
  if (id === "shorty") return !!ch.shorts;
  if (id === "zvonok") return !!ch.calls;
  if (id === "vidzhet") return achLs("yurec-widget-card") === "1" || achLs("yurec-widget-interval") !== "";
  if (id === "vibr") return achLs("yurec-vibrate") === "0";
  if (id === "negasni") return achLs("yurec-keep-awake") === "0";
  if (id === "shrift") return achLs("yurec-font") !== "" && achLs("yurec-font") !== "19";
  if (id === "otkrytka") return achLs("yurec-postcard") !== "";
  if (id === "vkarmane") return achArr("yurec-offline-ids").length >= 1;
  if (id === "dvor3d") return achLs("yurec-world-yard") === "1" || achPinPrefix("yard:");
  if (id === "kvartira") return achLs("yurec-world-flat") === "1" || achPinPrefix("flat:");
  if (id === "patrul") return achWorldNum("yurec-world-best") >= 5;
  if (id === "goshapol") return achWorldNum("yurec-world-gosha-best") >= 3;
  if (id === "oborona") return achWorldNum("yurec-world-vodka-best") >= 3;
  if (id === "kosmos") return achLs("yurec-world-kosmos") === "1";
  if (id === "parad") return achLs("yurec-para-in") === "1";
  if (id === "liftok") return achLs("yurec-para-lift") === "1";
  if (id === "mel3d") return achLs("yurec-para-chalk") === "1" || achParaChalk();
  if (id === "tryapka") return achLs("yurec-para-rag") === "1" && (achLs("yurec-para-chalk") === "1" || achParaChalk());
  if (id === "kovsh") return achLs("yurec-para-chute") === "1";
  if (id === "dvor00") return achLs("yurec-para-yard") === "1";
  if (id === "podpis") return achArr("yurec-av-hall").length >= 1;
  if (id === "finalimya") {
    var hall = achArr("yurec-av-hall");
    var hi;
    for (hi = 0; hi < hall.length; hi++) {
      if (hall[hi] && String(hall[hi].line || "").indexOf("Костя") >= 0 && String(hall[hi].line || "").indexOf("победа") >= 0) return true;
    }
    return false;
  }
  // Новогодние. Флаг ставит applyNy или тап по ёлке. Без флага медали нет.
  if (id === "nydvor" || id === "nyall" || id === "nytoast" || id === "nyelka") return !!ch[id];
  if (id === "poltinnik") return readSize >= 50;
  if (id === "sotnya") return readSize >= 100;
  if (id === "lyudmila") return !!chars.lyudmila;
  if (id === "drobovik") return !!chars.drobovik;
  if (id === "xiaomi") return !!chars.xiaomi;
  if (id === "kurtka") return !!chars.kurtka;
  if (id === "zhileto") return !!chars.zhiletka;
  if (id === "bamsi") return !!chars.bamsi;
  if (id === "leva") return !!chars.leva;
  if (id === "nitka") return !!chars.nitka;
  if (id === "raduga") return !!chars.raduga;
  return null;
}
// achQualified: Считает, закрыто ли условие достижения сейчас. База отделяет старый прогресс от нового.
function achQualified(id) {
  var b = achBase();
  var metaEarly = readAchMeta();
  var read = b ? (metaEarly.seen || []) : readSlugs();
  var set = {};
  var i;
  for (i = 0; i < read.length; i++) set[read[i]] = 1;
  var av = liveWins("yurec-av-wins", b ? b.av : null);
  var ark = liveWins("yurec-ark-wins", b ? b.ark : null);
  var stories = window.STORIES || [];
  var cws = window.YUREC_CROSSWORDS || [];
  var quests = ["day", "olimpik", "tsar", "mirage", "dinner"];
  var extra = achExtra(id, read.length, metaEarly.chars || {});
  if (extra !== null) return extra;
  if (id === "rjumka") return read.length >= 1;
  if (id === "serii") {
    for (i = 0; i < stories.length; i++) if (stories[i].kind === "episode" && !set[stories[i].slug]) return false;
    return stories.some(function (s) { return s.kind === "episode"; });
  }
  if (id === "vizity") {
    for (i = 0; i < stories.length; i++) if (stories[i].kind === "visit" && !set[stories[i].slug]) return false;
    return stories.some(function (s) { return s.kind === "visit"; });
  }
  if (id === "kvest") {
    for (i = 0; i < quests.length; i++) if (endingsOf(quests[i]).length) return true;
    return false;
  }
  if (id === "revel") return endingsOf("crossword").length > 0;
  if (id === "kiosk") {
    if (!cws.length) return false;
    for (i = 0; i < cws.length; i++) if (!endingsOf(cws[i].id).length) return false;
    return true;
  }
  if (id === "povar") return Number(av.povar) > 0;
  if (id === "sveta") return Number(av.sveta) > 0;
  if (id === "zerkalo") return Number(av.kostya) > 0;
  if (id === "alk") {
    var k;
    for (k in ark) if (Object.prototype.hasOwnProperty.call(ark, k) && Number(ark[k]) > 0) return true;
    return false;
  }
  if (id === "drob") return Number(ark.batya) > 0;
  if (id === "pesni") {
    var sn = 0, sok = 0;
    for (i = 0; i < stories.length; i++) if (stories[i].kind === "song") { sn++; if (set[stories[i].slug]) sok++; }
    return sn > 0 && sok === sn;
  }
  if (id === "bonus") {
    var bn = 0, bok = 0;
    for (i = 0; i < stories.length; i++) if (stories[i].kind === "sms") { bn++; if (set[stories[i].slug]) bok++; }
    return bn > 0 && bok === bn;
  }
  if (id === "questall") {
    for (i = 0; i < quests.length; i++) if (!endingsOf(quests[i]).length) return false;
    return true;
  }
  if (id === "yasher") return Number(av.yasher) > 0;
  if (id === "fsb") return Number(av.batya) > 0;
  if (id === "avall") {
    var avIds = ["povar", "lysy", "yasher", "batya", "sveta", "kostya"];
    for (i = 0; i < avIds.length; i++) if (!(Number(av[avIds[i]]) > 0)) return false;
    return true;
  }
  if (id === "arkall") {
    var arkIds = ["flat", "olimp", "maxi", "yard", "boss", "tolik", "pharm", "fsb", "batya", "kostya"];
    for (i = 0; i < arkIds.length; i++) if (!(Number(ark[arkIds[i]]) > 0)) return false;
    return true;
  }
  if (id === "zhilet") {
    var vest = !!(metaEarly.chars && metaEarly.chars.zhiletka);
    if (b) return !!metaEarly.f.relic || vest;
    try { return vest || localStorage.getItem(PAID_KEY) === "1"; } catch (e) { return vest; }
  }
  if (id === "groza") {
    if (b) return !!metaEarly.f.reegg;
    try { return localStorage.getItem(EGG_KEY) === "1"; } catch (e) { return false; }
  }
  var meta = readAchMeta();
  if (id === "pyat") return read.length >= 5;
  if (id === "desyat") return read.length >= 10;
  if (id === "polka") return read.length >= 25;
  if (id === "kniga") {
    if (!stories.length) return false;
    for (i = 0; i < stories.length; i++) if (!set[stories[i].slug]) return false;
    return true;
  }
  if (id === "karta") return !!meta.f.map;
  if (id === "golos") return meta.quotes >= 1;
  if (id === "hor") return meta.quotes >= 10;
  if (id === "citata") return !!meta.f.citats;
  if (id === "zakladka") {
    try {
      var books = JSON.parse(localStorage.getItem(BOOK_KEY) || "[]");
      if (!Array.isArray(books)) return false;
      if (!b) return books.length >= 1;
      var prevB = {};
      var bi;
      var oldBooks = b.books || [];
      for (bi = 0; bi < oldBooks.length; bi++) prevB[oldBooks[bi]] = 1;
      for (bi = 0; bi < books.length; bi++) if (!prevB[books[bi]]) return true;
      return false;
    } catch (e) { return false; }
  }
  if (id === "geroi") return Object.keys(meta.chars).length >= 5;
  if (id === "sosed") return !!meta.chars.sosed;
  if (id === "nlo_vid") return !!meta.chars.nlo;
  if (id === "granata") return !!meta.chars.granata;
  if (id === "lupy") return !!meta.f.zoom;
  if (id === "gazeta") return !!meta.f.press;
  if (id === "passport") return !!meta.f.passport;
  if (id === "zhurnal") return !!meta.f.journal;
  if (id === "nastroika") return !!meta.f.settings;
  if (id === "tema") return !!meta.f.theme;
  if (id === "chernota") {
    if (b) return !!meta.f.reblack;
    try { return localStorage.getItem(THEME_KEY) === "black"; } catch (e) { return false; }
  }
  if (id === "uzhas") {
    if (b) return !!meta.f.rehorror;
    try { return localStorage.getItem(ICON_KEY) === "horror"; } catch (e) { return false; }
  }
  if (id === "tikhii") {
    if (b) return !!meta.f.requiet;
    try { return localStorage.getItem(SOUND_KEY) === "0"; } catch (e) { return false; }
  }
  if (id === "spravka") return !!meta.f.backup;
  if (id === "chatok") {
    if (b) return !!meta.f.chat;
    if (meta.f.chat) return true;
    try {
      var log = JSON.parse((localStorage.getItem("yurec-ai-log") || sessionStorage.getItem("yurec-ai-log") || "[]"));
      if (Array.isArray(log)) {
        for (i = 0; i < log.length; i++) if (log[i] && log[i].role === "user") return true;
      }
    } catch (e) {}
    return false;
  }
  if (id === "donate") return !!meta.f.donate;
  if (id === "offlayn") return !!meta.f.offline;
  if (id === "noch") {
    var hh = new Date().getHours();
    if (hh >= 0 && hh < 5) {
      if (!meta.f.noch) { meta.f.noch = Date.now(); writeAchMeta(meta); }
      return true;
    }
    return !!meta.f.noch;
  }
  if (id === "sezon") {
    if (yardHoliday(new Date())) {
      if (!meta.f.sezon) { meta.f.sezon = Date.now(); writeAchMeta(meta); }
      return true;
    }
    return !!meta.f.sezon;
  }
  if (id === "dvornik") return !!meta.f.zash;
  if (id === "ekskurs") return !!meta.f.tour;
  if (id === "proigral") {
    if (b) return achLossCount() > Number(b.loss || 0);
    try {
      var avs = JSON.parse(localStorage.getItem("yurec-av-stats") || "{}");
      var arks = JSON.parse(localStorage.getItem("yurec-ark-stats") || "{}");
      var k;
      for (k in avs) if (avs[k] && typeof avs[k] === "object" && Number(avs[k].l) > 0) return true;
      for (k in arks) if (arks[k] && typeof arks[k] === "object" && Number(arks[k].l) > 0) return true;
    } catch (e) {}
    return false;
  }
  if (id === "svoya") {
    try {
      var plays = Number(localStorage.getItem("yurec-svoya-plays") || "0");
      if (b) return plays > Number(b.plays || 0);
      return plays >= 1;
    } catch (e) { return false; }
  }
  if (id === "urok") {
    try {
      if (localStorage.getItem("yurec-av-lesson") === "1") return true;
      var seen = JSON.parse(localStorage.getItem("yurec-av-coach") || "{}");
      var sk;
      for (sk in seen) if (Number(seen[sk]) > 0) return true;
    } catch (e2) {}
    return false;
  }
  if (id === "arkurok") {
    try { return localStorage.getItem("yurec-ark-lesson") === "1"; } catch (e3) { return false; }
  }
  if (id === "svoyaurok") {
    try { return localStorage.getItem("yurec-svoya-lesson") === "1"; } catch (e3b) { return false; }
  }
  if (id === "arkchamp") {
    try { return localStorage.getItem("yurec-ark-clean") === "1"; } catch (e4) { return false; }
  }
  if (id === "avchamp") {
    try { return localStorage.getItem("yurec-av-clean") === "1"; } catch (e5) { return false; }
  }
  if (id === "shhdfound") return !!meta.f.shhdfound;
  if (id === "shhdwalk") return !!meta.f.shhdwalk;
  if (id === "shhdsnow") return !!meta.f.shhdsnow;
  return false;
}
// getAch: Пункт ACH_ITEMS по id. Нет — null.
function getAch(id) {
  var i;
  for (i = 0; i < ACH_ITEMS.length; i++) if (ACH_ITEMS[i].id === id) return ACH_ITEMS[i];
  return null;
}
// evaluateAchievements: Сверяет условия, пишет новые в ACH_KEY и показывает звёздный дождь.
function evaluateAchievements() {
  var store = readAchStore();
  var fresh = [];
  var i, a;
  for (i = 0; i < ACH_ITEMS.length; i++) {
    a = ACH_ITEMS[i];
    if (store[a.id]) continue;
    if (!achQualified(a.id)) continue;
    store[a.id] = Date.now();
    fresh.push(a);
  }
  if (!fresh.length) {
    flushAchWait();
    return;
  }
  writeAchStore(store);
  presentAch(fresh);
}
window.yurecPingAch = function () {
  try { evaluateAchievements(); } catch (ePing) {}
};
// inAvArk: Правда, если на body висит av-nodock: матч, своя игра или мир.
function inAvArk() {
  return document.body.classList.contains("av-nodock");
}
// presentAch: Показывает пачку достижений. Если дождь уже идёт, кладёт в очередь.
function presentAch(items) {
  if (!items || !items.length) return;
  if (achShowing) {
    achWait = achWait.concat(items);
    return;
  }
  burstStarfall(items);
}
// flushAchWait: Достаёт очередь достижений, когда прошлый дождь закрылся.
function flushAchWait() {
  if (!achWait.length || achShowing) return;
  var batch = achWait.slice();
  achWait = [];
  burstStarfall(batch);
}
// achFanfare: Короткий звук открытия, если SOUND_KEY не выключен.
function achFanfare() {
  try {
    if (localStorage.getItem(SOUND_KEY) === "0") return;
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    var ctx = new Ctx();
    var now = ctx.currentTime;
    var notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach(function (freq, i) {
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = i === notes.length - 1 ? "triangle" : "square";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.09, now + 0.018 + i * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42 + i * 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.07);
      osc.stop(now + 0.55 + i * 0.09);
    });
    window.setTimeout(function () { try { ctx.close(); } catch (e) {} }, 1400);
  } catch (e) {}
}
// burstStarfall: Звёздный дождь с карточками. Вибро смотрит VIBRATE_KEY. Закрытие внутри closeFall.
function burstStarfall(items) {
  try {
    var old = document.getElementById("starfall-dom");
    if (old && old.parentNode) old.parentNode.removeChild(old);
    achShowing = true;
    var root = document.createElement("div");
    root.id = "starfall-dom";
    root.className = "starfall";
    root.setAttribute("aria-hidden", "true");
    var flash = document.createElement("span");
    flash.className = "starfall-flash";
    root.appendChild(flash);
    var i, s, colors = ["#f6e7c2", "#e8c547", "#fff6d2", "#c9a227", "#ffe27a", "#fff"];
    for (i = 0; i < 56; i++) {
      s = document.createElement("span");
      s.className = "star-fall";
      s.style.left = (Math.random() * 100) + "%";
      s.style.width = (8 + Math.random() * 18) + "px";
      s.style.height = s.style.width;
      s.style.animationDelay = (Math.random() * 480) + "ms";
      s.style.animationDuration = (1600 + Math.random() * 1400) + "ms";
      s.style.background = colors[i % colors.length];
      root.appendChild(s);
    }
    for (i = 0; i < 24; i++) {
      s = document.createElement("span");
      s.className = "star-burst";
      s.style.left = (42 + Math.random() * 16) + "%";
      s.style.width = (6 + Math.random() * 12) + "px";
      s.style.height = s.style.width;
      s.style.animationDelay = (Math.random() * 120) + "ms";
      s.style.animationDuration = (900 + Math.random() * 500) + "ms";
      s.style.background = colors[i % colors.length];
      root.appendChild(s);
    }
    var card = document.createElement("div");
    card.className = "starfall-card";
    var one = items.length === 1 ? items[0] : null;
    if (one) {
      card.innerHTML = '<img class="starfall-shot" src="' + achSrc(one.id) + '" alt="" />' +
        '<p class="starfall-kicker">Зашквар открыт</p>' +
        '<p class="starfall-title">' + esc(one.title) + "</p>" +
        '<p class="starfall-flavor">' + esc(one.flavor) + "</p>" +
        '<button type="button" class="starfall-close">Закрыть</button>';
    } else {
      var thumbs = "", n = Math.min(4, items.length);
      for (i = 0; i < n; i++) thumbs += '<img src="' + achSrc(items[i].id) + '" alt="" />';
      card.innerHTML = '<div class="starfall-thumbs">' + thumbs + "</div>" +
        '<p class="starfall-kicker">Зашквары двора</p>' +
        '<p class="starfall-title">Открыто ' + items.length + "</p>" +
        '<p class="starfall-flavor">Двор уже помнил. Медали просто догнали.</p>' +
        '<button type="button" class="starfall-close">Закрыть</button>';
    }
    root.appendChild(card);
    document.body.appendChild(root);
    try { achFanfare(); } catch (e3) {}
    try {
      if (localStorage.getItem(VIBRATE_KEY) !== "0" && navigator.vibrate) navigator.vibrate([24, 30, 40, 30, 55]);
    } catch (e2) {}
    // closeFall: Внутри burstStarfall: снимает слой и зовёт flushAchWait.
    function closeFall() {
      var el = document.getElementById("starfall-dom");
      if (el && el.parentNode) el.parentNode.removeChild(el);
      achShowing = false;
      flushAchWait();
    }
    card.addEventListener("click", function (e) { e.stopPropagation(); });
    root.addEventListener("click", closeFall);
    var closeBtn = card.querySelector(".starfall-close");
    if (closeBtn) closeBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      closeFall();
    });
  } catch (e) {
    achShowing = false;
  }
}

// afterUnlock: После верного ключа: paint и салют с небольшой задержкой.
function afterUnlock() {
  window.setTimeout(function () {
    try { paint(); } catch (e) {}
    window.setTimeout(function () {
      try { burstFireworks(); } catch (err) {}
    }, 80);
  }, 0);
}

// renderSaved: Экран закладок: slug из books через bySlug и card.
function renderSaved() {
  var slugs = books();
  var list = [];
  for (var i = 0; i < slugs.length; i++) {
    var s = bySlug(slugs[i]);
    if (s) list.push(s);
  }
  var html = "<h2>Закладки</h2><p class='muted'>Хранятся на этом телефоне.</p>";
  if (!list.length) html += '<p class="empty">Пусто. Откройте рассказ и нажмите закладку.</p>';
  else for (var j = 0; j < list.length; j++) html += card(list[j]);
  return shell(html, "saved");
}

// citatTone: CSS-класс цитаты по id говорящего. Чужой id — пустая строка.
function citatTone(id) {
  if (id === "yurec") return " yurec";
  if (id === "svetlana") return " svetlana";
  if (id === "kostya") return " kostya";
  if (id === "lysy") return " lysy";
  if (id === "zinaida") return " zinaida";
  if (id === "povar") return " povar";
  if (id === "tolik") return " tolik";
  if (id === "gosha") return " gosha";
  if (id === "zhenya") return " zhenya";
  if (id === "batya") return " batya";
  return "";
}

var citatOrder = null;
// freshCitatOrder: Перемешивает индексы CITATS. Новый заход на цитатник начинает сначала.
function freshCitatOrder() {
  var ids = [];
  var i, j, t;
  for (i = 0; i < CITATS.length; i++) ids.push(i);
  for (i = ids.length - 1; i > 0; i--) {
    j = Math.floor(Math.random() * (i + 1));
    t = ids[i];
    ids[i] = ids[j];
    ids[j] = t;
  }
  citatOrder = ids;
}
// renderCitats: Экран цитатника: обложка и карточки в текущем порядке.
function renderCitats() {
  if (!citatOrder || citatOrder.length !== CITATS.length) freshCitatOrder();
  var html = '<button type="button" class="citat-cover" data-zoom="covers/citats.jpg" aria-label="Открыть обложку: Зашквары Юрца">' +
    '<img src="covers/citats.jpg" alt="Юрец читает книгу «Зашквары Юрца»" /></button>' +
    '<p class="kicker" style="margin-top:20px">Цитатник</p>' +
    '<h2 style="font-size:28px;margin-top:6px">Зашквары Юрца</h2>' +
    '<p class="muted" style="font-family:var(--serif);font-size:16px;line-height:1.6;margin-top:8px">Самые громкие фразы двора: ор, зашквар и тосты за РЕВЭЛ. Нажми цитату — откроется рассказ, откуда ор.</p>' +
    '<p class="subtle" style="text-align:center;margin-top:16px">' + CITATS.length + " цитат</p>";
  html += '<div class="citat-board">';
  var n, i, c, st;
  for (n = 0; n < citatOrder.length; n++) {
    i = citatOrder[n];
    c = CITATS[i];
    if (!c) continue;
    st = bySlug(c.slug);
    if (!st) continue;
    html += '<a class="citat" href="#/story/' + esc(c.slug) + '">' +
      '<div class="citat-top"><span class="citat-who' + citatTone(c.speakerId) + '">' + esc(c.speaker) + "</span>" +
      '<span class="citat-code">' + esc(formatCode(st)) + "</span></div>" +
      '<p class="citat-text">«' + esc(c.text) + "»</p>" +
      '<p class="citat-story">' + esc(st.title) + " ▸</p></a>";
  }
  html += "</div>";
  return shell(html, "citats");
}

// chatWelcome: Первая реплика: YurecBrain.welcomeLine или запасной текст режима.
function chatWelcome(mode) {
  try {
    if (window.YurecBrain && window.YurecBrain.welcomeLine) return window.YurecBrain.welcomeLine(mode);
  } catch (e) {}
  return mode === "sms"
    ? "прив это юрец пиши чо хош я тута локально кароч"
    : "Алё. Юрец на проводе. Локально, без вышки. Говори — я импровизирую.";
}
// readChatMode: Режим чата из yurec-ai-mode: sms или yurec.
function readChatMode() {
  try { return localStorage.getItem("yurec-ai-mode") === "sms" ? "sms" : "yurec"; } catch (e) { return "yurec"; }
}
// writeChatMode: Пишет yurec-ai-mode.
function writeChatMode(mode) {
  try { localStorage.setItem("yurec-ai-mode", mode); } catch (e) {}
}
// loadChatLog: Лог из chatStore по yurec-ai-log. Пустой лог получает приветствие.
function loadChatLog() {
  if (chatLog) return chatLog;
  try {
    var raw = chatStore().getItem("yurec-ai-log");
    var arr = raw ? JSON.parse(raw) : [];
    if (Array.isArray(arr) && arr.length) {
      chatLog = arr;
      return chatLog;
    }
  } catch (e) {}
  chatLog = [{ role: "yurec", text: chatWelcome(readChatMode()) }];
  return chatLog;
}
// saveChatLog: Пишет последние 80 реплик. Если есть реплика пользователя, отмечает флаг достижения.
function saveChatLog() {
  try { chatStore().setItem("yurec-ai-log", JSON.stringify((chatLog || []).slice(-80))); } catch (e) {}
  try {
    var i, has = false;
    for (i = 0; i < (chatLog || []).length; i++) if (chatLog[i] && chatLog[i].role === "user") { has = true; break; }
    if (has) noteAchFlag("chat");
  } catch (e2) {}
}
// clearChatLog: Забывает лог в памяти, localStorage и sessionStorage. Ключ yurec-ai-log.
function clearChatLog() {
  chatLog = null;
  try { localStorage.removeItem("yurec-ai-log"); } catch (e) {}
  try { sessionStorage.removeItem("yurec-ai-log"); } catch (e2) {}
}
// formatChatText: Текст выбранных или всех реплик для копирования и файла.
function formatChatText(list, indexes) {
  var src = list || [];
  if (indexes && indexes.length) {
    src = [];
    var j;
    for (j = 0; j < indexes.length; j++) if (list[indexes[j]]) src.push(list[indexes[j]]);
  }
  var head = "Чат с Юрцом · " + (readChatMode() === "sms" ? "SMS-ки" : "Разговор") + "\n\n";
  var i, lines = [];
  for (i = 0; i < src.length; i++) lines.push((src[i].role === "user" ? "Я: " : "Юрец: ") + src[i].text);
  return (head + lines.join("\n\n")).replace(/^\s+|\s+$/g, "");
}
// copyChatText: Кладёт текст в буфер. Нет clipboard — через временный textarea.
function copyChatText(text) {
  if (!text) return "empty";
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text);
      return "copy";
    }
  } catch (e) {}
  try {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "true");
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    if (ta.parentNode) ta.parentNode.removeChild(ta);
    return "copy";
  } catch (e2) {
    return "empty";
  }
}
// saveChatFile: Дописывает лог через натив appendChatLog или скачивает файл.
function saveChatFile(text) {
  if (!text) return "empty";
  try {
    if (window.YurecNative && typeof window.YurecNative.appendChatLog === "function") {
      var r = window.YurecNative.appendChatLog(text);
      if (r === "need") return "need";
      if (r !== "fail") return "native";
    }
  } catch (e) {}
  try {
    var blob = new Blob([text + "\n"], { type: "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "Юрец AI.txt";
    document.body.appendChild(a);
    a.click();
    if (a.parentNode) a.parentNode.removeChild(a);
    window.setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e3) {} }, 2000);
    return "file";
  } catch (e4) {
    return "empty";
  }
}
// shareChatText: Делится текстом чата тем же путём, что copyChatText.
function shareChatText(text) {
  return copyChatText(text);
}
// flyBeep: Короткий писк, если звук включён. Для полёта реплики.
function flyBeep() {
  if (!showSound()) return;
  try {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    var ctx = new AC();
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = "square";
    o.frequency.value = 920;
    g.gain.value = 0.045;
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.055);
  } catch (e) {}
}
// pinChatShortcut: Просит натив закрепить ярлык чата. need — система не дала.
function pinChatShortcut() {
  try {
    if (window.YurecNative && typeof window.YurecNative.pinChatShortcut === "function") {
      var r = window.YurecNative.pinChatShortcut();
      return r === "need" ? "need" : "ok";
    }
  } catch (e) {}
  return "web";
}
// localChatReply: Ответ без сети: YurecBrain.localYurecReply. Нет мозга — короткая заглушка.
function localChatReply(mode, userText, history) {
  try {
    if (window.YurecBrain && window.YurecBrain.localYurecReply) {
      return window.YurecBrain.localYurecReply(mode, userText, history || []);
    }
  } catch (e) {}
  return mode === "sms" ? "флай залагал повтори кароч" : "Fly залагал. Повтори, царь на проводе.";
}
// renderChat: Экран чата: режим, лог, черновик и выбор реплик. Лог берёт loadChatLog.
function renderChat() {
  chatMode = readChatMode();
  var log = loadChatLog();
  try {
    if (sessionStorage.getItem("yurec-ai-pick") === "1") {
      sessionStorage.removeItem("yurec-ai-pick");
      chatSelecting = true;
      chatShareOpen = false;
      chatPicked = [];
    } else if (sessionStorage.getItem("yurec-ai-share") === "1") {
      sessionStorage.removeItem("yurec-ai-share");
      chatShareOpen = true;
      chatSelecting = false;
    }
  } catch (e0) {}
  var chips = ["Как там Светка?", "Батя звонил?", "Гошу покормил?", "Что на помойке дали?", "Нашёл работу в газете?", "НЛО водку спёрло?", "Неси бред"];
  var html = '<div class="chat-page">' +
    '<div class="chat-sticky">' +
    '<div class="chat-head">' +
      '<img src="covers/chat.jpg" alt="" class="chat-cover" />' +
      '<div style="flex:1;min-width:0"><p class="kicker">Локальный</p><h2>Чат с Юрцом</h2></div>' +
      '<button type="button" class="iconbtn" id="chat-share-btn" aria-label="Поделиться">' +
        '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>' +
      "</button>" +
    "</div>" +
    '<div class="chat-modes">' +
      '<button type="button" class="chat-mode' + (chatMode === "yurec" ? " on" : "") + '" data-chat-mode="yurec">Разговор</button>' +
      '<button type="button" class="chat-mode' + (chatMode === "sms" ? " on" : "") + '" data-chat-mode="sms">SMS-ки</button>' +
    "</div></div>" +
    '<div class="chat-log" id="chat-log">';
  var i, m, on;
  for (i = 0; i < log.length; i++) {
    m = log[i];
    on = chatSelecting && chatPicked.indexOf(i) >= 0;
    html += '<button type="button" class="chat-row ' + (m.role === "user" ? "mine" : "his") + (chatSelecting ? " chat-pick" : "") + (on ? " on" : "") + '" data-chat-i="' + i + '">' +
      (m.role === "yurec" ? '<img src="characters/yurec.jpg" alt="" class="chat-ava" />' : "") +
      '<p class="chat-bubble ' + (m.role === "user" ? "mine" : "his") + (chatMode === "sms" && m.role === "yurec" ? " sms" : "") + '">' + esc(m.text) + "</p></button>";
  }
  if (chatBusy) {
    html += '<div class="chat-row his"><img src="characters/yurec.jpg" alt="" class="chat-ava" /><p class="chat-bubble his typing"><span></span><span></span><span></span></p></div>';
  }
  html += "</div>";
  if (chatSelecting) {
    html += '<div class="chat-dock"><div class="chat-composer">' +
      '<button type="button" class="chat-wipe" id="chat-pick-cancel">×</button>' +
      '<button type="button" class="chat-share-go" id="chat-pick-copy"' + (chatPicked.length ? "" : " disabled") + ">Буфер (" + chatPicked.length + ")</button>" +
      '<button type="button" class="chat-share-file" id="chat-pick-file"' + (chatPicked.length ? "" : " disabled") + ">Backup</button>" +
    "</div></div>";
  } else {
    html += '<div class="chat-dock">' +
      '<div class="chat-chips">' +
        chips.map(function (c) { return '<button type="button" class="chat-chip" data-chip="' + esc(c) + '">' + esc(c) + "</button>"; }).join("") +
        '<button type="button" class="chat-chip gold" id="chat-random">Случайный звонок</button>' +
      "</div>" +
      '<form class="chat-composer" id="chat-form" data-tour="chat-box">' +
      '<button type="button" class="chat-wipe' + (chatWipeAsk ? " armed" : "") + '" id="chat-wipe" aria-label="' + (chatWipeAsk ? "Ещё раз — стереть" : "Стереть переписку") + '">' + (chatWipeAsk ? "!" : "×") + "</button>" +
      '<textarea id="chat-input" rows="1" maxlength="500" placeholder="' + (chatMode === "sms" ? "пиши смс…" : "Написать Юрцу…") + '">' + esc(chatDraft) + "</textarea>" +
      '<button type="submit" class="chat-send" ' + (chatBusy ? "disabled" : "") + ' aria-label="Отправить">➤</button>' +
    "</form></div>";
  }
  if (chatShareOpen) {
    html += '<div class="chat-share" id="chat-share">' +
      '<p style="text-align:center;font-weight:650">Куда сохранить чат</p>' +
      '<button type="button" class="btn wide tg" id="chat-share-copy" style="margin-top:12px">В буфер обмена</button>' +
      '<button type="button" class="btn wide gold" id="chat-share-file" style="margin-top:8px">Файл в Backup</button>' +
      '<button type="button" class="btn wide off" id="chat-share-pick" style="margin-top:8px">Выбрать сообщения</button>' +
      '<button type="button" class="btn wide" id="chat-share-cancel" style="margin-top:8px">Отмена</button>' +
    "</div>";
  }
  if (chatNote) html += '<p class="chat-note">' + esc(chatNote) + "</p>";
  html += "</div>";
  return shell(html, "chat");
}
// bindChat: Клики чата: режим, отправка, выбор, копирование, стирание. Шлёт sendChat.
function bindChat() {
  var i, modes = document.querySelectorAll("[data-chat-mode]");
  for (i = 0; i < modes.length; i++) {
    modes[i].addEventListener("click", function () {
      var next = this.getAttribute("data-chat-mode") === "sms" ? "sms" : "yurec";
      chatMode = next;
      writeChatMode(next);
      paint();
    });
  }
  var chips = document.querySelectorAll("[data-chip]");
  for (i = 0; i < chips.length; i++) {
    chips[i].addEventListener("click", function () {
      chatDraft = this.getAttribute("data-chip") || "";
      chatHoldFocus = true;
      paint();
    });
  }
  on($("#chat-random"), "click", function () {
    var pool = ["Алё, чем двор дышит?", "Толян в долг ещё наливает?", "Светка трубку взяла?", "Зина опять половником?", "Расскажи, как сенсорный тыкал.", "Есть свежий зашквар?", "Батя с дробовиком дома?", "Шаверму уже взял?"];
    chatDraft = pool[Math.floor(Math.random() * pool.length)];
    chatHoldFocus = true;
    paint();
  });
  on($("#chat-share-btn"), "click", function () { chatShareOpen = true; chatSelecting = false; paint(); });
  on($("#chat-share-cancel"), "click", function () { chatShareOpen = false; paint(); });
  on($("#chat-share-copy"), "click", function () {
    var how = copyChatText(formatChatText(loadChatLog()));
    chatShareOpen = false;
    chatNote = how === "copy" ? "Скопировано в буфер." : "Не удалось скопировать.";
    paint();
  });
  on($("#chat-share-file"), "click", function () {
    var how = saveChatFile(formatChatText(loadChatLog()));
    chatShareOpen = false;
    chatNote = how === "native" ? "Дописано в /sdcard/Backup/Юрец AI.txt" : (how === "need" ? "Разреши доступ к файлам и нажми ещё раз." : (how === "file" ? "Скачан файл «Юрец AI.txt»." : "Пока нечем делиться."));
    paint();
  });
  on($("#chat-share-pick"), "click", function () { chatShareOpen = false; chatSelecting = true; chatPicked = []; paint(); });
  on($("#chat-pick-cancel"), "click", function () { chatSelecting = false; chatPicked = []; paint(); });
  on($("#chat-pick-copy"), "click", function () {
    var how = copyChatText(formatChatText(loadChatLog(), chatPicked));
    chatSelecting = false;
    chatPicked = [];
    chatNote = how === "copy" ? "Скопировано в буфер." : "Не удалось скопировать.";
    paint();
  });
  on($("#chat-pick-file"), "click", function () {
    var how = saveChatFile(formatChatText(loadChatLog(), chatPicked));
    chatSelecting = false;
    chatPicked = [];
    chatNote = how === "native" ? "Дописано в /sdcard/Backup/Юрец AI.txt" : (how === "need" ? "Разреши доступ к файлам и нажми ещё раз." : (how === "file" ? "Скачан файл «Юрец AI.txt»." : ""));
    paint();
  });
  var rows = document.querySelectorAll("[data-chat-i]");
  for (i = 0; i < rows.length; i++) {
    rows[i].addEventListener("click", function () {
      if (!chatSelecting) return;
      var n = Number(this.getAttribute("data-chat-i"));
      var at = chatPicked.indexOf(n);
      if (at >= 0) chatPicked.splice(at, 1);
      else chatPicked.push(n);
      chatPicked.sort(function (a, b) { return a - b; });
      paint();
    });
  }
  on($("#chat-wipe"), "click", function () {
    if (!chatWipeAsk) {
      chatWipeAsk = true;
      chatNote = "Ещё раз — и переписка сгорит.";
      if (chatWipeTimer) clearTimeout(chatWipeTimer);
      chatWipeTimer = setTimeout(function () {
        chatWipeAsk = false;
        chatWipeTimer = 0;
        if (chatNote === "Ещё раз — и переписка сгорит.") chatNote = "";
        paint();
      }, 4000);
      paint();
      return;
    }
    if (chatWipeTimer) clearTimeout(chatWipeTimer);
    chatWipeTimer = 0;
    chatWipeAsk = false;
    chatNote = "";
    chatLog = [{ role: "yurec", text: chatWelcome(chatMode) }];
    saveChatLog();
    paint();
  });
  var inp = $("#chat-input");
  if (inp) {
    inp.addEventListener("input", function () { chatDraft = this.value; });
    inp.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        sendChat();
      }
    });
    try {
      if (chatHoldFocus && !tourOn) {
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      }
    } catch (e2) {}
    chatHoldFocus = false;
  }
  on($("#chat-form"), "submit", function (e) {
    e.preventDefault();
    sendChat();
  });
  var logEl = $("#chat-log");
  if (logEl) logEl.scrollTop = logEl.scrollHeight;
}
// sendChat: Кладёт реплику пользователя, сохраняет лог и просит ответ. Пока chatBusy — молчит.
function sendChat() {
  if (chatBusy) return;
  if (chatWipeTimer) clearTimeout(chatWipeTimer);
  chatWipeTimer = 0;
  chatWipeAsk = false;
  if (chatNote === "Ещё раз — и переписка сгорит.") chatNote = "";
  var inp = $("#chat-input");
  var text = String((inp && inp.value) || chatDraft || "").replace(/\s+/g, " ").trim();
  if (!text) return;
  loadChatLog();
  chatLog.push({ role: "user", text: text.slice(0, 500) });
  chatDraft = "";
  chatBusy = true;
  saveChatLog();
  if (showVibrate() && navigator.vibrate) try { navigator.vibrate(18); } catch (e) {}
  flyBeep();
  chatHoldFocus = true;
  paint();
  window.setTimeout(function () {
    var reply = localChatReply(chatMode, text, chatLog);
    chatLog.push({ role: "yurec", text: reply });
    chatBusy = false;
    saveChatLog();
    chatHoldFocus = true;
    paint();
  }, 420 + Math.floor(Math.random() * 280));
}

// renderChannel: Экран «о саге»: счёт серий, песен и роликов, ссылки YouTube и Telegram.
function renderChannel() {
  var episodes = 0, songs = 0;
  for (var i = 0; i < stories.length; i++) {
    if (stories[i].kind === "episode") episodes++;
    if (stories[i].kind === "song") songs++;
  }
  return shell(
    '<p class="kicker">О саге</p><h2 style="font-size:28px;margin-top:6px">Жизнь Юрца</h2>' +
    '<p class="muted" style="font-family:var(--serif);font-size:17px;line-height:1.55;margin-top:12px">' +
    "Комедийная сага в декорациях невской хрущёвки. Юрец, бабка Зинаида, Гоша без хвоста, «Олимпик», «Пятёрочка» и улица Шотмана.</p>" +
    '<div class="grid3"><div><b>' + episodes + "</b><span>серий</span></div><div><b>" + songs +
    "</b><span>песен</span></div><div><b>" + videos.length + "</b><span>роликов</span></div></div>" +
    '<div class="links" style="margin-top:20px;flex-direction:column">' +
    '<a class="btn yt wide" href="' + YT + '">YouTube · @yurec_xuec</a>' +
    '<a class="btn tg wide" href="' + TG + '">Telegram · t.me/yurec_xuec</a></div>' +
    '<section class="block"><h3>Автор</h3><p class="muted" style="margin-top:8px">' +
    "Сценарий и режиссура: Константин Смирнов. Тексты — из открытого телеграм-канала «Жизнь Юрца: Артхаусный хоррор».</p></section>" +
    '<p class="subtle" style="font-family:var(--serif);margin-top:24px;line-height:1.55">' +
    "Основано на реальных событиях. Отдельные сцены драматизированы для усиления эмоционального воздействия. Все совпадения с реальными лицами и событиями случайны.</p>",
    "channel"
  );
}


// themeBtnHtml: Кнопка темы с иконкой. Класс on у текущей readTheme.
function themeBtnHtml(id, label) {
  var on = readTheme() === id;
  var ico = id === "light" ? iconSun() : id === "sepia"
    ? '<span class="i" style="border-radius:50%;background:#c4a574;box-shadow:inset 0 0 0 2px #3a2a1c"></span>'
    : id === "negative"
    ? '<span class="i" style="border-radius:50%;overflow:hidden;box-shadow:inset 0 0 0 1px #111"><span style="display:block;height:50%;background:#fff"></span><span style="display:block;height:50%;background:#111"></span></span>'
    : id === "eink"
    ? '<span class="i" style="border-radius:2px;background:#f7f4ec;box-shadow:inset 0 0 0 1px #111"></span>'
    : iconMoon();
  return '<button type="button" class="theme-btn theme-' + id + (on ? " on" : "") + '" data-theme-set="' + id + '">' +
    ico + "<span>" + label + "</span></button>";
}

// fontCardHtml: Карточка кегля и гарнитуры в настройках. Живые цифры ставит bindFontCard.
function fontCardHtml() {
  var n = readFontSize();
  var src = readFontSource();
  var face = readFontFace();
  var who = src === "slider" ? "шкала" : src === "keys" ? "число" : "сброс A±";
  var faces = fontFaces(), i, facesHtml = "";
  for (i = 0; i < faces.length; i++) {
    facesHtml += '<button type="button" class="font-face' + (faces[i].id === face.id ? " on" : "") + '" data-font-face="' + faces[i].id + '" style="font-family:' + faces[i].stack + '">' + esc(faces[i].label) + "</button>";
  }
  return '<section class="set-card">' +
    '<p class="set-head">' + setIco('<path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/>') + "Размер текста</p>" +
    '<p class="subtle">От 8 до 32. Число руками или шкала. Чего коснулся последним — то и стоит. Кнопка A± в рассказе возвращает 19.</p>' +
    '<div class="font-row">' +
      '<input type="number" id="font-num" min="8" max="32" inputmode="numeric" value="' + n + '" aria-label="Размер текста числом" />' +
      '<input type="range" id="font-range" min="8" max="32" value="' + n + '" aria-label="Шкала размера текста" />' +
    "</div>" +
    '<p class="set-head" style="margin-top:16px">Стиль шрифта</p>' +
    '<p class="subtle">Стандартный — как было. Системный берёт шрифт телефона. Остальные — самые обычные, если они стоят на устройстве.</p>' +
    '<div class="font-faces">' + facesHtml + "</div>" +
    '<p class="font-sample" id="font-sample" style="font-size:' + n + "px;font-family:" + face.stack + '">Юрец орёт этим размером.</p>' +
    '<p class="subtle" id="font-who" style="text-align:center;margin-top:6px">Сейчас ' + n + ", " + esc(face.label) + ". Последним было: " + who + ".</p>" +
  "</section>";
}

// nameBtnHtml: Кнопки имени лаунчера. Текущее readAppName получает класс on.
function nameBtnHtml() {
  var cur = readAppName();
  var ids = [
    ["short", "Жизнь Юрца"],
    ["saga", "Жизнь Юрца: Комедийная сага"],
    ["arthouse", "Жизнь Юрца: Артхаусный хоррор"]
  ];
  var html = '<div class="name-pick">', i;
  for (i = 0; i < ids.length; i++) {
    html += '<button type="button" class="name-opt' + (cur === ids[i][0] ? " on" : "") + '" data-app-name="' + ids[i][0] + '">' +
      esc(ids[i][1]) + "</button>";
  }
  html += "</div>";
  return html;
}
// widgetHourBtn: Кнопка интервала виджета цитат. Сверка с readWidgetHours.
function widgetHourBtn(h, label) {
  var on = readWidgetHours() === h;
  return '<button type="button" class="freq-btn' + (on ? " on" : "") + '" data-widget-h="' + h + '">' + label + "</button>";
}
// setIco: Маленькая svg-иконка заголовка карточки настроек.
function setIco(inner) {
  return '<svg class="set-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + inner + "</svg>";
}

// makeBackup: Снимок всех ключей yurec-* из localStorage. Формат yurec-spravka версии 1.
function makeBackup() {
  var keys = {}, i, k, v;
  try {
    for (i = 0; i < localStorage.length; i++) {
      k = localStorage.key(i);
      if (!k || k.indexOf("yurec-") !== 0) continue;
      v = localStorage.getItem(k);
      if (v != null) keys[k] = v;
    }
  } catch (e) {}
  return { kind: "yurec-spravka", version: 1, at: new Date().toISOString(), keys: keys };
}
// exportBackup: Отдаёт снимок нативу или скачивает JSON. Отмечает флаг backup.
function exportBackup() {
  try { noteAchFlag("backup"); } catch (e0) {}
  var pack = makeBackup();
  var text = JSON.stringify(pack, null, 2);
  try {
    if (window.YurecNative && typeof window.YurecNative.saveBackup === "function") {
      var r = window.YurecNative.saveBackup("Жизнь Юрца.json", text);
      return r === "need" ? "need" : "native";
    }
  } catch (e) {}
  try {
    var blob = new Blob([text], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "Жизнь Юрца.json";
    document.body.appendChild(a);
    a.click();
    if (a.parentNode) a.parentNode.removeChild(a);
    window.setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e2) {} }, 2000);
    return "file";
  } catch (e3) {
    return "";
  }
}
// parseBackup: Проверяет файл снимка. Нет объекта keys — ошибка, ничего не пишет.
function parseBackup(text) {
  var raw = JSON.parse(text);
  if (!raw || typeof raw !== "object") throw new Error("Пустой файл");
  var keys = raw.keys;
  if (!keys || typeof keys !== "object") throw new Error("Нет прогресса в файле");
  var clean = {}, k, n = 0;
  for (k in keys) {
    if (!Object.prototype.hasOwnProperty.call(keys, k)) continue;
    if (k.indexOf("yurec-") !== 0) continue;
    if (typeof keys[k] === "string") { clean[k] = keys[k]; n++; }
  }
  if (!n) throw new Error("В справке пусто");
  return { kind: "yurec-spravka", version: raw.version || 1, at: raw.at || "", keys: clean };
}
// applyBackup: Стирает старые yurec-* и кладёт ключи из снимка. Чужие ключи не трогает.
function applyBackup(pack) {
  var old = [], i, k;
  try {
    for (i = 0; i < localStorage.length; i++) {
      k = localStorage.key(i);
      if (k && k.indexOf("yurec-") === 0) old.push(k);
    }
    for (i = 0; i < old.length; i++) localStorage.removeItem(old[i]);
    for (k in pack.keys) {
      if (Object.prototype.hasOwnProperty.call(pack.keys, k)) localStorage.setItem(k, pack.keys[k]);
    }
  } catch (e) {}
}

// notesPermNow: Статус разрешения уведомлений у натива. Нет моста — строка «нет».
function notesPermNow() {
  var native = window.YurecNative;
  try {
    if (native && typeof native.notesPerm === "function") return String(native.notesPerm() || "нет");
  } catch (e) {}
  if (typeof Notification === "undefined") return "нет";
  return Notification.permission || "нет";
}
// notesPermText: Человеческая фраза: система пускает или нет.
function notesPermText(how) {
  return how === "granted" ? "Сейчас разрешены. Система пускает." : "Сейчас нет. Система не пускает.";
}
// notesMasterOn: Главный рубильник уведомлений: yurec-notes-master не равен 0.
function notesMasterOn() {
  try { return localStorage.getItem("yurec-notes-master") !== "0"; } catch (e) { return true; }
}
// notesBootOn: Проверка обновления при запуске: yurec-upd-boot не равен 0.
function notesBootOn() {
  try { return localStorage.getItem("yurec-upd-boot") !== "0"; } catch (e) { return true; }
}
// syncNotesFlags: Отдаёт нативу рубильник и проверку при запуске. Зовут boot и настройки.
function syncNotesFlags() {
  try {
    if (window.YurecNative && typeof window.YurecNative.notesBootCheck === "function") window.YurecNative.notesBootCheck(notesBootOn());
    if (window.YurecNative && typeof window.YurecNative.notesMaster === "function") window.YurecNative.notesMaster(notesMasterOn());
  } catch (e) {}
}
// cmpVer: Сравнивает номера по числам, не как строки: 1.10 новее 1.9. Больше нуля — первый номер новее.
function cmpVer(a, b) {
  var as = String(a || "").split(".");
  var bs = String(b || "").split(".");
  var n = Math.max(as.length, bs.length);
  var i, ai, bi;
  for (i = 0; i < n; i++) {
    ai = Number(as[i] || 0);
    bi = Number(bs[i] || 0);
    if (ai !== bi) return ai - bi;
  }
  return 0;
}
// peekNotesUpdate: Разовая проверка обновления в браузере, если натив сам не ведёт план. Ключи yurec-notes-peek и yurec-notes-told.
function peekNotesUpdate() {
  if (!notesMasterOn() || !notesBootOn()) return;
  var native = window.YurecNative;
  if (native && typeof native.notesPlan === "function") return;
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  var plan = readNotesPlan();
  if (!plan.upd || !plan.upd.on) return;
  var last = 0;
  try { last = Number(localStorage.getItem("yurec-notes-peek") || "0"); } catch (e) {}
  if (Date.now() - last < 10 * 60 * 1000) return;
  try { localStorage.setItem("yurec-notes-peek", String(Date.now())); } catch (e2) {}
  try {
    fetch("https://api.github.com/repos/nickstokes215/yurec_xuec/releases/latest", { headers: { Accept: "application/vnd.github+json" } })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (data) {
        if (!data || !data.tag_name) return;
        var tag = String(data.tag_name).replace(/^[vV]/, "");
        var mine = (APP && APP.version) || "";
        if (!tag || !mine || cmpVer(tag, mine) <= 0) return;
        var told = "";
        try { told = localStorage.getItem("yurec-notes-told") || ""; } catch (e3) {}
        if (told === tag) return;
        try { localStorage.setItem("yurec-notes-told", tag); } catch (e4) {}
        var note = new Notification("Обновление " + tag, { body: "Доступна новая сборка. Скачать можно с официального источника автора.", tag: "yurec-upd" });
        note.onclick = function () { note.close(); location.hash = "#/apk"; };
      })
      .catch(function () {});
  } catch (e5) {}
}
// notesHint: Текст под кнопкой проверки: ушло, спросили доступ или канал молчит. Разработчик видит больше каналов.
function notesHint(how) {
  if (how === "ok") return isDev()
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
// notesWeb: Проверка уведомлений без натива, через Notification. Внутри fire собирает каналы.
function notesWeb(kind) {
  if (typeof Notification === "undefined") return "нет";
  // fire: Внутри notesWeb: шлёт пробные уведомления. Это диагностика, не настоящий релиз.
  function fire() {
    if (!kind) return "ok";
    var lines = [];
    var open = kind === "all" || kind === "public";
    if (open || kind === "upd") lines.push(["Проверка: обновление", "Так выглядит канал обновлений. Это диагностика, не настоящий релиз. Настоящий стук скажет, что сборку можно скачать с официального источника автора.", "/apk"]);
    if (open || kind === "day") lines.push(["Кроссворд стынет", "В киоске пустая сетка. Карандаш на месте.", "/"]);
    if (kind === "all" && isDev() || kind === "dev" && isDev()) lines.push(["Проверка: разработка в Grok", "Так выглядит канал Grok. Тап откроет тот же чат, что кнопка «Разработка в Grok».", devChatUrl()]);
    if (kind === "all" && isDev() || kind === "gem" && isDev()) lines.push(["Проверка: разработка в Gemini", "Так выглядит канал Gemini. Тап откроет приложение Gemini.", "https://gemini.google.com"]);
    if ((kind === "dev" || kind === "gem") && !isDev()) return "locked";
    for (var i = 0; i < lines.length; i++) {
      (function (line, n) {
        setTimeout(function () {
          try {
            var note = new Notification(line[0], { body: line[1], tag: "yurec-test-" + n });
            note.onclick = function () {
              note.close();
              if (String(line[2]).indexOf("gemini.google.com") >= 0) openGemini();
              else if (String(line[2]).indexOf("https://") === 0) openUrl(line[2]);
              else location.hash = "#" + line[2];
            };
          } catch (e) {}
        }, n * 500);
      })(lines[i], i);
    }
    return "ok";
  }
  if (Notification.permission === "granted") return fire();
  if (Notification.permission === "denied") return "denied";
  try {
    Notification.requestPermission().then(function (perm) {
      notesNote = notesHint(perm === "granted" ? fire() : "denied");
      paint();
    });
  } catch (e) { return "fail"; }
  return "ask";
}
// notesRun: Запуск проверки: натив notesTest или notesWeb. Каналы dev и gem без isDev заперты.
function notesRun(kind) {
  syncNotesDev();
  if ((kind === "dev" || kind === "gem") && !isDev()) return "locked";
  if (kind === "all" && !isDev()) kind = "public";
  var native = window.YurecNative;
  try {
    if (!kind && native && typeof native.notesAsk === "function") return String(native.notesAsk() || "ok");
    if (kind && native && typeof native.notesTestKind === "function") return String(native.notesTestKind(kind) || "ok");
    if (kind === "all" && native && typeof native.notesTest === "function") return String(native.notesTest() || "ok");
  } catch (e) { return "fail"; }
  return notesWeb(kind);
}
var NOTES_PLAN_KEY = "yurec-notes-plan";
var NOTES_CLOCK_KEY = "yurec-notes-clock";
// notesHHMM: Минуты от полуночи в ЧЧ:ММ. Кривое число становится 08:00.
function notesHHMM(min) {
  if (min < 0 || min > 1439) return "08:00";
  var h = Math.floor(min / 60), m = min % 60;
  return (h < 10 ? "0" : "") + h + ":" + (m < 10 ? "0" : "") + m;
}
// notesClockMinutes: ЧЧ:ММ в минуты. Кривая строка — минус один, это режим «не по часам».
function notesClockMinutes(hhmm) {
  var m = /^(\d{2}):(\d{2})$/.exec(hhmm || "");
  if (!m) return -1;
  var h = +m[1], min = +m[2];
  if (h > 23 || min > 59) return -1;
  return h * 60 + min;
}
// notesBlank: Пустой план уведомлений. Часы двора подхватывает из NOTES_CLOCK_KEY, если они валидны.
function notesBlank() {
  var clock = "";
  try { clock = localStorage.getItem(NOTES_CLOCK_KEY) || ""; } catch (e) {}
  var mins = notesClockMinutes(clock);
  return {
    day: mins >= 0 ? { on: true, mode: "clock", min: mins } : { on: true, mode: "span", min: -1 },
    dev: { on: false, mode: "clock", min: 480 },
    gem: { on: false, mode: "clock", min: 480 },
    upd: { on: true, mode: "clock", min: 480 },
    ann: { on: true, mode: "clock", min: 0 }
  };
}
// notesChan: Нормализует один канал плана: mode, минуты и дата. Мусор заменяет заготовкой.
function notesChan(raw, fb) {
  if (!raw || typeof raw !== "object") return fb;
  var mode = raw.mode === "span" || raw.mode === "clock" || raw.mode === "random" ? raw.mode : fb.mode;
  var min = typeof raw.min === "number" && raw.min >= -1 && raw.min <= 1439 ? raw.min : fb.min;
  var date = typeof raw.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.date) ? raw.date : "";
  var out = { on: typeof raw.on === "boolean" ? raw.on : fb.on, mode: mode, min: min };
  if (date) out.date = date;
  return out;
}
// readNotesPlan: План из NOTES_PLAN_KEY. Пусто — notesBlank, кривые каналы чинит и записывает обратно.
function readNotesPlan() {
  var fb = notesBlank();
  try {
    var raw = JSON.parse(localStorage.getItem(NOTES_PLAN_KEY) || "null");
    if (!raw) return fb;
    var dev = notesChan(raw.dev, fb.dev);
    var gem = notesChan(raw.gem, fb.gem);
    var upd = notesChan(raw.upd, fb.upd);
    if (dev.mode === "span") dev.mode = "clock";
    if (gem.mode === "span") gem.mode = "clock";
    if (upd.mode === "span") upd.mode = "clock";
    if (upd.date && !dev.date) {
      dev.date = upd.date;
      delete upd.date;
      var moved = { day: notesChan(raw.day, fb.day), dev: dev, gem: gem, upd: upd };
      writeNotesPlan(moved);
      return moved;
    }
    return { day: notesChan(raw.day, fb.day), dev: dev, gem: gem, upd: upd, ann: notesChan(raw.ann, fb.ann) };
  } catch (e) { return fb; }
}
// writeNotesPlan: Пишет NOTES_PLAN_KEY. Часы двора зеркалит в NOTES_CLOCK_KEY или стирает его.
function writeNotesPlan(plan) {
  try { localStorage.setItem(NOTES_PLAN_KEY, JSON.stringify(plan)); } catch (e) {}
  try {
    if (plan.day.on && plan.day.mode !== "span" && plan.day.min >= 0) localStorage.setItem(NOTES_CLOCK_KEY, notesHHMM(plan.day.min));
    else localStorage.removeItem(NOTES_CLOCK_KEY);
  } catch (e2) {}
}
// pushNotesPlan: Сохраняет план и отдаёт его нативу notesPlan. Ответ натива может поправить каналы.
function pushNotesPlan(plan) {
  syncNotesDev();
  writeNotesPlan(plan);
  try {
    if (window.YurecNative && typeof window.YurecNative.notesPlan === "function") {
      var back = window.YurecNative.notesPlan(JSON.stringify(plan));
      var parsed = JSON.parse(String(back || ""));
      if (parsed && parsed.day) {
        plan = { day: notesChan(parsed.day, plan.day), dev: notesChan(parsed.dev, plan.dev), gem: notesChan(parsed.gem, plan.gem), upd: notesChan(parsed.upd, plan.upd) };
        writeNotesPlan(plan);
      }
      return plan;
    }
    if (window.YurecNative && typeof window.YurecNative.notesClock === "function") {
      window.YurecNative.notesClock(plan.day.on && plan.day.mode !== "span" ? plan.day.min : -1);
    }
  } catch (e) {}
  return plan;
}
// readNotesClock: Строка часов двора, только если канал day включён и это не интервал.
function readNotesClock() {
  var day = readNotesPlan().day;
  if (!day.on || day.mode === "span" || day.min < 0) return "";
  return notesHHMM(day.min);
}
// setNotesClock: Ставит двору часы или режим span, если строка пустая. Пишет через pushNotesPlan.
function setNotesClock(hhmm) {
  var plan = readNotesPlan();
  var mins = notesClockMinutes(hhmm);
  plan.day = mins < 0 ? { on: true, mode: "span", min: -1 } : { on: true, mode: "clock", min: mins };
  pushNotesPlan(plan);
}
// syncNotesDev: Говорит нативу, разработчик ли это и какой devChatUrl. Без моста молчит.
function syncNotesDev() {
  try {
    if (window.YurecNative && typeof window.YurecNative.notesDev === "function") {
      window.YurecNative.notesDev(!!isDev(), devChatUrl());
    }
  } catch (e) {}
}
// notesLane: HTML одной дорожки уведомлений. Каналы dev и gem пустые, пока нет лицензии разработчика.
function notesLane(id, title, text, allowSpan, allowDate) {
  if ((id === "dev" || id === "gem") && !isDev()) return "";
  var plan = readNotesPlan();
  var chan = plan[id] || { on: true, mode: "clock", min: 0 };
  var timed = chan.on && chan.mode !== "span";
  var shown = timed && chan.min >= 0 ? notesHHMM(chan.min) : "08:00";
  var html = '<div class="notes-lane">' +
    '<button type="button" class="set-switch" data-note-on="' + id + '" role="switch" aria-checked="' + (chan.on ? "true" : "false") + '">' +
      '<span>' + title + '</span><span class="pill' + (chan.on ? " on" : "") + '">' + (chan.on ? "включено" : "выключено") + "</span></button>" +
    '<p class="subtle">' + text + "</p>";
  if (!chan.on) return html + "</div>";
  if (id === "ann") return html + "</div>";
  if (allowSpan) {
    var own = chan.on && chan.mode !== "span";
    html += '<button type="button" class="set-switch" data-note-span="' + id + '" role="switch" aria-checked="' + (own ? "true" : "false") + '" style="margin-top:8px">' +
      '<span>Своё время</span><span class="pill' + (own ? " on" : "") + '">' + (own ? "включено" : "выключено") + "</span></button>";
  }
  html += '<div class="notes-when"><span>Когда стучать</span><input type="time" data-note-time="' + id + '" value="' + shown + '"' + (timed ? "" : " disabled") + " /></div>";
  if (allowDate) {
    var hasDate = chan.date && /^\d{4}-\d{2}-\d{2}$/.test(chan.date);
    var who = id === "gem" ? "Gemini" : "Grok";
    html += '<button type="button" class="set-switch" data-note-date="' + id + '" role="switch" aria-checked="' + (hasDate ? "true" : "false") + '" style="margin-top:8px">' +
      '<span>Своя дата</span><span class="pill' + (hasDate ? " on" : "") + '">' + (hasDate ? "включено" : "выключено") + "</span></button>";
    if (hasDate) {
      html += '<div class="notes-when"><span>Какой день</span><input type="date" data-note-day="' + id + '" value="' + chan.date + '" /></div>' +
        '<p class="subtle">Один раз: ' + chan.date + " в " + shown + ". День сброса лимитов " + who + ". Потом молчит, пока дату не сменишь или не снимешь.</p>";
    } else {
      html += '<p class="subtle">Без даты стук каждый день в выбранный час. Дата — день, когда сбросятся лимиты ' + who + ".</p>";
    }
  }
  if (!allowDate) {
    html += '<div class="notes-pair"><button type="button" class="btn" data-note-rand="' + id + '">Рандом</button>' +
      '<button type="button" class="btn" data-note-def="' + id + '">По умолчанию</button></div>' +
      (chan.mode === "random" && chan.on ? '<p class="subtle" style="text-align:center">Случайный час на эти сутки: ' + shown + ". Завтра выпадет другой.</p>" : "");
  }
  html += '<button type="button" class="btn wide off" data-note-test="' + id + '" style="margin-top:8px">Проверить «' + title + "»</button></div>";
  return html;
}

// notesDiagHtml: Диагностика уведомлений для разработчика. Список всех возможных стуков.
function notesDiagHtml() {
  if (!isDev()) return "";
  var html = '<section class="set-card" id="set-notes-diag">' +
    '<p class="set-head">' + setIco('<path d="M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8"/>') + "Диагностика уведомлений</p>" +
    '<p class="subtle">Что может стукнуть и когда. Только для разработчика.</p>' +
    '<div class="notes-diag">';
  var items = [
    { ch: "Важные объявления", when: "1 января, 00:00", text: "С Новым годом, Шотман!", fixed: true },
    { ch: "Важные объявления", when: "15 января, 12:00", text: "С днём рождения, Юрец!", fixed: true },
    { ch: "Двор", when: "раз в сутки", text: "Случайная строка о сборнике или игре", fixed: false },
    { ch: "Обновления", when: "в выбранный час", text: "Проверка GitHub на новую версию", fixed: false },
    { ch: "Разработка в Grok", when: "в выбранный час", text: "Ссылка на чат разработчика", fixed: false },
    { ch: "Разработка в Gemini", when: "в выбранный час", text: "Ссылка на Gemini", fixed: false }
  ];
  for (var i = 0; i < items.length; i++) {
    var it = items[i];
    html += '<div class="notes-diag-row">' +
      '<div class="kicker">' + esc(it.ch) + '</div>' +
      '<b>' + esc(it.text) + '</b>' +
      '<span class="subtle">' + esc(it.when) + (it.fixed ? " (фиксировано)" : "") + '</span></div>';
  }
  html += '</div></section>';
  return html;
}

// ADS: Внутренние ролики двора. Не реклама в привычном смысле — смешные вставки с Юрцом.
var ADS = [
  { id: "reklama1", title: "Привет, друзья!", src: "ads/reklama1.mp4", dur: 15 }
];
var AD_FREQ_KEY = "yurec-ad-freq";
var AD_OFF_KEY = "yurec-ad-off";
var AD_LAST_KEY = "yurec-ad-last";
function adFreqMin() {
  try { var v = parseInt(localStorage.getItem(AD_FREQ_KEY) || "20", 10); return isNaN(v) ? 20 : Math.max(5, v); } catch (e) { return 20; }
}
function adOff() {
  try { return localStorage.getItem(AD_OFF_KEY) === "1"; } catch (e) { return false; }
}
function adLastAt() {
  try { return parseInt(localStorage.getItem(AD_LAST_KEY) || "0", 10) || 0; } catch (e) { return 0; }
}
function adDue() {
  if (adOff() && isPaid()) return false;
  var last = adLastAt();
  if (!last) return true;
  return (Date.now() - last) >= adFreqMin() * 60 * 1000;
}
function isGameRoute(r) {
  if (!r) return false;
  return r.indexOf("/game/") === 0 && r !== "/game" && r !== "/game/";
}
function showAd(forcedId) {
  if (document.getElementById("ad-root")) return;
  if (!forcedId && !adDue()) return;
  if (!forcedId && isGameRoute(route())) return;
  var ad = ADS[0];
  if (forcedId) {
    for (var i = 0; i < ADS.length; i++) if (ADS[i].id === forcedId) ad = ADS[i];
  }
  var canSkip = isPaid();
  var root = document.createElement("div");
  root.id = "ad-root";
  root.className = "ad-root";
  root.innerHTML = '<div class="ad-card">' +
    '<p class="kicker">Ролик двора</p>' +
    '<video src="' + esc(ad.src) + '" autoplay playsinline style="width:100%;border-radius:12px;margin-top:8px"></video>' +
    '<p class="subtle" style="margin-top:8px">' + esc(ad.title) + '</p>' +
    (canSkip ? '<button type="button" class="btn wide off" id="ad-skip" style="margin-top:8px">Пропустить</button>' : '<p class="subtle" style="margin-top:8px">Пропуск — с лицензией</p>') +
    '</div>';
  document.body.appendChild(root);
  try { lockModal(true); } catch (e) {}
  var vid = root.querySelector("video");
  function done() {
    try { localStorage.setItem(AD_LAST_KEY, String(Date.now())); } catch (e2) {}
    if (root.parentNode) root.parentNode.removeChild(root);
    try { lockModal(false); } catch (e3) {}
  }
  if (vid) vid.onended = done;
  var skip = document.getElementById("ad-skip");
  if (skip) skip.onclick = done;
  window.setTimeout(done, (ad.dur + 2) * 1000);
}
function maybeAd() {
  if (isGameRoute(route())) return;
  if (document.getElementById("news-root") || document.getElementById("tour-root")) return;
  showAd();
}
// renderSettings: Весь экран настроек: тема, док, шрифт, звук, виджеты, открытка, бэкап, уведомления.
function renderSettings() {
  var choice = readTheme();
  var booksOn = showBookNav();
  var citatsOn = showCitatsNav();
  var infoOn = showInfoNav();
  var zashOn = showZashNav();
  var aiOn = showAiNav();
  var scrubOn = showScrub();
  var vibeOn = showVibrate();
  var soundOn = showSound();
  var awakeOn = showKeepAwake();
  var readN = readCount();
  var html = '<p class="kicker" style="text-align:center">Приложение</p>' +
    '<h2 style="font-size:28px;margin-top:4px;text-align:center">Настройки</h2>' +
    '<p class="muted" style="margin-top:8px;text-align:center">Тема на весь сборник, письма о багах и пара кнопок, которые нужны автору, а не двору.</p>' +
    '<section class="set-card" id="set-search" data-tour="set-search">' +
      '<p class="set-head">' + setIco('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3-3"/>') + "Поиск</p>" +
      '<p class="subtle">Ключевое слово: звук, открытка, читы, виджет. Карточки без этого слова прячутся.</p>' +
      '<input id="set-q" class="search" placeholder="Найти настройку…" value="' + esc(settingsQuery) + '" />' +
    "</section>" +
    '<section class="set-card" data-tour="set-theme">' +
      '<p class="set-head">' + setIco('<circle cx="13.5" cy="6.5" r="2.5"/><circle cx="19" cy="17" r="2"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.7-.7 1.7-1.7 0-.4-.2-.8-.4-1.1-.3-.3-.5-.7-.5-1.1a1.6 1.6 0 0 1 1.7-1.7h2c3 0 5.5-2.5 5.5-5.5C22 6 17.5 2 12 2z"/>') + "Тема оформления</p>" +
      '<p class="subtle">Светлая — бумага. Тёмная — сумерки. Чёрная — OLED. Сепия — коричневый двор. Негатив — цвета наизнанку. E-ink — бумага электронной книги. «Как в системе» слушает телефон.</p>' +
      '<div class="theme-grid">' +
        themeBtnHtml("light", "Светлая") +
        themeBtnHtml("dark", "Тёмная") +
        themeBtnHtml("black", "Чёрная") +
        themeBtnHtml("sepia", "Сепия") +
        themeBtnHtml("negative", "Негатив") +
        themeBtnHtml("eink", "E-ink") +
      "</div>" +
      '<button type="button" class="btn wide' + (choice === "system" ? " on-sys" : " ghost") + '" id="theme-system">Задано системой</button>' +
    "</section>" +
    '<section class="set-card" data-tour="set-ny">' +
      '<p class="set-head">' + setIco('<path d="M12 2l1.6 4.8H19l-4 3 1.6 4.8L12 11.6 7.4 14.6 9 9.8l-4-3h5.4z"/><path d="M12 16v6"/><path d="M9 22h6"/>') + "Новогодняя тема</p>" +
      '<p class="subtle">С 25 декабря по 14 января двор сам вешает гирлянду, ставит ёлку и пускает снег. Напоминаний нет. Тема оформления при этом не меняется.</p>' +
      '<button type="button" class="set-switch" id="ny-any" role="switch" aria-checked="' + (nyAny() ? "true" : "false") + '">' +
        "<span>В любой день</span><span class=\"pill" + (nyAny() ? " on" : "") + '">' + (nyAny() ? "включено" : "выключено") + "</span></button>" +
      '<p class="subtle">' + nyHintAny() + "</p>" +
      '<button type="button" class="set-switch' + (nySeason(new Date()) ? "" : " is-dim") + '" id="ny-mute" role="switch" aria-checked="' + (nyMute() ? "true" : "false") + '"' + (nySeason(new Date()) ? "" : " disabled") + ' aria-disabled="' + (nySeason(new Date()) ? "false" : "true") + '">' +
        "<span>Выключить на праздники</span><span class=\"pill" + (nyMute() ? " on" : "") + '">' + (nySeason(new Date()) ? (nyMute() ? "включено" : "выключено") : "недоступно") + "</span></button>" +
      '<p class="subtle">' + (nySeason(new Date())
        ? "Только пока идут эти дни. Снимает снег и гирлянду до 14 января. В следующий сезон тема снова включится сама."
        : "Сейчас не 25 декабря — 14 января. Пункт серый и не нажимается. Откроется сам в эти дни.") + "</p>" +
      '<p class="subtle" style="margin-top:10px">Сценки Нового года показываются сами, когда ходишь по двору. Посмотри все — медаль.</p>' +
    "</section>" +
    '<section class="set-card" data-tour="set-bday">' +
      '<p class="set-head">' + setIco('<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>') + "День рождения Юрца</p>" +
      '<p class="subtle">Только 15 января. Шары, бутылки, просроченный кефир, коробки и ворон вместо гирлянды. Тема оформления не трогается. Для проверки можно включить в любой день.</p>' +
      '<button type="button" class="set-switch" id="bday-any" role="switch" aria-checked="' + (bdayAny() ? "true" : "false") + '">' +
        "<span>В любой день</span><span class=\"pill" + (bdayAny() ? " on" : "") + '">' + (bdayAny() ? "включено" : "выключено") + "</span></button>" +
      '<p class="subtle">Ручное включение вне 15 января. В сам день тема загорается сама, этот пункт на него не влияет.</p>' +
      '<button type="button" class="set-switch' + (bdaySeason(new Date()) ? "" : " is-dim") + '" id="bday-mute" role="switch" aria-checked="' + (bdayMute() ? "true" : "false") + '"' + (bdaySeason(new Date()) ? "" : " disabled") + ' aria-disabled="' + (bdaySeason(new Date()) ? "false" : "true") + '">' +
        "<span>Выключить 15 января</span><span class=\"pill" + (bdayMute() ? " on" : "") + '">' + (bdaySeason(new Date()) ? (bdayMute() ? "включено" : "выключено") : "недоступно") + "</span></button>" +
      '<p class="subtle">' + (bdaySeason(new Date())
        ? "Только в этот день. Снимает шары и ворона. В следующий год снова включится сама."
        : "Сейчас не 15 января. Пункт серый. Откроется сам в этот день.") + "</p>" +
      '<p class="subtle" style="margin-top:10px">Сценки Дня рождения тоже показываются при хождении по двору.</p>' +
    "</section>" +
    fontCardHtml() +
    postcardSettingsHtml() +
    '<section class="set-card" data-tour="set-tour">' +
      '<p class="set-head">' + setIco('<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>') + "Обучение</p>" +
      '<p class="subtle">Первый заход сам водит по двору и заходит в разделы. Дойдёшь до конца — будет медаль. Потом само не лезет.</p>' +
      '<button type="button" class="btn wide gold" id="tour-again" style="margin-top:8px">Пройти обучение заново</button>' +
    "</section>" +
    '<section class="set-card" data-tour="set-dock">' +
      '<p class="set-head">' + setIco('<rect x="4" y="4" width="5" height="16" rx="1"/><rect x="10" y="4" width="4" height="16" rx="1"/><rect x="16" y="4" width="4" height="16" rx="1"/>') + "Нижнее меню</p>" +
      '<p class="subtle">Закладки, Цитатник, Зашквары и Инфо можно убрать из нижнего ряда — остальные кнопки растянутся. По умолчанию Зашквары на месте, Цитатник и Закладки спрятаны. Цитатник всё равно открывается с «Цитаты дня».</p>' +
      '<button type="button" class="set-switch" id="book-nav" role="switch" aria-checked="' + (booksOn ? "true" : "false") + '">' +
        "<span>Закладки</span><span class=\"pill" + (booksOn ? " on" : "") + '">' + (booksOn ? "включены" : "отключены") + "</span></button>" +
      '<button type="button" class="set-switch" id="citats-nav" role="switch" aria-checked="' + (citatsOn ? "true" : "false") + '">' +
        "<span>Цитатник</span><span class=\"pill" + (citatsOn ? " on" : "") + '">' + (citatsOn ? "включён" : "отключён") + "</span></button>" +
      '<button type="button" class="set-switch" id="zash-nav" role="switch" aria-checked="' + (zashOn ? "true" : "false") + '">' +
        "<span>Зашквары</span><span class=\"pill" + (zashOn ? " on" : "") + '">' + (zashOn ? "включены" : "отключены") + "</span></button>" +
      '<button type="button" class="set-switch" id="info-nav" role="switch" aria-checked="' + (infoOn ? "true" : "false") + '">' +
        "<span>Инфо</span><span class=\"pill" + (infoOn ? " on" : "") + '">' + (infoOn ? "включено" : "отключено") + "</span></button>" +
    "</section>" +
    '<section class="set-card">' +
      '<p class="set-head">' + setIco('<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/><path d="M20 2v4"/><path d="M22 4h-4"/><circle cx="4" cy="20" r="2"/>') + "Юрец AI</p>" +
      '<p class="subtle">Локальный ИИ, сеть не нужна. Знает сагу, на один вопрос отвечает по-разному и иногда несёт зашквар просто так. По умолчанию кнопка стоит и внизу, и сверху рядом с темой. Можно оставить одну или убрать обе.</p>' +
      '<button type="button" class="set-switch" id="ai-nav" role="switch" aria-checked="' + (aiOn ? "true" : "false") + '">' +
        "<span>Кнопка в нижнем меню</span><span class=\"pill" + (aiOn ? " on" : "") + '">' + (aiOn ? "включена" : "отключена") + "</span></button>" +
      '<button type="button" class="set-switch" id="ai-top" role="switch" aria-checked="' + (showAiTop() ? "true" : "false") + '">' +
        "<span>Кнопка сверху слева</span><span class=\"pill" + (showAiTop() ? " on" : "") + '">' + (showAiTop() ? "включена" : "отключена") + "</span></button>" +
      '<button type="button" class="set-switch" id="ai-keep" role="switch" aria-checked="' + (showAiKeep() ? "true" : "false") + '">' +
        "<span>Сохранять историю</span><span class=\"pill" + (showAiKeep() ? " on" : "") + '">' + (showAiKeep() ? "включено" : "отключено") + "</span></button>" +
      '<p class="subtle">По умолчанию переписка сгорает, когда закрыл сборник.</p>' +
      '<a class="btn wide gold" href="#/chat" style="margin-top:8px">Открыть чат</a>' +
      '<button type="button" class="btn wide tg" id="ai-share" style="margin-top:8px">Поделиться</button>' +
      '<button type="button" class="btn wide gold" id="ai-pin" style="margin-top:8px">Ярлык «Юрец AI» на рабочий стол</button>' +
      '<button type="button" class="btn wide danger" id="ai-wipe" style="margin-top:8px">' + (wipeChatAsk ? "Точно стереть чат?" : "Очистить историю") + "</button>" +
      (chatNote && location.hash.indexOf("settings") >= 0 ? '<p class="bak-note">' + esc(chatNote) + "</p>" : "") +
    "</section>" +
    '<section class="set-card">' +
      '<p class="set-head">' + setIco('<path d="M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z"/><path d="M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z"/>') + "Виджет</p>" +
      '<p class="subtle">«Цитата дня из Жизни Юрца» на рабочий стол — только фраза и кто орёт. Меняется сама, по выбранному интервалу. По умолчанию раз в сутки.</p>' +
      '<button type="button" class="btn wide gold" id="widget-pin">Добавить «Цитату дня» на рабочий стол</button>' +
      '<p class="subtle" style="margin-top:12px">Как часто менять цитату</p>' +
      '<div class="freq-grid">' +
        widgetHourBtn(1, "1 ч") + widgetHourBtn(6, "6 ч") + widgetHourBtn(12, "12 ч") + widgetHourBtn(24, "24 ч") +
      "</div>" +
      '<button type="button" class="set-switch" id="widget-card" role="switch" aria-checked="' + (widgetCardOn() ? "true" : "false") + '">' +
        "<span>Кнопка «Открытка»</span><span class=\"pill" + (widgetCardOn() ? " on" : "") + '">' + (widgetCardOn() ? "на виджете" : "спрятана") + "</span></button>" +
      '<p class="subtle">Маленькая кнопка на виджете. Один тап — текущая цитата сразу уходит в галерею случайной открыткой. Фон, узор и шрифт каждый раз другие.</p>' +
      (widgetNote ? '<p class="bak-note">' + esc(widgetNote) + "</p>" : "") +
    "</section>" +
    '<section class="set-card">' +
      '<p class="set-head">' + setIco('<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>') + "Герой дня</p>" +
      '<p class="subtle">Отдельный виджет на рабочий стол: случайный герой двора и короткая подпись, кто это. Без цитат. Меняется сам, по выбранному интервалу. По умолчанию раз в сутки.</p>' +
      '<button type="button" class="btn wide gold" id="hero-pin">Добавить «Героя дня» на рабочий стол</button>' +
      '<p class="subtle" style="margin-top:12px">Как часто менять героя</p>' +
      '<div class="freq-grid">' +
        heroHourBtn(1, "1 ч") + heroHourBtn(6, "6 ч") + heroHourBtn(12, "12 ч") + heroHourBtn(24, "24 ч") +
      "</div>" +
      (heroNote ? '<p class="bak-note">' + esc(heroNote) + "</p>" : "") +
    "</section>" +
    '<section class="set-card">' +
      '<p class="set-head">' + setIco('<path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/>') + "Голос двора</p>" +
      '<p class="subtle">То же, что плеер в разделе «Герои»: случайная реплика по кнопке воспроизведения. Только на рабочем столе.</p>' +
      '<button type="button" class="btn wide gold" id="voice-pin">Добавить «Голос двора» на рабочий стол</button>' +
      (voiceNote ? '<p class="bak-note">' + esc(voiceNote) + "</p>" : "") +
    "</section>" +
    '<section class="set-card">' +
      '<p class="set-head">' + setIco('<path d="M11 5L6 9H3v6h3l5 4V5z"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/>') + "Мультимедиа</p>" +
      '<p class="subtle">Звук и вибрация на всё приложение: Помойкобол, Алконоид, Юртрис, Юрца игра, отбив, гол, перетаскивание карточек. По умолчанию оба включены.</p>' +
      '<button type="button" class="set-switch" id="sound-nav" role="switch" aria-checked="' + (soundOn ? "true" : "false") + '">' +
        "<span>Звук</span><span class=\"pill" + (soundOn ? " on" : "") + '">' + (soundOn ? "включён" : "отключён") + "</span></button>" +
      '<button type="button" class="set-switch" id="vibe-nav" role="switch" aria-checked="' + (vibeOn ? "true" : "false") + '">' +
        "<span>Вибрация</span><span class=\"pill" + (vibeOn ? " on" : "") + '">' + (vibeOn ? "включена" : "отключена") + "</span></button>" +
    "</section>" +
    '<section class="set-card">' +
      '<p class="set-head">' + setIco('<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" x2="16" y1="21" y2="21"/><line x1="12" x2="12" y1="17" y2="21"/>') + "Экран</p>" +
      '<p class="subtle">Полезно в Помойкоболе, Алконоиде, Юртрисе и Юрца игре: телефон не уснёт посреди розыгрыша. Пока включено — экран горит, пока сборник открыт.</p>' +
      '<button type="button" class="set-switch" id="awake-nav" role="switch" aria-checked="' + (awakeOn ? "true" : "false") + '">' +
        "<span>Не гасить экран</span><span class=\"pill" + (awakeOn ? " on" : "") + '">' + (awakeOn ? "включено" : "отключено") + "</span></button>" +
    "</section>" +
    '<section class="set-card">' +
      '<p class="set-head">' + setIco('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>') + "Читалка</p>" +
      '<p class="subtle">Справа в рассказе — полоса, чтобы мотать пальцем, не свайпая. Если накладывается на системную — выключи, вернётся обычный скролл.</p>' +
      '<button type="button" class="set-switch" id="scrub-nav" role="switch" aria-checked="' + (scrubOn ? "true" : "false") + '">' +
        "<span>Полоса прокрутки</span><span class=\"pill" + (scrubOn ? " on" : "") + '">' + (scrubOn ? "включена" : "отключена") + "</span></button>" +
    "</section>" +
    '<section class="set-card">' +
      '<p class="set-head">' + setIco('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><path d="m9 10 2 2 4-4"/>') + "Прочитанное</p>" +
      '<p class="subtle">Сбросит отметки «прочитано» у всех рассказов. Сами тексты на месте.</p>' +
      '<button type="button" class="btn wide danger" id="wipe-read">' +
        (wipeReadAsk ? "Точно сбросить всё?" : ("Очистить прочитанное" + (readN ? " · " + readN : ""))) +
      "</button>" +
    "</section>" +
    '<section class="set-card">' +
      '<p class="set-head">' + setIco('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>') + "Герои</p>" +
      '<p class="subtle">Вернёт карточки во вкладке «Герои» к заводскому порядку. Сами герои на месте.</p>' +
      '<button type="button" class="btn wide danger" id="wipe-char">' +
        (wipeCharAsk ? "Точно сбросить всё?" : "Сбросить позиции Героев") +
      "</button>" +
    "</section>" +
    '<section class="set-card">' +
      '<p class="set-head">' + setIco('<line x1="6" x2="10" y1="12" y2="12"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="15" x2="15.01" y1="13" y2="13"/><line x1="18" x2="18.01" y1="11" y2="11"/><rect width="20" height="12" x="2" y="6" rx="2"/>') + "Игры</p>" +
      '<p class="subtle">Вернёт карточки во вкладке «Игры» к заводскому порядку: квест, кроссворды, Помойкобол, Алконоид, Юрца игра, Юртрис, 100 к 1 бутылке.</p>' +
      '<button type="button" class="btn wide danger" id="wipe-games">' +
        (wipeGamesAsk ? "Точно сбросить всё?" : "Сбросить порядок игр") +
      "</button>" +
    "</section>" +
    '<section class="set-card">' +
      '<p class="set-head">' + setIco('<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/>') + "Иконка приложения</p>" +
      '<p class="subtle">На телефоне меняется ярлык в лаунчере. Иногда система думает пару секунд.</p>' +
      '<div class="icon-pick">' +
        '<button type="button" class="icon-opt' + (readAppIcon() === "comedy" ? " on" : "") + '" data-icon="comedy">' +
          '<img src="icons/comedy.jpg" alt="" /><span>Комедийная сага</span></button>' +
        '<button type="button" class="icon-opt' + (readAppIcon() === "horror" ? " on" : "") + '" data-icon="horror">' +
          '<img src="icons/horror.jpg" alt="" /><span>Артхаусный хоррор</span></button>' +
      "</div>" +
    "</section>" +
    '<section class="set-card">' +
      '<p class="set-head">' + setIco('<polyline points="4 7 4 4 20 4 20 7"/><line x1="9" x2="15" y1="20" y2="20"/><line x1="12" x2="12" y1="4" y2="20"/>') + "Название приложения</p>" +
      '<p class="subtle">Подпись под ярлыком на телефоне. Три варианта — короткий и два с подзаголовком. Иногда система думает пару секунд.</p>' +
      nameBtnHtml() +
    "</section>" +
    '<section class="set-card yard-file">' +
      '<p class="set-head">' + setIco('<rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h2"/><path d="M20 8v11a2 2 0 0 1-2 2h-2"/><path d="m9 15 3-3 3 3"/><path d="M12 12v9"/>') + "Справка двора</p>" +
      '<p class="subtle">Лицензия, прочитанное, игры, зашквары, стена подъезда и тумблеры — всё в одном файле. Забери справку двора на диск и верни на другом телефоне.</p>' +
      '<button type="button" class="btn wide tg" id="bak-export">Забрать справку (экспорт)</button>' +
      '<input id="bak-file" type="file" accept="application/json,.json" style="display:none" />' +
      '<button type="button" class="btn wide off" id="bak-import" style="margin-top:8px">' +
        (wipeBakAsk ? "Точно вернуть справку?" : "Вернуть справку (импорт)") + "</button>" +
      (bakNote ? '<p class="bak-note">' + esc(bakNote) + "</p>" : "") +
      (bakErr ? '<p class="bak-err">' + esc(bakErr) + "</p>" : "") +
      '<a class="btn wide pass" href="#/passport" style="margin-top:12px">Паспорт двора</a>' +
    "</section>" +
    '<section class="set-card">' +
      '<p class="set-head">' + setIco('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>') + "Уведомления</p>" +
      '<p class="subtle">' + (notesMasterOn()
        ? "Двор и обновления стучат в свой час. Разработка — Grok и Gemini, только с лицензией разработчика."
        : "Уведомления выключены. Каналы спрятаны, стуки не приходят.") + "</p>" +
      '<button type="button" class="set-switch" id="notes-master" role="switch" aria-checked="' + (notesMasterOn() ? "true" : "false") + '">' +
        "<span>Уведомления</span><span class=\"pill" + (notesMasterOn() ? " on" : "") + '">' + (notesMasterOn() ? "включены" : "выключены") + "</span></button>" +
      (notesMasterOn() ?
      '<button type="button" class="btn wide off notes-ask" id="notes-ask">Разрешить уведомления</button>' +
      '<p class="subtle" id="notes-perm" style="text-align:center;margin-top:8px">' + notesPermText(notesPermNow()) + "</p>" +
      notesLane("day", "Двор", "Один стук: то про сборник, то про игру. Выключишь своё время — стук через сутки после прошлого.", true) +
      notesLane("upd", "Обновления", "В выбранный час телефон проверяет GitHub. Если версия новее — придёт стук.", false) +
      notesLane("ann", "Важные объявления", "В полночь 1 января — «С Новым годом». 15 января в 12:00 — «С днём рождения, Юрец». Канал отдельный.", false) +
      '<button type="button" class="set-switch" id="notes-boot" role="switch" aria-checked="' + (notesBootOn() ? "true" : "false") + '">' +
        "<span>Проверять обновления при запуске</span><span class=\"pill" + (notesBootOn() ? " on" : "") + '">' + (notesBootOn() ? "включено" : "выключено") + "</span></button>" +
      '<p class="subtle">Если выключить, при открытии сборника GitHub не спрашивается. Суточный стук канала «Обновления» остаётся.</p>' +
      (isDev() ?
        '<p class="set-head" style="margin-top:16px">Разработка</p>' +
        '<p class="subtle">Два канала, каждый со своим часом и своей датой. Grok собирает двор. Gemini помогает дописать проект: новые идеи и другой взгляд.</p>' +
        notesLane("dev", "Разработка в Grok", "Тот же чат, что кнопка «Разработка в Grok» в админке. Канал по умолчанию выключен.", false, true) +
        notesLane("gem", "Разработка в Gemini", "Тап откроет приложение Gemini. Пока без конкретного чата. Час и дата не связаны с Grok. Канал по умолчанию выключен.", false, true)
      : "") +
      '<button type="button" class="btn wide gold" id="notes-test" style="margin-top:16px">Проверить все уведомления</button>' +
      '<button type="button" class="btn wide off" id="notes-test-ann" style="margin-top:8px">Проверить важные объявления</button>' : "") +
      (notesNote ? '<p class="bak-note">' + esc(notesNote) + "</p>" : "") +
    "</section>" +
    notesDiagHtml() +
    '<section class="set-card">' +
      '<p class="set-head">' + setIco('<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/>') + "Бар медиа</p>" +
      '<p class="subtle">Второй ряд кнопок в разделе Медиа. Можно спрятать, если мешает.</p>' +
      '<button type="button" class="set-switch" id="media-bar" role="switch" aria-checked="' + (localStorage.getItem("yurec-media-bar") !== "0" ? "true" : "false") + '">' +
        "<span>Показывать бар в Медиа</span><span class=\"pill" + (localStorage.getItem("yurec-media-bar") !== "0" ? " on" : "") + '\">' + (localStorage.getItem("yurec-media-bar") !== "0" ? "включено" : "выключено") + "</span></button>" +
    "</section>" +
    '<section class="set-card">' +
      '<p class="set-head">' + setIco('<path d="M12 3v12m0 0l-4-4m4 4l4-4M5 21h14"/>') + "Скачать и поставить</p>" +
      '<p class="subtle">Новая сборка: Android — APK, iPhone — Safari или IPA, Windows — EXE, Ubuntu — DEB, компьютер — веб. Два места, откуда брать файл. Все версии — на GitHub Releases.</p>' +
      '<a class="btn wide tg" href="' + TG_UPDATE_URL + '">Скачать из Telegram</a>' +
      '<a class="btn wide gold" href="' + githubPkg("apk") + '" style="margin-top:8px">Скачать с GitHub</a>' +
      '<a class="btn wide off" href="' + UPDATE_URL + '" style="margin-top:8px">Все релизы</a>' +
      '<a class="btn wide install" href="#/apk" style="margin-top:8px">Инструкция по установке</a>' +
    "</section>" +
    '<section class="set-card">' +
      '<p class="set-head">' + setIco('<path d="M8 2l2 4M16 2l-2 4M12 8a6 6 0 0 1 6 6v2a6 6 0 0 1-12 0v-2a6 6 0 0 1 6-6zM5 13h3M16 13h3M5 19l3-2M19 19l-3-2"/>') + "Поддержка</p>" +
      '<p class="subtle">Нашли дыру? Опишите, что сломалось, на каком экране, и по возможности приложите скриншот или запись экрана. Автор получит это в Telegram или на электронную почту.</p>' +
      '<button type="button" class="btn wide tg" id="bug-open">Сообщить о баге</button>' +
    "</section>" +
    '<section class="set-card" id="set-ads">' +
      '<p class="set-head">' + setIco('<rect x="2" y="4" width="20" height="14" rx="2"/><path d="M10 9l5 3-5 3V9z"/>') + "Реклама</p>" +
      '<p class="subtle">Внутренние ролики двора. По умолчанию включена. Отключить можно с любой лицензией. Частоту менять — только с лицензией разработчика.</p>' +
      '<button type="button" class="set-switch" id="ad-off" role="switch" aria-checked="' + (!adOff() ? "true" : "false") + '">' +
        "<span>Реклама</span><span class=\"pill" + (!adOff() ? " on" : "") + '\">' + (!adOff() ? "включена" : "отключена") + "</span></button>" +
      (!isPaid() ? '<a class="btn wide gold" href="#/donate" style="margin-top:6px">К лицензии, чтобы отключить</a>' : '') +
      (isDev() ? '<div class="notes-when" style="margin-top:10px"><span>Частота, минут</span><input type="number" id="ad-freq" min="5" max="120" value="' + adFreqMin() + '" /></div>' : '<p class="subtle" style="margin-top:8px">Частота: ' + adFreqMin() + ' мин. Менять — с лицензией разработчика.</p>') +
    "</section>" +
    '<section class="set-card" id="set-ads-list">' +
      '<p class="set-head">' + setIco('<path d="M4 6h16M4 12h16M4 18h10"/>') + "Ролики</p>" +
      '<p class="subtle">Список внутренних роликов. Можно посмотреть вручную.</p>' +
      '<div style="display:flex;flex-direction:column;gap:6px;margin-top:6px">' +
        ADS.map(function(a){ return '<button type="button" class="btn off" data-ad="'+a.id+'">'+esc(a.title)+'</button>'; }).join("") +
      '</div>' +
    "</section>" +
    '<section class="set-card">' +
      '<p class="set-head">' + setIco('<circle cx="8" cy="15" r="4"/><path d="M10.85 12.15 19 4l2 2-8.15 8.15"/><path d="M18 5l3 3"/><path d="M2 2l3.5 3.5"/>') + "Лицензия</p>" +
      '<p class="subtle">Код доступа и добровольная поддержка двора. Пока лицензии нет, рубль в шапке ведёт сюда же.</p>' +
      '<a class="btn wide gold" href="#/donate">Открыть лицензию</a>' +
    "</section>" +
    '<a class="btn wide gold" href="#/about" style="margin-top:16px;height:56px;font-size:16px">О приложении</a>' +
    '<button type="button" class="ver-tap" id="ver-tap">Версия: ' + esc((APP && APP.version) || "1.65.16") +
      "<br/>Лицензия: " + licenseLabel() + "</button>" +
    (verNote ? '<p class="bak-note">' + esc(verNote) + "</p>" : "") +
    (adminShown() ?
    '<div class="set-rule" role="separator"><span></span><span class="set-rule-lab">' +
      setIco('<path d="M12 3l8 4v5c0 5-3.5 8.5-8 10C7.5 20.5 4 17 4 12V7z"/>') +
      "Админка</span><span></span></div>" +
    '<p class="subtle" style="text-align:center;margin-top:8px">Предназначено исключительно для разработчика приложения. Здесь быстрые ссылки автора — чужой аккаунт сюда не пустят.</p>' +
    (adminNote ? '<p class="bak-note">' + esc(adminNote) + "</p>" : "") +
    '<section class="set-card">' +
      '<p class="set-head">' + setIco('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>') + "Письменный стол</p>" +
      '<p class="subtle">Чат, где сначала придумали истории про Юрца. Истории пишутся здесь, сценарий канала — ниже, в студии.</p>' +
      '<button type="button" class="btn wide desk" id="desk-open">Открыть стол</button>' +
    "</section>" +
    '<section class="set-card">' +
      '<p class="set-head">' + setIco('<rect x="2" y="7" width="20" height="13" rx="2"/><path d="M8 2l4 5 4-5"/>') + "Творческая студия</p>" +
      '<p class="subtle">Панель канала на YouTube и чат, где лежит полный сценарий. Истории — на письменном столе выше.</p>' +
      '<button type="button" class="btn wide script" id="script-open">Открыть сценарий</button>' +
      '<button type="button" class="btn wide studio" id="studio-open" style="margin-top:8px">Открыть студию</button>' +
    "</section>" +
    '<section class="set-card">' +
      '<p class="set-head">' + setIco('<path d="M16 18l6-6-6-6M8 6l-6 6 6 6"/>') + "Разработка</p>" +
      '<p class="subtle">Два входа. Grok — чат, где собирается двор. Gemini помогает дописать проект: новые идеи и другой взгляд на дело. Пока открывается само приложение Gemini, конкретный чат будет позже.</p>' +
      '<button type="button" class="btn wide devchat" id="dev-open">Разработка в Grok</button>' +
      '<button type="button" class="btn wide gemini" id="gem-open" style="margin-top:8px">Разработка в Gemini</button>' +
    "</section>" +
    '<section class="set-card">' +
      '<p class="set-head">' + setIco('<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.81.36 1.6.7 2.34a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.74.34 1.53.57 2.34.7A2 2 0 0 1 22 16.92z"/>') + "Связь</p>" +
      '<p class="subtle">Позвонить помойному королю. Короткий набор, как его зовут. Живой номер в приложении не лежит.</p>' +
      '<button type="button" class="btn wide call" id="king-call">Позвонить</button>' +
    "</section>" +
    (isDev() ?
    '<section class="set-card">' +
      '<p class="set-head">' + setIco('<path d="M21 2l-2 2m-7.6 7.6L3 21l7.4-8.4M15 9l6-6"/><circle cx="9" cy="9" r="2"/>') + "Чит-коды</p>" +
      '<p class="subtle">Одно поле на все слова двора. Регистр не важен. «Коды доступа» — список слов. Без кода разработчика этого блока нет.</p>' +
      '<button type="button" class="btn wide gold" id="cheat-admin">Ввести код</button>' +
      '<button type="button" class="btn wide codes" id="cheat-book" style="margin-top:8px">Коды доступа</button>' +
    "</section>" : "") +
    '<section class="set-card' + (isDev() ? "" : " notes-locked") + '">' +
      '<button type="button" class="set-switch" id="hide-rub" role="switch" aria-checked="' + (hideRubOn() ? "true" : "false") + '">' +
        '<span>Спрятать ₽ в шапке</span><span class="pill' + (hideRubOn() ? " on" : "") + '">' + (hideRubOn() ? "спрятана" : "на месте") + "</span></button>" +
      '<p class="subtle">' + (isDev() ? "Кнопка рубля пропадёт из шапки. Снимешь лицензию разработчика — вернётся сама." : "Только с лицензией разработчика. Нажми — спросит код.") + "</p>" +
    "</section>" +
    '<button type="button" class="btn wide rain" id="admin-close" style="margin-top:16px">Закрыть админку</button>' : "");
  return shell(html, "about");
}
// openGemini: Открывает Gemini через натив или openUrl. Для канала разработчика.
function openGemini() {
  try {
    if (window.YurecNative && typeof window.YurecNative.openGemini === "function") {
      window.YurecNative.openGemini();
      return;
    }
  } catch (e) {}
  openUrl("https://gemini.google.com");
}
// openUrl: window.open, а если не вышло — переход в этом же окне.
function openUrl(url) {
  try { window.open(url, "_blank"); } catch (e) { window.location.href = url; }
}
var KING_TEL = "962";
// openKingDial: Звонок на KING_TEL через натив. Нет моста — tel: ссылка.
function openKingDial() {
  try {
    if (window.YurecNative && typeof window.YurecNative.openDial === "function") {
      window.YurecNative.openDial(KING_TEL);
      return;
    }
  } catch (e) {}
  try { window.location.href = "tel:" + KING_TEL; } catch (e2) {}
}
var modalLockY = 0;
// lockModal: Запирает прокрутку под модалкой и возвращает место. Повторный on не дёргает страницу.
function lockModal(on) {
  var html = document.documentElement;
  var body = document.body;
  if (on) {
    modalLockY = window.scrollY || 0;
    html.classList.add("modal-lock");
    body.style.top = "-" + modalLockY + "px";
    if (!window._yurecModalTouch) {
      window._yurecModalTouch = function (e) {
        if (!document.documentElement.classList.contains("modal-lock")) return;
        var t = e.target;
        while (t && t.nodeType === 1) {
          var tag = (t.tagName || "").toLowerCase();
          var cls = String(t.className || "");
          if (tag === "textarea" || tag === "input" || cls.indexOf("bug-facts") !== -1 || cls.indexOf("news-card") !== -1 || cls.indexOf("box") !== -1) return;
          t = t.parentElement;
        }
        e.preventDefault();
      };
      document.addEventListener("touchmove", window._yurecModalTouch, { passive: false });
    }
  } else {
    html.classList.remove("modal-lock");
    body.style.top = "";
    try { window.scrollTo(0, modalLockY); } catch (e) {}
  }
}
// openBugModal: Модалка бага. Ссылки собирает buildBugBody. Закрытие внутри closeBug.
function openBugModal() {
  var el = document.getElementById("bug-modal");
  if (!el) {
    el = document.createElement("div");
    el.id = "bug-modal";
    el.className = "modal";
    el.innerHTML = '<form class="box">' +
      '<p class="ttl">Нашли баг?</p>' +
      '<p class="hint">Напишите, что сломалось и на каком экране. К сообщению сама пришьётся карточка устройства. Скриншот или запись экрана очень помогают.</p>' +
      '<textarea id="bug-text" rows="5" placeholder="Что нажал, что увидел, чего ждал…"></textarea>' +
      '<pre class="bug-facts" id="bug-dev"></pre>' +
      '<a class="btn wide tg" id="bug-tg" href="#">В Telegram</a>' +
      '<a class="btn wide purple" id="bug-mail" href="#">На почту</a>' +
      '<button type="button" class="btn danger wide" id="bug-cancel">Отмена</button></form>';
    document.body.appendChild(el);
    // closeBug: Внутри openBugModal: прячет модалку и снимает lockModal.
    function closeBug() { el.style.display = "none"; lockModal(false); }
    el.addEventListener("click", function (e) { if (e.target === el) closeBug(); });
    document.getElementById("bug-cancel").addEventListener("click", closeBug);
    // refreshLinks: Внутри openBugModal: пересобирает ссылки Telegram и почты от текущего текста.
    function refreshLinks() {
      var body = buildBugBody((document.getElementById("bug-text") || {}).value || "Опишите, что случилось.");
      var tg = document.getElementById("bug-tg");
      var mail = document.getElementById("bug-mail");
      if (tg) tg.href = SUPPORT_TG + "?text=" + encodeURIComponent(body);
      if (mail) mail.href = "mailto:" + SUPPORT_MAIL + "?subject=" + encodeURIComponent("Баг: Жизнь Юрца") + "&body=" + encodeURIComponent(body);
    }
    document.getElementById("bug-text").addEventListener("input", refreshLinks);
    var mailBtn = document.getElementById("bug-mail");
    if (mailBtn) mailBtn.addEventListener("click", function (e) {
      var body = buildBugBody((document.getElementById("bug-text") || {}).value || "Опишите, что случилось.");
      if (window.YurecNative && typeof window.YurecNative.openMail === "function") {
        e.preventDefault();
        window.YurecNative.openMail(SUPPORT_MAIL, "Баг: Жизнь Юрца", body);
      }
    });
    refreshLinks();
  }
  var ta = document.getElementById("bug-text");
  if (ta) ta.value = "";
  var body = buildBugBody("Опишите, что случилось.");
  var tg = document.getElementById("bug-tg");
  var mail = document.getElementById("bug-mail");
  if (tg) tg.href = SUPPORT_TG + "?text=" + encodeURIComponent(body);
  if (mail) mail.href = "mailto:" + SUPPORT_MAIL + "?subject=" + encodeURIComponent("Баг: Жизнь Юрца") + "&body=" + encodeURIComponent(body);
  var d = document.getElementById("bug-dev");
  if (d) d.textContent = deviceInfoBlock();
  el.style.display = "flex";
  lockModal(true);
}
// openDevModal: Ввод ключа разработчика. Верный ключ идёт в unlockDeveloper.
function openDevModal() {
  var el = document.getElementById("dev-modal");
  if (!el) {
    el = document.createElement("div");
    el.id = "dev-modal";
    el.className = "modal";
    el.innerHTML = '<form class="box">' +
      '<p class="ttl">Ключ разработчика</p>' +
      '<p class="hint" id="dev-hint">Быстрые ссылки для перехода в Творческую студию YouTube и в облачный чат с Grok. Полезно исключительно для разработчика приложения.</p>' +
      '<input id="dev-key" type="text" autocomplete="off" placeholder="ключ" />' +
      '<p class="hint" id="dev-err"></p>' +
      '<div class="row"><button type="button" class="btn danger" id="dev-cancel">Отмена</button>' +
      '<button type="submit" class="btn gold" id="dev-enter">Войти</button></div></form>';
    document.body.appendChild(el);
    el.addEventListener("click", function (e) { if (e.target === el) { el.style.display = "none"; lockModal(false); } });
    document.getElementById("dev-cancel").addEventListener("click", function () { el.style.display = "none"; lockModal(false); });
    el.querySelector("form").addEventListener("submit", function (e) {
      e.preventDefault();
      var v = ((document.getElementById("dev-key") || {}).value || "");
      if (!unlockDeveloper(v)) {
        var h = document.getElementById("dev-err");
        if (h) { h.textContent = "Неверный ключ."; h.className = "hint err"; }
        return;
      }
      el.style.display = "none";
      try { burstFireworks(); } catch (err) {}
      try { paint(); } catch (err2) {}
      lockModal(false);
    });
  }
  var inp = document.getElementById("dev-key");
  if (inp) inp.value = "";
  var err = document.getElementById("dev-err");
  if (err) { err.className = "hint"; err.textContent = "Один раз — и окно больше не появится."; }
  var hint = document.getElementById("dev-hint");
  if (hint) {
    hint.textContent = "Быстрые ссылки для перехода в Творческую студию YouTube и в облачный чат с Grok. Полезно исключительно для разработчика приложения.";
  }
  el.style.display = "flex";
  lockModal(true);
  window.setTimeout(function () { if (inp) inp.focus(); }, 50);
}
var ADMIN_CHEAT_MSG = {
  joke: "Гоша каркнул. И всё. Двор ржёт.",
  raven: "Все зашквары открыты до перезахода. Честные медали на месте. Жми ОК — откроются зашквары.",
  hack: "Уровни открыты. Даже бабка вышла из бака.",
  paid: "Лицензия стоит. Двор твой.",
  dev: "Режим разработчика. Студия и чат открываются без спроса."
};
var CHEAT_BOOK = [
  ["хакер", "Открывает уровни игр."],
  ["легенда", "Включает лицензию."],
  ["император", "Режим разработчика."],
  ["ворон", "Все зашквары до перезахода. Честные медали не трогает."],
  ["РЕВЭЛ", "Шутка. Ворон на весь экран и запись «Гоша — РЕВЭЛ». Больше ничего."]
];
var adminRavenOk = false;
// unlockAllPlay: Чит: открывает концовки и флаги АВ, Арка и квестов. Пишет пачку ключей yurec-*.
function unlockAllPlay() {
  try {
    localStorage.setItem("yurec-av-all", "1");
    localStorage.setItem("yurec-av-batya", "1");
    localStorage.setItem("yurec-av-sveta", "1");
    localStorage.setItem("yurec-av-kostya", "1");
    localStorage.setItem("yurec-ark-all", "1");
  } catch (e) {}
  var i, j, lvl, ids;
  for (i = 0; i < LEVELS.length; i++) {
    lvl = LEVELS[i];
    ids = [];
    for (j = 0; j < (lvl.endings || []).length; j++) ids.push(lvl.endings[j].id);
    try { localStorage.setItem("yurec-game-endings:" + lvl.id, JSON.stringify(ids)); } catch (e2) {}
  }
}
var ravenTimer = 0;
var ravenAudio = null;
// hideRaven: Снимает шутку ворона, глушит звук и отпускает lockModal.
function hideRaven() {
  var el = document.getElementById("raven-joke");
  if (el && el.parentNode) el.parentNode.removeChild(el);
  if (ravenTimer) { window.clearTimeout(ravenTimer); ravenTimer = 0; }
  if (ravenAudio) {
    try { ravenAudio.pause(); ravenAudio.src = ""; } catch (e) {}
    ravenAudio = null;
  }
  try { lockModal(false); } catch (e2) {}
}
// burstRaven: Полноэкранный ворон на несколько секунд. Звук только если SOUND_KEY не выключен.
function burstRaven() {
  hideRaven();
  var el = document.createElement("div");
  el.id = "raven-joke";
  el.className = "raven-joke";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-label", "Гоша");
  el.innerHTML = '<span class="raven-joke-sky"></span>' +
    '<svg class="raven-joke-bird" viewBox="0 0 64 40" aria-hidden="true">' +
    '<path fill="#0a0a0c" stroke="#c9a227" stroke-width="1.2" d="M8 22c6-10 16-16 28-14 6 1 12 5 18 2-4 6-8 10-6 16 2 5-2 10-8 11-8 1-16-2-22-7-4 4-8 6-12 5 4-4 6-8 2-13z"/>' +
    '<circle cx="46" cy="14" r="2.2" fill="#c9a227"/>' +
    '<path fill="#c9a227" d="M52 13l10 2-10 3z"/></svg>' +
    '<p class="raven-joke-word">РЕВЭЛ</p><p class="raven-joke-sub">кар-кар</p>';
  document.body.appendChild(el);
  try { lockModal(true); } catch (e0) {}
  try {
    if (localStorage.getItem(SOUND_KEY) !== "0") {
      ravenAudio = new Audio("quotes/gosha-revel.mp3");
      ravenAudio.loop = false;
      ravenAudio.play().catch(function () {});
    }
  } catch (e) {}
  ravenTimer = window.setTimeout(hideRaven, 5000);
}
// applyAdminCheat: Разбирает код админки: шутка, подгляд зашкваров, чит игр или отказ. PAID_KEY не продаёт.
function applyAdminCheat(raw) {
  if (window.YurecGate && window.YurecGate.joke(raw)) { burstRaven(); return "joke"; }
  if (window.YurecGate && window.YurecGate.raven(raw)) { setAchPeek(true); return "raven"; }
  if (window.YurecGate && window.YurecGate.cheat(raw)) {
    unlockAllPlay();
    try { window.dispatchEvent(new Event("yurec-matrix")); } catch (e) {}
    return "hack";
  }
  if (unlockDeveloper(raw)) return "dev";
  if (window.YurecGate && window.YurecGate.paid(raw)) {
    try { localStorage.setItem(PAID_KEY, "1"); } catch (e) {}
    return "paid";
  }
  return false;
}
// closeAdminCheat: Прячет модалку админ-чита и снимает замок прокрутки.
function closeAdminCheat(keepLock) {
  var el = document.getElementById("admin-cheat-modal");
  if (el) el.style.display = "none";
  adminRavenOk = false;
  var btn = document.getElementById("admin-cheat-enter");
  if (btn) btn.textContent = "Открыть";
  if (!keepLock) lockModal(false);
}
// openAdminCheatModal: Модалка чита. Без isDev сразу выходит.
function openAdminCheatModal() {
  if (!isDev()) return;
  var el = document.getElementById("admin-cheat-modal");
  if (!el) {
    el = document.createElement("div");
    el.id = "admin-cheat-modal";
    el.className = "modal";
    el.innerHTML = '<form class="box">' +
      '<p class="ttl">Чит-коды</p>' +
      '<p class="hint">Введи слово двора. Регистр не важен. Гоша смотрит, но молчит.</p>' +
      '<input id="admin-cheat-key" type="text" autocomplete="off" placeholder="код" />' +
      '<p class="hint" id="admin-cheat-err">Одно поле на все слова.</p>' +
      '<div class="row"><button type="button" class="btn danger" id="admin-cheat-cancel">Закрыть</button>' +
      '<button type="submit" class="btn gold" id="admin-cheat-enter">Открыть</button></div></form>';
    document.body.appendChild(el);
    el.addEventListener("click", function (e) { if (e.target === el) closeAdminCheat(false); });
    document.getElementById("admin-cheat-cancel").addEventListener("click", function () { closeAdminCheat(false); });
    el.querySelector("form").addEventListener("submit", function (e) {
      e.preventDefault();
      if (adminRavenOk) {
        closeAdminCheat(false);
        go("/zashkvary");
        return;
      }
      var inp = document.getElementById("admin-cheat-key");
      var v = (inp && inp.value) || "";
      var kind = applyAdminCheat(v);
      var h = document.getElementById("admin-cheat-err");
      if (!kind) {
        if (h) { h.textContent = "Не тот код. Гоша смотрит."; h.className = "hint err"; }
        return;
      }
      if (inp) inp.value = "";
      if (kind === "raven") {
        adminRavenOk = true;
        if (h) { h.textContent = ADMIN_CHEAT_MSG.raven; h.className = "hint"; }
        var enter = document.getElementById("admin-cheat-enter");
        if (enter) enter.textContent = "ОК";
        return;
      }
      if (h) { h.textContent = ADMIN_CHEAT_MSG[kind] || "Готово."; h.className = "hint"; }
      closeAdminCheat(kind === "joke");
      try { burstFireworks(); } catch (err) {}
      if (kind !== "joke") { try { paint(); } catch (err2) {} }
    });
  }
  var inp = document.getElementById("admin-cheat-key");
  if (inp) inp.value = "";
  adminRavenOk = false;
  var enter = document.getElementById("admin-cheat-enter");
  if (enter) enter.textContent = "Открыть";
  var err = document.getElementById("admin-cheat-err");
  if (err) { err.className = "hint"; err.textContent = "Одно поле на все слова."; }
  el.style.display = "flex";
  lockModal(true);
  window.setTimeout(function () { if (inp) inp.focus(); }, 50);
}
// openCheatBook: Книга кодов. Без лицензии разработчика зовёт openLegendLock.
function openCheatBook() {
  if (!isDev()) {
    openLegendLock();
    return;
  }
  var el = document.getElementById("cheat-book-modal");
  if (!el) {
    el = document.createElement("div");
    el.id = "cheat-book-modal";
    el.className = "modal";
    var rows = "";
    var i;
    for (i = 0; i < CHEAT_BOOK.length; i++) {
      rows += '<p class="ttl" style="font-size:15px;margin:12px 0 0">' + esc(CHEAT_BOOK[i][0]) + "</p>" +
        '<p class="hint" style="margin-top:2px">' + esc(CHEAT_BOOK[i][1]) + "</p>";
    }
    el.innerHTML = '<div class="box">' +
      '<p class="ttl">Коды доступа</p>' +
      '<p class="hint">Слова, которые принимает окно читов. Регистр не важен.</p>' +
      rows +
      '<button type="button" class="btn wide ghost" id="cheat-book-close" style="margin-top:14px">Закрыть</button></div>';
    document.body.appendChild(el);
    el.addEventListener("click", function (e) { if (e.target === el) { el.style.display = "none"; lockModal(false); } });
    document.getElementById("cheat-book-close").addEventListener("click", function () {
      el.style.display = "none";
      lockModal(false);
    });
  }
  el.style.display = "flex";
  lockModal(true);
}
// openLegendLock: Замок перед книгой кодов. Верный ключ — unlockDeveloper.
function openLegendLock() {
  var el = document.getElementById("legend-lock-modal");
  if (!el) {
    el = document.createElement("div");
    el.id = "legend-lock-modal";
    el.className = "modal";
    el.innerHTML = '<form class="box">' +
      '<p class="ttl">Коды доступа</p>' +
      '<p class="hint">Список слов закрыт. Сначала код разработчика.</p>' +
      '<input id="legend-lock-key" type="text" autocomplete="off" placeholder="код разработчика" />' +
      '<p class="hint" id="legend-lock-err">Без этого слова списка нет.</p>' +
      '<div class="row"><button type="button" class="btn danger" id="legend-lock-cancel">Закрыть</button>' +
      '<button type="submit" class="btn gold">Открыть</button></div></form>';
    document.body.appendChild(el);
    el.addEventListener("click", function (e) { if (e.target === el) { el.style.display = "none"; lockModal(false); } });
    document.getElementById("legend-lock-cancel").addEventListener("click", function () {
      el.style.display = "none";
      lockModal(false);
    });
    el.querySelector("form").addEventListener("submit", function (e) {
      e.preventDefault();
      var v = ((document.getElementById("legend-lock-key") || {}).value || "");
      if (!unlockDeveloper(v)) {
        var h = document.getElementById("legend-lock-err");
        if (h) { h.textContent = "Не тот код. Список не откроется."; h.className = "hint err"; }
        return;
      }
      el.style.display = "none";
      lockModal(false);
      try { burstFireworks(); } catch (err) {}
      try { paint(); } catch (err2) {}
      openCheatBook();
    });
  }
  var inp = document.getElementById("legend-lock-key");
  if (inp) inp.value = "";
  var err = document.getElementById("legend-lock-err");
  if (err) { err.className = "hint"; err.textContent = "Без этого слова списка нет."; }
  el.style.display = "flex";
  lockModal(true);
  window.setTimeout(function () { if (inp) inp.focus(); }, 50);
}
// bindFontCard: Живой кегль в настройках: слайдер, число и гарнитура. Превью внутри paintLive.
function bindFontCard() {
  var num = $("#font-num");
  var range = $("#font-range");
  var sample = $("#font-sample");
  var who = $("#font-who");
  if (!num || !range) return;
  // paintLive: Внутри bindFontCard: сразу показывает кегль и гарнитуру, не дожидаясь paint.
  function paintLive(n, src) {
    var face = readFontFace();
    if (sample) {
      sample.style.fontSize = n + "px";
      sample.style.fontFamily = face.stack;
    }
    if (who) {
      var label = src === "slider" ? "шкала" : src === "keys" ? "число" : "сброс A±";
      who.textContent = "Сейчас " + n + ", " + face.label + ". Последним было: " + label + ".";
    }
  }
  range.addEventListener("input", function () {
    var n = writeFontSize(range.value, "slider");
    num.value = String(n);
    paintLive(n, "slider");
  });
  num.addEventListener("input", function () {
    var raw = String(num.value || "");
    if (!/^\d+$/.test(raw)) return;
    var n = Number(raw);
    if (n < 8 || n > 32) return;
    writeFontSize(n, "keys");
    range.value = String(n);
    paintLive(n, "keys");
  });
  num.addEventListener("change", function () {
    var n = writeFontSize(num.value, "keys");
    num.value = String(n);
    range.value = String(n);
    paintLive(n, "keys");
  });
  var faces = document.querySelectorAll("[data-font-face]");
  var fi;
  for (fi = 0; fi < faces.length; fi++) {
    faces[fi].addEventListener("click", function () {
      writeFontFace(this.getAttribute("data-font-face"));
      paint();
    });
  }
}

// foldSet: Поиск по настройкам: нижний регистр, ё в е, лишние пробелы сняты.
function foldSet(s) {
  return String(s || "").toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ").replace(/^\s+|\s+$/g, "");
}
// settingsHit: Карточка подходит под запрос, если каждое слово нашлось в её тексте.
function settingsHit(hay, q) {
  var n = foldSet(hay);
  var parts = foldSet(q).split(" ");
  var i, p;
  for (i = 0; i < parts.length; i++) {
    p = parts[i];
    if (p && n.indexOf(p) === -1) return false;
  }
  return true;
}
// applySettingsFilter: Прячет .set-card, где settingsHit не сошёлся. Пустой запрос показывает всё.
function applySettingsFilter() {
  var q = foldSet(settingsQuery);
  var cards = document.querySelectorAll(".set-card");
  var i, card, hide;
  for (i = 0; i < cards.length; i++) {
    card = cards[i];
    if (card.id === "set-search") continue;
    hide = !!q && !settingsHit(card.textContent || "", q);
    if (hide) card.setAttribute("hidden", "");
    else card.removeAttribute("hidden");
  }
  var extras = document.querySelectorAll(".set-rule");
  for (i = 0; i < extras.length; i++) {
    hide = !!q && !settingsHit(extras[i].textContent || "", q);
    if (hide) extras[i].setAttribute("hidden", "");
    else extras[i].removeAttribute("hidden");
  }
}
// bindSettingsSearch: Поле #set-q пишет settingsQuery и фильтрует карточки на каждом вводе.
function bindSettingsSearch() {
  var setQ = document.getElementById("set-q");
  if (!setQ) return;
  setQ.addEventListener("input", function () {
    settingsQuery = setQ.value;
    applySettingsFilter();
  });
  applySettingsFilter();
}
// bindSettings: Все клики настроек: тема, тумблеры, виджеты, бэкап, уведомления. План правит patchNote.
function bindSettings() {
  var i, btns = document.querySelectorAll("[data-theme-set]");
  for (i = 0; i < btns.length; i++) {
    btns[i].addEventListener("click", function () {
      setTheme(this.getAttribute("data-theme-set"));
      paint();
    });
  }
  on($("#theme-system"), "click", function () { setTheme("system"); paint(); });
  on($("#ny-any"), "click", function () { toggleNyAny(); paint(); });
  on($("#ny-mute"), "click", function () { toggleNyMute(); paint(); });
  on($("#bday-any"), "click", function () { toggleBdayAny(); paint(); });
  on($("#bday-mute"), "click", function () { toggleBdayMute(); paint(); });
  document.querySelectorAll("[data-ny-anim]").forEach(function(btn){
    btn.onclick = function(){ showHolidayAnim(NY_ANIMS, btn.getAttribute("data-ny-anim")); };
  });
  document.querySelectorAll("[data-bday-anim]").forEach(function(btn){
    btn.onclick = function(){ showHolidayAnim(BDAY_ANIMS, btn.getAttribute("data-bday-anim")); };
  });
  bindFontCard();
  bindPostcard();
  bindSettingsSearch();
  on($("#tour-again"), "click", function () {
    go("/");
    window.setTimeout(function () { startTour(true); }, 80);
  });
  on($("#book-nav"), "click", function () { setBookNav(!showBookNav()); paint(); });
  on($("#citats-nav"), "click", function () { setCitatsNav(!showCitatsNav()); paint(); });
  on($("#zash-nav"), "click", function () { setZashNav(!showZashNav()); paint(); });
  on($("#info-nav"), "click", function () { setInfoNav(!showInfoNav()); paint(); });
  on($("#ai-nav"), "click", function () { setAiNav(!showAiNav()); paint(); });
  on($("#ai-top"), "click", function () { setAiTop(!showAiTop()); paint(); });
  on($("#ai-keep"), "click", function () { setAiKeep(!showAiKeep()); paint(); });
  on($("#ai-share"), "click", function () {
    try { sessionStorage.setItem("yurec-ai-share", "1"); } catch (e) {}
    location.hash = "#/chat";
  });
  on($("#ai-pin"), "click", function () {
    var how = pinChatShortcut();
    chatNote = how === "ok" ? "Android спросит: добавить ярлык «Юрец AI»." : (how === "need" ? "Разреши ярлыки и нажми ещё раз." : "Ярлык ставится в телефонной сборке.");
    paint();
  });
  on($("#notes-dev-lock"), "click", function () { openDevModal(); });
  if (window._notesPermTimer) { clearInterval(window._notesPermTimer); window._notesPermTimer = 0; }
  window._notesPermTimer = setInterval(function () {
    var el = document.getElementById("notes-perm");
    if (!el) { clearInterval(window._notesPermTimer); window._notesPermTimer = 0; return; }
    el.textContent = notesPermText(notesPermNow());
  }, 1500);
  on($("#notes-ask"), "click", function () {
    notesNote = notesHint(notesRun(false));
    paint();
  });
  on($("#notes-master"), "click", function () {
    try { localStorage.setItem("yurec-notes-master", notesMasterOn() ? "0" : "1"); } catch (e) {}
    syncNotesFlags();
    paint();
  });
  on($("#notes-boot"), "click", function () {
    try { localStorage.setItem("yurec-upd-boot", notesBootOn() ? "0" : "1"); } catch (e) {}
    syncNotesFlags();
    paint();
  });
  on($("#media-bar"), "click", function () {
    var cur = true;
    try { cur = localStorage.getItem("yurec-media-bar") !== "0"; } catch (e) {}
    try { localStorage.setItem("yurec-media-bar", cur ? "0" : "1"); } catch (e2) {}
    paint();
  });
  on($("#ad-off"), "click", function () {
    if (!isPaid()) { go("/donate"); return; }
    var cur = adOff();
    try { localStorage.setItem(AD_OFF_KEY, cur ? "0" : "1"); } catch (e) {}
    paint();
  });
  var freqEl = document.getElementById("ad-freq");
  if (freqEl) freqEl.onchange = function () {
    var v = parseInt(this.value, 10);
    if (isNaN(v) || v < 5) v = 5;
    if (v > 120) v = 120;
    try { localStorage.setItem(AD_FREQ_KEY, String(v)); } catch (e) {}
  };
  document.querySelectorAll("[data-ad]").forEach(function(btn){
    btn.onclick = function(){ showAd(btn.getAttribute("data-ad")); };
  });
  on($("#notes-test"), "click", function () {
    notesNote = notesHint(notesRun("all"));
    paint();
  });
  on($("#notes-test-ann"), "click", function () {
    notesNote = notesHint(notesRun("ann"));
    paint();
  });
  // noteKeep: Внутри bindSettings: переносит дату канала, чтобы переключатель её не стёр.
  function noteKeep(c, next) {
    if (c && c.date) next.date = c.date;
    return next;
  }
  // patchNote: Внутри bindSettings: меняет один канал плана, пушит его и перерисовывает.
  function patchNote(id, fn) {
    var plan = readNotesPlan();
    if (!plan[id]) return;
    plan[id] = fn(plan[id]);
    pushNotesPlan(plan);
    paint();
  }
  var noteNodes = document.querySelectorAll("[data-note-on],[data-note-span],[data-note-rand],[data-note-def],[data-note-test],[data-note-date]");
  var ni;
  for (ni = 0; ni < noteNodes.length; ni++) {
    noteNodes[ni].addEventListener("click", function () {
      var id = this.getAttribute("data-note-on") || this.getAttribute("data-note-span") || this.getAttribute("data-note-rand") || this.getAttribute("data-note-def") || this.getAttribute("data-note-test") || this.getAttribute("data-note-date");
      if (this.hasAttribute("data-note-test")) {
        notesNote = notesHint(notesRun(id));
        paint();
        return;
      }
      if (this.hasAttribute("data-note-on")) {
        patchNote(id, function (c) { return noteKeep(c, { on: !c.on, mode: c.mode, min: c.min }); });
        return;
      }
      if (this.hasAttribute("data-note-span")) {
        patchNote(id, function (c) {
          var own = c.on && c.mode !== "span";
          if (own) return noteKeep(c, { on: true, mode: "span", min: -1 });
          return noteKeep(c, { on: true, mode: "clock", min: c.min >= 0 ? c.min : 480 });
        });
        return;
      }
      if (this.hasAttribute("data-note-rand")) {
        patchNote(id, function (c) { return noteKeep(c, { on: true, mode: "random", min: Math.floor(Math.random() * 1440) }); });
        return;
      }
      if (this.hasAttribute("data-note-date")) {
        patchNote(id, function (c) {
          if (c.date) {
            var next = { on: true, mode: c.mode === "span" ? "clock" : c.mode, min: c.min };
            return next;
          }
          var d = new Date();
          var iso = d.getFullYear() + "-" + (d.getMonth() < 9 ? "0" : "") + (d.getMonth() + 1) + "-" + (d.getDate() < 10 ? "0" : "") + d.getDate();
          return { on: true, mode: c.mode === "span" ? "clock" : (c.mode || "clock"), min: c.min >= 0 ? c.min : 480, date: iso };
        });
        return;
      }
      patchNote(id, function (c) { return noteKeep(c, { on: true, mode: "clock", min: 480 }); });
    });
  }
  var noteTimes = document.querySelectorAll("[data-note-time]");
  for (ni = 0; ni < noteTimes.length; ni++) {
    noteTimes[ni].addEventListener("change", function () {
      var id = this.getAttribute("data-note-time");
      var mins = notesClockMinutes(this.value || "08:00");
      if (mins < 0) mins = 480;
      patchNote(id, function (c) { return noteKeep(c, { on: true, mode: "clock", min: mins }); });
    });
  }
  var noteDays = document.querySelectorAll("[data-note-day]");
  for (ni = 0; ni < noteDays.length; ni++) {
    noteDays[ni].addEventListener("change", function () {
      var id = this.getAttribute("data-note-day");
      var day = this.value || "";
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return;
      patchNote(id, function (c) { return { on: true, mode: c.mode === "span" ? "clock" : c.mode, min: c.min >= 0 ? c.min : 480, date: day }; });
    });
  }
  on($("#widget-pin"), "click", function () {
    var how = pinQuoteWidget();
    widgetNote = how === "ok" ? "Android спросит: добавить виджет на рабочий стол." : (how === "old" ? "Зажми пустое место на рабочем столе → Виджеты → Жизнь Юрца." : (how === "need" ? "Добавь вручную: долгий тап по столу → виджеты." : "Виджет ставится в телефонной сборке."));
    paint();
  });
  var freq = document.querySelectorAll("[data-widget-h]");
  var fi;
  for (fi = 0; fi < freq.length; fi++) {
    freq[fi].addEventListener("click", function () {
      setWidgetHours(Number(this.getAttribute("data-widget-h")));
      paint();
    });
  }
  on($("#widget-card"), "click", function () {
    setWidgetCard(!widgetCardOn());
    paint();
  });
  on($("#hero-pin"), "click", function () {
    var how = pinHeroWidget();
    heroNote = how === "ok" ? "Android спросит: добавить «Героя дня» на рабочий стол." : (how === "old" ? "Зажми пустое место на рабочем столе → Виджеты → Герой дня." : (how === "need" ? "Добавь вручную: долгий тап по столу → виджеты." : "Виджет ставится в телефонной сборке."));
    paint();
  });
  on($("#voice-pin"), "click", function () {
    var how = pinVoiceWidget();
    voiceNote = how === "ok" ? "Android спросит: добавить «Голос двора» на рабочий стол." : (how === "old" ? "Зажми пустое место на рабочем столе → Виджеты → Голос двора." : (how === "need" ? "Добавь вручную: долгий тап по столу → виджеты." : "Виджет ставится в телефонной сборке."));
    paint();
  });
  var heroFreq = document.querySelectorAll("[data-hero-h]");
  for (fi = 0; fi < heroFreq.length; fi++) {
    heroFreq[fi].addEventListener("click", function () {
      setHeroHours(Number(this.getAttribute("data-hero-h")));
      paint();
    });
  }
  on($("#ai-wipe"), "click", function () {
    if (!wipeChatAsk) { wipeChatAsk = true; paint(); return; }
    clearChatLog();
    wipeChatAsk = false;
    burstRain();
    chatNote = "История стёрта. Можно звонить сначала.";
    paint();
  });
  on($("#vibe-nav"), "click", function () { setVibrate(!showVibrate()); paint(); });
  on($("#sound-nav"), "click", function () { setSound(!showSound()); paint(); });
  on($("#awake-nav"), "click", function () { setKeepAwake(!showKeepAwake()); paint(); });
  on($("#scrub-nav"), "click", function () { setScrub(!showScrub()); paint(); });
  on($("#wipe-read"), "click", function () {
    if (!wipeReadAsk) { wipeReadAsk = true; paint(); return; }
    clearAllRead();
    wipeReadAsk = false;
    burstRain();
    paint();
  });
  on($("#wipe-char"), "click", function () {
    if (!wipeCharAsk) { wipeCharAsk = true; paint(); return; }
    resetCharOrder();
    wipeCharAsk = false;
    burstRain();
    paint();
  });
  on($("#wipe-games"), "click", function () {
    if (!wipeGamesAsk) { wipeGamesAsk = true; paint(); return; }
    resetGameOrder();
    wipeGamesAsk = false;
    burstRain();
    paint();
  });
  on($("#bak-export"), "click", function () {
    bakErr = "";
    var how = exportBackup();
    if (how === "native") bakNote = "Справка: /sdcard/Backup/Жизнь Юрца.json";
    else if (how === "need") bakNote = "Разреши доступ к файлам и нажми экспорт ещё раз.";
    else if (how) bakNote = "Файл «Жизнь Юрца.json» скачан. На телефоне — /sdcard/Backup/.";
    else bakNote = "Не удалось забрать справку.";
    if (!how) bakErr = bakNote, bakNote = "";
    paint();
  });
  on($("#bak-import"), "click", function () {
    if (!wipeBakAsk) { wipeBakAsk = true; paint(); return; }
    var inp = $("#bak-file");
    if (inp) inp.click();
  });
  on($("#bak-file"), "change", function () {
    var f = this.files && this.files[0];
    this.value = "";
    if (!f) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var pack = parseBackup(String(reader.result || ""));
        applyBackup(pack);
        wipeBakAsk = false;
        bakErr = "";
        bakNote = "Справка двора вернулась. Двор всё вспомнил.";
        paint();
        window.setTimeout(function () { window.location.reload(); }, 400);
      } catch (err) {
        bakErr = (err && err.message) ? err.message : "Файл не справка.";
        bakNote = "";
        paint();
      }
    };
    reader.readAsText(f);
  });
  var icos = document.querySelectorAll("[data-icon]");
  for (i = 0; i < icos.length; i++) {
    icos[i].addEventListener("click", function () {
      setAppIcon(this.getAttribute("data-icon"));
      paint();
    });
  }
  var names = document.querySelectorAll("[data-app-name]");
  for (i = 0; i < names.length; i++) {
    names[i].addEventListener("click", function () {
      setAppName(this.getAttribute("data-app-name"));
      paint();
    });
  }
  on($("#bug-open"), "click", function () { openBugModal(); });
  on($("#ver-tap"), "click", onVersionTap);
  on($("#admin-close"), "click", function () { hideAdmin(); paint(); });
  on($("#desk-open"), "click", function () { devGate(function () { openUrl(deskUrl()); }); });
  on($("#studio-open"), "click", function () { devGate(function () { openUrl(studioUrl()); }); });
  on($("#script-open"), "click", function () { devGate(function () { openUrl(scriptUrl()); }); });
  on($("#dev-open"), "click", function () { devGate(function () { openUrl(devChatUrl()); }); });
  on($("#gem-open"), "click", function () { devGate(function () { openGemini(); }); });
  on($("#king-call"), "click", function () { devGate(function () { openKingDial(); }); });
  on($("#hide-rub"), "click", function () {
    if (!isDev()) { openDevModal(); return; }
    setHideRub(!hideRubOn());
    paint();
  });
  on($("#cheat-admin"), "click", function () { openAdminCheatModal(); });
  on($("#cheat-book"), "click", function () { openCheatBook(); });
}

// collectPassport: Сводка двора: чтения, концовки, победы, мир, лицензия. Для экрана паспорта.
function collectPassport() {
  var read = readSlugs();
  var set = {};
  var i;
  for (i = 0; i < read.length; i++) set[read[i]] = 1;
  var ep = 0, epN = 0, vis = 0, visN = 0, song = 0, songN = 0, sms = 0, smsN = 0;
  var list = window.STORIES || stories || [];
  for (i = 0; i < list.length; i++) {
    var k = list[i].kind;
    var on = !!set[list[i].slug];
    if (k === "episode") { ep++; if (on) epN++; }
    else if (k === "visit") { vis++; if (on) visN++; }
    else if (k === "song") { song++; if (on) songN++; }
    else if (k === "sms") { sms++; if (on) smsN++; }
  }
  var questIds = ["day", "olimpik", "tsar", "mirage", "dinner"];
  var questDone = 0, questEnds = 0, questMax = 0;
  for (i = 0; i < questIds.length; i++) {
    var ends = endingsOf(questIds[i]);
    if (ends.length) questDone++;
    questEnds += ends.length;
  }
  for (i = 0; i < LEVELS.length; i++) questMax += (LEVELS[i].endings || []).length;
  var cwN = 0;
  for (i = 0; i < CWS.length; i++) if (endingsOf(CWS[i].id).length) cwN++;
  var avIds = ["povar", "lysy", "yasher", "batya", "sveta", "kostya"];
  var avLabel = { povar: "Повар", lysy: "Лысый хер", yasher: "Бабка-ящер", batya: "Батя", sveta: "Светлана", kostya: "Костя" };
  var av = winsOf("yurec-av-wins");
  var avN = 0;
  for (i = 0; i < avIds.length; i++) if (Number(av[avIds[i]]) > 0) avN++;
  var ast = {};
  try { ast = JSON.parse(localStorage.getItem("yurec-av-stats") || "{}") || {}; } catch (e) { ast = {}; }
  var svetaBest = ast.sveta && typeof ast.sveta.best === "number" && ast.sveta.best > 0 ? ast.sveta.best : null;
  var avBest = null;
  for (i = 0; i < avIds.length; i++) {
    var row = ast[avIds[i]];
    var b = row && typeof row.best === "number" ? row.best : null;
    if (b != null && (avBest == null || b < avBest.ms)) avBest = { id: avIds[i], ms: b };
  }
  var arkIds = ["flat", "olimp", "maxi", "yard", "boss", "tolik", "pharm", "fsb", "batya", "kostya"];
  var ark = winsOf("yurec-ark-wins");
  var arkN = 0;
  for (i = 0; i < arkIds.length; i++) if (Number(ark[arkIds[i]]) > 0) arkN++;
  var kst = {};
  try { kst = JSON.parse(localStorage.getItem("yurec-ark-stats") || "{}") || {}; } catch (e2) { kst = {}; }
  var arkBest = null;
  for (i = 0; i < arkIds.length; i++) {
    var bb = kst[arkIds[i]] && kst[arkIds[i]].best;
    if (typeof bb === "number" && (arkBest == null || bb < arkBest)) arkBest = bb;
  }
  var paid = false, dev = false;
  try {
    paid = localStorage.getItem(PAID_KEY) === "1";
    dev = localStorage.getItem(DEV_KEY) === "1";
  } catch (e3) {}
  var yt = ytProgress();
  var sto = stoProgress();
  var world = worldPassport();
  var wallN = readWall().length;
  var rows = [
    { k: "Серии", v: epN + " / " + ep, gold: epN === ep && ep > 0 },
    { k: "Песни", v: songN + " / " + song, gold: false },
    { k: "Визиты", v: visN + " / " + vis, gold: false },
    { k: "Бонусы", v: smsN + " / " + sms, gold: false },
    { k: "Квест", v: "уровней " + questDone + " / " + questIds.length, gold: false },
    { k: "Концовки квеста", v: questEnds + " / " + questMax, gold: false },
    { k: "Кроссворды", v: cwN + " / " + CWS.length, gold: cwN === CWS.length && CWS.length > 0 },
    { k: "Помойкобол", v: avN + " / " + avIds.length, gold: avN === avIds.length },
    { k: "Алконоид", v: arkN + " / " + arkIds.length, gold: arkN === arkIds.length },
    { k: "Юрца игра", v: (svoyaPlays() ? ("рекорд " + svoyaBest()) : "ещё не играл") + ", перья " + svoyaFeatherN() + " / 10", gold: svoyaFeatherN() >= 10 || svoyaBest() >= 15000 },
    { k: "Юртрис", v: "пройдено " + yt.n + " / 10" + (yt.best ? ", рекорд " + yt.best : ""), gold: yt.n >= 10 },
    { k: "100 к 1 бутылке", v: "рекорд " + sto.best + ", бутылок " + Math.min(sto.n, 10) + " / 10", gold: sto.n >= 10 },
    { k: "Мир Юрца", v: "патруль " + world.best + ", точек " + world.pins, gold: world.pins > 0 },
    { k: "Стена подъезда", v: wallN ? ruNoun(wallN, "надпись", "надписи", "надписей") : "мел ещё сухой", gold: wallN >= 10 },
    { k: "Зашквары двора", v: achCount() + " / " + ACH_ITEMS.length, gold: achCount() >= ACH_ITEMS.length },
    { k: "Лицензия", v: dev ? "Разработчик" : paid ? "Приобретена" : "Гость двора", gold: paid || dev }
  ];
  var lines = [];
  if (svetaBest != null) lines.push("Быстрее всего уделал Светку — " + formatSpan(svetaBest) + ".");
  if (avBest && avBest.id !== "sveta") lines.push("Рекорд Помойкобола: " + (avLabel[avBest.id] || avBest.id) + " за " + formatSpan(avBest.ms) + ".");
  if (arkBest != null) lines.push("Алконоид, лучший заход — " + formatSpan(arkBest) + ".");
  if (svoyaBest() > 0) lines.push("Юрца игра, лучший счёт — " + svoyaBest() + ".");
  if (yt.best > 0) lines.push("Юртрис, лучший счёт — " + yt.best + ".");
  if (sto.best > 0) lines.push("«100 к 1 бутылке», лучший счёт — " + sto.best + ".");
  if (world.best > 0) lines.push("Мир Юрца, патруль — " + world.best + ".");
  if (world.gosha > 0) lines.push("Гошу в мире Юрца ловили на " + world.gosha + ".");
  if (world.vodka > 0) lines.push("Водку в мире Юрца отстояли на " + world.vodka + ".");
  var streak = typeof ast.bestStreak === "number" ? ast.bestStreak : 0;
  if (streak > 1) lines.push("Максимальная серия побед в Помойкоболе — " + streak + ".");
  if (!lines.length) lines.push("Двор ещё ничего не запомнил. Читай, бей, разгадывай.");
  return { rows: rows, lines: lines };
}
// renderPassport: Экран паспорта из collectPassport. Назад — кнопка, не ссылка.
function renderPassport() {
  var data = collectPassport();
  var cover = "covers/passport.jpg";
  var html = '<button type="button" class="back" id="pass-back">← Назад</button>' +
    '<button type="button" class="iconzoom" data-zoom="' + cover + '" aria-label="Открыть обложку: Паспорт двора">' +
    '<img src="' + cover + '" alt="Паспорт двора" style="width:100%;max-width:22rem;margin:12px auto 0;display:block;border-radius:16px" /></button>' +
    '<p class="kicker" style="margin-top:16px;text-align:center">Справка</p>' +
    '<h2 style="font-size:28px;margin-top:4px;text-align:center">Паспорт двора</h2>' +
    '<p class="muted" style="text-align:center;margin-top:8px;font-family:var(--serif);font-size:16px;line-height:1.6">Что двор уже запомнил. Скринь в канал — или молчи, как Юрец после рюмки.</p>' +
    '<section class="pass-board">';
  var i, r;
  for (i = 0; i < data.rows.length; i++) {
    r = data.rows[i];
    html += '<div class="pass-row"><span class="k">' + esc(r.k) + '</span><span class="v' + (r.gold ? " gold" : "") + '">' + esc(r.v) + "</span></div>";
  }
  html += "</section><section class=\"pass-lines\">";
  for (i = 0; i < data.lines.length; i++) {
    html += "<p>" + esc(data.lines[i]) + "</p>";
  }
  html += "</section>";
  return shell(html, "about");
}
// bindPassport: Назад у паспорта и зум обложки.
function bindPassport() {
  on($("#pass-back"), "click", function () {
    if (window.history.length > 1) window.history.back();
    else go("/game");
  });
  var zooms = document.querySelectorAll("[data-zoom]");
  var i;
  for (i = 0; i < zooms.length; i++) {
    on(zooms[i], "click", function () { openZoom(this.getAttribute("data-zoom")); });
  }
}

// renderAbout: Экран «Инфо»: версия, лицензия, ссылки. Пять тапов по заголовку включают пасхалку.
function renderAbout() {
  var ver = (APP && APP.version) ? APP.version : "1.50.4";
  var built = (APP && APP.buildAt) ? APP.buildAt : "";
  var cover = aboutEgg ? "easter-horror.jpg" : "yurec-icon.jpg";
  var html = '<button type="button" class="iconzoom" data-zoom="' + cover + '" aria-label="Открыть обложку">' +
    '<img src="' + cover + '" alt="Жизнь Юрца" /></button>' +
    '<button type="button" class="egg-title" id="egg-title">' +
    '<p class="kicker" style="text-align:center;margin-top:18px">О приложении</p>' +
    '<h2 style="font-size:28px;text-align:center;margin-top:4px">Жизнь Юрца</h2>' +
    '<p class="muted" style="text-align:center;margin-top:4px">' + (aboutEgg ? "Артхаусный хоррор" : "Комедийная сага") + "</p></button>" +
    '<div class="about-copy">' +
    "<p>Сначала был открытый Telegram-канал: рассказы про Юрца, Лысого хера из «Олимпика», его «девушку» Светлану, бабку Зинаиду, ворона Гошу и хрущёвскую трёшку на улице Шотмана. Истории несколько раз редактировались с целью доведения до совершенства! Позднее к сериям были сгенерированы интерактивные обложки, отражающие содержимое конкретного эпизода — " +
    '<a href="https://t.me/yurec_xuec">https://t.me/yurec_xuec</a> <span class="subtle">(ID: 2552620595)</span></p>' +
    "<p>Потом те же серии начали получать экранизацию на YouTube — в какой-то момент уже с лицом, голосом и картинкой — " +
    '<a href="https://www.youtube.com/@yurec_xuec">https://www.youtube.com/@yurec_xuec</a> <span class="subtle">(ID: UCUe2h3bjoip1jAD2eX1stIA)</span></p>' +
    "<p>Дальше была попытка сделать небольшую текстовую игру (с помощью «Grok Build») для Windows с помощью автоматизированных скриптов на Python — " +
    '<a href="https://t.me/yurec_xuec/464">https://t.me/yurec_xuec/464</a></p>' +
    "<p>Теперь появилось это приложение (собрано через Grok Build: Create apps). Вся комедийная сага «Жизнь Юрца» — полностью оффлайн, прямо в телефоне. Без ленты. Без внешней рекламы. Без интернета. Внутри — смешные ролики двора. Внутри: все рассказы, ссылки на ролики и песни, цитаты, поиск, карточки персонажей, игры, раздел «Зашквары», встроенный ИИ «Юрец AI» и ещё куча всего, что раньше было размазано по разным местам — " +
    '<a href="https://t.me/yurec_xuec/479">https://t.me/yurec_xuec/479</a></p>' +
    "</div>";
  html += '<div class="links about-btns" data-tour="about-links">' +
    '<a class="btn tg wide" href="' + TG + '">Telegram · t.me/yurec_xuec</a>' +
    '<a class="btn yt wide" href="' + YT + '">YouTube · @yurec_xuec</a>' +
    '<a class="btn ideas wide" href="#/ideas">Нереализованные идеи</a>' +
    '<a class="btn log wide" href="#/changelog">История изменений</a></div>' +
    '<section class="disclaimer">' +
    '<p class="disc-label">· ДИСКЛЕЙМЕР ·</p>' +
    '<p class="disc-text">Основано на реальных событиях. Отдельные сцены драматизированы для усиления эмоционального воздействия. Материал носит исключительно юмористический и развлекательный характер и не преследует цели кого-либо оскорбить. Все совпадения с реальными лицами и событиями случайны.</p>' +
    (verNote ? '<p class="bak-note">' + esc(verNote) + "</p>" : "") +
    '<button type="button" class="ver ver-tap" id="about-ver">Версия: ' + esc(ver) + "</button>" +
    '<p class="ver">' +
    (built ? "Дата релиза: " + esc(built) + "<br/>" : "") +
    "Лицензия: " + licenseLabel() + "<br/>" +
    "Автор: Константин Смирнов<br/>Сборка: Grok</p>" +
    "</section>";
  if (aboutEgg) html += '<div class="egg-storm" id="egg-storm" aria-hidden="true"><i></i><i></i><i></i><span class="egg-bolt">⚡</span></div>';
  return shell(html, "about");
}

// renderIdeas: Короткий экран идей. Назад в Инфо.
function renderIdeas() {
  var ideas = [
    "Дальнейшее развитие проекта."
  ];
  var html = '<a class="back" href="#/about">← Назад в Инфо</a>' +
    '<p class="kicker" style="margin-top:16px">О приложении</p>' +
    '<h2 style="font-size:28px;margin-top:4px">Нереализованные идеи</h2>' +
    '<p class="ideas-lead">Здесь лежит то, до чего руки пока не доходят. Это не обещание и не дорожная карта — просто мысли, чтобы не стёрлись. Если когда-нибудь появятся время, бензин и вдохновение, часть этого может ожить. Пока — черновик Шотмана.</p>';
  var i;
  for (i = 0; i < ideas.length; i++) {
    html += '<p class="ideas-item">· ' + esc(ideas[i]) + "</p>";
  }
  return shell(html, "about");
}

// renderApk: Как поставить сборку: ссылки APK, IPA, EXE, DEB и сайт. Версию берёт из APP, не хардкодит релиз.
function renderApk() {
  var ver = (APP && APP.version) || "1.65.16";
  var html = '<a class="back" href="#/settings">← Назад в Настройки</a>' +
    '<p class="kicker" style="margin-top:16px">Установка</p>' +
    '<h2 style="font-size:28px;margin-top:4px">Поставить сборник</h2>' +
    '<p class="ideas-lead">Один двор, пять оболочек. Android — APK. iPhone — сайт в Safari на экран «Домой»; если есть джейлбрейк — IPA. Windows — EXE. Ubuntu — DEB. Macintosh — DMG.</p>' +
    '<section class="set-card">' +
      '<p class="set-head">Android — APK</p>' +
      '<p class="subtle">Пакет ru.yurec.xuec ' + esc(ver) + '. Android 5 и новее. Скачай yurec_xuec_' + esc(ver) + '.apk, открой файл, разреши установку из этого источника.</p>' +
      '<a class="btn wide gold" href="' + githubPkg("apk") + '">APK с GitHub</a>' +
    "</section>" +
    '<section class="set-card">' +
      '<p class="set-head">iPhone — сайт и IPA</p>' +
      '<p class="subtle">Без джейлбрейка: в Safari открой сайт, «Поделиться» → «На экран Домой». С джейлбрейком: скачай IPA и поставь через TrollStore или Sideloadly.</p>' +
      '<a class="btn wide off" href="' + GITHUB_WEB_URL + '">Открыть веб-сборник</a>' +
      '<a class="btn wide gold" href="' + githubPkg("ipa") + '" style="margin-top:8px">IPA с GitHub</a>' +
    "</section>" +
    '<section class="set-card">' +
      '<p class="set-head">Windows — EXE</p>' +
      '<p class="subtle">Портативный файл, установщик не нужен. Двойной щелчок. Если SmartScreen спросит — «Подробнее» → «Всё равно выполнить».</p>' +
      '<a class="btn wide gold" href="' + githubPkg("exe") + '">EXE с GitHub</a>' +
    "</section>" +
    '<section class="set-card">' +
      '<p class="set-head">Ubuntu — DEB</p>' +
      '<p class="subtle">Пакет yurec-xuec, amd64. sudo apt install ./yurec_xuec_' + esc(ver) + '.deb из папки загрузок — или открой файл в «Файлы».</p>' +
      '<a class="btn wide gold" href="' + githubPkg("deb") + '">DEB с GitHub</a>' +
    "</section>" +
    '<section class="set-card">' +
      '<p class="set-head">Macintosh — DMG</p>' +
      '<p class="subtle">Образ диска yurec_xuec_' + esc(ver) + '.dmg. И новые чипы, и старый Intel. Подписи Apple нет: правый клик → «Открыть».</p>' +
      '<a class="btn wide gold" href="' + githubPkg("dmg") + '">DMG с GitHub</a>' +
    "</section>" +
    '<section class="set-card">' +
      '<p class="set-head">Любая система — сайт</p>' +
      '<p class="subtle">Адрес nickstokes215.github.io/yurec_xuec. Chrome / Edge: меню → «Установить приложение».</p>' +
      '<a class="btn wide off" href="' + UPDATE_URL + '">Все релизы</a>' +
    "</section>";
  return shell(html, "about");
}

// renderZashkvary: Сетка зашкваров: открытые и закрытые. Подгляд isAchPeek показывает все лица.
function renderZashkvary() {
  var store = readAchStore();
  var html = '<a class="back" href="#/about">← Назад в Инфо</a>' +
    '<button type="button" class="iconzoom" data-zoom="' + achSrc("cover") + '" aria-label="Открыть обложку">' +
    '<img src="' + achSrc("cover") + '" alt="Зашквары двора" style="width:100%;max-width:22rem;margin:12px auto 0;display:block;border-radius:16px" /></button>' +
    '<p class="kicker" style="margin-top:16px;text-align:center">Инфо</p>' +
    '<h2 style="font-size:28px;margin-top:4px;text-align:center">Зашквары двора</h2>' +
    '<p class="ideas-lead">' + ((window.YUREC_ACHIEVEMENTS && window.YUREC_ACHIEVEMENTS.pitch) || "Двор не выдаёт медали. Двор выдаёт зашквары. На закрытый — подсказка. На открытый — ор и дата.") + "</p>" +
    '<p class="subtle" style="text-align:center;margin-top:12px">открыто ' + achCount() + " / " + ACH_ITEMS.length +
    (isAchPeek() ? '<span style="display:block;margin-top:4px;color:#c9a227;font-size:11px">просмотр ворона · до перезахода</span>' : "") +
    "</p>" +
    '<ul class="ach-board" data-tour="zash-board">';
  var i, a, on;
  for (i = 0; i < ACH_ITEMS.length; i++) {
    a = ACH_ITEMS[i];
    on = isAchieved(a.id);
    html += '<li><button type="button" class="ach-card' + (on ? " on" : "") + '" data-ach="' + a.id + '">' +
      '<span class="ach-shot"><img src="' + (on ? achSrc(a.id) : achSrc("locked")) + '" alt=""' + (on ? "" : ' class="ach-locked-img"') + ' />' +
      (on ? "" : '<span class="ach-lock-label">???</span>') + "</span>" +
      '<span class="ach-name">' + esc(on ? a.title : "Закрыто") + "</span></button></li>";
  }
  html += "</ul>" +
    '<button type="button" class="btn wide danger" id="ach-wipe" style="margin-top:28px">Обнулиться</button>' +
    (window.__achWiped ? '<p class="subtle" style="text-align:center;margin-top:8px">Список пуст. Двор продал медали.</p>' : "");
  return shell(html, showZashNav() ? "zash" : "about");
}

// openAchWipe: Спрашивает, стереть ли зашквары. Подтверждение зовёт wipeAchievements.
function openAchWipe() {
  var old = document.getElementById("ach-wipe-modal");
  if (old && old.parentNode) old.parentNode.removeChild(old);
  var overlay = document.createElement("div");
  overlay.id = "ach-wipe-modal";
  overlay.className = "ach-modal";
  overlay.innerHTML = '<form class="ach-modal-card" style="padding:16px 16px 18px">' +
    '<p class="starfall-title" style="margin-top:0">Медали продадут</p>' +
    '<p class="starfall-flavor">Это не шутка. Весь список исчезнет. Двор забудет, за что они висели. Прочитанное и победы в играх останутся, но старые медали сами не вернутся — только за новые дела.</p>' +
    '<p class="subtle" style="text-align:center;margin-top:10px">Напиши слово обнулиться.</p>' +
    '<input class="av-cheat-in" id="ach-wipe-in" type="text" autocomplete="off" placeholder="обнулиться" style="margin-top:12px" />' +
    '<p class="hint err" id="ach-wipe-err" style="display:none">Не то слово. Нужно ровно: обнулиться.</p>' +
    '<div class="row" style="margin-top:14px"><button type="button" class="btn" id="ach-wipe-no">Отмена</button>' +
    '<button type="submit" class="btn gold">Обнулить</button></div></form>';
  // close: Внутри openAchWipe: снимает замок и удаляет оверлей вопроса.
  function close() {
    lockModal(false);
    if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
  }
  overlay.addEventListener("click", function (e) { if (e.target === overlay) close(); });
  overlay.querySelector("#ach-wipe-no").addEventListener("click", close);
  overlay.querySelector("form").addEventListener("submit", function (e) {
    e.preventDefault();
    var v = String((document.getElementById("ach-wipe-in") || {}).value || "").replace(/^\s+|\s+$/g, "").toLowerCase();
    if (v !== "обнулиться") {
      var err = document.getElementById("ach-wipe-err");
      if (err) err.style.display = "block";
      return;
    }
    wipeAchievements();
    window.__achWiped = true;
    close();
    paint();
  });
  document.body.appendChild(overlay);
  lockModal(true);
  try { document.getElementById("ach-wipe-in").focus(); } catch (e2) {}
}

// bindZashkvary: Клики сетки: зум, карточка достижения и сброс. Смотрит readAchStore.
function bindZashkvary() {
  var zooms = document.querySelectorAll("[data-zoom]");
  var i;
  for (i = 0; i < zooms.length; i++) {
    on(zooms[i], "click", function () { openZoom(this.getAttribute("data-zoom")); });
  }
  on($("#ach-wipe"), "click", openAchWipe);
  var btns = document.querySelectorAll("[data-ach]");
  var i;
  for (i = 0; i < btns.length; i++) {
    on(btns[i], "click", function () {
      var id = this.getAttribute("data-ach");
      var a = getAch(id);
      if (!a) return;
      var store = readAchStore();
      var open = isAchieved(a.id);
      var when = "";
      if (store[a.id]) {
        try {
          when = new Date(store[a.id]).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
        } catch (e) {}
      }
      var overlay = document.createElement("div");
      overlay.className = "ach-modal";
      overlay.innerHTML = '<div class="ach-modal-card">' +
        '<img src="' + (open ? achSrc(a.id) : achSrc("locked")) + '" alt="" />' +
        '<p class="starfall-kicker">' + (open ? "Зашквар открыт" : "Пока закрыто") + "</p>" +
        '<p class="starfall-title">' + esc(open ? a.title : "???") + "</p>" +
        '<p class="starfall-flavor">' + esc(open ? a.flavor : a.hint) + "</p>" +
        (when ? '<p class="subtle" style="text-align:center;margin-top:8px">' + esc(when) + "</p>" : "") +
        '<button type="button" class="btn bar wide ach-modal-close" style="margin-top:16px">Закрыть</button></div>';
      overlay.addEventListener("click", function (e) {
        if (e.target === overlay) {
          lockModal(false);
          overlay.parentNode && overlay.parentNode.removeChild(overlay);
        }
      });
      overlay.querySelector(".ach-modal-close").addEventListener("click", function () {
        lockModal(false);
        if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      });
      document.body.appendChild(overlay);
      lockModal(true);
    });
  }
}

// renderChangelog: История сборок из APP.history. Текст не выдумывает, только печатает массив.
function renderChangelog() {
  var html = '<a class="back" href="#/about">← Назад в Инфо</a>' +
    '<p class="kicker" style="margin-top:16px">О приложении</p>' +
    '<h2 style="font-size:28px;margin-top:4px">История изменений</h2>' +
    '<p class="subtle" style="margin-top:8px">Краткая история сборок.</p>';
  var hist = (APP && APP.history) ? APP.history : [];
  var i, j, e;
  for (i = 0; i < hist.length; i++) {
    e = hist[i];
    html += '<div class="log">' +
      '<div class="loghead"><b>' + esc(e.version) + "</b><span>" + esc(e.at || "") + "</span></div><ul>";
    var items = e.items || [];
    for (j = 0; j < items.length; j++) {
      html += "<li>" + esc(items[j]) + "</li>";
    }
    html += "</ul></div>";
  }
  return shell(html, "about");
}

// renderDonate: Экран пожертвования. Оплаченный видит благодарность и оффлайн, пока не нажмёт «ещё раз».
function renderDonate() {
  var html = '<a class="back" href="#/settings">← Назад в Настройки</a>';
  if (isPaid() && !donateAgain) {
    html += '<img src="donate/yes.jpg" alt="" class="donate-hero" data-zoom="donate/yes.jpg" />' +
      '<p class="kicker" style="margin-top:20px;color:#c9a227;text-align:center;letter-spacing:0.02em;text-transform:none;font-size:30px;font-weight:650">Спасибо за поддержку!</p>' +
      '<div class="about-copy donate-copy">' +
      "<p>Лицензия открыта. Навсегда.</p>" +
      "<p>Юрец уже орёт в голос, что вы — его лучший холоп, и он готов за вас хоть в окно выпрыгнуть (с третьего, аккуратно).</p>" +
      "<p>Это не подписка на страдание. Это комедийная сага. Рассказы, серии, песни — были бесплатными и останутся бесплатными. Без внешней рекламы. Внутри — ролики двора. Без «посмотрите, как красиво мы вам жизнь портим».</p>" +
      "<p>Если когда-нибудь снова захочется кинуть бензин в бак — кнопка «Лицензия» никуда не денется.</p>" +
      "<p>Шотман помнит своих. И любит.</p>" +
      "<p>Читайте дальше. Здесь ещё много шума.</p>" +
      "</div>" +
      renderOfflineBox() +
      '<button type="button" class="btn gold wide" id="donate-again" style="margin-top:24px">Пожертвовать ещё раз</button>' +
      '<button type="button" class="btn danger wide" id="donate-lock" style="margin-top:12px">Удалить лицензию</button>';
    return shell(html, "about");
  }
  html += '<img src="donate/no.jpg" alt="" class="donate-hero" data-zoom="donate/no.jpg" />' +
    '<p class="kicker" style="margin-top:20px;color:#c9a227;text-align:center;letter-spacing:0.02em;text-transform:none;font-size:30px;font-weight:650">Добровольное пожертвование</p>' +
    '<p class="muted" style="font-family:var(--serif);font-size:17px;margin-top:8px;text-align:center">единовременная покупка</p>' +
    '<div class="about-copy donate-copy">' +
    "<p>Для новых историй и свежих видео мне нужно вдохновение — а оно, как известно, сидит на Шотмана и периодически выдаёт шедевры безумия! Каждая встреча с Юрцом — это новый порционный зашквар, от которого хочется и ржать, и немного бояться. А каждый выезд к нему — полноценное приключение с непредсказуемым финалом (обычно мокрым, странным и очень смешным).</p>" +
    "<p>Если тебе нравится этот цирк и ты хочешь, чтобы комедийная сага продолжалась регулярно и без пауз — поддержи автора! Все средства пойдут строго по делу: телефонные разговоры с Юрцом (он ведь не всегда на связи, когда надо), бензин, новые вылазки, съёмка, монтаж и генерация новых серий с помощью нейросетей. Чем больше донатов — тем быстрее выходят свежие ролики. Хочешь, чтобы следующий эпизод вышел через неделю, а не через месяц? Решаешь ты!</p>" +
    "<p>Каждый донат — это не просто «спасибо», это прямой ускоритель контента. Юрец уже на низком старте и готов рассказывать про свою жизнь, нейросети ждут команд, а я готов звонить, ехать и монтировать. Жми донат, пока Юрец не начал рассказывать историю без нас!</p>" +
    "</div>" +
    '<div class="block" style="margin-top:20px">' +
    '<p class="kicker" style="color:#c9a227;text-transform:none;letter-spacing:0.08em;text-align:center;font-size:15px">Стоимость</p>' +
    '<p style="font-size:28px;font-weight:650;margin-top:8px;text-align:center">1000 ₽</p>' +
    '<p class="muted" style="margin-top:8px">Это не подписка. Один платёж — и лицензионный ключ откроет весь платный контент в приложении навсегда!</p>' +
    '<p class="muted" style="margin-top:12px">Для приобретения лицензии необходимо сделать перевод по следующим реквизитам: <button type="button" class="card-copy" id="copy-card">2200 7001 4728 7493</button> (Т-Банк) и обязательно указать комментарий «Жизнь Юрца». После этого напишите автору канала и получите свой лицензионный ключ!</p>' +
    '<p class="hint" id="copy-hint" style="display:none">Номер карты скопирован</p>' +
    '<a class="btn tg wide" href="https://t.me/nick_stokes" style="margin-top:12px">Написать автору в Telegram</a></div>' +
    '<p class="subtle" style="margin-top:16px;font-family:var(--serif);font-size:15px;line-height:1.55">Текстовые рассказы в Telegram, видеоролики и песни на YouTube — всё это по-прежнему бесплатно и без рекламы. Оплата открывает доступ к эксклюзивному контенту, даёт возможность смотреть все материалы оффлайн, а также существенно ускоряет развитие канала!</p>';
  if (!isPaid()) {
    html += '<form class="block" id="donate-key" style="margin-top:24px">' +
      '<p class="ttl">Уже куплено? Введите ключ:</p>' +
      '<input id="donate-input" type="text" autocomplete="off" placeholder="лицензионный ключ" />' +
      '<p class="hint" id="donate-hint">После ввода ключа это окно больше не появится.</p></form>';
  }
  return shell(html, "about");
}

// copyText: Копирует строку в буфер. Запасной путь — textarea и execCommand.
function copyText(t) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(t);
    return;
  }
  var i = document.createElement("input");
  i.value = t;
  document.body.appendChild(i);
  i.select();
  try { document.execCommand("copy"); } catch (e) {}
  document.body.removeChild(i);
}

// openLockModal: Подтверждение, что доступ снимается. Да зовёт lockPaid и paint.
function openLockModal() {
  var el = document.getElementById("lock-modal");
  if (!el) {
    el = document.createElement("div");
    el.id = "lock-modal";
    el.className = "modal";
    el.innerHTML = '<div class="box">' +
      '<p class="ttl">Удалить лицензию?</p>' +
      '<p class="hint">После этого нужно будет заново ввести лицензионный ключ. Платный контент снова закроется. Если был доступ разработчика — он тоже сбросится.</p>' +
      '<div class="row"><button type="button" class="btn ghost" id="lock-cancel">Отмена</button>' +
      '<button type="button" class="btn danger" id="lock-ok">Удалить</button></div></div>';
    document.body.appendChild(el);
    el.addEventListener("click", function (e) { if (e.target === el) el.style.display = "none"; });
    el.querySelector("#lock-cancel").addEventListener("click", function () { el.style.display = "none"; });
    el.querySelector("#lock-ok").addEventListener("click", function () {
      el.style.display = "none";
      burstRain();
      lockPaid();
      donateAgain = false;
      paint();
    });
  }
  el.style.display = "flex";
}

// bindDonate: Ключ оплаты, копирование карты и снятие доступа. Верный ключ — tryUnlock и afterUnlock.
function bindDonate() {
  on($("#donate-again"), "click", function () {
    donateAgain = true;
    paint();
  });
  on($("#donate-lock"), "click", function () { openLockModal(); });
  on($("#copy-card"), "click", function () {
    copyText("2200 7001 4728 7493");
    var h = $("#copy-hint");
    if (h) h.style.display = "block";
  });
  var inp = $("#donate-input");
  // applyKey: Внутри bindDonate: пробует ключ из поля. Успех закрывает повторный показ оплаты.
  function applyKey() {
    var v = (inp && inp.value) || "";
    if (tryUnlock(v)) {
      donateAgain = false;
      try { if (inp && inp.blur) inp.blur(); } catch (e) {}
      afterUnlock();
    } else if (v.replace(/^\s+|\s+$/g, "")) {
      var h = $("#donate-hint");
      if (h) { h.textContent = "Неверный ключ."; h.className = "hint err"; }
    }
  }
  on(inp, "input", function () {
    var v = (inp.value || "").replace(/^\s+|\s+$/g, "");
    if (window.YurecGate && (window.YurecGate.paid(v) || window.YurecGate.dev(v))) applyKey();
  });
  var form = $("#donate-key");
  if (form) form.addEventListener("submit", function (e) {
    e.preventDefault();
    applyKey();
  });
  var zooms = document.querySelectorAll("[data-zoom]");
  for (var i = 0; i < zooms.length; i++) {
    zooms[i].addEventListener("click", function () { openZoom(this.getAttribute("data-zoom")); });
  }
  bindOfflinePage();
}

// bindOfflinePage: Кнопки оффлайна: скачать всё и переключить плеер. Кнопки файлов вешает bindOfflineBtns.
function bindOfflinePage() {
  on($("#off-all"), "click", function () { openOffAllModal(); });
  on($("#off-player-mode"), "click", function () {
    setOffPlayerMode(offPlayerMode() === "ext" ? "in" : "ext");
    paint();
  });
  bindOfflineBtns();
  var dels = document.querySelectorAll("[data-off-del]");
  var i;
  for (i = 0; i < dels.length; i++) {
    dels[i].addEventListener("click", function () {
      var id = this.getAttribute("data-off-del");
      if (window.YurecNative && window.YurecNative.remove) window.YurecNative.remove(id);
      OFFLINE.cached[id] = false;
      paint();
    });
  }
  var plays = document.querySelectorAll("[data-off-play]");
  for (i = 0; i < plays.length; i++) {
    plays[i].addEventListener("click", function () {
      clickOffline(this.getAttribute("data-off-play"));
    });
  }
}

// openOffAllModal: Спрашивает, качать ли весь пакет, и показывает объём через packBytes.
function openOffAllModal() {
  var el = document.getElementById("off-all-modal");
  if (!el) {
    el = document.createElement("div");
    el.id = "off-all-modal";
    el.className = "modal";
    el.innerHTML = '<div class="box"><p class="ttl">Скачать всё?</p>' +
      '<p class="hint" id="off-all-hint"></p>' +
      '<div class="row"><button type="button" class="btn danger" id="off-all-cancel">Отмена</button>' +
      '<button type="button" class="btn off" id="off-all-ok">Скачать</button></div></div>';
    document.body.appendChild(el);
    el.addEventListener("click", function (e) { if (e.target === el) el.style.display = "none"; });
    el.querySelector("#off-all-cancel").addEventListener("click", function () { el.style.display = "none"; });
    el.querySelector("#off-all-ok").addEventListener("click", function () {
      el.style.display = "none";
      downloadAllOffline();
    });
  }
  var h = document.getElementById("off-all-hint");
  if (h) h.textContent = "Весь медиа-контент весит " + formatBytes(packBytes()) + ". Файлы качаются по очереди и останутся на телефоне для просмотра без сети.";
  el.style.display = "flex";
}

// downloadAllOffline: Качает всё ещё не скачанное. Без лицензии зовёт openPaidModal.
function downloadAllOffline() {
  if (!isPaid()) { openPaidModal(); return; }
  var items = OFFLINE.items || [];
  var i, item;
  offBoxOpen = true;
  for (i = 0; i < items.length; i++) {
    item = items[i];
    if (OFFLINE.cached[item.id]) continue;
    if (window.YurecNative && window.YurecNative.download) {
      window.YurecNative.download(JSON.stringify({ id: item.id, url: item.url, size: item.size, sha256: item.sha256, ext: item.ext || (/\.mp3$/i.test(item.file || "") || item.kind === "call" ? "mp3" : "mp4") }));
    }
  }
  paint();
}

// saveKey: Ключ сейва квеста: yurec-game-save: плюс id уровня.
function saveKey(id) { return "yurec-game-save:" + id; }
// endKey: Ключ концовок: yurec-game-endings: плюс id.
function endKey(id) { return "yurec-game-endings:" + id; }
// migrateDay: Переносит старые GSAVE_LEGACY и GEND_LEGACY в ключи уровня day, если новых ещё нет.
function migrateDay() {
  try {
    if (!localStorage.getItem(saveKey("day"))) {
      var old = localStorage.getItem(GSAVE_LEGACY);
      if (old) localStorage.setItem(saveKey("day"), old);
    }
    if (!localStorage.getItem(endKey("day"))) {
      var old2 = localStorage.getItem(GEND_LEGACY);
      if (old2) localStorage.setItem(endKey("day"), old2);
    }
  } catch (e) {}
}
// getLevel: Уровень из LEVELS по id. Нет — null.
function getLevel(id) {
  for (var i = 0; i < LEVELS.length; i++) if (LEVELS[i].id === id) return LEVELS[i];
  return null;
}
// setLevel: Делает уровень текущим. Смена id сбрасывает фазу и зовёт gFresh.
function setLevel(id) {
  var lvl = getLevel(id);
  var changed = gLevelId !== id;
  GAME = lvl;
  gLevelId = lvl ? id : "";
  if (changed) {
    gPhase = "title";
    gSteps = 0;
    gNode = lvl && lvl.start ? lvl.start : "wake";
    gStats = lvl ? gFresh() : {};
  }
}
// gReadSaveId: Сейв уровня из saveKey. Для day сначала migrateDay. Нет узла или статов — null.
function gReadSaveId(id) {
  if (id === "day") migrateDay();
  try {
    var raw = JSON.parse(localStorage.getItem(saveKey(id)) || "null");
    if (raw && raw.node && raw.stats) return raw;
  } catch (e) {}
  return null;
}
// gReadSave: Сейв текущего уровня. Тонкая обёртка над gReadSaveId.
function gReadSave() {
  return gReadSaveId(gLevelId || "day");
}
// gWriteSave: Пишет или стирает сейв текущего уровня. null удаляет ключ.
function gWriteSave(save) {
  var id = gLevelId || "day";
  try {
    if (save) localStorage.setItem(saveKey(id), JSON.stringify(save));
    else localStorage.removeItem(saveKey(id));
  } catch (e) {}
}
// gEndingsId: Список id концовок уровня. Битый JSON — пустой массив.
function gEndingsId(id) {
  if (id === "day") migrateDay();
  try {
    var raw = JSON.parse(localStorage.getItem(endKey(id)) || "[]");
    return Array.isArray(raw) ? raw : [];
  } catch (e) { return []; }
}
// gEndings: Концовки текущего уровня.
function gEndings() {
  return gEndingsId(gLevelId || "day");
}
// gRecord: Записывает новую концовку. Повтор той же зовёт noteAchReplay и не дублирует id.
function gRecord(id) {
  var lid = gLevelId || "day";
  var cur = gEndingsId(lid);
  if (cur.indexOf(id) !== -1) { try { noteAchReplay(lid); } catch (e) {} return; }
  cur.push(id);
  try { localStorage.setItem(endKey(lid), JSON.stringify(cur)); } catch (e) {}
}
// gUnlockAll: Кладёт все концовки уровня в endKey. Чит, не обычная игра.
function gUnlockAll() {
  if (!GAME) return;
  var ids = [], i, ends = GAME.endings || [];
  for (i = 0; i < ends.length; i++) ids.push(ends[i].id);
  try { localStorage.setItem(endKey(gLevelId || "day"), JSON.stringify(ids)); } catch (e) {}
}
// gClamp: Стат в диапазон 0..100, целое.
function gClamp(n) {
  n = Math.round(n);
  if (n < 0) return 0;
  if (n > 100) return 100;
  return n;
}
// gFresh: Стартовые статы уровня, каждый уже через gClamp.
function gFresh() {
  var out = {};
  var keys = GAME.stats || [];
  for (var i = 0; i < keys.length; i++) {
    var k = keys[i].key;
    out[k] = gClamp((GAME.startStats && GAME.startStats[k]) || 0);
  }
  return out;
}
// gApply: Прибавляет дельту к статам и снова жмёт gClamp.
function gApply(stats, delta) {
  var next = {};
  var k;
  for (k in stats) if (Object.prototype.hasOwnProperty.call(stats, k)) next[k] = stats[k];
  if (!delta) return next;
  for (k in delta) if (Object.prototype.hasOwnProperty.call(delta, k)) {
    next[k] = gClamp((next[k] || 0) + delta[k]);
  }
  return next;
}
// gHud: Полоски статов сверху сцены квеста.
function gHud(stats) {
  var html = '<ul class="hud">';
  var list = GAME.stats || [];
  for (var i = 0; i < list.length; i++) {
    var k = list[i].key;
    var v = gClamp(stats[k] || 0);
    html += '<li><div class="row"><span>' + esc(list[i].label) + '</span><span class="n">' + v +
      '</span></div><div class="bar"><i style="width:' + v + '%"></i></div></li>';
  }
  return html + "</ul>";
}
// gMeta: Карточка концовки по id. Нет в списке — заглушка с тем же id.
function gMeta(id) {
  var ends = GAME.endings || [];
  for (var i = 0; i < ends.length; i++) if (ends[i].id === id) return ends[i];
  return { id: id, title: id, rank: "" };
}
// gRankClass: CSS-класс ранга финала: триумф, канон, позор, тишина и остальные.
function gRankClass(rank) {
  if (rank === "триумф") return " r-win";
  if (rank === "канон") return " r-canon";
  if (rank === "позор") return " r-shame";
  if (rank === "тишина") return " r-quiet";
  if (rank === "редкая") return " r-rare";
  if (rank === "хвастовство") return " r-boast";
  if (rank === "триумф мелкий") return " r-small";
  return "";
}
// gMeets: Все пороги need выполнены текущими статами. Пустой need — правда.
function gMeets(stats, need) {
  if (!need) return true;
  var k;
  for (k in need) if (Object.prototype.hasOwnProperty.call(need, k)) {
    if ((stats[k] || 0) < need[k]) return false;
  }
  return true;
}
// gNeedHint: Текст, каких статов ещё не хватает до порога.
function gNeedHint(need) {
  if (!need) return "";
  var list = GAME.stats || [];
  var out = [];
  for (var i = 0; i < list.length; i++) {
    if (need[list[i].key] != null) out.push(list[i].label + " " + need[list[i].key] + "+");
  }
  return out.join(" · ");
}
// gVerdict: Абзац вердикта по статам. У миража и других уровней свои ветки.
function gVerdict(stats) {
  var parts = [];
  if (GAME && GAME.id === "mirage") {
    var vodkaM = stats.vodka || 0, svetkaM = stats.svetka || 0, romance = stats.romance || 0, doubt = stats.doubt || 0;
    if (vodkaM >= 70) parts.push("тосты за мираж");
    else if (vodkaM >= 40) parts.push("романтика на «Путинке»");
    if (svetkaM >= 70) parts.push("на одной волне");
    else if (svetkaM >= 40) parts.push("ещё целует портрет");
    else if (svetkaM <= 12) parts.push("НЛО над сервантом");
    if (romance >= 60) parts.push("люстра как дворец");
    else if (romance >= 30) parts.push("шпроты на скатерти");
    if (doubt >= 55) parts.push("мираж, как НЛО");
    else if (doubt >= 30) parts.push("Костя уже ржёт");
    return parts.length ? parts.join(" · ") : "просто Юрец и его царица";
  }
  if (GAME && GAME.id === "tsar") {
    var vodkaT = stats.vodka || 0, analog = stats.analog || 0, svetkaT = stats.svetka || 0, net = stats.net || 0;
    if (vodkaT >= 70) parts.push("Путинка в 1978-м");
    else if (vodkaT >= 40) parts.push("перегар как антенна");
    if (analog >= 70) parts.push("царь без Wi-Fi");
    else if (analog >= 40) parts.push("диск ещё тёплый");
    else if (analog <= 20) parts.push("почти купил смартфон");
    if (svetkaT >= 50) parts.push("стихи на газете");
    else if (svetkaT <= 8) parts.push("SMS так и не ушло");
    if (net >= 60) parts.push("шпионы в розетке");
    else if (net >= 30) parts.push("Зинаида уже в эфире");
    return parts.length ? parts.join(" · ") : "просто Юрец без интернета";
  }
  if (GAME && GAME.id === "olimpik") {
    var vodka = stats.vodka || 0, craft = stats.craft || 0, boss = stats.boss || 0, nerve = stats.nerve || 0;
    if (vodka >= 70) parts.push("Путинка в жилетке");
    else if (vodka >= 40) parts.push("перегар как знамя");
    if (craft >= 70) parts.push("фараон линолеума");
    else if (craft >= 40) parts.push("режет, как ниндзя");
    if (boss >= 60) parts.push("лысый уже орёт");
    else if (boss >= 30) parts.push("кабинет не спит");
    if (nerve <= 20) parts.push("смена мертва");
    else if (nerve >= 55) parts.push("ещё в штате, чудом");
    return parts.length ? parts.join(" · ") : "просто Юрец на Челиева";
  }
  var vodka2 = stats.vodka || 0, legend = stats.legend || 0, svetka = stats.svetka || 0, heat = stats.heat || 0;
  if (vodka2 >= 70) parts.push("Наполеон без бахил");
  else if (vodka2 >= 40) parts.push("после трёх «Путинок»");
  if (legend >= 70) parts.push("император Шотмана");
  else if (legend >= 40) parts.push("царь линолеума");
  if (svetka >= 50) parts.push("ещё верит в Светку");
  else if (svetka <= 8) parts.push("трубка давно молчит");
  if (heat >= 60) parts.push("на карандаше у ментов");
  else if (heat >= 30) parts.push("район уже шушукается");
  return parts.length ? parts.join(" · ") : "просто Юрец, и этого хватает";
}

var CWS = [];
var CW = null;
var cwId = "";
var cwFill = {};
var cwSecret = [];
var cwSel = { r: 0, c: 0 };
var cwDir = "across";
var cwPhase = "title";
var CW_KB = ["ЙЦУКЕНГШЩЗХ", "ФЫВАПРОЛДЖЭ", "ЯЧСМИТЬБЮЁ"];

// getCrossword: Кроссворд из CWS по id. Нет — null.
function getCrossword(id) {
  var i;
  for (i = 0; i < CWS.length; i++) if (CWS[i].id === id) return CWS[i];
  return null;
}
// cwKey: Ключ клетки: строка «r,c».
function cwKey(r, c) { return r + "," + c; }
// cwFillKey: Ключ заполнения: yurec-cw:v2:id:fill.
function cwFillKey(id) { return "yurec-cw:v2:" + id + ":fill"; }
// cwSecretKey: Ключ секретного слова: yurec-cw:id:secret.
function cwSecretKey(id) { return "yurec-cw:" + id + ":secret"; }
// cwEmptySecret: Пустой массив секрета нужной длины.
function cwEmptySecret(data) {
  var n = (data && data.secret ? data.secret.length : 5), a = [], i;
  for (i = 0; i < n; i++) a.push("");
  return a;
}
// cwMigrate: Старые yurec-crossword:fill и secret переезжают в ключи v2, только для id crossword.
function cwMigrate(id) {
  if (id !== "crossword") return;
  try {
    if (!localStorage.getItem(cwFillKey(id))) {
      var old = localStorage.getItem("yurec-crossword:fill");
      if (old) localStorage.setItem(cwFillKey(id), old);
    }
    if (!localStorage.getItem(cwSecretKey(id))) {
      var oldS = localStorage.getItem("yurec-crossword:secret");
      if (oldS) localStorage.setItem(cwSecretKey(id), oldS);
    }
  } catch (e) {}
}
// setCrossword: Делает кроссворд текущим и грузит сейв. Решённый сразу в фазе win.
function setCrossword(id) {
  var data = getCrossword(id);
  if (!data) { CW = null; cwId = ""; return false; }
  var changed = cwId !== id;
  if (changed) {
    cwId = id;
    cwSel = { r: 0, c: 0 };
    cwDir = "across";
  }
  CW = data;
  cwLoad();
  if (changed) cwPhase = cwIsSolved() ? "win" : "title";
  return true;
}
// cwLoad: Читает сетку и секрет из localStorage. Нет данных — пустые клетки.
function cwLoad() {
  if (!CWS.length) {
    if (window.YUREC_CROSSWORDS && window.YUREC_CROSSWORDS.length) CWS = window.YUREC_CROSSWORDS;
    else if (window.YUREC_CROSSWORD) CWS = [window.YUREC_CROSSWORD];
  }
  if (!CW) return;
  cwMigrate(CW.id);
  try { cwFill = JSON.parse(localStorage.getItem(cwFillKey(CW.id)) || "{}") || {}; } catch (e) { cwFill = {}; }
  try { cwSecret = JSON.parse(localStorage.getItem(cwSecretKey(CW.id)) || "[]"); } catch (e) { cwSecret = []; }
  if (!cwSecret || cwSecret.length !== (CW.secret || "").length) cwSecret = cwEmptySecret(CW);
}
// cwSave: Пишет заполнение и секрет текущего кроссворда.
function cwSave() {
  if (!CW) return;
  try { localStorage.setItem(cwFillKey(CW.id), JSON.stringify(cwFill)); } catch (e) {}
  try { localStorage.setItem(cwSecretKey(CW.id), JSON.stringify(cwSecret)); } catch (e) {}
}
// cwHintKey: Ключ мешка подсказок: yurec-cw-hint:id.
function cwHintKey(id) { return "yurec-cw-hint:" + id; }
// cwHintBag: Сколько подсказок выдано. Первый заход кидает случайный потолок от 5 до 7.
function cwHintBag() {
  if (!CW) return { cap: 5, used: 0 };
  var raw = null;
  try { raw = JSON.parse(localStorage.getItem(cwHintKey(CW.id)) || "null"); } catch (e) {}
  if (raw && raw.cap >= 5 && raw.cap <= 7 && raw.used >= 0) return { cap: raw.cap, used: Math.min(raw.used, raw.cap) };
  raw = { cap: 5 + Math.floor(Math.random() * 3), used: 0 };
  try { localStorage.setItem(cwHintKey(CW.id), JSON.stringify(raw)); } catch (e2) {}
  return raw;
}
// cwHintOpen: Сколько букв ещё можно открыть подсказкой. Считает пустые клетки.
function cwHintOpen() {
  var g = cwGrid(), n = 0, r, c, cell;
  for (r = 0; r < g.length; r++) for (c = 0; c < g[r].length; c++) {
    cell = g[r][c];
    if (!cell) continue;
    if (cwFill[cwKey(r, c)] !== cell.ch) n++;
  }
  return n;
}
// cwRevealHint: Открывает букву в выбранной клетке, если мешок не пуст, и сохраняет.
function cwRevealHint() {
  var bag = cwHintBag();
  if (bag.used >= bag.cap || !CW) return;
  var g = cwGrid();
  var cell = g[cwSel.r] && g[cwSel.r][cwSel.c];
  if (!cell) return;
  if (cwFill[cwKey(cwSel.r, cwSel.c)] === cell.ch) return;
  cwFill[cwKey(cwSel.r, cwSel.c)] = cell.ch;
  cwSave();
  bag.used += 1;
  try { localStorage.setItem(cwHintKey(CW.id), JSON.stringify(bag)); } catch (e) {}
  paint();
}
// cwWipeStorage: Стирает сетку, секрет, подсказки, концовку и таймер кроссворда.
function cwWipeStorage(id) {
  try {
    localStorage.removeItem(cwFillKey(id));
    localStorage.removeItem(cwSecretKey(id));
    localStorage.removeItem(cwHintKey(id));
    localStorage.removeItem(endKey(id));
    if (id === "crossword") {
      localStorage.removeItem("yurec-crossword:fill");
      localStorage.removeItem("yurec-crossword:secret");
    }
  } catch (e) {}
  clearCwTimer(id);
  cwFill = {};
  cwSecret = cwEmptySecret(CW);
}
// cwGrid: Двумерная сетка из слов CW. Пустая клетка — null.
function cwGrid() {
  if (!CW) return [];
  var g = [], r, c;
  for (r = 0; r < CW.rows; r++) { g[r] = []; for (c = 0; c < CW.cols; c++) g[r][c] = null; }
  (CW.words || []).forEach(function (w) {
    var i, rr, cc;
    for (i = 0; i < w.answer.length; i++) {
      rr = w.dir === "down" ? w.r + i : w.r;
      cc = w.dir === "across" ? w.c + i : w.c;
      var prev = g[rr][cc] || {};
      g[rr][cc] = { ch: w.answer[i], n: i === 0 ? w.n : prev.n, key: false };
    }
  });
  (CW.keys || []).forEach(function (k) {
    if (g[k.r] && g[k.r][k.c]) g[k.r][k.c].key = true;
  });
  return g;
}
// cwFilledOk: Все буквы совпали с ответом. Одна ошибка — ложь.
function cwFilledOk() {
  var g = cwGrid(), r, c, cell;
  for (r = 0; r < g.length; r++) for (c = 0; c < g[r].length; c++) {
    cell = g[r][c];
    if (cell && cwFill[cwKey(r, c)] !== cell.ch) return false;
  }
  return true;
}
// cwCount: Сколько клеток всего и сколько уже с буквой.
function cwCount() {
  var g = cwGrid(), n = 0, f = 0, r, c;
  for (r = 0; r < g.length; r++) for (c = 0; c < g[r].length; c++) if (g[r][c]) {
    n++;
    if (cwFill[cwKey(r, c)]) f++;
  }
  return { n: n, f: f };
}
// cwSolvedMark: Пишет концовку кроссворда в endKey. Повтор зовёт noteAchReplay.
function cwSolvedMark() {
  if (!CW) return;
  try {
    var raw = JSON.parse(localStorage.getItem(endKey(CW.id)) || "[]");
    var endId = CW.endId || "revel";
    if (raw.indexOf(endId) === -1) {
      raw.push(endId);
      localStorage.setItem(endKey(CW.id), JSON.stringify(raw));
    } else {
      try { noteAchReplay(CW.id); } catch (e2) {}
    }
  } catch (e) {}
}
// cwIsSolved: Концовка кроссворда уже в списке. Смотрит endId или revel.
function cwIsSolved() {
  if (!CW) return false;
  return gEndingsId(CW.id).indexOf(CW.endId || "revel") !== -1;
}
// cwGoldText: Секретные буквы по алфавиту через точку. Дыра — пустая строка.
function cwGoldText() {
  var letters = (CW.keys || []).map(function (k) { return cwFill[cwKey(k.r, k.c)] || ""; });
  if (!letters.length || letters.some(function (ch) { return !ch; })) return "";
  return letters.slice().sort(function (a, b) { return a.localeCompare(b, "ru"); }).join(" · ");
}
// cwWordsAt: Слова, которые проходят через клетку.
function cwWordsAt(r, c) {
  return (CW.words || []).filter(function (w) {
    if (w.dir === "across") return w.r === r && c >= w.c && c < w.c + w.answer.length;
    return w.c === c && r >= w.r && r < w.r + w.answer.length;
  });
}
// cwWordFilled: Слово заполнено ровно ответом, не просто буквами.
function cwWordFilled(w) {
  var i, r, c;
  for (i = 0; i < w.answer.length; i++) {
    r = w.dir === "down" ? w.r + i : w.r;
    c = w.dir === "across" ? w.c + i : w.c;
    if (cwFill[cwKey(r, c)] !== w.answer[i]) return false;
  }
  return true;
}
// cwCellDone: Клетка входит в уже угаданное слово.
function cwCellDone(r, c) {
  var hits = cwWordsAt(r, c), i;
  for (i = 0; i < hits.length; i++) if (cwWordFilled(hits[i])) return true;
  return false;
}
// cwNextCell: Следующая клетка по направлению. Край слова — null.
function cwNextCell(r, c, dir) {
  var g = cwGrid();
  if (dir === "across") {
    if (g[r] && g[r][c + 1]) return { r: r, c: c + 1 };
  } else if (g[r + 1] && g[r + 1][c]) return { r: r + 1, c: c };
  return { r: r, c: c };
}
// cwPrevCell: Предыдущая клетка по направлению.
function cwPrevCell(r, c, dir) {
  var g = cwGrid();
  if (dir === "across") {
    if (g[r] && g[r][c - 1]) return { r: r, c: c - 1 };
  } else if (g[r - 1] && g[r - 1][c]) return { r: r - 1, c: c };
  return { r: r, c: c };
}
// cwPickDir: Какое направление взять в клетке: предпочтение, начало слова или первое.
function cwPickDir(r, c, prefer) {
  var hits = cwWordsAt(r, c);
  var i, starts = [], down;
  if (prefer) for (i = 0; i < hits.length; i++) if (hits[i].dir === prefer) return prefer;
  for (i = 0; i < hits.length; i++) if (hits[i].r === r && hits[i].c === c) starts.push(hits[i]);
  if (starts.length === 1) return starts[0].dir;
  if (starts.length > 1) {
    for (i = 0; i < starts.length; i++) if (starts[i].dir === "down") return "down";
  }
  for (i = 0; i < hits.length; i++) if (hits[i].dir === cwDir) return cwDir;
  return (hits[0] && hits[0].dir) || "across";
}
// cwApplyCheat: Заполняет сетку ответом, сохраняет и включает матрицу. Это чит, не подсказка.
function cwApplyCheat() {
  var g = cwGrid(), r, c;
  cwFill = {};
  for (r = 0; r < g.length; r++) for (c = 0; c < g[r].length; c++) {
    if (g[r][c]) cwFill[cwKey(r, c)] = g[r][c].ch;
  }
  cwSave();
  try { burstMatrix(); } catch (e) {}
  paint();
}
// openCheatModal: Ввод чита для уровня или кроссворда. Верный код зовёт свой чит, не общий.
function openCheatModal(kind) {
  var el = document.getElementById("cheat-modal");
  var isLevel = kind === "level";
  if (!el) {
    el = document.createElement("div");
    el.id = "cheat-modal";
    el.className = "modal";
    el.innerHTML = '<form class="box">' +
      '<p class="ttl">Чит-код: введите слово</p>' +
      '<input id="cheat-key" type="text" autocomplete="off" placeholder="код" />' +
      '<p class="hint" id="cheat-hint"></p>' +
      '<div class="row"><button type="button" class="btn ghost" id="cheat-cancel">Отмена</button>' +
      '<button type="submit" class="btn yt">Открыть</button></div></form>';
    document.body.appendChild(el);
    el.addEventListener("click", function (e) { if (e.target === el) el.style.display = "none"; });
    el.querySelector("#cheat-cancel").addEventListener("click", function () { el.style.display = "none"; });
    el.querySelector("form").addEventListener("submit", function (e) {
      e.preventDefault();
      var v = ((document.getElementById("cheat-key") || {}).value || "").replace(/^\s+|\s+$/g, "");
      if (window.YurecGate && window.YurecGate.cheat(v)) {
        el.style.display = "none";
        if (el.getAttribute("data-kind") === "level") {
          gUnlockAll();
          try { burstMatrix(); } catch (err) {}
          paint();
        } else {
          cwApplyCheat();
        }
      } else {
        var h = document.getElementById("cheat-hint");
        if (h) { h.textContent = "Неверный код."; h.className = "hint err"; }
      }
    });
  }
  el.setAttribute("data-kind", isLevel ? "level" : "cw");
  var inp = document.getElementById("cheat-key");
  if (inp) inp.value = "";
  var h = document.getElementById("cheat-hint");
  if (h) {
    h.className = "hint";
    h.textContent = isLevel
      ? "Концовки не идут? Можно схитрить. После кода откроются все концовки этого уровня. Юрец орёт, что так и задумано."
      : "Сил на сетку не хватает? Можно схитрить и взломать кроссворд. После кода все слова откроются — останется разгадать золотое слово. Чит-кода на золото нет. Гоша смотрит, но молчит.";
  }
  el.style.display = "flex";
  window.setTimeout(function () { if (inp) inp.focus(); }, 50);
}
// renderCrossword: Экран кроссворда: титул, сетка, определения и победа. Сетку собирает clues.
function renderCrossword() {
  cwLoad();
  if (!CW) return shell('<p class="empty">Кроссворд потерялся на Шотмана.</p><a class="btn wide" href="#/game">К играм</a>', "game");
  if (cwPhase === "win") {
    return shell(
      '<a class="back" href="#/game/crosswords">← Кроссворды</a>' +
      '<p class="kicker" style="margin-top:16px;color:#c9a227">Разгадан</p>' +
      '<h2 style="font-size:28px;margin-top:6px">' + esc(CW.secret) + "</h2>" +
      '<p class="muted" style="font-family:var(--serif);font-size:16px;line-height:1.6;margin-top:12px">' + esc(CW.winText || "") + "</p>" +
      (readCwLast(CW.id) != null ? '<p class="stat-flavor">' + esc(crosswordFlavor(readCwLast(CW.id))) + "</p>" : "") +
      '<button class="btn play wide" id="cw-again" style="margin-top:20px">Вернуться к кроссворду</button>' +
      '<a class="btn danger wide" href="#/game" style="margin-top:8px">Выйти из игры</a>',
      "game"
    );
  }
  if (cwPhase === "title") {
    var solved = cwIsSolved();
    return shell(
      '<a class="back" href="#/game/crosswords">← Кроссворды</a>' +
      '<button type="button" class="pic" data-zoom="' + esc(photoSrc(CW.cover)) + '" style="margin-top:16px;border-radius:16px;overflow:hidden;position:relative;display:block;width:100%;aspect-ratio:16/9;border:0;padding:0">' +
      '<img src="' + esc(photoSrc(CW.cover)) + '" alt="" style="width:100%;height:100%;object-fit:cover" /></button>' +
      '<h2 style="font-size:28px;margin-top:16px">' + esc(CW.title) + "</h2>" +
      '<p class="muted" style="font-family:var(--serif);font-size:16px;line-height:1.6;margin-top:12px">' + esc(CW.pitch) + "</p>" +
      '<button class="' + (solved ? "btn wide" : "btn play wide") + '" id="cw-start" style="margin-top:20px;' + (solved ? "background:#3d5c4a;color:#eaf3e4" : "") + '">' + (solved ? "Открыть сетку" : "Разгадывать") + "</button>" +
      '<div class="av-help-rule" role="separator"><span>служебный вход</span></div>' +
      '<button class="btn tg wide" id="cw-cheat" style="margin-top:8px">Чит-код</button>' +
      '<button class="btn danger wide" id="cw-wipe" style="margin-top:8px">Сбросить кроссворд</button>',
      "game"
    );
  }
  var g = cwGrid();
  var cnt = cwCount();
  var html = '<a class="back" href="#/game/crosswords">← Кроссворды</a>' +
    '<button type="button" class="cw-crown" id="cw-crown">' + esc(CW.title) + "</button>" +
    '<p class="subtle">клеток ' + cnt.f + " / " + cnt.n + "</p>" +
    (function () {
      var bag = cwHintBag();
      var left = Math.max(0, bag.cap - bag.used);
      var dead = left <= 0 || cwHintOpen() <= 0;
      return '<div class="xwrap"><div class="xhelp-row"><button type="button" class="xhelp" id="cw-hint"' +
        (dead ? " disabled" : "") +
        ' aria-label="Подсказка">? ' + left + "</button></div>";
    })() +
    '<div class="xgrid" id="cw-grid" style="grid-template-columns:repeat(' + CW.cols + ',minmax(0,1fr))">';
  var r, c, cell, k, cls, done;
  for (r = 0; r < CW.rows; r++) {
    for (c = 0; c < CW.cols; c++) {
      cell = g[r][c];
      if (!cell) { html += '<span class="xcell xcell-dead"></span>'; continue; }
      k = cwKey(r, c);
      done = cwCellDone(r, c);
      cls = "xcell" + (cell.key ? " xcell-key" : "") + (done ? " xcell-ok" : "") + (cwSel.r === r && cwSel.c === c ? " xcell-on" : "");
      if (cwFill[k] && cwFill[k] !== cell.ch) cls += " xcell-bad";
      html += '<button type="button" class="' + cls + '" data-r="' + r + '" data-c="' + c + '">' +
        (cell.n ? '<span class="xnum">' + cell.n + "</span>" : "") +
        esc(cwFill[k] || "") + "</button>";
    }
  }
  html += "</div></div>";
  html += '<div class="xkb">';
  CW_KB.forEach(function (row, ri) {
    html += '<div class="xkb-row">';
    row.split("").forEach(function (ch) {
      html += '<button type="button" class="xkb-key" data-ch="' + ch + '">' + ch + "</button>";
    });
    if (ri === CW_KB.length - 1) {
      html += '<button type="button" class="xkb-key xkb-bs" id="cw-bs" aria-label="Стереть">⌫</button>';
    }
    html += "</div>";
  });
  html += "</div>";
  // clues: Внутри renderCrossword: список определений одного направления. Угаданное помечает ok.
  function clues(dir, title) {
    var out = '<p class="kicker" style="margin-top:16px">' + title + '</p><ul class="cw-clues">';
    (CW.words || []).forEach(function (w) {
      if (w.dir !== dir) return;
      out += '<li><button type="button" class="cw-clue' + (cwWordFilled(w) ? " ok" : "") + '" data-n="' + w.n + '" data-dir="' + w.dir + '">' + w.n + ". " + esc(w.clue) + " (" + w.answer.length + ")</button></li>";
    });
    return out + "</ul>";
  }
  html += clues("across", "По горизонтали") + clues("down", "По вертикали");
  var gold = cwGoldText();
  html += '<div class="block" style="margin-top:20px"><p class="kicker" style="color:#c9a227">Золотое слово</p>' +
    '<p class="muted" style="margin-top:8px">' + esc(CW.secretHint || "") + "</p>" +
    '<p class="gold-letters-lab" data-testid="gold-letters">Буквы из золотых клеток:</p>' +
    '<p class="gold-letters-val' + (gold ? "" : " empty") + '">' + (gold ? esc(gold) : "откроются, когда заполнишь золото") + "</p>" +
    '<div class="xslots">';
  var i;
  for (i = 0; i < (CW.secret || "").length; i++) {
    html += '<input class="xslot" data-i="' + i + '" maxlength="1" value="' + esc(cwSecret[i] || "") + '" />';
  }
  html += '</div><button type="button" class="btn play wide" id="cw-go" style="margin-top:12px">' + esc(CW.submitLabel || "Каркнуть") + '</button>' +
    '<p class="hint" id="cw-err" style="color:#ff8a80"></p></div>' +
    '<div class="av-help-rule" role="separator"><span>служебный вход</span></div>' +
    '<button type="button" class="btn tg wide" id="cw-cheat" style="margin-top:8px">Чит-код</button>' +
    '<button type="button" class="btn danger wide" id="cw-wipe" style="margin-top:8px">Сбросить кроссворд</button>';
  return shell(html, "game");
}
// bindCrossword: Клавиатура, стрелки, подсказка, чит и сброс. Старт включает startCwTimer.
function bindCrossword() {
  cwLoad();
  on($("#cw-start"), "click", function () { startCwTimer(CW.id, false); cwPhase = "play"; paint(); });
  on($("#cw-again"), "click", function () { cwPhase = "play"; paint(); });
  on($("#cw-wipe"), "click", function () { openWipeModal("crossword"); });
  on($("#cw-cheat"), "click", function () { openCheatModal("cw"); });
  on($("#cw-hint"), "click", function () { cwRevealHint(); });
  on($("#cw-crown"), "click", function () {
    var now = Date.now();
    if (!window.__cwCrown) window.__cwCrown = { n: 0, t: 0 };
    if (now - window.__cwCrown.t > 1600) window.__cwCrown.n = 0;
    window.__cwCrown.t = now;
    window.__cwCrown.n += 1;
    if (window.__cwCrown.n < 5) return;
    window.__cwCrown.n = 0;
    var bag = cwHintBag();
    if (!CW || bag.used < bag.cap || cwHintOpen() <= 0) return;
    bag = { cap: 5 + Math.floor(Math.random() * 3), used: 0 };
    try { localStorage.setItem(cwHintKey(CW.id), JSON.stringify(bag)); } catch (e) {}
    paint();
  });
  var grid = document.getElementById("cw-grid");
  if (!grid) {
    var z = document.querySelectorAll("[data-zoom]");
    var i;
    for (i = 0; i < z.length; i++) z[i].addEventListener("click", function () { openZoom(this.getAttribute("data-zoom")); });
    return;
  }
  grid.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("button[data-r]") : null;
    if (!b) return;
    var r = Number(b.getAttribute("data-r"));
    var c = Number(b.getAttribute("data-c"));
    if (cwSel.r === r && cwSel.c === c) {
      var hits = cwWordsAt(r, c);
      if (hits.length > 1) cwDir = cwDir === "across" ? "down" : "across";
    } else {
      cwDir = cwPickDir(r, c);
      cwSel = { r: r, c: c };
    }
    paint();
  });
  document.querySelectorAll(".xkb-key[data-ch]").forEach(function (b) {
    b.addEventListener("click", function () {
      var g = cwGrid();
      if (!g[cwSel.r] || !g[cwSel.r][cwSel.c]) return;
      b.classList.add("xkb-hit");
      window.setTimeout(function () { b.classList.remove("xkb-hit"); }, 140);
      cwFill[cwKey(cwSel.r, cwSel.c)] = b.getAttribute("data-ch");
      cwSave();
      cwSel = cwNextCell(cwSel.r, cwSel.c, cwDir);
      paint();
    });
  });
  on($("#cw-bs"), "click", function () {
    var k = cwKey(cwSel.r, cwSel.c);
    if (cwFill[k]) {
      delete cwFill[k];
      cwSave();
      paint();
      return;
    }
    var prev = cwPrevCell(cwSel.r, cwSel.c, cwDir);
    delete cwFill[cwKey(prev.r, prev.c)];
    cwSel = prev;
    cwSave();
    paint();
  });
  document.querySelectorAll(".cw-clue").forEach(function (b) {
    b.addEventListener("click", function () {
      var n = Number(b.getAttribute("data-n"));
      var dir = b.getAttribute("data-dir");
      var w = (CW.words || []).filter(function (x) { return x.n === n && (!dir || x.dir === dir); })[0];
      if (!w) return;
      cwDir = w.dir;
      var i, r, c, placed = false;
      for (i = 0; i < w.answer.length; i++) {
        r = w.dir === "down" ? w.r + i : w.r;
        c = w.dir === "across" ? w.c + i : w.c;
        if (!cwFill[cwKey(r, c)]) {
          cwSel = { r: r, c: c };
          placed = true;
          break;
        }
      }
      if (!placed) cwSel = { r: w.r, c: w.c };
      paint();
    });
  });
  document.querySelectorAll(".xslot").forEach(function (inp) {
    inp.addEventListener("input", function () {
      var i = Number(inp.getAttribute("data-i"));
      cwSecret[i] = String(inp.value || "").toUpperCase().slice(0, 1);
      inp.value = cwSecret[i];
      cwSave();
      if (cwSecret[i]) {
        var next = document.querySelector('.xslot[data-i="' + (i + 1) + '"]');
        if (next) next.focus();
      }
    });
    inp.addEventListener("keydown", function (e) {
      var i = Number(inp.getAttribute("data-i"));
      if (e.key === "Backspace" && !inp.value && i > 0) {
        var prev = document.querySelector('.xslot[data-i="' + (i - 1) + '"]');
        if (prev) prev.focus();
      }
    });
  });
  on($("#cw-go"), "click", function () {
    var err = $("#cw-err");
    if (!cwFilledOk()) {
      if (err) err.textContent = "Сначала сетка на 100%. Гоша не принимает черновики.";
      return;
    }
    if (cwSecret.join("") !== (CW.secret || "")) {
      var msg = "Золотое слово не то. Ворон смотрит. Переложи буквы.";
      if (CW.secret && /ё/i.test(CW.secret)) msg += " Буквы «е» и «ё» — разные. Попробуй верную.";
      if (err) err.textContent = msg;
      return;
    }
    cwSolvedMark();
    finishCwTimer(CW.id);
    try { burstFireworks(); } catch (e) {}
    cwPhase = "win";
    paint();
  });
}

// arkBeatenCount: Сколько соперников Арка уже в yurec-ark-wins. Список id зашит здесь.
function arkBeatenCount() {
  try {
    var w = JSON.parse(localStorage.getItem("yurec-ark-wins") || "{}");
    var ids = ["flat", "olimp", "maxi", "yard", "boss", "tolik", "pharm", "fsb", "batya", "kostya"];
    var n = 0, i;
    for (i = 0; i < ids.length; i++) if ((w[ids[i]] || 0) > 0) n += 1;
    return n;
  } catch (e) { return 0; }
}

// svoyaPack: Пакет «Своей игры» из window.YUREC_SVOYA. Нет пакета — пустые массивы, чтобы не упасть.
function svoyaPack() { return window.YUREC_SVOYA || { categories: [], roundValues: [[100,200,300,400,500],[200,400,600,800,1000],[300,600,900,1200,1500]], questions: [] }; }
// svoyaRead: JSON по ключу своей игры. Ошибка парсера отдаёт запасное значение.
function svoyaRead(key, fb) {
  try { var x = JSON.parse(localStorage.getItem(key) || "null"); return x == null ? fb : x; } catch (e) { return fb; }
}
// svoyaWrite: Пишет JSON или удаляет ключ, если значение null.
function svoyaWrite(key, v) {
  try { if (v == null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(v)); } catch (e) {}
}
// svoyaHall: Топ-10 зала славы yurec-svoya-hall, по очкам.
function svoyaHall() {
  var list = svoyaRead("yurec-svoya-hall", []);
  if (!list || !list.length) return [];
  list.sort(function (a, b) { return (b.score - a.score) || (a.at - b.at); });
  return list.slice(0, 10);
}
// svoyaBest: Лучший счёт зала. Пустой зал — 0.
function svoyaBest() {
  var h = svoyaHall();
  return h.length ? Number(h[0].score) || 0 : 0;
}
// svoyaPlays: Сколько партий сыграно: yurec-svoya-plays.
function svoyaPlays() {
  try { return Number(localStorage.getItem("yurec-svoya-plays") || "0") || 0; } catch (e) { return 0; }
}
// svoyaFeatherN: Сколько перьев уже в yurec-svoya-feathers.
function svoyaFeatherN() {
  var list = svoyaRead("yurec-svoya-feathers", []);
  return list && list.length ? list.length : 0;
}
// ruNoun: Склонение «N перо / пера / перьев». Отдельная от ruCount, свои формы.
function ruNoun(n, one, few, many) {
  var a = Math.abs(n) % 100;
  var b = a % 10;
  if (a > 10 && a < 20) return n + " " + many;
  if (b === 1) return n + " " + one;
  if (b >= 2 && b <= 4) return n + " " + few;
  return n + " " + many;
}
// worldNum: Число прогресса мира из ключа. Нет ключа — 0.
function worldNum(key) {
  try {
    var raw = localStorage.getItem(key);
    if (!raw) return 0;
    var n = JSON.parse(raw);
    return typeof n === "number" && isFinite(n) ? n : 0;
  } catch (e) { return 0; }
}
// worldPassport: Булавки yurec-world-visited и числа мира для паспорта.
function worldPassport() {
  var pins = 0;
  try {
    var raw = JSON.parse(localStorage.getItem("yurec-world-visited") || "[]");
    pins = raw && raw.length ? raw.length : 0;
  } catch (e) {}
  return {
    best: worldNum("yurec-world-best"),
    gosha: worldNum("yurec-world-gosha-best"),
    vodka: worldNum("yurec-world-vodka-best"),
    pins: pins
  };
}

// avBeatenCount: Сколько соперников АВ уже в yurec-av-wins.
function avBeatenCount() {
  try {
    var w = JSON.parse(localStorage.getItem("yurec-av-wins") || "{}");
    var ids = ["povar", "lysy", "yasher", "batya", "sveta", "kostya"];
    var n = 0, i;
    for (i = 0; i < ids.length; i++) if ((w[ids[i]] || 0) > 0) n += 1;
    return n;
  } catch (e) { return 0; }
}
// stoProgress: Прогресс «Сто к одному»: рекорды yurec_100to1_records_v6 и бар.
function stoProgress() {
  var best = 0, n = 0;
  try {
    var hall = JSON.parse(localStorage.getItem("yurec_100to1_records_v6") || "[]");
    var i;
    if (hall && hall.length) for (i = 0; i < hall.length; i++) if ((hall[i].score || 0) > best) best = hall[i].score || 0;
    var bar = JSON.parse(localStorage.getItem("yurec_100to1_bar_v6") || "[]");
    n = bar && bar.length ? bar.length : 0;
  } catch (e) {}
  return { n: n, best: best };
}
// ytProgress: Прогресс Ящера: прохождения yurec-yt-clears и очки.
function ytProgress() {
  try {
    var c = JSON.parse(localStorage.getItem("yurec-yt-clears") || "{}");
    var n = 0, i;
    for (i = 1; i <= 10; i++) if (c[i] || c[String(i)]) n += 1;
    var hall = JSON.parse(localStorage.getItem("yurec-yt-scores") || "[]");
    var best = 0, j;
    if (hall && hall.length) for (j = 0; j < hall.length; j++) if ((hall[j].score || 0) > best) best = hall[j].score || 0;
    return { n: n, best: best };
  } catch (e) { return { n: 0, best: 0 }; }
}

// renderShhd: Секретная игра «Бывшая квартира Юрца». Не в хабе. Только по ссылке из карточки квартиры.
function renderShhd() {
  try { noteAchFlag("shhdfound"); } catch (e) {}
  var html = '<a class="back" href="#/characters/kvartira">← К квартире</a>' +
    '<button type="button" class="btn wide gold" id="shhd-full" style="margin-top:8px">На весь экран</button>' +
    '<iframe id="shhd-frame" src="game/shhd.html" style="width:100%;height:calc(100vh - 160px);border:0;border-radius:12px;margin-top:8px" allow="autoplay; fullscreen" allowfullscreen></iframe>';
  return shell(html, "game");
}
function bindShhd() {
  var btn = document.getElementById("shhd-full");
  if (btn) btn.onclick = function () {
    var frame = document.getElementById("shhd-frame");
    if (frame && frame.requestFullscreen) frame.requestFullscreen();
    else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
  };
  // listen for medals from iframe
  window.addEventListener("message", function(e) {
    if (!e.data || e.data.type !== "shhd-medal") return;
    try { noteAchFlag(e.data.id); } catch (err) {}
  });
}
// renderGamesHub: Хаб игр: плитки в порядке orderedGameIds и полоски прогресса.
function renderGamesHub() {
  var questOpen = 0, questTotal = LEVELS.length, i, lvl, ends;
  for (i = 0; i < LEVELS.length; i++) {
    ends = (LEVELS[i].endings || []).length;
    if (ends && gEndingsId(LEVELS[i].id).length >= ends) questOpen += 1;
  }
  var cwOpen = 0;
  for (i = 0; i < CWS.length; i++) cwOpen += gEndingsId(CWS[i].id).length;
  var catalog = {
    quest: { id: "quest", href: "#/game/quest", cover: "game/quest.jpg", title: "Юрцовский квест", score: "пройдено: " + questOpen + " / " + questTotal, blurb: "Ты — Юрец. Шаверма, «Путинка» или смена к Лысому. Пять сценариев, концовки разные, логика отдыхает." },
    crosswords: { id: "crosswords", href: "#/game/crosswords", cover: "game/crosswords.jpg", title: "Шотманские кроссворды", score: "разгадано: " + cwOpen + " / " + CWS.length, blurb: "Кроссворд из киоска на Шотмана. Гоша орёт золотые клетки. Не знаешь слово — ври, как Юрец." },
    av: { id: "av", href: "#/game/av", cover: "game/av.jpg", title: "Помойкобол", score: "отбито: " + avBeatenCount() + " / 6", blurb: "Юрец снизу, колобок сверху. Пилюли с помойки, лазер и просрочка. Кто взял яд — сам сдох. Двор орёт с каждого гола." },
    ark: { id: "ark", href: "#/game/ark", cover: "game/ark.jpg", title: "Алконоид", score: "разбито: " + arkBeatenCount() + " / 10", blurb: "Харя Юрца — ракетка. Десять дворов: от квартиры до Кости. Батя с дробовиком, аптека, камера. Юрец всё равно легенда." },
    yt: { id: "yt", href: "#/game/yt", cover: "game/yt.jpg?v=1.125", title: "Юртрис", score: "пройдено: " + ytProgress().n + " / 10<br>рекорд: " + ytProgress().best, blurb: "Ламповый тетрис девяностых. Фигурки — цвета героев Шотмана. Десять уровней: сначала скорость, потом мусор снизу." },
    sto: { id: "sto", href: "#/game/sto", cover: "game/sto.jpg?v=1.125", title: "100 к 1 бутылке", score: "бутылки: " + stoProgress().n + " / 10<br>рекорд: " + stoProgress().best, blurb: "Телешоу двора. Шесть ответов на табло, три промаха, финал на время. Приз — бутылка в бар." },
    svoya: { id: "svoya", href: "#/game/svoya", cover: "game/svoya.jpg", title: "Юрца игра", score: "перья: " + svoyaFeatherIds().length + " / 10<br>рекорд: " + svoyaBest(), blurb: "Своя игра Шотмана. Три раунда, спрятанные коты и аукционы, финал. Перо выбираешь сам, но забрать его можно только от 5000." }
  };
  var ids = orderedGameIds();
  var html = '<p class="kicker">Игры</p>' +
    '<h2 style="font-size:28px;margin-top:6px">Игры двора</h2>' +
    '<p class="muted" style="font-family:var(--serif);font-size:16px;line-height:1.6;margin-top:8px">Семь игр. На телефоне столбик, на планшете — два ряда. Зажми карточку — перетащи любимую наверх.</p>' +
    '<a class="card pass-hub" href="#/passport" data-tour="game-pass"><div class="pass-hub-body">' +
      '<div class="kicker">Справка</div><h2>Паспорт двора</h2>' +
      '<p class="subtle" style="margin-top:4px">Что уже прочитано, отбито и разгадано.</p></div>' +
      '<span class="subtle">▸</span></a>' +
    '<ul class="game-board">';
  for (i = 0; i < ids.length; i++) {
    var g = catalog[ids[i]];
    if (!g) continue;
    html += '<li data-gid="' + g.id + '"' + (i === 0 ? ' data-tour="game-card"' : "") + '><article class="game-row">' +
      '<button type="button" class="game-row-pic" data-zoom="' + g.cover + '" aria-label="Открыть обложку">' +
      '<img src="' + g.cover + '" alt="" /></button>' +
      '<div class="game-row-body"><h3>' + g.title + "</h3>" +
      (g.score ? '<p class="subtle" style="margin-top:2px">' + g.score + "</p>" : "") +
      (g.blurb ? '<p class="game-row-blurb">' + g.blurb + "</p>" : "") +
      '<a class="go" href="' + g.href + '">Открыть</a></div></article></li>';
  }
  html += "</ul>";
  return shell(html, "game");
}

var gameDrag = { hold: 0, x: 0, y: 0, id: null, swallowed: false, bound: false, el: null, downAt: 0 };
// closestGcard: Карточка игры от точки клика вверх по data-gid.
function closestGcard(el) {
  while (el && el !== document) {
    if (el.getAttribute && el.getAttribute("data-gid")) return el;
    el = el.parentNode;
  }
  return null;
}
// gameDragClearHold: Снимает таймер долгого нажатия на плитке игр.
function gameDragClearHold() {
  if (gameDrag.hold) { window.clearTimeout(gameDrag.hold); gameDrag.hold = 0; }
}
// gameDragEnd: Конец перетаскивания игр: классы и сохранение, если порядок уехал.
function gameDragEnd() {
  gameDragClearHold();
  if (!gameDrag.id) return;
  if (gameDrag.el) gameDrag.el.className = String(gameDrag.el.className || "").replace(/\bis-dragging\b/g, "").replace(/\s+/g, " ").replace(/^\s+|\s+$/g, "");
  document.body.className = String(document.body.className || "").replace(/\bchar-dragging\b/g, "").replace(/\s+/g, " ").replace(/^\s+|\s+$/g, "");
  gameDrag.id = null;
  gameDrag.el = null;
}
// gameDragSave: Читает data-gid слева направо и пишет setGameOrder.
function gameDragSave() {
  var grid = document.querySelector(".game-board");
  if (!grid) return;
  var kids = grid.querySelectorAll("[data-gid]");
  var ids = [];
  for (var i = 0; i < kids.length; i++) ids.push(kids[i].getAttribute("data-gid"));
  setGameOrder(ids);
}
// gameDragPoint: Координата пальца или мыши для перетаскивания игр.
function gameDragPoint(e) {
  if (e.touches && e.touches.length) return { x: e.touches[0].clientX, y: e.touches[0].clientY };
  if (e.changedTouches && e.changedTouches.length) return { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
  return { x: e.clientX, y: e.clientY };
}
// gameDragHit: Карточка под пальцем. Таскаемую временно выключает, чтобы луч прошёл сквозь неё.
function gameDragHit(x, y) {
  var skip = gameDrag.el;
  var prev = "";
  if (skip) { prev = skip.style.pointerEvents; skip.style.pointerEvents = "none"; }
  var hit = document.elementFromPoint(x, y);
  if (skip) skip.style.pointerEvents = prev;
  return closestGcard(hit);
}
// gameDragShift: Меняет плитки местами и сразу зовёт gameDragSave.
function gameDragShift(card) {
  var grid = document.querySelector(".game-board");
  if (!grid || !gameDrag.id || !card) return;
  var over = card.getAttribute("data-gid");
  if (!over || over === gameDrag.id) return;
  var from = grid.querySelector('[data-gid="' + gameDrag.id + '"]');
  if (!from || from === card) return;
  var kids = [];
  for (var i = 0; i < grid.children.length; i++) kids.push(grid.children[i]);
  var fi = kids.indexOf(from);
  var ti = kids.indexOf(card);
  if (fi < 0 || ti < 0 || fi === ti) return;
  if (fi < ti) {
    if (card.nextSibling) grid.insertBefore(from, card.nextSibling);
    else grid.appendChild(from);
  } else grid.insertBefore(from, card);
  gameDrag.el = from;
  gameDragSave();
}
// gameDragMoveAt: Во время жеста ищет цель и сдвигает. До захвата только следит за уходом пальца.
function gameDragMoveAt(x, y) {
  if (gameDrag.id) {
    var card = gameDragHit(x, y);
    if (card) gameDragShift(card);
    return;
  }
  var dx = x - gameDrag.x;
  var dy = y - gameDrag.y;
  if (dx * dx + dy * dy > 144) gameDragClearHold();
}
// bindGameDragOnce: Один раз вешает жесты на плитки игр. Повторный вызов выходит сразу.
function bindGameDragOnce() {
  if (gameDrag.bound) return;
  gameDrag.bound = true;
  // onDown: Внутри bindGameDragOnce: долгое нажатие начинает перенос плитки игр.
  function onDown(e) {
    if (!document.querySelector(".game-board")) return;
    var el = closestGcard(e.target);
    if (!el) return;
    if (e.button != null && e.button !== 0) return;
    var now = Date.now();
    if (gameDrag.downAt && now - gameDrag.downAt < 40) return;
    gameDrag.downAt = now;
    var p = gameDragPoint(e);
    gameDrag.x = p.x;
    gameDrag.y = p.y;
    gameDrag.swallowed = false;
    gameDragClearHold();
    var id = el.getAttribute("data-gid");
    gameDrag.hold = window.setTimeout(function () {
      gameDrag.hold = 0;
      gameDrag.id = id;
      gameDrag.el = el;
      gameDrag.swallowed = true;
      if ((" " + el.className + " ").indexOf(" is-dragging ") === -1) el.className += (el.className ? " " : "") + "is-dragging";
      if ((" " + document.body.className + " ").indexOf(" char-dragging ") === -1) document.body.className += (document.body.className ? " " : "") + "char-dragging";
      try { if (showVibrate() && navigator.vibrate) navigator.vibrate(18); } catch (err2) {}
    }, 400);
  }
  // onPointerMove: Внутри bindGameDragOnce: мышь двигает плитку игр. Палец сюда не берёт.
  function onPointerMove(e) {
    if (!gameDrag.id && !gameDrag.hold) return;
    if (e.pointerType && e.pointerType !== "mouse") return;
    if (gameDrag.id && e.cancelable) e.preventDefault();
    var p = gameDragPoint(e);
    gameDragMoveAt(p.x, p.y);
  }
  // onTouchMove: Внутри bindGameDragOnce: палец двигает плитку игр и гасит прокрутку.
  function onTouchMove(e) {
    if (!gameDrag.id && !gameDrag.hold) return;
    var p = gameDragPoint(e);
    if (gameDrag.id && e.cancelable) e.preventDefault();
    gameDragMoveAt(p.x, p.y);
  }
  // onUp: Внутри bindGameDragOnce: отпускание завершает перенос игр.
  function onUp() { gameDragEnd(); }
  // onCancel: Внутри bindGameDragOnce: система отменила жест игр — всё равно завершаем.
  function onCancel() { if (gameDrag.hold || gameDrag.id) return; gameDragEnd(); }
  document.addEventListener("pointerdown", onDown, true);
  window.addEventListener("pointermove", onPointerMove, { passive: false });
  window.addEventListener("pointerup", onUp, true);
  window.addEventListener("pointercancel", onCancel, true);
  document.addEventListener("touchstart", onDown, { passive: false, capture: true });
  window.addEventListener("touchmove", onTouchMove, { passive: false });
  window.addEventListener("touchend", onUp, true);
  window.addEventListener("touchcancel", onCancel, true);
  document.addEventListener("click", function (e) {
    if (!gameDrag.swallowed) return;
    if (!closestGcard(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    gameDrag.swallowed = false;
  }, true);
  document.addEventListener("contextmenu", function (e) {
    if (closestGcard(e.target)) e.preventDefault();
  }, true);
}
// bindGameHub: Жесты хаба и кнопка сброса порядка. Сброс зовёт resetGameOrder и paint.
function bindGameHub() {
  bindGameDragOnce();
  on($("#games-reset-order"), "click", function () {
    resetGameOrder();
    paint();
  });
}

var avHandle = null;
// stopAv: Уничтожает матч АВ, если он висел. Зовут, когда маршрут ушёл.
function stopAv() {
  if (avHandle && avHandle.destroy) {
    try { avHandle.destroy(); } catch (e) {}
  }
  avHandle = null;
}
// renderAv: Оболочка экрана АВ: назад и пустой #av-root. Саму игру рисует game/.
function renderAv() {
  var html = '<a class="back av-back" href="#/game">← Игры</a>' +
    '<div id="av-root" class="av-host"></div>';
  return shell(html, "game", null, { hideDock: true }).replace('<div class="page">', '<div class="page av-fill">');
}
// bindAv: Монтирует window.YurecAv в #av-root. Нет скрипта — молча выходит.
function bindAv() {
  stopAv();
  var el = document.getElementById("av-root");
  if (!el || !window.YurecAv) return;
  avHandle = window.YurecAv.mount(el, {
    yurec: "characters/yurec.jpg",
    povar: "characters/povar.jpg",
    lysy: "characters/lysy.jpg",
    zinaida: "characters/zinaida.jpg",
    batya: "characters/batya.jpg",
    svetlana: "characters/svetlana.jpg",
    kostya: "characters/kostya.jpg"
  });
}

var arkHandle = null;
// stopArk: Уничтожает матч Арка при уходе с маршрута.
function stopArk() {
  if (arkHandle && arkHandle.destroy) {
    try { arkHandle.destroy(); } catch (e) {}
  }
  arkHandle = null;
}
// renderArk: Оболочка Арка с #ark-root. Логика в game/.
function renderArk() {
  var html = '<a class="back av-back" href="#/game">← Игры</a>' +
    '<div id="ark-root" class="av-host"></div>';
  return shell(html, "game", null, { hideDock: true }).replace('<div class="page">', '<div class="page av-fill">');
}
// bindArk: Монтирует window.YurecArk. Нет скрипта — выходит.
function bindArk() {
  stopArk();
  var el = document.getElementById("ark-root");
  if (!el || !window.YurecArk) return;
  arkHandle = window.YurecArk.mount(el, {
    yurec: "characters/yurec.jpg",
    lysy: "characters/lysy.jpg",
    zinaida: "characters/zinaida.jpg",
    svetlana: "characters/svetlana.jpg",
    tolik: "characters/tolik.jpg",
    lyudmila: "characters/lyudmila.jpg",
    batya: "characters/batya.jpg",
    kostya: "characters/kostya.jpg",
    leva: "characters/face-leva.jpg",
    nitka: "characters/face-nitka.jpg",
    bamsi: "characters/face-bamsi.jpg",
    nlo: "characters/face-nlo.jpg"
  });
}

var ytHandle = null;
// stopYt: Уничтожает Ящера при уходе с маршрута.
function stopYt() {
  if (ytHandle && ytHandle.destroy) {
    try { ytHandle.destroy(); } catch (e) {}
  }
  ytHandle = null;
}
// renderYt: Оболочка Ящера с #yt-root.
function renderYt() {
  var html = '<a class="back av-back" href="#/game">← Игры</a>' +
    '<div id="yt-root" class="av-host"></div>';
  return shell(html, "game", null, { hideDock: true }).replace('<div class="page">', '<div class="page av-fill">');
}
// bindYt: Монтирует window.YurecYt.
function bindYt() {
  stopYt();
  var el = document.getElementById("yt-root");
  if (!el || !window.YurecYt) return;
  ytHandle = window.YurecYt.mount(el);
}
var stoHandle = null;
// stopSto: Уничтожает «Сто к одному» при уходе.
function stopSto() {
  if (stoHandle && stoHandle.destroy) {
    try { stoHandle.destroy(); } catch (e) {}
  }
  stoHandle = null;
}
// renderSto: Оболочка «Сто к одному»: верхняя панель и #sto-root.
function renderSto() {
  var html = '<div class="sto-top">' +
      '<a class="back sto-back" href="#/game">← Игры</a>' +
      '<div class="sto-top-controls">' +
        '<button type="button" class="sto-top-btn" id="btnSound" title="Звук" aria-label="Звук">🔊</button>' +
        '<button type="button" class="sto-top-btn" id="btnVibe" title="Вибрация" aria-label="Вибрация">📳</button>' +
      '</div>' +
    '</div>' +
    '<div id="sto-root" class="av-host"></div>';
  return shell(html, "game", null, { hideDock: true }).replace('<div class="page">', '<div class="page av-fill sto-fill">');
}
// bindSto: Монтирует window.YurecSto.
function bindSto() {
  stopSto();
  var el = document.getElementById("sto-root");
  if (!el || !window.YurecSto) return;
  stoHandle = window.YurecSto.mount(el);
}

var svoyaUi = { screen: "hub", qid: null, picked: null, name: "", wipe: false, anew: false, named: false, bet: 0, fx: false, fameRead: "", cheatOpen: false, cheatMsg: "", introTimer: 0 };
var svoyaStoriesWin = [
  "Юрец сгрёб фишки в жилетку Олимпика и потащил их в ларёк. Толик не понял номинал, но налил «Путинки» как императору. К утру фишки стали пробками, а Юрец орёт, что выиграл Максидом.",
  "Выигрыш он понёс Светке «на дрель». Светка повесила трубку на слове «номинал». Юрец купил тушёнку, чмокнул портрет и объявил себя акционером Шотмана.",
  "Купола из фольги он обклеил купюрами из головы. Гоша каркнул РЕВЭЛ. Юрец решил, что это курс валюты, и пошёл в Пятёрочку как олигарх просрочки.",
  "Батя спросил, откуда плюс. Юрец: «Своя игра, пап, я Якубович бака». Батя сказал «дебил», но водки не отнял. Значит, победа.",
  "Косте он надиктовал SMS: «Кастян я сорвал куш». Костя ответил «не вздумай». Юрец всё равно купил три шавермы без капусты и назвал это инвестиционным портфелем.",
  "НЛО над баком моргнуло. Юрец помахал фишками: «на, лохи, не водку — рейтинг». Тарелка улетела голодная. Двор признал чемпиона.",
  "Он отнёс плюс в киоск и купил «Вечерний Шотман» с кроссвордом. Золотое слово сложилось в РЕВЭЛ. Гоша каркнул с шкафа, как кассир.",
  "Людмиле Ивановне он снова потащил «Мишку», уже «на дивиденды». Она сказала «приятного дня». Юрец записал это как IPO аптеки.",
  "Лысый в голове орнул «вали». Юрец показал табло: плюс. «Вали сам, лысый, у меня номинал». Гипсокартон на этот раз промолчал.",
  "Шаверму он взял без капусты «как олигарх». Повар сунул лаваш и отвернулся. Юрец решил, что это реверанс императору."
];
var svoyaStoriesLose = [
  "Минус на табло. Юрец объявил, что это кредит под купола, и пошёл к Толику в долг. Толик налил. Значит, вселенная ещё должна.",
  "Он проиграл как Олимпик в 2020-м: линолеум раскатился, Лысый в голове орёт «вали». Юрец валит в бак и объявляет техническое поражение рептилоидов.",
  "Светке он сказал, что «чуть-чуть в минусе, как ипотека». Светка: «Юр, ну ты даёшь». Гудки. Портрет снова получил огурец — уже как налог.",
  "Гоша каркнул что-то не золотое. Юрец решил, что ворон сдал ставки НЛО, и обмотал клетку фольгой. Проигрыш стал спецоперацией.",
  "Батя: «сынок, ты дебил». Юрец: «это стратегия, пап, финал не дали — значит, ФСБ боится». Подписка о невыезде с табло не снимается.",
  "Костя не взял трубку. Юрец съел просрочку «в счёт дивидендов» и лёг спать с гранатой. Завтра, орёт, отыграется на ячейке за сто.",
  "Женя с килькой ржал в трубку: «опять легенда в минусе». Юрец повесил. Килька, говорит, не имеет лицензии на комментарий.",
  "В «Пятёрочке» он попросил вакансию охранника «чтобы отбить номинал». Вакансия шипела в «Радуге». Резюме осталось на салфетке.",
  "Анжела в ларьке посчитала минус вслух. Юрец: «это не минус, это касса до зарплаты». Анжела налила как на похороны империи.",
  "НЛО забрало остаток «Путинки» и оставило квитанцию: «дегустация прошла, рейтинг сгорел». Юрец повесил её на сервант рядом с огурцом."
];
// svoyaUnpack: Разворачивает компактные вопросы JSON в объекты. Уже объект не трогает.
function svoyaUnpack(d) {
  var qs = (d.questions || []).map(function (r) {
    if (r && r.id) return r;
    return { id: r[0], cat: r[1], t: r[2], q: r[3], a: r[4], ok: r[5] };
  });
  return {
    categories: d.categories || [],
    roundValues: d.roundValues || [[100, 200, 300, 400, 500], [200, 400, 600, 800, 1000], [300, 600, 900, 1200, 1500]],
    questions: qs
  };
}
// svoyaEnsure: Если пакета нет, тянет game/svoya-q.json и только потом зовёт cb.
function svoyaEnsure(cb) {
  if (window.YUREC_SVOYA && window.YUREC_SVOYA.questions && window.YUREC_SVOYA.questions.length) { cb(); return; }
  fetch("game/svoya-q.json").then(function (r) { return r.json(); }).then(function (d) {
    window.YUREC_SVOYA = svoyaUnpack(d);
    cb();
  }).catch(function () { cb(); });
}
// svoyaQ: Вопрос пакета по id.
function svoyaQ(id) {
  var pack = svoyaPack().questions || [], i;
  for (i = 0; i < pack.length; i++) if (pack[i].id === id) return pack[i];
  return null;
}
// svoyaPool: Вопросы одной темы и цены.
function svoyaPool(cat, t) {
  var pack = svoyaPack().questions || [], out = [], i;
  for (i = 0; i < pack.length; i++) if (pack[i].cat === cat && pack[i].t === t) out.push(pack[i]);
  return out;
}
// svoyaRun: Текущая партия из yurec-svoya-run. Чужая версия — null.
function svoyaRun() {
  var run = svoyaRead("yurec-svoya-run", null);
  if (!run || (run.v !== 3 && run.v !== 4) || !run.rounds) return null;
  return run;
}
// svoyaOpen: Партия есть и ещё не закончена.
function svoyaOpen(run) {
  run = run || svoyaRun();
  return !!(run && !run.ended);
}
// svoyaDone: Партия есть и уже ended.
function svoyaDone(run) {
  run = run || svoyaRun();
  return !!(run && run.ended);
}
// svoyaCur: Текущий раунд партии. Вне 1..3 берёт последний.
function svoyaCur(run) {
  run = run || svoyaRun();
  if (!run) return null;
  if (run.round < 1 || run.round > 3) return run.rounds[run.rounds.length - 1] || null;
  return run.rounds[run.round - 1] || null;
}
// svoyaShuffle: Копия списка в случайном порядке. Исходный не портит.
function svoyaShuffle(list) {
  var out = list.slice(), i, j, t;
  for (i = out.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = out[i]; out[i] = out[j]; out[j] = t; }
  return out;
}
// svoyaPickQ: Выбирает вопрос темы, которого ещё не было. Пустой пул — запасной.
function svoyaPickQ(cat, t, used, bag) {
  var pool = svoyaPool(cat, t), free = [], i, pos, ranked, pick;
  for (i = 0; i < pool.length; i++) if (!used[pool[i].id]) free.push(pool[i]);
  if (free.length) {
    pick = free[Math.floor(Math.random() * free.length)];
    used[pick.id] = 1; bag.push(pick.id); return pick.id;
  }
  pos = {};
  for (i = 0; i < bag.length; i++) pos[bag[i]] = i;
  ranked = pool.slice().sort(function (a, b) {
    var pa = pos[a.id]; var pb = pos[b.id];
    if (pa == null) pa = -1; if (pb == null) pb = -1;
    return pa - pb;
  });
  pick = ranked[0] || pool[0];
  if (!pick) return cat + ":" + t + ":00";
  used[pick.id] = 1; bag.push(pick.id); return pick.id;
}
// svoyaOrd: Перемешанные индексы 0..3 для порядка ответов.
function svoyaOrd() {
  var o = [0, 1, 2, 3], i, j, t;
  for (i = o.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = o[i]; o[i] = o[j]; o[j] = t; }
  return o;
}
// svoyaDealRound: Собирает один раунд табло: темы, цены и вопросы.
function svoyaDealRound(n, usedCats, used, bag) {
  var pack = svoyaPack();
  var values = (pack.roundValues && pack.roundValues[n - 1]) || [100, 200, 300, 400, 500];
  var nCats = [3, 4, 5][n - 1] || 5;
  var all = [], i, c, t;
  for (i = 0; i < (pack.categories || []).length; i++) all.push(pack.categories[i].id);
  var left = [];
  for (i = 0; i < all.length; i++) if (usedCats.indexOf(all[i]) < 0) left.push(all[i]);
  var pool = left.length >= nCats ? left : all;
  var cats = svoyaShuffle(pool).slice(0, nCats);
  var cells = [];
  for (c = 0; c < cats.length; c++) {
    for (t = 1; t <= 5; t++) cells.push({ cat: cats[c], t: t, v: values[t - 1], ord: svoyaOrd() });
  }
  var order = svoyaShuffle(cells.map(function (_, idx) { return idx; }));
  var nCat = 1 + Math.floor(Math.random() * 3);
  var nAuc = 1 + Math.floor(Math.random() * 3);
  var catAt = {}, aucAt = {}, k;
  for (k = 0; k < nCat; k++) catAt[order[k]] = 1;
  for (k = nCat; k < nCat + nAuc; k++) aucAt[order[k]] = 1;
  for (i = 0; i < cells.length; i++) {
    var cell = cells[i];
    var qCat = cell.cat;
    if (catAt[i]) {
      var others = [];
      for (c = 0; c < all.length; c++) if (all[c] !== cell.cat) others.push(all[c]);
      cell.kind = "cat";
      cell.stolen = svoyaShuffle(others)[0];
      qCat = cell.stolen || cell.cat;
      cell.v = cell.v * 2;
      cell.bark = "Кот в мешке. Тема слиняла, номинал удвоен. На табло этого не было.";
    } else if (aucAt[i]) {
      cell.kind = "auc";
      cell.bark = "Аукцион. Цена от номинала и выше. Ошибёшься — ставка сгорит.";
    }
    cell.qid = svoyaPickQ(qCat, cell.t, used, bag);
  }
  return { n: n, cats: cats, cells: cells, values: values };
}
// svoyaDealShow: Короткое табло для показа, не для полной партии. Другой набор цен.
function svoyaDealShow(n, usedCats, used, bag) {
  var spec = n === 1
    ? { cats: 4, tiers: [1, 3, 5], values: [100, 300, 500] }
    : { cats: 4, tiers: [2, 4, 5], values: [200, 600, 1200] };
  var pack = svoyaPack();
  var all = [], i;
  for (i = 0; i < (pack.categories || []).length; i++) all.push(pack.categories[i].id);
  var left = [];
  for (i = 0; i < all.length; i++) if (usedCats.indexOf(all[i]) < 0) left.push(all[i]);
  var pool = left.length >= spec.cats ? left : all;
  var cats = svoyaShuffle(pool).slice(0, spec.cats);
  var slots = [], c, row, t;
  for (c = 0; c < cats.length; c++) {
    for (row = 0; row < spec.tiers.length; row++) {
      slots.push({ cat: cats[c], t: spec.tiers[row], row: row, v: spec.values[row] });
    }
  }
  var spice = svoyaShuffle(slots.map(function (_, idx) { return idx; }));
  var catAt = spice[0], aucAt = spice[1];
  var cells = [];
  for (i = 0; i < slots.length; i++) {
    var slot = slots[i];
    var qCat = slot.cat, kind, stolen, v = slot.v, bark;
    if (i === catAt) {
      kind = "cat";
      var others = [];
      for (c = 0; c < all.length; c++) if (all[c] !== slot.cat) others.push(all[c]);
      stolen = svoyaShuffle(others)[0];
      qCat = stolen || slot.cat;
      v = slot.v * 2;
      bark = "Кот в мешке. Тема слиняла, номинал удвоен. Гоша в курсе, ты нет.";
    } else if (i === aucAt) {
      kind = "auc";
      bark = "Аукцион. Цена от номинала и выше. Ошибёшься — ставка сгорит.";
    }
    cells.push({ cat: slot.cat, t: slot.t, row: slot.row, v: v, qid: svoyaPickQ(qCat, slot.t, used, bag), ord: svoyaOrd(), kind: kind, stolen: stolen, bark: bark });
  }
  return { n: n, cats: cats, cells: cells, values: spec.values };
}
// svoyaPrizeIds: Десять id перьев. Порядок здесь же — порядок витрины.
function svoyaPrizeIds() {
  return ["yurec", "gosha", "tolik", "shotman", "nlo", "sveta", "zina", "lysy", "tsar", "batya"];
}
// svoyaShowOrder: Порядок показа перьев на экране. Внутри одного экрана не перетасовывает заново.
function svoyaShowOrder(screen) {
  if (svoyaUi.orderFor === screen && svoyaUi.order && svoyaUi.order.length) return svoyaUi.order;
  var ids = svoyaPrizeIds().slice(), i, j, t;
  for (i = ids.length - 1; i > 0; i--) {
    j = Math.floor(Math.random() * (i + 1));
    t = ids[i];
    ids[i] = ids[j];
    ids[j] = t;
  }
  svoyaUi.order = ids;
  svoyaUi.orderFor = screen;
  return ids;
}
// svoyaPrizeMeta: Название, файл и реплика пера по id.
function svoyaPrizeMeta(id) {
  var map = {
    yurec: { title: "Перо Юрца", file: "game/feather-yurec.jpg", line: "Своё, кривое, с кетчупом на золоте. Почему нет: царь линолеума тоже имеет право на перо." },
    gosha: { title: "Перо Гоши", file: "game/feather-gosha.jpg", line: "Чёрное перо ворона, малахит и рюмка. Гоша каркнул и отдал не сразу." },
    tolik: { title: "Перо Толика", file: "game/feather-tolik.jpg", line: "Стакан без этикетки, янтарь и гильза. Толик клянётся, что перо — это бутылка. Этикетку он уже пропил." },
    shotman: { title: "Перо Шотмана", file: "game/feather.jpg", line: "Жёлтое золото, гранат, янтарь, малахит и осколок фианита. Перо улицы, не телепремия." },
    nlo: { title: "Перо НЛО", file: "game/feather-nlo.jpg", line: "Серебро, зелёный огонёк и тарелка вместо камня. Водку не отдало, перо уронило." },
    sveta: { title: "Перо Светланы", file: "game/feather-sveta.jpg", line: "Розовое золото, гранаты и латунный шуруп с кассы Максидома." },
    zina: { title: "Перо Зинаиды", file: "game/feather-zina.jpg", line: "Медь, цветочки с халата и чешуйка. Бабка стукнула половником и перо осталось." },
    lysy: { title: "Перо Лысого хера", file: "game/feather-lysy.jpg", line: "Седое перо в пыли гипсокартона. Вместо камня — хромовая гайка." },
    tsar: { title: "Царское перо", file: "game/feather-tsar.jpg", line: "Перо всех перьев. Корона из фольги и макарон, алмаз из витрины. Шутка, но в серванте лежит по закону двора." },
    batya: { title: "Перо Бати", file: "game/feather-batya.jpg", line: "Тёмное золото, янтарь и гильза вместо чернильницы. Батя сказал «дебил», но перо не отобрал." }
  };
  return map[id] || map.shotman;
}
// svoyaFeatherIds: Какие перья из списка уже лежат в yurec-svoya-feathers, без чужих id.
function svoyaFeatherIds() {
  var ids = svoyaPrizeIds();
  var raw = svoyaRead("yurec-svoya-feathers", []);
  var out = [], i;
  if (!raw || !raw.length) return out;
  for (i = 0; i < ids.length; i++) if (raw.indexOf(ids[i]) !== -1) out.push(ids[i]);
  return out;
}
// svoyaMaster: Все перья собраны: длина коллекции не меньше списка призов.
function svoyaMaster() { return svoyaFeatherIds().length >= svoyaPrizeIds().length; }
// svoyaRememberFeather: Кладёт новое перо в коллекцию и пересчитывает достижения. Повтор не пишет.
function svoyaRememberFeather(id) {
  var ids = svoyaPrizeIds();
  if (ids.indexOf(id) < 0) return;
  var cur = svoyaFeatherIds();
  if (cur.indexOf(id) !== -1) return;
  cur.push(id);
  svoyaWrite("yurec-svoya-feathers", cur);
  try { evaluateAchievements(); } catch (e) {}
}
// svoyaRollPrize: Случайный id пера из полного списка.
function svoyaRollPrize() {
  var ids = svoyaPrizeIds();
  return ids[Math.floor(Math.random() * ids.length)];
}
// svoyaLesson: Текст урока раунда: порог 5000 и правила табло. Нет номера — пусто.
function svoyaLesson(n) {
  var map = {
    1: {
      title: "Раунд первый",
      lead: "Перо отдаётся только если в самом конце на табло 5000 или больше. Меньше — перо остаётся в серванте, даже если плюс. Порог придуман, чтоб перо не забирали слишком легко. Пять тысяч — нормальная высота, не потолок.",
      lines: [
        "Сейчас три случайные темы. Цены: 100, 200, 300, 400, 500. Расклад строго случайный. Тем и вопросов очень много, следующий заход будет другим. Что выпадет — заранее не узнать.",
        "В клетках спрятаны кот и аукцион. Снаружи обычная цена, подписи нет. Магистр её видит. Кот — чужая тема и двойная цена. Аукцион — сначала ставка, потом вопрос.",
        "Верно — плюс номинал. На аукционе плюс или минус равна ставке. Мимо — минус той же суммы.",
        "Сдаться: мелкая «сдаюсь» в углу. Второй тап подтверждает. Партия сгорает, в книгу рекордов не пишется, пера нет.",
        "Приз — перо, которое выбрал в начале. Его отдают только если после финала счёт 5000 или выше."
      ],
      ok: "Понял, на табло"
    },
    2: {
      title: "Раунд второй",
      lead: "Четыре новые темы. Прошлые в этом заходе не вернутся. Цены: 200, 400, 600, 800, 1000. Расклад снова случайный.",
      lines: [
        "Вопросов гора. Пока колода не кончится, повтор почти не попадается. Что выпадет — не угадать.",
        "Кот и аукцион опять без подписи. Кот крадёт тему и удваивает цену. Аукцион просит ставку до вопроса.",
        "Верно — плюс. Мимо — минус той же суммы.",
        "«Сдаюсь» в углу, второй тап. Сдача сжигает партию: ни рекорда, ни пера.",
        "Перо считают только в самом конце. Сейчас копи счёт. Порог всё тот же: 5000."
      ],
      ok: "Понял, на табло"
    },
    3: {
      title: "Раунд третий",
      lead: "Пять тем. Цены: 300, 600, 900, 1200, 1500. Снова чужие и снова случайно.",
      lines: [
        "Если после этого раунда на счету ноль или минус — финала нет и пера нет.",
        "Если плюс — будет финал. Перо всё равно только если после ответа на финале будет 5000 или больше.",
        "Кот и аукцион спрятаны так же. Верно — плюс, мимо — минус.",
        "Сдаться можно и тут. Второй тап. Партия сгорает, в рекорды не пишется."
      ],
      ok: "Понял, на табло"
    },
    4: {
      title: "Финал",
      lead: "Одна случайная тема. Ставка от нуля до того, что уже на счету. Вопрос один.",
      lines: [
        "Верно — ставка прибавляется. Мимо — ставка вычитается.",
        "Перо, которое выбрал в начале, отдадут только если после ответа на табло 5000 или выше. Иначе сервант молчит, даже если плюс остался.",
        "Сдаться ещё можно. Тогда пера нет и в рекорды не пишут."
      ],
      ok: "Понял, ставлю"
    }
  };
  return map[n] || null;
}
// svoyaAckLesson: Помечает урок пройденным в yurec-svoya-lessons и старый yurec-svoya-lesson.
function svoyaAckLesson(n) {
  var seen = {};
  try { seen = JSON.parse(localStorage.getItem("yurec-svoya-lessons") || "{}") || {}; } catch (e) { seen = {}; }
  if (!seen || typeof seen !== "object") seen = {};
  seen[String(n)] = 1;
  try { localStorage.setItem("yurec-svoya-lessons", JSON.stringify(seen)); } catch (e2) {}
  if (seen["1"] && seen["2"] && seen["3"]) {
    try {
      if (localStorage.getItem("yurec-svoya-lesson") !== "1") {
        localStorage.setItem("yurec-svoya-lesson", "1");
        evaluateAchievements();
      }
    } catch (e3) {}
  }
}
// svoyaGrant: Выдаёт перо, если счёт от 5000 и не было штрафа. Иначе ничего не пишет.
function svoyaGrant(run) {
  if (run.score < 5000 || run.forfeit || run.prize) return;
  var aim = run.aim && run.aim !== "random" ? run.aim : svoyaRollPrize();
  run.prize = aim;
  svoyaRememberFeather(aim);
}
// svoyaSpiceNoise: Короткий шум специи, если звук включён.
function svoyaSpiceNoise(kind) {
  if (!showSound()) return;
  try {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    var ctx = new AC();
    var notes = kind === "cat" ? [520, 340, 760] : [140, 90];
    var i;
    for (i = 0; i < notes.length; i++) {
      (function (freq, n) {
        var o = ctx.createOscillator();
        var g = ctx.createGain();
        o.type = kind === "cat" ? "triangle" : "square";
        o.frequency.value = freq;
        g.gain.value = 0.06;
        o.connect(g); g.connect(ctx.destination);
        var t = ctx.currentTime + n * 0.22;
        o.start(t); o.stop(t + 0.18);
      })(notes[i], i);
    }
    window.setTimeout(function () { try { ctx.close(); } catch (e) {} }, 1200);
  } catch (e2) {}
}
// svoyaLast: Номер последнего раунда партии. Версия 4 короче.
function svoyaLast(run) {
  if (!run) return 3;
  return run.last || (run.v === 4 ? 2 : 3);
}
// svoyaCellById: Клетка текущего раунда по id вопроса.
function svoyaCellById(run, qid) {
  var round = svoyaCur(run), i;
  if (!round || !qid) return null;
  for (i = 0; i < round.cells.length; i++) if (round.cells[i].qid === qid) return round.cells[i];
  return null;
}
// svoyaForfeit: Сдаться: партия ended и forfeit, без пера.
function svoyaForfeit() {
  var run = svoyaRun();
  if (!run || run.ended) return run;
  run.forfeit = true;
  run.ended = true;
  run.skippedFinal = true;
  run.story = "Юрец встал посреди табло и сказал: сдаюсь. Перо осталось в серванте. В книгу рекордов этот стыд не пишут.";
  svoyaWrite("yurec-svoya-run", run);
  svoyaUi.give = false;
  svoyaUi.fx = false;
  svoyaUi.screen = "fin";
  return run;
}
// svoyaDeal: Новая партия: три раунда, учёт уже сыгранных вопросов в yurec-svoya-used.
function svoyaDeal(aim) {
  var usedList = svoyaRead("yurec-svoya-used", []) || [];
  var used = {}, i;
  for (i = 0; i < usedList.length; i++) used[usedList[i]] = 1;
  var bag = usedList.slice();
  var r1 = svoyaDealRound(1, [], used, bag);
  svoyaWrite("yurec-svoya-used", bag.slice(-10000));
  var run = { v: 3, last: 3, round: 1, score: 0, right: 0, wrong: 0, started: Date.now(), usedCats: r1.cats.slice(), rounds: [r1], final: null, aim: aim || "random", note: "" };
  svoyaWrite("yurec-svoya-run", run);
  return run;
}
// svoyaStory: Реплика финала: из победных или проигрышных, по соли.
function svoyaStory(score, salt) {
  var pack = score > 0 ? svoyaStoriesWin : svoyaStoriesLose;
  return pack[Math.abs(salt) % pack.length];
}
// svoyaAdvance: Закрывает раунд и открывает следующий. На последнем ставит финал и историю.
function svoyaAdvance() {
  var run = svoyaRun();
  if (!run) return null;
  var cur = svoyaCur(run), i;
  if (!cur) return run;
  for (i = 0; i < cur.cells.length; i++) if (!cur.cells[i].done) return run;
  var last = svoyaLast(run);
  if (run.round === last) {
    if (run.score <= 0) {
      run.skippedFinal = true; run.ended = true; run.story = svoyaStory(run.score, run.started + run.score);
      svoyaWrite("yurec-svoya-run", run); return run;
    }
    var usedList = svoyaRead("yurec-svoya-used", []) || [];
    var used = {}; for (i = 0; i < usedList.length; i++) used[usedList[i]] = 1;
    var bag = usedList.slice();
    var pack = svoyaPack(), all = [], left = [];
    for (i = 0; i < (pack.categories || []).length; i++) all.push(pack.categories[i].id);
    for (i = 0; i < all.length; i++) if (run.usedCats.indexOf(all[i]) < 0) left.push(all[i]);
    var cat = (left.length ? svoyaShuffle(left) : svoyaShuffle(all))[0];
    run.final = { cat: cat, qid: svoyaPickQ(cat, 5, used, bag), bet: 0, ord: svoyaOrd() };
    run.round = 4;
    svoyaWrite("yurec-svoya-used", bag.slice(-10000));
    svoyaWrite("yurec-svoya-run", run);
    return run;
  }
  if (run.round < last) {
    usedList = svoyaRead("yurec-svoya-used", []) || [];
    used = {}; for (i = 0; i < usedList.length; i++) used[usedList[i]] = 1;
    bag = usedList.slice();
    var next = run.v === 4 ? svoyaDealShow(run.round + 1, run.usedCats, used, bag) : svoyaDealRound(run.round + 1, run.usedCats, used, bag);
    run.rounds.push(next);
    run.usedCats = run.usedCats.concat(next.cats);
    run.round += 1;
    svoyaWrite("yurec-svoya-used", bag.slice(-10000));
    svoyaWrite("yurec-svoya-run", run);
  }
  return run;
}
// svoyaAnswer: Принимает ответ: очки, клетка, перо на финале. Кривой id — null.
function svoyaAnswer(qid, pick) {
  var run = svoyaRun();
  var q = svoyaQ(qid);
  if (!run || !q) return null;
  var i, cell, ok, delta;
  if (run.round === 4 && run.final && run.final.qid === qid) {
    if (run.final.done) return { run: run, q: q, correct: false };
    ok = pick === q.ok;
    var bet = Math.max(0, Math.min(run.final.bet, Math.max(0, run.score)));
    delta = ok ? bet : -bet;
    run.final.done = true; run.final.ok = ok; run.score += delta;
    if (ok) run.right += 1; else run.wrong += 1;
    run.ended = true; run.story = svoyaStory(run.score, run.started + run.score);
    svoyaGrant(run);
    svoyaWrite("yurec-svoya-run", run);
    return { run: run, q: q, correct: ok };
  }
  var round = svoyaCur(run);
  if (!round) return { run: run, q: q, correct: false };
  for (i = 0; i < round.cells.length; i++) if (round.cells[i].qid === qid) cell = round.cells[i];
  if (!cell || cell.done) return { run: run, q: q, correct: false };
  ok = pick === q.ok;
  cell.done = true; cell.ok = ok;
  var stake = cell.kind === "auc" ? (cell.bet != null ? cell.bet : cell.v) : cell.v;
  delta = ok ? stake : -stake;
  run.score += delta;
  if (ok) run.right += 1; else run.wrong += 1;
  var allOk = true, j;
  for (j = 0; j < round.cells.length; j++) if (!round.cells[j].done || !round.cells[j].ok) allOk = false;
  if (allOk && !round.x2) {
    round.x2 = true;
    run.score *= 2;
    run.note = "Чистый раунд. Баланс удвоен.";
  }
  svoyaWrite("yurec-svoya-run", run);
  return { run: run, q: q, correct: ok };
}
// svoyaBeep: Писк верно или мимо, если звук включён.
function svoyaBeep(ok) {
  if (!showSound()) return;
  try {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    var ctx = new AC();
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = "square"; o.frequency.value = ok ? 880 : 180; g.gain.value = 0.05;
    o.connect(g); g.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + (ok ? 0.09 : 0.16));
    window.setTimeout(function () { try { ctx.close(); } catch (e) {} }, 200);
  } catch (e2) {}
}
// svoyaCatTitle: Название темы по id. Нет в пакете — отдаёт сам id.
function svoyaCatTitle(id) {
  var cats = svoyaPack().categories || [], i;
  for (i = 0; i < cats.length; i++) if (cats[i].id === id) return cats[i].title;
  return id;
}
// svoyaRoundOpen: В раунде ещё есть неотвеченная клетка.
function svoyaRoundOpen(run) {
  var cur = svoyaCur(run), i;
  if (!cur) return false;
  for (i = 0; i < cur.cells.length; i++) if (!cur.cells[i].done) return true;
  return false;
}
// svoyaBeginIntro: Показывает заставку и сам переключает экран, когда таймер выйдет.
function svoyaBeginIntro() {
  svoyaUi.screen = "intro";
  if (svoyaUi.introTimer) window.clearTimeout(svoyaUi.introTimer);
  paint();
  svoyaUi.introTimer = window.setTimeout(function () {
    svoyaUi.introTimer = 0;
    if (svoyaUi.screen !== "intro") return;
    var h = "";
    try { h = location.hash || ""; } catch (e) { h = ""; }
    if (h.indexOf("/game/svoya") < 0) return;
    svoyaUi.screen = "aim";
    paint();
  }, 4000);
}
// renderSvoya: Весь экран своей игры по svoyaUi.screen: хаб, табло, вопрос, финал, перья.
function renderSvoya() {
  var pack = svoyaPack();
  var run = svoyaRun();
  var html = '<a class="back svoya-back" href="#/game">← Игры</a><div class="svoya-page' + (svoyaMaster() ? " is-master" : "") + '">';
  var s = svoyaUi.screen, i;
  if (!pack.questions || !pack.questions.length) {
    html += '<div class="svoya-hub"><p class="svoya-pitch">Колода грузится…</p></div></div>';
    return shell(html, "game", null, { hideDock: true });
  }
  if (s === "intro") {
    var gm = svoyaMaster();
    html += '<div class="svoya-intro" role="status"><img src="' + (gm ? "game/svoya-gm.jpg?v=1.124" : "game/svoya-player.jpg?v=1.124") + '" alt="" />' +
      "<p>" + (gm ? "Гроссмейстер Шотмана выходит к табло." : "Юрец готовится сыграть в свою игру.") + "</p></div>";
  } else if (s === "hub") {
    html += '<div class="svoya-hub"><button type="button" class="svoya-cover" id="svoya-zoom"><img src="game/svoya.jpg" alt="" /></button>' +
      '<p class="svoya-kicker">Игры двора</p><h2>Юрца игра</h2>' +
      '<p class="svoya-blurb">Своя игра Шотмана. Три раунда, финал, перо выбираешь сам. Забрать его можно только от 5000. Все десять — и ты магистр.</p>' +
      '<p class="svoya-scoreline">рекорд ' + svoyaBest() + " · партий " + svoyaPlays() + "</p>";
    if (svoyaOpen(run)) html += '<button type="button" class="svoya-btn gold" id="svoya-cont">Продолжить</button>';
    else if (svoyaDone(run)) html += '<button type="button" class="svoya-btn gold" id="svoya-fin">Итог партии</button>';
    if (svoyaOpen(run) || svoyaDone(run)) html += '<button type="button" class="svoya-btn hero" id="svoya-new">' + (svoyaUi.anew ? "Точно сначала? Партия сгорит" : "Начать заново") + "</button>";
    else html += '<button type="button" class="svoya-btn gold" id="svoya-play">Играть</button>';
    html += '<div class="av-help-rule" role="separator"><span>Помощь</span></div>' +
      '<button type="button" class="svoya-btn learn" id="svoya-learn">Обучение</button>' +
      (learnOffId("svoya") ? "" : '<button type="button" class="svoya-btn off" id="svoya-rules">Правила</button>') +
      '<button type="button" class="svoya-btn tg" id="svoya-hall">Таблица рекордов</button>' +
      '<button type="button" class="svoya-btn gold" id="svoya-fame">Зал славы</button>' +
      '<div class="av-help-rule" role="separator"><span>служебный вход</span></div>' +
      '<button type="button" class="svoya-btn tg" id="svoya-cheat-open">Чит-код</button>' +
      (svoyaUi.cheatOpen
        ? '<form class="svoya-cheat" id="svoya-cheat"><input class="av-cheat-in" id="svoya-cheat-in" placeholder="код" autocomplete="off" /><button type="submit" class="svoya-btn tg">Ввести</button></form>'
        : "") +
      (svoyaUi.cheatMsg ? '<p class="svoya-pitch">' + esc(svoyaUi.cheatMsg) + "</p>" : "") +
      '<button type="button" class="svoya-btn danger" id="svoya-wipe">' + (svoyaUi.wipe ? "Точно? Статистика и все перья сгорят" : "Сбросить статистику и перья") + "</button></div>";
  } else if (s === "board" && run && run.round <= 3) {
    var round = svoyaCur(run), doneN = 0, vals = (round && round.values) || [100, 200, 300, 400, 500];
    if (round) for (i = 0; i < round.cells.length; i++) if (round.cells[i].done) doneN++;
    html += '<div class="svoya-play"><div class="svoya-top"><p class="svoya-kicker">Раунд ' + run.round + " из " + svoyaLast(run) + " · счёт " + run.score + '</p><p class="svoya-mini">' + doneN + " / " + (round ? round.cells.length : 0) + " · верно " + run.right + " · мимо " + run.wrong + "</p></div><div class=\"svoya-grid\"" + (round ? ' data-cols="' + round.cats.length + '"' : "") + ">";
    var c, t, cell, k, face, cls;
    if (round) for (c = 0; c < round.cats.length; c++) {
      html += '<div class="svoya-col"><div class="svoya-cat">' + esc(svoyaCatTitle(round.cats[c])) + "</div>";
      for (t = 0; t < vals.length; t++) {
        cell = null;
        for (k = 0; k < round.cells.length; k++) {
          var rowAt = round.cells[k].row != null ? round.cells[k].row : round.cells[k].t - 1;
          if (round.cells[k].cat === round.cats[c] && rowAt === t) cell = round.cells[k];
        }
        if (!cell) continue;
        var master = svoyaMaster();
        face = cell.done ? (cell.ok ? "✓" : "✗") : (master && cell.kind === "cat" ? "кот" : (master && cell.kind === "auc" ? "аук" : vals[t]));
        cls = "svoya-cell" + (cell.done ? (cell.ok ? " ok" : " bad") : "") + (!cell.done && master && cell.kind === "cat" ? " cat" : "") + (!cell.done && master && cell.kind === "auc" ? " auc" : "");
        html += '<button type="button" class="' + cls + '" data-svoya-q="' + esc(cell.qid) + '"' + (cell.done ? " disabled" : "") + ">" + face + "</button>";
      }
      html += "</div>";
    }
    html += '</div><button type="button" class="svoya-give" id="svoya-give">' + (svoyaUi.give ? "Точно сдаться?" : "сдаюсь") + "</button></div>";
  } else if (s === "gap" && run) {
    html += '<div class="svoya-hub"><p class="svoya-kicker">Раунд ' + Math.min(run.round, svoyaLast(run)) + " сыгран</p><h2>" + run.score + "</h2>" +
      '<p class="svoya-blurb">верно ' + run.right + " · мимо " + run.wrong + "</p>" +
      (run.note ? '<p class="svoya-pitch">' + esc(run.note) + "</p>" : "");
    if (run.round >= svoyaLast(run) && run.score <= 0) html += '<p class="svoya-pitch">Ноль или минус. Финала не будет, перо останется в серванте.</p>';
    else if (run.round >= svoyaLast(run)) html += '<p class="svoya-pitch">Финал. Одна тема, одна ставка. Перо только если после ответа будет 5000 или больше.</p>';
    else html += '<p class="svoya-pitch">Дальше темы новые. Где кот и аукцион — узнаешь, когда вскроешь.</p>';
    html += '<button type="button" class="svoya-btn gold" id="svoya-nextround">' + (run.round >= svoyaLast(run) ? (run.score <= 0 ? "К итогу" : "На финал") : "Следующий раунд") + "</button>" +
      '<button type="button" class="svoya-give" id="svoya-give">' + (svoyaUi.give ? "Точно сдаться?" : "сдаюсь") + "</button></div>";
  } else if (s === "bet" && run && run.final) {
    html += '<div class="svoya-hub"><p class="svoya-kicker">Финал · счёт ' + run.score + "</p><h2>" + esc(svoyaCatTitle(run.final.cat)) + "</h2>" +
      '<p class="svoya-pitch">Тема открыта. Ставка — не больше баланса.</p><div class="svoya-name">' +
      '<input id="svoya-bet" type="number" min="0" max="' + Math.max(0, run.score) + '" value="' + (svoyaUi.bet || 0) + '" />' +
      '<button type="button" class="svoya-btn" id="svoya-allin">Ва-банк ' + Math.max(0, run.score) + "</button>" +
      '<button type="button" class="svoya-btn gold" id="svoya-go">Поставить и смотреть вопрос</button></div>' +
      '<button type="button" class="svoya-give" id="svoya-give">' + (svoyaUi.give ? "Точно сдаться?" : "сдаюсь") + "</button></div>";
  } else if (s === "auc" && run) {
    var auc = svoyaCellById(run, svoyaUi.qid);
    if (auc) {
      var aucMax = Math.max(auc.v, run.score);
      html += '<div class="svoya-hub"><p class="svoya-kicker">Аукцион · счёт ' + run.score + "</p><h2>" + esc(svoyaCatTitle(auc.cat)) + "</h2>" +
        '<p class="svoya-pitch">Номинал ' + auc.v + ". Ставь от него и до " + aucMax + ". Вопрос ещё закрыт.</p><div class=\"svoya-name\">" +
        '<input id="svoya-auc" type="number" min="' + auc.v + '" max="' + aucMax + '" value="' + (svoyaUi.bet || auc.v) + '" />' +
        '<button type="button" class="svoya-btn" id="svoya-auc-all">Ва-банк ' + aucMax + "</button>" +
        '<button type="button" class="svoya-btn gold" id="svoya-auc-go">Поставить и вскрыть</button></div>' +
        '<button type="button" class="svoya-give" id="svoya-give">' + (svoyaUi.give ? "Точно сдаться?" : "сдаюсь") + "</button></div>";
    }
  } else if (s === "q") {
    var q = svoyaQ(svoyaUi.qid);
    if (q) {
      var cellv = "", bark = "", theme = q.cat, open = null;
      if (run && run.round === 4 && run.final) cellv = " · ставка " + run.final.bet;
      else if (run) {
        open = svoyaCellById(run, q.id);
        if (open) {
          theme = open.stolen || q.cat;
          bark = open.bark || "";
          cellv = open.kind === "auc" ? (" · ставка " + (open.bet != null ? open.bet : open.v)) : (" · " + open.v);
        }
      }
      html += '<div class="svoya-q"><p class="svoya-kicker">' + esc(svoyaCatTitle(theme)) + cellv + "</p>" +
        (bark ? '<p class="svoya-bark">' + esc(bark) + "</p>" : "") +
        '<p class="svoya-ask">' + esc(q.q) + '</p><div class="svoya-answers">';
      var ord = [0, 1, 2, 3], oi, ai;
      if (run && run.round === 4 && run.final && run.final.ord) ord = run.final.ord;
      else if (open && open.ord) ord = open.ord;
      for (oi = 0; oi < ord.length; oi++) {
        ai = ord[oi];
        if (ai == null || !q.a[ai]) continue;
        var show = svoyaUi.picked != null;
        html += '<button type="button" class="svoya-ans' + (show && ai === q.ok ? " ok" : "") + (show && ai === svoyaUi.picked && ai !== q.ok ? " bad" : "") + '" data-svoya-a="' + ai + '"' + (show ? " disabled" : "") + ">" + esc(q.a[ai]) + "</button>";
      }
      html += "</div>";
      if (svoyaUi.picked != null) html += '<button type="button" class="svoya-btn gold" id="svoya-next">Дальше</button>';
      else html += '<button type="button" class="svoya-give" id="svoya-give">' + (svoyaUi.give ? "Точно сдаться?" : "сдаюсь") + "</button>";
      html += "</div>";
    }
  } else if (s === "fin" && run) {
    var prizeMeta = run.score >= 5000 && !run.forfeit && run.prize ? svoyaPrizeMeta(run.prize) : null;
    var prize = prizeMeta ? '<button type="button" class="svoya-prize" id="svoya-feather"><img src="' + prizeMeta.file + '" alt="' + esc(prizeMeta.title) + '" /></button>' : "";
    var cap = run.forfeit ? "Сдался" : (run.score >= 5000 ? "Плюс двора" : (run.score > 0 ? "Мало для пера" : "Минус двора"));
    var head = run.forfeit ? "Поражение" : String(run.score);
    var line = run.forfeit ? "розыгрыш закрыт · в книгу рекордов не пишется" : ("верно " + run.right + " · мимо " + run.wrong + (run.skippedFinal ? " · финал не дали" : ""));
    var feather = prizeMeta
      ? '<p class="svoya-pitch">' + esc(prizeMeta.title) + ". " + esc(prizeMeta.line) + "</p>"
      : (run.forfeit ? "" : (run.score > 0
        ? '<p class="svoya-pitch">Плюс есть, пера нет. Порог — 5000. Меньше Юрец не отдаёт: иначе перо забирали слишком легко.</p>'
        : '<p class="svoya-pitch">Перо осталось в серванте. Ноль или минус — и порог в пять тысяч не взят.</p>'));
    html += '<div class="svoya-hub"><p class="svoya-kicker">' + cap + "</p><h2>" + head + "</h2>" + prize +
      '<p class="svoya-blurb">' + line + "</p>" + feather +
      '<p class="svoya-pitch">' + esc(run.story || "") + "</p>";
    var hall = svoyaHall();
    var fits = !run.forfeit && (hall.length < 10 ? true : run.score > (hall[hall.length - 1].score || -999999));
    if (fits && !svoyaUi.named) {
      html += '<form class="svoya-name" id="svoya-name"><p class="svoya-pitch">Ты влез в таблицу. Как подписать стыд?</p>' +
        '<input id="svoya-nick" maxlength="16" placeholder="Юрец" value="' + esc(svoyaUi.name) + '" />' +
        '<button type="submit" class="svoya-btn gold">Вписать</button></form>';
    } else if (run.forfeit) html += '<button type="button" class="svoya-btn gold" id="svoya-tohub">На хаб</button>';
    else html += '<button type="button" class="svoya-btn gold" id="svoya-tohall">К таблице</button>';
    html += '<button type="button" class="svoya-btn" id="svoya-again">Ещё круг</button></div>';
  } else if (s === "hall") {
    hall = svoyaHall();
    html += '<div class="svoya-hub"><p class="svoya-kicker">Стыд двора</p><h2>Таблица</h2>';
    if (hall.length) {
      html += '<ol class="svoya-hall">';
      for (i = 0; i < hall.length; i++) html += "<li><span>" + (i + 1) + ". " + esc(hall[i].name) + "</span><b>" + hall[i].score + "</b></li>";
      html += "</ol>";
    } else html += '<p class="svoya-pitch">Пока пусто. Первый, кто доиграет, станет царём сетки.</p>';
    html += '<button type="button" class="svoya-btn gold" id="svoya-back">Назад</button></div>';
  } else if (s === "learn") {
    var doneL = learnDoneId("svoya");
    var offL = learnOffId("svoya");
    html += '<div class="svoya-hub"><p class="svoya-kicker">Урок</p><h2>Обучение</h2>' +
      '<p class="svoya-pitch">Подсказки и «Как играть» можно выключить. Кнопка живая только после того, как урок пройден до конца хотя бы один раз.</p>' +
      (offL ? '<p class="svoya-pitch">Сейчас выключено. Инструкции не лезут.</p>' : "") +
      (doneL
        ? '<button type="button" class="svoya-btn learn" id="svoya-learn-go">' + (offL ? "Включить обучение" : "Выключить обучение") + "</button>"
        : '<p class="svoya-pitch">Сначала пройди уроки на табло. Пока они не закрыты, выключить нельзя.</p>') +
      '<button type="button" class="svoya-btn gold" id="svoya-back">Назад</button></div>';
  } else if (s === "rules") {
    html += '<div class="svoya-hub"><p class="svoya-kicker">Регламент</p><h2>Правила</h2>' +
      '<p class="svoya-pitch">Перо. Только если после финала на табло 5000 или выше. Плюс меньше порога перо не отдаёт.</p>' +
      '<p class="svoya-pitch">Раунд 1. Три случайные темы, пять цен: 100, 200, 300, 400, 500. Расклад строго случайный.</p>' +
      '<p class="svoya-pitch">Раунд 2. Четыре новые темы. 200, 400, 600, 800, 1000.</p>' +
      '<p class="svoya-pitch">Раунд 3. Пять тем. 300, 600, 900, 1200, 1500.</p>' +
      '<p class="svoya-pitch">Кот в мешке не подписан. Чужая тема, удвоенная цена. За раунд от одного до трёх.</p>' +
      '<p class="svoya-pitch">Аукцион тоже не подписан. Ставка не меньше номинала. Если счёт меньше — играешь ровно номинал. За раунд от одного до трёх.</p>' +
      '<p class="svoya-pitch">После третьего раунда, если очков 0 или меньше — финала нет и пера нет.</p>' +
      '<p class="svoya-pitch">Финал. Одна тема, ставка от нуля до баланса, один вопрос.</p>' +
      '<p class="svoya-pitch">Сдаюсь — мелкая подпись в углу. Второй тап подтверждает. В таблицу не пишется, пера нет.</p>' +
      '<p class="svoya-pitch">Доиграл и набрал 5000 или больше — получаешь перо, которое выбрал в начале. Все десять в зале славы — ты магистр.</p>' +
      '<p class="svoya-pitch">Меньше 5000, ноль, минус или сдача — перья остаются в серванте.</p>' +
      '<button type="button" class="svoya-btn gold" id="svoya-back">Назад</button></div>';
  } else if (s === "aim") {
    var ids = svoyaShowOrder("aim"), ai;
    html += '<div class="svoya-hub"><p class="svoya-kicker">Сервант</p><h2>За какое перо сегодня</h2>' +
      '<p class="svoya-pitch">Десять перьев вперемешку или случайное. Отдадут именно его, но только если в конце 5000 или больше.</p>';
    for (ai = 0; ai < ids.length; ai++) {
      var meta = svoyaPrizeMeta(ids[ai]);
      html += '<button type="button" class="svoya-aim" data-svoya-aim="' + ids[ai] + '"><img src="' + meta.file + '" alt="" /><span>' + esc(meta.title) + "</span></button>";
    }
    html += '<button type="button" class="svoya-btn gold" data-svoya-aim="random">Рандом</button>' +
      '<button type="button" class="svoya-btn" id="svoya-back">Назад</button></div>';
  } else if (s === "fame") {
    var got = svoyaFeatherIds(), fi, on;
    html += '<div class="svoya-hub"><p class="svoya-kicker">' + (svoyaMaster() ? "Магистр" : "Сервант") + "</p><h2>Зал славы</h2>" +
      '<p class="svoya-pitch">' + (svoyaMaster()
        ? "Все перья твои. Кот и аукцион подписаны, форма золотая."
        : "Тёмные ещё в серванте. Собери все десять — и клетки кота с аукционом перестанут прятаться.") + "</p><div class=\"svoya-fame-grid\">";
    ids = svoyaShowOrder("fame");
    for (fi = 0; fi < ids.length; fi++) {
      meta = svoyaPrizeMeta(ids[fi]);
      on = got.indexOf(ids[fi]) !== -1;
      html += '<button type="button" class="svoya-fame' + (on ? "" : " is-dim") + '"' + (on ? ' data-fame-id="' + ids[fi] + '"' : " disabled") + "><img src=\"" + meta.file + '" alt="" /><span>' + esc(on ? meta.title : "ещё в серванте") + "</span></button>";
    }
    html += "</div>";
    html += '<button type="button" class="svoya-btn gold" id="svoya-back">Назад</button></div>';
    if (svoyaUi.fameRead && got.indexOf(svoyaUi.fameRead) !== -1) {
      var readMeta = svoyaPrizeMeta(svoyaUi.fameRead);
      html += '<div class="svoya-fame-pop" id="svoya-fame-pop" role="dialog"><div class="svoya-fame-read"><img src="' + readMeta.file + '" alt="" /><h3>' + esc(readMeta.title) + "</h3><p>" + esc(readMeta.line) + '</p><button type="button" class="svoya-btn gold" id="svoya-fame-close">Закрыть</button></div></div>';
    }
  }
  if (svoyaUi.spice) {
    html += '<div class="svoya-spice ' + svoyaUi.spice + '" role="status"><b>' +
      (svoyaUi.spice === "cat" ? "Кот в мешке" : "Аукцион") + "</b><span>" +
      (svoyaUi.spice === "cat" ? "Тема чужая. Цена двойная." : "Ставка от номинала. Вопрос ещё закрыт.") + "</span></div>";
  }
  var lessonKey = run && (s === "board" || s === "bet") ? (run.started + ":" + run.round) : "";
  if (lessonKey && svoyaUi.lessonKey !== lessonKey && !learnOffId("svoya")) {
    var les = svoyaLesson(run.round), li;
    if (les) {
      html += '<div class="svoya-lesson" role="dialog"><div class="svoya-lesson-card"><h3>' + esc(les.title) + '</h3><p class="svoya-lesson-lead">' + esc(les.lead) + "</p>";
      for (li = 0; li < les.lines.length; li++) html += "<p>" + esc(les.lines[li]) + "</p>";
      html += '<button type="button" class="svoya-btn gold" id="svoya-lesson-ok">' + esc(les.ok) + "</button></div></div>";
    }
  }
  html += "</div>";
  return shell(html, "game", null, { hideDock: true });
}
// svoyaBump: Плюс одна партия в yurec-svoya-plays и пересчёт достижений.
function svoyaBump() {
  try { localStorage.setItem("yurec-svoya-plays", String(svoyaPlays() + 1)); } catch (e) {}
  try { evaluateAchievements(); } catch (e2) {}
}
// bindSvoya: Клики своей игры: старт, клетка, ответ, сдача, перья. Пакет догружает svoyaEnsure.
function bindSvoya() {
  if (!svoyaPack().questions || !svoyaPack().questions.length) {
    svoyaEnsure(function () { paint(); });
    return;
  }
  if (svoyaUi.screen === "fin" && !svoyaUi.fx) {
    var run0 = svoyaRun();
    if (run0 && run0.ended) {
      svoyaUi.fx = true;
      if (run0.forfeit || run0.score <= 0) burstRain(); else burstFireworks();
    }
  }
  on($("#svoya-zoom"), "click", function () { openZoom("game/svoya.jpg"); });
  on($("#svoya-play"), "click", function () { svoyaBeginIntro(); });
  on($("#svoya-cont"), "click", function () {
    var run = svoyaRun();
    if (!run) { svoyaUi.screen = "hub"; paint(); return; }
    if (run.ended) svoyaUi.screen = "fin";
    else if (run.round === 4 && run.final && !run.final.done) { svoyaUi.bet = run.final.bet; svoyaUi.screen = "bet"; }
    else if (svoyaRoundOpen(run)) svoyaUi.screen = "board";
    else svoyaUi.screen = "gap";
    paint();
  });
  on($("#svoya-fin"), "click", function () { svoyaUi.screen = "fin"; paint(); });
  on($("#svoya-new"), "click", function () {
    if (!svoyaUi.anew) { svoyaUi.anew = true; paint(); return; }
    svoyaUi.anew = false;
    svoyaUi.screen = "aim";
    paint();
  });
  on($("#svoya-hall"), "click", function () { svoyaUi.screen = "hall"; paint(); });
  on($("#svoya-fame"), "click", function () { svoyaUi.fameRead = ""; svoyaUi.screen = "fame"; paint(); });
  var aims = document.querySelectorAll("[data-svoya-aim]");
  var ai;
  for (ai = 0; ai < aims.length; ai++) {
    aims[ai].addEventListener("click", function () {
      var aim = this.getAttribute("data-svoya-aim") || "random";
      svoyaUi = { screen: "board", qid: null, picked: null, name: "", wipe: false, anew: false, named: false, bet: 0, fx: false, fameRead: "" };
      svoyaDeal(aim);
      paint();
    });
  }
  var fames = document.querySelectorAll("[data-fame-id]");
  for (ai = 0; ai < fames.length; ai++) {
    fames[ai].addEventListener("click", function () {
      svoyaUi.fameRead = this.getAttribute("data-fame-id") || "";
      paint();
    });
  }
  on($("#svoya-fame-pop"), "click", function (e) {
    var t = e && e.target;
    if (!t) return;
    if (t.id === "svoya-fame-pop" || t.id === "svoya-fame-close") {
      svoyaUi.fameRead = "";
      paint();
    }
  });
  on($("#svoya-rules"), "click", function () { svoyaUi.screen = "rules"; paint(); });
  on($("#svoya-learn"), "click", function () { svoyaUi.screen = "learn"; paint(); });
  on($("#svoya-learn-go"), "click", function () { learnSetId("svoya", !learnOffId("svoya")); paint(); });
  on($("#svoya-wipe"), "click", function () {
    if (!svoyaUi.wipe) { svoyaUi.wipe = true; paint(); return; }
    try {
      localStorage.removeItem("yurec-svoya-run");
      localStorage.removeItem("yurec-svoya-used");
      localStorage.removeItem("yurec-svoya-hall");
      localStorage.removeItem("yurec-svoya-plays");
      localStorage.removeItem("yurec-svoya-feathers");
    } catch (e) {}
    svoyaUi.wipe = false;
    burstRain();
    paint();
  });
  on($("#svoya-cheat-open"), "click", function () {
    svoyaUi.cheatOpen = !svoyaUi.cheatOpen;
    paint();
  });
  on($("#svoya-cheat"), "submit", function (e) {
    e.preventDefault();
    var inp = document.getElementById("svoya-cheat-in");
    var v = String(inp && inp.value || "").replace(/^\s+|\s+$/g, "").toLowerCase().replace(/ё/g, "е");
    if (window.YurecGate && window.YurecGate.cheat(v)) {
      try {
        localStorage.setItem("yurec-svoya-feathers", JSON.stringify(["yurec", "gosha", "tolik", "shotman", "nlo", "sveta", "zina", "lysy", "tsar", "batya"]));
      } catch (err) {}
      svoyaUi.cheatMsg = "Все перья открыты. Зал славы больше не тёмный.";
      try { burstMatrix(); } catch (eM) {}
    } else svoyaUi.cheatMsg = "Двор не узнал слово.";
    paint();
  });
  on($("#svoya-back"), "click", function () { svoyaUi.screen = "hub"; paint(); });
  on($("#svoya-tohall"), "click", function () { svoyaWrite("yurec-svoya-run", null); svoyaUi.screen = "hall"; paint(); });
  on($("#svoya-tohub"), "click", function () { svoyaWrite("yurec-svoya-run", null); svoyaUi.screen = "hub"; paint(); });
  on($("#svoya-feather"), "click", function () {
    var run = svoyaRun();
    var meta = run && run.prize ? svoyaPrizeMeta(run.prize) : null;
    openZoom(meta ? meta.file : "game/feather.jpg");
  });
  on($("#svoya-lesson-ok"), "click", function () {
    var run = svoyaRun();
    if (!run) return;
    svoyaUi.lessonKey = run.started + ":" + run.round;
    svoyaAckLesson(run.round);
    paint();
  });
  on($("#svoya-give"), "click", function () {
    if (!svoyaUi.give) { svoyaUi.give = true; paint(); return; }
    svoyaForfeit();
    paint();
  });
  on($("#svoya-auc-all"), "click", function () {
    var run = svoyaRun();
    var cell = svoyaCellById(run, svoyaUi.qid);
    svoyaUi.bet = cell ? Math.max(cell.v, run ? run.score : 0) : 0;
    paint();
  });
  on($("#svoya-auc-go"), "click", function () {
    var run = svoyaRun();
    var cell = svoyaCellById(run, svoyaUi.qid);
    if (!run || !cell) return;
    var n = Number(($("#svoya-auc") && $("#svoya-auc").value) || svoyaUi.bet || cell.v);
    var ceil = Math.max(cell.v, run.score);
    cell.bet = Math.max(cell.v, Math.min(ceil, Math.floor(n) || cell.v));
    svoyaWrite("yurec-svoya-run", run);
    svoyaUi.picked = null;
    svoyaUi.give = false;
    svoyaUi.screen = "q";
    paint();
  });
  on($("#svoya-again"), "click", function () { svoyaUi.screen = "aim"; paint(); });
  on($("#svoya-nextround"), "click", function () {
    var next = svoyaAdvance();
    svoyaUi.give = false;
    if (next && next.ended) { if (!next.forfeit) svoyaBump(); svoyaUi.screen = "fin"; }
    else if (next && next.round === 4) { svoyaUi.bet = 0; svoyaUi.screen = "bet"; }
    else svoyaUi.screen = "board";
    paint();
  });
  on($("#svoya-allin"), "click", function () {
    var run = svoyaRun();
    svoyaUi.bet = run ? Math.max(0, run.score) : 0;
    paint();
  });
  on($("#svoya-go"), "click", function () {
    var run = svoyaRun();
    if (!run || !run.final) return;
    var n = Number(($("#svoya-bet") && $("#svoya-bet").value) || svoyaUi.bet || 0);
    run.final.bet = Math.max(0, Math.min(Math.max(0, run.score), Math.floor(n) || 0));
    svoyaWrite("yurec-svoya-run", run);
    svoyaUi.qid = run.final.qid; svoyaUi.picked = null; svoyaUi.screen = "q";
    paint();
  });
  on($("#svoya-name"), "submit", function (e) {
    e.preventDefault();
    var nick = (($("#svoya-nick") && $("#svoya-nick").value) || "Юрец").replace(/^\s+|\s+$/g, "").slice(0, 16) || "Юрец";
    var run = svoyaRun();
    var hall = svoyaHall();
    hall.push({ name: nick, score: run ? run.score : 0, at: Date.now() });
    hall.sort(function (a, b) { return (b.score - a.score) || (a.at - b.at); });
    svoyaWrite("yurec-svoya-hall", hall.slice(0, 10));
    svoyaWrite("yurec-svoya-run", null);
    svoyaUi.named = true; svoyaUi.screen = "hall";
    paint();
  });
  on($("#svoya-next"), "click", function () {
    svoyaUi.qid = null; svoyaUi.picked = null; svoyaUi.give = false;
    var run = svoyaRun();
    if (run && run.ended) { if (!run.forfeit) svoyaBump(); svoyaUi.screen = "fin"; }
    else if (run && !svoyaRoundOpen(run)) svoyaUi.screen = "gap";
    else svoyaUi.screen = "board";
    paint();
  });
  var cells = document.querySelectorAll("[data-svoya-q]");
  var i;
  for (i = 0; i < cells.length; i++) {
    cells[i].addEventListener("click", function () {
      var id = this.getAttribute("data-svoya-q");
      var run = svoyaRun();
      var cell = svoyaCellById(run, id);
      svoyaUi.qid = id;
      svoyaUi.picked = null;
      svoyaUi.give = false;
      var kind = cell && (cell.kind === "cat" || (cell.kind === "auc" && cell.bet == null)) ? cell.kind : "";
      if (kind) {
        svoyaUi.spice = kind;
        svoyaUi.spiceTok = Date.now();
        var tok = svoyaUi.spiceTok;
        svoyaSpiceNoise(kind);
        paint();
        window.setTimeout(function () {
          if (svoyaUi.spiceTok !== tok) return;
          svoyaUi.spice = null;
          if (kind === "auc") { svoyaUi.bet = cell.v; svoyaUi.screen = "auc"; }
          else svoyaUi.screen = "q";
          paint();
        }, 1700);
        return;
      }
      svoyaUi.screen = "q";
      paint();
    });
  }
  var ans = document.querySelectorAll("[data-svoya-a]");
  for (i = 0; i < ans.length; i++) {
    ans[i].addEventListener("click", function () {
      if (svoyaUi.picked != null) return;
      var n = Number(this.getAttribute("data-svoya-a"));
      var res = svoyaAnswer(svoyaUi.qid, n);
      svoyaUi.picked = n;
      if (res) {
        svoyaBeep(res.correct);
        try { if (showVibrate()) navigator.vibrate(res.correct ? 18 : [40, 30, 40]); } catch (e) {}
      }
      paint();
    });
  }
}

// learnDoneId: Урок игры пройден. Смотрит yurec-learn-done-id и старые ключи своей, Ящера, Арка и АВ.
function learnDoneId(id) {
  try {
    if (localStorage.getItem("yurec-learn-done-" + id) === "1") return true;
    if (id === "svoya" && localStorage.getItem("yurec-svoya-lesson") === "1") return true;
    if (id === "yt" && localStorage.getItem("yurec-yt-seen-tut") === "1") return true;
    if (id === "ark" && localStorage.getItem("yurec-ark-lesson") === "1") return true;
    if (id === "av" && localStorage.getItem("yurec-av-lesson") === "1") return true;
  } catch (e) {}
  return false;
}
// learnOffId: Подсказки выключены, но только после пройденного урока. Ключ yurec-learn-off-.
function learnOffId(id) {
  if (!learnDoneId(id)) return false;
  try { return localStorage.getItem("yurec-learn-off-" + id) === "1"; } catch (e) { return false; }
}
// learnMarkId: Ставит урок пройденным: yurec-learn-done-id = 1.
function learnMarkId(id) {
  try { localStorage.setItem("yurec-learn-done-" + id, "1"); } catch (e) {}
}
// learnSetId: Включает или снимает скрытие подсказок. Пока урок не пройден — выходит.
function learnSetId(id, off) {
  if (!learnDoneId(id)) return;
  try { localStorage.setItem("yurec-learn-off-" + id, off ? "1" : "0"); } catch (e) {}
}
var learnOpenMap = {};
// learnBox: Блок «Обучение» на экране игры: открыть урок и тумблер подсказок.
function learnBox(id, withMark) {
  var done = learnDoneId(id);
  var off = learnOffId(id);
  var html = '<div class="learn-box"><p class="kicker">Обучение</p>' +
    '<p class="subtle">Подсказки и «Как играть» можно выключить. Кнопка живая только после того, как урок пройден до конца хотя бы один раз.</p>';
  if (off) html += '<p class="subtle" style="color:#e8c36a">Сейчас выключено. Подсказок и инструкции нет.</p>';
  if (done) html += '<button type="button" class="btn tg wide" data-learn-toggle="' + id + '" style="margin-top:10px">' + (off ? "Включить обучение" : "Выключить обучение") + "</button>";
  else if (withMark) html += '<button type="button" class="btn gold wide" data-learn-mark="' + id + '" style="margin-top:10px">Урок пройден</button>';
  else html += '<p class="subtle">Сначала закрой урок в игре. Пока выключить нельзя.</p>';
  html += '<button type="button" class="btn wide" data-learn-back="' + id + '" style="margin-top:8px">Назад</button></div>';
  return html;
}
// bindLearn: Клики блока обучения: открыть, назад, «пройдено» и тумблер.
function bindLearn(id) {
  on(document.querySelector("[data-learn-open='" + id + "']"), "click", function () { learnOpenMap[id] = true; paint(); });
  on(document.querySelector("[data-learn-back='" + id + "']"), "click", function () { learnOpenMap[id] = false; paint(); });
  on(document.querySelector("[data-learn-mark='" + id + "']"), "click", function () { learnMarkId(id); paint(); });
  on(document.querySelector("[data-learn-toggle='" + id + "']"), "click", function () { learnSetId(id, !learnOffId(id)); paint(); });
}

// renderQuestHub: Список квестов: прогресс концовок и сейв. Картинки из данных уровня.
function renderQuestHub() {
  var open = 0, total = LEVELS.length, i, lvl, save, ends;
  for (i = 0; i < LEVELS.length; i++) {
    ends = (LEVELS[i].endings || []).length;
    if (ends && gEndingsId(LEVELS[i].id).length >= ends) open += 1;
  }
  var html = '<a class="back" href="#/game">← Игры</a>' +
    '<p class="kicker" style="margin-top:12px">Игра</p>' +
    '<h2 style="font-size:28px;margin-top:6px">Юрцовский квест</h2>' +
    '<div class="hub-pitch"><p>Ты — Юрец. Не читатель саги и не Костя с красной икрой — а сам император панельных джунглей!</p><p>Читать про него — одно. Быть им — совсем другое. Это твой уникальный шанс залезть в шкуру помойного короля с куполами и каждый день решать главный вопрос его жизни: шаверма, «Путинка» или снова на смену к Лысому херу.</p><p>Почувствуй себя легендой! Принимай решения, будто уже выпил литр «Финляндии».</p><p>Логика здесь отдыхает (это же Юрец).</p><p>У каждого уровня свой нелинейный сюжет и альтернативные концовки.</p></div>' +
    '<p class="subtle" style="margin-top:20px;text-align:center">пройдено: ' + open + " / " + total + "</p>" +
    '<div class="gdiv"></div>';
  html += '<ul class="levels">';
  for (i = 0; i < LEVELS.length; i++) {
    lvl = LEVELS[i];
    save = gReadSaveId(lvl.id);
    ends = (lvl.endings || []).length;
    html += '<li><article class="lcard">' +
      '<button type="button" class="pic" data-zoom="' + esc(photoSrc(lvl.cover)) + '" aria-label="Открыть обложку">' +
      '<img src="' + esc(photoSrc(lvl.cover)) + '" alt="" />' +
      '<div class="cap"><p class="kicker">Уровень ' + (lvl.number || (i + 1)) + "</p><h3>" +
      esc(lvl.shortTitle || lvl.title) + "</h3></div></button>" +
      '<a class="pad" href="#/game/' + esc(lvl.id) + '"><p class="muted">' + esc(lvl.pitch || "") + "</p>" +
      '<div class="row"><span class="quest-ends' + (gEndingsId(lvl.id).length >= ends && ends ? " all" : "") + '">концовок ' + gEndingsId(lvl.id).length + " / " + ends + "</span>" +
      '<span class="go' + (save ? " on" : "") + '">' +
      (save ? ("Продолжить · " + (save.steps || 0)) : "Играть") +
      "</span></div></a></article></li>";
  }
  html += "</ul>";
  return shell(html, "game");
}

// renderCrosswordsHub: Список кроссвордов и сколько концовок уже есть.
function renderCrosswordsHub() {
  var open = 0, i, cw;
  for (i = 0; i < CWS.length; i++) open += gEndingsId(CWS[i].id).length;
  var html = '<a class="back" href="#/game">← Игры</a>' +
    '<p class="kicker" style="margin-top:12px">Игра</p>' +
    '<h2 style="font-size:28px;margin-top:6px">Шотманские кроссворды</h2>' +
    '<div class="hub-pitch"><p>Ты не Юрец. Ты — тот самый дурак с карандашом, который в киоске на Шотмана купил «Метро» и решил, что кроссворд — это судьба.</p><p>Золотые клетки орёт Гоша. Лысый хер смотрит через плечо и говорит, что ты никто. Зинаида орёт из бака, что буква «Ы» — это не буква, а образ жизни.</p><p>Если не знаешь слово — ври, как Юрец. Если знаешь — всё равно ври. Двор не любит умников. Двор любит буквы.</p><p>Чит-код открывает сетку. Золотое слово — нет. Гоша смотрит. Гоша всегда смотрит.</p></div>' +
    '<p class="subtle" style="margin-top:20px;text-align:center">разгадано: ' + open + " / " + CWS.length + "</p>" +
    '<div class="gdiv"></div>';
  html += '<ul class="levels">';
  for (i = 0; i < CWS.length; i++) {
    cw = CWS[i];
    var solved = gEndingsId(cw.id).length > 0;
    html += '<li><article class="lcard">' +
      '<button type="button" class="pic" data-zoom="' + esc(photoSrc(cw.cover)) + '" aria-label="Открыть обложку">' +
      '<img src="' + esc(photoSrc(cw.cover)) + '" alt="" />' +
      '<div class="cap"><h3>' +
      esc(cw.shortTitle || cw.title) + "</h3></div></button>" +
      '<a class="pad" href="#/game/' + esc(cw.id) + '"><p class="muted">' + esc(cw.pitch || "") + "</p>" +
      '<p class="cw-status' + (solved ? " is-solved" : "") + '">' + (solved ? "разгадан" : "не разгадан") + "</p>" +
      '<span class="go' + (solved ? " open-grid" : "") + '">' + (solved ? "Открыть сетку" : "Разгадывать") +
      "</span></a></article></li>";
  }
  html += "</ul>";
  return shell(html, "game");
}

// renderGameHub: Тонкая обёртка: хаб игр зовёт renderGamesHub.
function renderGameHub() {
  return renderGamesHub();
}

// renderGame: Экран квеста по фазе: титул, финал или сцена. Нет GAME — заглушка.
function renderGame() {
  if (!GAME) {
    return shell('<p class="empty">Такого уровня нет.</p><a class="btn wide" href="#/game" style="margin-top:16px">К играм</a>', "game");
  }
  if (gPhase === "title") return shell(renderGameTitle(), "game");
  var node = GAME.nodes[gNode];
  if (!node) {
    return shell('<p class="empty">Сцена потерялась. <button class="btn" id="g-reset">Начать заново</button></p>', "game");
  }
  if (gPhase === "end" || node.end) return shell(renderGameEnd(node), "game");
  return shell(renderGamePlay(node), "game");
}

// renderGameTitle: Титул уровня: продолжить, концовки и ранги.
function renderGameTitle() {
  var save = gReadSave();
  var found = gEndings();
  var html = '<a class="back" href="#/game/quest">← Квест</a>' +
    '<p class="kicker" style="margin-top:16px">' + esc(GAME.kicker || "Игра") + '</p><h2 style="font-size:28px;margin-top:6px">' +
    esc(GAME.title) + '</h2><p class="muted" style="font-family:var(--serif);font-size:16px;line-height:1.6;margin-top:12px">' +
    esc(GAME.pitch) + "</p>";
  html += '<div class="links" style="margin-top:20px;flex-direction:column">';
  if (save) {
    html += '<button class="btn play" id="g-cont">Продолжить · шаг ' + (save.steps || 0) + "</button>";
    html += '<button class="btn ghost" id="g-new">Начать заново</button>';
  } else {
    html += '<button class="btn play" id="g-new">Начать</button>';
  }
  html += "</div>";
  html += '<div style="display:flex;justify-content:space-between;align-items:flex-end;margin-top:28px">' +
    "<h3>Концовки</h3><span class='quest-ends" + (found.length >= (GAME.endings || []).length && (GAME.endings || []).length ? " all" : "") + "'>" + found.length + " / " + (GAME.endings || []).length + "</span></div>";
  html += '<ul class="ends">';
  var ends = GAME.endings || [];
  for (var i = 0; i < ends.length; i++) {
    var open = found.indexOf(ends[i].id) !== -1;
    html += '<li class="' + (open ? "open" + gRankClass(ends[i].rank) : "") + '"' +
      (open ? ' data-end="' + esc(ends[i].id) + '"' : "") + '><div><b>' + esc(open ? ends[i].title : "Ещё не открыта") +
      "</b><span>" + esc(open ? ends[i].rank : "скрыта") + "</span></div>" +
      '<i class="dot' + (open ? " on" : "") + '"></i></li>';
  }
  html += "</ul>";
  html += '<div class="av-help-rule" role="separator"><span>служебный вход</span></div>';
  html += '<button class="btn tg wide" id="g-cheat">Чит-код</button>';
  html += '<button class="btn danger wide" id="g-wipe" style="margin-top:8px">Сбросить прогресс уровня</button>';
  html += '<p class="subtle" style="font-family:var(--serif);margin-top:24px;line-height:1.55;white-space:pre-wrap">В этой версии доступны несколько первых серий с оригинальным сюжетом. Кое-где ветки могут идти нелинейно, потому что... ну, это же Юрец. Логика здесь отдыхает.\nИграйте!\nВозможны баги.\nВозможны очень сильные баги.\nВозможно, игра сама начнёт пить ревэл и каркать РЕВЭЛ.</p>';
  return html;
}

// renderGamePlay: Текущая сцена: текст, статы и кнопки выбора, если порог пройден.
function renderGamePlay(node) {
  var html = '<div class="game-play"><div>';
  html += '<div class="kicker">' + esc(GAME.kicker || "Игра") + "</div>" +
    '<div class="subtle" style="float:right;margin-top:-16px">шаг ' + (gSteps + 1) + "</div>";
  html += gHud(gStats);
  html += '</div><div>';
  html += '<h2 style="font-size:22px;margin-top:20px">' + esc(node.title) + "</h2>";
  html += '<p class="muted" style="font-family:var(--serif);font-size:16px;line-height:1.6;margin-top:12px;white-space:pre-wrap">' +
    esc(node.text) + "</p>";
  html += '<div class="choices">';
  var ch = node.choices || [];
  for (var i = 0; i < ch.length; i++) {
    var ok = gMeets(gStats, ch[i].need);
    var hint = gNeedHint(ch[i].need);
    html += '<button class="choice' + (ok ? "" : " off") + '" data-to="' + esc(ch[i].to) + '" data-i="' + i + '"' +
      (ok ? "" : " disabled") + ">" + esc(ch[i].label);
    if (!ok && hint) html += '<span class="need">закрыто · ' + esc(hint) + "</span>";
    html += "</button>";
  }
  html += "</div></div></div>";
  return html;
}

// renderGameEnd: Экран финала: ранг, вердикт и какие концовки уже открыты.
function renderGameEnd(node) {
  var meta = gMeta(node.end);
  var found = gEndings().slice();
  if (found.indexOf(node.end) === -1) found.push(node.end);
  var html = '<div class="read-col"><p class="kicker">Финал · ' + esc(meta.rank) + "</p>";
  html += '<h2 style="font-size:28px;margin-top:6px">' + esc(node.title) + "</h2>";
  html += '<p class="muted" style="font-family:var(--serif);font-size:16px;line-height:1.6;margin-top:14px;white-space:pre-wrap">' +
    esc(node.text) + "</p>";
  html += '<section class="block"><h3>Статистика дня</h3><p class="subtle" style="margin-top:6px">' +
    gSteps + " выборов · концовок <span class='quest-ends" + (found.length >= (GAME.endings || []).length && (GAME.endings || []).length ? " all" : "") + "'>" + found.length + " / " + (GAME.endings || []).length + "</span></p>" +
    '<p class="muted" style="font-family:var(--serif);margin-top:8px">' + esc(gVerdict(gStats)) + "</p>" +
    (function () {
      var last = readQuestLast(gLevelId || "day");
      return last != null ? '<p class="stat-flavor">' + esc(questFlavor(last)) + "</p>" : "";
    })() +
    gHud(gStats) + "</section>";
  html += '<div class="links" style="margin-top:20px;flex-direction:column">';
  html += '<button class="btn" id="g-new">Пройти ещё раз</button>';
  html += '<button class="btn wide soft-ends" id="g-menu">Альтернативные концовки</button>';
  html += '<a class="btn wide soft-story" href="#/story/' + esc(GAME.storySlug || "s01e00") + '">' +
    esc(GAME.storyCta || "Как было на самом деле?") + "</a>";
  html += '<a class="btn danger wide" href="#/game/quest">Выйти из игры</a></div></div>';
  return html;
}

// photoSrc: Путь картинки без ведущего слэша и без query.
function photoSrc(p) {
  return String(p || "").replace(/^\//, "").replace(/\?.*$/, "");
}

// qParse: Имя, говорящий и путь из строки цитаты «кто - файл».
function qParse(item) {
  var file = String((item && item.file) || "");
  var base = file.replace(/\.mp3$/i, "");
  var d = base.indexOf(" - ");
  return {
    src: photoSrc((item && item.src) || ""),
    speaker: d === -1 ? base.replace(/^\s+|\s+$/g, "") : base.slice(0, d).replace(/^\s+|\s+$/g, ""),
    title: d === -1 ? "" : base.slice(d + 3).replace(/^\s+|\s+$/g, "")
  };
}

// qShuffle: Перемешивает порядок QUOTES. Повтор не ставит тот же клип первым.
function qShuffle(avoidFirst) {
  var ids = [];
  var i;
  for (i = 0; i < QUOTES.length; i++) ids.push(i);
  for (i = ids.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var t = ids[i];
    ids[i] = ids[j];
    ids[j] = t;
  }
  if (avoidFirst != null && ids.length > 1 && ids[0] === avoidFirst) {
    var x = ids[0];
    ids[0] = ids[1];
    ids[1] = x;
  }
  qOrder = ids;
  qPos = 0;
}

// qClip: Текущий клип очереди или null.
function qClip() {
  if (!qOrder.length || !QUOTES.length) return null;
  return qParse(QUOTES[qOrder[qPos]]);
}

// qFmt: Секунды в М:СС. Нет числа — 0:00.
function qFmt(sec) {
  if (!(sec > 0)) return "0:00";
  var s = Math.floor(sec);
  var m = Math.floor(s / 60);
  var r = s % 60;
  return m + ":" + (r < 10 ? "0" : "") + r;
}

// readQVol: Громкость цитат 0..100 из Q_VOL_KEY. Пусто — 100.
function readQVol() {
  try {
    var raw = localStorage.getItem(Q_VOL_KEY);
    if (raw == null || raw === "") return 100;
    var n = Number(raw);
    if (n >= 0 && n <= 100) return Math.round(n);
  } catch (e) {}
  return 100;
}
// setQVol: Пишет Q_VOL_KEY и сразу ставит volume у живого аудио.
function setQVol(n) {
  n = Math.max(0, Math.min(100, Math.round(Number(n) || 0)));
  try { localStorage.setItem(Q_VOL_KEY, String(n)); } catch (e) {}
  if (qAudio) qAudio.volume = n / 100;
  return n;
}

// qInit: Один Audio на цитаты, громкость из readQVol. Повторный вызов только обновляет громкость.
function qInit() {
  if (qAudio) {
    qAudio.volume = readQVol() / 100;
    return;
  }
  qAudio = new Audio();
  qAudio.preload = "none";
  qAudio.volume = readQVol() / 100;
  qAudio.addEventListener("timeupdate", qSyncUi);
  qAudio.addEventListener("loadedmetadata", qSyncUi);
  qAudio.addEventListener("play", qSyncUi);
  qAudio.addEventListener("pause", qSyncUi);
  qAudio.addEventListener("ended", function () {
    if (qLoop) return;
    try { qAudio.currentTime = 0; } catch (e) {}
    qSyncUi();
  });
}

// qIco: SVG кнопок плеера: назад, вперёд, игра и пауза.
function qIco(kind) {
  if (kind === "prev") {
    return '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M19 20L9 12l10-8v16z"/><rect x="5" y="4" width="2.4" height="16" rx="1"/></svg>';
  }
  if (kind === "next") {
    return '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 4l10 8-10 8V4z"/><rect x="16.6" y="4" width="2.4" height="16" rx="1"/></svg>';
  }
  if (kind === "pause") {
    return '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4.5" height="16" rx="1"/><rect x="13.5" y="4" width="4.5" height="16" rx="1"/></svg>';
  }
  if (kind === "loop") {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>';
  }
  return '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
}

// qReset: Останавливает цитату и снимает src. Зовут, когда ушли со списка героев.
function qReset() {
  if (qAudio) {
    try {
      qAudio.pause();
      qAudio.removeAttribute("src");
      qAudio.removeAttribute("data-src");
      qAudio.load();
    } catch (e) {}
  }
  qOrder = [];
  qPos = 0;
}

// quotePlayerHtml: Вёрстка плеера цитат над списком героев. Нет QUOTES — пустая строка.
function quotePlayerHtml() {
  if (!QUOTES.length) return "";
  var clip = qClip();
  var playing = qAudio && !qAudio.paused && !qAudio.ended;
  var speaker = clip ? clip.speaker : "Случайный голос";
  var title = clip ? clip.title : "Жми play — двор орёт сам";
  var dur = qAudio && isFinite(qAudio.duration) ? qAudio.duration : 0;
  var cur = qAudio ? qAudio.currentTime : 0;
  var pct = dur > 0 ? Math.min(100, (cur / dur) * 100) : 0;
  return '<section class="qplayer" aria-label="Плеер цитат">' +
    '<p class="kicker">Голос двора</p>' +
    '<p class="q-speaker">' + (playing ? '<i class="q-dot"></i>' : "") + esc(speaker) + "</p>" +
    '<p class="q-title">«' + esc(title) + "»</p>" +
    '<button type="button" class="q-prog" id="q-prog" aria-label="Перемотка"><i style="width:' + pct + '%"></i></button>' +
    '<div class="q-times"><span id="q-cur">' + qFmt(cur) + '</span><span id="q-dur">' + qFmt(dur) + "</span></div>" +
    '<div class="q-controls">' +
    '<div class="q-btns">' +
    '<button type="button" class="q-btn" id="q-prev" aria-label="Назад">' + qIco("prev") + "</button>" +
    '<button type="button" class="q-btn q-play" id="q-play" aria-label="' + (playing ? "Пауза" : "Играть") + '">' +
    qIco(playing ? "pause" : "play") + "</button>" +
    '<button type="button" class="q-btn" id="q-next" aria-label="Дальше">' + qIco("next") + "</button>" +
    '<button type="button" class="q-btn' + (qLoop ? " on" : "") + '" id="q-loop" aria-label="Повторить" aria-pressed="' + (qLoop ? "true" : "false") + '">' +
    qIco("loop") + "</button>" +
    "</div>" +
    '<div class="q-vol">' +
    '<svg class="q-vol-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9 9 0 0 1 0 14"/></svg>' +
    '<input type="range" id="q-vol" min="0" max="100" step="1" value="' + readQVol() + '" aria-label="Громкость ' + readQVol() + '%" />' +
    '<span id="q-vol-val" class="q-vol-val">' + readQVol() + "%</span>" +
    "</div></div></section>";
}

// qSyncUi: Подписи, время и иконка плеера по живому audio. Нет блока — выходит.
function qSyncUi() {
  var root = document.querySelector(".qplayer");
  if (!root || !qAudio) return;
  var clip = qClip();
  var playing = !qAudio.paused && !qAudio.ended;
  var speaker = clip ? clip.speaker : "Случайный голос";
  var title = clip ? clip.title : "Жми play — двор орёт сам";
  var dur = isFinite(qAudio.duration) ? qAudio.duration : 0;
  var cur = qAudio.currentTime || 0;
  var pct = dur > 0 ? Math.min(100, (cur / dur) * 100) : 0;
  var sp = root.querySelector(".q-speaker");
  if (sp) sp.innerHTML = (playing ? '<i class="q-dot"></i>' : "") + esc(speaker);
  var tt = root.querySelector(".q-title");
  if (tt) tt.textContent = "«" + title + "»";
  var bar = root.querySelector(".q-prog i");
  if (bar) bar.style.width = pct + "%";
  var c = document.getElementById("q-cur");
  if (c) c.textContent = qFmt(cur);
  var d = document.getElementById("q-dur");
  if (d) d.textContent = qFmt(dur);
  var play = document.getElementById("q-play");
  if (play) {
    play.setAttribute("aria-label", playing ? "Пауза" : "Играть");
    play.innerHTML = qIco(playing ? "pause" : "play");
  }
  var loopBtn = document.getElementById("q-loop");
  if (loopBtn) {
    loopBtn.className = "q-btn" + (qLoop ? " on" : "");
    loopBtn.setAttribute("aria-pressed", qLoop ? "true" : "false");
  }
  var vol = readQVol();
  var volInp = document.getElementById("q-vol");
  if (volInp && volInp.value !== String(vol)) volInp.value = String(vol);
  var volVal = document.getElementById("q-vol-val");
  if (volVal) volVal.textContent = vol + "%";
  if (volInp) volInp.setAttribute("aria-label", "Громкость " + vol + "%");
}

// qLoad: Ставит src текущего клипа и играет. Успех зовёт noteAchQuote.
function qLoad(autoplay) {
  qInit();
  var clip = qClip();
  if (!clip || !qAudio) return;
  var abs = clip.src;
  if (qAudio.getAttribute("data-src") !== abs) {
    qAudio.src = abs;
    qAudio.setAttribute("data-src", abs);
  }
  qAudio.loop = qLoop;
  qAudio.volume = readQVol() / 100;
  if (autoplay) {
    var p = qAudio.play();
    if (p && p.then) p.then(function () { try { noteAchQuote(); } catch (eQ) {} }).catch(function () {});
    else { try { noteAchQuote(); } catch (eQ2) {} }
  }
  qSyncUi();
}

// qPlayPause: Пауза или старт. Пустая очередь сначала мешается.
function qPlayPause() {
  qInit();
  if (qAudio && !qAudio.paused && !qAudio.ended) {
    qAudio.pause();
    qSyncUi();
    return;
  }
  if (!qOrder.length) qShuffle();
  qLoad(true);
}

// qNext: Следующий клип. На конце без петли остаётся. С петлёй идёт по кругу.
function qNext() {
  if (!QUOTES.length) return;
  var last = qOrder.length ? qOrder[qPos] : null;
  if (!qOrder.length) qShuffle();
  else {
    qPos += 1;
    if (qPos >= qOrder.length) qShuffle(last);
  }
  qLoad(true);
}

// qPrev: Если уже больше двух секунд — в начало, иначе предыдущий клип.
function qPrev() {
  qInit();
  if (qAudio && qAudio.currentTime > 2) {
    qAudio.currentTime = 0;
    qSyncUi();
    return;
  }
  if (!qOrder.length) qShuffle();
  qPos = (qPos - 1 + qOrder.length) % qOrder.length;
  qLoad(true);
}

// bindQuotePlayer: Кнопки и ползунок громкости. Ползунок зовёт setQVol.
function bindQuotePlayer() {
  var play = document.getElementById("q-play");
  if (!play) return;
  play.addEventListener("click", qPlayPause);
  document.getElementById("q-prev").addEventListener("click", qPrev);
  document.getElementById("q-next").addEventListener("click", qNext);
  document.getElementById("q-loop").addEventListener("click", function () {
    qLoop = !qLoop;
    if (qAudio) qAudio.loop = qLoop;
    qSyncUi();
  });
  document.getElementById("q-prog").addEventListener("click", function (e) {
    if (!qAudio || !(qAudio.duration > 0)) return;
    var rect = this.getBoundingClientRect();
    var x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    qAudio.currentTime = x * qAudio.duration;
    qSyncUi();
  });
  var volInp = document.getElementById("q-vol");
  if (volInp) {
    volInp.addEventListener("input", function () {
      var v = setQVol(this.value);
      var lab = document.getElementById("q-vol-val");
      if (lab) lab.textContent = v + "%";
    });
  }
  qSyncUi();
}

// charactersForGroup: Герои группы. У бестиария и двора хвост карточек дописывается в своём порядке.
function charactersForGroup(cur) {
  var list = CHARACTERS.filter(function (c) { return cur === "all" || c.group === cur; });
  var tailIds = null;
  if (cur === "бестиарий") tailIds = ["zhiletka", "pero", "portret", "kurtka"];
  else if (cur === "двор") tailIds = ["svetdom"];
  if (!tailIds) return list;
  var rest = [];
  var map = {};
  for (var i = 0; i < list.length; i++) map[list[i].id] = list[i];
  for (var i = 0; i < list.length; i++) {
    if (tailIds.indexOf(list[i].id) === -1) rest.push(list[i]);
  }
  for (var t = 0; t < tailIds.length; t++) {
    if (map[tailIds[t]]) rest.push(map[tailIds[t]]);
  }
  return rest;
}

var CHAR_ORDER_KEY = "yurec-char-order";
// readCharOrder: Порядок героев по группам из CHAR_ORDER_KEY. Не объект — пусто.
function readCharOrder() {
  try {
    var raw = localStorage.getItem(CHAR_ORDER_KEY);
    var parsed = raw ? JSON.parse(raw) : {};
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      var out = {};
      for (var k in parsed) {
        if (!Object.prototype.hasOwnProperty.call(parsed, k)) continue;
        if (Array.isArray(parsed[k])) {
          out[k] = parsed[k].filter(function (x) { return typeof x === "string"; });
        }
      }
      return out;
    }
  } catch (e) {}
  return {};
}
// writeCharOrder: Пишет CHAR_ORDER_KEY. Пустая карта удаляет ключ.
function writeCharOrder(map) {
  try {
    var n = 0;
    for (var k in map) if (Object.prototype.hasOwnProperty.call(map, k)) n++;
    if (!n) localStorage.removeItem(CHAR_ORDER_KEY);
    else localStorage.setItem(CHAR_ORDER_KEY, JSON.stringify(map));
  } catch (e) {}
}
// mergeCharOrder: Склеивает сохранённый порядок с заводским: новые id не теряются, старые не висят.
function mergeCharOrder(saved, factory) {
  var factorySet = {};
  var i, id, j, idx, insertAt;
  for (i = 0; i < factory.length; i++) factorySet[factory[i]] = 1;
  var seen = {};
  var kept = [];
  if (saved) {
    for (i = 0; i < saved.length; i++) {
      id = saved[i];
      if (factorySet[id] && !seen[id]) {
        kept.push(id);
        seen[id] = 1;
      }
    }
  }
  var result = kept.slice();
  for (i = 0; i < factory.length; i++) {
    id = factory[i];
    if (seen[id]) continue;
    insertAt = result.length;
    for (j = i + 1; j < factory.length; j++) {
      idx = result.indexOf(factory[j]);
      if (idx !== -1) {
        insertAt = idx;
        break;
      }
    }
    result.splice(insertAt, 0, id);
    seen[id] = 1;
  }
  return result;
}
// orderedCharacters: Герои группы в сохранённом порядке или как в данных.
function orderedCharacters(cur) {
  var factory = charactersForGroup(cur);
  var saved = readCharOrder()[cur];
  if (!saved || !saved.length) return factory;
  var map = {};
  var ids = [];
  for (var i = 0; i < factory.length; i++) {
    map[factory[i].id] = factory[i];
    ids.push(factory[i].id);
  }
  var order = mergeCharOrder(saved, ids);
  var out = [];
  for (var j = 0; j < order.length; j++) {
    if (map[order[j]]) out.push(map[order[j]]);
  }
  return out;
}
// setGroupOrder: Запоминает порядок одной группы и пишет всю карту.
function setGroupOrder(group, ids) {
  var all = readCharOrder();
  all[group] = ids.slice();
  writeCharOrder(all);
}
// resetCharOrder: Стирает порядок героев: writeCharOrder от пустого объекта.
function resetCharOrder() {
  writeCharOrder({});
}

// yardLayers: Слои карты из YUREC_YARD. Нет данных — пустой массив.
function yardLayers() {
  return (window.YUREC_YARD && window.YUREC_YARD.layers) || [];
}
// getYardLayer: Слой по id. Нет — первый, обычно Петербург.
function getYardLayer(id) {
  var layers = yardLayers();
  var i;
  for (i = 0; i < layers.length; i++) if (layers[i].id === id) return layers[i];
  return layers[0] || { id: "peter", pins: [], src: "maps/peter.jpg", title: "Петербург", kicker: "", hint: "", wide: false };
}
// setYardLayer: Меняет слой, закрывает булавку и пишет yurec-yard-layer в sessionStorage.
function setYardLayer(id) {
  state.ylayer = id;
  state.ypin = null;
  try { sessionStorage.setItem("yurec-yard-layer", id); } catch (e) {}
}
// yardTeaserHtml: Тизер карты на списке героев. Ссылка на #/characters/map.
function yardTeaserHtml() {
  return '<article class="lcard" data-tour="yard-map" style="margin-top:16px">' +
    '<a class="pic" href="#/characters/map" aria-label="Открыть карту двора">' +
    '<img src="maps/yard.jpg" alt="" />' +
    '<div class="cap"><div class="kicker">Карта двора</div><h3>Петербург · Шотмана · трёшка</h3></div></a>' +
    '<a class="pad" href="#/characters/map">' +
    '<p class="muted" style="font-family:var(--serif);font-size:15px;line-height:1.45;margin:0">Сначала город, потом двор, потом холодильник, который не закрывается. Жми на огни.</p>' +
    '<span class="go on yard-cta" style="display:grid;margin-top:8px;height:44px;place-items:center;border-radius:12px">Открыть карту</span></a></article>' +
    '<article class="lcard" style="margin-top:12px">' +
    '<a class="pic" href="#/wall" aria-label="Открыть стену подъезда">' +
    '<img src="maps/wall.jpg" alt="" />' +
    '<div class="cap"><div class="kicker">Подъезд</div><h3>Стена подъезда</h3></div></a>' +
    '<a class="pad" href="#/wall">' +
    '<p class="muted" style="font-family:var(--serif);font-size:15px;line-height:1.45;margin:0">Мел, почтовые ящики и то, что двор не сказал вслух. Пиши, пока не стёрли.</p>' +
    '<span class="go on wall-cta" style="display:grid;margin-top:8px;height:44px;place-items:center;border-radius:12px">Открыть стену</span></a></article>';
}
// yardSheetHtml: Карточка булавки: фото героя, текст и куда идти.
function yardSheetHtml(pin) {
  var ch = pin.char ? CHARACTERS.find(function (x) { return x.id === pin.char; }) : null;
  var html = '<aside class="ymap-sheet">';
  html += '<div class="ymap-sheet-top">';
  if (ch) html += '<img src="' + esc(photoSrc(ch.photo)) + '" alt="" />';
  html += '<div><p class="kicker">' + (pin.offscreen || pin.cloud ? "За кадром" : pin.kind === "goto" ? "Войти" : (ch ? esc(ch.role) : "Точка двора")) + "</p>";
  html += "<h3>" + esc(pin.label) + "</h3></div>";
  html += '<button type="button" class="ymap-x" id="ypin-x" aria-label="Закрыть">×</button></div>';
  html += '<p class="muted" style="font-family:var(--serif);font-size:15px;line-height:1.55;margin-top:12px">' + esc(pin.blurb) + "</p>";
  if (pin.kind === "goto" && pin.goto) {
    html += '<button type="button" class="go on" id="ypin-go" data-ylayer="' + esc(pin.goto) + '" style="display:grid;margin-top:12px;height:44px;place-items:center;border-radius:12px;width:100%;border:0">' +
      (pin.goto === "yard" ? "Спуститься во двор" : "Войти в трёшку") + "</button>";
  }
  if (ch) {
    html += '<a class="btn bar" style="margin-top:8px;display:grid;height:44px;place-items:center" href="#/characters/' + encodeURIComponent(ch.id) + '" id="ypin-char">Карточка: ' + esc(ch.name) + "</a>";
  }
  html += "</aside>";
  return html;
}
// renderYardMap: Экран карты: слой, булавки и открытая карточка. Слой помнит сессия.
function renderYardMap() {
  try {
    var saved = sessionStorage.getItem("yurec-yard-layer");
    if (saved && !state.ylayer) state.ylayer = saved;
    if (saved && state.ylayer === "peter" && saved !== "peter") state.ylayer = saved;
  } catch (e) {}
  if (walkAt >= 0 && walkAt < WALK.length) {
    state.ylayer = WALK[walkAt].layer;
    state.ypin = WALK[walkAt].pin;
  }
  var layer = getYardLayer(state.ylayer || "peter");
  if (!layer) return shell('<p class="empty">Карты нет. <a href="#/characters">Назад</a></p>', "chars");
  var crumbs = [["peter", "Петербург"], ["yard", "Шотмана"], ["flat", "Трёшка"]];
  var at = 0, i, p;
  for (i = 0; i < crumbs.length; i++) if (crumbs[i][0] === layer.id) at = i;
  var html = '<a class="back" href="#/characters" id="yard-home">← К героям</a>';
  html += '<p class="kicker" style="margin-top:12px">' + esc(layer.kicker || "Карта двора") + "</p>";
  html += '<h2 style="font-size:28px;margin-top:6px">' + esc(layer.title) + "</h2>";
  html += '<nav class="ymap-crumb">';
  for (i = 0; i < crumbs.length; i++) {
    if (i) html += '<span class="ymap-sep">›</span>';
    html += '<button type="button" class="ymap-cr' + (i === at ? " on" : "") + '" data-ylayer="' + crumbs[i][0] + '">' + crumbs[i][1] + "</button>";
  }
  html += "</nav>";
  html += '<div class="walk-row"><button type="button" class="walk-go" id="walk-go">Прогулка</button>' +
    '<a class="walk-go is-quiet" href="#/wall">Стена подъезда</a></div>';
  html += '<button type="button" class="yw-viz" id="yw-open">3D-визуализация</button>';
  html += '<p class="muted" style="font-family:var(--serif);font-size:15px;line-height:1.5;margin-top:8px">' + esc(layer.hint || "") + "</p>";
  html += '<div class="ymap-scroller"><div class="ymap-stage' + (layer.wide ? " is-wide" : "") + '">';
  html += '<img src="' + esc(photoSrc(layer.src)) + '" alt="' + esc(layer.title) + '" />';
  var pins = layer.pins || [];
  var open = state.ypin;
  var offHtml = "";
  for (i = 0; i < pins.length; i++) {
    p = pins[i];
    if (p.offscreen && !p.cloud) {
      offHtml += '<button type="button" class="ymap-off-pin' + (open === p.id ? " is-on" : "") + '" data-ypin="' + esc(p.id) + '" aria-label="' + esc(p.label) + ', за кадром">' + esc(p.label) + "</button>";
      continue;
    }
    var chp = p.char ? CHARACTERS.find(function (x) { return x.id === p.char; }) : null;
    var thumb = p.thumb || (chp ? chp.photo : "");
    var isFace = !!thumb && (p.cloud || p.kind === "goto" || layer.id === "peter");
    var cls = "ymap-pin" + (p.kind === "goto" ? " is-goto" : "") + (p.cloud ? " is-cloud" : "") + (isFace ? " is-face" : "") + (p.tone ? " is-" + p.tone : "") + (open === p.id ? " is-on" : "");
    var inner;
    if (isFace) {
      inner = '<span class="ymap-bubble"><img src="' + esc(photoSrc(thumb)) + '" alt="" />' + (p.kind === "goto" ? '<span class="ymap-go">▸</span>' : "") + "</span>";
    } else if (p.kind === "goto") {
      inner = '<i class="ymap-dot"><span class="ymap-go">▸</span></i>';
    } else {
      inner = '<i class="ymap-dot"></i>';
    }
    var lab = p.kind === "goto" ? p.label + " ▸" : p.label;
    html += '<button type="button" class="' + cls + '" style="left:' + p.x + "%;top:" + p.y + '%" data-ypin="' + esc(p.id) + '" aria-label="' + esc(p.label) + (p.cloud ? ", за кадром" : p.kind === "goto" ? ", войти" : "") + '">' +
      inner + '<span class="ymap-name">' + esc(lab) + "</span></button>";
  }
  if (offHtml) html += '<div class="ymap-off"><span class="ymap-off-lab">За кадром</span>' + offHtml + "</div>";
  html += "</div></div>";
  if (walkAt >= 0 && walkAt < WALK.length) {
    var stop = WALK[walkAt];
    html += '<aside class="ymap-sheet"><p class="kicker">Прогулка · ' + (walkAt + 1) + " из " + WALK.length + "</p>";
    html += "<h3>" + esc(stop.title) + "</h3>";
    html += '<p class="muted" style="font-family:var(--serif);font-size:15px;line-height:1.55;margin-top:8px">' + esc(stop.text) + "</p>";
    html += '<div class="walk-row"><button type="button" class="walk-go is-quiet" id="walk-voice">Голос</button>';
    html += walkAt < WALK.length - 1
      ? '<button type="button" class="walk-go" id="walk-next">Дальше</button>'
      : '<button type="button" class="walk-go" id="walk-done">Дома</button>';
    html += "</div></aside>";
  } else if (open) {
    var pin = null;
    for (i = 0; i < pins.length; i++) if (pins[i].id === open) pin = pins[i];
    if (pin) html += yardSheetHtml(pin);
  }
  return shell(html, "chars");
}
// bindYardMap: Клики булавок, слоёв и прогулки. Голос зовёт playWalkVoice.
function bindYardMap() {
  var pins = document.querySelectorAll("[data-ypin]");
  var i;
  for (i = 0; i < pins.length; i++) {
    pins[i].addEventListener("click", function () {
      var id = this.getAttribute("data-ypin");
      state.ypin = state.ypin === id ? null : id;
      paint();
    });
  }
  var layers = document.querySelectorAll("[data-ylayer]");
  for (i = 0; i < layers.length; i++) {
    layers[i].addEventListener("click", function () {
      setYardLayer(this.getAttribute("data-ylayer"));
      paint();
    });
  }
  var x = document.getElementById("ypin-x");
  if (x) x.addEventListener("click", function () { state.ypin = null; paint(); });
  var ch = document.getElementById("ypin-char");
  if (ch) ch.addEventListener("click", function () {
    try { sessionStorage.setItem("yurec-char-from", "map"); } catch (e) {}
  });
  var home = document.getElementById("yard-home");
  if (home) home.addEventListener("click", function () {
    try { sessionStorage.removeItem("yurec-char-from"); } catch (e) {}
  });
  var walk = document.getElementById("walk-go");
  if (walk) walk.addEventListener("click", function () {
    walkAt = 0;
    playWalkVoice(WALK[0].voice);
    paint();
  });
  var next = document.getElementById("walk-next");
  if (next) next.addEventListener("click", function () {
    if (walkAt < WALK.length - 1) walkAt += 1;
    playWalkVoice(WALK[walkAt].voice);
    paint();
  });
  var done = document.getElementById("walk-done");
  if (done) done.addEventListener("click", function () { walkAt = -1; paint(); });
  var voice = document.getElementById("walk-voice");
  if (voice) voice.addEventListener("click", function () {
    if (walkAt >= 0 && walkAt < WALK.length) playWalkVoice(WALK[walkAt].voice);
  });
  var ywOpen = document.getElementById("yw-open");
  if (ywOpen) ywOpen.addEventListener("click", openYardWorld);
}
var ywHandle = null;
// closeYardWorld: Закрывает мир. Если нет #yw-overlay и нет ywHandle — сразу выходит, иначе сорвётся погружение чужого экрана.
function closeYardWorld() {
  var had = !!document.getElementById("yw-overlay");
  if (!had && !ywHandle) return;
  if (ywHandle && ywHandle.destroy) {
    try { ywHandle.destroy(); } catch (e) {}
  }
  ywHandle = null;
  var ov = document.getElementById("yw-overlay");
  if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
  try {
    document.documentElement.classList.remove("av-nodock");
    document.body.classList.remove("av-nodock");
  } catch (e2) {}
  if (had) {
    try { evaluateAchievements(); } catch (e3) {}
  }
  try {
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {});
  } catch (e4) {}
  try {
    if (window.YurecNative && window.YurecNative.setImmersive) window.YurecNative.setImmersive(false);
  } catch (e5) {}
}
// openYardWorld: Ставит оверлей, пишет yurec-world-open и монтирует YurecWorld. Сначала зовёт closeYardWorld.
function openYardWorld() {
  closeYardWorld();
  try { localStorage.setItem("yurec-world-open", "1"); } catch (e0) {}
  try { evaluateAchievements(); } catch (e1) {}
  var ov = document.createElement("div");
  ov.id = "yw-overlay";
  ov.className = "yw-overlay";
  ov.innerHTML = '<div class="yw-bar"><button type="button" class="yw-back" id="yw-back">← Карта</button>' +
    '<button type="button" class="yw-full" id="yw-full">На весь экран</button></div><div id="yw-root"></div>';
  document.body.appendChild(ov);
  try {
    document.documentElement.classList.add("av-nodock");
    document.body.classList.add("av-nodock");
  } catch (e) {}
  // boot: Внутри openYardWorld: монтирует мир в #yw-root, когда скрипт уже на месте.
  function boot() {
    var host = document.getElementById("yw-root");
    if (!host || !window.YurecWorld) return;
    ywHandle = window.YurecWorld.mount(host);
  }
  if (window.YurecWorld) boot();
  else {
    var s = document.createElement("script");
    s.src = "game/yurec-world.js";
    s.onload = boot;
    document.body.appendChild(s);
  }
  var back = document.getElementById("yw-back");
  if (back) back.addEventListener("click", closeYardWorld);
  var fullBtn = document.getElementById("yw-full");
  var wantFull = false;
  try { wantFull = sessionStorage.getItem("yurec-world-full") === "1"; } catch (e4) {}
  // applyWorldFull: Внутри openYardWorld: класс is-full, полноэкранный режим и setImmersive.
  function applyWorldFull(on) {
    ov.classList.toggle("is-full", !!on);
    if (fullBtn) {
      fullBtn.textContent = on ? "Окно" : "На весь экран";
      fullBtn.setAttribute("aria-pressed", on ? "true" : "false");
    }
    try { sessionStorage.setItem("yurec-world-full", on ? "1" : "0"); } catch (e5) {}
    try {
      if (window.YurecNative && window.YurecNative.setImmersive) window.YurecNative.setImmersive(!!on);
    } catch (e6) {}
    try {
      if (on && ov.requestFullscreen) ov.requestFullscreen().catch(function () {});
      else if (!on && document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {});
    } catch (e7) {}
  }
  if (fullBtn) fullBtn.addEventListener("click", function () {
    applyWorldFull(!ov.classList.contains("is-full"));
  });
  if (wantFull) applyWorldFull(true);
}
// yardHardwareBack: Аппаратная «назад» на карте: мир, прогулка, булавка, затем слой выше.
function yardHardwareBack() {
  if (document.getElementById("yw-overlay")) { closeYardWorld(); return true; }
  if (walkAt >= 0) { walkAt = -1; paint(); return true; }
  if (state.ypin) { state.ypin = null; paint(); return true; }
  var cur = state.ylayer || "peter";
  if (cur === "flat") { setYardLayer("yard"); paint(); return true; }
  if (cur === "yard") { setYardLayer("peter"); paint(); return true; }
  return false;
}

// renderCharacters: Список героев, плеер цитат и тизер карты. Группа берётся из state.
function renderCharacters() {
  try { sessionStorage.removeItem("yurec-char-from"); } catch (e) {}
  var html = quotePlayerHtml();
  html += yardTeaserHtml();
  html += '<p class="kicker" style="margin-top:20px">Двор на Шотмана</p><h2 style="font-size:28px;margin-top:6px">Персонажи</h2>';
  html += '<p class="muted" style="font-family:var(--serif);font-size:16px;line-height:1.6;margin-top:10px">Карточки тех, кто орёт, спасает, продаёт водку и каркает «РЕВЭЛ». Жми — будет смешно и чуть страшно. Зажми карточку и тащи, если хочешь другой порядок.</p>';
  html += '<div class="chips" id="cg">';
  var groups = [["all","Все"],["двор","Двор"],["банда","Банда"],["семья","Семья"],["друзья","Друзья"],["любовь","Любовь"],["работа","Работа"],["бестиарий","Дом"]];
  var cur = state.cgroup || "all";
  for (var i = 0; i < groups.length; i++) {
    html += '<button class="chip' + (cur === groups[i][0] ? " on" : "") + '" data-cg="' + groups[i][0] + '">' + groups[i][1] + "</button>";
  }
  html += "</div>";
  var list = orderedCharacters(cur);
  html += '<p class="stat">' + list.length + " карточек</p>";
  html += '<div class="cgrid">';
  for (var j = 0; j < list.length; j++) {
    var c = list[j];
    html += '<div class="ccard" role="link" tabindex="0" data-cid="' + esc(c.id) + '"' + (j === 0 ? ' data-tour="char-card"' : "") + '>' +
      '<img src="' + esc(photoSrc(c.photo)) + '" alt="' + esc(c.name) + '" draggable="false" />' +
      "<b>" + esc(c.name) + "</b><span>" + esc(c.role) + "</span>" +
      '<p>«' + esc(c.quote) + "»</p></div>";
  }
  html += "</div>";
  return shell(html, "chars");
}

// renderCharacter: Карточка героя: фото, цитаты по кругу и текст. Нет id — заглушка.
function renderCharacter(id) {
  var c = CHARACTERS.find(function (x) { return x.id === id; });
  if (!c) return shell('<p class="empty">Этого героя нет. <a href="#/characters">Назад</a></p>', "chars");
  var qi = state.cqi || 0;
  var quotes = [c.quote].concat(c.quotes || []);
  var quote = quotes[qi % quotes.length];
  var fromMap = false;
  try { fromMap = sessionStorage.getItem("yurec-char-from") === "map"; } catch (e) {}
  var backHref = fromMap ? "#/characters/map" : "#/characters";
  var backLab = fromMap ? "← К карте" : "← К героям";
  var html = '<a class="back" href="' + backHref + '">' + backLab + "</a>" +
    '<div class="chero" style="margin-top:12px"><img src="' + esc(photoSrc(c.photo)) + '" alt="' + esc(c.name) + '" data-zoom="' + esc(photoSrc(c.photo)) + '"' + (id === "zhiletka" || id === "kurtka" || id === "portret" || id === "svetdom" || id === "granata" || id === "drobovik" ? ' style="object-position:center"' : "") + " />" +
    '<div class="cap"><div class="kicker">' + esc(c.vibe) + "</div><h2>" + esc(c.name) +
    "</h2><p class='muted'>" + esc(c.role) + "</p></div></div>";
  html += '<p class="subtle" style="margin-top:12px">' + esc(c.aka) + "</p>";
  html += '<button class="block" id="cquote" style="width:100%;text-align:left;margin-top:16px"><div class="kicker">Голос · жми</div>' +
    '<p class="muted" style="font-family:var(--serif);font-size:17px;line-height:1.55;margin-top:8px">«' + esc(quote) + "»</p></button>";
  var bioHtml = esc(c.bio);
  if (id === "kvartira") {
    bioHtml = bioHtml.replace("здесь", '<a href="#/game/shhd" id="go-shhd" style="color:var(--gold);text-decoration:underline">здесь</a>');
  setTimeout(function(){
    var a = document.getElementById("go-shhd");
    if (a) a.onclick = function(e) {
      try { if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen(); } catch (err) {}
    };
  }, 50);
  }
  html += '<p class="muted" style="font-family:var(--serif);font-size:16px;line-height:1.6;margin-top:18px">' + bioHtml + "</p>";
  return shell(html, "chars");
}

// bindCharacters: Чипы групп, зум и плеер. Запоминает, откуда пришли.
function bindCharacters() {
  var chips = document.querySelectorAll("[data-cg]");
  for (var i = 0; i < chips.length; i++) {
    chips[i].addEventListener("mousedown", function (e) {
      e.preventDefault();
      var el = document.querySelector(".chips");
      if (el) chipMap[route()] = el.scrollLeft;
    });
    chips[i].addEventListener("touchstart", function () {
      var el = document.querySelector(".chips");
      if (el) chipMap[route()] = el.scrollLeft;
    }, { passive: true });
    chips[i].addEventListener("click", function () {
      var el = document.querySelector(".chips");
      if (el) chipMap[route()] = el.scrollLeft;
      state.cgroup = this.getAttribute("data-cg") || "all";
      paint();
    });
  }
  bindQuotePlayer();
  bindCharDragOnce();
}

var CHAR_HOLD_MS = 400;
var charDrag = { hold: 0, x: 0, y: 0, id: null, swallowed: false, bound: false, el: null, downAt: 0 };
// closestCcard: Карточка героя от точки жеста вверх по data-cid.
function closestCcard(el) {
  while (el && el !== document) {
    if (el.getAttribute && el.getAttribute("data-cid") && (el.className || "").indexOf("ccard") !== -1) return el;
    el = el.parentNode;
  }
  return null;
}
// charDragClearHold: Снимает таймер долгого нажатия на герое.
function charDragClearHold() {
  if (charDrag.hold) {
    window.clearTimeout(charDrag.hold);
    charDrag.hold = 0;
  }
}
// charDragEnd: Конец перетаскивания героев и снятие класса с body.
function charDragEnd() {
  charDragClearHold();
  if (!charDrag.id) return;
  if (charDrag.el) charDrag.el.className = String(charDrag.el.className || "").replace(/\bdragging\b/g, "").replace(/\s+/g, " ").replace(/^\s+|\s+$/g, "");
  document.body.className = String(document.body.className || "").replace(/\bchar-dragging\b/g, "").replace(/\s+/g, " ").replace(/^\s+|\s+$/g, "");
  charDrag.id = null;
  charDrag.el = null;
}
// charDragSave: Читает порядок карточек и пишет setGroupOrder текущей группы.
function charDragSave() {
  var grid = document.querySelector(".cgrid");
  if (!grid) return;
  var kids = grid.querySelectorAll("[data-cid]");
  var ids = [];
  for (var i = 0; i < kids.length; i++) ids.push(kids[i].getAttribute("data-cid"));
  setGroupOrder(state.cgroup || "all", ids);
}
// charDragPoint: Координата пальца или мыши для героев.
function charDragPoint(e) {
  if (e.touches && e.touches.length) return { x: e.touches[0].clientX, y: e.touches[0].clientY };
  if (e.changedTouches && e.changedTouches.length) return { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
  return { x: e.clientX, y: e.clientY };
}
// charDragHit: Карточка под пальцем, сквозь таскаемую.
function charDragHit(x, y) {
  var skip = charDrag.el;
  var prev = "";
  if (skip) {
    prev = skip.style.pointerEvents;
    skip.style.pointerEvents = "none";
  }
  var hit = document.elementFromPoint(x, y);
  if (skip) skip.style.pointerEvents = prev;
  return closestCcard(hit);
}
// charDragShift: Меняет героев местами и сохраняет порядок группы.
function charDragShift(card) {
  var grid = document.querySelector(".cgrid");
  if (!grid || !charDrag.id || !card) return;
  var over = card.getAttribute("data-cid");
  if (!over || over === charDrag.id) return;
  var from = grid.querySelector('[data-cid="' + charDrag.id + '"]');
  if (!from || from === card) return;
  var kids = [];
  for (var i = 0; i < grid.children.length; i++) kids.push(grid.children[i]);
  var fi = kids.indexOf(from);
  var ti = kids.indexOf(card);
  if (fi < 0 || ti < 0 || fi === ti) return;
  if (fi < ti) {
    if (card.nextSibling) grid.insertBefore(from, card.nextSibling);
    else grid.appendChild(from);
  } else {
    grid.insertBefore(from, card);
  }
  charDrag.el = from;
  charDragSave();
}
// charDragMoveAt: Двигает героя или отменяет долгое нажатие, если палец ушёл раньше.
function charDragMoveAt(x, y) {
  if (charDrag.id) {
    var card = charDragHit(x, y);
    if (card) charDragShift(card);
    return;
  }
  var dx = x - charDrag.x;
  var dy = y - charDrag.y;
  if (dx * dx + dy * dy > 144) charDragClearHold();
}
// charDragIgnoreCancel: Правда, пока идёт долгое нажатие или уже тащим. Отмена жеста тогда не срывает.
function charDragIgnoreCancel() {
  // Android: pointercancel/touchcancel на длинном тапе. Если уже зажали — не рвать перенос.
  return !!(charDrag.hold || charDrag.id);
}
// bindCharDragOnce: Один раз вешает жесты на карточки героев, включая скролл.
function bindCharDragOnce() {
  if (charDrag.bound) return;
  charDrag.bound = true;
  // onDown: Внутри bindCharDragOnce: долгое нажатие начинает перенос карточки героя.
  function onDown(e) {
    var el = closestCcard(e.target);
    if (!el) return;
    if (e.button != null && e.button !== 0) return;
    var now = Date.now();
    if (charDrag.downAt && now - charDrag.downAt < 40) return;
    charDrag.downAt = now;
    var p = charDragPoint(e);
    charDrag.x = p.x;
    charDrag.y = p.y;
    charDrag.swallowed = false;
    charDragClearHold();
    var id = el.getAttribute("data-cid");
    charDrag.hold = window.setTimeout(function () {
      charDrag.hold = 0;
      charDrag.id = id;
      charDrag.el = el;
      charDrag.swallowed = true;
      if ((" " + el.className + " ").indexOf(" dragging ") === -1) {
        el.className += (el.className ? " " : "") + "dragging";
      }
      if ((" " + document.body.className + " ").indexOf(" char-dragging ") === -1) {
        document.body.className += (document.body.className ? " " : "") + "char-dragging";
      }
      try { if (showVibrate() && navigator.vibrate) navigator.vibrate(18); } catch (err2) {}
    }, CHAR_HOLD_MS);
  }
  // onPointerMove: Внутри bindCharDragOnce: мышь двигает карточку героя.
  function onPointerMove(e) {
    if (e.pointerType && e.pointerType !== "mouse") return;
    if (charDrag.id && e.cancelable) e.preventDefault();
    var p = charDragPoint(e);
    charDragMoveAt(p.x, p.y);
  }
  // onTouchMove: Внутри bindCharDragOnce: палец двигает карточку героя.
  function onTouchMove(e) {
    var p = charDragPoint(e);
    if (charDrag.id && e.cancelable) e.preventDefault();
    charDragMoveAt(p.x, p.y);
  }
  // onUp: Внутри bindCharDragOnce: отпускание завершает перенос героя.
  function onUp() {
    charDragEnd();
  }
  // onCancel: Внутри bindCharDragOnce: отмена жеста не срывает уже начатый перенос героя.
  function onCancel() {
    if (charDragIgnoreCancel()) return;
    charDragEnd();
  }
  // onScroll: Внутри bindCharDragOnce: прокрутка списка снимает долгое нажатие, если перенос ещё не начался.
  function onScroll() {
    if (!charDrag.id) charDragClearHold();
  }
  window.addEventListener("scroll", onScroll, true);
  document.addEventListener("pointerdown", onDown, true);
  window.addEventListener("pointermove", onPointerMove, { passive: false });
  window.addEventListener("pointerup", onUp, true);
  window.addEventListener("pointercancel", onCancel, true);
  document.addEventListener("touchstart", onDown, { passive: false, capture: true });
  window.addEventListener("touchmove", onTouchMove, { passive: false });
  window.addEventListener("touchend", onUp, true);
  window.addEventListener("touchcancel", onCancel, true);
  document.addEventListener("click", function (e) {
    var el = closestCcard(e.target);
    if (!el) return;
    if (charDrag.swallowed) {
      e.preventDefault();
      e.stopPropagation();
      charDrag.swallowed = false;
      return;
    }
    e.preventDefault();
    location.hash = "#/characters/" + encodeURIComponent(el.getAttribute("data-cid"));
  }, true);
  document.addEventListener("contextmenu", function (e) {
    if (closestCcard(e.target)) e.preventDefault();
  }, true);
}

// bindCharacter: Тап по цитате героя крутит state.cqi и перерисовывает.
function bindCharacter() {
  on($("#cquote"), "click", function () {
    state.cqi = (state.cqi || 0) + 1;
    paint();
  });
}

// gStart: Старт или продолжение квеста. Новый заход зовёт gFresh и startQuestTimer.
function gStart(fromSave) {
  if (fromSave) {
    gNode = fromSave.node;
    gStats = fromSave.stats || gFresh();
    gSteps = fromSave.steps || 0;
    startQuestTimer(gLevelId || "day", false);
  } else {
    gNode = GAME.start || "wake";
    gStats = gFresh();
    gSteps = 0;
    gWriteSave(null);
    startQuestTimer(gLevelId || "day", true);
  }
  var node = GAME.nodes[gNode];
  gPhase = node && node.end ? "end" : "play";
  gForceTop = true;
  paint();
}

// bindHome: Главная: открытка дня, поиск и счётчик. Поиск пишет state.q.
function bindHome() {
  var post = document.getElementById("post-day");
  if (post) post.addEventListener("click", function () {
    var note = document.getElementById("post-note");
    if (post.getAttribute("data-arm") !== "1") {
      post.setAttribute("data-arm", "1");
      post.textContent = "Сделать";
      if (note) {
        note.hidden = false;
        note.textContent = "На телефоне картинка ложится в галерею, папка " + postFolder() + ". С сайта — в загрузки или в «поделиться».";
      }
      return;
    }
    if (post.getAttribute("data-busy") === "1") return;
    post.setAttribute("data-busy", "1");
    sharePostcard(post.getAttribute("data-txt") || "", post.getAttribute("data-who") || "", post.getAttribute("data-id") || "", function (how) {
      post.setAttribute("data-busy", "0");
      post.setAttribute("data-arm", "0");
      post.textContent = "Открытка";
      if (!note) return;
      note.hidden = false;
      var folder = postFolder();
      note.textContent = how === "off"
        ? "Открытка выключена в настройках."
        : how === "gallery"
          ? "Лежит в галерее: " + folder + "."
          : how === "shared"
            ? "Ушла в «поделиться». На телефоне это папка " + folder + "."
            : "Файл скачан. В приложении это папка " + folder + ".";
    });
  });
  var q = $("#q");
  if (q) {
    q.addEventListener("input", function () {
      state.q = q.value;
      var list = filtered();
      var box = $("#list");
      var stat = $(".stat");
      if (stat) stat.textContent = ruCount(list.length, state.kind);
      if (box) {
        if (!list.length) box.innerHTML = '<p class="empty">По этому запросу на Шотмана тишина.</p>';
        else {
          var h = "";
          for (var i = 0; i < list.length; i++) h += card(list[i]);
          box.innerHTML = h;
          bindReadToggles();
          var hit = box.querySelector(".card, article, a");
          if (hit && hit.scrollIntoView) hit.scrollIntoView({ block: "nearest" });
        }
      }
    });
    q.addEventListener("keydown", function (e) {
      if (e.key !== "Enter") return;
      e.preventDefault();
      var list = filtered();
      if (list.length) go("/story/" + list[0].slug);
    });
  }
  var chips = document.querySelectorAll("[data-kind]");
  for (var i = 0; i < chips.length; i++) {
    chips[i].addEventListener("mousedown", function (e) {
      e.preventDefault();
      var el = document.querySelector(".chips");
      if (el) chipMap[route()] = el.scrollLeft;
    });
    chips[i].addEventListener("touchstart", function () {
      var el = document.querySelector(".chips");
      if (el) chipMap[route()] = el.scrollLeft;
    }, { passive: true });
    chips[i].addEventListener("click", function () {
      var el = document.querySelector(".chips");
      if (el) chipMap[route()] = el.scrollLeft;
      state.kind = this.getAttribute("data-kind") || "all";
      state.q = "";
      paint();
    });
  }
  var rand = $("#rand");
  if (rand) {
    rand.addEventListener("click", function () {
      var pick = stories[Math.floor(Math.random() * stories.length)];
      if (pick) go("/story/" + pick.slug);
    });
  }
  bindSort();
  bindReadToggles();
}

// bindSort: Кнопка сортировки: cycleSort и paint.
function bindSort() {
  on($("#sort"), "click", function () {
    cycleSort();
    paint();
  });
}

// bindMedia: Поиск медиа, сортировка и оффлайн-кнопки на экране роликов.
function bindMedia() {
  bindSort();
  bindOfflineBtns();
  var q = $("#mq");
  if (q) {
    q.addEventListener("input", function () {
      state.mq = q.value;
      var pos = q.selectionStart;
      paint();
      var nq = $("#mq");
      if (nq) {
        nq.focus();
        try { nq.setSelectionRange(pos, pos); } catch (e) {}
      }
    });
  }
}

// on: Вешает слушатель, если узел есть. Пустой узел не роняет экран.
function on(el, ev, fn) {
  if (el) el.addEventListener(ev, fn);
}

// bindAbout: Тап версии и пасхалка заголовка. Пять быстрых тапов пишут EGG_KEY.
function bindAbout() {
  on($("#about-ver"), "click", onVersionTap);
  on($("#egg-title"), "click", function () {
    var now = Date.now();
    if (now - aboutTaps.t > 1600) aboutTaps.n = 0;
    aboutTaps.t = now;
    aboutTaps.n += 1;
    if (aboutTaps.n >= 5) {
      aboutTaps.n = 0;
      aboutEgg = true;
      try { localStorage.setItem(EGG_KEY, "1"); } catch (e) {}
      try { noteAchRedo("reegg"); } catch (e2) {}
      paint();
      window.setTimeout(function () {
        var storm = document.getElementById("egg-storm");
        if (storm && storm.parentNode) storm.parentNode.removeChild(storm);
      }, 2200);
    }
  });
}

// bindReadToggles: Плашки «прочитано» на карточках зовут toggleRead.
function bindReadToggles() {
  var btns = document.querySelectorAll("[data-read-toggle]");
  var i;
  for (i = 0; i < btns.length; i++) {
    btns[i].addEventListener("click", function (e) {
      e.preventDefault();
      if (e.stopPropagation) e.stopPropagation();
      toggleRead(this.getAttribute("data-read-toggle"));
      paint();
    });
  }
}

// bindReaderScrub: Ползунок читалки. Внутри layout, fromY и жесты start, move, end.
function bindReaderScrub(reader) {
  var bar = document.getElementById("rscrub");
  var thumb = document.getElementById("rscrub-thumb");
  if (!reader || !bar || !thumb) return;
  var track = bar.querySelector(".rscrub-track") || bar;
  var drag = false;
  // layout: Внутри bindReaderScrub: ставит бегунок по текущей прокрутке. Мало текста — прячет рельс.
  function layout() {
    var max = reader.scrollHeight - reader.clientHeight;
    if (max <= 48) { bar.style.display = "none"; return; }
    bar.style.display = "";
    var th = thumb.offsetHeight || 38;
    var h = track.clientHeight || bar.clientHeight;
    var y = (reader.scrollTop / max) * Math.max(1, h - th);
    thumb.style.transform = "translateY(" + Math.max(0, Math.min(h - th, y)) + "px)";
  }
  // fromY: Внутри bindReaderScrub: палец на рельсе превращается в scrollTop.
  function fromY(clientY) {
    var rect = track.getBoundingClientRect();
    var th = thumb.offsetHeight || 38;
    var y = Math.max(0, Math.min(rect.height - th, clientY - rect.top - th / 2));
    var max = reader.scrollHeight - reader.clientHeight;
    if (max > 0 && rect.height > th) reader.scrollTop = (y / (rect.height - th)) * max;
    thumb.style.transform = "translateY(" + y + "px)";
  }
  // start: Внутри bindReaderScrub: начало перетаскивания бегунка.
  function start(e) {
    drag = true;
    var t = e.touches ? e.touches[0] : e;
    fromY(t.clientY);
    e.preventDefault();
    document.addEventListener("touchmove", move, { passive: false });
    document.addEventListener("touchend", end);
    document.addEventListener("mousemove", move);
    document.addEventListener("mouseup", end);
  }
  // move: Внутри bindReaderScrub: палец двигает бегунок читалки.
  function move(e) {
    if (!drag) return;
    var t = e.touches ? e.touches[0] : e;
    fromY(t.clientY);
    e.preventDefault();
  }
  // end: Внутри bindReaderScrub: палец отпущен, бегунок больше не тащат.
  function end() {
    drag = false;
    document.removeEventListener("touchmove", move);
    document.removeEventListener("touchend", end);
    document.removeEventListener("mousemove", move);
    document.removeEventListener("mouseup", end);
  }
  bar.addEventListener("touchstart", start, { passive: false });
  bar.addEventListener("mousedown", start);
  on(reader, "scroll", function () { if (!drag) layout(); });
  window._yurecScrubLayout = layout;
  layout();
}

// bindStory: Читалка: закладка, шрифт, поиск, оффлайн и LAST_KEY. Уход помечает прочитанным, если можно.
function bindStory(slug) {
  var s = bySlug(slug);
  if (!s) return;
  bindOfflineBtns();
  on($("#read-toggle"), "click", function () {
    toggleRead(s.slug);
    paint();
  });
  on($("#back"), "click", function () { go(state.returnTo || "/"); });
  on($("#font"), "click", function () {
    var next = writeFontSize(19, "reset");
    var body = $("#body");
    if (body) body.style.fontSize = next + "px";
    if (window._yurecScrubLayout) window._yurecScrubLayout();
  });
  on($("#paper"), "click", function () {
    cycleTheme();
    paint();
  });
  on($("#book"), "click", function () {
    var cur = books();
    var nxt = [];
    if (cur.indexOf(s.slug) !== -1) {
      for (var i = 0; i < cur.length; i++) if (cur[i] !== s.slug) nxt.push(cur[i]);
    } else {
      nxt = [s.slug].concat(cur);
    }
    setBooks(nxt);
    paint();
  });
  var reader = $("#reader");
  var lastWrite = 0, lastPct = -1;
  on(reader, "scroll", function () {
    updateTotop();
    var max = reader.scrollHeight - reader.clientHeight;
    var pct = max <= 0 ? 100 : Math.round((reader.scrollTop / max) * 100);
    var now = Date.now();
    if (pct === lastPct && now - lastWrite < 400) return;
    if (Math.abs(pct - lastPct) < 2 && now - lastWrite < 400 && pct < 98) return;
    if (pct < 3) return;
    lastPct = pct;
    lastWrite = now;
    try { localStorage.setItem(LAST_KEY, JSON.stringify({ slug: s.slug, percent: pct })); } catch (e) {}
    if (pct >= 90) markRead(s.slug);
  });
  bindReaderScrub(reader);
  try {
    var last = JSON.parse(localStorage.getItem(LAST_KEY) || "null");
    if (reader && String(storyFind.q || "").replace(/^\s+|\s+$/g, "") && storyFind.n > 0) {
      setTimeout(jumpToFind, 60);
      setTimeout(jumpToFind, 260);
    } else if (reader && last && last.slug === s.slug && last.percent > 3 && last.percent < 99) {
      setTimeout(function () {
        var max = reader.scrollHeight - reader.clientHeight;
        if (max > 0) reader.scrollTop = Math.round((last.percent / 100) * max);
        else markRead(s.slug);
      }, 80);
    } else if (reader) {
      setTimeout(function () {
        var max = reader.scrollHeight - reader.clientHeight;
        if (max <= 0) markRead(s.slug);
      }, 80);
    }
  } catch (e) {}
  on($("#paid-open"), "click", function () { openPaidModal(); });
  var fq = $("#findq");
  on(fq, "input", function () {
    storyFind.q = fq.value;
    storyFind.i = 0;
    applyStoryFind();
  });
  on(fq, "keydown", function (e) {
    if (e.key === "Enter") {
      e.preventDefault();
      if (storyFind.n > 0) {
        storyFind.i = (storyFind.i + 1) % storyFind.n;
        applyStoryFind();
      }
    }
  });
  on($("#findnext"), "click", function () {
    if (storyFind.n > 0) {
      storyFind.i = (storyFind.i + 1) % storyFind.n;
      applyStoryFind();
    }
  });
}

// gEndNode: Узел сценария, у которого end совпал с id. Нет — null.
function gEndNode(id) {
  var nodes = GAME && GAME.nodes ? GAME.nodes : {};
  var k;
  for (k in nodes) {
    if (nodes[k] && nodes[k].end === id) return nodes[k];
  }
  return null;
}
// openEndModal: Модалка уже открытой концовки: текст узла и ранг.
function openEndModal(id) {
  var node = gEndNode(id);
  var meta = gMeta(id);
  if (!node) return;
  var el = document.getElementById("end-modal");
  if (!el) {
    el = document.createElement("div");
    el.id = "end-modal";
    el.className = "modal";
    el.innerHTML = '<div class="box">' +
      '<p class="kicker" id="end-rank" style="text-align:center"></p>' +
      '<p class="ttl" id="end-title"></p>' +
      '<p class="hint" id="end-text" style="font-family:var(--serif);font-size:15px;line-height:1.6;text-align:left;white-space:pre-wrap;color:var(--muted)"></p>' +
      '<button type="button" class="btn wide" id="end-close">Закрыть</button></div>';
    document.body.appendChild(el);
    el.addEventListener("click", function (e) { if (e.target === el) el.style.display = "none"; });
    el.querySelector("#end-close").addEventListener("click", function () { el.style.display = "none"; });
  }
  var r = document.getElementById("end-rank");
  var t = document.getElementById("end-title");
  var x = document.getElementById("end-text");
  if (r) r.textContent = "Финал · " + ((meta && meta.rank) || "");
  if (t) t.textContent = node.title || "";
  if (x) x.textContent = node.text || "";
  el.style.display = "flex";
}

// doWipeLevel: Стирает сейв, концовки и таймер уровня. Старый ключ day тоже снимает.
function doWipeLevel() {
  var id = gLevelId || "day";
  gWriteSave(null);
  try {
    localStorage.removeItem(endKey(id));
    if (id === "day") {
      localStorage.removeItem(GSAVE_LEGACY);
      localStorage.removeItem(GEND_LEGACY);
    }
  } catch (e) {}
  gPhase = "title";
  gNode = (GAME && GAME.start) || "wake";
  gStats = gFresh();
  gSteps = 0;
  clearQuestTimer(id);
  gForceTop = true;
  paint();
}

// openWipeModal: Спрашивает сброс квеста или кроссворда. Да зовёт doWipeLevel или cwWipeStorage.
function openWipeModal(kind) {
  var el = document.getElementById("wipe-modal");
  var isCw = kind === "crossword";
  if (!el) {
    el = document.createElement("div");
    el.id = "wipe-modal";
    el.className = "modal";
    el.innerHTML = '<div class="box">' +
      '<p class="ttl" id="wipe-title">Сбросить прогресс уровня?</p>' +
      '<p class="hint" id="wipe-hint">Сохранение и открытые концовки этого конкретного уровня будут удалены.</p>' +
      '<div class="row"><button type="button" class="btn off" id="wipe-cancel">Отмена</button>' +
      '<button type="button" class="btn danger" id="wipe-ok">Сбросить</button></div></div>';
    document.body.appendChild(el);
    el.addEventListener("click", function (e) {
      if (e.target === el) el.style.display = "none";
    });
    el.querySelector("#wipe-cancel").addEventListener("click", function () { el.style.display = "none"; });
    el.querySelector("#wipe-ok").addEventListener("click", function () {
      el.style.display = "none";
      if (el.getAttribute("data-kind") === "crossword") {
        if (CW) cwWipeStorage(CW.id);
        cwPhase = "title";
        try { burstRain(); } catch (eR) {}
        paint();
      } else {
        doWipeLevel();
        try { burstRain(); } catch (eR2) {}
      }
    });
  }
  el.setAttribute("data-kind", isCw ? "crossword" : "level");
  var t = document.getElementById("wipe-title");
  var h = document.getElementById("wipe-hint");
  if (isCw) {
    if (t) t.textContent = "Сбросить кроссворд?";
    if (h) h.textContent = "Буквы, золотое слово и отметка «разгадан» этого кроссворда сотрутся.";
  } else {
    if (t) t.textContent = "Сбросить прогресс уровня?";
    if (h) h.textContent = "Сохранение и открытые концовки этого конкретного уровня будут удалены.";
  }
  el.style.display = "flex";
}

// bindGame: Кнопки квеста: новая, продолжить, выбор, чит и сброс.
function bindGame() {
  on($("#g-new"), "click", function () { gStart(null); });
  on($("#g-cont"), "click", function () { gStart(gReadSave()); });
  on($("#g-menu"), "click", function () { gPhase = "title"; gForceTop = true; paint(); });
  on($("#g-reset"), "click", function () { gStart(null); });
  on($("#g-wipe"), "click", function () { openWipeModal("level"); });
  on($("#g-cheat"), "click", function () { openCheatModal("level"); });
  var endRows = document.querySelectorAll(".ends li[data-end]");
  for (var ei = 0; ei < endRows.length; ei++) {
    endRows[ei].addEventListener("click", function () {
      openEndModal(this.getAttribute("data-end"));
    });
  }
  var btns = document.querySelectorAll(".choice");
  var node = GAME && GAME.nodes ? GAME.nodes[gNode] : null;
  var ch = node && node.choices ? node.choices : [];
  for (var i = 0; i < btns.length; i++) {
    btns[i].addEventListener("click", function () {
      var idx = Number(this.getAttribute("data-i"));
      var choice = ch[idx];
      if (!choice) return;
      if (!gMeets(gStats, choice.need)) return;
      gStats = gApply(gStats, choice.delta);
      gNode = choice.to;
      gSteps += 1;
      var next = GAME.nodes[gNode];
      if (next && next.end) {
        gPhase = "end";
        gRecord(next.end);
        gWriteSave(null);
        finishQuestTimer(gLevelId || "day");
      } else {
        gPhase = "play";
        gWriteSave({ node: gNode, stats: gStats, steps: gSteps });
      }
      gForceTop = true;
      paint();
    });
  }
}

var lastRoute = "";
var scrollMap = {};
var yxGhost = null;
var yxPage = null;
var yxTimer = 0;
var yxMotion = "none";
var yxFromEdge = false;
var yxPrevHTML = "";
var yxPrevRoute = "";
var yxDragging = false;

// yxStrip: Снимает id с клона, чтобы не было двух узлов с одним id, и глушит медиа.
function yxStrip(node) {
  if (!node || !node.querySelectorAll) return;
  if (node.removeAttribute) node.removeAttribute("id");
  var all = node.querySelectorAll("[id]");
  var i;
  for (i = 0; i < all.length; i++) all[i].removeAttribute("id");
  var media = node.querySelectorAll("audio,video");
  for (i = 0; i < media.length; i++) { try { media[i].pause(); } catch (e) {} }
  node.setAttribute("aria-hidden", "true");
}
// yxFreeze: Заменяет живые canvas в клоне на картинки, иначе жест «назад» показывает пустоту.
function yxFreeze(src, clone) {
  if (!src || !clone || !src.querySelectorAll) return;
  var live = src.querySelectorAll("canvas");
  var dead = clone.querySelectorAll("canvas");
  var i, url, img;
  for (i = 0; i < live.length && i < dead.length; i++) {
    url = "";
    try { url = live[i].toDataURL("image/jpeg", 0.72); } catch (e) { url = ""; }
    if (!url || !dead[i].parentNode) continue;
    img = document.createElement("img");
    img.src = url;
    img.alt = "";
    img.style.cssText = "display:block;width:100%;height:100%;object-fit:contain;background:#000;";
    dead[i].parentNode.replaceChild(img, dead[i]);
  }
}
// yxClear: Убирает слои перехода yx-clip и yx-under и классы движения.
function yxClear() {
  if (yxTimer) { clearTimeout(yxTimer); yxTimer = 0; }
  var i, node, nodes;
  nodes = document.querySelectorAll(".yx-clip, #yx-under");
  for (i = 0; i < nodes.length; i++) {
    if (nodes[i].parentNode) nodes[i].parentNode.removeChild(nodes[i]);
  }
  yxGhost = null;
  nodes = document.querySelectorAll(".yx-in");
  for (i = 0; i < nodes.length; i++) {
    node = nodes[i];
    node.classList.remove("yx-in", "yx-in-push", "yx-in-pop", "yx-in-tab", "yx-in-fade", "yx-go");
    if (node.style) {
      node.style.willChange = "";
      node.style.transform = "";
      node.style.opacity = "";
    }
  }
  yxPage = null;
}
// yxHeavy: Игры и парадная без анимации перехода: слишком тяжёлые для сдвига.
function yxHeavy(p) {
  p = yxNorm(p || "");
  return p === "/game" || p.indexOf("/game/") === 0 || p === "/paradnaya";
}
// yxNorm: Путь без query и без хвостового слэша. Пусто становится /.
function yxNorm(p) {
  var s = String(p || "/").split("?")[0];
  if (s.length > 1 && s.charAt(s.length - 1) === "/") s = s.slice(0, -1);
  return s || "/";
}
// yxKind: Какой жест перехода: вкладка, push или pop. Уменьшение движения даёт none.
function yxKind(from, to) {
  if (!from || !to || from === to) return "none";
  try {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return "none";
  } catch (e) {}
  var a = yxNorm(from), b = yxNorm(to);
  if (a === b) return "none";
  var roots = {
    "/": 1, "/citats": 1, "/videos": 1, "/game": 1, "/chat": 1,
    "/characters": 1, "/saved": 1, "/zashkvary": 1, "/about": 1
  };
  if (roots[a] && roots[b]) return "tab";
  if (b.indexOf("/story/") === 0) return "push";
  if (a.indexOf("/story/") === 0) return "pop";
  var sheets = {
    "/settings": 1, "/donate": 1, "/passport": 1, "/changelog": 1, "/ideas": 1,
    "/apk": 1, "/channel": 1, "/offline": 1, "/wall": 1
  };
  if (sheets[b] && !sheets[a]) return "push";
  if (sheets[a] && !sheets[b] && yxNorm(parentPath(a)) === b) return "pop";
  // childOf: Внутри yxKind: путь лежит строго внутри другого, не равен ему.
  function childOf(p, c) {
    if (!p || p === "/") return false;
    return c.indexOf(p + "/") === 0;
  }
  if (yxNorm(parentPath(b)) === a || childOf(a, b)) return "push";
  if (yxNorm(parentPath(a)) === b || childOf(b, a)) return "pop";
  return "tab";
}
// yxMount: Ставит HTML экрана и, если надо, анимацию. Тяжёлые маршруты кладёт без жеста.
function yxMount(root, html, motion, keep) {
  if (!keep && lastRoute) {
    yxPrevHTML = root.innerHTML;
    yxPrevRoute = lastRoute;
  }
  if (yxFromEdge) { motion = "none"; yxFromEdge = false; }
  var reduce = false;
  try { reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e1) {}
  if (reduce) motion = "none";
  var oldApp = root.querySelector(".app");
  var oldReader = root.querySelector("#reader");
  if (!motion || motion === "none" || (!oldApp && !oldReader)) {
    yxClear();
    root.innerHTML = html;
    return;
  }
  if (motion === "fade" || motion === "tab") {
    yxClear();
    root.innerHTML = html;
    var fadeEl = root.querySelector(".page") || root.querySelector("#reader") || root.querySelector(".app");
    if (fadeEl) {
      fadeEl.classList.add("yx-in", "yx-in-fade");
      yxPage = fadeEl;
      void fadeEl.offsetWidth;
      fadeEl.classList.add("yx-go");
      yxTimer = window.setTimeout(yxClear, 280);
    }
    return;
  }
  var holder = document.createElement("div");
  holder.innerHTML = html;
  var neu = holder.firstElementChild;
  if (!neu) {
    yxClear();
    root.innerHTML = html;
    return;
  }
  var newReader = neu.id === "reader";
  var oldIsReader = !!oldReader && !oldApp;
  var newPage = neu.classList && neu.classList.contains("app") ? neu.querySelector(".page") : null;
  var oldPage = oldApp ? oldApp.querySelector(".page") : null;
  var ms = motion === "tab" ? 400 : motion === "fade" ? 300 : 500;
  yxClear();
  if (oldPage && (newPage || newReader)) {
    var rect = oldPage.getBoundingClientRect();
    var clip = document.createElement("div");
    clip.className = "yx-clip yx-out yx-out-" + motion;
    clip.setAttribute("aria-hidden", "true");
    clip.style.top = Math.max(0, rect.top) + "px";
    clip.style.left = rect.left + "px";
    clip.style.width = rect.width + "px";
    clip.style.height = Math.max(80, Math.min(rect.height, window.innerHeight - Math.max(0, rect.top))) + "px";
    var ghost = oldPage.cloneNode(true);
    yxStrip(ghost);
    ghost.style.margin = "0";
    ghost.style.transform = "none";
    clip.appendChild(ghost);
    document.body.appendChild(clip);
    yxGhost = clip;
    root.innerHTML = "";
    root.appendChild(neu);
    var enterEl = newPage || neu;
    enterEl.classList.add("yx-in", "yx-in-" + motion);
    yxPage = enterEl;
    void enterEl.offsetWidth;
    enterEl.classList.add("yx-go");
    clip.classList.add("yx-go");
  } else {
    var host = oldReader || oldApp;
    var rect2 = host.getBoundingClientRect();
    var ghost2 = host.cloneNode(true);
    yxStrip(ghost2);
    ghost2.classList.add("yx-clip", "yx-full", "yx-out", "yx-out-" + motion);
    ghost2.style.top = "0px";
    ghost2.style.left = rect2.left + "px";
    ghost2.style.width = rect2.width + "px";
    ghost2.style.height = "100dvh";
    document.body.appendChild(ghost2);
    if (oldReader) ghost2.scrollTop = oldReader.scrollTop;
    yxGhost = ghost2;
    root.innerHTML = "";
    root.appendChild(neu);
    neu.classList.add("yx-in", "yx-in-" + motion);
    yxPage = neu;
    void neu.offsetWidth;
    neu.classList.add("yx-go");
    ghost2.classList.add("yx-go");
  }
  yxTimer = window.setTimeout(yxClear, ms + 40);
}
// yxPut: Короткий вызов yxMount с текущим yxMotion.
function yxPut(root, html, keep) {
  yxMount(root, html, yxMotion, keep);
}
// yxEdgeBind: Жест от левого края назад. Игры и корень запрещены. Внутри host, blocked и move.
function yxEdgeBind() {
  var sx = 0, sy = 0, dx = 0, on = false, locked = false;
  // host: Внутри yxEdgeBind: узел, который сдвигается. Сначала читалка, потом .app.
  function host() {
    return document.querySelector("#app > .reader") || document.querySelector("#app > .app") || document.getElementById("reader") || document.querySelector(".app");
  }
  // blocked: Внутри yxEdgeBind: жест начался в поле, канве, чипах или модалке — не наш.
  function blocked(t) {
    if (!t || !t.closest) return false;
    return !!t.closest("input, textarea, select, canvas, .chips, .modal, .ach-modal, .zoom, .svoya-grid");
  }
  // routeBlocked: Внутри yxEdgeBind: с корня, матчей и парадной край не ведёт назад.
  function routeBlocked() {
    var r = route();
    if (!r || r === "/") return true;
    if (r === "/game/av" || r.indexOf("/game/av/") === 0) return true;
    if (r === "/game/ark" || r.indexOf("/game/ark/") === 0) return true;
    if (r === "/game/yt" || r.indexOf("/game/yt/") === 0) return true;
    if (r === "/game/sto" || r.indexOf("/game/sto/") === 0) return true;
    if (r === "/paradnaya" || r === "/paradnaya/") return true;
    if (zOpen) return true;
    return false;
  }
  // wantUnder: Внутри yxEdgeBind: прошлый экран и есть родитель текущего, его можно подложить.
  function wantUnder() {
    if (!yxPrevHTML || !yxPrevRoute) return false;
    var back = yxNorm(parentPath(route()));
    return back === yxNorm(yxPrevRoute);
  }
  // underlay: Внутри yxEdgeBind: кладёт прошлый HTML под текущий, один раз.
  function underlay() {
    if (!wantUnder() || document.getElementById("yx-under")) return;
    var wrap = document.createElement("div");
    wrap.id = "yx-under";
    wrap.innerHTML = yxPrevHTML;
    yxStrip(wrap);
    document.body.appendChild(wrap);
  }
  // dropUnder: Внутри yxEdgeBind: снимает подложку, если жест отпустили.
  function dropUnder() {
    var under = document.getElementById("yx-under");
    if (under && under.parentNode) under.parentNode.removeChild(under);
  }
  // move: Внутри yxEdgeBind: сдвигает экран вслед за пальцем от левого края.
  function move(px, anim) {
    var el = host();
    if (!el) return;
    el.style.transition = anim ? "transform .34s cubic-bezier(0.32, 0.72, 0, 1)" : "none";
    el.style.position = "relative";
    el.style.zIndex = "25";
    el.style.transform = px ? "translate3d(" + px + "px,0,0)" : "";
    el.style.boxShadow = px ? "-18px 0 36px rgba(0,0,0,.35)" : "";
    if (!px && anim) {
      window.setTimeout(function () {
        el.style.transition = "";
        el.style.zIndex = "";
        el.style.boxShadow = "";
      }, 360);
    }
  }
  document.addEventListener("pointerdown", function (e) {
    if (yxDragging || yxGhost) return;
    if (e.button) return;
    if (e.clientX > 22) return;
    if (routeBlocked() || blocked(e.target)) return;
    on = true;
    locked = false;
    dx = 0;
    sx = e.clientX;
    sy = e.clientY;
  }, true);
  document.addEventListener("pointermove", function (e) {
    if (!on) return;
    var mx = e.clientX - sx;
    var my = e.clientY - sy;
    if (!locked) {
      if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
      if (Math.abs(my) > Math.abs(mx)) { on = false; return; }
      locked = true;
      underlay();
    }
    dx = Math.max(0, mx);
    yxDragging = true;
    if (e.cancelable) e.preventDefault();
    move(dx, false);
  }, { passive: false });
  // end: Внутри yxEdgeBind: довели жест — назад, иначе экран встаёт на место.
  function end() {
    if (!on && !locked) return;
    on = false;
    var goBack = locked && dx > 78;
    locked = false;
    dx = 0;
    if (!goBack) {
      yxDragging = false;
      move(0, true);
      dropUnder();
      return;
    }
    move(Math.max(window.innerWidth, 320), true);
    yxFromEdge = true;
    window.setTimeout(function () {
      yxDragging = false;
      var before = route();
      dropUnder();
      if (!(window.yurecBack && window.yurecBack())) go(parentPath(before));
      if (route() === before) yxFromEdge = false;
    }, 200);
  }
  document.addEventListener("pointerup", end, true);
  document.addEventListener("pointercancel", end, true);
}

// updateTotop: Кнопка «наверх»: видна, когда прокрутка ушла ниже порога. В играх прячется.
function updateTotop() {
  var btn = document.getElementById("totop");
  if (!btn) return;
  var reader = document.getElementById("reader");
  if (reader) {
    var rm = reader.scrollHeight - reader.clientHeight;
    btn.style.display = rm > 80 && reader.scrollTop > 160 ? "grid" : "none";
    return;
  }
  var r = route();
  var allow = r === "/" || r.indexOf("/videos") === 0 || r.indexOf("/press/") === 0;
  var y = window.scrollY;
  var max = document.documentElement.scrollHeight - window.innerHeight;
  btn.style.display = allow && max > 80 && y > 160 ? "grid" : "none";
}

// tabKey: Вкладка дока по пути: дом, цитаты, чат, медиа, игры, герои, закладки или инфо.
function tabKey(path) {
  if (!path || path === "/") return "home";
  if (path.indexOf("/citats") === 0) return "citats";
  if (path.indexOf("/chat") === 0) return "chat";
  if (path.indexOf("/videos") === 0 || path.indexOf("/press") === 0) return "media";
  if (path.indexOf("/game") === 0) return "game";
  if (path.indexOf("/characters") === 0) return "chars";
  if (path.indexOf("/saved") === 0) return "saved";
  return "about";
}

// paint: Роутер экрана: по hash собирает разметку, гасит чужие игры и вне карты двора зовёт closeYardWorld.
function paint() {
  var r = route();
  if (r !== "/characters/map" && r !== "/characters/map/") closeYardWorld();
  try { noteAchVisit(r); } catch (eVis) {}
  try { maybePlayHolidayAnim(r); } catch (eHol) {}
  try { maybeAd(); } catch (eAd) {}
  var avNow = r === "/game/av" || r.indexOf("/game/av") === 0;
  var arkNow = r === "/game/ark" || r.indexOf("/game/ark") === 0;
  var ytNow = r === "/game/yt" || r.indexOf("/game/yt") === 0;
  var stoNow = r === "/game/sto" || r.indexOf("/game/sto") === 0;
  var svoyaNow = r === "/game/svoya" || r.indexOf("/game/svoya") === 0;
  var paraNow = r === "/paradnaya" || r === "/paradnaya/";
  var worldNow = !!document.getElementById("yw-overlay");
  if (!(avNow || arkNow || ytNow || stoNow)) window._yurecMatch = false;
  var svoyaLive = svoyaNow && svoyaUi && ["board", "q", "gap", "bet", "auc"].indexOf(svoyaUi.screen) >= 0;
  var playNow = (!!(avNow || arkNow || ytNow || stoNow) && !!window._yurecMatch) || svoyaLive;
  try {
    document.documentElement.classList.toggle("av-nodock", playNow || svoyaNow || worldNow || paraNow);
    document.body.classList.toggle("av-nodock", playNow || svoyaNow || worldNow || paraNow);
  } catch (e) {}
  try {
    if (window.YurecNative && window.YurecNative.setImmersive) window.YurecNative.setImmersive(playNow || paraNow || !!(worldNow && document.getElementById("yw-overlay").classList.contains("is-full")));
  } catch (eImm) {}
  if (!avNow) stopAv();
  if (!arkNow) stopArk();
  if (!ytNow) stopYt();
  if (!stoNow) stopSto();
  if (r.indexOf("/game") === 0) {
    var lastGame = "/game";
    if (r === "/game/av" || r.indexOf("/game/av") === 0) lastGame = "/game/av";
    else if (r === "/game/ark" || r.indexOf("/game/ark") === 0) lastGame = "/game/ark";
    else if (r === "/game/yt" || r.indexOf("/game/yt") === 0) lastGame = "/game/yt";
    else if (r === "/game/sto" || r.indexOf("/game/sto") === 0) lastGame = "/game/sto";
    else if (r === "/game/svoya" || r.indexOf("/game/svoya") === 0) lastGame = "/game/svoya";
    else if (r.indexOf("/game/crossword") === 0) lastGame = "/game/crosswords";
    else if (r.indexOf("/game/") === 0) lastGame = "/game/quest";
    try { sessionStorage.setItem("yurec-game-last", lastGame); } catch (e) {}
  }
  var onCharList = r === "/characters" || r === "/characters/";
  if (!onCharList) qReset();
  var same = r === lastRoute;
  yxMotion = "none";
  if (!same) yxMotion = yxKind(lastRoute, r);
  else if (gForceTop) yxMotion = "fade";
  if (yxHeavy(lastRoute) || yxHeavy(r)) yxMotion = "none";
  else if ((yxMotion === "push" || yxMotion === "pop") && window.scrollY > 24) yxMotion = "fade";
  if ((r === "/citats" || r === "/citats/") && !same) citatOrder = null;
  var chipsNow = document.querySelector(".chips");
  if (chipsNow) chipMap[lastRoute] = chipsNow.scrollLeft;
  if (!same) {
    try { scrollMap[lastRoute] = window.scrollY; } catch (e) {}
    var a = tabKey(lastRoute), b = tabKey(r);
    if (a !== b) { state.q = ""; state.mq = ""; }
    if (a === "media" && b === "media") state.mq = "";
  }
  if (r.indexOf("/settings") !== 0) { wipeReadAsk = false; wipeCharAsk = false; wipeBakAsk = false; }
  if (r.indexOf("/about") !== 0) aboutEgg = false;
  var root = document.getElementById("app");
  var m = r.match(/^\/story\/([^/]+)/);
  if (m) {
    yxPut(root, renderStory(decodeURIComponent(m[1])), same);
    bindStory(decodeURIComponent(m[1]));
    lastRoute = r;
    window.scrollTo(0, 0);
    return;
  }
  var vm = r.match(/^\/videos\/([^/]+)/);
  var vmc = r.match(/^\/videos\/cards\/([^/]+)/);
  if (vmc) { yxPut(root, renderPostcardView(decodeURIComponent(vmc[1])), same); bindMedia(); }
  else if (vm) { yxPut(root, renderVideos(decodeURIComponent(vm[1])), same); bindMedia(); }
  else if (r.indexOf("/videos") === 0) { yxPut(root, renderVideos(), same); bindMedia(); }
  else if (r.indexOf("/press/") === 0) {
    yxPut(root, renderPressIssue(decodeURIComponent((r.split("/")[2] || "").split("?")[0])), same);
    bindPress();
  }
  else if (r.indexOf("/citats") === 0) yxPut(root, renderCitats(), same);
  else if (r.indexOf("/chat") === 0) { yxPut(root, renderChat(), same); bindChat(); }
  else if (r.indexOf("/saved") === 0) yxPut(root, renderSaved(), same);
  else if (r.indexOf("/ideas") === 0) yxPut(root, renderIdeas(), same);
  else if (r.indexOf("/apk") === 0) yxPut(root, renderApk(), same);
  else if (r.indexOf("/passport") === 0) { yxPut(root, renderPassport(), same); bindPassport(); }
  else if (r.indexOf("/zashkvary") === 0) { yxPut(root, renderZashkvary(), same); bindZashkvary(); }
  else if (r.indexOf("/changelog") === 0) yxPut(root, renderChangelog(), same);
  else if (r.indexOf("/offline") === 0) {
    if (!isPaid()) {
      yxPut(root, renderDonate(), same);
      bindDonate();
    } else {
      yxPut(root, renderOffline(), same);
      bindOfflinePage();
    }
  }
  else if (r.indexOf("/donate") === 0) {
    if (r !== lastRoute) donateAgain = false;
    yxPut(root, renderDonate(), same);
    bindDonate();
  }
  else if (r.indexOf("/settings") === 0) { yxPut(root, renderSettings(), same); bindSettings(); }
  else if (r.indexOf("/about") === 0) { yxPut(root, renderAbout(), same); bindAbout(); }
  else if (r.indexOf("/channel") === 0) yxPut(root, renderChannel(), same);
  else if (r === "/wall" || r === "/wall/") { yxPut(root, renderWall(), same); bindWall(); }
  else if (r === "/paradnaya" || r === "/paradnaya/") yxPut(root, renderParadnaya(), same);
  else if (r === "/characters/map" || r === "/characters/map/") {
    yxPut(root, renderYardMap(), same);
    bindYardMap();
  } else if (r.indexOf("/characters/") === 0) {
    yxPut(root, renderCharacter(decodeURIComponent(r.split("/")[2] || "")), same);
    bindCharacter();
  } else if (r.indexOf("/characters") === 0) {
    yxPut(root, renderCharacters(), same);
    bindCharacters();
  } else if (r === "/game" || r === "/game/") {
    yxPut(root, renderGamesHub(), same);
    bindGameHub();
  } else if (r === "/game/av" || r === "/game/av/") {
    if (!same || !document.getElementById("av-root")) {
      yxPut(root, renderAv(), same);
      bindAv();
    }
  } else if (r === "/game/ark" || r === "/game/ark/") {
    if (!same || !document.getElementById("ark-root")) {
      yxPut(root, renderArk(), same);
      bindArk();
    }
  } else if (r === "/game/yt" || r === "/game/yt/") {
    if (!same || !document.getElementById("yt-root")) {
      yxPut(root, renderYt(), same);
      bindYt();
    }
  } else if (r === "/game/sto" || r === "/game/sto/") {
    if (!same || !document.getElementById("sto-root")) {
      yxPut(root, renderSto(), same);
      bindSto();
    }
  } else if (r === "/game/svoya" || r === "/game/svoya/") {
    yxPut(root, renderSvoya(), same);
    bindSvoya();
  } else if (r === "/game/quest" || r === "/game/quest/") {
    yxPut(root, renderQuestHub(), same);
  } else if (r === "/game/crosswords" || r === "/game/crosswords/") {
    yxPut(root, renderCrosswordsHub(), same);
  } else if (r === "/game/shhd" || r === "/game/shhd/") {
    yxPut(root, renderShhd(), same);
    bindShhd();
  } else if (r.indexOf("/game/") === 0) {
    var lid = decodeURIComponent((r.split("/")[2] || "").split("?")[0]);
    if (getCrossword(lid)) {
      setCrossword(lid);
      if (!same) cwPhase = (cwIsSolved() && cwPhase !== "play") ? "title" : cwPhase;
      yxPut(root, renderCrossword(), same);
      bindCrossword();
    } else {
      setLevel(lid);
      if (!same) gPhase = "title";
      yxPut(root, renderGame(), same);
      bindGame();
    }
  } else {
    yxPut(root, renderHome(), same);
    bindHome();
  }
  if (r === "/" || r.indexOf("/videos") === 0 || r.indexOf("/press") === 0 || r.indexOf("/saved") === 0 || r.indexOf("/citats") === 0 || r.indexOf("/game") === 0 || r.indexOf("/characters") === 0) {
    if (r.indexOf("/story") !== 0) state.returnTo = r;
  }
  lastRoute = r;
  bindReadToggles();
  var y = gForceTop ? 0 : (same ? window.scrollY : (scrollMap[r] || 0));
  if (gForceTop) {
    try { scrollMap[r] = 0; } catch (e) {}
    gForceTop = false;
  }
  window.setTimeout(function () {
    window.scrollTo(0, y);
    var chipsAfter = document.querySelector(".chips");
    if (chipsAfter && chipMap[r] != null) chipsAfter.scrollLeft = chipMap[r];
    updateTotop();
    try { evaluateAchievements(); } catch (errAch) {}
    try { maybeStartTour(); } catch (errTour) {}
    try { maybeNews(); } catch (errNews) {}
    try { maybeLike(); } catch (errLike) {}
    try { maybeShout(); } catch (errShout) {}
  }, 0);
}

var zOpen = false;
var zGallery = null;
var zIndex = 0;
var zSrc = "";
var zSync = null;
var zScale = 1;
var zX = 0;
var zY = 0;
var zMoved = false;
var zSwiped = false;
var zStartDist = 0;
var zStartScale = 1;
var zLastX = 0;
var zLastY = 0;
var zStartX = 0;
var zStartY = 0;
var zBound = false;
var zFlipping = false;

// zLeaf: Узел листа зума. Нет #zoom — null.
function zLeaf() {
  var el = document.getElementById("zoom");
  return el ? el.querySelector(".zoom-leaf") : null;
}
// zImg: Картинка внутри зума.
function zImg() {
  var el = document.getElementById("zoom");
  return el ? el.querySelector("img") : null;
}

// openZoom: Открывает картинку, можно с галереей. Отмечает флаг zoom.
function openZoom(src, gallery, index, syncFn) {
  try { noteAchFlag("zoom"); } catch (eZ) {}
  zEnsure();
  zGallery = gallery && gallery.length ? gallery : null;
  zIndex = index || 0;
  zSync = typeof syncFn === "function" ? syncFn : null;
  zSrc = zGallery ? zGallery[zIndex] || src : src;
  zFlipping = false;
  var leaf = zLeaf();
  if (leaf) leaf.className = "zoom-leaf";
  zReset();
  var el = document.getElementById("zoom");
  var img = zImg();
  if (img) img.src = zSrc;
  el.style.display = "block";
  el.className = "zoom on";
  zOpen = true;
}
// closeZoom: Закрывает зум и сбрасывает масштаб.
function closeZoom() {
  zOpen = false;
  zGallery = null;
  zSync = null;
  zFlipping = false;
  zReset();
  var el = document.getElementById("zoom");
  if (el) {
    el.style.display = "none";
    el.className = "zoom";
  }
}

// zReset: Масштаб 1 и сдвиг в ноль, затем zApply.
function zReset() {
  zScale = 1;
  zX = 0;
  zY = 0;
  zMoved = false;
  zSwiped = false;
  zApply();
}
// zApply: Пишет transform картинки из масштаба и сдвига.
function zApply() {
  var el = document.getElementById("zoom");
  if (!el) return;
  var img = el.querySelector("img");
  if (!img) return;
  img.style.transform = "translate(" + zX + "px," + zY + "px) scale(" + zScale + ")";
}
// zShow: Ставит src текущей картинки галереи и сбрасывает жест.
function zShow(dir) {
  if (zGallery && zGallery.length) {
    if (zIndex < 0) zIndex = 0;
    if (zIndex > zGallery.length - 1) zIndex = zGallery.length - 1;
    zSrc = zGallery[zIndex];
  }
  var img = zImg();
  if (img) img.src = zSrc;
  zReset();
  if (zSync) zSync(zIndex);
}
// zFlip: Листает галерею с анимацией. Край или повтор того же кадра выходит.
function zFlip(dir, nextIndex) {
  if (zFlipping) return;
  if (!zGallery || nextIndex < 0 || nextIndex > zGallery.length - 1) return;
  if (nextIndex === zIndex) return;
  var leaf = zLeaf();
  var img = zImg();
  if (!leaf || !img) {
    zIndex = nextIndex;
    zShow();
    return;
  }
  zFlipping = true;
  leaf.className = "zoom-leaf " + (dir === 1 ? "turn-next" : "turn-prev");
  window.setTimeout(function () {
    zIndex = nextIndex;
    zSrc = zGallery[zIndex];
    img.src = zSrc;
    zReset();
    if (zSync) zSync(zIndex);
  }, 220);
  window.setTimeout(function () {
    leaf.className = "zoom-leaf";
    zFlipping = false;
  }, 480);
}
// zTouches: Список пальцев события. Нет touches — пустой массив.
function zTouches(e) {
  return e.touches || [];
}
// zDist: Расстояние между двумя пальцами. Для щипка.
function zDist(a, b) {
  var dx = a.clientX - b.clientX;
  var dy = a.clientY - b.clientY;
  return Math.sqrt(dx * dx + dy * dy);
}
// zEnsure: Создаёт #zoom один раз и вешает щипок, свайп и закрытие.
function zEnsure() {
  var el = document.getElementById("zoom");
  if (!el) {
    el = document.createElement("div");
    el.id = "zoom";
    el.className = "zoom";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-label", "Просмотр");
    el.innerHTML = "<div class='zoom-leaf'><img alt='' draggable='false' /></div>";
    document.body.appendChild(el);
  } else if (!el.querySelector(".zoom-leaf")) {
    var old = el.querySelector("img");
    el.innerHTML = "<div class='zoom-leaf'><img alt='' draggable='false' /></div>";
    if (old && old.src) {
      var nimg = el.querySelector("img");
      if (nimg) nimg.src = old.src;
    }
  }
  if (zBound) return;
  zBound = true;
  el.addEventListener("touchstart", function (e) {
    if (!zOpen) return;
    var t = zTouches(e);
    zMoved = false;
    zSwiped = false;
    if (t.length === 1) {
      zLastX = t[0].clientX;
      zLastY = t[0].clientY;
      zStartX = t[0].clientX;
      zStartY = t[0].clientY;
    } else if (t.length >= 2) {
      zStartDist = zDist(t[0], t[1]);
      zStartScale = zScale;
    }
  }, { passive: true });
  el.addEventListener("touchmove", function (e) {
    if (!zOpen) return;
    var t = zTouches(e);
    if (t.length >= 2) {
      if (e.cancelable) e.preventDefault();
      zMoved = true;
      var d = zDist(t[0], t[1]);
      if (zStartDist > 8) {
        zScale = zStartScale * (d / zStartDist);
        if (zScale < 1) zScale = 1;
        if (zScale > 5) zScale = 5;
        if (zScale <= 1.02) { zScale = 1; zX = 0; zY = 0; }
        zApply();
      }
      return;
    }
    if (t.length !== 1) return;
    var dx = t[0].clientX - zLastX;
    var dy = t[0].clientY - zLastY;
    zLastX = t[0].clientX;
    zLastY = t[0].clientY;
    if (Math.abs(dx) + Math.abs(dy) > 6) zMoved = true;
    if (zScale > 1.05) {
      if (e.cancelable) e.preventDefault();
      zX += dx;
      zY += dy;
      zApply();
    }
  }, { passive: false });
  el.addEventListener("touchend", function (e) {
    if (!zOpen) return;
    var t = zTouches(e);
    if (t.length >= 2) {
      zStartDist = zDist(t[0], t[1]);
      zStartScale = zScale;
      return;
    }
    if (t.length === 1) {
      zLastX = t[0].clientX;
      zLastY = t[0].clientY;
      zStartScale = zScale;
      return;
    }
    if (zMoved && zScale <= 1.05 && zGallery && zGallery.length > 1 && !zFlipping) {
      var dx = zLastX - zStartX;
      var dy = zLastY - zStartY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) + 8) {
        zSwiped = true;
        zFlip(dx < 0 ? 1 : -1, zIndex + (dx < 0 ? 1 : -1));
      }
    }
  });
  el.addEventListener("click", function (e) {
    e.stopPropagation();
    if (zSwiped) { zSwiped = false; return; }
    if (zMoved) return;
    if (zScale > 1.05) return;
    if (zFlipping) return;
    closeZoom();
  });
  el.addEventListener("pointerdown", function (e) {
    if (!zOpen || e.pointerType === "touch") return;
    if (e.pointerType !== "mouse" && e.isPrimary === false) return;
    zMoved = false;
    zSwiped = false;
    zLastX = e.clientX;
    zLastY = e.clientY;
    zStartX = e.clientX;
    zStartY = e.clientY;
  });
  el.addEventListener("pointerup", function (e) {
    if (!zOpen || e.pointerType === "touch") return;
    if (zFlipping) return;
    var dx = e.clientX - zStartX;
    var dy = e.clientY - zStartY;
    if (zScale <= 1.05 && zGallery && zGallery.length > 1 && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) + 8) {
      zSwiped = true;
      zFlip(dx < 0 ? 1 : -1, zIndex + (dx < 0 ? 1 : -1));
    }
  });
}

// parentPath: Куда вести «назад» с этого маршрута. Рассказ возвращает state.returnTo.
function parentPath(r) {
  if (r.indexOf("/press/") === 0) return "/videos/press";
  if (r.indexOf("/offline") === 0) return "/donate";
  if (r.indexOf("/story/") === 0) return state.returnTo || "/";
  if (r === "/paradnaya" || r === "/paradnaya/") return "/wall";
  if (r === "/wall" || r === "/wall/") return "/characters";
  if (r.indexOf("/characters/") === 0) {
    if (r === "/characters/map" || r === "/characters/map/") return "/characters";
    return "/characters";
  }
  if (r === "/game/crosswords" || r === "/game/crosswords/") return "/game";
  if (r.indexOf("/game/crossword") === 0) return "/game/crosswords";
  if (r.indexOf("/game/") === 0) return "/game";
  if (r.indexOf("/videos/") === 0) return "/videos";
  if (r === "/videos" || r === "/game" || r === "/characters" || r === "/citats" || r === "/saved" || r === "/about" || r === "/donate" || r === "/offline" || r === "/changelog" || r === "/apk" || r === "/ideas" || r === "/channel" || r === "/settings" || r === "/passport" || r === "/zashkvary") return "/";
  return "/";
}

var tourOn = false;
var tourIdx = 0;
var tourTriedAuto = false;
var TOUR_STEPS = [
  { id: "hello", path: "/", title: "Алё, двор открыт", text: "Это Жизнь Юрца. Сборник с Шотмана: рассказы, ролики, игры и болтовня. Сейчас коротко по важным местам, в том числе туда, куда сам не догадаешься зайти. Дойдёшь до конца — двор выдаст медаль. Смахнёшь раньше — медали нет." },
  { id: "brand", path: "/", target: "brand", title: "Шапка", text: "Слева баннер двора: тап — картинка на весь экран. Справа солнце или луна меняет тему. Шестерёнка — настройки. Заблудился — всегда сюда." },
  { id: "citat", path: "/", target: "citat-day", title: "Цитата дня", text: "Каждый заход новая. Тап по тексту открывает цитатник: фраза ведёт в рассказ, откуда ор. Кнопка «Открытка» собирает картинку в галерею. Если кнопки нет — открытки выключены в настройках." },
  { id: "find", path: "/", target: "home-tools", title: "Поиск сборника", text: "Поле ищет по текстам. Чипы режут на серии, песни, визиты и бонусы. «Случайный» кидает в любой рассказ. Сортировка крутит порядок: старые, новые, по алфавиту. В самом рассказе есть «прочитано», закладка и лупа на картинке. Ушёл на середине — здесь появится «Продолжить»." },
  { id: "media", path: "/videos", target: "media-grid", title: "Медиа", text: "Плитки: видео, шортсы, песни, газета, звонки. Внутри свой поиск и сортировка. У ролика бывает скачивание — тогда смотрится без сети. Газета листается разворотами. Нижняя полоска разделов появляется, когда уже зашёл внутрь." },
  { id: "games", path: "/game", target: "game-card", title: "Игры двигаются", text: "Зажми карточку примерно на полсекунды и тащи — игры меняются местами. Короткий тап открывает, не двигает. Заводской порядок вернёт кнопка внизу или пункт в настройках. В Помойкоболе и Алконоиде «ПАУЗА» справа от названия. В кроссворде «?» открывает одну букву, от пяти до семи раз. В «Юрца игре» кот и аукцион спрятаны, пока клетку не вскроешь." },
  { id: "pass", path: "/game", target: "game-pass", title: "Паспорт двора", text: "Сводка: что прочитано, какие уровни отбиты, сколько зашкваров открыто. Это не настройки. Сюда, когда хочешь увидеть двор целиком, а не крутить тумблеры." },
  { id: "map", path: "/characters", target: "yard-map", title: "Карта и стена", text: "Карта: сначала город, потом двор, потом трёшка. Жми на огни — откроется точка и карточка героя. Кнопка «3D-визуализация» крутит тот же двор глобусом. Под картой «Стена подъезда»: мел только на этом телефоне, чужих надписей нет. Там же «Посетить парадную» — 3D-тур по тамбуру, этажам и лифту. Надписи уезжают вместе со справкой из настроек." },
  { id: "chars", path: "/characters", target: "char-card", title: "Карточки героев", text: "Короткий тап открывает героя: биография и ещё фразы, если жать на цитату. Зажми карточку и тащи — порядок меняется, как у игр. Чипы сверху режут двор, банду, семью и остальное. Сбросить порядок можно в настройках, пункт «Герои»." },
  { id: "zash", path: "/zashkvary", target: "zash-board", title: "Зашквары", text: "Медали. Часть за подвиг, часть за то, что просто ткнул не туда. Закрытая показывает подсказку, открытая — картинку, ор и дату. Двор выдаёт сам, руками список не отмечают. Если кнопки внизу нет — вход через «Инфо»." },
  { id: "chat", path: "/chat", target: "chat-box", title: "Юрец AI", text: "Пишешь — орёт в ответ. Есть «Разговор» и «SMS-ки». Чипы подставляют готовый вопрос. Шаринг сохраняет переписку. По умолчанию чат сгорает, когда закрыл сборник: хранение включается в настройках. Кнопку чата можно убрать сверху или снизу." },
  { id: "info", path: "/about", target: "about-links", title: "Инфо", text: "Канал, донат, журнал версий, идеи, паспорт и зашквары. Название саги можно потыкать — двор это замечает, но не говорит, сколько раз. Иконку приложения и подпись ярлыка меняют в настройках." },
  { id: "set-find", path: "/settings", target: "set-search", bare: true, title: "Поиск настроек", text: "Настроек много. Поле сверху прячет карточки, в которых нет твоих слов. «Ё» и «е» для него одно и то же. Несколько слов ищутся сразу все." },
  { id: "set-look", path: "/settings", target: "set-theme", bare: true, title: "Тема и шрифт", text: "Светлая, тёмная, чёрная, сепия или как в системе. Ниже — размер и стиль шрифта в читалке: стандартный, системный или один из обычных. Солнце в шапке крутит тему, не заходя сюда." },
  { id: "set-post", path: "/settings", target: "set-post", bare: true, title: "Открытка", text: "Шрифт, свой текст или цитата дня, чья картинка, JPG или PNG, папка в галерее. Можно выключить совсем. Фон и узор — случайные каждый раз или закреплённые. PNG тяжелее, JPG надёжнее." },
  { id: "set-dock", path: "/settings", target: "set-dock", bare: true, title: "Нижнее меню и быт", text: "Закладки, цитатник, зашквары и инфо можно убрать из нижнего ряда. По умолчанию цитатник и закладки спрятаны: цитатник всё равно открывается с цитаты дня, закладка ставится в рассказе. Рядом лежат звук, вибрация, «не гасить экран», полоса в тексте, виджет на стол и справка двора — файл, которым двор переезжает на другой телефон." },
  { id: "medal", path: "/settings", target: "set-tour", bare: true, title: "Медаль двора", text: "Обучение само больше не вылезет. Ещё раз — эта кнопка. Раз дошёл до конца, а не смахнул, двор выдаёт зашквар «Экскурсия». Он уже твой." }
];


// tourSeen: Экскурсия уже досмотрена: TOUR_KEY равен 2.
function tourSeen() {
  try { return localStorage.getItem(TOUR_KEY) === "2"; } catch (e) { return true; }
}
// markTourSeen: Пишет TOUR_KEY = 2. Повторно экскурсия сама не встанет.
function markTourSeen() {
  try { localStorage.setItem(TOUR_KEY, "2"); } catch (e) {}
}
// shouldAutoTour: Показывать ли экскурсию сама. Уже виденное, чтения и победы её гасят. TOUR_KEY = 1 ещё можно.
function shouldAutoTour() {
  if (tourSeen()) return false;
  try {
    if (localStorage.getItem(TOUR_KEY) === "1") return true;
    if (localStorage.getItem("yurec-last")) return false;
    var read = JSON.parse(localStorage.getItem(READ_KEY) || "[]");
    if (read && read.length) return false;
    var av = localStorage.getItem("yurec-av-wins");
    if (av && av !== "{}" && av !== "null") return false;
    if (localStorage.getItem(PAID_KEY) === "1") return false;
  } catch (e) { return false; }
  return true;
}
// tourNorm: Путь экскурсии без query и хвостового слэша.
function tourNorm(p) {
  var x = String(p || "/").split("?")[0];
  if (x.length > 1 && x.charAt(x.length - 1) === "/") x = x.slice(0, -1);
  return x || "/";
}
// tourFocus: Прокручивает к шагу и на время отпускает замок модалки, чтобы страница уехала.
function tourFocus(el) {
  var top = document.body.style.top || "";
  if (document.documentElement.classList.contains("modal-lock")) {
    modalLockY = top ? Math.abs(parseInt(top, 10) || 0) : (window.scrollY || 0);
    lockModal(false);
  }
  if (el) {
    var b = el.getBoundingClientRect();
    window.scrollTo(0, Math.max(0, b.top + (window.scrollY || 0) - 120));
  } else {
    window.scrollTo(0, 0);
  }
  lockModal(true);
}
// tourHole: Видимый кусок цели. Высокий блок не растягивает дырку за экран — карточке нужно место.
function tourHole(el) {
  if (!el || !el.getBoundingClientRect) return null;
  var b = el.getBoundingClientRect();
  if (b.width < 4 || b.height < 4) return null;
  var pad = 6;
  var vw = window.innerWidth || 0;
  var vh = window.innerHeight || 0;
  var top = Math.max(8, b.top - pad);
  var left = Math.max(8, b.left - pad);
  var right = Math.min(vw - 8, b.right + pad);
  var bottom = Math.min(vh - 8, b.bottom + pad);
  var maxH = Math.max(48, Math.round(vh * 0.46));
  if (bottom - top > maxH) {
    bottom = top + maxH;
    if (bottom > vh - 8) {
      bottom = vh - 8;
      top = Math.max(8, bottom - maxH);
    }
  }
  var width = right - left;
  var height = bottom - top;
  if (width < 8 || height < 8) return null;
  return {
    top: top,
    left: left,
    width: width,
    height: height,
    r: Math.min(18, Math.round(Math.min(b.width, b.height) / 4) + 8)
  };
}
// startTour: Включает экскурсию с первого шага. force стирает TOUR_KEY.
function startTour(force) {
  if (force) {
    try { localStorage.removeItem(TOUR_KEY); } catch (e) {}
  }
  tourOn = true;
  tourIdx = 0;
  drawTour();
}
// stopTour: Гасит экскурсию, помечает просмотренной и снимает замок.
function stopTour(award) {
  tourOn = false;
  tourIdx = 0;
  markTourSeen();
  lockModal(false);
  var el = document.getElementById("tour-root");
  if (el && el.parentNode) el.parentNode.removeChild(el);
  if (award) {
    try { noteAchFlag("tour"); } catch (e2) {}
  }
}
// tourShadeHtml: Четыре плашки вокруг дырки. Нет дырки — пусто, затемнение сплошное.
function tourShadeHtml(hole) {
  if (!hole) return "";
  var t = Math.round(hole.top);
  var l = Math.round(hole.left);
  var w = Math.round(hole.width);
  var h = Math.round(hole.height);
  var r = hole.r;
  return '<div class="tour-shade" style="top:0;left:0;right:0;height:' + t + 'px"></div>' +
    '<div class="tour-shade" style="top:' + t + "px;left:0;width:" + Math.max(0, l) + "px;height:" + h + 'px"></div>' +
    '<div class="tour-shade" style="top:' + t + "px;left:" + (l + w) + "px;right:0;height:" + h + 'px"></div>' +
    '<div class="tour-shade" style="top:' + (t + h) + 'px;left:0;right:0;bottom:0"></div>' +
    '<div class="tour-ring" style="top:' + t + "px;left:" + l + "px;width:" + w + "px;height:" + h + "px;border-radius:" + r + 'px"></div>';
}
// tourArmImages: Когда картинки шага догрузились, пересчитывает drawTour, чтобы дырка села.
function tourArmImages(el) {
  if (!el) return;
  var imgs = el.querySelectorAll("img");
  var i;
  for (i = 0; i < imgs.length; i++) {
    if (imgs[i].complete) continue;
    imgs[i].addEventListener("load", function () {
      if (tourOn) drawTour();
    }, { once: true });
  }
}
// drawTour: Рисует текущий шаг. Если маршрут не тот — уходит go на нужный и рисует снова.
function drawTour() {
  if (!tourOn) return;
  if (tourIdx >= TOUR_STEPS.length) tourIdx = TOUR_STEPS.length - 1;
  if (tourIdx < 0) tourIdx = 0;
  var cur = TOUR_STEPS[tourIdx];
  var want = tourNorm(cur.path || "/");
  if (want === "/settings" && settingsQuery) {
    settingsQuery = "";
    if (tourNorm(route()) === "/settings") {
      paint();
      return;
    }
  }
  if (tourNorm(route()) !== want) {
    go(want);
    return;
  }
  var el = cur.target ? document.querySelector('[data-tour="' + cur.target + '"]') : null;
  // Клавиатура сжимает высоту, и карточка уезжает. На шаге поле не должно быть в фокусе.
  var ae = document.activeElement;
  if (ae && ae.blur && (ae.tagName === "INPUT" || ae.tagName === "TEXTAREA")) {
    try { ae.blur(); } catch (eBlur) {}
  }
  tourFocus(el);
  el = cur.target ? document.querySelector('[data-tour="' + cur.target + '"]') : null;
  var hole = (cur && cur.bare) ? null : tourHole(el);
  var last = tourIdx >= TOUR_STEPS.length - 1;
  var root = document.getElementById("tour-root");
  if (!root) {
    root = document.createElement("div");
    root.id = "tour-root";
    root.className = "tour";
    document.body.appendChild(root);
  }
  var placeCard = !!hole;
  var cardStyle = "";
  var cardClass = "tour-card";
  if (!hole) cardClass += " tour-card-mid";
  var html = '<button type="button" class="tour-dim" aria-label="Пропустить обучение"></button>';
  html += tourShadeHtml(hole);
  html += '<div class="' + cardClass + '" style="' + cardStyle + '">' +
    '<p class="tour-kicker">Обучение · ' + (tourIdx + 1) + " / " + TOUR_STEPS.length + "</p>" +
    '<p class="tour-title">' + esc(cur.title) + "</p>" +
    '<p class="tour-text">' + esc(cur.text) + "</p>" +
    '<div class="tour-row">' +
      '<button type="button" class="tour-skip" id="tour-skip">' + (last ? "Без медали" : "Пропустить") + "</button>" +
      (tourIdx > 0 ? '<button type="button" class="tour-next ghost" id="tour-back">Назад</button>' : "") +
      '<button type="button" class="tour-next" id="tour-next">' + (last ? "Забрать медаль" : "Дальше") + "</button>" +
    "</div></div>";
  root.innerHTML = html;
  if (placeCard) {
    var card = root.querySelector(".tour-card");
    if (card) {
      var vh = window.innerHeight || 0;
      var ch = card.offsetHeight || 0;
      var gap = 10;
      var below = hole.top + hole.height + gap;
      var above = hole.top - gap - ch;
      var top = 8;
      if (below + ch <= vh - 8) top = below;
      else if (above >= 8) top = above;
      card.style.top = Math.round(top) + "px";
    }
  }
  var skip = document.getElementById("tour-skip");
  var next = document.getElementById("tour-next");
  var back = document.getElementById("tour-back");
  var dim = root.querySelector(".tour-dim");
  if (skip) skip.onclick = function () { stopTour(false); };
  if (dim) dim.onclick = function () { stopTour(false); };
  if (back) back.onclick = function () { tourIdx = Math.max(0, tourIdx - 1); drawTour(); };
  if (next) next.onclick = function () {
    if (last) stopTour(true);
    else { tourIdx += 1; drawTour(); }
  };
  tourArmImages(el);
}
// maybeStartTour: Один раз за запуск решает, звать ли startTour. Уже идущую просто перерисовывает.
function maybeStartTour() {
  if (tourOn) { drawTour(); return; }
  if (tourTriedAuto) return;
  tourTriedAuto = true;
  if (shouldAutoTour()) window.setTimeout(function () { startTour(false); }, 500);
}
var NEWS_KEY = "yurec-news";
// newsRow: Запись APP.history той же версии, что APP.version. Нет — undefined.
function newsRow() {
  var hist = (APP && APP.history) || [];
  var ver = (APP && APP.version) || "";
  var i;
  for (i = 0; i < hist.length; i++) if (hist[i] && hist[i].version === ver) return hist[i];
  return hist[0] || null;
}
// markNews: Помечает новость версии прочитанной: NEWS_KEY = текущая версия.
function markNews() {
  try { localStorage.setItem(NEWS_KEY, (APP && APP.version) || ""); } catch (e) {}
}
// closeNews: Снимает окно новостей и замок прокрутки.
function closeNews() {
  var el = document.getElementById("news-root");
  if (el && el.parentNode) el.parentNode.removeChild(el);
  try { lockModal(false); } catch (e) {}
}
// showNews: Окно «что нового», если есть пункты. Во время экскурсии не встаёт.
function showNews() {
  if (tourOn || document.getElementById("news-root") || document.getElementById("tour-root")) return;
  var row = newsRow();
  if (!row) { markNews(); return; }
  var items = row.items || [];
  var html = '<div class="news-card" role="dialog" aria-label="Что нового">' +
    '<p class="kicker">Что нового</p><h3>Версия ' + esc(row.version || "") + "</h3><ul class=\"news-list\">";
  var i;
  for (i = 0; i < items.length; i++) html += "<li>" + esc(items[i]) + "</li>";
  html += '</ul><button type="button" class="btn wide gold" id="news-ok">Понятно</button>' +
    '<button type="button" class="btn wide" id="news-all">Вся история</button></div>';
  var root = document.createElement("div");
  root.id = "news-root";
  root.className = "news-root";
  root.innerHTML = html;
  document.body.appendChild(root);
  try { lockModal(true); } catch (eLock) {}
  var ok = document.getElementById("news-ok");
  var all = document.getElementById("news-all");
  if (ok) ok.onclick = function () {
    markNews();
    closeNews();
    try {
      var ver = (APP && APP.version) || "";
      if (ver === "2.05" && !localStorage.getItem("yurec-ny-greet-shown")) {
        localStorage.setItem("yurec-ny-greet-shown", "1");
        window.setTimeout(showNyGreeting, 300);
      }
      if (ver === "2.10") window.setTimeout(function(){ showAd("reklama1"); }, 400);
    } catch (eG) {}
  };
  if (all) all.onclick = function () { markNews(); closeNews(); go("/changelog"); };
}
// Global haptic + visual on interactive elements
document.addEventListener("click", function(e) {
  var t = e.target;
  if (!t) return;
  var el = t.closest("button, a.btn, a.iconbtn, .set-switch, .dock a, .subnav a, .mtile, .card");
  if (el) {
    haptic(10);
    el.classList.add("is-pressed");
    setTimeout(function(){ el.classList.remove("is-pressed"); }, 120);
  }
}, true);
// maybeNews: Показывает новость, если версия ещё не в NEWS_KEY. Экскурсия важнее и помечает новость сама.
function maybeNews() {
  if (tourOn || document.getElementById("tour-root")) return;
  if (shouldAutoTour()) { markNews(); return; }
  var ver = (APP && APP.version) || "";
  var seen = "";
  try { seen = localStorage.getItem(NEWS_KEY) || ""; } catch (e) {}
  if (!ver || seen === ver) return;
  showNews();
}
var LIKE_KEY = "yurec-like-at";
var LIKE_WEEK = 7 * 24 * 60 * 60 * 1000;
// markLike: Пишет LIKE_KEY текущим временем. Следующий вопрос будет через неделю.
function markLike() {
  try { localStorage.setItem(LIKE_KEY, String(Date.now())); } catch (e) {}
}
// closeLike: Снимает окно «нравится».
function closeLike() {
  var el = document.getElementById("like-root");
  if (el && el.parentNode) el.parentNode.removeChild(el);
}
// showLike: Окно оценки: в чат, баг или позже. Не встаёт поверх новостей и экскурсии.
function showLike() {
  if (document.getElementById("like-root") || tourOn || document.getElementById("news-root") || document.getElementById("tour-root")) return;
  var root = document.createElement("div");
  root.id = "like-root";
  root.className = "news-root";
  root.innerHTML = '<div class="news-card" role="dialog" aria-label="Нравится ли приложение">' +
    '<p class="kicker">Раз в неделю</p><h3>Нравится Жизнь Юрца?</h3>' +
    '<p class="subtle" style="margin:0 0 4px">Да — к пожертвованию. Нет — к письму о баге.</p>' +
    '<button type="button" class="btn wide gold" id="like-yes">Да</button>' +
    '<button type="button" class="btn wide" id="like-no">Нет</button></div>';
  document.body.appendChild(root);
  var yes = document.getElementById("like-yes");
  var no = document.getElementById("like-no");
  if (yes) yes.onclick = function () { markLike(); closeLike(); go("/donate"); };
  if (no) no.onclick = function () { markLike(); closeLike(); openBugModal(); };
}
// maybeLike: Спрашивает оценку, если с LIKE_KEY прошла неделя. Первый заход только запоминает время.
function maybeLike() {
  if (tourOn || shouldAutoTour() || document.getElementById("tour-root") || document.getElementById("news-root") || document.getElementById("like-root")) return;
  var at = 0;
  try { at = Number(localStorage.getItem(LIKE_KEY) || 0); } catch (e) {}
  if (!at) { markLike(); return; }
  if (Date.now() - at < LIKE_WEEK) return;
  showLike();
}

// yurecBack: Аппаратная «назад»: окна, ворон, экскурсия, зум, модалки, мир, затем parentPath.
function yurecBack() {
  if (document.getElementById("like-root")) { markLike(); closeLike(); return true; }
  if (document.getElementById("news-root")) { markNews(); closeNews(); return true; }
  if (typeof window.__yurecPlayBack === "function" && window.__yurecPlayBack()) return true;
  if (document.getElementById("raven-joke")) {
    hideRaven();
    return true;
  }
  if (tourOn) {
    if (tourIdx <= 0) stopTour();
    else { tourIdx -= 1; drawTour(); }
    return true;
  }
  if (offOpen) {
    closeOffPlayer();
    return true;
  }
  var allm = document.getElementById("off-all-modal");
  if (allm && allm.style.display === "flex") {
    allm.style.display = "none";
    return true;
  }
  var cheat = document.getElementById("cheat-modal");
  if (cheat && cheat.style.display === "flex") {
    cheat.style.display = "none";
    return true;
  }
  var lock = document.getElementById("legend-lock-modal");
  if (lock && lock.style.display === "flex") {
    lock.style.display = "none";
    lockModal(false);
    return true;
  }
  var book = document.getElementById("cheat-book-modal");
  if (book && book.style.display === "flex") {
    book.style.display = "none";
    lockModal(false);
    return true;
  }
  var adm = document.getElementById("admin-cheat-modal");
  if (adm && adm.style.display === "flex") {
    closeAdminCheat(false);
    return true;
  }
  var paid = document.getElementById("paid-modal");
  if (paid && paid.style.display === "flex") {
    paid.style.display = "none";
    return true;
  }
  var bugm = document.getElementById("bug-modal");
  if (bugm && bugm.style.display === "flex") {
    bugm.style.display = "none";
    return true;
  }
  var devm = document.getElementById("dev-modal");
  if (devm && devm.style.display === "flex") {
    devm.style.display = "none";
    return true;
  }
  if (zOpen) {
    closeZoom();
    return true;
  }
  var r = route();
  if (r === "/characters/map" || r === "/characters/map/") {
    if (yardHardwareBack()) return true;
  }
  if (r && r !== "/") {
    go(parentPath(r));
    return true;
  }
  return false;
}
window.yurecBack = yurecBack;
window.yurecPause = function () {
  try { if (window.__avSave) window.__avSave(); } catch (eSave) {}
  try { if (window.__arkSave) window.__arkSave(); } catch (eSave2) {}
  try { if (window.__ytSave) window.__ytSave(); } catch (eSave3) {}
  if (qAudio) try { qAudio.pause(); } catch (e) {}
  var nodes = document.querySelectorAll("audio,video");
  for (var i = 0; i < nodes.length; i++) try { nodes[i].pause(); } catch (e) {}
};
document.addEventListener("visibilitychange", function () {
  if (document.hidden && window.yurecPause) window.yurecPause();
  if (!document.hidden) applyKeepAwake();
});

// openPaidModal: Окно лицензии. Верный ключ пишет оплату через tryUnlock и зовёт afterUnlock.
function openPaidModal() {
  var el = document.getElementById("paid-modal");
  if (!el) {
    el = document.createElement("div");
    el.id = "paid-modal";
    el.className = "modal";
    el.innerHTML = '<form class="box">' +
      '<p class="ttl">Платный контент: введите лицензионный ключ</p>' +
      '<input id="paid-key" type="text" autocomplete="off" placeholder="ключ" />' +
      '<p class="hint" id="paid-hint">Один раз — и контент открыт навсегда. Это окно больше не появится.</p>' +
      '<div class="row"><button type="button" class="btn ghost" id="paid-cancel">Отмена</button>' +
      '<button type="submit" class="btn yt">Открыть</button></div>' +
      '<button type="button" class="btn gold wide" id="paid-buy" style="margin-top:8px">Купить</button></form>';
    document.body.appendChild(el);
    el.addEventListener("click", function (e) {
      if (e.target === el) el.style.display = "none";
    });
    el.querySelector("#paid-cancel").addEventListener("click", function () { el.style.display = "none"; });
    el.querySelector("#paid-buy").addEventListener("click", function () {
      el.style.display = "none";
      go("/donate");
    });
    el.querySelector("form").addEventListener("submit", function (e) {
      e.preventDefault();
      var v = (document.getElementById("paid-key") || {}).value || "";
      if (tryUnlock(v)) {
        el.style.display = "none";
        try {
          var k = document.getElementById("paid-key");
          if (k && k.blur) k.blur();
        } catch (err) {}
        afterUnlock();
      } else {
        var h = document.getElementById("paid-hint");
        if (h) { h.textContent = "Неверный ключ."; h.className = "hint err"; }
      }
    });
  }
  var inp = document.getElementById("paid-key");
  if (inp) inp.value = "";
  var h = document.getElementById("paid-hint");
  if (h) { h.textContent = "Один раз — и контент открыт навсегда. Это окно больше не появится."; h.className = "hint"; }
  el.style.display = "flex";
  window.setTimeout(function () { if (inp) inp.focus(); }, 50);
}

// boot: Старт оболочки: данные из window, тема, уведомления, жесты и первый paint. Её зовёт страница после скриптов.
function boot() {
  stories = window.STORIES || [];
  videos = window.VIDEOS || [];
  GAME = window.YUREC_GAME || window.GAME || null;
  if (window.YUREC_CROSSWORDS && window.YUREC_CROSSWORDS.length) CWS = window.YUREC_CROSSWORDS;
  else if (window.YUREC_CROSSWORD) CWS = [window.YUREC_CROSSWORD];
  else CWS = [];
  CW = CWS[0] || null;
  LEVELS = window.YUREC_LEVELS || [];
  if (!LEVELS.length && GAME) LEVELS = [GAME];
  if (LEVELS.length) {
    GAME = getLevel("day") || LEVELS[0] || GAME;
    gLevelId = GAME && GAME.id ? GAME.id : "";
  }
  CHARACTERS = window.YUREC_CHARACTERS || window.CHARACTERS || [];
  PRESS = window.YUREC_PRESS || [];
  QUOTES = window.YUREC_QUOTES || [];
  CITATS = window.YUREC_CITATS || [];
  OFFLINE.items = (window.YUREC_OFFLINE && window.YUREC_OFFLINE.items) || [];
  syncNativeCache();
  qInit();
  APP = window.YUREC_APP || window.APP || APP;
  try {
    if (window.YUREC_ACHIEVEMENTS && window.YUREC_ACHIEVEMENTS.items && window.YUREC_ACHIEVEMENTS.items.length) {
      ACH_ITEMS = window.YUREC_ACHIEVEMENTS.items;
    }
  } catch (eAch) {}
  try {
    var sm = localStorage.getItem(SORT_KEY);
    if (sm === "old" || sm === "new" || sm === "az" || sm === "za") state.sort = sm;
    else if (localStorage.getItem(SORT_LEGACY) === "1") state.sort = "new";
  } catch (e) {}
  if (!stories.length) throw new Error("архив не загрузился");
  migrateDay();
  if (GAME) {
    gNode = GAME.start || "wake";
    gStats = gFresh();
  }
  applyTheme();
  applyNy();
  applyBday();
  maybeShowPostcard();
  syncNotesFlags();
  pushNotesPlan(readNotesPlan());
  peekNotesUpdate();
  if (!window._notesPeekWatch) {
    window._notesPeekWatch = 1;
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible") peekNotesUpdate();
    });
  }
  syncWideLayout();
  try {
    window.matchMedia("(prefers-color-scheme: light)").addEventListener("change", function () {
      if (readTheme() === "system") { applyTheme("system"); }
    });
  } catch (e2) {}
  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t) return;
    var el = t.nodeType === 1 ? t : t.parentNode;
    var toTop = el && el.closest ? el.closest("#totop") : null;
    if (toTop) {
      e.preventDefault();
      var reader = document.getElementById("reader");
      if (reader) {
        reader.scrollTop = 0;
        updateTotop();
        return;
      }
      try { scrollMap[route()] = 0; } catch (err) {}
      window.scrollTo({ top: 0, behavior: "smooth" });
      updateTotop();
      return;
    }
    var themeBtn = el && el.closest ? el.closest("#theme-btn") : null;
    if (themeBtn) {
      e.preventDefault();
      cycleTheme();
      paint();
      return;
    }
    var navHome = el && el.closest ? el.closest('nav.nav a[href="#/"]') : null;
    if (navHome && route() === "/") {
      e.preventDefault();
      if (window.scrollY > 24) {
        try { scrollMap["/"] = 0; } catch (err) {}
        window.scrollTo(0, 0);
        return;
      }
      state.kind = "all";
      state.q = "";
      try { scrollMap["/"] = 0; } catch (err) {}
      var chipsHome = document.querySelector(".chips");
      if (chipsHome) chipsHome.scrollLeft = 0;
      chipMap["/"] = 0;
      paint();
      window.scrollTo(0, 0);
      chipsHome = document.querySelector(".chips");
      if (chipsHome) chipsHome.scrollLeft = 0;
      chipMap["/"] = 0;
      return;
    }
    var navVideos = el && el.closest ? el.closest('nav.nav a[href="#/videos"]') : null;
    if (navVideos) {
      var vr = route();
      if (vr.indexOf("/videos/") === 0 || vr.indexOf("/press/") === 0) {
        if (window.scrollY > 24) {
          e.preventDefault();
          try { scrollMap[vr] = 0; } catch (err) {}
          window.scrollTo(0, 0);
          return;
        }
      } else if (vr === "/videos" || vr === "/videos/") {
        e.preventDefault();
        if (window.scrollY > 24) {
          try { scrollMap["/videos"] = 0; } catch (err) {}
          window.scrollTo(0, 0);
          return;
        }
        state.mq = "";
        paint();
        window.scrollTo(0, 0);
        return;
      }
    }
    var navChars = el && el.closest ? el.closest('nav.nav a[href="#/characters"]') : null;
    if (navChars) {
      var cr = route();
      if (cr.indexOf("/characters/") === 0) {
        if (window.scrollY > 24) {
          e.preventDefault();
          try { scrollMap[cr] = 0; } catch (err) {}
          window.scrollTo(0, 0);
          return;
        }
      } else if (cr === "/characters" || cr === "/characters/") {
        e.preventDefault();
        if (window.scrollY > 24) {
          try { scrollMap["/characters"] = 0; } catch (err) {}
          window.scrollTo(0, 0);
          return;
        }
        state.cgroup = "all";
        paint();
        window.scrollTo(0, 0);
        return;
      }
    }
    var navGame = el && el.closest ? el.closest('nav.nav a[href="#/game"]') : null;
    if (navGame) {
      var gr = route();
      if (gr.indexOf("/game") !== 0) {
        var lastG = "/game";
        try { lastG = sessionStorage.getItem("yurec-game-last") || "/game"; } catch (err) {}
        if (lastG !== "/game") {
          e.preventDefault();
          go(lastG);
          return;
        }
      } else if (gr.indexOf("/game/") === 0) {
        if (window.scrollY > 24) {
          e.preventDefault();
          try { scrollMap[gr] = 0; } catch (err) {}
          window.scrollTo(0, 0);
          return;
        }
      } else if (gr === "/game" || gr === "/game/") {
        e.preventDefault();
        try { scrollMap["/game"] = 0; } catch (err) {}
        window.scrollTo(0, 0);
        return;
      }
    }
    var subNav = el && el.closest ? el.closest("nav.subnav a") : null;
    if (subNav) {
      var want = (subNav.getAttribute("href") || "").replace(/^#/, "");
      if (want && route() === want) {
        e.preventDefault();
        try { scrollMap[want] = 0; } catch (err) {}
        window.scrollTo(0, 0);
        return;
      }
    }
    if (t.closest && t.closest(".back")) return;
    var z = t.closest ? t.closest("[data-zoom]") : null;
    if (z) {
      e.preventDefault();
      openZoom(z.getAttribute("data-zoom"));
    }
  });
  window.addEventListener("scroll", updateTotop, { passive: true });
  applyStoredIcon();
  applyKeepAwake();
  lockCopy();
  window.addEventListener("yurec-rain", function () { try { burstRain(); } catch (e) {} });
  window.addEventListener("yurec-matrix", function () { try { burstMatrix(); } catch (e) {} });
  window.addEventListener("yurec-fireworks", function () { try { burstFireworks(); } catch (e) {} });
  yxEdgeBind();
  paint();
  window.addEventListener("hashchange", paint);
}

try {
  boot();
} catch (err) {
  document.getElementById("app").innerHTML =
    '<p class="empty">Не удалось открыть сборник: ' + esc(err.message) + "</p>";
}
