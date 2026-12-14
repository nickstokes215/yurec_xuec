/*
 * Роут /settings — все тумблеры двора.
 * Откуда открывается: шестерёнка оболочки. Поиск по карточкам прячет чужие секции, не уводит на другой роут.
 * Тема, шрифт, меню, ИИ, виджеты, звук, читалка, порядок героев и игр, иконка, справка, уведомления, лицензия.
 * Почти всё пишется хуками src/lib (use-settings, use-font, use-paid, notes, backup). Этот файл их только вызывает.
 * Нельзя сломать: поиск с нормализацией «ё»→«е» и data-set-find. Иначе карточка не найдётся своим же словом.
 * Версия на экране — APP_VERSION из каталога. Не хардкодь номер и не правь changelog отсюда.
 * Админка ниже разделителя видна только после секретного набора. Чужой аккаунт туда не пускай без ключа.
 * Сбросы (прочитанное, порядок, чат) с двойным подтверждением. Дождь — общий знак, что действие уже свершилось.
 * Превью. Виджеты, иконка лаунчера и папка Backup по-настоящему оживают в телефонной сборке, не в браузере.
 */

import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useNy } from "@/lib/use-ny";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  Bell,
  Bug,
  BookOpen,
  BookCheck,
  Code2,
  Columns3,
  Trophy,
  ArchiveRestore,
  Github,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Gamepad2,
  Monitor,
  Moon,
  Palette,
  Phone,
  Quote,
  Shield,
  Smartphone,
  Share2,
  Sparkles,
  Sun,
  Type,
  Tv,
  Users,
  Volume2,
  VolumeX,
  Vibrate,
  GraduationCap,
  KeyRound,
} from "lucide-react";
import { ImagePlus } from "lucide-react";
import {
  POST_FONTS,
  POST_PAPERS,
  POST_PATTERNS,
  drawPostcardPreview,
  postcardFolder,
  readPostcard,
  shrinkPostcardFile,
  writePostcard,
  type PostcardPrefs,
} from "@/lib/postcard";
import { APP_VERSION, GITHUB_APK_URL } from "@/data/catalog";
import { notesAsk, notesHHMM, notesHint, notesMinutes, notesPermText, notesPermission, notesTest, readBootUpdate, readNotesMaster, readNotesPlan, rollMinute, setBootUpdate, setNotesMaster, setNotesPlan, type NoteChan, type NotePlan } from "@/lib/notes";
import { useTheme, type ThemeChoice } from "@/lib/use-theme";
import { FONT_DEFAULT, FONT_FACES, FONT_MAX, FONT_MIN, fontFaceById, setReaderFace, setReaderFont, useReaderFont, type FontSource } from "@/lib/use-font";
import {
  deskUrl,
  devChatUrl,
  scriptUrl,
  studioUrl,
  bumpAdminTap,
  hideAdmin,
  useAdminShown,
  SUPPORT_MAIL,
  SUPPORT_TG,
  UPDATE_URL,
  TG_UPDATE_URL,
  buildBugBody,
  openSupportMail,
  openKingDial,
  useBookmarksNav,
  useInfoNav,
  useZashNav,
  useCitatsNav,
  useAiNav,
  useAiTop,
  useAiKeep,
  useWidgetHours,
  pinQuoteWidget,
  pinVoiceWidget,
  readWidgetCard,
  setWidgetCard,
  WIDGET_HOURS,
  useReaderScrub,
  useDeveloper,
  readHideRub,
  setHideRub,
  useHideRub,
  useAppIcon,
  useAppName,
  useVibrate,
  useSound,
  useKeepAwake,
  APP_ICONS,
  APP_NAMES,
  deviceInfoBlock,
} from "@/lib/use-settings";
import { usePaid } from "@/lib/use-paid";
import { clearAllRead, useReadCount } from "@/lib/use-read";
import { playRain } from "@/components/rain";
import { resetCharOrder } from "@/lib/use-char-order";
import { resetGameOrder } from "@/lib/use-game-order";
import { exportBackup, parseBackup, applyBackup } from "@/lib/use-backup";
import {
  AI_SHARE_KEY,
  clearChatLog,
  migrateChatLog,
  pinChatShortcut,
} from "@/lib/yurec-chat-store";
import { cn } from "@/lib/utils";
import { startTour } from "@/lib/use-tour";
import { applyAdminCheat, CHEAT_BOOK, CHEAT_MSG, type CheatKind } from "@/lib/use-cheat";
import { playFireworks } from "@/components/fireworks";

// Одна дорожка уведомлений: двор, обновления или разработка. Своё время, случайный час и разовая дата.
function NoteLane({
  title,
  text,
  chan,
  allowSpan,
  allowDate,
  dateNote,
  onChange,
  onTest,
}: {
  title: string;
  text: string;
  chan: NoteChan;
  allowSpan?: boolean;
  allowDate?: boolean;
  dateNote?: string;
  onChange: (next: NoteChan) => void;
  onTest: () => void;
}) {
  // Режим «через сутки» без часов. Поле времени тогда серое, чтобы не врать точным часом.
  const timed = chan.on && chan.mode !== "span";
  const shown = timed && chan.min >= 0 ? notesHHMM(chan.min) : "08:00";
  const dated = Boolean(allowDate && chan.date && /^\d{4}-\d{2}-\d{2}$/.test(chan.date));
  return (
    <div className="mt-3 rounded-xl bg-elevated px-3 py-3">
      <label className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium">{title}</span>
        <input
          type="checkbox"
          checked={chan.on}
          onChange={(e) => onChange({ ...chan, on: e.target.checked })}
          className="size-5 accent-[var(--color-gold,#c9a227)]"
        />
      </label>
      <p className="mt-1 text-[12px] leading-relaxed text-subtle">{text}</p>
      {chan.on ? (
      <>
      {allowSpan ? (
        <label className="mt-3 flex items-center justify-between gap-3">
          <span className="text-sm text-subtle">Своё время</span>
          <input
            type="checkbox"
            checked={chan.on && chan.mode !== "span"}
            onChange={(e) =>
              onChange(
                e.target.checked
                  ? { ...chan, on: true, mode: "clock", min: chan.min >= 0 ? chan.min : 8 * 60 }
                  // span — стук спустя сутки после прошлого, не в конкретный час. min=-1 это и помечает.
                  : { ...chan, on: true, mode: "span", min: -1 },
              )
            }
            className="size-5 accent-[var(--color-gold,#c9a227)]"
          />
        </label>
      ) : null}
      <label className="mt-3 flex min-h-12 items-center justify-between gap-3">
        <span className="text-sm text-subtle">Когда стучать</span>
        <input
          type="time"
          value={shown}
          disabled={!timed}
          onChange={(e) => {
            const min = notesMinutes(e.target.value || "08:00");
            onChange({ ...chan, on: true, mode: "clock", min: min < 0 ? 8 * 60 : min });
          }}
          className="h-10 w-32 shrink-0 rounded-lg bg-surface px-2 text-sm text-fg disabled:opacity-40"
        />
      </label>
      {allowDate ? (
        <>
          <label className="mt-3 flex items-center justify-between gap-3">
            <span className="text-sm text-subtle">Своя дата</span>
            <input
              type="checkbox"
              checked={dated}
              onChange={(e) => {
                if (!e.target.checked) {
                  const next = { ...chan, on: true };
                  delete next.date;
                  onChange(next);
                  return;
                }
                const d = new Date();
                const iso = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
                onChange({ ...chan, on: true, mode: chan.mode === "span" ? "clock" : chan.mode, min: chan.min >= 0 ? chan.min : 8 * 60, date: iso });
              }}
              className="size-5 accent-[var(--color-gold,#c9a227)]"
            />
          </label>
          {dated ? (
            <label className="mt-3 flex min-h-12 items-center justify-between gap-3">
              <span className="text-sm text-subtle">Какой день</span>
              <input
                type="date"
                value={chan.date}
                onChange={(e) => onChange({ ...chan, date: e.target.value })}
                className="h-10 shrink-0 rounded-lg bg-surface px-2 text-sm text-fg"
              />
            </label>
          ) : (
            <p className="mt-2 text-[12px] leading-relaxed text-subtle">{dateNote || "Без даты стук каждый день в выбранный час. Дата — день, когда сбросятся лимиты."}</p>
          )}
          {dated ? (
            <p className="mt-2 text-[12px] leading-relaxed text-gold">Один раз: {chan.date} в {shown}. День сброса лимитов. Потом молчит, пока дату не сменишь или не снимешь.</p>
          ) : null}
        </>
      ) : null}
      {!allowDate ? (
      <>
      <div className="mt-3 flex gap-2">
        {/* Случайный час только на эти сутки. Завтра выпадет другой, сегодняшняя минута уже записана. */}
        <button
          type="button"
          onClick={() => onChange({ ...chan, on: true, mode: "random", min: rollMinute() })}
          className="h-10 flex-1 rounded-xl bg-surface text-sm font-medium"
        >
          Рандом
        </button>
        <button
          type="button"
          onClick={() => onChange({ ...chan, on: true, mode: "clock", min: 8 * 60 })}
          className="h-10 flex-1 rounded-xl bg-surface text-sm font-medium"
        >
          По умолчанию
        </button>
      </div>
      {chan.mode === "random" && chan.on ? (
        <p className="mt-2 text-center text-[11px] text-subtle">Случайный час на эти сутки: {shown}. Завтра выпадет другой.</p>
      ) : null}
      </>
      ) : null}
      <button type="button" onClick={onTest} className="mt-3 flex h-10 w-full items-center justify-center rounded-xl bg-surface text-sm font-medium">
        Проверить «{title}»
      </button>
      </>
      ) : null}
    </div>
  );
}

// Роут настроек. Карточки ниже — части той же страницы, не отдельные адреса.
export const Route = createFileRoute("/settings")({ component: SettingsPage });

