"use client";
/** R3: author <-> source network (Cytoscape.js). Clicking a node opens its page. */
import cytoscape from "cytoscape";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export type NetNode = { id: string; label: string; kind: "person" | "source"; group: string; title?: string };
export type NetEdge = { source: string; target: string };

const COLORS: Record<string, string> = {
  mathematician: "#2166ac",
  adjacent_academic: "#67a9cf",
  journalist: "#c47f3a",
  industry: "#8e5ea2",
  other: "#9aa5b1",
  primary: "#334155",
  expert: "#3f9b74",
  reporting: "#e0a43a",
  social: "#d1605e",
};

export function Network({ nodes, edges }: { nodes: NetNode[]; edges: NetEdge[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [hover, setHover] = useState<string | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    const dark = document.documentElement.classList.contains("dark");
    const cy = cytoscape({
      container: ref.current,
      elements: [
        ...nodes.map((n) => ({ data: { ...n, color: COLORS[n.group] ?? "#999" } })),
        ...edges.map((e, i) => ({ data: { id: `e${i}`, source: e.source, target: e.target } })),
      ],
      style: [
        {
          selector: "node",
          style: {
            "background-color": "data(color)",
            label: "data(label)",
            "font-size": 9,
            color: dark ? "#e2e8f0" : "#1e293b",
            "text-valign": "bottom",
            "text-margin-y": 3,
            width: 16,
            height: 16,
          },
        },
        { selector: 'node[kind = "source"]', style: { shape: "round-rectangle", width: 20, height: 12, "font-size": 8 } },
        { selector: "edge", style: { width: 1, "line-color": dark ? "#475569" : "#cbd5e1", "curve-style": "haystack" } },
        { selector: ".faded", style: { opacity: 0.15 } },
      ],
      layout: { name: "cose", animate: false, nodeRepulsion: () => 9000, idealEdgeLength: () => 60, randomize: false },
      wheelSensitivity: 0.2,
    });
    cy.on("tap", "node", (evt) => {
      const d = evt.target.data() as NetNode;
      router.push(d.kind === "person" ? `/people/${d.id.slice(2)}/` : `/sources/${d.id.slice(2)}/`);
    });
    cy.on("mouseover", "node", (evt) => {
      const n = evt.target;
      cy.elements().addClass("faded");
      n.closedNeighborhood().removeClass("faded");
      setHover((n.data() as NetNode).title ?? (n.data() as NetNode).label);
    });
    cy.on("mouseout", "node", () => {
      cy.elements().removeClass("faded");
      setHover(null);
    });
    return () => cy.destroy();
  }, [nodes, edges, router]);

  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-3 text-xs">
        {Object.entries(COLORS).map(([k, c]) => (
          <span key={k} className="inline-flex items-center gap-1">
            <span className="inline-block h-3 w-3 rounded-full" style={{ background: c }} />
            {k.replace("_", " ")}
          </span>
        ))}
        <span className="text-muted-foreground">● person · ▬ source</span>
      </div>
      <div ref={ref} className="h-[560px] w-full rounded-md border border-border" aria-label="Author and source network" role="img" />
      <div className="mt-2 h-5 text-sm text-muted-foreground">{hover ?? "Hover a node to highlight its links; click to open it."}</div>
    </div>
  );
}
