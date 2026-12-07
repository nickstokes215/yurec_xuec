/**
 * Шапка. Чей iframe показывает превью. Не двор и не APK: только сверка origin родителя Grok.
 * Разрешены https/http, хосты grok.com и localhost. Песочница — гость, не родитель. Чужой origin мост превью не откроет.
 * Ключей localStorage нет. Зовут preview-host-bridge. Чужой учёт с этим не смешивать.
 */

/**
 * true для grok.com, поддоменов, localhost и ::1. Битый URL — false. http тоже допускается для локальной отладки. Чужой учёт с этим не смешивать.
 */
export function isGrokEmbedderOrigin(origin: string): boolean {
  try {
    const url = new URL(origin);
    if (url.protocol !== "https:" && url.protocol !== "http:") return false;
    const host = url.hostname.toLowerCase();
    if (host === "grok.com" || host.endsWith(".grok.com")) return true;
    if (host === "localhost" || host === "127.0.0.1" || host === "[::1]") return true;
    return false;
  } catch {
    return false;
  }
}
/**
 * Хост сам песочница grok-sandbox.com. Такого родителя за Grok не считаем. Чужой учёт с этим не смешивать.
 */

export function isSandboxPreviewGuestHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return host === "grok-sandbox.com" || host.endsWith(".grok-sandbox.com");
}

function isRemintPreviewPair(guestHost: string, parentHost: string): boolean {
  const guest = guestHost.toLowerCase();
  const parent = parentHost.toLowerCase();
  const sep = ".preview.";
  const i = guest.indexOf(sep);
  if (i <= 0) return false;
  const label = guest.slice(0, i);
  const rest = guest.slice(i + sep.length);
  if (label.includes(".") || !rest.includes(".")) return false;
  return parent === rest || parent === `grok.${rest}`;
}
/**
 * Ищет живой origin родителя среди referrer и ancestor. Свой родитель — null. Незнакомый хост — null, мост молчит. Чужой учёт с этим не смешивать.
 */

export function resolveParentEmbedderOrigin(
  parentIsSelf: boolean,
  referrer: string,
  ancestorOrigin?: string | null,
  guestHostname: string = "",
): string | null {
  if (parentIsSelf) return null;
  for (const candidate of [referrer, ancestorOrigin ?? ""].filter(Boolean)) {
    try {
      const url = new URL(
        candidate.includes("://") ? candidate : `https://${candidate}`,
      );
      if (url.protocol !== "https:" && url.protocol !== "http:") continue;
      if (isGrokEmbedderOrigin(url.origin)) return url.origin;
      if (
        isSandboxPreviewGuestHost(guestHostname) ||
        isRemintPreviewPair(guestHostname, url.hostname)
      ) {
        return url.origin;
      }
    } catch {
      // try next candidate
    }
  }
  return null;
}