// Длинная лента. Состояние модалок и двойных сбросов живёт здесь, сами значения — в хуках.
function SettingsPage() {
  const theme = useTheme();
  const books = useBookmarksNav();
  const citats = useCitatsNav();
  const info = useInfoNav();
  const zash = useZashNav();
  const ai = useAiNav();
  const aiTop = useAiTop();
  const aiKeep = useAiKeep();
  const widget = useWidgetHours();
  const [widgetNote, setWidgetNote] = useState("");
  const [widgetCard, setWidgetCardOn] = useState(() => readWidgetCard());
  const scrub = useReaderScrub();
  const vibe = useVibrate();
  const sound = useSound();
  const awake = useKeepAwake();
  const dev = useDeveloper();
  const adminOn = useAdminShown();
  const rubHidden = useHideRub();
  const { paid } = usePaid();
  const icon = useAppIcon();
  const appName = useAppName();
  const readN = useReadCount();
  const [bugOpen, setBugOpen] = useState(false);
  const [devOpen, setDevOpen] = useState(false);
  const [adminNote, setAdminNote] = useState("");
  const [verNote, setVerNote] = useState("");
  const [notesPerm, setNotesPerm] = useState("…");
  const [cheatOpen, setCheatOpen] = useState(false);
  const [bookOpen, setBookOpen] = useState(false);
  const [lockOpen, setLockOpen] = useState(false);
  const [wipeRead, setWipeRead] = useState(false);
  const [wipeChar, setWipeChar] = useState(false);
  const [wipeGames, setWipeGames] = useState(false);
  const [bakMsg, setBakMsg] = useState("");
  const [bakErr, setBakErr] = useState("");
  const [bakAsk, setBakAsk] = useState(false);
  const [wipeChat, setWipeChat] = useState(false);
  const [notesMsg, setNotesMsg] = useState("");
  const [notesPlan, setNotesPlanUi] = useState<NotePlan>(readNotesPlan);
  const [notesMaster, setNotesMasterUi] = useState(readNotesMaster);
  const [bootUpd, setBootUpdUi] = useState(readBootUpdate);
  const [voiceNote, setVoiceNote] = useState("");
  const [aiNote, setAiNote] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const [setQ, setSetQ] = useState("");
  const ny = useNy();
  useEffect(() => {
    try {
      if (sessionStorage.getItem("yurec-open-bug") === "1") {
        sessionStorage.removeItem("yurec-open-bug");
        // Оболочка попросила форму бага флагом сессии. Флаг одноразовый, иначе форма откроется снова.
        setBugOpen(true);
      }
    } catch {
      /* ignore */
    }
  }, []);
  useEffect(() => {
    let stop = false;
    const tick = () => {
      const how = notesPermission();
      if (!stop) setNotesPerm(how);
    };
    tick();
    // Разрешение уведомлений система может сменить, пока экран открыт. Опрос ловит это без перезахода.
    const id = window.setInterval(tick, 1500);
    const onVis = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", onVis);
    let status: PermissionStatus | null = null;
    const nav = navigator as Navigator & { permissions?: { query: (d: { name: string }) => Promise<PermissionStatus> } };
    nav.permissions?.query({ name: "notifications" }).then((s) => {
      status = s;
      s.onchange = tick;
    }).catch(() => {});
    return () => {
      stop = true;
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
      if (status) status.onchange = null;
    };
  }, []);
  const navigate = useNavigate();

  useLayoutEffect(() => {
    const root = mainRef.current;
    if (!root) return;
    // Поиск по тексту карточек. «Ё» и «е» одно и то же, иначе «ещё» не найдёт «еще» и наоборот.
    const q = setQ.trim().toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ");
    const parts = q.split(" ").filter(Boolean);
    root.querySelectorAll<HTMLElement>("section, [data-set-find]").forEach((el) => {
      if (el.id === "set-search") return;
      const text = (el.textContent || "").toLowerCase().replace(/ё/g, "е");
      // Прячем секцию атрибутом hidden, не размонтируем: состояние тумблера внутри не сбросится.
      el.hidden = parts.length > 0 && parts.some((part) => !text.includes(part));
    });
  });

  // Только разработчик. У лицензии без ключа разработчика — отказ, у остальных — окно ключа.
  function openGemini() {
    if (!dev.on) {
      if (paid) {
        const line = "Эта функция предназначена для разработчика.";
        setAdminNote(line);
        return;
      }
      setDevOpen(true);
      return;
    }
    setAdminNote("");
    const native = (window as Window & { YurecNative?: { openGemini?: () => void } }).YurecNative;
    if (native && typeof native.openGemini === "function") {
      try { native.openGemini(); return; } catch { /* браузер */ }
    }
    window.open("https://gemini.google.com", "_blank");
  }
  // Стол, студия, Grok. Тот же замок, что у Gemini: чужой платный аккаунт ссылку не откроет.
  function openDevOnly(url: string) {
    if (dev.on) {
      setAdminNote("");
      window.open(url, "_blank");
      return;
    }
    if (paid) {
      const line = "Эта функция предназначена для разработчика.";
      setAdminNote(line);
      const native = (window as Window & { YurecNative?: { toast?: (t: string) => void } }).YurecNative;
      try { native?.toast?.(line); } catch { /* нет тоста */ }
      return;
    }
    setDevOpen(true);
  }
  // Секретный набор по строке версии. Пустой ответ — ещё не набрано, подпись версии не меняется.
  function onVersionTap() {
    const line = bumpAdminTap();
    if (!line) return;
    setVerNote(line);
    const native = (window as Window & { YurecNative?: { toast?: (t: string) => void } }).YurecNative;
    try { native?.toast?.(line); } catch { /* нет тоста */ }
  }

  return (
    <main ref={mainRef} className="px-4 pt-4 pb-10">
      {/* Поиск настроек. id не прячется фильтром: иначе нельзя стереть запрос, когда всё исчезло. */}
      <section id="set-search" data-tour="set-search" className="rounded-2xl bg-surface px-4 py-4 shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
        <p className="text-center text-[11px] font-medium tracking-[0.14em] text-muted uppercase">Поиск</p>
        <p className="mt-1 text-center text-[13px] leading-relaxed text-subtle">
          Ключевое слово: звук, открытка, читы, виджет. Карточки без этого слова прячутся.
        </p>
        <input
          value={setQ}
          onChange={(e) => setSetQ(e.target.value)}
          placeholder="Найти настройку…"
          aria-label="Поиск настроек"
          className="mt-3 h-12 w-full rounded-2xl bg-elevated px-4 text-center text-sm text-fg outline-none"
        />
      </section>

      <p className="mt-6 text-center text-[11px] font-medium tracking-[0.16em] text-muted uppercase">Приложение</p>
      <h2 className="mt-1 text-center font-sans text-2xl font-semibold leading-tight">Настройки</h2>
      <p className="mt-2 text-center text-sm leading-relaxed text-muted">
        Тема на весь сборник, письма о багах и пара кнопок, которые нужны автору, а не двору.
      </p>

      {/* Тема на весь сборник, включая читалку. «Как в системе» слушает телефон, не фиксирует свет или тьму. */}
      <section data-tour="set-theme" className="mt-6 rounded-2xl bg-surface px-4 py-4 shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
        <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium tracking-[0.14em] text-muted uppercase">
          <Palette className="size-3.5" />
          Тема оформления
        </p>
        <p className="mt-1 text-center text-[13px] leading-relaxed text-subtle">
          Светлая — бумага. Тёмная — сумерки. Чёрная — OLED. Сепия — коричневый двор. Негатив — цвета наизнанку. E-ink — бумага электронной книги. «Как в системе» слушает телефон.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <ThemeBtn id="light" label="Светлая" active={theme.choice === "light"} onClick={() => theme.set("light")} />
          <ThemeBtn id="dark" label="Тёмная" active={theme.choice === "dark"} onClick={() => theme.set("dark")} />
          <ThemeBtn id="black" label="Чёрная" active={theme.choice === "black"} onClick={() => theme.set("black")} />
          <ThemeBtn id="sepia" label="Сепия" active={theme.choice === "sepia"} onClick={() => theme.set("sepia")} />
          <ThemeBtn id="negative" label="Негатив" active={theme.choice === "negative"} onClick={() => theme.set("negative")} />
          <ThemeBtn id="eink" label="E-ink" active={theme.choice === "eink"} onClick={() => theme.set("eink")} />
        </div>
        <button
          type="button"
          onClick={() => theme.set("system")}
          className={cn(
            "mt-4 flex h-11 w-full items-center justify-center rounded-xl text-sm font-medium",
            theme.choice === "system" ? "bg-accent text-accent-fg" : "bg-elevated text-fg",
          )}
        >
          Задано системой
        </button>
      </section>

      <section className="mt-3 rounded-2xl bg-surface px-4 py-4 shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
        <p className="text-center text-[11px] font-medium tracking-[0.14em] text-muted uppercase">Новогодняя тема</p>
        <p className="mt-1 text-center text-[13px] leading-relaxed text-subtle">
          С 25 декабря по 14 января двор сам вешает гирлянду, ставит ёлку и пускает снег. Напоминаний нет. Тема оформления при этом не меняется.
        </p>
        <button
          type="button"
          role="switch"
          aria-checked={ny.any}
          onClick={() => ny.toggleAny()}
          className="mt-3 flex h-12 w-full items-center justify-between rounded-xl bg-elevated px-4 text-sm"
        >
          <span>В любой день</span>
          <span className={ny.any ? "text-fg" : "text-subtle"}>{ny.any ? "включено" : "выключено"}</span>
        </button>
        <p className="mt-2 text-center text-[13px] leading-relaxed text-subtle">
          {ny.any && !ny.season
            ? "Включено руками. Праздник горит и вне календаря."
            : "Ручное включение в любой другой день. С 25 декабря по 14 января тема загорается сама, этот пункт на те дни не влияет."}
        </p>
        <button
          type="button"
          role="switch"
          aria-checked={ny.mute}
          aria-disabled={!ny.season}
          disabled={!ny.season}
          onClick={() => ny.toggleMute()}
          className="mt-3 flex h-12 w-full items-center justify-between rounded-xl bg-elevated px-4 text-sm disabled:opacity-40"
        >
          <span>Выключить на праздники</span>
          <span className={ny.mute ? "text-fg" : "text-subtle"}>
            {ny.season ? (ny.mute ? "включено" : "выключено") : "недоступно"}
          </span>
        </button>
        <p className="mt-2 text-center text-[13px] leading-relaxed text-subtle">
          {ny.season
            ? "Только пока идут эти дни. Снимает снег и гирлянду до 14 января. В следующий сезон тема снова включится сама."
            : "Сейчас не 25 декабря — 14 января. Пункт серый и не нажимается. Откроется сам в эти дни."}
        </p>
      </section>

      {/* Размер и гарнитура читалки. Превью фразы сразу показывает, чем поедет рассказ. */}
      <FontSizeCard />
      {/* Открытка цитаты дня. Выключенный режим прячет остальную карточку, превью не крутится зря. */}
      <PostcardCard />

      {/* Повтор обучения. Первый заход водит сам, медаль — в конце. Здесь только ручной старт. */}
      <section data-tour="set-tour" className="mt-3 rounded-2xl bg-surface px-4 py-4 shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
        <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium tracking-[0.14em] text-muted uppercase">
          <GraduationCap className="size-3.5" />
          Обучение
        </p>
        <p className="mt-1 text-center text-[13px] leading-relaxed text-subtle">
          Первый заход сам водит по двору и заходит в разделы. Дойдёшь до конца — будет медаль. Потом само не лезет.
        </p>
        <button
          type="button"
          onClick={() => {
            void navigate({ to: "/" });
            window.setTimeout(() => startTour(), 80);
          }}
          className="mt-3 flex h-12 w-full items-center justify-center rounded-xl bg-elevated text-sm font-medium"
        >
          Пройти обучение заново
        </button>
      </section>

      {/* Нижний ряд. Спрятанный пункт остаётся достижимым со своего экрана, кнопка лишь уходит из дока. */}
      <section data-tour="set-dock" className="mt-3 rounded-2xl bg-surface px-4 py-4 shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
        <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium tracking-[0.14em] text-muted uppercase">
          <Columns3 className="size-3.5" />
          Нижнее меню
        </p>
        <p className="mt-1 text-center text-[13px] leading-relaxed text-subtle">
          Закладки, Цитатник, Зашквары и Инфо можно убрать из нижнего ряда — остальные кнопки растянутся. По умолчанию Зашквары на месте, Цитатник и Закладки спрятаны. Цитатник всё равно открывается с «Цитаты дня».
        </p>
        <button
          type="button"
          role="switch"
          aria-checked={books.show}
          onClick={() => books.set(!books.show)}
          className="mt-3 flex h-12 w-full items-center justify-center gap-3 rounded-xl bg-elevated px-4 text-sm font-medium"
        >
          <span className="inline-flex items-center gap-2">
            {books.show ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
            Закладки
          </span>
          <span
            className={cn(
              "rounded-full px-3 py-1 text-[11px]",
              books.show ? "bg-off text-off-fg" : "bg-danger text-danger-fg",
            )}
          >
            {books.show ? "включены" : "отключены"}
          </span>
        </button>
        <button
          type="button"
          role="switch"
          aria-checked={citats.show}
          onClick={() => citats.set(!citats.show)}
          className="mt-2 flex h-12 w-full items-center justify-center gap-3 rounded-xl bg-elevated px-4 text-sm font-medium"
        >
          <span className="inline-flex items-center gap-2">
            <Quote className={cn("size-4", !citats.show && "opacity-50")} />
            Цитатник
          </span>
          <span
            className={cn(
              "rounded-full px-3 py-1 text-[11px]",
              citats.show ? "bg-off text-off-fg" : "bg-danger text-danger-fg",
            )}
          >
            {citats.show ? "включён" : "отключён"}
          </span>
        </button>
        <button
          type="button"
          role="switch"
          aria-checked={zash.show}
          onClick={() => zash.set(!zash.show)}
          className="mt-2 flex h-12 w-full items-center justify-center gap-3 rounded-xl bg-elevated px-4 text-sm font-medium"
        >
          <span className="inline-flex items-center gap-2">
            <Trophy className={cn("size-4", !zash.show && "opacity-50")} />
            Зашквары
          </span>
          <span
            className={cn(
              "rounded-full px-3 py-1 text-[11px]",
              zash.show ? "bg-off text-off-fg" : "bg-danger text-danger-fg",
            )}
          >
            {zash.show ? "включены" : "отключены"}
          </span>
        </button>
        <button
          type="button"
          role="switch"
          aria-checked={info.show}
          onClick={() => info.set(!info.show)}
          className="mt-2 flex h-12 w-full items-center justify-center gap-3 rounded-xl bg-elevated px-4 text-sm font-medium"
        >
          <span className="inline-flex items-center gap-2">
            {info.show ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
            Инфо
          </span>
          <span
            className={cn(
              "rounded-full px-3 py-1 text-[11px]",
              info.show ? "bg-off text-off-fg" : "bg-danger text-danger-fg",
            )}
          >
            {info.show ? "включено" : "отключено"}
          </span>
        </button>
      </section>

      <section className="mt-3 rounded-2xl bg-surface px-4 py-4 shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
        <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium tracking-[0.14em] text-muted uppercase">
          <Sparkles className="size-3.5" />
          {/* Локальный чат. Сеть не нужна. Кнопки входа можно оставить одну, обе или ни одной. */}
          Юрец AI
        </p>
        <p className="mt-1 text-center text-[13px] leading-relaxed text-subtle">
          Локальный ИИ, сеть не нужна. Знает сагу, на один вопрос отвечает по-разному и иногда несёт зашквар просто так. Кнопка по умолчанию и внизу, и сверху рядом с темой. Можно оставить одну или убрать обе.
        </p>
        <button
          type="button"
          role="switch"
          aria-checked={ai.show}
          onClick={() => ai.set(!ai.show)}
          className="mt-3 flex h-12 w-full items-center justify-center gap-3 rounded-xl bg-elevated px-4 text-sm font-medium"
        >
          <span>Кнопка в нижнем меню</span>
          <span className={cn("rounded-full px-3 py-1 text-[11px]", ai.show ? "bg-off text-off-fg" : "bg-danger text-danger-fg")}>
            {ai.show ? "включена" : "отключена"}
          </span>
        </button>
        <button
          type="button"
          role="switch"
          aria-checked={aiTop.show}
          onClick={() => aiTop.set(!aiTop.show)}
          className="mt-2 flex h-12 w-full items-center justify-center gap-3 rounded-xl bg-elevated px-4 text-sm font-medium"
        >
          <span>Кнопка сверху слева</span>
          <span className={cn("rounded-full px-3 py-1 text-[11px]", aiTop.show ? "bg-off text-off-fg" : "bg-danger text-danger-fg")}>
            {aiTop.show ? "включена" : "отключена"}
          </span>
        </button>
        <button
          type="button"
          role="switch"
          aria-checked={aiKeep.on}
          onClick={() => {
            const next = !aiKeep.on;
            migrateChatLog(next);
            aiKeep.set(next);
          }}
          className="mt-2 flex h-12 w-full items-center justify-center gap-3 rounded-xl bg-elevated px-4 text-sm font-medium"
        >
          <span>Сохранять историю</span>
          <span className={cn("rounded-full px-3 py-1 text-[11px]", aiKeep.on ? "bg-off text-off-fg" : "bg-danger text-danger-fg")}>
            {aiKeep.on ? "включено" : "отключено"}
          </span>
        </button>
        <p className="mt-1 text-center text-[12px] leading-relaxed text-subtle">
          По умолчанию переписка сгорает, когда закрыл сборник. Если включить — останется на этом телефоне.
        </p>
        <Link
          to="/chat"
          className="mt-3 flex h-12 w-full items-center justify-center rounded-xl bg-hero px-4 text-sm font-medium text-hero-fg"
        >
          Открыть чат
        </Link>
        <button
          type="button"
          onClick={() => {
            try {
              sessionStorage.setItem(AI_SHARE_KEY, "1");
            } catch {
              /* ignore */
            }
            void navigate({ to: "/chat" });
          }}
          className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-tg px-4 text-sm font-medium text-tg-fg"
        >
          <Share2 className="size-4" />
          Поделиться
        </button>
        <button
          type="button"
          onClick={() => {
            const how = pinChatShortcut();
            if (how === "ok") setAiNote("Android спросит: добавить ярлык «Юрец AI» на рабочий стол.");
            else if (how === "need") setAiNote("Разреши ярлыки и нажми ещё раз.");
            else setAiNote("Ярлык ставится в телефонной сборке. Здесь чат уже открывается с /chat.");
          }}
          className="mt-2 flex h-12 w-full items-center justify-center rounded-xl bg-gold px-4 text-sm font-medium text-gold-fg"
        >
          Ярлык «Юрец AI» на рабочий стол
        </button>
        <button
          type="button"
          onClick={() => {
            if (!wipeChat) {
              setWipeChat(true);
              return;
            }
            clearChatLog();
            setWipeChat(false);
            playRain();
            setAiNote("История стёрта. Можно звонить сначала.");
          }}
          className="mt-2 flex h-12 w-full items-center justify-center rounded-xl bg-danger px-4 text-sm font-medium text-danger-fg"
        >
          {wipeChat ? "Точно стереть чат?" : "Очистить историю"}
        </button>
        {aiNote ? <p className="mt-2 text-center text-[12px] text-gold">{aiNote}</p> : null}
      </section>

      <section className="mt-3 rounded-2xl bg-surface px-4 py-4 shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
        <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium tracking-[0.14em] text-muted uppercase">
          <Quote className="size-3.5" />
          {/* Цитата на рабочий стол телефона. В браузере превью жест только объяснит, что виджета нет. */}
          Виджет
        </p>
        <p className="mt-1 text-center text-[13px] leading-relaxed text-subtle">
          «Цитата дня из Жизни Юрца» на рабочий стол — только фраза и кто орёт. Меняется сама, по выбранному интервалу. По умолчанию раз в сутки.
        </p>
        <button
          type="button"
          onClick={() => {
            const how = pinQuoteWidget();
            if (how === "ok") setWidgetNote("Android спросит: добавить виджет на рабочий стол.");
            else if (how === "old") setWidgetNote("Зажми пустое место на рабочем столе → Виджеты → Жизнь Юрца.");
            else if (how === "need") setWidgetNote("Система не даёт ставить виджеты из приложения. Добавь вручную: долгий тап по столу.");
            else setWidgetNote("Виджет ставится в телефонной сборке.");
          }}
          className="mt-3 flex h-12 w-full items-center justify-center rounded-xl bg-gold px-4 text-sm font-medium text-gold-fg"
        >
          Добавить «Цитату дня» на рабочий стол
        </button>
        <p className="mt-3 text-center text-[12px] leading-relaxed text-subtle">Как часто менять цитату</p>
        <div className="mt-2 grid grid-cols-4 gap-2">
          {WIDGET_HOURS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => widget.set(opt.id)}
              className={cn(
                "flex h-11 items-center justify-center rounded-xl text-sm font-medium",
                widget.hours === opt.id ? "bg-accent text-accent-fg" : "bg-elevated text-fg",
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
        {widgetNote ? <p className="mt-2 text-center text-[12px] text-gold">{widgetNote}</p> : null}
        <button
          type="button"
          role="switch"
          aria-checked={widgetCard}
          onClick={() => {
            const next = !widgetCard;
            setWidgetCardOn(next);
            setWidgetCard(next);
          }}
          className="mt-3 flex h-12 w-full items-center justify-center gap-3 rounded-xl bg-elevated px-4 text-sm font-medium"
        >
          <span>Кнопка «Открытка»</span>
          <span className="text-muted">{widgetCard ? "на виджете" : "спрятана"}</span>
        </button>
        <p className="mt-2 text-center text-[12px] leading-relaxed text-subtle">
          По тапу сразу собирает открытку в случайном стиле и кладёт в галерею. Фон, узор и шрифт каждый раз другие.
        </p>
      </section>

      <section className="mt-3 rounded-2xl bg-surface px-4 py-4 shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
        <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium tracking-[0.14em] text-muted uppercase">
          <Volume2 className="size-3.5" />
          {/* Второй виджет: та же случайная реплика, что плеер на вкладке героев. */}
          Голос двора
        </p>
        <p className="mt-1 text-center text-[13px] leading-relaxed text-subtle">
          То же, что плеер в разделе «Герои»: случайная реплика по кнопке воспроизведения. Только на рабочем столе.
        </p>
        <button
          type="button"
          onClick={() => {
            const how = pinVoiceWidget();
            if (how === "ok") setVoiceNote("Android спросит: добавить «Голос двора» на рабочий стол.");
            else if (how === "old") setVoiceNote("Зажми пустое место на рабочем столе → Виджеты → Голос двора.");
            else if (how === "need") setVoiceNote("Добавь вручную: долгий тап по столу → виджеты.");
            else setVoiceNote("Виджет ставится в телефонной сборке.");
          }}
          className="mt-3 flex h-12 w-full items-center justify-center rounded-xl bg-gold px-4 text-sm font-medium text-gold-fg"
        >
          Добавить «Голос двора» на рабочий стол
        </button>
        {voiceNote ? <p className="mt-2 text-center text-[12px] text-gold">{voiceNote}</p> : null}
      </section>

      <section className="mt-3 rounded-2xl bg-surface px-4 py-4 shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
        <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium tracking-[0.14em] text-muted uppercase">
          <Volume2 className="size-3.5" />
          {/* Звук и вибрация на все игры и на перетаскивание карточек. По умолчанию оба включены. */}
          Мультимедиа
        </p>
        <p className="mt-1 text-center text-[13px] leading-relaxed text-subtle">
          Звук и вибрация на всё приложение: Помойкобол, Алконоид, Юртрис, Юрца игра, отбив, гол, перетаскивание карточек. По умолчанию оба включены.
        </p>
        <button
          type="button"
          role="switch"
          aria-checked={sound.on}
          onClick={() => sound.set(!sound.on)}
          className="mt-3 flex h-12 w-full items-center justify-center gap-3 rounded-xl bg-elevated px-4 text-sm font-medium"
        >
          <span className="inline-flex items-center gap-2">
            {sound.on ? <Volume2 className="size-4" /> : <VolumeX className="size-4 opacity-50" />}
            Звук
          </span>
          <span
            className={cn(
              "rounded-full px-3 py-1 text-[11px]",
              sound.on ? "bg-off text-off-fg" : "bg-danger text-danger-fg",
            )}
          >
            {sound.on ? "включён" : "отключён"}
          </span>
        </button>
        <button
          type="button"
          role="switch"
          aria-checked={vibe.on}
          onClick={() => vibe.set(!vibe.on)}
          className="mt-2 flex h-12 w-full items-center justify-center gap-3 rounded-xl bg-elevated px-4 text-sm font-medium"
        >
          <span className="inline-flex items-center gap-2">
            {vibe.on ? <Vibrate className="size-4" /> : <Vibrate className="size-4 opacity-50" />}
            Вибрация
          </span>
          <span
            className={cn(
              "rounded-full px-3 py-1 text-[11px]",
              vibe.on ? "bg-off text-off-fg" : "bg-danger text-danger-fg",
            )}
          >
            {vibe.on ? "включена" : "отключена"}
          </span>
        </button>
      </section>

      <section className="mt-3 rounded-2xl bg-surface px-4 py-4 shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
        <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium tracking-[0.14em] text-muted uppercase">
          <Monitor className="size-3.5" />
          {/* Не гасить, пока сборник открыт. Иначе Помойкобол и Юртрис уснут посреди розыгрыша. */}
          Экран
        </p>
        <p className="mt-1 text-center text-[13px] leading-relaxed text-subtle">
          Полезно в Помойкоболе, Алконоиде, Юртрисе и Юрца игре: телефон не уснёт посреди розыгрыша. Пока включено — экран горит, пока сборник открыт.
        </p>
        <button
          type="button"
          role="switch"
          aria-checked={awake.on}
          onClick={() => awake.set(!awake.on)}
          className="mt-3 flex h-12 w-full items-center justify-center gap-3 rounded-xl bg-elevated px-4 text-sm font-medium"
        >
          <span className="inline-flex items-center gap-2">
            <Monitor className={cn("size-4", !awake.on && "opacity-50")} />
            Не гасить экран
          </span>
          <span
            className={cn(
              "rounded-full px-3 py-1 text-[11px]",
              awake.on ? "bg-off text-off-fg" : "bg-danger text-danger-fg",
            )}
          >
            {awake.on ? "включено" : "отключено"}
          </span>
        </button>
      </section>

      <section className="mt-3 rounded-2xl bg-surface px-4 py-4 shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
        <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium tracking-[0.14em] text-muted uppercase">
          <BookOpen className="size-3.5" />
          {/* Своя полоса в рассказе. Если наезжает на системную — выключают, остаётся обычный скролл. */}
          Читалка
        </p>
        <p className="mt-1 text-center text-[13px] leading-relaxed text-subtle">
          Справа в рассказе — полоса, чтобы мотать пальцем, не свайпая. Если накладывается на системную — выключи, вернётся обычный скролл.
        </p>
        <button
          type="button"
          role="switch"
          aria-checked={scrub.show}
          onClick={() => scrub.set(!scrub.show)}
          className="mt-3 flex h-12 w-full items-center justify-center gap-3 rounded-xl bg-elevated px-4 text-sm font-medium"
        >
          <span className="inline-flex items-center gap-2">
            {scrub.show ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
            Полоса прокрутки
          </span>
          <span
            className={cn(
              "rounded-full px-3 py-1 text-[11px]",
              scrub.show ? "bg-off text-off-fg" : "bg-danger text-danger-fg",
            )}
          >
            {scrub.show ? "включена" : "отключена"}
          </span>
        </button>
      </section>

      <section className="mt-3 rounded-2xl bg-surface px-4 py-4 shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
        <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium tracking-[0.14em] text-muted uppercase">
          <BookCheck className="size-3.5" />
          {/* Сброс отметок. Тексты остаются. Второй тап обязателен, дождь — знак, что отметки уже сняты. */}
          Прочитанное
        </p>
        <p className="mt-1 text-center text-[13px] leading-relaxed text-subtle">
          Сбросит отметки «прочитано» у всех рассказов. Сами тексты на месте.
        </p>
        <button
          type="button"
          onClick={() => {
            if (!wipeRead) {
              setWipeRead(true);
              return;
            }
            clearAllRead();
            playRain();
            setWipeRead(false);
          }}
          className="mt-3 flex h-12 w-full items-center justify-center rounded-xl bg-danger px-4 text-sm font-medium text-danger-fg"
        >
          {wipeRead ? "Точно сбросить всё?" : `Очистить прочитанное${readN ? " · " + readN : ""}`}
        </button>
      </section>

      <section className="mt-3 rounded-2xl bg-surface px-4 py-4 shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
        <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium tracking-[0.14em] text-muted uppercase">
          <Users className="size-3.5" />
          {/* Заводской порядок карточек. Сами герои и их биографии не трогаются. */}
          Герои
        </p>
        <p className="mt-1 text-center text-[13px] leading-relaxed text-subtle">
          Вернёт карточки во вкладке «Герои» к заводскому порядку. Сами герои на месте.
        </p>
        <button
          type="button"
          onClick={() => {
            if (!wipeChar) {
              setWipeChar(true);
              return;
            }
            resetCharOrder();
            playRain();
            setWipeChar(false);
          }}
          className="mt-3 flex h-12 w-full items-center justify-center rounded-xl bg-danger px-4 text-sm font-medium text-danger-fg"
        >
          {wipeChar ? "Точно сбросить всё?" : "Сбросить позиции Героев"}
        </button>
      </section>

      <section className="mt-3 rounded-2xl bg-surface px-4 py-4 shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
        <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium tracking-[0.14em] text-muted uppercase">
          <Gamepad2 className="size-3.5" />
          {/* Заводской порядок хаба: квест, кроссворды, Помойкобол, Алконоид, Юртрис, Юрца игра. */}
          Игры
        </p>
        <p className="mt-1 text-center text-[13px] leading-relaxed text-subtle">
          Вернёт карточки во вкладке «Игры» к заводскому порядку: квест, кроссворды, Помойкобол, Алконоид, Юртрис, Юрца игра.
        </p>
        <button
          type="button"
          onClick={() => {
            if (!wipeGames) {
              setWipeGames(true);
              return;
            }
            resetGameOrder();
            playRain();
            setWipeGames(false);
          }}
          className="mt-3 flex h-12 w-full items-center justify-center rounded-xl bg-danger px-4 text-sm font-medium text-danger-fg"
        >
          {wipeGames ? "Точно сбросить всё?" : "Сбросить порядок игр"}
        </button>
      </section>

      <section className="mt-3 rounded-2xl bg-surface px-4 py-4 shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
        <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium tracking-[0.14em] text-muted uppercase">
          <Smartphone className="size-3.5" />
          {/* Ярлык лаунчера. В превью выбор запоминается, картинка на телефоне меняется уже в APK. */}
          Иконка приложения
        </p>
        <p className="mt-1 text-center text-[13px] leading-relaxed text-subtle">
          На телефоне меняется ярлык в лаунчере. Иногда система думает пару секунд.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-3">
          {APP_ICONS.map((opt) => {
            const on = icon.id === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => icon.set(opt.id)}
                className={cn(
                  "overflow-hidden rounded-xl text-left",
                  on ? "shadow-[0_0_0_2px_var(--color-accent)]" : "shadow-[0_0_0_1px_rgba(255,255,255,0.08)]",
                )}
              >
                <img src={opt.src} alt="" className="aspect-square w-full object-cover" />
                <span className={cn("block px-2 py-2 text-center text-[12px] font-semibold leading-tight", on ? "bg-accent text-accent-fg" : "bg-elevated")}>
                  {opt.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="mt-3 rounded-2xl bg-surface px-4 py-4 shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
        <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium tracking-[0.14em] text-muted uppercase">
          <Type className="size-3.5" />
          {/* Подпись под ярлыком. Три готовых варианта, свой текст здесь не вводится. */}
          Название приложения
        </p>
        <p className="mt-1 text-center text-[13px] leading-relaxed text-subtle">
          Подпись под ярлыком на телефоне. Три варианта — короткий и два с подзаголовком. Иногда система думает пару секунд.
        </p>
        <div className="mt-3 flex flex-col gap-2">
          {APP_NAMES.map((opt) => {
            const on = appName.id === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => appName.set(opt.id)}
                className={cn(
                  "flex min-h-12 w-full items-center justify-center rounded-xl px-3 py-2 text-center text-[13px] font-semibold leading-snug",
                  on ? "bg-accent text-accent-fg" : "bg-elevated text-fg",
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>

      <section className="yard-file mt-3 rounded-2xl bg-[#1a140c] px-4 py-4 shadow-[0_0_0_1px_#e3b341]">
        <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium tracking-[0.14em] text-[#e3b341] uppercase">
          <ArchiveRestore className="size-3.5" />
          {/* Один json: лицензия, чтение, игры, зашквары, стена, тумблеры. На телефоне — /sdcard/Backup. */}
          Справка двора
        </p>
        <p className="mt-1 text-center text-[13px] leading-relaxed text-subtle">
          Лицензия, прочитанное, игры, зашквары, стена подъезда и тумблеры — всё в одном файле. На телефоне кладётся в папку Backup во внутренней памяти: /sdcard/Backup/Жизнь Юрца.json. На другом телефоне — верни эту справку.
        </p>
        <button
          type="button"
          onClick={() => {
            setBakErr("");
            void exportBackup()
              .then((how) => {
                if (how === "native") setBakMsg("Справка: /sdcard/Backup/Жизнь Юрца.json");
                else if (how === "need") setBakMsg("Разреши доступ к файлам и нажми экспорт ещё раз.");
                else setBakMsg("Файл «Жизнь Юрца.json» скачан. На телефоне он кладётся в /sdcard/Backup/.");
              })
              .catch(() => setBakErr("Не удалось забрать справку."));
          }}
          className="mt-3 flex h-12 w-full items-center justify-center rounded-xl bg-tg px-4 text-sm font-medium text-tg-fg"
        >
          Забрать справку (экспорт)
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            const reader = new FileReader();
            reader.onload = () => {
              try {
                const pack = parseBackup(String(reader.result || ""));
                applyBackup(pack);
                setBakAsk(false);
                setBakErr("");
                setBakMsg("Справка двора вернулась. Двор всё вспомнил.");
                window.setTimeout(() => window.location.reload(), 500);
              } catch (err) {
                setBakErr(err instanceof Error ? err.message : "Файл не справка.");
              }
            };
            reader.readAsText(f);
          }}
        />
        <button
          type="button"
          onClick={() => {
            if (!bakAsk) {
              setBakAsk(true);
              return;
            }
            fileRef.current?.click();
          }}
          className="mt-2 flex h-12 w-full items-center justify-center rounded-xl bg-off px-4 text-sm font-medium text-off-fg"
        >
          {bakAsk ? "Точно вернуть справку?" : "Вернуть справку (импорт)"}
        </button>
        {bakMsg ? <p className="mt-2 text-center text-[12px] text-gold">{bakMsg}</p> : null}
        {bakErr ? <p className="mt-2 text-center text-[12px] text-danger">{bakErr}</p> : null}
        <Link
          to="/passport"
          className="mt-3 flex h-12 w-full items-center justify-center rounded-xl bg-[#e3b341] px-4 text-sm font-medium text-[#1a1408]"
        >
          Паспорт двора
        </Link>
      </section>

      <section className="mt-3 rounded-2xl bg-surface px-4 py-4 shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
        <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium tracking-[0.14em] text-muted uppercase">
          <Bell className="size-3.5" />
          {/* Мастер-выключатель. Пока он выключен, каналы спрятаны и стуки не ставятся. */}
          Уведомления
        </p>
        <p className="mt-1 text-center text-[13px] leading-relaxed text-subtle">
          {notesMaster
            ? "Двор и обновления стучат в свой час. Разработка — Grok и Gemini, только с лицензией разработчика."
            : "Уведомления выключены. Каналы спрятаны, стуки не приходят."}
        </p>
        <button
          type="button"
          role="switch"
          aria-checked={notesMaster}
          onClick={() => {
            const next = !notesMaster;
            setNotesMaster(next);
            setNotesMasterUi(next);
          }}
          className="mt-3 flex h-12 w-full items-center justify-between rounded-xl bg-elevated px-4 text-sm font-medium"
        >
          <span>Уведомления</span>
          <span className={cn("rounded-full px-3 py-1 text-xs", notesMaster ? "bg-accent text-accent-fg" : "bg-surface")}>
            {notesMaster ? "включены" : "выключены"}
          </span>
        </button>
        {notesMaster ? (
        <>
        <button
          type="button"
          onClick={() => void notesAsk().then((how) => setNotesMsg(notesHint(how)))}
          className="notes-ask mt-3 flex h-11 w-full items-center justify-center rounded-xl bg-elevated px-4 text-sm font-medium"
        >
          Разрешить уведомления
        </button>
        <p className="mt-2 text-center text-[13px] text-subtle">{notesPermText(notesPerm)}</p>
        <NoteLane
          title="Двор"
          text="Один стук: то про сборник, то про игру. Выключишь своё время — стук через сутки после прошлого."
          chan={notesPlan.day}
          allowSpan
          onChange={(chan) => {
            const next = setNotesPlan({ ...notesPlan, day: chan });
            setNotesPlanUi(next);
          }}
          onTest={() => void notesTest("day").then((how) => setNotesMsg(notesHint(how)))}
        />
        <NoteLane
          title="Обновления"
          text="В выбранный час телефон проверяет GitHub. Если версия новее — придёт стук."
          chan={notesPlan.upd}
          onChange={(chan) => {
            const next = setNotesPlan({ ...notesPlan, upd: chan });
            setNotesPlanUi(next);
          }}
          onTest={() => void notesTest("upd").then((how) => setNotesMsg(notesHint(how)))}
        />
        <button
          type="button"
          role="switch"
          aria-checked={bootUpd}
          onClick={() => {
            const next = !bootUpd;
            setBootUpdate(next);
            setBootUpdUi(next);
          }}
          className="mt-3 flex h-12 w-full items-center justify-between rounded-xl bg-elevated px-4 text-sm font-medium"
        >
          <span>Проверять обновления при запуске</span>
          <span className={cn("rounded-full px-3 py-1 text-xs", bootUpd ? "bg-accent text-accent-fg" : "bg-surface")}>
            {bootUpd ? "включено" : "выключено"}
          </span>
        </button>
        <p className="mt-2 text-center text-[12px] leading-relaxed text-subtle">
          Если выключить, при открытии сборника GitHub не спрашивается. Суточный стук канала «Обновления» остаётся.
        </p>
        {dev.on ? (
          <>
            <p className="mt-5 text-center text-[11px] font-medium tracking-[0.14em] text-muted uppercase">Разработка</p>
            <p className="mt-1 text-center text-[12px] leading-relaxed text-subtle">
              Два канала, каждый со своим часом и своей датой. Grok собирает двор. Gemini помогает дописать проект: новые идеи и другой взгляд.
            </p>
            <NoteLane
              title="Разработка в Grok"
              text="Тот же чат, что кнопка «Разработка в Grok» в админке. Канал по умолчанию выключен."
              chan={notesPlan.dev}
              allowDate
              dateNote="Без даты стук каждый день в выбранный час. Дата — день, когда сбросятся лимиты Grok."
              onChange={(chan) => {
                const next = setNotesPlan({ ...notesPlan, dev: chan });
                setNotesPlanUi(next);
              }}
              onTest={() => void notesTest("dev").then((how) => setNotesMsg(notesHint(how)))}
            />
            <NoteLane
              title="Разработка в Gemini"
              text="Тап откроет приложение Gemini. Пока без конкретного чата. Час и дата не связаны с Grok. Канал по умолчанию выключен."
              chan={notesPlan.gem}
              allowDate
              dateNote="Без даты стук каждый день в выбранный час. Дата — день, когда сбросятся лимиты Gemini."
              onChange={(chan) => {
                const next = setNotesPlan({ ...notesPlan, gem: chan });
                setNotesPlanUi(next);
              }}
              onTest={() => void notesTest("gem").then((how) => setNotesMsg(notesHint(how)))}
            />
          </>
        ) : null}
        <button
          type="button"
          onClick={() => void notesTest("all").then((how) => setNotesMsg(notesHint(how)))}
          className="mt-4 flex h-11 w-full items-center justify-center rounded-xl bg-gold px-4 text-sm font-medium text-gold-fg"
        >
          Проверить все уведомления
        </button>
        </>
        ) : null}
        {notesMsg ? <p className="mt-2 text-center text-[12px] text-gold">{notesMsg}</p> : null}
      </section>

      <section className="mt-3 rounded-2xl bg-surface px-4 py-4 shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
        <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium tracking-[0.14em] text-muted uppercase">
          <Download className="size-3.5" />
          {/* Куда брать сборку. Номер в тексте — APP_VERSION из каталога, не строка в этой карточке. */}
          Скачать и поставить
        </p>
        <p className="mt-1 text-center text-[13px] leading-relaxed text-subtle">
          Новая сборка {APP_VERSION}: Android — APK, iPhone — Safari или IPA, Windows — EXE,
          Ubuntu — DEB, компьютер — веб. Два места, откуда брать файл. Все версии — на GitHub Releases.
        </p>
        <a
          href={TG_UPDATE_URL}
          target="_blank"
          rel="noreferrer"
          className="mt-3 flex h-11 items-center justify-center gap-2 rounded-xl bg-tg px-4 text-sm font-medium text-tg-fg"
        >
          <Download className="size-4" />
          Скачать из Telegram
          <ExternalLink className="size-4 opacity-80" />
        </a>
        <a
          href={GITHUB_APK_URL}
          target="_blank"
          rel="noreferrer"
          className="mt-2 flex h-11 items-center justify-center gap-2 rounded-xl bg-gold px-4 text-sm font-medium text-gold-fg"
        >
          <Github className="size-4" />
          Скачать с GitHub
          <ExternalLink className="size-4 opacity-80" />
        </a>
        <a
          href={UPDATE_URL}
          target="_blank"
          rel="noreferrer"
          className="mt-2 flex h-11 items-center justify-center gap-2 rounded-xl bg-elevated px-4 text-sm font-medium"
        >
          <Github className="size-4" />
          Все релизы
          <ExternalLink className="size-4 opacity-80" />
        </a>
        <Link
          to="/apk"
          className="mt-2 flex h-11 w-full items-center justify-center rounded-xl bg-[#f0d78c] px-4 text-sm font-medium text-[#1a1408]"
        >
          Инструкция по установке
        </Link>
      </section>

      {/* Баг уходит в Telegram или на почту вместе с карточкой устройства. Форма — BugModal. */}
      <SettingsCard
        tone="tg"
        icon={<Bug className="size-4" />}
        title="Поддержка"
        titleIcon={<Bug className="size-3.5" />}
        text="Нашли дыру? Опишите, что сломалось, на каком экране, и по возможности приложите скриншот или запись экрана. Автор получит это в Telegram или на электронную почту."
        action="Сообщить о баге"
        onClick={() => setBugOpen(true)}
      />


      {/* Дверь на /donate. Пока ключа нет, рубль в шапке ведёт туда же. */}
      <section className="mt-3 rounded-2xl bg-surface px-4 py-4 shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
        <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium tracking-[0.14em] text-muted uppercase">
          <KeyRound className="size-3.5" />
          Лицензия
        </p>
        <p className="mt-1 text-center text-[13px] leading-relaxed text-subtle">
          Код доступа и добровольная поддержка двора. Пока лицензии нет, рубль в шапке ведёт сюда же.
        </p>
        <Link
          to="/donate"
          className="mt-3 flex h-11 w-full items-center justify-center rounded-xl bg-gold px-4 text-sm font-medium text-gold-fg"
        >
          Открыть лицензию
        </Link>
      </section>

      <Link
        to="/about"
        className="mt-5 flex h-14 w-full items-center justify-center rounded-2xl bg-[#c9a227] text-[16px] font-semibold text-[#1a1408]"
      >
        О приложении
      </Link>

      {/* Строка версии ещё и секретный набор админки. Номер по-прежнему берётся из каталога. */}
      <button
        type="button"
        onClick={onVersionTap}
        className="mt-8 w-full bg-transparent text-center text-[12px] leading-relaxed text-subtle"
      >
        Версия: {APP_VERSION}
        <br />
        Лицензия: {dev.on ? "Разработчик" : paid ? "Приобретена" : "Отсутствует"}
      </button>
      {verNote ? <p className="mt-2 text-center text-[12px] text-gold">{verNote}</p> : null}

      {adminOn ? (
        <>
      <div className="mt-8 flex items-center gap-3" role="separator" data-set-find>
        <span className="h-px flex-1 bg-border" />
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.16em] text-muted uppercase">
          <Shield className="size-3.5" />
          {/* Ниже только для разработчика. Ссылки на стол, студию и чаты сборки. Чужой аккаунт не пускаем. */}
          Админка
        </span>
        <span className="h-px flex-1 bg-border" />
      </div>
      <p className="mt-2 text-center text-[13px] leading-relaxed text-subtle" data-set-find>
        Предназначено исключительно для разработчика приложения. Здесь быстрые ссылки автора — чужой аккаунт сюда не пустят.
      </p>
      {adminNote ? <p className="mt-2 text-center text-[12px] text-gold">{adminNote}</p> : null}

      <section className="mt-3 rounded-2xl bg-surface px-4 py-4 shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
        <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium tracking-[0.14em] text-muted uppercase">
          <BookOpen className="size-3.5" />
          {/* Где сначала писались истории. Сценарий канала — отдельной кнопкой ниже, не здесь. */}
          Письменный стол
        </p>
        <p className="mt-1 text-center text-[13px] leading-relaxed text-subtle">
          Чат, где сначала придумали истории про Юрца. Истории пишутся здесь, сценарий канала — ниже, в студии.
        </p>
        <button
          type="button"
          onClick={() => openDevOnly(deskUrl())}
          className="mt-3 flex h-11 w-full items-center justify-center rounded-xl bg-[#c47a3a] px-4 text-sm font-medium text-[#1a120c]"
        >
          Открыть стол
        </button>
      </section>
      <section className="mt-3 rounded-2xl bg-surface px-4 py-4 shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
        <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium tracking-[0.14em] text-muted uppercase">
          <Tv className="size-3.5" />
          {/* YouTube-студия и полный сценарий. Истории остаются на столе выше. */}
          Творческая студия
        </p>
        <p className="mt-1 text-center text-[13px] leading-relaxed text-subtle">
          Панель канала на YouTube и чат, где лежит полный сценарий. Истории — на письменном столе выше.
        </p>
        <button
          type="button"
          onClick={() => openDevOnly(scriptUrl())}
          className="mt-3 flex h-11 w-full items-center justify-center rounded-xl bg-[#2f6f4e] px-4 text-sm font-medium text-[#f4f8f2]"
        >
          Открыть сценарий
        </button>
        <button
          type="button"
          onClick={() => openDevOnly(studioUrl())}
          className="mt-2 flex h-11 w-full items-center justify-center rounded-xl bg-[#8f3d55] px-4 text-sm font-medium text-[#fff4ea]"
        >
          Открыть студию
        </button>
      </section>
      <section className="mt-3 rounded-2xl bg-surface px-4 py-4 shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
        <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium tracking-[0.14em] text-muted uppercase">
          <Code2 className="size-3.5" />
          {/* Grok собирает двор, Gemini — другой взгляд. Конкретный чат Gemini ещё не прибит, открывается само приложение. */}
          Разработка
        </p>
        <p className="mt-1 text-center text-[13px] leading-relaxed text-subtle">
          Два входа. Grok — чат, где собирается двор. Gemini помогает дописать проект: новые идеи и другой взгляд на дело. Пока открывается само приложение Gemini, конкретный чат будет позже.
        </p>
        <button
          type="button"
          onClick={() => openDevOnly(devChatUrl())}
          className="mt-3 flex h-11 w-full items-center justify-center rounded-xl bg-[#1d4e89] px-4 text-sm font-medium text-[#f3f7ff]"
        >
          Разработка в Grok
        </button>
        <button
          type="button"
          onClick={() => openGemini()}
          className="mt-2 flex h-11 w-full items-center justify-center rounded-xl bg-[#3d4f8a] px-4 text-sm font-medium text-[#f4f6ff]"
        >
          Разработка в Gemini
        </button>
      </section>
      {/* Набор помойному королю. Живой номер в превью не лежит — его знает только телефонная сборка. */}
      <SettingsCard
        tone="call"
        icon={<Phone className="size-4" />}
        title="Связь"
        titleIcon={<Phone className="size-3.5" />}
        text="Позвонить помойному королю. Короткий набор, как его зовут. Живой номер в приложении не лежит."
        action="Позвонить"
        onClick={() => {
          if (dev.on) openKingDial();
          else if (paid) {
            const line = "Эта функция предназначена для разработчика.";
            setAdminNote(line);
          } else setDevOpen(true);
        }}
      />
      {dev.on ? (
      <section className="mt-3 rounded-2xl bg-surface px-4 py-4 shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
        <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium tracking-[0.14em] text-muted uppercase">
          <KeyRound className="size-3.5" />
          {/* Одно поле на все слова. Список слов закрыт ещё одним ключом разработчика. */}
          Чит-коды
        </p>
        <p className="mt-1 text-center text-[13px] leading-relaxed text-subtle">
          Одно поле на все слова двора. Регистр не важен. «Коды доступа» — список слов. Без кода разработчика этого блока нет.
        </p>
        <button
          type="button"
          onClick={() => setCheatOpen(true)}
          className="mt-3 flex h-11 w-full items-center justify-center rounded-xl bg-gold px-4 text-sm font-medium text-gold-fg"
        >
          Ввести код
        </button>
        <button
          type="button"
          onClick={() => setBookOpen(true)}
          className="mt-2 flex h-11 w-full items-center justify-center rounded-xl bg-[#3d5c4a] px-4 text-sm font-medium text-[#eaf3e4]"
        >
          Коды доступа
        </button>
      </section>
      ) : null}

      <section className={cn("mt-3 rounded-2xl bg-surface px-4 py-4 shadow-[0_0_0_1px_rgba(255,255,255,0.06)]", !dev.on && "opacity-40 grayscale")}>
        <button
          type="button"
          onClick={() => {
            if (!dev.on) {
              setDevOpen(true);
              return;
            }
            setHideRub(!readHideRub());
          }}
          className="flex h-12 w-full items-center justify-between rounded-xl bg-elevated px-4 text-sm font-medium"
        >
          <span>Спрятать ₽ в шапке</span>
          <span className={cn("rounded-full px-3 py-1 text-xs", rubHidden ? "bg-accent text-accent-fg" : "bg-surface")}>
            {rubHidden ? "спрятана" : "на месте"}
          </span>
        </button>
        <p className="mt-2 text-center text-[12px] leading-relaxed text-subtle">
          {dev.on
            ? "Кнопка рубля пропадёт из шапки. Снимешь лицензию разработчика — вернётся сама."
            : "Только с лицензией разработчика. Нажми — спросит код."}
        </p>
      </section>
      <button
        type="button"
        onClick={() => {
          hideAdmin();
          setVerNote("");
          setAdminNote("");
        }}
        className="mt-4 flex h-12 w-full items-center justify-center rounded-xl bg-[#1a3a4a] px-4 text-sm font-medium text-[#d7eef2]"
      >
        Закрыть админку
      </button>

        </>
      ) : null}

      {bugOpen ? <BugModal onClose={() => setBugOpen(false)} /> : null}
      {devOpen ? <DevModal onClose={() => setDevOpen(false)} /> : null}
      {dev.on && cheatOpen ? (
        <CheatModal
          onClose={() => setCheatOpen(false)}
          onRaven={() => {
            setCheatOpen(false);
            void navigate({ to: "/zashkvary" });
          }}
        />
      ) : null}
      {lockOpen ? (
        <LegendLock
          onClose={() => setLockOpen(false)}
          onOpen={() => {
            setLockOpen(false);
            setBookOpen(true);
          }}
        />
      ) : null}
      {dev.on && bookOpen ? <CheatBookModal onClose={() => setBookOpen(false)} /> : null}
    </main>
  );
}

// Маленький выбор в открытке: шрифт, фон, узор. Включённый — акцентный, остальные остаются тихими.
function Chip({
  on,
  label,
  click,
}: {
  on: boolean;
  label: string;
  click: () => void;
}) {
  return (
    <button
      type="button"
      onClick={click}
      className={cn(
        "h-9 rounded-full px-3 text-xs font-medium",
        on ? "bg-accent text-accent-fg" : "bg-elevated text-fg",
      )}
    >
      {label}
    </button>
  );
}

// Сборка открытки. Превью на canvas перерисовывается при любом изменении prefs.
function PostcardCard() {
  const [post, setPost] = useState<PostcardPrefs>(() => readPostcard());
  const [note, setNote] = useState("");
  const [pathDraft, setPathDraft] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Пишем в хранилище и сразу берём обратно то, что реально легло. Черновик пути до blur не сохраняется.
  function patch(p: Partial<PostcardPrefs>) {
    setPost(writePostcard(p));
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let dead = false;
    // Превью — образец, не сегодняшняя цитата. На главной открытка соберётся уже из цитаты дня.
    void drawPostcardPreview(canvas, post, {
      text: "Двор орёт, а Юрец уже в подъезде. Кто не верит — пусть сам послушает.",
      speaker: "Юрец",
      speakerId: "yurec",
    }).then(() => {
      if (dead) return;
    });
    return () => {
      dead = true;
    };
  }, [post]);

  return (
    <section data-tour="set-post" className="mt-3 rounded-2xl bg-surface px-4 py-4 shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
      <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium tracking-[0.14em] text-muted uppercase">
        <ImagePlus className="size-3.5" />
        Открытка
      </p>
      <p className="mt-1 text-center text-[13px] leading-relaxed text-subtle">
        Цитата дня собирается в карточку. Текст и фото одной ширины. Фон, узор и шрифт можно закрепить или оставить случайными.
      </p>
      <button
        type="button"
        role="switch"
        aria-checked={post.on}
        onClick={() => patch({ on: !post.on })}
        className="mt-3 flex h-12 w-full items-center justify-center gap-3 rounded-xl bg-elevated px-4 text-sm font-medium"
      >
        <span>Режим открытки</span>
        <span className={cn("rounded-full px-2 py-0.5 text-xs", post.on ? "bg-accent text-accent-fg" : "bg-bg text-muted")}>
          {post.on ? "включён" : "выключен"}
        </span>
      </button>
      {post.on ? (
      <>
      <p className="mt-4 text-center text-[11px] font-medium tracking-[0.14em] text-muted uppercase">Шрифт</p>
      <div className="mt-2 flex flex-wrap justify-center gap-1.5">
        {POST_FONTS.map((f) => (
          <Chip key={f.id} label={f.label} on={post.font === f.id} click={() => patch({ font: f.id })} />
        ))}
      </div>

      <p className="mt-4 text-center text-[11px] font-medium tracking-[0.14em] text-muted uppercase">Текст</p>
      <div className="mt-2 flex flex-wrap justify-center gap-1.5">
        <Chip label="Цитата дня" on={post.textMode === "day"} click={() => patch({ textMode: "day" })} />
        <Chip label="Свой" on={post.textMode === "custom"} click={() => patch({ textMode: "custom" })} />
      </div>
      {post.textMode === "custom" ? (
        <textarea
          value={post.customText}
          maxLength={280}
          rows={3}
          placeholder="Своя фраза на открытку"
          onChange={(e) => patch({ customText: e.target.value.slice(0, 280) })}
          className="mt-2 w-full resize-none rounded-xl bg-elevated px-3 py-2 text-sm text-fg outline-none"
        />
      ) : (
        <p className="mt-2 text-center text-[13px] text-subtle">Берётся цитата дня. Свой текст подставит то, что напишешь.</p>
      )}

      <p className="mt-4 text-center text-[11px] font-medium tracking-[0.14em] text-muted uppercase">Картинка</p>
      <div className="mt-2 flex flex-wrap justify-center gap-1.5">
        <Chip label="Кто сказал" on={post.image === "speaker"} click={() => patch({ image: "speaker" })} />
        <Chip label="Юрец" on={post.image === "yurec"} click={() => patch({ image: "yurec" })} />
        <Chip label="Своя" on={post.image === "custom"} click={() => patch({ image: "custom" })} />
        <Chip label="Без фото" on={post.image === "none"} click={() => patch({ image: "none" })} />
      </div>
      {post.image === "custom" ? (
        <div className="mt-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              void shrinkPostcardFile(file).then((url) => {
                if (!url) {
                  setNote("Картинку не прочитать.");
                  return;
                }
                patch({ customImage: url, image: "custom" });
                setNote("Своя картинка на месте. Она уменьшена, чтоб телефон не задохнулся.");
              });
            }}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex h-11 w-full items-center justify-center rounded-xl bg-elevated text-sm font-medium"
          >
            {post.customImage ? "Заменить картинку" : "Выбрать картинку"}
          </button>
        </div>
      ) : null}

      <p className="mt-4 text-center text-[11px] font-medium tracking-[0.14em] text-muted uppercase">Формат</p>
      <div className="mt-2 flex justify-center gap-1.5">
        <Chip label="JPG" on={post.format === "jpg"} click={() => patch({ format: "jpg" })} />
        <Chip label="PNG" on={post.format === "png"} click={() => patch({ format: "png" })} />
      </div>

      <p className="mt-4 text-center text-[11px] font-medium tracking-[0.14em] text-muted uppercase">Фон</p>
      <div className="mt-2 flex flex-wrap justify-center gap-1.5">
        {POST_PAPERS.map((f) => (
          <Chip key={f.id} label={f.label} on={post.paper === f.id} click={() => patch({ paper: f.id })} />
        ))}
      </div>

      <p className="mt-4 text-center text-[11px] font-medium tracking-[0.14em] text-muted uppercase">Узор</p>
      <div className="mt-2 flex flex-wrap justify-center gap-1.5">
        {POST_PATTERNS.map((f) => (
          <Chip key={f.id} label={f.label} on={post.pattern === f.id} click={() => patch({ pattern: f.id })} />
        ))}
      </div>

      <p className="mt-4 text-center text-[11px] font-medium tracking-[0.14em] text-muted uppercase">Папка</p>
      <p className="mt-1 text-center text-[13px] text-subtle">Куда класть в галерее. По умолчанию Pictures/Yurec_Xuec.</p>
      <input
        value={pathDraft ?? post.path}
        onChange={(e) => setPathDraft(e.target.value)}
        onBlur={() => {
          if (pathDraft == null) return;
          patch({ path: pathDraft });
          setPathDraft(null);
        }}
        className="mt-2 h-11 w-full rounded-xl bg-elevated px-3 text-center text-sm text-fg outline-none"
        aria-label="Папка открыток"
      />
      <p className="mt-1 text-center text-[12px] text-muted">{postcardFolder({ ...post, path: pathDraft ?? post.path })}</p>

      <p className="mt-4 text-center text-[13px] text-subtle">Размеры. Тяни ползунок — превью внизу меняется сразу.</p>
      {(
        [
          ["quote", "Шрифт цитаты", 50, 180],
          ["author", "Шрифт автора", 50, 200],
          ["caption", "Шрифт подписи", 50, 200],
          ["stamp", "Размер печати", 40, 200],
          ["photo", "Размер картинки", 40, 150],
          ["plate", "Фон текста", 60, 170],
          ["frame", "Рамка", 30, 220],
        ] as const
      ).map(([key, label, min, max]) => (
        <label key={key} className="mt-3 block text-left">
          <span className="flex justify-between text-[13px] text-muted">
            <span>{label}</span>
            <b className="text-fg">{post[key]}%</b>
          </span>
          <input
            type="range"
            min={min}
            max={max}
            value={post[key]}
            onChange={(e) => patch({ [key]: Number(e.target.value) })}
            className="mt-1 w-full accent-[#c9a227]"
          />
        </label>
      ))}

      <canvas ref={canvasRef} className="mx-auto mt-4 block w-[240px] max-w-full rounded-2xl shadow-[0_0_0_1px_rgba(255,255,255,0.08)]" />
      <button
        type="button"
        onClick={() => patch({ roll: post.roll + 1 })}
        className="mt-3 flex h-11 w-full items-center justify-center rounded-xl bg-elevated text-sm font-medium"
      >
        Другой вариант
      </button>
      {note ? <p className="mt-2 text-center text-[13px] text-subtle">{note}</p> : null}
      </>
      ) : null}
    </section>
  );
}

// Размер читалки: число и шкала пишут один и тот же размер, но помнят, чего коснулись последним.
function FontSizeCard() {
  const { size, source, face } = useReaderFont();
  const [draft, setDraft] = useState(String(size));
  const [touched, setTouched] = useState<FontSource>(source);
  const stack = fontFaceById(face).stack;

  useEffect(() => {
    setDraft(String(size));
    setTouched(source);
  }, [size, source]);

  // src нужен подписи «последним было». Само число всё равно режется границами в setReaderFont.
  function apply(raw: string, src: FontSource) {
    const n = Number(raw);
    if (!Number.isFinite(n)) return;
    setReaderFont(n, src);
    setTouched(src);
  }

  return (
    <section className="mt-3 rounded-2xl bg-surface px-4 py-4 shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
      <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium tracking-[0.14em] text-muted uppercase">
        <Type className="size-3.5" />
        Размер текста
      </p>
      <p className="mt-1 text-center text-[13px] leading-relaxed text-subtle">
        От {FONT_MIN} до {FONT_MAX}. Число руками или шкала. Чего коснулся последним — то и стоит. Кнопка A± в рассказе возвращает {FONT_DEFAULT}.
      </p>
      <div className="mt-3 flex items-center gap-3">
        <input
          type="number"
          inputMode="numeric"
          min={FONT_MIN}
          max={FONT_MAX}
          value={draft}
          aria-label="Размер текста числом"
          onChange={(e) => {
            const raw = e.target.value;
            setDraft(raw);
            setTouched("keys");
            const n = Number(raw);
            if (Number.isInteger(n) && n >= FONT_MIN && n <= FONT_MAX) apply(raw, "keys");
          }}
          onBlur={() => {
            const n = Number(draft);
            const next = Number.isFinite(n)
              ? Math.max(FONT_MIN, Math.min(FONT_MAX, Math.round(n)))
              : FONT_DEFAULT;
            setReaderFont(next, "keys");
            setDraft(String(next));
            setTouched("keys");
          }}
          className="h-11 w-[4.5rem] rounded-xl bg-elevated text-center text-base font-semibold"
        />
        <input
          type="range"
          min={FONT_MIN}
          max={FONT_MAX}
          value={size}
          aria-label="Шкала размера текста"
          onChange={(e) => apply(e.target.value, "slider")}
          className="h-11 min-w-0 flex-1 accent-[#c9a227]"
        />
      </div>
      <p className="mt-4 text-center text-[11px] font-medium tracking-[0.14em] text-muted uppercase">Стиль шрифта</p>
      <p className="mt-1 text-center text-[13px] leading-relaxed text-subtle">
        Стандартный — как было. Системный берёт шрифт телефона. Остальные — самые обычные, если они стоят на устройстве.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {FONT_FACES.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setReaderFace(f.id)}
            className={cn(
              "h-10 rounded-xl bg-elevated px-3 text-[13px] font-semibold",
              face === f.id && "shadow-[0_0_0_2px_var(--color-accent)]",
            )}
            style={{ fontFamily: f.stack }}
          >
            {f.label}
          </button>
        ))}
      </div>
      <p className="mt-3 text-center leading-snug" style={{ fontSize: size, fontFamily: stack }}>
        Юрец орёт этим размером.
      </p>
      <p className="mt-1 text-center text-[11px] text-subtle">
        Сейчас {size}, {fontFaceById(face).label}. Последним было: {touched === "slider" ? "шкала" : touched === "keys" ? "число" : "сброс A±"}.
      </p>
    </section>
  );
}

// Кнопка темы с образцом цвета. Активная обводится акцентом, подпись темы не меняет сам цвет образца.
function ThemeBtn({
  id,
  label,
  active,
  onClick,
}: {
  id: ThemeChoice;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex h-16 flex-col items-center justify-center rounded-xl text-[12px] font-semibold",
        id === "light" && "bg-[#e7dfd0] text-[#1c1916]",
        id === "dark" && "bg-[#141416] text-[#eceae4]",
        id === "black" && "bg-black text-[#c9a227]",
        id === "sepia" && "bg-[#3a291c] text-[#f0e2c8]",
        id === "negative" && "bg-[#f4f4f3] text-[#13151b] shadow-[inset_0_0_0_1px_#111]",
        id === "eink" && "bg-[#f7f4ec] text-[#111] shadow-[inset_0_0_0_1px_#111]",
        active && "shadow-[0_0_0_2px_var(--color-accent)]",
      )}
    >
      {id === "light" ? (
        <Sun className="mb-1 size-4" />
      ) : id === "negative" ? (
        <span className="mb-1 size-4 overflow-hidden rounded-full border border-black">
          <span className="block h-1/2 bg-white" />
          <span className="block h-1/2 bg-black" />
        </span>
      ) : id === "eink" ? (
        <span className="mb-1 size-4 rounded-sm border border-black bg-[#f7f4ec]" />
      ) : id === "sepia" ? (
        <span className="mb-1 size-4 rounded-full bg-[#c4a574] shadow-[inset_0_0_0_2px_#3a2a1c]" />
      ) : (
        <Moon className="mb-1 size-4" />
      )}
      {label}
    </button>
  );
}

