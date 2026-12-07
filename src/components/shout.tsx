// Реплика «Юрец с порога». Хост монтирует AppShell, текст берётся из yard-life и сам гаснет.
// Нельзя ломать её на /game/av и /game/ark: там крик закрыл бы холст. Тап убирает плашку раньше срока.
import { useEffect, useState } from "react";
import { takeShout } from "@/lib/yard-life";

export function ShoutHost() {
  const [text, setText] = useState<string | null>(null);

  // Пауза после входа, чтобы не перебить тур и первую отрисовку. Фраза берётся один раз за монтирование.
  useEffect(() => {
    const t = window.setTimeout(() => {
      const p = window.location.pathname;
      if (p.startsWith("/game/av") || p.startsWith("/game/ark")) return;
      const line = takeShout();
      if (line) setText(line);
    }, 800);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!text) return;
    const t = window.setTimeout(() => setText(null), 10000);
    return () => window.clearTimeout(t);
  }, [text]);

  if (!text) return null;
  return (
    <button type="button" className="shout" onClick={() => setText(null)}>
      <span className="shout-k">Юрец с порога</span>
      <span className="shout-t">{text}</span>
    </button>
  );
}