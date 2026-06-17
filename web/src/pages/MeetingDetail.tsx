import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import type { MeetingDetail as Detail } from "../types";
import { EmptyState, fmtDate, fmtDuration, Waveform } from "../bits";
import { confirmDialog, Icon, promptDialog, toast } from "../ui";

export function MeetingDetail() {
  const { id = "" } = useParams();
  const nav = useNavigate();
  const [data, setData] = useState<Detail | null>(null);
  const [playing, setPlaying] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);

  const load = () => api.meeting(id).then(setData).catch(() => setData(null));
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [id]);

  if (!data) return <div className="panel"><EmptyState icon="notes" text="Loading note…" /></div>;
  const { meeting, key_points, action_items } = data;

  const rename = async () => {
    const name = await promptDialog({ title: "Rename note", defaultValue: meeting.title, placeholder: "Meeting title" });
    if (name && name.trim()) { await api.updateMeeting(id, { title: name.trim() }); toast.success("Renamed"); load(); }
  };

  const regenerate = async () => {
    setBusy(true);
    try { await api.regenerate(id); toast.success("Notes regenerated"); load(); }
    catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };

  const saveTranscript = async () => {
    setBusy(true);
    try { await api.updateMeeting(id, { transcript: draft, regenerate: true }); toast.success("Transcript saved & notes regenerated"); setEditing(false); load(); }
    catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };

  const remove = async () => {
    const ok = await confirmDialog({ title: `Delete “${meeting.title}”?`, message: "This permanently removes the note, transcript, and extracted items.", confirmText: "Delete", danger: true });
    if (!ok) return;
    await api.deleteMeeting(id);
    toast.success("Note deleted");
    nav("/notes");
  };

  const toggle = async (itemId: string) => { await api.toggleAction(itemId); load(); };
  const doneCount = action_items.filter((a) => a.done).length;

  return (
    <div className="wb-wide">
      <div className="row" style={{ marginBottom: 16 }}>
        <button className="btn btn--ghost btn--sm" onClick={() => nav("/notes")}><Icon name="back" size={15} />All notes</button>
      </div>

      {/* hero */}
      <div className="panel" style={{ marginBottom: 20 }}>
        <div className="panel__body" style={{ display: "flex", gap: 22, alignItems: "center", flexWrap: "wrap" }}>
          <button className="iconbtn" style={{ width: 54, height: 54, borderRadius: 16, background: "var(--coral)", color: "#fff", border: 0, flexShrink: 0 }} onClick={() => setPlaying((p) => !p)} title="Toggle playback">
            <Icon name={playing ? "dot" : "play"} size={22} />
          </button>
          <div style={{ flex: 1, minWidth: 220 }}>
            <h1 style={{ fontSize: 26 }}>{meeting.title}</h1>
            <div className="note-card__meta" style={{ marginTop: 6 }}>
              <span><Icon name="clock" size={12} /> {fmtDuration(meeting.duration_sec)}</span>
              <span>{fmtDate(meeting.occurred_at)}</span>
              <span>{meeting.word_count} words</span>
              <span>{meeting.language?.toUpperCase()}</span>
              {meeting.source === "audio" && <span className="chip chip--coral">audio</span>}
            </div>
          </div>
          <div style={{ flex: "1 1 280px", minWidth: 200 }}><Waveform seed={meeting.id + meeting.title} playing={playing} /></div>
        </div>
      </div>

      <div className="row" style={{ marginBottom: 20, flexWrap: "wrap" }}>
        <a className="btn btn--primary btn--sm" href={api.pdfUrl(id)} target="_blank" rel="noreferrer"><Icon name="download" size={15} />Export PDF</a>
        <button className="btn btn--ghost btn--sm" onClick={regenerate} disabled={busy}><Icon name="sparkle" size={15} />Regenerate</button>
        <button className="btn btn--ghost btn--sm" onClick={() => { setDraft(meeting.transcript); setEditing(true); }}><Icon name="edit" size={15} />Edit transcript</button>
        <button className="btn btn--ghost btn--sm" onClick={rename}><Icon name="edit" size={15} />Rename</button>
        <div className="spacer" />
        <button className="btn btn--ghost btn--sm" onClick={remove}><Icon name="trash" size={15} /></button>
      </div>

      <div className="grid-2">
        <div className="stack">
          <div className="panel">
            <div className="panel__head"><h3>Summary</h3><span className="sub">AI generated</span></div>
            <div className="panel__body">
              {meeting.summary ? <p className="summary-read">{meeting.summary}</p> : <EmptyState icon="sparkle" text="No summary" sub="Add a transcript and regenerate." />}
            </div>
          </div>

          <div className="panel">
            <div className="panel__head"><h3>Key points</h3><span className="sub">{key_points.length} extracted</span></div>
            <div className="panel__body">
              {key_points.length === 0 ? <EmptyState icon="sparkle" text="No key points yet" /> : (
                <div className="kp-list">
                  {key_points.map((kp, i) => (
                    <div key={kp.id} className={`kp-item ${kp.kind === "decision" ? "decision" : ""}`}>
                      <span className="kp-num">{String(i + 1).padStart(2, "0")}</span>
                      <span className="kp-text"><span className="swipe">{kp.text}</span>{kp.kind === "decision" && <span className="kp-badge">decision</span>}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="panel">
            <div className="panel__head"><h3>Action items</h3><span className="sub">{doneCount}/{action_items.length} done</span></div>
            <div className="panel__body">
              {action_items.length === 0 ? <EmptyState icon="flag" text="No action items found" /> : (
                <div className="action-list">
                  {action_items.map((a) => (
                    <div key={a.id} className={`action-row ${a.done ? "done" : ""}`}>
                      <button className="action-check" onClick={() => toggle(a.id)} aria-label="Toggle"><Icon name="check" size={14} /></button>
                      <span className="action-text">{a.text}</span>
                      {a.owner && <span className="chip chip--plum">@{a.owner}</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="stack">
          {meeting.participants.length > 0 && (
            <div className="panel">
              <div className="panel__head"><h3>Participants</h3><span className="sub"><Icon name="users" size={14} /></span></div>
              <div className="panel__body row" style={{ flexWrap: "wrap" }}>
                {meeting.participants.map((p) => <span key={p} className="chip">{p}</span>)}
              </div>
            </div>
          )}
          <div className="panel">
            <div className="panel__head"><h3>Transcript</h3><span className="sub">{meeting.word_count} words</span></div>
            <div className="panel__body">
              {meeting.transcript ? <div className="transcript">{meeting.transcript}</div> : <EmptyState icon="mic" text="No transcript" sub="Edit to paste one." />}
            </div>
          </div>
        </div>
      </div>

      {editing && (
        <div className="modal-scrim" onMouseDown={() => setEditing(false)}>
          <div className="modal modal--wide" onMouseDown={(e) => e.stopPropagation()}>
            <h3 className="modal__title">Edit transcript</h3>
            <p className="modal__msg">Editing the transcript will re-run the AI summary, key points, and action items.</p>
            <textarea className="field" style={{ minHeight: 260 }} value={draft} onChange={(e) => setDraft(e.target.value)} />
            <div className="modal__actions">
              <button className="btn btn--ghost" onClick={() => setEditing(false)}>Cancel</button>
              <button className="btn btn--primary" disabled={busy} onClick={saveTranscript}>{busy ? "Saving…" : "Save & regenerate"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