// Короткая карточка-ссылка: поддержка, звонок. href уходит наружу, onClick остаётся в приложении.
function SettingsCard({
  tone,
  icon,
  title,
  titleIcon,
  text,
  action,
  href,
  onClick,
}: {
  tone: "tg" | "gold" | "yt" | "code" | "call";
  icon: React.ReactNode;
  title: string;
  titleIcon: React.ReactNode;
  text: string;
  action: string;
  href?: string;
  onClick?: () => void;
}) {
  const bg =
    tone === "tg"
      ? "bg-tg text-tg-fg"
      : tone === "gold"
        ? "bg-gold text-gold-fg"
        : tone === "yt"
          ? "bg-yt text-yt-fg"
          : tone === "call"
            ? "bg-[#1f6b45] text-white"
            : "bg-[#1d4e89] text-[#f3f7ff]";
  const inner = (
    <span className="inline-flex items-center gap-2">
      {icon}
      {action}
      {href ? <ExternalLink className="size-4 opacity-80" /> : null}
    </span>
  );
  return (
    <section className="mt-3 rounded-2xl bg-surface px-4 py-4 shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
      <p className="flex items-center justify-center gap-1.5 text-[11px] font-medium tracking-[0.14em] text-muted uppercase">
        {titleIcon}
        {title}
      </p>
      <p className="mt-1 text-center text-[13px] leading-relaxed text-subtle">{text}</p>
      {href ? (
        <a href={href} target="_blank" rel="noreferrer" className={cn("mt-3 flex h-11 items-center justify-center rounded-xl px-4 text-sm font-medium", bg)}>
          {inner}
        </a>
      ) : (
        <button type="button" onClick={onClick} className={cn("mt-3 flex h-11 w-full items-center justify-center rounded-xl px-4 text-sm font-medium", bg)}>
          {inner}
        </button>
      )}
    </section>
  );
}

