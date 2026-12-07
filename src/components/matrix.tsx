// Зелёный «дождь» из символов. Хост монтирует AppShell, вспышку зовут playMatrix() из игр и кроссворда.
// Нельзя сломать имя события yurec-matrix и срок в три секунды: слой не ловит нажатия и не должен застревать.
import { useEffect, useState } from "react";

type Col = { id: number; left: number; delay: number; dur: number; text: string };

const GLYPHS = "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン01";

function colText() {
  const n = 16 + Math.floor(Math.random() * 12);
  let s = "";
  for (let i = 0; i < n; i++) s += GLYPHS[Math.floor(Math.random() * GLYPHS.length)] + "\n";
  return s;
}

function build(): Col[] {
  return Array.from({ length: 26 }, (_, i) => ({
    id: i,
    left: (i / 26) * 100,
    delay: Math.random() * 500,
    dur: 800 + Math.random() * 1100,
    text: colText(),
  }));
}

// Событие, а не прямой вызов: салют и матрица живут в оболочке, игры их только будят.
export function playMatrix() {
  window.dispatchEvent(new Event("yurec-matrix"));
}

/** Три секунды зелёных столбцов. Не ловит нажатия. */
export function MatrixHost() {
  const [cols, setCols] = useState<Col[]>([]);

  useEffect(() => {
    let timer = 0;
    function onMatrix() {
      setCols(build());
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setCols([]), 3000);
    }
    window.addEventListener("yurec-matrix", onMatrix);
    return () => {
      window.removeEventListener("yurec-matrix", onMatrix);
      window.clearTimeout(timer);
    };
  }, []);

  if (!cols.length) return null;

  return (
    <div className="matrix-layer" aria-hidden data-testid="matrix">
      {cols.map((c) => (
        <span
          key={c.id}
          className="matrix-col"
          style={{ left: `${c.left}%`, animationDelay: `${c.delay}ms`, animationDuration: `${c.dur}ms` }}
        >
          {c.text}
        </span>
      ))}
    </div>
  );
}
