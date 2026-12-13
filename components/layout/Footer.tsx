import { site } from "@/lib/site";

export default function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="container-page flex flex-col gap-6 py-10 text-sm text-slate md:flex-row md:items-center md:justify-between">
        <p>
          © {new Date().getFullYear()} {site.name}. Built with Next.js and a little WebGL.
        </p>
        <div className="flex items-center gap-6">
          <a className="link-underline hover:text-bone" href={site.links.github} target="_blank" rel="noopener noreferrer">GitHub</a>
          <a className="link-underline hover:text-bone" href={site.links.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>
          <a className="link-underline hover:text-bone" href={site.links.medium} target="_blank" rel="noopener noreferrer">Medium</a>
          <a className="link-underline hover:text-bone" href="#main">Back to top</a>
        </div>
      </div>
    </footer>
  );
}
