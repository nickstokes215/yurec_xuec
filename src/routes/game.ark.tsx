/*
 * Роут /game/ark — Алконоид. Короткий id ark, на экране название другое.
 * Откуда открывается: карточка на хабе игр. Назад — на /game.
 * Игра — public/game/ark-game.js. Сюда только пути лиц, в том числе редких (лева, нитка, бамси, нло).
 * Перед стартом нужен YurecGate. Кэш сбрасывается APP_VERSION из каталога, не строкой в файле.
 * Нельзя сломать: полный набор opts и destroy при уходе. Пропущенное лицо сломает спрайт каретки или блока.
 * Победы игра пишет сама (yurec-ark-wins). Этот файл разбитые уровни не считает.
 */

import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useEffect, useRef } from "react";
import { APP_VERSION } from "@/data/catalog";
import "@/lib/secret-gate";

// Контракт Алконоида. Поля лиц — договор со скриптом. Нового героя добавишь и в opts, и в ark-game.js.
type ArkApi = {
  mount: (
    el: HTMLElement,
    opts: {
      yurec: string;
      lysy: string;
      zinaida: string;
      svetlana: string;
      tolik: string;
      lyudmila: string;
      batya: string;
      kostya: string;
      leva: string;
      nitka: string;
      bamsi: string;
      nlo: string;
    },
  ) => { destroy: () => void };
};

declare global {
  interface Window {
    YurecArk?: ArkApi;
  }
}

export const Route = createFileRoute("/game/ark")({ component: ArkPage });

// Хост. Поле, мяч и цепочка уровней живут в ark-game.js.
function ArkPage() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let dead = false;
    let handle: { destroy: () => void } | null = null;
    const opts = {
      yurec: "/characters/yurec.jpg",
      lysy: "/characters/lysy.jpg",
      zinaida: "/characters/zinaida.jpg",
      svetlana: "/characters/svetlana.jpg",
      tolik: "/characters/tolik.jpg",
      lyudmila: "/characters/lyudmila.jpg",
      batya: "/characters/batya.jpg",
      kostya: "/characters/kostya.jpg",
      // Редкие лица лежат как face-*, не в общем ряду карточек. Путь не выдумывай.
      leva: "/characters/face-leva.jpg",
      nitka: "/characters/face-nitka.jpg",
      bamsi: "/characters/face-bamsi.jpg",
      nlo: "/characters/face-nlo.jpg",
    };

    function boot() {
      if (dead || !el || !window.YurecArk) return;
      handle = window.YurecArk.mount(el, opts);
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
      if (window.YurecArk) {
        boot();
        return;
      }
      // Версия в адресе из каталога. Иначе кэш телефона оставит старый Алконоид.
      add(`/game/ark-game.js?v=${APP_VERSION}`, boot);
    };
    // Если шлюз уже есть, secret-gate.js второй раз не качаем.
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
