import ScrambleText from "@/components/ui/ScrambleText";

type Props = {
  id: string;
  route: string;
  title: React.ReactNode;
  intro?: React.ReactNode;
  className?: string;
};

/** Section heading. `route` mirrors the anchor (and future page) it lives at. */
export default function SectionHeader({ id, route, title, intro, className = "" }: Props) {
  return (
    <div className={`reveal ${className}`}>
      <p className="route" aria-hidden>
        <ScrambleText text={route} duration={600} />
      </p>
      <h2 id={id} className="type-h2 mt-4">
        {title}
      </h2>
      {intro && <p className="mt-5 max-w-xl text-lg text-muted">{intro}</p>}
    </div>
  );
}
