import { ImageResponse } from "next/og";

import { formatDate, getAllPosts, getPost } from "@/lib/blog";
import { site } from "@/lib/site";

// Social card for each post, served at /blog/<slug>/opengraph-image and
// generated at build time. Same look as the site card in app/opengraph-image.tsx.
//
// This is a route handler, not the opengraph-image.tsx file convention: inside
// a route group like (site), Next appends a hash to file-convention image URLs
// (/opengraph-image-fx5gi7). A plain route keeps the URL stable for shared links
// and the BlogPosting JSON-LD. The post page sets og:image to this URL itself.
export const dynamic = "force-static";
export const dynamicParams = false;

const size = { width: 1200, height: 630 };

export function generateStaticParams() {
  return getAllPosts().map((p) => ({ slug: p.slug }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPost(slug);
  const title = post?.title ?? site.name;
  const long = title.length > 60;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "#050505",
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          color: "#f5f5f5",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 26, color: "#58f29a" }}>
          <div style={{ width: 12, height: 12, borderRadius: 99, background: "#58f29a" }} />
          /blog
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              fontSize: long ? 64 : 80,
              fontWeight: 700,
              lineHeight: 1.02,
              letterSpacing: "-0.045em",
              maxWidth: 1000,
            }}
          >
            {title}
          </div>
          {post && post.tags.length > 0 && (
            <div style={{ display: "flex", gap: 12, marginTop: 32 }}>
              {post.tags.slice(0, 4).map((t) => (
                <div
                  key={t}
                  style={{
                    display: "flex",
                    padding: "8px 16px",
                    borderRadius: 99,
                    border: "1px solid #2a2a2a",
                    color: "#8a8a8a",
                    fontSize: 22,
                  }}
                >
                  {t}
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, color: "#8a8a8a" }}>
          <div style={{ display: "flex", color: "#f5f5f5", fontWeight: 600 }}>{site.name}</div>
          <div style={{ display: "flex" }}>
            {post ? `${formatDate(post.date)}  /  ${post.readingMinutes} min read` : site.url.replace(/^https?:\/\//, "")}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
