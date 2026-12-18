// Single source of truth for site-wide identity. Used by metadata, JSON-LD,
// sitemap, robots, manifest and UI. Change the domain here only.

export const site = {
  name: "Dhiraj Kumar",
  url: "https://dhirajkumar.co.in",
  locale: "en_US",
  title: "Dhiraj Kumar, Full-Stack Software Developer",
  shortDescription: "Full-stack software developer, backend heavy.",
  // Meta description for the home page: keep it under ~160 characters, or Google cuts it off.
  description:
    "Dhiraj Kumar, backend-heavy full-stack developer at Kimbly Labs: low-latency trading systems, APIs, Redis caching and AWS deployments with Node.js and Python.",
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
  themeColorLight: "#f7f8f4",
} as const;

export const absoluteUrl = (path = "/") =>
  new URL(path, site.url).toString();
