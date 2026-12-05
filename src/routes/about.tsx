import { createFileRoute, Link } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { APP_VERSION, BUILD_AT, TELEGRAM_URL, YOUTUBE_CHANNEL } from "@/data/catalog";
import stickers from "@/data/stickers.json";
import { openZoom } from "@/lib/zoom";
import { usePaid } from "@/lib/use-paid";
import { markEgg } from "@/lib/use-achievements";
import { bumpAdminTap, isDeveloper } from "@/lib/use-settings";

export const Route = createFileRoute("/about")({ component: AboutPage });

function AboutPage() {
  const { paid } = usePaid();
  const [egg, setEgg] = useState(false);
  const [storm, setStorm] = useState(false);
  const [verNote, setVerNote] = useState("");
  const taps = useRef({ n: 0, t: 0 });
  const dev = isDeveloper();
  const license = dev ? "Разработчик" : paid ? "Приобретена" : "Отсутствует";

  useEffect(() => {
    return () => {
      setEgg(false);
      setStorm(false);
    };
  }, []);

  function tapTitle() {
    const now = Date.now();
    if (now - taps.current.t > 1600) taps.current.n = 0;
    taps.current.t = now;
    taps.current.n += 1;
    if (taps.current.n >= 5) {
      taps.current.n = 0;
      setEgg(true);
      setStorm(true);
      markEgg();
      window.setTimeout(() => setStorm(false), 2200);
    }
  }

  return (
    <main className="px-4 pt-4 pb-10">
      <button
        type="button"
        onClick={() => openZoom(egg ? "/easter-horror.jpg?v=1.53.8" : "/yurec-icon.jpg?v=1.53.8")}
        className="mx-auto block"
        aria-label="Открыть обложку"
      >
        <img
          src={egg ? "/easter-horror.jpg?v=1.53.8" : "/yurec-icon.jpg?v=1.53.8"}
          alt="Жизнь Юрца"
          className="h-40 w-40 rounded-2xl object-cover shadow-[0_0_0_1px_rgba(255,255,255,0.08)]"
        />
      </button>
      <button type="button" onClick={tapTitle} className="mx-auto mt-5 block w-full bg-transparent">
        <p className="text-center text-[11px] font-medium tracking-[0.16em] text-muted uppercase">
          О приложении
        </p>
        <h2 className="mt-1 text-center font-sans text-2xl font-semibold leading-tight">
          Жизнь Юрца
        </h2>
        <p className="mt-1 text-center text-sm text-muted">{egg ? "Артхаусный хоррор" : "Комедийная сага"}</p>
      </button>
      {storm ? <StormOverlay /> : null}

      <section className="mt-6 space-y-4 font-serif text-[16px] leading-relaxed text-muted">
        <p>
          Сначала был открытый Telegram-канал: рассказы про Юрца, Лысого хера из «Олимпика», его
          «девушку» Светлану, бабку Зинаиду, ворона Гошу и хрущёвскую трёшку на улице Шотмана.
          Истории несколько раз редактировались с целью доведения до совершенства! Позднее к
          сериям были сгенерированы интерактивные обложки, отражающие содержимое конкретного
          эпизода —{" "}
          <a
            href="https://t.me/yurec_xuec"
            target="_blank"
            rel="noreferrer"
            className="text-fg underline decoration-fg/30 underline-offset-4"
          >
            https://t.me/yurec_xuec
          </a>{" "}
          <span className="text-subtle">(ID: 2552620595)</span>
        </p>
        <p>
          Потом те же серии начали получать экранизацию на YouTube — в какой-то момент уже с
          лицом, голосом и картинкой —{" "}
          <a
            href="https://www.youtube.com/@yurec_xuec"
            target="_blank"
            rel="noreferrer"
            className="text-fg underline decoration-fg/30 underline-offset-4"
          >
            https://www.youtube.com/@yurec_xuec
          </a>{" "}
          <span className="text-subtle">(ID: UCUe2h3bjoip1jAD2eX1stIA)</span>
        </p>
        <p>
          Дальше была попытка сделать небольшую текстовую игру (с помощью «Grok Build») для
          Windows с помощью автоматизированных скриптов на Python —{" "}
          <a
            href="https://t.me/yurec_xuec/464"
            target="_blank"
            rel="noreferrer"
            className="text-fg underline decoration-fg/30 underline-offset-4"
          >
            https://t.me/yurec_xuec/464
          </a>
        </p>
        <p>
          Теперь появилось это приложение (собрано через Grok Build: Create apps). Вся комедийная
          сага «Жизнь Юрца» — полностью оффлайн, прямо в телефоне. Без ленты. Без рекламы. Без
          интернета. Внутри: все рассказы, ссылки на ролики и песни, цитаты, поиск, карточки
          персонажей, игры, раздел «Зашквары», локальный ИИ «Юрец AI» и ещё куча всего, что
          раньше было размазано по разным местам —{" "}
          <a
            href="https://t.me/yurec_xuec/479"
            target="_blank"
            rel="noreferrer"
            className="text-fg underline decoration-fg/30 underline-offset-4"
          >
            https://t.me/yurec_xuec/479
          </a>
        </p>
      </section>

      <StickerPack />

      <div className="mt-6 grid gap-4" data-tour="about-links">
        <a
          href={TELEGRAM_URL}
          target="_blank"
          rel="noreferrer"
          className="grid h-12 w-full grid-cols-[1fr_auto_1fr] items-center rounded-xl bg-tg px-4 text-sm font-medium text-tg-fg"
        >
          <span />
          <span className="whitespace-nowrap text-center">Telegram · t.me/yurec_xuec</span>
          <span className="justify-self-end">
            <ExternalLink className="size-4" />
          </span>
        </a>
        <a
          href={YOUTUBE_CHANNEL}
          target="_blank"
          rel="noreferrer"
          className="grid h-12 w-full grid-cols-[1fr_auto_1fr] items-center rounded-xl bg-yt px-4 text-sm font-medium text-yt-fg"
        >
          <span />
          <span className="whitespace-nowrap text-center">YouTube · @yurec_xuec</span>
          <span className="justify-self-end">
            <ExternalLink className="size-4" />
          </span>
        </a>
        <Link
          to="/ideas"
          className="grid h-12 w-full grid-cols-[1fr_auto_1fr] items-center rounded-xl bg-[#3d4a5c] px-4 text-sm font-medium text-white"
        >
          <span />
          <span className="whitespace-nowrap text-center leading-none">Нереализованные идеи</span>
          <span className="inline-block size-4 justify-self-end" aria-hidden />
        </Link>
        <Link
          to="/changelog"
          className="grid h-12 w-full grid-cols-[1fr_auto_1fr] items-center rounded-xl bg-log px-4 text-sm font-medium text-log-fg"
        >
          <span />
          <span className="whitespace-nowrap text-center leading-none">История изменений</span>
          <span className="inline-block size-4 justify-self-end" aria-hidden />
        </Link>
      </div>

      <section className="mt-10 text-center">
        <p className="text-[11px] font-medium tracking-[0.18em] text-muted">
          · ДИСКЛЕЙМЕР ·
        </p>
        <p className="mt-3 font-serif text-sm leading-relaxed text-subtle italic">
          Основано на реальных событиях. Отдельные сцены драматизированы для усиления
          эмоционального воздействия. Материал носит исключительно юмористический и
          развлекательный характер и не преследует цели кого-либо оскорбить. Все совпадения с
          реальными лицами и событиями случайны.
        </p>
        {verNote ? <p className="mt-3 text-center text-[12px] text-gold">{verNote}</p> : null}
        <button
          type="button"
          onClick={() => {
            const line = bumpAdminTap();
            if (!line) return;
            setVerNote(line);
            const native = (window as Window & { YurecNative?: { toast?: (t: string) => void } }).YurecNative;
            try { native?.toast?.(line); } catch { /* нет тоста */ }
          }}
          className="mt-1 w-full bg-transparent text-center text-sm leading-relaxed text-muted"
        >
          Версия: {APP_VERSION}
        </button>
        <p className="mt-0 text-sm leading-relaxed text-muted">
          Дата релиза: {BUILD_AT}
          <br />
          Лицензия: {license}
          <br />
          Автор: Константин Смирнов
          <br />
          Сборка: Grok
        </p>
      </section>
    </main>
  );
}

