import { useEffect, useRef } from "react";
import {
  CategoryScale,
  Chart,
  Filler,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from "chart.js";
import type { TrendPoint } from "./types";

Chart.register(LineController, LineElement, PointElement, CategoryScale, LinearScale, Filler, Tooltip);

const v = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

// Notes-over-7-days smooth area line (distinct from bar-heavy dashboards).
export function TrendArea({ data }: { data: TrendPoint[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const chart = useRef<Chart | null>(null);
  useEffect(() => {
    chart.current?.destroy();
    const ctx = ref.current!.getContext("2d")!;
    const grad = ctx.createLinearGradient(0, 0, 0, 220);
    grad.addColorStop(0, v("--coral-soft"));
    grad.addColorStop(1, "transparent");
    chart.current = new Chart(ctx, {
      type: "line",
      data: {
        labels: data.map((d) => d.label),
        datasets: [
          {
            label: "Notes", data: data.map((d) => d.count),
            borderColor: v("--coral"), backgroundColor: grad, fill: true,
            tension: 0.42, borderWidth: 2.5, pointRadius: 4, pointBackgroundColor: v("--surface"),
            pointBorderColor: v("--coral"), pointBorderWidth: 2, pointHoverRadius: 6,
          },
        ],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: v("--ink"), titleColor: v("--surface"), bodyColor: v("--surface"),
            padding: 10, cornerRadius: 8, titleFont: { family: "JetBrains Mono", size: 11 }, bodyFont: { family: "Spline Sans", size: 12 },
            callbacks: { afterBody: (items) => `${data[items[0].dataIndex].minutes} min recorded` },
          },
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: v("--ink-faint"), font: { family: "JetBrains Mono", size: 10 } } },
          y: { beginAtZero: true, grid: { color: v("--line") }, ticks: { color: v("--ink-faint"), precision: 0, font: { family: "JetBrains Mono", size: 10 } } },
        },
      },
    });
    return () => chart.current?.destroy();
  }, [JSON.stringify(data)]);
  return <div style={{ height: 230 }}><canvas ref={ref} /></div>;
}
