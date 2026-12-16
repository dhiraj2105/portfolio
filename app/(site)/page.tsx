import Hero from "@/components/sections/Hero";
import Work from "@/components/sections/Work";
import Experience from "@/components/sections/Experience";
import Stack from "@/components/sections/Stack";
import Writing from "@/components/sections/Writing";
import Contact from "@/components/sections/Contact";

export default function HomePage() {
  return (
    <>
      <Hero />
      <Experience />
      <Work />
      <Stack />
      <Writing />
      <Contact />
    </>
  );
}
