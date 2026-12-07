/*
 * Роут /paradnaya — «Парадная из нулевых», мини-сцена подъезда.
 * Откуда открывается: ссылка со стены (/wall). Назад ведёт туда же.
 * Кадр берётся из public/game/paradnaya.html. К адресу клеится версия из changelog, чтобы кэш не держал старый подъезд.
 * Зашквары (достижения) пересчитываются на входе и на выходе: визит в парадную тоже может открыть медаль.
 * Нельзя сломать: query v= из changelog (не хардкодь номер) и двойной evaluateAchievements — и пришёл, и ушёл.
 */

import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import changelog from "@/data/changelog.json";
import { evaluateAchievements } from "@/lib/use-achievements";

export const Route = createFileRoute("/paradnaya")({ component: ParadnayaPage });

// Хост для iframe. Сама игра подъезда не в React — её нельзя переписывать разметкой этой страницы.
function ParadnayaPage() {
  useEffect(() => {
    // Вход в парадную сразу идёт в зачёт зашкваров. Уход тоже: медаль могла открыться уже внутри кадра.
    evaluateAchievements();
    return () => {
      evaluateAchievements();
    };
  }, []);
  return (
    <main className="paradnaya-page">
      <Link to="/wall" className="paradnaya-back">
        ← К стене
      </Link>
      {/* Версия в адресе — сброс кэша кадра. Номер берётся из changelog, руками его не подставляй. */}
      <iframe className="paradnaya-frame" src={`/game/paradnaya.html?v=${changelog.version}`} title="Парадная из нулевых" />
    </main>
  );
}
