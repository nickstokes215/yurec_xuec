/*
 * Роут /game/svoya — «Юрца игра», своя игра на табло двора.
 * Откуда открывается: карточка на хабе игр. Назад — на /game.
 * Колода вопросов догружается ensureSvoya из src/data/svoya. Правила и призы — svoya-meta.
 * Партия, зал славы и перья живут в svoya-store / svoya-stats. Экран только переключает кадры.
 * Нельзя сломать: автомат экранов (hub, intro, aim, board, q, auc, gap, bet, fin). Сбой кадра бросит партию.
 * Кот и аукцион — особые клетки. У мастера они подписаны, у обычного игрока выглядят как цена.
 * Звук и вибрация слушаются настроек. Салют в финале — только если счёт > 0 и человек не сдался.
 * Чит и обнуление — служебные. Колода без packOn не стартует: кнопки новой партии должны ждать пакет.
 */

import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { APP_VERSION } from "@/data/catalog";
import { catTitle, ensureSvoya, svoyaReady } from "@/data/svoya";
import { SVOYA_COVER, SVOYA_FEATHER_MIN, SVOYA_HUB_BLURB, SVOYA_LESSONS, SVOYA_PRIZE_LOSE, SVOYA_PRIZE_SHORT, SVOYA_PRIZES, SVOYA_RULES, SVOYA_TITLE, svoyaPrize, svoyaPrizeSrc, type SvoyaPrizeId } from "@/data/svoya-meta";
import { playFireworks } from "@/components/fireworks";
import { playRain } from "@/components/rain";
import { playMatrix } from "@/components/matrix";
import { useLearnTick } from "@/components/learn-card";
import { learnDone, learnOff, learnSetOff } from "@/lib/learn-gate";
import { isSoundOn, isVibrateOn } from "@/lib/use-settings";
import { isMaster, readFeathers } from "@/lib/svoya-stats";
import "@/lib/secret-gate";
import { openZoom } from "@/lib/zoom";
import { cn } from "@/lib/utils";
import {
  advanceRound,
  answerCell,
  ackSvoyaLesson,
  bestScore,
  bumpPlays,
  clearRun,
  currentRound,
  dealRun,
  forfeitRun,
  playsCount,
  qualifies,
  readHall,
  readRun,
  roundOpen,
  setAuctionBet,
  setFinalBet,
  submitHall,
  svoyaById,
  wipeSvoya,
  unlockAllFeathers,
  cellOrd,
  type SvoyaRun,
} from "@/lib/svoya-store";

export const Route = createFileRoute("/game/svoya")({ component: SvoyaPage });

// Кадры одной партии и меню. Это не роуты: смена кадра не меняет адрес /game/svoya.
type Screen = "hub" | "intro" | "board" | "q" | "gap" | "bet" | "auc" | "fin" | "hall" | "fame" | "aim" | "rules" | "learn";

// Сколько игровых раундов до финала. Старая партия (v === 4) короче — «из 2», новая «из 3».
function lastOf(run: SvoyaRun | null) {
  if (!run) return 3;
  return run.last || (run.v === 4 ? 2 : 3);
}

// Снимок партии и зала. Событие yurec-svoya и storage из другой вкладки оба должны двигать табло.
function subscribe(fn: () => void) {
  window.addEventListener("yurec-svoya", fn);
  window.addEventListener("storage", fn);
  return () => {
    window.removeEventListener("yurec-svoya", fn);
    window.removeEventListener("storage", fn);
  };
}

// Короткий квадрат: верно выше, мимо ниже. Выключенный звук в настройках — тишина, не ошибка.
function beep(ok: boolean) {
  if (!isSoundOn()) return;
  try {
    const AC = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "square";
    o.frequency.value = ok ? 880 : 180;
    g.gain.value = 0.05;
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + (ok ? 0.09 : 0.16));
    window.setTimeout(() => {
      try {
        void ctx.close();
      } catch {
        /* ignore */
      }
    }, 200);
  } catch {
    /* ignore */
  }
}

