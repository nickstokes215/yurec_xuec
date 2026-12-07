/*
 * Роут /game/av — Помойкобол. Короткий id av, не путать с названием на экране.
 * Откуда открывается: карточка на хабе игр. Назад — на /game.
 * Игра — public/game/av-game.js. Сюда передаются только пути портретов, логика мяча в скрипте.
 * Перед стартом нужен YurecGate. Кэш скрипта сбрасывается через APP_VERSION из каталога.
 * Нельзя сломать: набор портретов в opts и destroy при уходе. Без портрета герой в игре станет дыркой.
 * Победы игра пишет сама (yurec-av-wins). Этот файл счёт не ведёт.
 */

import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useEffect, useRef } from "react";
import { APP_VERSION } from "@/data/catalog";
import "@/lib/secret-gate";

// Контракт Помойкобола: mount ждёт пути лиц. Имена полей — часть договора со скриптом, не переименовывай.
type AvApi = {
  mount: (
    el: HTMLElement,
    opts: {
      yurec: string;
      povar: string;
      lysy: string;
      zinaida: string;
      batya: string;
      svetlana: string;
      kostya: string;
    },
  ) => { destroy: () => void };
};

declare global {
  interface Window {
    YurecAv?: AvApi;
  }
}

export const Route = createFileRoute("/game/av")({ component: AvPage });

// Хост. Розыгрыш, отбивы и цепочка соперников живут в av-game.js.
function AvPage() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let dead = false;
    let handle: { destroy: () => void } | null = null;
    // Портреты из /characters. Путь сменишь — и в игре, и на карточке героя должно найтись одно и то же лицо.
    const opts = {
      yurec: "/characters/yurec.jpg",
      povar: "/characters/povar.jpg",
      lysy: "/characters/lysy.jpg",
      zinaida: "/characters/zinaida.jpg",
      batya: "/characters/batya.jpg",
      svetlana: "/characters/svetlana.jpg",
      kostya: "/characters/kostya.jpg",
    };

    function boot() {
      if (dead || !el || !window.YurecAv) return;
      handle = window.YurecAv.mount(el, opts);
    }

    const scripts: HTMLScriptElement[] = [];
    function add(src: string, next: () => void) {
      const s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = next;
      document.body.appendChild(s);
      scripts.push(s);
    }
    const start = () => {
      if (window.YurecAv) {
        boot();
        return;
      }
      // Версия в адресе берётся из каталога. Хардкод номера оставит старый Помойкобол в кэше.
      add(`/game/av-game.js?v=${APP_VERSION}`, boot);
    };
    // Шлюз уже поднят другой игрой — не грузим secret-gate.js второй раз.
    if (window.YurecGate) start();
    else add(`/game/secret-gate.js?v=${APP_VERSION}`, start);
    return () => {
      dead = true;
      handle?.destroy();
      scripts.forEach((s) => s.remove());
    };
  }, []);

  return (
    <main className="av-page">
      <Link to="/game" className="av-back">
        <ArrowLeft className="size-3.5" />
        Игры
      </Link>
      <div ref={host} className="av-host" />
    </main>
  );
}
