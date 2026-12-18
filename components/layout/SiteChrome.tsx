// Everything the public site wraps around a page: skip link, site JSON-LD,
// Navbar/Footer, ⌘K palette, cursor, micro-interactions, grain and Vercel
// Analytics. Used by app/(site)/layout.tsx and by app/not-found.tsx (which
// renders inside the bare root layout only). /admin does NOT use it.
import { Analytics } from "@vercel/analytics/next";

import Tracker from "@/components/analytics/Tracker";
import Providers from "@/components/Providers";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import CustomCursor from "@/components/ui/CustomCursor";
import Interactions from "@/components/ui/Interactions";
import CommandPalette from "@/components/ui/CommandPalette";
import { themeScript } from "@/components/layout/theme";
import { JsonLd, siteGraph } from "@/components/seo/JsonLd";

export default function SiteChrome({ children, notFound }: { children: React.ReactNode; notFound?: boolean }) {
  return (
    <>
      {/* Before anything paints: apply a saved light theme (no flash). */}
      <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[300] focus:rounded-md focus:bg-accent focus:px-4 focus:py-2 focus:text-on-accent"
      >
        Skip to content
      </a>
      <JsonLd data={siteGraph} />
      <Providers>
        <Navbar notFound={notFound} />
        <main id="main">{children}</main>
        <Footer />
        <CommandPalette />
        <CustomCursor />
        <Interactions />
      </Providers>
      <div className="grain" aria-hidden="true" />
      <Analytics />
      <Tracker />
    </>
  );
}
