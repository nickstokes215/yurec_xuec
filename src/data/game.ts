/**
 * Шапка. Сценарии квестов, цепочки помойкобола и алконоида, обложки игр. Сейв узла пишет use-game, не этот файл.
 * Победы помойкобола читает avBeatenCount из «yurec-av-wins», алконоид — «yurec-ark-wins». Это число побед по id цепочки, не список концовок квеста.
 * AV_CHAIN и ARK_CHAIN — порядок боссов для зашкваров. Перепутать id босса — медаль «все уровни» никогда не закроется, хотя игра уже пройдена.
 * LEVELS — пять квестов. getLevel по id. Статы квеста 0…100. Чужой учёт с этим не смешивать.
 */

import dayJson from "./game-script.json";
import olimpikJson from "./game-olimpik.json";
import tsarJson from "./game-tsar.json";
import mirageJson from "./game-mirage.json";
import dinnerJson from "./game-dinner.json";
import changelogJson from "./changelog.json";
/**
 * Словарь статов квеста: ключ → число. Не путать с localStorage. Чужой учёт с этим не смешивать.
 */

export type GameStats = Record<string, number>;
/**
 * Один ход: подпись, куда, какие статы прибавить. Узел держит массив. Чужой учёт с этим не смешивать.
 */

export type GameChoice = {
  label: string;
  to: string;
  delta?: GameStats;
  need?: GameStats;
};
/**
 * Узел сценария. end — id концовки, если узел конечный. Чужой учёт с этим не смешивать.
 */

export type GameNode = {
  title: string;
  text: string;
  choices?: GameChoice[];
  end?: string;
};
/**
 * Паспорт концовки: id, заголовок, ранг. id совпадает с тем, что лежит в «yurec-game-endings:квест». Чужой учёт с этим не смешивать.
 */

export type GameEndingMeta = {
  id: string;
  title: string;
  rank: string;
};
/**
 * Целый сценарий уровня: узлы, концовки, статы, старт. Чужой учёт с этим не смешивать.
 */

export type GameScript = {
  id: string;
  number: number;
  shortTitle: string;
  cover: string;
  storySlug: string;
  storyCta: string;
  title: string;
  kicker: string;
  beta: boolean;
  pitch: string;
  start: string;
  stats: { key: string; label: string }[];
  startStats: GameStats;
  endings: GameEndingMeta[];
  nodes: Record<string, GameNode>;
};
/**
 * Что пишет use-game: текущий узел, статы, шаги. Ключ «yurec-game-save:id». Чужой учёт с этим не смешивать.
 */

export type GameSave = {
  node: string;
  stats: GameStats;
  steps: number;
};
/**
 * Пять сценариев. Порядок и id — часть витрины и сброса прогресса. Чужой учёт с этим не смешивать.
 */

export const LEVELS: GameScript[] = [
  dayJson as unknown as GameScript,
  olimpikJson as unknown as GameScript,
  tsarJson as unknown as GameScript,
  mirageJson as unknown as GameScript,
  dinnerJson as unknown as GameScript,
];
/**
 * Обложка квестов с версией changelog в query. Чужой учёт с этим не смешивать.
 */

export const QUEST_COVER = `/game/quest.jpg?v=${changelogJson.version}`;
/**
 * Обложка киоска. Сами сетки — в crossword.ts. Чужой учёт с этим не смешивать.
 */
export const CROSSWORDS_COVER = `/game/crosswords.jpg?v=${changelogJson.version}`;
/**
 * Обложка помойкобола. Чужой учёт с этим не смешивать.
 */
export const AV_COVER = `/game/av.jpg?v=${changelogJson.version}`;
/**
 * Обложка алконоида. Чужой учёт с этим не смешивать.
 */
export const ARK_COVER = `/game/ark.jpg?v=${changelogJson.version}`;
/**
 * Обложка Юртриса. Рекорды Юртриса лежат в других ключах, не здесь. Чужой учёт с этим не смешивать.
 */