// Текст бага плюс карточка устройства. Почта через openSupportMail, если система умеет её перехватить.
function BugModal({ onClose }: { onClose: () => void }) {
  const [text, setText] = useState("");
  const [info] = useState(() => deviceInfoBlock());
  const body = buildBugBody(text || "Опишите, что случилось.");
  const mail = `mailto:${SUPPORT_MAIL}?subject=${encodeURIComponent("Баг: Жизнь Юрца")}&body=${encodeURIComponent(body)}`;
  const tg = `${SUPPORT_TG}?text=${encodeURIComponent(body)}`;
  useBodyLock(true);
  return (
    <div
      className="fixed inset-0 z-[85] grid place-items-center overflow-hidden bg-void/80 px-6"
      role="dialog"
      aria-modal="true"
      onWheel={(e) => e.preventDefault()}
      onTouchMove={(e) => {
        const t = e.target as HTMLElement;
        if (t.closest("textarea") || t.closest(".bug-facts") || t.closest("form")) return;
        e.preventDefault();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <form
        className="w-full max-w-[360px] max-h-[90dvh] overflow-y-auto rounded-2xl bg-surface p-5 shadow-[0_0_0_1px_rgba(255,255,255,0.08)]"
        onSubmit={(e) => e.preventDefault()}
      >
        <p className="text-center font-sans text-[15px] font-semibold">Нашли баг?</p>
        <p className="mt-2 text-center text-[12px] leading-relaxed text-subtle">
          Напишите, что сломалось и на каком экране. К сообщению сама пришьётся карточка устройства. Скриншот или запись экрана очень помогают.
        </p>
        <textarea
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={5}
          placeholder="Что нажал, что увидел, чего ждал…"
          className="mt-3 w-full rounded-xl bg-elevated px-3 py-2 text-sm text-fg shadow-[0_0_0_1px_rgba(255,255,255,0.06)] focus:outline-2 focus:outline-offset-2 focus:outline-accent"
        />
        <pre className="bug-facts mt-2 max-h-28 overflow-y-auto whitespace-pre-wrap break-all rounded-xl bg-elevated px-3 py-2 text-left text-[10px] leading-relaxed text-subtle">
          {info}
        </pre>
        <div className="mt-3 flex flex-col gap-3">
          <a href={tg} target="_blank" rel="noreferrer" className="flex h-11 items-center justify-center rounded-xl bg-tg text-sm font-medium text-tg-fg">
            В Telegram
          </a>
          <a
            href={mail}
            onClick={(e) => {
              if (openSupportMail("Баг: Жизнь Юрца", body)) e.preventDefault();
            }}
            className="flex h-11 items-center justify-center rounded-xl bg-[#6d28d9] text-sm font-medium text-white"
          >
            На почту
          </a>
          <button type="button" onClick={onClose} className="h-11 rounded-xl bg-danger text-sm font-medium text-danger-fg">
            Отмена
          </button>
        </div>
      </form>
    </div>
  );
}

// Замок фона под модалкой. Поле ввода и карточка фактов остаются прокручиваемыми, страница под ними — нет.
function useBodyLock(on: boolean) {
  useEffect(() => {
    if (!on) return;
    const html = document.documentElement;
    const body = document.body;
    const y = window.scrollY;
    html.classList.add("modal-lock");
    body.style.top = `-${y}px`;
    const block = (e: TouchEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.closest("textarea") || t.closest(".bug-facts") || t.closest("input") || t.closest("form"))) return;
      e.preventDefault();
    };
    document.addEventListener("touchmove", block, { passive: false });
    return () => {
      html.classList.remove("modal-lock");
      body.style.top = "";
      document.removeEventListener("touchmove", block);
      window.scrollTo(0, y);
    };
  }, [on]);
}

