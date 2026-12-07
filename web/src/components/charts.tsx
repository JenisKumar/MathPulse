"use client";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { SENTIMENT_COLORS, SENTIMENT_LABELS, STATUS_LABEL, fmtMean, humanize } from "@/lib/format";
import { EChart, type EChartsOption } from "./EChart";

export type MeanItem = { label: string; mean: number | null; lo: number | null; hi: number | null; n: number; color?: string };

/** Horizontal mean bars with 90% bootstrap CI whiskers on the -2..+2 scale. */
export function MeanCIChart({ items, height, ariaLabel }: { items: MeanItem[]; height?: number; ariaLabel: string }) {
  const option = useMemo<EChartsOption>(() => {
    const labels = items.map((i) => `${i.label} (n=${i.n})`);
    return {
      grid: { left: 8, right: 40, top: 10, bottom: 30, containLabel: true },
      xAxis: { type: "value", min: -2, max: 2, interval: 1, name: "mean sentiment", nameLocation: "middle", nameGap: 22 },
      yAxis: { type: "category", data: labels, inverse: true, axisTick: { show: false } },
      tooltip: {
        trigger: "item",
        formatter: (p: { dataIndex: number }) => {
          const i = items[p.dataIndex];
          return `<b>${i.label}</b><br/>mean ${fmtMean(i.mean)} · n=${i.n}<br/>90% CI ${i.lo === null ? "n too small" : `[${fmtMean(i.lo)}, ${fmtMean(i.hi)}]`}`;
        },
      },
      series: [
        {
          type: "bar",
          barWidth: "55%",
          data: items.map((i) => ({ value: i.mean ?? 0, itemStyle: { color: i.color ?? "#2c5d8f" } })),
          label: { show: true, position: "right", formatter: (p: { dataIndex: number }) => fmtMean(items[p.dataIndex].mean) },
          markLine: { silent: true, symbol: "none", data: [{ xAxis: 0 }], lineStyle: { color: "#888" }, label: { show: false } },
        },
        {
          type: "custom",
          silent: true,
          data: items.map((i, idx) => [idx, i.lo ?? i.mean ?? 0, i.hi ?? i.mean ?? 0]),
          renderItem: (_: unknown, api: { value: (d: number) => number; coord: (p: number[]) => number[]; size: (p: number[]) => number[] }) => {
            const y = api.value(0);
            const a = api.coord([api.value(1), y]);
            const b = api.coord([api.value(2), y]);
            const h = api.size([0, 1])[1] * 0.25;
            const style = { stroke: "#94a3b8", lineWidth: 1.5 };
            return {
              type: "group",
              children: [
                { type: "line", shape: { x1: a[0], y1: a[1], x2: b[0], y2: b[1] }, style },
                { type: "line", shape: { x1: a[0], y1: a[1] - h, x2: a[0], y2: a[1] + h }, style },
                { type: "line", shape: { x1: b[0], y1: b[1] - h, x2: b[0], y2: b[1] + h }, style },
              ],
            };
          },
          encode: { x: [1, 2], y: 0 },
          z: 10,
        },
      ],
    };
  }, [items]);
  return <EChart option={option} height={height ?? 70 + items.length * 46} ariaLabel={ariaLabel} />;
}

export type DistItem = { label: string; n: number; dist: Record<string, number> };