export const YT_COVER = `/game/yt.jpg?v=${changelogJson.version}`;
/**
 * Текст хаба квестов. Чужой учёт с этим не смешивать.
 */

export const QUEST_PITCH = [
  "Ты — Юрец. Не читатель саги и не Костя с красной икрой — а сам император панельных джунглей!",
  "Читать про него — одно. Быть им — совсем другое. Это твой уникальный шанс залезть в шкуру помойного короля с куполами и каждый день решать главный вопрос его жизни: шаверма, «Путинка» или снова на смену к Лысому херу.",
  "Почувствуй себя легендой! Принимай решения, будто уже выпил литр «Финляндии».",
  "Логика здесь отдыхает (это же Юрец).",
  "У каждого уровня свой нелинейный сюжет и альтернативные концовки.",
];
/**
 * Текст хаба киоска. Про чит сказано общо, слово в этот файл не кладётся.
 */

export const CROSSWORD_PITCH = [
  "Ты не Юрец. Ты — тот самый дурак с карандашом, который в киоске на Шотмана купил «Метро» и решил, что кроссворд — это судьба.",
  "Золотые клетки орёт Гоша. Лысый хер смотрит через плечо и говорит, что ты никто. Зинаида орёт из бака, что буква «Ы» — это не буква, а образ жизни.",
  "Если не знаешь слово — ври, как Юрец. Если знаешь — всё равно ври. Двор не любит умников. Двор любит буквы.",
  "Чит-код открывает сетку. Золотое слово — нет. Гоша смотрит. Гоша всегда смотрит.",
];
/**
 * Порядок боссов помойкобола. Индекс — аргумент побед в «yurec-av-wins». Чужой учёт с этим не смешивать.
 */

export const AV_CHAIN = ["povar", "lysy", "yasher", "batya", "sveta", "kostya"] as const;
/**
 * Сколько id цепочки имеют число побед больше нуля. Битый JSON — 0. Ключ не пишет. Чужой учёт с этим не смешивать.
 */

export function avBeatenCount() {
  try {
    const raw = JSON.parse(localStorage.getItem("yurec-av-wins") || "{}") as Record<string, unknown>;
    return AV_CHAIN.reduce((n, id) => n + (Number(raw[id]) > 0 ? 1 : 0), 0);
  } catch {
    return 0;
  }
}
/**
 * Порядок дворов алконоида. Ключ побед «yurec-ark-wins». Не путать с AV_CHAIN. Чужой учёт с этим не смешивать.
 */

export const ARK_CHAIN = ["flat", "olimp", "maxi", "yard", "boss", "tolik", "pharm", "fsb", "batya", "kostya"] as const;
/**
 * Счёт пройденных дворов алконоида. Тот же приём, другой ключ.
 */

export function arkBeatenCount() {
  try {
    const raw = JSON.parse(localStorage.getItem("yurec-ark-wins") || "{}") as Record<string, unknown>;
    return ARK_CHAIN.reduce((n, id) => n + (Number(raw[id]) > 0 ? 1 : 0), 0);
  } catch {
    return 0;
  }
}
/**
 * Короткая подпись плитки квеста. Чужой учёт с этим не смешивать.
 */

export const QUEST_HUB_BLURB =
  "Ты — Юрец. Шаверма, «Путинка» или смена к Лысому. Пять сценариев, концовки разные, логика отдыхает.";
/**
 * Подпись плитки киоска. Чужой учёт с этим не смешивать.
 */

export const CROSSWORD_HUB_BLURB =
  "Кроссворд из киоска на Шотмана. Гоша орёт золотые клетки. Не знаешь слово — ври, как Юрец.";
/**
 * Подпись плитки помойкобола. Чужой учёт с этим не смешивать.
 */

