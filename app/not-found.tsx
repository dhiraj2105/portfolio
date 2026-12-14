import Link from "next/link";

import { createMetadata } from "@/lib/seo";

export const metadata = createMetadata({ title: "Page not found", noIndex: true });

export default function NotFound() {
  return (
    <section className="container-page flex min-h-[80svh] flex-col justify-center pt-24">
      <p className="num text-accent">404</p>
      <h1 className="type-h2 mt-4 max-w-[14ch]">This route returned nothing.</h1>
      <p className="mt-5 max-w-md text-muted">
        The page may have moved, or the link has a typo.
      </p>
      <Link
        href="/"
        data-magnetic className="mt-10 inline-flex w-fit items-center rounded-full bg-fg px-5 py-3 text-[15px] font-medium text-canvas"
      >
        Go to the home page
      </Link>
    </section>
  );
}
