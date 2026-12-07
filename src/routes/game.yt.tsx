/*
 * Роут /game/yt — Юртрис, ламповый тетрис двора.
 * Откуда открывается: карточка на хабе игр. Назад — туда же, на /game.
 * Сама игра — скрипт public/game/yurtris.js, сюда только монтируется в пустой div.
 * Перед игрой нужен секретный шлюз YurecGate (public/game/secret-gate.js). Без него Юртрис не стартует.
 * К адресу скрипта клеится APP_VERSION из каталога, чтобы кэш не держал старый тетрис.
 * Нельзя сломать: destroy при уходе и флаг dead. Иначе игра останется в памяти и стучит в снятый div.
 * Счёт и пройденные уровни игра пишет сама (yurec-yt). Этот файл их не считает.
 */

import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useEffect, useRef } from "react";
import { APP_VERSION } from "@/data/catalog";
import "@/lib/secret-gate";

// Контракт скрипта: mount возвращает ручку, у которой обязательно есть destroy.
type YtApi = {
  mount: (el: HTMLElement) => { destroy: () => void };
};

declare global {
  interface Window {
    YurecYt?: YtApi;
  }
}

export const Route = createFileRoute("/game/yt")({ component: YtPage });

// Хост. Вся сетка, скорости и рекорды живут в yurtris.js, не в React.
function YtPage() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    // Ушли со страницы раньше, чем скрипт догрузился — mount уже нельзя звать.
    let dead = false;
    let handle: { destroy: () => void } | null = null;
    const scripts: HTMLScriptElement[] = [];
    function boot() {
      if (dead || !el || !window.YurecYt) return;
      handle = window.YurecYt.mount(el);
    }
    function add(src: string, next: () => void) {
      const s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = next;
      document.body.appendChild(s);
      scripts.push(s);
    }
    const start = () => {
      if (window.YurecYt) {
        boot();
        return;
      }
      // Версия в адресе — сброс кэша. Номер берётся из каталога, не из строки в этом файле.
      add(`/game/yurtris.js?v=${APP_VERSION}`, boot);
    };
    // Шлюз уже на странице (зашли из другой игры) — второй раз его не качаем.
    if (window.YurecGate) start();
    else add(`/game/secret-gate.js?v=${APP_VERSION}`, start);
    return () => {
      // Сначала запрет на поздний mount, потом снос игры и её script-тегов.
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
