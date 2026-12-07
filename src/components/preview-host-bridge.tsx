// Мост превью Grok. Монтирует его один раз __root.tsx, рядом с оболочкой AppShell.
// Нельзя снимать и не «улучшать»: превью берёт отсюда навигацию и список путей. Вне встройки всё молчит.
/**
 * Mount once in `__root.tsx` so the Grok preview chrome can drive navigation
 * (and later receive registered routes). Noops when the app is not embedded.
 */

import { useEffect } from "react";
import { useRouter } from "@tanstack/react-router";
import {
  collectRoutePathsFromTree,
  installPreviewHostBridge,
} from "@/lib/preview-host-bridge";

export function PreviewHostBridge() {
  const router = useRouter();

  // Подписка живёт, пока жив корень. Её снятие рвёт мост — этого делать нельзя.
  useEffect(() => {
    return installPreviewHostBridge({
      navigate: (path) => {
        router.history.push(path);
      },
      // Список путей берётся из живого дерева, чтобы превью знало, куда ещё можно вести.
      getRoutePaths: () => collectRoutePathsFromTree(router.routeTree),
    });
  }, [router]);

  return null;
}
