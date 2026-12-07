/*
 * Роут /chat — локальный «Юрец AI». Сеть для ответа не нужна.
 * Откуда открывается: кнопка ИИ в шапке или внизу, если её не спрятали в настройках.
 * Ответ собирает localYurecReply из yurec-brain. Лог пишет yurec-chat-store на устройстве.
 * Два режима: разговор и SMS-ки. Режим помнит localStorage, лог общий, приветствие зависит от режима.
 * Нельзя сломать: срез лога до 80 реплик и двойное подтверждение стирания. Иначе чат раздуется или сгорит с одного тапа.
 * Шаринг умеет буфер и файл в Backup. Выбор отдельных сообщений включает оболочка флагами sessionStorage.
 * Настроение (пьяный / псих / спокойный) считается по логу и на ответ влияет только в режиме разговора.
 */

import { createFileRoute } from "@tanstack/react-router";
import { Eraser, Send, Share2, Sparkles } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { APP_VERSION } from "@/data/catalog";
import { detectMood, localYurecReply, welcomeLine, type ChatMode, type ChatMsg } from "@/lib/yurec-brain";
import { isSoundOn, isVibrateOn } from "@/lib/use-settings";
import {
  AI_PICK_KEY,
  AI_SHARE_KEY,
  CHAT_CHIPS,
  CHAT_STARTERS,
  flyBeep,
  copyChatText,
  formatChat,
  readChatLog,
  saveChatFile,
  writeChatLog,
} from "@/lib/yurec-chat-store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/chat")({ component: ChatPage });

// Ключ режима. Лог лежит отдельно: смена «разговор / SMS» не стирает переписку.
const MODE_KEY = "yurec-ai-mode";
const PHOTO = `/characters/yurec.jpg?v=${APP_VERSION}`;
const COVER = `/covers/chat.jpg?v=${APP_VERSION}`;

// Битый или пустой ключ — разговор. SMS включается только явным выбором.
function readMode(): ChatMode {
  try {
    return localStorage.getItem(MODE_KEY) === "sms" ? "sms" : "yurec";
  } catch {
    return "yurec";
  }
}

function writeMode(mode: ChatMode) {
  try {
    localStorage.setItem(MODE_KEY, mode);
  } catch {
    /* ignore */
  }
}

// Подпись под заголовком. В SMS-режиме её нет: там тон другой и настроение не показываем.
function moodLabel(mood: ReturnType<typeof detectMood>) {
  if (mood === "drunk") return "пьяный";
  if (mood === "psycho") return "псих";
  return "спокойный";
}

