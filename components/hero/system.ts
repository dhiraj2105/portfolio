// Architecture shown in the hero. Coordinates live in a 100 x 80 box that
// matches the map's aspect-[5/4] container, so nothing distorts.

export type NodeId =
  | "client"
  | "nginx"
  | "api"
  | "redis"
  | "db"
  | "queue"
  | "worker"
  | "broker";

export type SysNode = {
  id: NodeId;
  label: string;
  x: number;
  y: number;
  tech: string;
  title: string;
  body: string;
  /** Where this is shown in more detail: a project card or the experience section. */
  link?: { href: string; label: string };
};

export const nodes: SysNode[] = [
  {
    id: "client", label: "Browser", x: 7, y: 40,
    tech: "Next.js, React, TailwindCSS",
    title: "Interfaces",
    body: "Responsive Next.js frontends. At Ritz Media World my work made pages load 15% faster.",
    link: { href: "#project-algovisual", label: "AlgoVisual" },
  },
  {
    id: "nginx", label: "Nginx", x: 26, y: 40,
    tech: "Nginx, AWS EC2, systemd, HTTPS",
    title: "Edge and deployment",
    body: "Reverse proxy, TLS, CORS, auto-restart and logging for MiniUrl on EC2 and RDS.",
    link: { href: "#project-miniurl", label: "MiniUrl" },
  },
  {
    id: "api", label: "API", x: 46, y: 40,
    tech: "Node.js, Flask, Spring Boot",
    title: "APIs",
    body: "REST APIs in three ecosystems, with JWT auth and per-client rate limiting up to 100 req/s.",
    link: { href: "#project-myapi", label: "MyAPI" },
  },
  {
    id: "redis", label: "Redis", x: 68, y: 13,
    tech: "Redis",
    title: "Caching",
    body: "Took order execution at Kimbly Labs from 800 ms to 300 ms, and cut MiniUrl database reads by about 40%.",
    link: { href: "#experience", label: "Kimbly Labs" },
  },
  {
    id: "db", label: "PostgreSQL", x: 68, y: 40,
    tech: "PostgreSQL, pgvector, MySQL, MongoDB",
    title: "Data",
    body: "Vector search over 10K+ embeddings for MemoryOS, and an ETL migration of 2K+ records at 99.9% accuracy.",
    link: { href: "#project-memoryos", label: "MemoryOS" },
  },
  {
    id: "queue", label: "Queue", x: 68, y: 67,
    tech: "Python, CI/CD pipelines",
    title: "Async work",
    body: "Background jobs and pipelines: ETL in Python, plus automated release pipelines for Men-Pack.",
    link: { href: "#project-men-pack", label: "Men-Pack" },
  },
  {
    id: "worker", label: "Workers", x: 89, y: 67,
    tech: "Python, Flask, MySQL",
    title: "Execution",
    body: "Automated order execution across 10+ trading instruments at Kimbly Labs.",
    link: { href: "#experience", label: "Kimbly Labs" },
  },
  {
    id: "broker", label: "Brokers", x: 89, y: 13,
    tech: "WebSockets, REST",
    title: "Broker APIs",
    body: "Three broker integrations behind one execution layer.",
    link: { href: "#experience", label: "Kimbly Labs" },
  },
];

const byId = Object.fromEntries(nodes.map((n) => [n.id, n])) as Record<NodeId, SysNode>;
const at = (id: NodeId): [number, number] => [byId[id].x, byId[id].y];

/** Orthogonal routes between nodes (polyline points). */
export const edges: { from: NodeId; to: NodeId; pts: [number, number][] }[] = [
  { from: "client", to: "nginx", pts: [at("client"), at("nginx")] },
  { from: "nginx", to: "api", pts: [at("nginx"), at("api")] },
  { from: "api", to: "redis", pts: [at("api"), [57, 40], [57, 13], at("redis")] },
  { from: "api", to: "db", pts: [at("api"), at("db")] },
  { from: "api", to: "queue", pts: [at("api"), [57, 40], [57, 67], at("queue")] },
  { from: "queue", to: "worker", pts: [at("queue"), at("worker")] },
  { from: "worker", to: "broker", pts: [at("worker"), at("broker")] },
];

const edge = (from: NodeId, to: NodeId) => {
  const e = edges.find((x) => x.from === from && x.to === to);
  if (e) return e.pts;
  const r = edges.find((x) => x.from === to && x.to === from)!;
  return [...r.pts].reverse();
};

export type JourneyKind = "hit" | "miss" | "async";

/** Waypoint node sequences for each kind of simulated request. */
const routes: Record<JourneyKind, NodeId[]> = {
  hit: ["client", "nginx", "api", "redis", "api", "nginx", "client"],
  miss: ["client", "nginx", "api", "redis", "api", "db", "api", "nginx", "client"],
  async: ["client", "nginx", "api", "queue", "worker", "broker"],
};

export type Journey = {
  kind: JourneyKind;
  pts: [number, number][];
  /** cumulative length at each point */
  cum: number[];
  length: number;
  /** distance at which each waypoint node is reached */
  stops: { id: NodeId; d: number }[];
  nodes: Set<NodeId>;
};

function build(kind: JourneyKind): Journey {
  const seq = routes[kind];
  const pts: [number, number][] = [at(seq[0])];
  const stops: { id: NodeId; d: number }[] = [{ id: seq[0], d: 0 }];
  const cum = [0];
  for (let i = 1; i < seq.length; i++) {
    const seg = edge(seq[i - 1], seq[i]);
    for (let k = 1; k < seg.length; k++) {
      const [px, py] = pts[pts.length - 1];
      const [nx, ny] = seg[k];
      cum.push(cum[cum.length - 1] + Math.hypot(nx - px, ny - py));
      pts.push(seg[k]);
    }
    stops.push({ id: seq[i], d: cum[cum.length - 1] });
  }
  return { kind, pts, cum, length: cum[cum.length - 1], stops, nodes: new Set(seq) };
}

export const journeys: Record<JourneyKind, Journey> = {
  hit: build("hit"),
  miss: build("miss"),
  async: build("async"),
};

export function pointAt(j: Journey, d: number): [number, number] {
  if (d <= 0) return j.pts[0];
  if (d >= j.length) return j.pts[j.pts.length - 1];
  let i = 1;
  while (j.cum[i] < d) i++;
  const t = (d - j.cum[i - 1]) / (j.cum[i] - j.cum[i - 1]);
  const [ax, ay] = j.pts[i - 1];
  const [bx, by] = j.pts[i];
  return [ax + (bx - ax) * t, ay + (by - ay) * t];
}