/** Diverging stacked bars: share of voices at each sentiment level, negatives to the left. */
export function DivergingChart({ items, ariaLabel }: { items: DistItem[]; ariaLabel: string }) {
  const option = useMemo<EChartsOption>(() => {
    const pct = (i: DistItem, k: string) => (i.n ? (100 * (i.dist[k] ?? 0)) / i.n : 0);
    // neutral is split half/half around zero so bars stay centred
    const levels: { key: string; sign: number; half?: boolean }[] = [
      { key: "-2", sign: -1 },
      { key: "-1", sign: -1 },
      { key: "0", sign: -1, half: true },
      { key: "0", sign: 1, half: true },
      { key: "1", sign: 1 },
      { key: "2", sign: 1 },
    ];
    const order = [2, 1, 0, 3, 4, 5];
    return {
      grid: { left: 8, right: 20, top: 34, bottom: 28, containLabel: true },
      legend: { top: 0, data: ["-2", "-1", "0", "1", "2"].map((k) => SENTIMENT_LABELS[k]), selectedMode: false },
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        formatter: (ps: { dataIndex: number }[]) => {
          const i = items[ps[0].dataIndex];
          return (
            `<b>${i.label}</b> (n=${i.n})<br/>` +
            ["2", "1", "0", "-1", "-2"]
              .map((k) => `${SENTIMENT_LABELS[k]}: ${i.dist[k] ?? 0} (${pct(i, k).toFixed(0)}%)`)
              .join("<br/>")
          );
        },
      },
      xAxis: { type: "value", min: -100, max: 100, axisLabel: { formatter: (v: number) => `${Math.abs(v)}%` } },
      yAxis: { type: "category", data: items.map((i) => `${i.label} (n=${i.n})`), inverse: true, axisTick: { show: false } },
      series: order.map((ix) => {
        const l = levels[ix];
        return {
          name: SENTIMENT_LABELS[l.key],
          type: "bar",
          stack: l.sign < 0 ? "neg" : "pos",
          barWidth: "60%",
          itemStyle: { color: SENTIMENT_COLORS[l.key] },
          data: items.map((i) => l.sign * pct(i, l.key) * (l.half ? 0.5 : 1)),
        };
      }),
    };
  }, [items]);
  return <EChart option={option} height={80 + items.length * 40} ariaLabel={ariaLabel} />;
}

export type HeatCell = { area: string; activity: string; status: string; high: number; n: number };

const STATUS_NUM: Record<string, number> = { insufficient: 0, not_impacted: 1, contested: 2, impacted: 3 };

/** R2 drill-down: area × activity heatmap coloured by status; click opens the area page. */
export function ImpactHeatmap({ cells, areas, activities }: { cells: HeatCell[]; areas: string[]; activities: string[] }) {
  const router = useRouter();
  const option = useMemo<EChartsOption>(
    () => ({
      grid: { left: 8, right: 10, top: 10, bottom: 70, containLabel: true },
      tooltip: {
        formatter: (p: { data: [number, number, number, number, number] }) => {
          const [x, y, , high, n] = p.data;
          const c = cells.find((c) => c.activity === activities[x] && c.area === areas[y]);
          return `<b>${humanize(areas[y])} × ${humanize(activities[x])}</b><br/>${STATUS_LABEL[c?.status ?? "insufficient"]}<br/>${high} High-tier sources · ${n} claims`;
        },
      },
      xAxis: { type: "category", data: activities.map(humanize), axisLabel: { rotate: 30 }, splitArea: { show: true } },
      yAxis: { type: "category", data: areas.map(humanize), splitArea: { show: true } },
      visualMap: {
        type: "piecewise",
        orient: "horizontal",
        left: "center",
        bottom: 0,
        pieces: [
          { value: 0, label: "Insufficient", color: "#d9dee5" },
          { value: 1, label: "Not impacted", color: "#6baed6" },
          { value: 2, label: "Contested", color: "#f2b25c" },
          { value: 3, label: "Impacted", color: "#3f9b74" },
        ],
        dimension: 2,
      },
      series: [
        {
          type: "heatmap",
          data: cells.map((c) => [activities.indexOf(c.activity), areas.indexOf(c.area), STATUS_NUM[c.status], c.high, c.n]),
          label: { show: true, formatter: (p: { data: number[] }) => (p.data[4] ? `${p.data[3]}/${p.data[4]}` : "") },
          itemStyle: { borderColor: "#fff", borderWidth: 1 },
        },
      ],
    }),
    [cells, areas, activities],
  );
  return (
    <EChart
      option={option}
      height={480}
      ariaLabel="Area by activity impact heatmap"
      onClick={(p) => {
        const d = p.data as number[] | undefined;
        if (d) router.push(`/areas/${areas[d[1]]}/`);
      }}
    />
  );
}