// Ключ разработчика. Один верный ввод, и окно больше не нужно, пока ключ не снимут вместе с лицензией.
function DevModal({ onClose }: { onClose: () => void }) {
  const { unlock } = useDeveloper();
  const [value, setValue] = useState("");
  const [err, setErr] = useState(false);
  useBodyLock(true);

    // Неверный ключ только красит ошибку. Верный закрывает окно — хук уже запомнил доступ.
  function submit() {
    if (!unlock(value)) {
      setErr(true);
      return;
    }
    onClose();
  }

  return (
    <div className="fixed inset-0 z-[85] grid place-items-center bg-void/80 px-6" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form
        className="w-full max-w-[340px] rounded-2xl bg-surface p-5 shadow-[0_0_0_1px_rgba(255,255,255,0.08)]"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <p className="text-center font-sans text-[15px] font-semibold leading-snug">Ключ разработчика</p>
        <p className="mt-2 text-center text-[12px] leading-relaxed text-subtle">
          Быстрые ссылки для перехода в Творческую студию YouTube и в облачный чат с Grok. Полезно исключительно для разработчика приложения.
        </p>
        <input
          autoFocus
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setErr(false);
          }}
          className="mt-4 h-12 w-full rounded-xl bg-elevated px-3 text-center text-sm text-fg shadow-[0_0_0_1px_rgba(255,255,255,0.06)] focus:outline-2 focus:outline-offset-2 focus:outline-accent"
          placeholder="ключ"
          autoComplete="off"
        />
        {err ? (
          <p className="mt-2 text-center text-[12px] text-danger">Неверный ключ.</p>
        ) : (
          <p className="mt-2 text-center text-[12px] text-subtle">Один раз — и окно больше не появится.</p>
        )}
        <div className="mt-4 flex gap-2">
          <button type="button" onClick={onClose} className="h-11 flex-1 rounded-xl bg-danger text-sm font-medium text-danger-fg">
            Отмена
          </button>
          <button type="submit" className="h-11 flex-1 rounded-xl bg-gold text-sm font-medium text-gold-fg">
            Войти
          </button>
        </div>
      </form>
    </div>
  );
}

