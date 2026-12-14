// Оболочка «Жизнь Юрца»: шапка, сцена, нижнее меню и оверлеи двора. Монтирует её __root.tsx вокруг всех страниц.
// Нельзя сломать data-wide при ширине ≥560, av-nodock у игр и 3D, цепочку yurecBack и ход сцены: сдвиг предка морозит холст.
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  BookOpen,
  Bookmark,
  Clapperboard,
  Dices,
  Film,
  Images,
  Info,
  Moon,
  Music,
  Newspaper,
  Phone,
  Quote,
  RectangleVertical,
  Settings,
  Sparkles,
  Sun,
  Users,
  Trophy,
} from "lucide-react";
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { FireworksHost } from "@/components/fireworks";
import { RainHost } from "@/components/rain";
import { MatrixHost } from "@/components/matrix";
import { StarfallHost } from "@/components/starfall";
import { TourHost } from "@/components/tour";
import { NewsHost } from "@/components/news-note";
import { notesBoot } from "@/lib/notes";
import { ShoutHost } from "@/components/shout";
import { RavenHost } from "@/components/raven";
import { ScrollTop } from "@/components/scroll-top";
import { ZoomLayer } from "@/components/zoom-layer";
import { OfflinePlayer } from "@/components/offline-player";
import { openZoom } from "@/lib/zoom";
import { cn, rememberReturn } from "@/lib/utils";
import { useTheme } from "@/lib/use-theme";
import { useHideRub } from "@/lib/use-settings";
import { noteVisit } from "@/lib/use-achievements";
import { touchNyTree, useNy } from "@/lib/use-ny";
import { useBookmarksNav, useInfoNav, useZashNav, useAiNav, useAiTop, useCitatsNav, applyStoredIcon, useAppIcon, APP_ICONS, applyKeepAwake } from "@/lib/use-settings";

// Лицензия берётся из localStorage. Её же смотрит шапка, чтобы спрятать «₽».
function hasLicense() {
  try {
    return localStorage.getItem("yurec-license") === "1" || localStorage.getItem("yurec-dev") === "1";
  } catch {
    return false;
  }
}

// Живой флаг: обновляется по yurec-license-changed и storage, не только при заходе.
function useLicensed() {
  const [on, setOn] = useState(hasLicense);
  useEffect(() => {
    const fn = () => setOn(hasLicense());
    window.addEventListener("yurec-license-changed", fn);
    window.addEventListener("storage", fn);
    return () => {
      window.removeEventListener("yurec-license-changed", fn);
      window.removeEventListener("storage", fn);
    };
  }, []);
  return on;
}

// Раз в неделю спрашивает, нравится ли сборник. Монтирует её сама оболочка, в конце дерева.
// Если уже открыт тур или новость — вопрос не всплывает. Ответ ведёт на донат или в письмо о баге.
function LikeHost() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const key = "yurec-like-at";
    const week = 7 * 24 * 60 * 60 * 1000;
    const t = window.setTimeout(() => {
      if (document.querySelector("[data-testid=tour]") || document.getElementById("news-root")) return;
      let at = 0;
      try {
        at = Number(localStorage.getItem(key) || 0);
      } catch {
        at = 0;
      }
      // Первый заход только ставит метку. Пока неделя не прошла — молчим.
      if (!at) {
        try {
          localStorage.setItem(key, String(Date.now()));
        } catch {
          /* ignore */
        }
        return;
      }
      if (Date.now() - at < week) return;
      setOpen(true);
    }, 1400);
    return () => window.clearTimeout(t);
  }, []);
  function done() {
    try {
      localStorage.setItem("yurec-like-at", String(Date.now()));
    } catch {
      /* ignore */
    }
    setOpen(false);
  }
  if (!open) return null;
  return (
    <div className="news-root" id="like-root" role="dialog" aria-label="Нравится ли приложение">
      <div className="news-card">
        <p className="kicker">Раз в неделю</p>
        <h3>Нравится Жизнь Юрца?</h3>
        <p className="subtle">Да — к пожертвованию. Нет — к письму о баге.</p>
        <button
          type="button"
          className="btn wide gold"
          onClick={() => {
            done();
            void navigate({ to: "/donate" });
          }}
        >
          Да
        </button>
        <button
          type="button"
          className="btn wide"
          onClick={() => {
            done();
            try {
              sessionStorage.setItem("yurec-open-bug", "1");
            } catch {
              /* ignore */
            }
            void navigate({ to: "/settings" });
          }}
        >
          Нет
        </button>
      </div>
    </div>
  );
}
// Нижние вкладки. Какие из них видны, решают настройки: закладки, цитатник, AI, зашквары, инфо.
const NAV = [
  { to: "/", label: "Сборник", icon: BookOpen },
  { to: "/citats", label: "Цитатник", icon: Quote },
  { to: "/videos", label: "Медиа", icon: Clapperboard },
  { to: "/game", label: "Игры", icon: Dices },
  { to: "/chat", label: "Юрец AI", icon: Sparkles },
  { to: "/characters", label: "Герои", icon: Users },
  { to: "/saved", label: "Закладки", icon: Bookmark },
  { to: "/zashkvary", label: "Зашквары", icon: Trophy },
  { to: "/about", label: "Инфо", icon: Info },
] as const;