export const AV_HUB_BLURB =
  "Юрец снизу, колобок сверху. Пилюли с помойки, лазер и просрочка. Кто взял яд — сам сдох. Двор орёт с каждого гола.";
/**
 * Подпись плитки алконоида. Чужой учёт с этим не смешивать.
 */

export const ARK_HUB_BLURB =
  "Харя Юрца — ракетка. Десять дворов: от квартиры до Кости. Батя с дробовиком, аптека, камера. Юрец всё равно легенда.";

const game = LEVELS[0];
/**
 * Сценарий по id или undefined. Неизвестный id не подменяется первым LEVELS. Чужой учёт с этим не смешивать.
 */

export function getLevel(id: string) {
  return LEVELS.find((l) => l.id === id);
}
/**
 * Зажимает стат в 0…100 и округляет. Выше сотни сценарий не копит. Чужой учёт с этим не смешивать.
 */

export function clampStat(n: number) {
  return Math.max(0, Math.min(100, Math.round(n)));
}
/**
 * Прибавляет дельту хода к копии статов. Исходный объект не мутирует. Чужой учёт с этим не смешивать.
 */

export function applyDelta(stats: GameStats, delta?: GameStats): GameStats {
  const next: GameStats = { ...stats };
  if (!delta) return next;
  for (const key of Object.keys(delta)) {
    next[key] = clampStat((next[key] ?? 0) + (delta[key] ?? 0));
  }
  return next;
}
/**
 * Статы нового захода из startStats сценария. Сейв при этом не читается. Чужой учёт с этим не смешивать.
 */

export function freshStats(script: GameScript = game): GameStats {
  const next: GameStats = {};
  for (const s of script.stats) {
    next[s.key] = clampStat(script.startStats[s.key] ?? 0);
  }
  return next;
}
/**
 * Узел по id внутри сценария. Нет — undefined, экран не должен идти дальше. Чужой учёт с этим не смешивать.
 */

export function getNode(script: GameScript, id: string) {
  return script.nodes[id];
}
/**
 * Паспорт концовки по id. Для экрана финала и тона ранга. Чужой учёт с этим не смешивать.
 */

export function endingMeta(script: GameScript, id: string) {
  return script.endings.find((e) => e.id === id);
}
/**
 * Узел, который помечен этой концовкой. Нужен, чтобы понять, из какого текста вышли. Чужой учёт с этим не смешивать.
 */

export function endingNode(script: GameScript, id: string) {
  return Object.values(script.nodes).find((n) => n.end === id);
}
/**
 * Класс цвета по рангу концовки. Нет ключа — без подсветки, не чужой ранг. Чужой учёт с этим не смешивать.
 */

export const RANK_TONE: Record<string, string> = {
  триумф: "bg-end-win text-end-win-fg",
  канон: "bg-end-canon text-end-canon-fg",
  позор: "bg-end-shame text-end-shame-fg",
  тишина: "bg-end-quiet text-end-quiet-fg",
  редкая: "bg-end-rare text-end-rare-fg",
  хвастовство: "bg-end-boast text-end-boast-fg",
  "триумф мелкий": "bg-end-small text-end-small-fg",
};
/**
 * Хватает ли статов на ход. Нет требования — ход открыт. Чужой учёт с этим не смешивать.
 */

export function meetsNeed(stats: GameStats, need?: GameStats) {
  if (!need) return true;
  return Object.keys(need).every((key) => (stats[key] ?? 0) >= (need[key] ?? 0));
}
/**
 * Подпись «что ещё нужно» из имён статов сценария. Пустое требование — пустая строка.
 */

export function needHint(script: GameScript, need?: GameStats) {
  if (!need) return "";
  return script.stats
    .filter((s) => need[s.key] != null)
    .map((s) => `${s.label} ${need[s.key]}+`)
    .join(" · ");
}
/**
 * Итоговый текст финала по статам. Не пишет концовку в ключ — это делает экран через recordEnding. Чужой учёт с этим не смешивать.
 */

