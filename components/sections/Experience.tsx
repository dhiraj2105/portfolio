import { achievements, education, experience } from "@/lib/data";

export default function Experience() {
  return (
    <section id="experience" aria-labelledby="experience-title" className="border-t border-line py-28 md:py-40">
      <div className="container-page grid gap-14 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-20">
        <div>
          <h2 id="experience-title" className="type-h2 lg:sticky lg:top-32">
            Experience
          </h2>
        </div>

        <div>
          <ol className="relative border-l border-line">
            {experience.map((role, i) => (
              <li key={role.company} className="relative pb-14 pl-8 last:pb-0 md:pl-10">
                <span
                  aria-hidden
                  className={`absolute -left-[5px] top-2 h-[9px] w-[9px] rounded-full border-2 ${
                    i === 0 ? "border-amber bg-amber shadow-[0_0_0_4px_rgba(255,178,63,0.15)]" : "border-line bg-ink"
                  }`}
                />
                <p className="num text-sm text-slate">
                  <time>{role.start}</time> – <time>{role.end}</time>
                </p>
                <h3 className="mt-2 text-2xl font-semibold tracking-tight">
                  {role.title}
                  <span className="text-slate"> at {role.company}</span>
                </h3>
                <ul className="mt-4 max-w-[62ch] space-y-3 text-slate">
                  {role.points.map((pt) => (
                    <li key={pt} className="flex gap-3">
                      <span aria-hidden className="mt-[0.7em] h-px w-3 shrink-0 bg-slate/60" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>

          <div className="mt-20 grid gap-10 border-t border-line pt-10 sm:grid-cols-2">
            <div>
              <h3 className="text-sm text-slate">Education</h3>
              <ul className="mt-4 space-y-4">
                {education.map((e) => (
                  <li key={e.degree}>
                    <p className="text-bone">{e.degree}</p>
                    <p className="text-sm text-slate">
                      {e.school}, <span className="num">{e.years}</span>
                    </p>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-sm text-slate">Recognition</h3>
              <ul className="mt-4 space-y-2">
                {achievements.map((a) => (
                  <li key={a} className="text-bone">{a}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
