// Public site layout: wraps every public page in the site chrome.
// Route groups don't change URLs: app/(site)/blog is still /blog.
// /admin lives outside this group, so it gets none of the public chrome,
// cursor or tracking.
import SiteChrome from "@/components/layout/SiteChrome";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <SiteChrome>{children}</SiteChrome>;
}