// Одно поле на слова двора. «Ворон» не закрывает окно сразу: сначала объяснение, второе «ОК» уводит в зашквары.
function CheatModal({ onClose, onRaven }: { onClose: () => void; onRaven: () => void }) {
  const [value, setValue] = useState("");
  const [err, setErr] = useState(false);
  const [ok, setOk] = useState<CheatKind | null>(null);
  useBodyLock(true);

  // Ворон — отдельный шаг: медали не открываются здесь, человека ведут смотреть доску.
  function submit() {
    if (ok === "raven") {
      onRaven();
      return;
    }
    const kind = applyAdminCheat(value);
    if (!kind) {
      setErr(true);
      setOk(null);
      return;
    }
    if (kind === "raven") {
      setErr(false);
      setOk("raven");
      setValue("");
      return;
    }
    playFireworks();
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-[85] grid place-items-center bg-void/80 px-6"
      role="dialog"
      aria-modal="true"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <form
        className="w-full max-w-[340px] rounded-2xl bg-surface p-5 shadow-[0_0_0_1px_rgba(255,255,255,0.08)]"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <p className="text-center font-sans text-[15px] font-semibold leading-snug">Чит-коды</p>
        <p className="mt-2 text-center text-[12px] leading-relaxed text-subtle">
          Введи слово двора. Регистр не важен. Гоша смотрит, но молчит.
        </p>
        <input
          autoFocus
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setErr(false);
            setOk(null);
          }}
          className="mt-4 h-12 w-full rounded-xl bg-elevated px-3 text-center text-sm text-fg shadow-[0_0_0_1px_rgba(255,255,255,0.06)] focus:outline-2 focus:outline-offset-2 focus:outline-accent"
          placeholder="код"
          autoComplete="off"
        />
        {err ? (
          <p className="mt-2 text-center text-[12px] text-danger">Не тот код. Гоша смотрит.</p>
        ) : ok ? (
          <p className="mt-2 text-center text-[12px] text-[#c9a227]">{CHEAT_MSG[ok]}</p>
        ) : (
          <p className="mt-2 text-center text-[12px] text-subtle">Одно поле на все слова.</p>
        )}
        <div className="mt-4 flex gap-2">
          <button type="button" onClick={onClose} className="h-11 flex-1 rounded-xl bg-danger text-sm font-medium text-danger-fg">
            Закрыть
          </button>
          <button type="submit" className="h-11 flex-1 rounded-xl bg-gold text-sm font-medium text-gold-fg">
            {ok === "raven" ? "ОК" : "Открыть"}
          </button>
        </div>
      </form>
    </div>
  );
}

