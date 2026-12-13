// Single source of truth for site-wide identity. Used by metadata, JSON-LD,
// sitemap, robots, manifest and UI. Change the domain here only.

export const site = {
  name: "Dhiraj Kumar",
  url: "https://dhiraj-one.vercel.app",
  locale: "en_US",
  title: "Dhiraj Kumar, Full-Stack Software Developer",
  shortDescription: "Full-stack software developer, backend heavy.",
  description:
    "Dhiraj Kumar is a backend-heavy full-stack software developer at Kimbly Labs, building low-latency trading systems, APIs, caching layers and cloud deployments with Node.js, Python, Spring Boot, Redis, PostgreSQL, Next.js and AWS.",
  jobTitle: "Full-Stack Software Developer",
  employer: { name: "Kimbly Labs", url: "https://www.kimbly.in/" },
  email: "dkskp2005@gmail.com",
  twitterHandle: "@dhiraj2105",
  resume: "/Dhiraj_Resume.pdf",
  links: {
    github: "https://github.com/dhiraj2105",
    linkedin: "https://www.linkedin.com/in/dhiraj-kumar-3900a71a6/",
    medium: "https://medium.com/@dkskp2005",
  },
  themeColor: "#050505",
} as const;

export const absoluteUrl = (path = "/") =>
  new URL(path, site.url).toString();