export function verdictFor(script: GameScript, stats: GameStats) {
  if (script.id === "dinner") {
    const parts: string[] = [];
    const vodka = stats.vodka ?? 0;
    const stew = stats.stew ?? 0;
    const svetka = stats.svetka ?? 0;
    const throne = stats.throne ?? 0;
    if (vodka >= 70) parts.push("«Путинка» вместо чая");
    else if (vodka >= 40) parts.push("перегар как «Шипр»");
    if (stew >= 70) parts.push("мишлен из банки");
    else if (stew >= 40) parts.push("макароны ещё держат");
    if (svetka >= 50) parts.push("ещё целует фотку");
    else if (svetka <= 8) parts.push("сарай без царицы");
    if (throne >= 60) parts.push("князь гвоздей");
    else if (throne >= 30) parts.push("жилетка уже на плечах");
    return parts.length ? parts.join(" · ") : "просто Юрец и его кастрюля";
  }
  if (script.id === "mirage") {
    const parts: string[] = [];
    const vodka = stats.vodka ?? 0;
    const svetka = stats.svetka ?? 0;
    const romance = stats.romance ?? 0;
    const doubt = stats.doubt ?? 0;
    if (vodka >= 70) parts.push("тосты за мираж");
    else if (vodka >= 40) parts.push("романтика на «Путинке»");
    if (svetka >= 70) parts.push("на одной волне");
    else if (svetka >= 40) parts.push("ещё целует портрет");
    else if (svetka <= 12) parts.push("НЛО над сервантом");
    if (romance >= 60) parts.push("люстра как дворец");
    else if (romance >= 30) parts.push("шпроты на скатерти");
    if (doubt >= 55) parts.push("мираж, как НЛО");
    else if (doubt >= 30) parts.push("Костя уже ржёт");
    return parts.length ? parts.join(" · ") : "просто Юрец и его царица";
  }
  if (script.id === "tsar") {
    const parts: string[] = [];
    const vodka = stats.vodka ?? 0;
    const analog = stats.analog ?? 0;
    const svetka = stats.svetka ?? 0;
    const net = stats.net ?? 0;
    if (vodka >= 70) parts.push("Путинка в 1978-м");
    else if (vodka >= 40) parts.push("перегар как антенна");
    if (analog >= 70) parts.push("царь без Wi-Fi");
    else if (analog >= 40) parts.push("диск ещё тёплый");
    else if (analog <= 20) parts.push("почти купил смартфон");
    if (svetka >= 50) parts.push("стихи на газете");
    else if (svetka <= 8) parts.push("SMS так и не ушло");
    if (net >= 60) parts.push("шпионы в розетке");
    else if (net >= 30) parts.push("Зинаида уже в эфире");
    return parts.length ? parts.join(" · ") : "просто Юрец без интернета";
  }
  if (script.id === "olimpik") {
    const parts: string[] = [];
    const vodka = stats.vodka ?? 0;
    const craft = stats.craft ?? 0;
    const boss = stats.boss ?? 0;
    const nerve = stats.nerve ?? 0;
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
  const parts: string[] = [];
  const vodka = stats.vodka ?? 0;
  const legend = stats.legend ?? 0;
  const svetka = stats.svetka ?? 0;
  const heat = stats.heat ?? 0;
  if (vodka >= 70) parts.push("Наполеон без бахил");
  else if (vodka >= 40) parts.push("после трёх «Путинок»");
  if (legend >= 70) parts.push("император Шотмана");
  else if (legend >= 40) parts.push("царь линолеума");
  if (svetka >= 50) parts.push("ещё верит в Светку");
  else if (svetka <= 8) parts.push("трубка давно молчит");
  if (heat >= 60) parts.push("на карандаше у ментов");
  else if (heat >= 30) parts.push("район уже шушукается");
  return parts.length ? parts.join(" · ") : "просто Юрец, и этого хватает";
}