// Второй ряд дока. Он живёт только внутри раздела медиа.
const MEDIA_NAV = [
  { to: "/videos/video", label: "Видео", icon: Film },
  { to: "/videos/shorts", label: "Shorts", icon: RectangleVertical },
  { to: "/videos/songs", label: "Песни", icon: Music },
  { to: "/videos/press", label: "Газета", icon: Newspaper },
  { to: "/videos/call", label: "Звонки", icon: Phone },
  { to: "/videos/other", label: "Другое", icon: Images },
] as const;

// Вкладки против «листов» поверх: настройки, донат, паспорт и прочий быт не считаются сменой таба.
const YX_TABS = ["/", "/citats", "/videos", "/game", "/chat", "/characters", "/saved", "/zashkvary", "/about"];
const YX_SHEETS = ["/settings", "/donate", "/passport", "/changelog", "/ideas", "/apk", "/channel", "/offline", "/wall"];

function yxNorm(p: string) {
  if (!p) return "/";
  return p.length > 1 && p.endsWith("/") ? p.slice(0, -1) : p;
}

function yxSheet(p: string) {
  return YX_SHEETS.some((s) => p === s || p.startsWith(`${s}/`));
}

function yxTab(p: string) {
  if (p === "/") return "/";
  return YX_TABS.find((r) => r !== "/" && (p === r || p.startsWith(`${r}/`))) || "";
}

function yxGame(p: string) {
  return p === "/game" || p.startsWith("/game/");
}

// Вид хода сцены. Игры всегда none: сдвиг предка морозит холст WebView, это нельзя менять.
function yxRouteKind(from: string, to: string) {
  const a = yxNorm(from);
  const b = yxNorm(to);
  if (!a || a === b) return "none";
  // Холст и лица уровней в WebView замирают, если предок сдвинут. Игры — без хода.
  if (yxGame(a) || yxGame(b)) return "none";
  if (a.startsWith("/story/") && !b.startsWith("/story/")) return "pop";
  if (b.startsWith("/story/") && !a.startsWith("/story/")) return "push";
  if (a.startsWith("/story/") && b.startsWith("/story/")) return "fade";
  if (yxSheet(b) && !yxSheet(a)) return "push";
  if (yxSheet(a) && !yxSheet(b)) return "pop";
  if (b.startsWith(`${a}/`)) return "push";
  if (a.startsWith(`${b}/`)) return "pop";
  const ra = yxTab(a);
  const rb = yxTab(b);
  if (ra && rb && ra !== rb) return "tab";
  return "fade";
}