// Замок перед списком слов. Тот же ключ разработчика, что и у студии. Без него книги кодов нет.
function LegendLock({ onClose, onOpen }: { onClose: () => void; onOpen: () => void }) {
  const { unlock } = useDeveloper();
  const [value, setValue] = useState("");
  const [err, setErr] = useState(false);
  useBodyLock(true);
  return (
    <div
      className="fixed inset-0 z-[85] grid place-items-center bg-void/80 px-6"
      role="dialog"
      aria-modal="true"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <form
        className="w-full max-w-[340px] rounded-2xl bg-surface p-5 shadow-[0_0_0_1px_rgba(255,255,255,0.08)]"
        onSubmit={(e) => {
          e.preventDefault();
          if (!unlock(value)) {
            setErr(true);
            return;
          }
          onOpen();
        }}
      >
        <p className="text-center font-sans text-[15px] font-semibold leading-snug">Коды доступа</p>
        <p className="mt-2 text-center text-[12px] leading-relaxed text-subtle">
          Список слов закрыт. Сначала код разработчика.
        </p>
        <input
          autoFocus
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setErr(false);
          }}
          className="mt-4 h-12 w-full rounded-xl bg-elevated px-3 text-center text-sm text-fg shadow-[0_0_0_1px_rgba(255,255,255,0.06)] focus:outline-2 focus:outline-offset-2 focus:outline-accent"
          placeholder="код разработчика"
          autoComplete="off"
        />
        <p className={"mt-2 text-center text-[12px] " + (err ? "text-danger" : "text-subtle")}>
          {err ? "Не тот код. Список не откроется." : "Без этого слова списка нет."}
        </p>
        <div className="mt-4 flex gap-2">
          <button type="button" onClick={onClose} className="h-11 flex-1 rounded-xl bg-danger text-sm font-medium text-danger-fg">
            Закрыть
          </button>
          <button type="submit" className="h-11 flex-1 rounded-xl bg-gold text-sm font-medium text-gold-fg">
            Открыть
          </button>
        </div>
      </form>
    </div>
  );
}

