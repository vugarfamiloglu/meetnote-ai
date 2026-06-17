import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { TrendArea } from "../charts";
import type { DashboardData } from "../types";
import { EmptyState, fmtDuration, relTime } from "../bits";
import { Icon } from "../ui";

export function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const nav = useNavigate();

  useEffect(() => { api.dashboard().then(setData).catch(() => {}); }, []);

  if (!data) {
    return <div className="kpi-grid">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton" style={{ height: 108 }} />)}</div>;
  }

  const s = data.stats;
  const totalActions = data.action_ratio.done + data.action_ratio.open;
  const pct = totalActions ? Math.round((data.action_ratio.done / totalActions) * 100) : 0;
  const maxMin = Math.max(1, ...data.longest.map((l) => l.minutes));

  const kpis = [
    { k: "Meetings", v: s.meetings, foot: `${s.words.toLocaleString()} words transcribed`, tone: "coral", icon: "notes" },
    { k: "Minutes captured", v: s.minutes, foot: "of recorded audio", tone: "plum", icon: "clock" },
    { k: "Action items", v: s.actions_open, foot: `${totalActions} total · ${pct}% done`, tone: "amber", icon: "flag" },
    { k: "Key points", v: s.key_points, foot: "extracted by AI", tone: "teal", icon: "sparkle" },
  ];

  return (
    <div className="wb-wide">
      <div className="page-head">
        <div>
          <h1>Studio overview</h1>
          <p>Your meetings, summarized · transcription engine <b style={{ color: s.engine === "ready" ? "var(--teal)" : "var(--amber)" }}>{s.engine === "ready" ? "Whisper ready" : "fallback mode"}</b></p>
        </div>
        <button className="btn btn--primary" onClick={() => nav("/new")}><Icon name="mic" size={16} />New note</button>
      </div>

      <div className="kpi-grid">
        {kpis.map((c, i) => (
          <div key={c.k} className="kpi" data-tone={c.tone} style={{ animationDelay: `${i * 55}ms` }}>
            <div className="kpi__k"><Icon name={c.icon} size={13} />{c.k}</div>
            <div className="kpi__v">{c.v}</div>
            <div className="kpi__foot">{c.foot}</div>
          </div>
        ))}
      </div>

      <div className="grid-2" style={{ marginBottom: 20 }}>
        <div className="panel">
          <div className="panel__head"><h3>Notes this week</h3><span className="sub">7-day activity</span></div>
          <div className="panel__body"><TrendArea data={data.trend} /></div>
        </div>
        <div className="panel">
          <div className="panel__head"><h3>Action completion</h3><span className="sub">{pct}% done</span></div>
          <div className="panel__body">
            <div className="ring-wrap">
              <div className="ring" style={{ ["--p" as string]: pct }}><span className="ring__n">{pct}%</span></div>
              <div className="stack" style={{ gap: 10 }}>
                <div><div className="kpi__k"><span style={{ width: 9, height: 9, borderRadius: 9, background: "var(--teal)", display: "inline-block" }} /> Done</div><div style={{ fontSize: 22, fontFamily: "var(--font-display)", fontWeight: 600 }}>{data.action_ratio.done}</div></div>
                <div><div className="kpi__k"><span style={{ width: 9, height: 9, borderRadius: 9, background: "var(--surface-3)", display: "inline-block", border: "1px solid var(--line-strong)" }} /> Open</div><div style={{ fontSize: 22, fontFamily: "var(--font-display)", fontWeight: 600 }}>{data.action_ratio.open}</div></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="panel">
          <div className="panel__head"><h3>Recent notes</h3><span className="sub">Latest meetings</span></div>
          <div className="panel__body" style={{ paddingTop: 8 }}>
            {data.recent.length === 0 ? <EmptyState icon="notes" text="No notes yet" sub="Create your first note to get started." /> : (
              <div className="stack" style={{ gap: 10 }}>
                {data.recent.slice(0, 6).map((m) => (
                  <div key={m.id} className="row" style={{ gap: 14, padding: "11px 12px", border: "1px solid var(--line)", borderRadius: "var(--r-sm)", cursor: "pointer" }} onClick={() => nav(`/notes/${m.id}`)}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div className="serif" style={{ fontSize: 15.5, fontWeight: 600 }}>{m.title}</div>
                      <div className="note-card__meta" style={{ marginTop: 3 }}><span>{relTime(m.created_at)}</span><span>{fmtDuration(m.duration_sec)}</span><span>{m.key_points} key points</span></div>
                    </div>
                    {m.actions_open > 0 && <span className="chip chip--amber">{m.actions_open} open</span>}
                    <Icon name="chevron" size={16} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="panel">
          <div className="panel__head"><h3>Longest discussions</h3><span className="sub">By minutes</span></div>
          <div className="panel__body">
            {data.longest.length === 0 ? <EmptyState icon="clock" text="No data yet" /> : (
              <div className="bars">
                {data.longest.map((l) => (
                  <div key={l.id} className="bar-row" style={{ cursor: "pointer" }} onClick={() => nav(`/notes/${l.id}`)}>
                    <span className="nm">{l.title}</span>
                    <span className="vv">{l.minutes}m</span>
                    <span className="bar-track"><span className="bar-fill" style={{ width: `${(l.minutes / maxMin) * 100}%` }} /></span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
