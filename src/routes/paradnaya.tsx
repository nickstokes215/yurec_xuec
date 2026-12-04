import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import changelog from "@/data/changelog.json";
import { evaluateAchievements } from "@/lib/use-achievements";

export const Route = createFileRoute("/paradnaya")({ component: ParadnayaPage });

function ParadnayaPage() {
  useEffect(() => {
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
      <iframe className="paradnaya-frame" src={`/game/paradnaya.html?v=${changelog.version}`} title="Парадная из нулевых" />
    </main>
  );
}