// Сам список. Слова и что они делают берутся из CHEAT_BOOK, здесь их не дублируй второй копией.
function CheatBookModal({ onClose }: { onClose: () => void }) {
  useBodyLock(true);
  return (
    <div
      className="fixed inset-0 z-[85] grid place-items-center bg-void/80 px-6"
      role="dialog"
      aria-modal="true"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-[340px] rounded-2xl bg-surface p-5 shadow-[0_0_0_1px_rgba(255,255,255,0.08)]">
        <p className="text-center font-sans text-[15px] font-semibold leading-snug">Коды доступа</p>
        <p className="mt-2 text-center text-[12px] leading-relaxed text-subtle">
          Слова, которые принимает окно читов. Регистр не важен.
        </p>
        <ul className="mt-3 flex flex-col gap-2">
          {CHEAT_BOOK.map((row) => (
            <li key={row.code} className="rounded-xl bg-elevated px-3 py-2">
              <p className="font-sans text-[14px] font-semibold">{row.code}</p>
              <p className="mt-0.5 text-[12px] leading-snug text-subtle">{row.what}</p>
            </li>
          ))}
        </ul>
        <button type="button" onClick={onClose} className="mt-4 h-11 w-full rounded-xl bg-elevated text-sm font-medium">
          Закрыть
        </button>
      </div>
    </div>
  );
}
