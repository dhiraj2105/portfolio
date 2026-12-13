import SectionHeader from "@/components/ui/SectionHeader";
import { achievements, education, experience } from "@/lib/data";
import Timeline, { type Span } from "./Timeline";

const monthIndex = (iso: string) => {
  const [y, m] = iso.split("-").map(Number);
  return y * 12 + (m - 1);
};

// Geometry is computed on the server (at build time) so the client never
// recomputes "now" and hydration stays stable.
export default function Experience() {
  const now = new Date();
  const nowIdx = now.getFullYear() * 12 + now.getMonth();
  const start = Math.min(...experience.map((r) => monthIndex(r.from)));
  const end = nowIdx + 1;
  const total = end - start;

  const spans: Span[] = experience.map((r) => {
    const a = monthIndex(r.from);
    const b = (r.to ? monthIndex(r.to) : nowIdx) + 1;
    const months = b - a;
    return {
      ...r,
      left: ((a - start) / total) * 100,
      width: (months / total) * 100,
      duration: `${months} mo${r.to ? "" : ", ongoing"}`,
      current: !r.to,
    };
  });

  const years: { label: string; left: number }[] = [];
  for (let y = Math.floor(start / 12) + 1; y * 12 < end; y++) {
    years.push({ label: String(y), left: ((y * 12 - start) / total) * 100 });
  }

  return (
    <section id="experience" aria-labelledby="experience-title" className="border-t border-line py-28 md:py-40">
      <div className="container-page">
        <SectionHeader
          id="experience-title"
          route="/experience"
          title="Experience"
          intro="Laid out like a request trace: each role is a span on the same clock. Open one for the details."
        />

        <div className="reveal mt-16">
          <Timeline spans={spans} years={years} />
        </div>

        <div className="reveal mt-20 grid gap-10 border-t border-line pt-10 sm:grid-cols-2">
          <div>
            <h3 className="text-sm text-muted">Education</h3>
            <ul className="mt-4 space-y-4">
              {education.map((e) => (
                <li key={e.degree}>
                  <p className="text-fg">{e.degree}</p>
                  <p className="text-sm text-muted">
                    {e.school}, <span className="num">{e.years}</span>
                  </p>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-sm text-muted">Recognition</h3>
            <ul className="mt-4 space-y-2">
              {achievements.map((a) => (
                <li key={a} className="text-fg">{a}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