function StickerPack() {
  const v = `?v=${APP_VERSION}`;
  return (
    <section className="sticker-pack">
      <p className="sticker-kicker">· СТИКЕРЫ ·</p>
      <h3 className="sticker-title">Жизнь Юрца</h3>
      <p className="sticker-lead">
        Пак для Telegram. Самые громкие сцены саги, и между ними разделители — как занавес между актами.
        Жми стикер, он откроется крупно. Архив внизу: картинки 512 на 512, фон прозрачный. В Telegram отдай
        png боту @Stickers командой /newpack. Имя: «Жизнь Юрца». Разделители присылай тоже, иначе серии слипнутся.
      </p>
      {stickers.groups.map((group) => (
        <div key={group.id}>
          <img className="sticker-sep" src={`/stickers/${group.sep}${v}`} alt={group.title} />
          <div className="sticker-grid">
            {group.items.map((item) => {
              const src = `/stickers/${item.file}${v}`;
              return (
                <button key={item.id} type="button" className="sticker-card" onClick={() => openZoom(src)}>
                  <img src={src} alt={item.title} />
                  <span className="sticker-name">
                    {item.emoji} {item.title}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <a className="btn wide gold sticker-zip" href={`/stickers/yurec-pack.zip${v}`} download="zhizn-yurca-stickers.zip">
        Скачать пак
      </a>
    </section>
  );
}

function StormOverlay() {
  return (
    <div className="egg-storm" aria-hidden>
      <i />
      <i />
      <i />
      <span className="egg-bolt">⚡</span>
    </div>
  );
}