// Отдельный сигнал кота и аукциона, чтобы клетка не молчала те 1.7 с, пока висит заставка.
function spiceNoise(kind: "cat" | "auc") {
  if (!isSoundOn()) return;
  try {
    const AC = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const notes = kind === "cat" ? [520, 340, 760] : [140, 90];
    notes.forEach((freq, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = kind === "cat" ? "triangle" : "square";
      o.frequency.value = freq;
      g.gain.value = 0.06;
      o.connect(g);
      g.connect(ctx.destination);
      const t = ctx.currentTime + i * 0.22;
      o.start(t);
      o.stop(t + 0.18);
    });
    window.setTimeout(() => {
      try {
        void ctx.close();
      } catch {
        /* ignore */
      }
    }, 1200);
  } catch {
    /* ignore */
  }
}

// Вибрация тоже из настроек. Мимо — тройной толчок, верно — один короткий.
function vibe(ok: boolean) {
  try {
    if (isVibrateOn()) navigator.vibrate?.(ok ? 18 : [40, 30, 40]);
  } catch {
    /* ignore */
  }
}

// Порядок перьев на экране цели каждый заход другой. Каталог призов при этом не портится.
function shuffleFeathers() {
  const list = SVOYA_PRIZES.slice();
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = list[i]!;
    list[i] = list[j]!;
    list[j] = t;
  }
  return list;
}

