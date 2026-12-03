import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/paradnaya")({ component: ParadnayaPage });

function ParadnayaPage() {
  return (
    <main className="paradnaya-page">
      <Link to="/wall" className="paradnaya-back">
        ← К стене
      </Link>
      <iframe className="paradnaya-frame" src="/game/paradnaya.html" title="Парадная из нулевых" />
    </main>
  );
}
