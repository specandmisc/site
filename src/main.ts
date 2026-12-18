import "./style.css";

type Domain = {
  number: string;
  title: string;
  description: string;
  links: string[];
};

const domains: Record<string, Domain> = {
  research: {
    number: "01",
    title: "Research",
    description: "Questions, emerging technologies, theoretical frameworks, and experimental investigations.",
    links: ["Active inquiries", "Research themes", "Methodologies", "Field notes"]
  },
  design: {
    number: "02",
    title: "Design",
    description: "Speculative objects, alternative interfaces, prototypes, and design interventions.",
    links: ["Speculative design", "Prototypes", "Experiments", "Visual systems"]
  },
  knowledge: {
    number: "03",
    title: "Knowledge",
    description: "An interconnected publishing and knowledge infrastructure for research, original writing, and intellectual artifacts.",
    links: ["Essays & publications", "Knowledge archive", "Research glossary", "Intellectual property"]
  },
  futures: {
    number: "04",
    title: "Futures",
    description: "Alternative futures, critical scenarios, social imaginaries, and possible technological trajectories.",
    links: ["Future scenarios", "Critical futures", "Systems thinking", "Observatories"]
  }
};

const nodes = document.querySelectorAll<SVGGElement>(".polar-node");
const number = document.querySelector<HTMLElement>("#domain-number");
const title = document.querySelector<HTMLElement>("#domain-title");
const description = document.querySelector<HTMLElement>("#domain-description");
const list = document.querySelector<HTMLUListElement>("#domain-links");
const highlight = document.querySelector<SVGPathElement>(".orbit-highlight");
const center = document.querySelector<SVGCircleElement>(".center-dot");

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let animationFrame = 0;
let currentCurve: [number, number, number, number, number, number] | null = null;

function pathFromCurve(curve: [number, number, number, number, number, number]): string {
  const [sx, sy, cx, cy, ex, ey] = curve;
  return `M ${sx} ${sy} Q ${cx} ${cy} ${ex} ${ey}`;
}

function moveOrbit(node: SVGGElement): void {
  if (!highlight || !center) return;
  const target = node.querySelector<SVGCircleElement>("circle");
  if (!target) return;

  const sx = Number(center.getAttribute("cx"));
  const sy = Number(center.getAttribute("cy"));
  const ex = Number(target.getAttribute("cx"));
  const ey = Number(target.getAttribute("cy"));
  const dx = ex - sx;
  const dy = ey - sy;

  // A slight sideways bend makes the path feel like an orbit, not a connector.
  const nextCurve: [number, number, number, number, number, number] = [
    sx, sy,
    sx + dx * 0.52 - dy * 0.17,
    sy + dy * 0.52 + dx * 0.17,
    ex, ey
  ];

  highlight.classList.add("is-active");
  highlight.classList.add("is-moving");

  if (reduceMotion || !currentCurve) {
    currentCurve = nextCurve;
    highlight.setAttribute("d", pathFromCurve(nextCurve));
    return;
  }

  cancelAnimationFrame(animationFrame);
  const from = currentCurve;
  const start = performance.now();
  const duration = 760;
  const ease = (t: number) => t < 0.5
    ? 4 * t * t * t
    : 1 - Math.pow(-2 * t + 2, 3) / 2;

  const animate = (now: number) => {
    const t = Math.min(1, (now - start) / duration);
    const eased = ease(t);
    const interpolated = from.map((value, i) =>
      value + (nextCurve[i] - value) * eased
    ) as [number, number, number, number, number, number];

    highlight.setAttribute("d", pathFromCurve(interpolated));
    if (t < 1) {
      animationFrame = requestAnimationFrame(animate);
    } else {
      currentCurve = nextCurve;
    }
  };
  animationFrame = requestAnimationFrame(animate);
}

function selectDomain(key: string): void {
  const domain = domains[key];
  if (!domain || !number || !title || !description || !list) return;

  nodes.forEach((node) => {
    const selected = node.dataset.domain === key;
    node.classList.toggle("is-active", selected);
    node.setAttribute("aria-pressed", String(selected));
    if (selected) moveOrbit(node);
  });

  number.textContent = `${domain.number} — DOMAIN`;
  title.textContent = domain.title;
  description.textContent = domain.description;
  list.replaceChildren(...domain.links.map((label) => {
    const item = document.createElement("li");
    item.textContent = label;
    return item;
  }));
}

nodes.forEach((node) => {
  node.addEventListener("click", () => {
    const key = node.dataset.domain;
    if (key) selectDomain(key);
  });

  node.addEventListener("keydown", (event: KeyboardEvent) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      const key = node.dataset.domain;
      if (key) selectDomain(key);
    }
  });
});

// Gentle pointer tilt, disabled for touch devices and reduced-motion preferences.
const polar = document.querySelector<SVGSVGElement>(".polar");
if (polar && !reduceMotion && window.matchMedia("(pointer: fine)").matches) {
  const wrap = polar.closest<HTMLElement>(".polar-wrap");
  wrap?.addEventListener("mousemove", (event: MouseEvent) => {
    const rect = wrap.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    polar.style.setProperty("--tilt-x", `${y * -2}deg`);
    polar.style.setProperty("--tilt-y", `${x * 2}deg`);
  });
  wrap?.addEventListener("mouseleave", () => {
    polar.style.setProperty("--tilt-x", "0deg");
    polar.style.setProperty("--tilt-y", "0deg");
  });
}

// Initialize line and panel to the default selected node.
selectDomain("research");