// Корень превью. Дети — страница маршрута. Вокруг неё шапка, док и все хосты двора.
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const { resolved, cycle } = useTheme();
  const { show: showBooks } = useBookmarksNav();
  const { show: showCitats } = useCitatsNav();
  const { show: showInfo } = useInfoNav();
  const { show: showZash } = useZashNav();
  const { show: showAi } = useAiNav();
  const { show: showAiTop } = useAiTop();
  const licensed = useLicensed();
  const hideRub = useHideRub();
  const icon = useAppIcon();
  const iconMeta = APP_ICONS.find((x) => x.id === icon.id) || APP_ICONS[0];
  // Иконка, «не гасить экран» и заметки. Всё это берётся один раз при старте оболочки.
  useEffect(() => {
    applyStoredIcon();
    applyKeepAwake();
    void notesBoot();
  }, []);
  // Выделение текста живёт только в читалке и полях. Везде ещё снимаем, чтобы не таскали интерфейс.
  useEffect(() => {
    function keepStoryOnly() {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) return;
      const node = sel.anchorNode;
      const el = node && node.nodeType === 3 ? node.parentElement : (node as Element | null);
      if (!el || typeof (el as Element).closest !== "function") return;
      if ((el as Element).closest(".story-copy, .reader .body, input, textarea")) return;
      sel.removeAllRanges();
    }
    document.addEventListener("selectionchange", keepStoryOnly);
    return () => document.removeEventListener("selectionchange", keepStoryOnly);
  }, []);
  // Визит в зашквары: путь берётся при каждой смене маршрута.
  useEffect(() => {
    noteVisit(pathname);
  }, [pathname]);
  // Складной экран и планшет: data-wide=1, когда ширина ≥560. От атрибута пляшут сетки в styles.css.
  useEffect(() => {
    function syncWide() {
      const w = Math.max(
        document.documentElement.clientWidth || 0,
        window.innerWidth || 0,
        window.visualViewport?.width || 0,
      );
      document.documentElement.setAttribute("data-wide", w >= 560 ? "1" : "0");
    }
    syncWide();
    window.addEventListener("resize", syncWide);
    window.addEventListener("orientationchange", syncWide);
    window.visualViewport?.addEventListener("resize", syncWide);
    return () => {
      window.removeEventListener("resize", syncWide);
      window.removeEventListener("orientationchange", syncWide);
      window.visualViewport?.removeEventListener("resize", syncWide);
    };
  }, []);
  // Пункты дока после настроек. Спрятанный раздел сюда не попадает, даже если маршрут ещё открыт.
  const navItems = NAV.filter(
    (i) =>
      (i.to !== "/saved" || showBooks) &&
      (i.to !== "/citats" || showCitats) &&
      (i.to !== "/zashkvary" || showZash) &&
      (i.to !== "/chat" || showAi) &&
      (i.to !== "/about" || showInfo),
  );
  // Читалка прячет шапку и док. Помойкобол, Алконоид и «Своя» ещё вешают av-nodock — док уезжает совсем.
  const isReader = pathname.startsWith("/story/");
  const hideChrome = isReader;
  const hideDock = pathname === "/game/av" || pathname.startsWith("/game/av") || pathname === "/game/ark" || pathname.startsWith("/game/ark") || pathname === "/game/svoya" || pathname.startsWith("/game/svoya");
  const isMedia = pathname === "/videos" || pathname.startsWith("/videos/") || pathname.startsWith("/press/");
  const isChat = pathname === "/chat" || pathname.startsWith("/chat/");
  const showToTop = pathname === "/" || isMedia;
  const skipScrollSave = useRef(false);

  // Класс на html и body: стили прячут [data-app-dock]. Снятие — обязательная очистка, иначе док пропадёт везде.
  useEffect(() => {
    document.documentElement.classList.toggle("av-nodock", hideDock);
    document.body.classList.toggle("av-nodock", hideDock);
    return () => {
      document.documentElement.classList.remove("av-nodock");
      document.body.classList.remove("av-nodock");
    };
  }, [hideDock]);

  // Повторный тап по вкладке. Флаг не даёт эффекту скролла тут же записать старую позицию.
  function jumpTop(key: string) {
    skipScrollSave.current = true;
    try {
      sessionStorage.setItem(key, "0");
    } catch {
      /* ignore */
    }
    window.scrollTo(0, 0);
    window.setTimeout(() => {
      skipScrollSave.current = false;
      try {
        sessionStorage.setItem(key, "0");
      } catch {
        /* ignore */
      }
    }, 400);
  }

  // Последняя игра, чтобы тап «Игры» вёл обратно в неё, а не на витрину.
  useEffect(() => {
    if (!pathname.startsWith("/game")) return;
    let last = "/game";
    if (pathname === "/game/av" || pathname.startsWith("/game/av")) last = "/game/av";
    else if (pathname === "/game/ark" || pathname.startsWith("/game/ark")) last = "/game/ark";
    else if (pathname === "/game/yt" || pathname.startsWith("/game/yt")) last = "/game/yt";
    else if (pathname === "/game/svoya" || pathname.startsWith("/game/svoya")) last = "/game/svoya";
    else if (pathname === "/game/crosswords" || pathname.startsWith("/game/crossword")) last = "/game/crosswords";
    else if (pathname.startsWith("/game/") && pathname !== "/game/") last = "/game/quest";
    try {
      sessionStorage.setItem("yurec-game-last", last);
    } catch {
      /* ignore */
    }
  }, [pathname]);

  const pathRef = useRef(pathname);
  pathRef.current = pathname;
  // Аппаратная «назад»: сначала оффлайн-плеер, потом прежний хозяин, потом кроссворд к списку сеток.
  useEffect(() => {
    const w = window as Window & { yurecBack?: () => boolean };
    const prev = w.yurecBack;
    const onBack = () => {
      const play = (window as Window & { __yurecPlayBack?: () => boolean }).__yurecPlayBack;
      if (typeof play === "function" && play()) return true;
      if (typeof prev === "function" && prev()) return true;
      const p = pathRef.current;
      if (p.startsWith("/game/crossword") && p !== "/game/crosswords") {
        void navigate({ to: "/game/crosswords" });
        return true;
      }
      return false;
    };
    w.yurecBack = onBack;
    return () => {
      if (w.yurecBack === onBack) w.yurecBack = prev;
    };
  }, [navigate]);

  // Скролл сборника и медиа пишется в sessionStorage. Читалка и остальные экраны сюда не входят.
  useEffect(() => {
    rememberReturn(pathname);
    if (pathname.startsWith("/story/")) return;
    if (pathname !== "/" && !pathname.startsWith("/videos") && !pathname.startsWith("/press")) return;
    const key = `yurec-scroll:${pathname}`;
    let y = 0;
    try {
      y = Number(sessionStorage.getItem(key) || 0);
    } catch {
      /* ignore */
    }
    const t = window.setTimeout(() => window.scrollTo(0, y), 50);
    let lastSave = 0;
    const onScroll = () => {
      if (skipScrollSave.current) return;
      const now = Date.now();
      if (now - lastSave < 160) return;
      lastSave = now;
      try {
        sessionStorage.setItem(key, String(window.scrollY));
      } catch {
        /* ignore */
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("scroll", onScroll);
      if (skipScrollSave.current) return;
      try {
        sessionStorage.setItem(key, String(window.scrollY));
      } catch {
        /* ignore */
      }
    };
  }, [pathname]);

  // Класс хода (push/pop/tab/fade) вешается на .yx-stage. При reduced-motion хода нет.
  const navFx = useRef({ path: pathname, motion: "none" });
  const stageRef = useRef<HTMLDivElement>(null);
  if (navFx.current.path !== pathname) {
    const from = navFx.current.path;
    const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    navFx.current = { path: pathname, motion: reduce ? "none" : yxRouteKind(from, pathname) };
  }
  // Анимация один раз на путь. Снятие класса после animationend, запасной таймер — если событие не пришло.
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const kill = ["yx-play-push", "yx-play-pop", "yx-play-tab", "yx-play-fade"];
    const clear = () => {
      kill.forEach((c) => el.classList.remove(c));
      el.style.transform = "";
      el.style.opacity = "";
    };
    const motion = navFx.current.motion;
    clear();
    if (!motion || motion === "none") return;
    void el.offsetWidth;
    const cls = `yx-play-${motion}`;
    el.classList.add(cls);
    const done = (ev: AnimationEvent) => {
      if (ev.target !== el) return;
      clear();
    };
    el.addEventListener("animationend", done);
    const timer = window.setTimeout(clear, 480);
    return () => {
      window.clearTimeout(timer);
      el.removeEventListener("animationend", done);
      clear();
    };
  }, [pathname]);

  const ny = useNy();
  return (
    <div className="min-h-dvh bg-void">
      {ny.on ? (
        <div className="ny-layer">
          <div className="ny-garland">
            {Array.from({ length: 16 }, (_, i) => (
              <i key={i} className="ny-bulb" style={{ animationDelay: `${i * 0.18}s` }} />
            ))}
          </div>
          <div className="ny-snow">
            {Array.from({ length: 16 }, (_, i) => (
              <span
                key={i}
                className="ny-flake"
                style={{
                  left: `${(i * 6.3) % 100}%`,
                  animationDelay: `${-i * 0.7}s`,
                  animationDuration: `${10 + (i % 5)}s`,
                  fontSize: `${10 + (i % 4) * 2}px`,
                }}
              >
                ❄
              </span>
            ))}
          </div>
          <span className="ny-boom a" />
          <span className="ny-boom b" />
          <button type="button" className="ny-tree" aria-label="Новогодняя ёлка" onClick={() => touchNyTree()}>
            <svg viewBox="0 0 64 78" aria-hidden="true">
              <polygon points="32,6 50,30 44,30 56,50 8,50 20,30 14,30" fill="#1c6b38" />
              <polygon points="32,16 46,36 18,36" fill="#24824a" />
              <rect x="28" y="50" width="8" height="12" rx="1" fill="#6b3a1d" />
              <circle cx="32" cy="8" r="3" fill="#e8c547" />
              <circle cx="24" cy="28" r="2.2" fill="#d24b4b" />
              <circle cx="40" cy="26" r="2.2" fill="#e8c547" />
              <circle cx="30" cy="40" r="2.2" fill="#4aa3d8" />
              <circle cx="44" cy="42" r="2.2" fill="#d24b4b" />
            </svg>
          </button>
          <div className="ny-ded" aria-hidden="true">
            <svg viewBox="0 0 48 64" aria-hidden="true">
              <polygon points="24,1 32,14 16,14" fill="#b42318" />
              <circle cx="24" cy="3" r="2.2" fill="#f4f4f4" />
              <circle cx="24" cy="22" r="7" fill="#f3d2b3" />
              <path d="M15 24c1 7 17 7 18 0-1 8-4 11-9 11s-8-3-9-11z" fill="#f7f7f7" />
              <rect x="14" y="33" width="20" height="20" rx="6" fill="#b42318" />
              <rect x="22" y="33" width="4" height="20" fill="#f4f4f4" />
              <rect x="10" y="53" width="10" height="6" rx="2" fill="#2a2a2a" />
              <rect x="28" y="53" width="10" height="6" rx="2" fill="#2a2a2a" />
            </svg>
          </div>
        </div>
      ) : null}
      <div
        className={cn(
          "relative mx-auto flex min-h-dvh w-full max-w-[var(--app-max)] flex-col bg-bg",
          "shadow-[var(--shadow-device)]",
          isChat && "h-dvh overflow-hidden",
        )}
      >
        {!hideChrome && (
          <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-bg/92 px-4 backdrop-blur-sm">
            {/* Шапка жива вне читалки. Баннер открывает зум, справа — лицензия, тема и настройки. */}
            <div className="flex min-w-0 items-center gap-2.5" data-tour="brand">
              <button
                type="button"
                onClick={() => openZoom(iconMeta.src)}
                className="shrink-0"
                aria-label="Открыть баннер"
              >
                <img
                  src={iconMeta.src}
                  alt=""
                  className="size-9 rounded-lg object-cover shadow-[0_0_0_1px_rgba(255,255,255,0.08)]"
                />
              </button>
              <Link to="/" className="min-w-0">
                <p className="truncate font-sans text-[11px] font-medium tracking-[0.18em] text-muted uppercase">
                  {iconMeta.label}
                </p>
                <h1 className="truncate font-sans text-base font-semibold leading-tight">Жизнь Юрца</h1>
              </Link>
            </div>
            <div className="ml-auto flex shrink-0 items-center">
              {hideRub ? null : licensed ? (
                <span
                  className="grid size-11 place-items-center rounded-md text-lg font-extrabold opacity-35"
                  aria-disabled="true"
                  title="Лицензия уже есть"
                >
                  ₽
                </span>
              ) : (
                <Link
                  to="/donate"
                  aria-label="Лицензия"
                  className="grid size-11 place-items-center rounded-md text-lg font-extrabold"
                >
                  ₽
                </Link>
              )}
              {showAiTop ? (
                <Link
                  to="/chat"
                  aria-label="Юрец AI"
                  className="grid size-11 place-items-center rounded-md"
                >
                  <Sparkles className="size-5" />
                </Link>
              ) : null}
              <button
                type="button"
                onClick={cycle}
                className="grid size-11 place-items-center rounded-md"
                aria-label="Тема оформления"
              >
                {resolved === "light" ? <Moon className="size-5" /> : <Sun className="size-5" />}
              </button>
              <Link
                to="/settings"
                aria-label="Настройки"
                data-tour="settings"
                className="grid size-11 place-items-center rounded-md"
              >
                <Settings className="size-5" />
              </Link>
            </div>
          </header>
        )}

        <div className="relative flex min-h-0 flex-1 flex-col overflow-x-clip">
          <div
            ref={stageRef}
            className={cn(
              "yx-stage min-h-0 flex-1",
              isChat && "flex flex-col overflow-hidden",
              !hideChrome && !hideDock && (isMedia ? "pb-[8.5rem]" : isChat ? "pb-0" : "pb-20"),
            )}
          >
            {/* Сцена страницы. На неё вешается ход. Играм ход не дают — см. yxRouteKind. */}
            {children}
          </div>
        </div>

        {!hideChrome && !hideDock && (
          <nav
            data-app-dock="1"
            className="fixed inset-x-0 bottom-0 z-20 mx-auto w-full max-w-[var(--app-max)] border-t border-border bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm"
          >
            {/* Нижний док. В медиа сверху ещё ряд разделов. Повторный тап по активной вкладке крутит наверх. */}
            {isMedia ? (
              <ul className="dock-inner grid h-[3.6rem] grid-cols-6 border-b border-border px-0.5" aria-label="Разделы медиа">
                {MEDIA_NAV.map((item) => {
                  const active =
                    pathname === item.to || (item.to === "/videos/press" && pathname.startsWith("/press/"));
                  const Icon = item.icon;
                  return (
                    <li key={item.to}>
                      <Link
                        to="/videos/$cat"
                        params={{ cat: item.to.slice("/videos/".length) }}
                        aria-label={item.label}
                        onClick={(e) => {
                          if (pathname !== item.to) return;
                          e.preventDefault();
                          jumpTop(`yurec-scroll:${item.to}`);
                        }}
                        className={cn(
                          "flex h-full flex-col items-center justify-center gap-0.5 text-[9px] font-medium",
                          active ? "text-fg" : "text-subtle",
                        )}
                      >
                        <span className={cn("dock-breathe relative flex h-6 w-7 items-center justify-center rounded-md", active && "bg-elevated")}>
                          <Icon className="size-4" strokeWidth={active ? 2.2 : 1.7} />
                        </span>
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : null}
            <ul className={cn(
              "dock-inner grid h-16",
              navItems.length >= 9 ? "grid-cols-9 px-0.5" : navItems.length >= 8 ? "grid-cols-8 px-0.5" : navItems.length >= 7 ? "grid-cols-7 px-0.5" : "px-1",
              navItems.length >= 7 ? "" : navItems.length >= 6 ? "grid-cols-6" : navItems.length === 5 ? "grid-cols-5" : "grid-cols-4",
            )}>
              {navItems.map((item) => {
                // Подсветка не всегда «путь начинается с». Медиа включает газету, «Инфо» забирает быт и спрятанные зашквары.
                const active =
                  item.to === "/"
                    ? pathname === "/"
                    : item.to === "/videos"
                      ? pathname === "/videos" || pathname.startsWith("/videos/") || pathname.startsWith("/press/")
                    : item.to === "/about"
                      ? pathname === "/about" || pathname === "/changelog" || pathname === "/ideas" || pathname === "/donate" || pathname === "/offline" || pathname === "/settings" || pathname === "/passport" || (!showZash && (pathname === "/zashkvary" || pathname.startsWith("/zashkvary/")))
                      : pathname === item.to || pathname.startsWith(`${item.to}/`);
                const Icon = item.icon;
                return (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      aria-label={item.label}
                      data-tour={`nav:${item.to}`}
                      onClick={(e) => {
                        // Повторный тап не уходит со страницы: скролл вверх или сброс фильтра. «Игры» ещё помнят последнюю.
                        if (item.to === "/") {
                          if (pathname !== "/") return;
                          e.preventDefault();
                          if (window.scrollY > 24) {
                            jumpTop("yurec-scroll:/");
                            return;
                          }
                          window.dispatchEvent(new Event("yurec-reset-home"));
                          return;
                        }
                        if (item.to === "/videos") {
                          if (!isMedia) return;
                          if (pathname !== "/videos" && pathname !== "/videos/") {
                            if (window.scrollY > 24) {
                              e.preventDefault();
                              jumpTop(`yurec-scroll:${pathname}`);
                              return;
                            }
                            return;
                          }
                          e.preventDefault();
                          if (window.scrollY > 24) {
                            jumpTop("yurec-scroll:/videos");
                            return;
                          }
                          window.dispatchEvent(new Event("yurec-reset-media"));
                          return;
                        }
                        if (item.to === "/citats") {
                          if (pathname === "/citats" || pathname === "/citats/") {
                            e.preventDefault();
                            jumpTop("yurec-scroll:/citats");
                            return;
                          }
                        }
                        if (item.to === "/characters") {
                          if (pathname !== "/characters" && pathname !== "/characters/") {
                            if (pathname.startsWith("/characters/")) return;
                            return;
                          }
                          e.preventDefault();
                          if (window.scrollY > 24) {
                            jumpTop("yurec-scroll:/characters");
                            return;
                          }
                          window.dispatchEvent(new Event("yurec-reset-chars"));
                          return;
                        }
                        if (item.to === "/game") {
                          const onGame = pathname === "/game" || pathname === "/game/" || pathname.startsWith("/game/");
                          if (onGame) {
                            if (pathname.startsWith("/game/") && pathname !== "/game") {
                              if (window.scrollY > 24) {
                                e.preventDefault();
                                jumpTop(`yurec-scroll:${pathname}`);
                                return;
                              }
                              return;
                            }
                            e.preventDefault();
                            jumpTop("yurec-scroll:/game");
                            return;
                          }
                          let last = "/game";
                          try {
                            last = sessionStorage.getItem("yurec-game-last") || "/game";
                          } catch {
                            last = "/game";
                          }
                          if (last === "/game/quest") {
                            e.preventDefault();
                            void navigate({ to: "/game/quest" });
                          } else if (last === "/game/crosswords") {
                            e.preventDefault();
                            void navigate({ to: "/game/crosswords" });
                          } else if (last === "/game/av") {
                            e.preventDefault();
                            void navigate({ to: "/game/av" });
                          } else if (last === "/game/ark") {
                            e.preventDefault();
                            void navigate({ to: "/game/ark" });
                          } else if (last === "/game/yt") {
                            e.preventDefault();
                            void navigate({ to: "/game/yt" });
                          } else if (last === "/game/svoya") {
                            e.preventDefault();
                            void navigate({ to: "/game/svoya" });
                          }
                        }
                      }}
                      className={cn(
                        "flex h-full flex-col items-center justify-center gap-0.5 font-medium",
                        navItems.length >= 8 ? "text-[8px]" : navItems.length >= 7 ? "text-[9px]" : "text-[10px]",
                        active ? "text-fg" : "text-subtle",
                      )}
                    >
                      <span
                        className={cn(
                          "dock-breathe relative flex h-7 w-8 items-center justify-center rounded-lg",
                          active && "bg-elevated",
                        )}
                      >
                        <Icon className="size-5" strokeWidth={active ? 2.2 : 1.7} />
                      </span>
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}
      </div>
      {/* Оверлеи двора: зум, оффлайн-плеер, «наверх», салют, дождь, матрица, звёзды, тур, новость, крик и Гоша. */}
      <ZoomLayer />
      <OfflinePlayer />
      {showToTop ? <ScrollTop media={isMedia} /> : null}
      <FireworksHost />
      <RainHost />
      <MatrixHost />
      <StarfallHost />
      <TourHost />
      <NewsHost />
      <LikeHost />
      <ShoutHost />
      <RavenHost />
    </div>
  );
}
