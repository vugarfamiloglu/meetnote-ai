import { Icon } from "./ui";

export function fmtDate(s?: string): string {
  if (!s) return "—";
  return new Date(s).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export function fmtDateTime(s?: string | number): string {
  if (!s) return "—";
  return new Date(s).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function fmtDuration(sec?: number): string {
  if (!sec) return "0 min";
  const m = Math.round(sec / 60);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)}h ${m % 60}m`;
}

export function relTime(s?: string): string {
  if (!s) return "";
  const m = Math.round((Date.now() - new Date(s).getTime()) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}

// Deterministic pseudo-waveform derived from a seed string.
export function Waveform({ seed, bars = 56, playing = false }: { seed: string; bars?: number; playing?: boolean }) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  const out: number[] = [];
  for (let i = 0; i < bars; i++) {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    out.push(0.25 + ((h >>> 0) % 1000) / 1000 * 0.75);
  }
  return (
    <div className={`waveform ${playing ? "play" : ""}`} aria-hidden="true">
      {out.map((v, i) => (
        <i key={i} style={{ height: `${Math.round(v * 100)}%`, animationDelay: `${(i % 12) * 80}ms` }} />
      ))}
    </div>
  );
}

export function EmptyState({ icon = "notes", text, sub }: { icon?: string; text: string; sub?: string }) {
  return (
    <div className="empty">
      <Icon name={icon} size={36} />
      <div style={{ fontWeight: 600, color: "var(--ink-soft)" }}>{text}</div>
      {sub && <div style={{ fontSize: 13, marginTop: 4 }}>{sub}</div>}
    </div>
  );
}