// Весь экран чата. Модель на сервер не ходит — ответ считается на устройстве через паузу.
function ChatPage() {
  const [mode, setMode] = useState<ChatMode>("yurec");
  const [log, setLog] = useState<ChatMsg[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [pick, setPick] = useState(false);
  const [picked, setPicked] = useState<number[]>([]);
  const [note, setNote] = useState("");
  const [wipeAsk, setWipeAsk] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const wipeTimer = useRef<number | null>(null);
  const mood = useMemo(() => detectMood(log), [log]);

  useEffect(() => {
    const m = readMode();
    const saved = readChatLog();
    setMode(m);
    // Пустой лог получает приветствие выбранного режима. Не оставляй ленту совсем пустой.
    setLog(saved.length ? saved : [{ role: "yurec", text: welcomeLine(m) }]);
    setReady(true);
    try {
      // Оболочка просит сразу режим выбора реплик. Флаг одноразовый, иначе каждый заход откроет выбор.
      if (sessionStorage.getItem(AI_PICK_KEY) === "1") {
        sessionStorage.removeItem(AI_PICK_KEY);
        setPick(true);
        setShareOpen(false);
      } else if (sessionStorage.getItem(AI_SHARE_KEY) === "1") {
        sessionStorage.removeItem(AI_SHARE_KEY);
        setShareOpen(true);
        setPick(false);
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    // Пишем лог после готовности. До неё приветствие ещё не собрано и затрёт сохранённое.
    writeChatLog(log);
  }, [log, ready]);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    // Новая реплика должна быть видна. Не smooth: на длинном логе это опоздает к ответу.
    el.scrollTop = el.scrollHeight;
  }, [log, busy]);

  // Режим меняет тон следующих ответов. Старые пузыри остаются как были сказаны.
  function changeMode(next: ChatMode) {
    if (next === mode) return;
    setMode(next);
    writeMode(next);
  }

  function wipe() {
    const hello = welcomeLine(mode);
    setLog([{ role: "yurec", text: hello }]);
    writeChatLog([{ role: "yurec", text: hello }]);
  }

  function cancelWipeAsk() {
    if (wipeTimer.current) window.clearTimeout(wipeTimer.current);
    wipeTimer.current = null;
    setWipeAsk(false);
  }

  // Два нажатия за 4 секунды. Одно только предупреждает, иначе стереть чат слишком легко.
  function requestWipe() {
    if (!wipeAsk) {
      setWipeAsk(true);
      setNote("Ещё раз — и переписка сгорит.");
      if (wipeTimer.current) window.clearTimeout(wipeTimer.current);
      wipeTimer.current = window.setTimeout(() => {
        setWipeAsk(false);
        setNote((n) => (n === "Ещё раз — и переписка сгорит." ? "" : n));
      }, 4000);
      return;
    }
    cancelWipeAsk();
    setNote("");
    wipe();
  }

  function putDraft(text: string) {
    setDraft(text);
    window.setTimeout(() => input.current?.focus(), 40);
  }

  async function sendText(raw: string) {
    const text = raw.replace(/\s+/g, " ").trim();
    if (!text || busy) return;
    cancelWipeAsk();
    setNote((n) => (n === "Ещё раз — и переписка сгорит." ? "" : n));
    const user: ChatMsg = { role: "user", text: text.slice(0, 500) };
    // Потолок лога. Старые реплики отваливаются с головы, чтобы хранилище не пухло.
    const next = [...log, user].slice(-80);
    setLog(next);
    setDraft("");
    setBusy(true);
    if (isVibrateOn()) {
      try {
        navigator.vibrate?.(18);
      } catch {
        /* ignore */
      }
    }
    if (isSoundOn()) flyBeep();
    window.setTimeout(() => input.current?.focus(), 40);
    window.setTimeout(() => {
      let reply = "";
      try {
        // Ответ локальный. Ошибка мозга не роняет экран: подставляем короткую фразу и снимаем «печатает».
        reply = localYurecReply(mode, user.text, next);
      } catch (err) {
        console.error(err);
        reply = mode === "sms" ? "флай залагал повтори кароч" : "Fly залагал. Повтори, царь на проводе.";
      }
      if (!reply) reply = mode === "sms" ? "хз повтори короче" : "Слышь. Повтори короче, Fly моргнул.";
      setLog((cur) => [...cur, { role: "yurec" as const, text: reply }].slice(-80));
      setBusy(false);
    }, 420);
  }

  async function send() {
    await sendText(draft);
  }

  async function doShare(dest: "copy" | "file", indexes?: number[]) {
    // В шаринг идёт уже собранный текст. indexes — выбранные реплики, без них уходит весь лог.
    const text = formatChat(log, mode, indexes);
    if (dest === "copy") {
      const how = await copyChatText(text);
      setShareOpen(false);
      setPick(false);
      setPicked([]);
      setNote(how === "copy" ? "Скопировано в буфер." : "Не удалось скопировать.");
      return;
    }
    const how = await saveChatFile(text);
    setShareOpen(false);
    setPick(false);
    setPicked([]);
    if (how === "native") setNote("Дописано в /sdcard/Backup/Юрец AI.txt");
    else if (how === "need") setNote("Разреши доступ к файлам и нажми ещё раз.");
    else if (how === "file") setNote("Скачан файл «Юрец AI.txt».");
    else setNote("Пока нечем делиться.");
  }

  function togglePick(i: number) {
    setPicked((cur) => (cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i].sort((a, b) => a - b)));
  }

  return (
    <main className="chat-page flex h-full min-h-0 flex-col">
      <div className="chat-sticky">
        <div className="flex items-center gap-3">
          <img src={COVER} alt="" className="size-12 rounded-2xl object-cover shadow-[0_0_0_1px_rgba(255,255,255,0.08)]" />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium tracking-[0.16em] text-muted uppercase">Локальный</p>
            <h2 className="font-sans text-lg font-semibold leading-tight">Чат с Юрцом</h2>
            {mode === "yurec" ? (
              <p className="mt-0.5 text-[11px] text-subtle">настроение: {moodLabel(mood)}</p>
            ) : null}
          </div>
          <button
            type="button"
            className="grid size-11 shrink-0 place-items-center rounded-xl bg-elevated"
            aria-label="Поделиться"
            onClick={() => {
              setShareOpen(true);
              setPick(false);
            }}
          >
            <Share2 className="size-4" />
          </button>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => changeMode("yurec")}
            className={cn(
              "flex h-11 items-center justify-center rounded-xl text-sm font-medium",
              mode === "yurec" ? "bg-hero text-hero-fg" : "bg-elevated text-fg",
            )}
          >
            Разговор
          </button>
          <button
            type="button"
            onClick={() => changeMode("sms")}
            className={cn(
              "flex h-11 items-center justify-center rounded-xl text-sm font-medium",
              mode === "sms" ? "bg-hero text-hero-fg" : "bg-elevated text-fg",
            )}
          >
            SMS-ки
          </button>
        </div>
      </div>

      <div ref={scroller} className="chat-log mt-2">
        {log.map((m, i) => (
          <button
            key={i}
            type="button"
            disabled={false}
            onClick={() => { if (pick) togglePick(i); }}
            className={cn("chat-row", m.role === "user" ? "mine" : "his", pick && "chat-pick", pick && picked.includes(i) && "on")}
          >
            {m.role === "yurec" ? <img src={PHOTO} alt="" className="chat-ava" /> : null}
            <p className={cn("chat-bubble", m.role === "user" ? "mine bg-hero text-white" : "his", mode === "sms" && m.role === "yurec" && "sms")}>
              {m.text}
            </p>
          </button>
        ))}
        {busy ? (
          <div className="chat-row his">
            <img src={PHOTO} alt="" className="chat-ava" />
            <p className="chat-bubble his typing">
              <span />
              <span />
              <span />
            </p>
          </div>
        ) : null}
      </div>

      {pick ? (
        <div className="chat-dock">
          <div className="chat-composer">
            <button type="button" className="chat-wipe" onClick={() => { setPick(false); setPicked([]); }}>
              ×
            </button>
            <button
              type="button"
              className="chat-share-go"
              disabled={!picked.length}
              onClick={() => void doShare("copy", picked)}
            >
              Буфер ({picked.length})
            </button>
            <button
              type="button"
              className="chat-share-file"
              disabled={!picked.length}
              onClick={() => void doShare("file", picked)}
            >
              Backup
            </button>
          </div>
        </div>
      ) : (
        <div className="chat-dock">
          <div className="chat-chips">
            {CHAT_CHIPS.map((c) => (
              <button key={c} type="button" className="chat-chip" onClick={() => putDraft(c)}>
                {c}
              </button>
            ))}
            <button
              type="button"
              className="chat-chip chat-chip-gold"
              onClick={() => putDraft(CHAT_STARTERS[Math.floor(Math.random() * CHAT_STARTERS.length)]!)}
            >
              Случайный звонок
            </button>
          </div>
          <form
            className="chat-composer"
            data-tour="chat-box"
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            <button type="button" className={cn("chat-wipe", wipeAsk && "armed")} onClick={requestWipe} aria-label={wipeAsk ? "Ещё раз — стереть" : "Стереть переписку"} title={wipeAsk ? "Ещё раз — стереть" : "Стереть переписку"}>
              <Eraser className="size-4" />
            </button>
            <textarea
              ref={input}
              value={draft}
              rows={1}
              maxLength={500}
              placeholder={mode === "sms" ? "пиши смс…" : "Написать Юрцу…"}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void send();
                }
              }}
            />
            <button type="submit" className="chat-send" disabled={busy || !draft.trim()} aria-label="Отправить">
              {busy ? <Sparkles className="size-4 animate-pulse" /> : <Send className="size-4" />}
            </button>
          </form>
        </div>
      )}

      {shareOpen ? (
        <div className="chat-share" role="dialog" aria-label="Поделиться">
          <p className="text-center text-sm font-medium">Куда сохранить чат</p>
          <button type="button" className="mt-3 flex h-12 w-full items-center justify-center rounded-xl bg-tg text-sm font-medium text-tg-fg" onClick={() => void doShare("copy")}>
            В буфер обмена
          </button>
          <button type="button" className="mt-2 flex h-12 w-full items-center justify-center rounded-xl bg-gold text-sm font-medium text-gold-fg" onClick={() => void doShare("file")}>
            Файл в Backup
          </button>
          <button
            type="button"
            className="mt-2 flex h-12 w-full items-center justify-center rounded-xl bg-off text-sm font-medium text-off-fg"
            onClick={() => {
              setShareOpen(false);
              setPick(true);
              setPicked([]);
            }}
          >
            Выбрать сообщения
          </button>
          <button type="button" className="mt-2 flex h-12 w-full items-center justify-center rounded-xl bg-elevated text-sm font-medium" onClick={() => setShareOpen(false)}>
            Отмена
          </button>
        </div>
      ) : null}
      {note ? <p className="chat-note">{note}</p> : null}
    </main>
  );
}
