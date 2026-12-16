import "server-only";

// Small user-agent parser: device type, OS and browser family are all the
// dashboard needs. Client hints (Sec-CH-UA-*) win when the browser sends them.

export type UA = { device: "mobile" | "tablet" | "desktop"; os: string; browser: string };

export function parseUA(ua: string, headers: Headers): UA {
  const s = ua.toLowerCase();

  const browser = /edg(e|a|ios)?\//.test(s)
    ? "Edge"
    : /opr\/|opera/.test(s)
      ? "Opera"
      : /samsungbrowser\//.test(s)
        ? "Samsung Internet"
        : /firefox\/|fxios\//.test(s)
          ? "Firefox"
          : /crios\/|chrome\/|chromium\//.test(s)
            ? "Chrome"
            : /safari\//.test(s) && /version\//.test(s)
              ? "Safari"
              : "Other";

  const hint = headers.get("sec-ch-ua-platform")?.replace(/"/g, "");
  const os =
    hint && hint !== "Unknown"
      ? hint === "Chrome OS"
        ? "ChromeOS"
        : hint
      : /iphone|ipad|ipod/.test(s)
        ? "iOS"
        : /android/.test(s)
          ? "Android"
          : /windows nt/.test(s)
            ? "Windows"
            : /cros/.test(s)
              ? "ChromeOS"
              : /mac os x|macintosh/.test(s)
                ? "macOS"
                : /linux/.test(s)
                  ? "Linux"
                  : "Other";

  const device =
    /ipad|tablet/.test(s) || (/android/.test(s) && !/mobile/.test(s))
      ? "tablet"
      : headers.get("sec-ch-ua-mobile") === "?1" || /mobi|iphone|ipod/.test(s)
        ? "mobile"
        : "desktop";

  return { device, os, browser };
}

/**
 * Crawlers and automation that run JavaScript (plain fetchers never run the
 * tracker, so they never reach the collector). `(?<!cu)bot` keeps Cubot phones.
 */
export const isBot = (ua: string) =>
  !ua ||
  /(?<!cu)bot|crawl|spider|slurp|headless|lighthouse|pagespeed|gtmetrix|pingdom|uptime|prerender|puppeteer|playwright|selenium|phantomjs/i.test(
    ua,
  );
