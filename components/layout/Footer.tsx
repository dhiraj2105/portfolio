import { site } from "@/lib/site";

export default function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="container-page flex flex-col gap-6 py-10 text-sm text-muted md:flex-row md:items-center md:justify-between">
        <p>
          © {new Date().getFullYear()} {site.name}. Built with Next.js and a little WebGL.
        </p>
        <div className="flex items-center gap-6">
          <a data-track="contact" data-magnetic="0.2" data-magnetic-max="4" className="link-underline hover:text-fg" href={site.links.github} target="_blank" rel="noopener noreferrer">GitHub</a>
          <a data-track="contact" data-magnetic="0.2" data-magnetic-max="4" className="link-underline hover:text-fg" href={site.links.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>
          <a data-track="contact" data-magnetic="0.2" data-magnetic-max="4" className="link-underline hover:text-fg" href={site.links.medium} target="_blank" rel="noopener noreferrer">Medium</a>
          <a data-magnetic="0.2" data-magnetic-max="4" className="link-underline hover:text-fg" href="#main">Back to top</a>
        </div>
      </div>
    </footer>
  );
}
