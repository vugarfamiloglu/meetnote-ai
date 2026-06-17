import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api";
import { useResizableColumns } from "../table";
import type { MeetingCard } from "../types";
import { EmptyState, fmtDate, fmtDuration } from "../bits";
import { Icon } from "../ui";

export function Notes() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") || "";
  const [rows, setRows] = useState<MeetingCard[] | null>(null);
  const [view, setView] = useState<"cards" | "table">(() => (localStorage.getItem("mn-view") as "cards" | "table") || "cards");
  const nav = useNavigate();
  const setTable = useResizableColumns("notes");

  useEffect(() => { setRows(null); api.meetings(q).then(setRows).catch(() => setRows([])); }, [q]);

  const setViewMode = (v: "cards" | "table") => { setView(v); localStorage.setItem("mn-view", v); };

  return (
    <div className="wb-wide">
      <div className="page-head">
        <div>
          <h1>All notes</h1>
          <p>{q ? <>Results for <b>“{q}”</b> · <span style={{ cursor: "pointer", color: "var(--coral-ink)" }} onClick={() => setParams({})}>clear</span></> : "Every meeting note in your studio"}</p>
        </div>
        <div className="row">
          <div className="row" style={{ gap: 0, border: "1px solid var(--line-strong)", borderRadius: 9, overflow: "hidden" }}>
            <button className={`btn btn--sm ${view === "cards" ? "btn--primary" : "btn--ghost"}`} style={{ borderRadius: 0, border: 0 }} onClick={() => setViewMode("cards")}>Cards</button>
            <button className={`btn btn--sm ${view === "table" ? "btn--primary" : "btn--ghost"}`} style={{ borderRadius: 0, border: 0 }} onClick={() => setViewMode("table")}>Table</button>
          </div>
          <button className="btn btn--primary" onClick={() => nav("/new")}><Icon name="plus" size={15} />New note</button>
        </div>
      </div>

      {rows === null ? (
        <div className="note-grid">{Array.from({ length: 6 }).map((_, i) => <div key={i} className="skeleton" style={{ height: 168 }} />)}</div>
      ) : rows.length === 0 ? (
        <div className="panel"><EmptyState icon="notes" text={q ? "No notes match your search" : "No notes yet"} sub={q ? "Try a different term." : "Create your first note from audio or a transcript."} /></div>
      ) : view === "cards" ? (
        <div className="note-grid">
          {rows.map((m, i) => (
            <div key={m.id} className="note-card" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }} onClick={() => nav(`/notes/${m.id}`)}>
              <div className="note-card__title">{m.title}</div>
              <div className="note-card__meta">
                <span>{fmtDate(m.occurred_at)}</span><span>{fmtDuration(m.duration_sec)}</span><span>{m.word_count} words</span>
              </div>
              <div className="note-card__sum">{m.summary || "No summary yet."}</div>
              <div className="note-card__foot">
                <span className="chip chip--coral">{m.key_points} key points</span>
                {m.action_items > 0 && <span className="chip chip--amber">{m.action_items} actions</span>}
                {m.status === "draft" && <span className="chip">draft</span>}
                {m.participants.slice(0, 2).map((p) => <span key={p} className="tag">{p}</span>)}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="panel">
          <div className="rtable-wrap">
            <table className="rtable" ref={setTable}>
              <thead><tr>
                <th>Title</th><th style={{ width: 130 }}>Date</th><th style={{ width: 100 }}>Length</th>
                <th style={{ width: 100 }}>Words</th><th style={{ width: 120 }}>Key points</th><th style={{ width: 110 }}>Actions</th>
              </tr></thead>
              <tbody>
                {rows.map((m) => (
                  <tr key={m.id} onClick={() => nav(`/notes/${m.id}`)}>
                    <td style={{ fontWeight: 600 }}>{m.title}</td>
                    <td className="mono" style={{ color: "var(--ink-soft)" }}>{fmtDate(m.occurred_at)}</td>
                    <td className="mono">{fmtDuration(m.duration_sec)}</td>
                    <td className="mono">{m.word_count}</td>
                    <td>{m.key_points}</td>
                    <td>{m.actions_open > 0 ? <span className="chip chip--amber">{m.actions_open} open</span> : <span className="chip chip--teal">done</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
