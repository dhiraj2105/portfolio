import { absoluteUrl, site } from "@/lib/site";

/** Renders a JSON-LD script. `<` is escaped to prevent script injection. */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}

export const personId = `${site.url}/#person`;
export const websiteId = `${site.url}/#website`;

export const siteGraph = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": personId,
      name: site.name,
      url: site.url,
      image: absoluteUrl("/opengraph-image"),
      jobTitle: site.jobTitle,
      email: `mailto:${site.email}`,
      worksFor: { "@type": "Organization", name: site.employer.name, url: site.employer.url },
      alumniOf: { "@type": "CollegeOrUniversity", name: "COER University" },
      knowsAbout: [
        "Backend engineering",
        "Low-latency systems",
        "Algorithmic trading infrastructure",
        "Node.js",
        "Python",
        "Spring Boot",
        "Redis",
        "PostgreSQL",
        "AWS",
        "Retrieval-augmented generation",
      ],
      sameAs: Object.values(site.links),
    },
    {
      "@type": "WebSite",
      "@id": websiteId,
      url: site.url,
      name: site.name,
      description: site.description,
      inLanguage: "en",
      publisher: { "@id": personId },
    },
    {
      "@type": "ProfilePage",
      "@id": `${site.url}/#profile`,
      url: site.url,
      name: site.title,
      isPartOf: { "@id": websiteId },
      mainEntity: { "@id": personId },
    },
  ],
};