// Вся игра одним экраном. Колода, партия и кадр. Уход со страницы партию не стирает — её можно продолжить.
function SvoyaPage() {
  // Урок на раунде умеет сам отметиться. Без тика карточка обучения зависнет поверх табло.
  useLearnTick();
  // Сервер отдаёт пустой снимок. Иначе гидрация нарисует чужую незаконченную партию.
  const stamp = useSyncExternalStore(subscribe, () => JSON.stringify({ r: readRun(), h: readHall(), p: playsCount() }), () => "");
  const snap = useMemo(() => {
    try {
      return JSON.parse(stamp || "{}") as { r?: SvoyaRun | null; p?: number };
    } catch {
      return {};
    }
  }, [stamp]);
  const run = stamp ? snap.r ?? null : null;
  const hall = readHall();
  const round = currentRound(run);
  const [screen, setScreen] = useState<Screen>("hub");
  const [qid, setQid] = useState<string | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [wipeAsk, setWipeAsk] = useState(false);
  const [cheatOpen, setCheatOpen] = useState(false);
  const [cheat, setCheat] = useState("");
  const [cheatMsg, setCheatMsg] = useState("");
  const [newAsk, setNewAsk] = useState(false);
  const [named, setNamed] = useState(false);
  const [bet, setBet] = useState(0);
  const [finFx, setFinFx] = useState(false);
  const [giveAsk, setGiveAsk] = useState(false);
  const [packOn, setPackOn] = useState(() => svoyaReady());
  const [packErr, setPackErr] = useState(false);
  const [spice, setSpice] = useState<null | "cat" | "auc">(null);
  const [featherOrder, setFeatherOrder] = useState(() => shuffleFeathers());
  const [fameRead, setFameRead] = useState<string | null>(null);
  const [lessonAck, setLessonAck] = useState("");
  const spiceTimer = useMemo(() => ({ id: 0 }), []);
  const master = isMaster();
  const q = qid ? svoyaById(qid) : undefined;
  const openCell = q && run && run.round !== 4 ? round?.cells.find((c) => c.qid === q.id) : undefined;

  useEffect(() => {
    let live = true;
    // Вопросы не все в первом бандле. Пока пакет не встал, новую партию начинать нельзя.
    void ensureSvoya()
      .then(() => {
        if (live) setPackOn(true);
      })
      .catch(() => {
        if (live) setPackErr(true);
      });
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    // И цель, и зал перьев перемешиваются заново. Иначе одно перо всегда первым.
    if (screen === "aim" || screen === "fame") setFeatherOrder(shuffleFeathers());
  }, [screen]);

  useEffect(() => {
    if (screen !== "intro") return;
    // Заставка intro сама уходит к выбору пера. Дольше держать незачем — партия ещё не начата.
    const id = window.setTimeout(() => setScreen("aim"), 4000);
    return () => window.clearTimeout(id);
  }, [screen]);

  useEffect(() => {
    if (screen !== "fin" || !run?.ended || finFx) return;
    setFinFx(true);
    // Салют только за живой плюс. Ноль и сдача — дождь, как у других поражений двора.
    if (run.score > 0 && !run.forfeit) playFireworks();
    else playRain();
  }, [screen, run?.ended, run?.score, finFx]);

  // Старт партии с выбранным пером или наугад. Старый кадр вопроса и ставки сбрасываются.
  function begin(aim: SvoyaPrizeId | "random") {
    // Нет колоды или dealRun отказал — кадр не меняем. Иначе человек увидит пустое табло.
    if (!packOn || !dealRun(aim)) return;
    setNewAsk(false);
    setNamed(false);
    setPicked(null);
    setQid(null);
    setFinFx(false);
    setGiveAsk(false);
    setBet(0);
    setSpice(null);
    setScreen("board");
  }

  // Куда вернуть незаконченную партию: финал, ставка финала, табло или пауза между раундами.
  function continueRun() {
    setNamed(false);
    setPicked(null);
    setQid(null);
    const cur = readRun();
    if (!cur) {
      setScreen("aim");
      return;
    }
    if (cur.ended) {
      setScreen("fin");
      return;
    }
    if (cur.round === 4 && cur.final && !cur.final.done) {
      setBet(cur.final.bet);
      setScreen("bet");
      return;
    }
    if (roundOpen(cur)) setScreen("board");
    else setScreen("gap");
  }

  // Клетка. Кот и ещё не оценённый аукцион сначала показывают заставку, потом вопрос или торг.
  function openQ(id: string) {
    const cell = currentRound()?.cells.find((c) => c.qid === id);
    if (!cell || cell.done) return;
    setQid(id);
    setPicked(null);
    setGiveAsk(false);
    const spicy = cell.kind === "cat" || (cell.kind === "auc" && cell.bet == null);
    if (spicy && cell.kind) {
      const kind = cell.kind;
      setSpice(kind);
      spiceNoise(kind);
      window.clearTimeout(spiceTimer.id);
      // 1.7 с на заставку. Раньше открывать вопрос нельзя: игрок не увидит, что клетка особая.
      spiceTimer.id = window.setTimeout(() => {
        setSpice(null);
        if (kind === "auc") {
          setBet(cell.v);
          setScreen("auc");
        } else setScreen("q");
      }, 1700);
      return;
    }
    setScreen("q");
  }

  // Два тапа. Первый только спрашивает «точно», второй сдаёт партию и уводит в финал.
  function giveUp() {
    if (!giveAsk) {
      setGiveAsk(true);
      return;
    }
    const next = forfeitRun();
    setGiveAsk(false);
    setQid(null);
    setPicked(null);
    setFinFx(false);
    if (next) setScreen("fin");
  }

  // Ответ один раз. Повторный тап не переигрывает клетку и не двоит звук.
  function pickAns(i: number) {
    if (picked != null || !qid) return;
    const res = answerCell(qid, i);
    if (!res) return;
    setPicked(i);
    beep(res.correct);
    vibe(res.correct);
  }

  // После ответа: ещё клетки — на табло, раунд пуст — пауза, финал раундов — ставка, конец — итог.
  function afterQ() {
    const cur = readRun();
    setQid(null);
    setPicked(null);
    setGiveAsk(false);
    if (!cur) {
      setScreen("hub");
      return;
    }
    if (cur.ended) {
      // Сдача не считается сыгранной партией. Иначе счётчик партий раздуется отказами.
      if (!cur.forfeit) bumpPlays();
      setScreen("fin");
      return;
    }
    if (cur.round === 4) {
      setScreen("bet");
      return;
    }
    if (!roundOpen(cur)) setScreen("gap");
    else setScreen("board");
  }

  // Пауза между раундами. Дальше либо табло, либо ставка финального вопроса.
  function goNextRound() {
    const next = advanceRound();
    setGiveAsk(false);
    if (!next) return;
    if (next.ended) {
      if (!next.forfeit) bumpPlays();
      setScreen("fin");
      return;
    }
    if (next.round === 4) {
      setBet(0);
      setScreen("bet");
      return;
    }
    setScreen("board");
  }

  const vals = round?.values || [100, 200, 300, 400, 500];

  return (
    <main className={cn("svoya-page", master && "is-master")}>
      <Link to="/game" className="svoya-back">
        <ArrowLeft className="size-3.5" />
        Игры
      </Link>

      {/* Заставка перед выбором пера. Сама гаснет по таймеру, кнопки пропуска нет. */}
      {screen === "intro" ? (
        <div className="svoya-intro" role="status">
          <img src={master ? `/game/svoya-gm.jpg?v=${APP_VERSION}` : `/game/svoya-player.jpg?v=${APP_VERSION}`} alt="" />
          <p>{master ? "Гроссмейстер Шотмана выходит к табло." : "Юрец готовится сыграть в свою игру."}</p>
        </div>
      ) : null}

      {/* Меню: продолжить, новая партия, учёба, правила, зал, перья. Партия в store отсюда не стирается. */}
      {screen === "hub" ? (
        <div className="svoya-hub">
          <button type="button" className="svoya-cover" onClick={() => openZoom(SVOYA_COVER)} aria-label="Открыть обложку">
            <img src={SVOYA_COVER} alt="" />
          </button>
          <p className="svoya-kicker">Игры двора</p>
          <h2>{SVOYA_TITLE}</h2>
          <p className="svoya-blurb">{SVOYA_HUB_BLURB}</p>
          <p className="svoya-scoreline">
            рекорд {stamp ? bestScore() : 0} · партий {stamp ? (snap.p ?? 0) : 0}
          </p>
          {packErr ? <p className="svoya-pitch">Колода не встала. Зайди на хаб ещё раз.</p> : null}
          {run && !run.ended ? (
            <button type="button" className="svoya-btn gold" onClick={continueRun}>
              Продолжить
            </button>
          ) : run && run.ended ? (
            <button type="button" className="svoya-btn gold" onClick={() => setScreen("fin")}>
              Итог партии
            </button>
          ) : null}
          {run ? (
            <button
              type="button"
              className="svoya-btn hero"
              disabled={!packOn}
              onClick={() => {
                if (!newAsk) {
                  setNewAsk(true);
                  return;
                }
                setScreen("aim");
              }}
            >
              {newAsk ? "Точно сначала? Партия сгорит" : "Начать заново"}
            </button>
          ) : (
            <button type="button" className="svoya-btn gold" disabled={!packOn} onClick={() => setScreen("intro")}>
              {packOn ? "Играть" : "Колода грузится…"}
            </button>
          )}
          <div className="av-help-rule" role="separator">
            <span>Помощь</span>
          </div>
          <button type="button" className="svoya-btn learn" onClick={() => setScreen("learn")}>
            Обучение
          </button>
          {learnOff("svoya") ? null : (
          <button type="button" className="svoya-btn off" onClick={() => setScreen("rules")}>
            Правила
          </button>
          )}
          <button type="button" className="svoya-btn tg" onClick={() => setScreen("hall")}>
            Таблица рекордов
          </button>
          <button type="button" className="svoya-btn gold" onClick={() => setScreen("fame")}>
            Зал славы
          </button>
          <div className="av-help-rule" role="separator">
            <span>служебный вход</span>
          </div>
          <button type="button" className="svoya-btn tg" onClick={() => setCheatOpen((v) => !v)}>
            Чит-код
          </button>
          {cheatOpen ? (
            <form
              className="svoya-cheat"
              onSubmit={(e) => {
                e.preventDefault();
                const v = cheat.trim().toLowerCase().replace(/ё/g, "е");
                const gate = (window as Window & { YurecGate?: { cheat: (s: string) => boolean } }).YurecGate;
                if (gate && gate.cheat(v)) {
                  unlockAllFeathers();
                  setCheat("");
                  setCheatMsg("Все перья открыты. Зал славы больше не тёмный.");
                  playMatrix();
                } else setCheatMsg("Двор не узнал слово.");
              }}
            >
              <input
                className="av-cheat-in"
                value={cheat}
                placeholder="код"
                autoComplete="off"
                onChange={(e) => setCheat(e.target.value)}
              />
              <button type="submit" className="svoya-btn tg">
                Ввести
              </button>
            </form>
          ) : null}
          {cheatMsg ? <p className="svoya-pitch">{cheatMsg}</p> : null}
          <button
            type="button"
            className="svoya-btn danger"
            onClick={() => {
              if (!wipeAsk) {
                setWipeAsk(true);
                return;
              }
              wipeSvoya();
              setWipeAsk(false);
              playRain();
            }}
          >
            {wipeAsk ? "Точно? Статистика и все перья сгорят" : "Сбросить статистику и перья"}
          </button>
        </div>
      ) : null}

      {/* Табло раунда. Цены — обычные клетки, у мастера кот и аукцион подписаны заранее. */}
      {screen === "board" && run && round && run.round <= 3 ? (
        <div className="svoya-play">
          <div className="svoya-top">
            <p className="svoya-kicker">
              Раунд {run.round} из {lastOf(run)} · счёт {run.score}
            </p>
            <p className="svoya-mini">
              {round.cells.filter((c) => c.done).length} / {round.cells.length} · верно {run.right} · мимо {run.wrong}
            </p>
          </div>
          <div className="svoya-grid" data-cols={round.cats.length}>
            {round.cats.map((cat) => (
              <div key={cat} className="svoya-col">
                <div className="svoya-cat">{catTitle(cat)}</div>
                {vals.map((v, i) => {
                  const cell = round.cells.find((c) => c.cat === cat && (c.row ?? c.t - 1) === i);
                  if (!cell) return null;
                  const face = cell.done
                    ? cell.ok
                      ? "✓"
                      : "✗"
                    : master && cell.kind === "cat"
                      ? "кот"
                      : master && cell.kind === "auc"
                        ? "аук"
                        : v;
                  return (
                    <button
                      key={cell.qid}
                      type="button"
                      className={cn(
                        "svoya-cell",
                        cell.done && (cell.ok ? "ok" : "bad"),
                        master && !cell.done && cell.kind === "cat" && "cat",
                        master && !cell.done && cell.kind === "auc" && "auc",
                      )}
                      disabled={!!cell.done}
                      onClick={() => openQ(cell.qid)}
                    >
                      {face}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
          <button type="button" className={cn("svoya-give", giveAsk && "is-ask")} onClick={giveUp}>
            {giveAsk ? "Точно сдаться?" : "сдаюсь"}
          </button>
        </div>
      ) : null}

      {/* Раунд закрыт. Дальше следующий, финал или итог, если счёт уже не спасти. */}
      {screen === "gap" && run ? (
        <div className="svoya-hub">
          <p className="svoya-kicker">Раунд {Math.min(run.round, lastOf(run))} сыгран</p>
          <h2>{run.score}</h2>
          <p className="svoya-blurb">верно {run.right} · мимо {run.wrong}</p>
          {run.note ? <p className="svoya-pitch">{run.note}</p> : null}
          {run.round >= lastOf(run) && run.score <= 0 ? (
            <p className="svoya-pitch">Ноль или минус. Финала не будет, перо останется в серванте.</p>
          ) : run.round >= lastOf(run) ? (
            <p className="svoya-pitch">Финал. Одна тема, одна ставка. Перо только если после ответа будет {SVOYA_FEATHER_MIN} или больше.</p>
          ) : (
            <p className="svoya-pitch">Дальше темы новые. Где кот и аукцион — узнаешь, когда вскроешь.</p>
          )}
          <button type="button" className="svoya-btn gold" onClick={goNextRound}>
            {run.round >= lastOf(run) ? (run.score <= 0 ? "К итогу" : "На финал") : "Следующий раунд"}
          </button>
          <button type="button" className={cn("svoya-give", giveAsk && "is-ask")} onClick={giveUp}>
            {giveAsk ? "Точно сдаться?" : "сдаюсь"}
          </button>
        </div>
      ) : null}

      {/* Ставка финального вопроса. Ноль тоже ставка: человек может не рисковать. */}
      {screen === "bet" && run?.final ? (
        <div className="svoya-hub">
          <p className="svoya-kicker">Финал · счёт {run.score}</p>
          <h2>{catTitle(run.final.cat)}</h2>
          <p className="svoya-pitch">Тема открыта. Ставка — не больше баланса. Потом один вопрос, дорогой как пятая ячейка.</p>
          <div className="svoya-name">
            <input
              type="number"
              min={0}
              max={Math.max(0, run.score)}
              value={bet}
              onChange={(e) => setBet(Math.max(0, Math.min(Math.max(0, run.score), Number(e.target.value) || 0)))}
            />
            <button type="button" className="svoya-btn" onClick={() => setBet(Math.max(0, run.score))}>
              Ва-банк {Math.max(0, run.score)}
            </button>
            <button
              type="button"
              className="svoya-btn gold"
              onClick={() => {
                setFinalBet(bet);
                setQid(run.final!.qid);
                setPicked(null);
                setGiveAsk(false);
                setScreen("q");
              }}
            >
              Поставить {bet} и смотреть вопрос
            </button>
          </div>
          <button type="button" className={cn("svoya-give", giveAsk && "is-ask")} onClick={giveUp}>
            {giveAsk ? "Точно сдаться?" : "сдаюсь"}
          </button>
        </div>
      ) : null}

      {/* Торг аукциона до вопроса. Ставка пишется в партию, не только на экран. */}
      {screen === "auc" && run && openCell?.kind === "auc" ? (
        <div className="svoya-hub">
          <p className="svoya-kicker">Аукцион · счёт {run.score}</p>
          <h2>{catTitle(openCell.cat)}</h2>
          <p className="svoya-pitch">
            Номинал {openCell.v}. Ставь от него и до {Math.max(openCell.v, run.score)}. Вопрос ещё закрыт.
          </p>
          <div className="svoya-name">
            <input
              type="number"
              min={openCell.v}
              max={Math.max(openCell.v, run.score)}
              value={bet}
              onChange={(e) =>
                setBet(Math.max(openCell.v, Math.min(Math.max(openCell.v, run.score), Number(e.target.value) || openCell.v)))
              }
            />
            <button type="button" className="svoya-btn" onClick={() => setBet(Math.max(openCell.v, run.score))}>
              Ва-банк {Math.max(openCell.v, run.score)}
            </button>
            <button
              type="button"
              className="svoya-btn gold"
              onClick={() => {
                setAuctionBet(openCell.qid, bet);
                setPicked(null);
                setGiveAsk(false);
                setScreen("q");
              }}
            >
              Поставить {Math.max(openCell.v, Math.min(Math.max(openCell.v, run.score), bet))} и вскрыть
            </button>
          </div>
          <button type="button" className={cn("svoya-give", giveAsk && "is-ask")} onClick={giveUp}>
            {giveAsk ? "Точно сдаться?" : "сдаюсь"}
          </button>
        </div>
      ) : null}

      {/* Вопрос и варианты. Пока ответ не выбран, уход «сдаюсь» ещё можно отменить первым тапом. */}
      {screen === "q" && q ? (
        <div className="svoya-q">
          <p className="svoya-kicker">
            {catTitle(openCell?.stolen || q.cat)}
            {run?.round === 4 && run.final ? ` · ставка ${run.final.bet}` : ""}
            {openCell?.kind === "auc" ? ` · ставка ${openCell.bet ?? openCell.v}` : openCell ? ` · ${openCell.v}` : ""}
          </p>
          {openCell?.bark ? <p className="svoya-bark">{openCell.bark}</p> : null}
          <p className="svoya-ask">{q.q}</p>
          <div className="svoya-answers">
            {cellOrd(q.id, run).map((ai) => {
              const opt = q.a[ai] || "";
              const show = picked != null;
              const good = ai === q.ok;
              const mine = ai === picked;
              return (
                <button
                  key={`${opt}-${ai}`}
                  type="button"
                  className={cn("svoya-ans", show && good && "ok", show && mine && !good && "bad")}
                  disabled={picked != null}
                  onClick={() => pickAns(ai)}
                >
                  {opt}
                </button>
              );
            })}
          </div>
          {picked != null ? (
            <button type="button" className="svoya-btn gold" onClick={afterQ}>
              Дальше
            </button>
          ) : (
            <button type="button" className={cn("svoya-give", giveAsk && "is-ask")} onClick={giveUp}>
              {giveAsk ? "Точно сдаться?" : "сдаюсь"}
            </button>
          )}
        </div>
      ) : null}

      {/* Итог. Имя в зал — если порог взят. Салют или дождь уже запущены эффектом выше. */}
      {screen === "fin" && run ? (
        <div className="svoya-hub">
          <p className="svoya-kicker">{run.forfeit ? "Сдался" : run.score >= SVOYA_FEATHER_MIN ? "Плюс двора" : run.score > 0 ? "Мало для пера" : "Минус двора"}</p>
          <h2>{run.forfeit ? "Поражение" : run.score}</h2>
          {run.prize && run.score >= SVOYA_FEATHER_MIN && !run.forfeit ? (
            <button type="button" className="svoya-prize" onClick={() => openZoom(svoyaPrizeSrc(run.prize))} aria-label="Открыть перо">
              <img src={svoyaPrizeSrc(run.prize)} alt={svoyaPrize(run.prize).title} />
            </button>
          ) : null}
          <p className="svoya-blurb">
            {run.forfeit
              ? "розыгрыш закрыт · в книгу рекордов не пишется"
              : `верно ${run.right} · мимо ${run.wrong}${run.skippedFinal ? " · финал не дали" : ""}`}
          </p>
          {!run.forfeit ? (
            <p className="svoya-pitch">
              {run.score >= SVOYA_FEATHER_MIN && run.prize
                ? `${svoyaPrize(run.prize).title}. ${svoyaPrize(run.prize).line}`
                : run.score > 0
                  ? SVOYA_PRIZE_SHORT
                  : SVOYA_PRIZE_LOSE}
            </p>
          ) : null}
          <p className="svoya-pitch">{run.story || ""}</p>
          {!run.forfeit && qualifies(run.score) && !named ? (
            <form
              className="svoya-name"
              onSubmit={(e) => {
                e.preventDefault();
                submitHall(name, run.score);
                setNamed(true);
                clearRun();
                setScreen("hall");
              }}
            >
              <p className="svoya-pitch">Ты влез в таблицу. Как подписать стыд?</p>
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={16} placeholder="Юрец" />
              <button type="submit" className="svoya-btn gold">
                Вписать
              </button>
            </form>
          ) : (
            <button
              type="button"
              className="svoya-btn gold"
              onClick={() => {
                clearRun();
                setScreen(run.forfeit ? "hub" : "hall");
              }}
            >
              {run.forfeit ? "На хаб" : "К таблице"}
            </button>
          )}
          <button type="button" className="svoya-btn" onClick={() => setScreen("aim")}>
            Ещё круг
          </button>
        </div>
      ) : null}

      {/* Зал счёта. Это не перья: перья — отдельный кадр fame. */}
      {screen === "hall" ? (
        <div className="svoya-hub">
          <p className="svoya-kicker">Стыд двора</p>
          <h2>Таблица</h2>
          {hall.length ? (
            <ol className="svoya-hall">
              {hall.map((h, i) => (
                <li key={`${h.at}-${h.name}`}>
                  <span>
                    {i + 1}. {h.name}
                  </span>
                  <b>{h.score}</b>
                </li>
              ))}
            </ol>
          ) : (
            <p className="svoya-pitch">Пока пусто. Первый, кто доиграет, станет царём сетки.</p>
          )}
          <button type="button" className="svoya-btn gold" onClick={() => setScreen("hub")}>
            Назад
          </button>
        </div>
      ) : null}

      {/* Выбор пера-приза до партии. Случайный порядок, чтобы одно и то же не торчало первым. */}
      {screen === "aim" ? (
        <div className="svoya-hub">
          <p className="svoya-kicker">Сервант</p>
          <h2>За какое перо сегодня</h2>
          <p className="svoya-pitch">Десять перьев вперемешку или случайное. Отдадут именно его, но только если в конце {SVOYA_FEATHER_MIN} или больше.</p>
          {featherOrder.map((p) => (
            <button key={p.id} type="button" className="svoya-aim" disabled={!packOn} onClick={() => begin(p.id)}>
              <img src={svoyaPrizeSrc(p.id)} alt="" />
              <span>{p.title}</span>
            </button>
          ))}
          <button type="button" className="svoya-btn gold" disabled={!packOn} onClick={() => begin("random")}>
            Рандом
          </button>
          <button type="button" className="svoya-btn" onClick={() => setScreen("hub")}>
            Назад
          </button>
        </div>
      ) : null}

      {/* Какие перья уже взяты. Чтение одного пера не начинает партию. */}
      {screen === "fame" ? (
        <>
        <div className="svoya-hub">
          <p className="svoya-kicker">{master ? "Магистр" : "Сервант"}</p>
          <h2>Зал славы</h2>
          <p className="svoya-pitch">
            {master
              ? "Все перья твои. Кот и аукцион подписаны, форма золотая, как у магистра в телеке."
              : "Тёмные ещё в серванте. Собери все десять — и клетки кота с аукционом перестанут прятаться."}
          </p>
          <div className="svoya-fame-grid">
            {featherOrder.map((p) => {
              const on = readFeathers().includes(p.id);
              return (
                <button
                  key={p.id}
                  type="button"
                  className={cn("svoya-fame", !on && "is-dim")}
                  disabled={!on}
                  onClick={() => setFameRead(p.id)}
                >
                  <img src={svoyaPrizeSrc(p.id)} alt="" />
                  <span>{on ? p.title : "ещё в серванте"}</span>
                </button>
              );
            })}
          </div>
          <button type="button" className="svoya-btn gold" onClick={() => { setFameRead(null); setScreen("hub"); }}>
            Назад
          </button>
        </div>
        {fameRead ? (
          <div className="svoya-fame-pop" role="dialog" aria-modal="true" onClick={() => setFameRead(null)}>
            <div className="svoya-fame-read" onClick={(e) => e.stopPropagation()}>
              <img src={svoyaPrizeSrc(fameRead as SvoyaPrizeId)} alt="" />
              <h3>{SVOYA_PRIZES.find((x) => x.id === fameRead)?.title}</h3>
              <p>{SVOYA_PRIZES.find((x) => x.id === fameRead)?.line}</p>
              <button type="button" className="svoya-btn gold" onClick={() => setFameRead(null)}>
                Закрыть
              </button>
            </div>
          </div>
        ) : null}
      </>
      ) : null}

      {spice ? (
        <div className={cn("svoya-spice", spice)} role="status">
          <b>{spice === "cat" ? "Кот в мешке" : "Аукцион"}</b>
          <span>{spice === "cat" ? "Тема чужая. Цена двойная." : "Ставка от номинала. Вопрос ещё закрыт."}</span>
        </div>
      ) : null}

      {/* Урок раунда, пока его не подтвердили. Ключ — старт партии и номер, чтобы урок не вернулся в том же раунде. */}
      {run && (screen === "board" || screen === "bet") && !learnOff("svoya") && SVOYA_LESSONS[run.round] && lessonAck !== `${run.started}:${run.round}` ? (
        <div className="svoya-lesson" role="dialog" aria-modal="true">
          <div className="svoya-lesson-card">
            <h3>{SVOYA_LESSONS[run.round]!.title}</h3>
            <p className="svoya-lesson-lead">{SVOYA_LESSONS[run.round]!.lead}</p>
            {SVOYA_LESSONS[run.round]!.lines.map((t) => (
              <p key={t}>{t}</p>
            ))}
            <button
              type="button"
              className="svoya-btn gold"
              onClick={() => {
                setLessonAck(`${run.started}:${run.round}`);
                ackSvoyaLesson(run.round);
              }}
            >
              {SVOYA_LESSONS[run.round]!.ok}
            </button>
          </div>
        </div>
      ) : null}

      {/* Учебник с хаба. Партию не трогает, только объясняет кадры. */}
      {screen === "learn" ? (
        <div className="svoya-hub">
          <p className="svoya-kicker">Урок</p>
          <h2>Обучение</h2>
          <p className="svoya-pitch">
            Подсказки и «Как играть» можно выключить. Кнопка живая только после того, как урок пройден до конца хотя бы один раз.
          </p>
          {learnOff("svoya") ? <p className="svoya-pitch">Сейчас выключено. Инструкции не лезут.</p> : null}
          {learnDone("svoya") ? (
            <button
              type="button"
              className="svoya-btn learn"
              onClick={() => learnSetOff("svoya", !learnOff("svoya"))}
            >
              {learnOff("svoya") ? "Включить обучение" : "Выключить обучение"}
            </button>
          ) : (
            <p className="svoya-pitch">Сначала пройди уроки на табло. Пока они не закрыты, выключить нельзя.</p>
          )}
          <button type="button" className="svoya-btn gold" onClick={() => setScreen("hub")}>
            Назад
          </button>
        </div>
      ) : null}

      {/* Правила с хаба. Текст из svoya-meta, не дублируй его здесь второй копией. */}
      {screen === "rules" ? (
        <div className="svoya-hub">
          <p className="svoya-kicker">Регламент</p>
          <h2>Правила</h2>
          {SVOYA_RULES.map((t) => (
            <p key={t} className="svoya-pitch">
              {t}
            </p>
          ))}
          <button type="button" className="svoya-btn gold" onClick={() => setScreen("hub")}>
            Назад
          </button>
        </div>
      ) : null}
    </main>
  );
}
