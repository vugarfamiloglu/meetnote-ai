import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { Icon, toast } from "../ui";

export function NewNote() {
  const nav = useNavigate();
  const [mode, setMode] = useState<"audio" | "text">("audio");
  const [busy, setBusy] = useState(false);

  return (
    <div className="wb-wide" style={{ maxWidth: 860 }}>
      <div className="page-head">
        <div><h1>New note</h1><p>Transcribe audio with Whisper, or paste a transcript to summarize.</p></div>
      </div>

      <div className="row" style={{ marginBottom: 20, gap: 0, border: "1px solid var(--line-strong)", borderRadius: 10, overflow: "hidden", width: "fit-content" }}>
        <button className={`btn ${mode === "audio" ? "btn--primary" : "btn--ghost"}`} style={{ borderRadius: 0, border: 0 }} onClick={() => setMode("audio")}><Icon name="mic" size={15} />Upload audio</button>
        <button className={`btn ${mode === "text" ? "btn--primary" : "btn--ghost"}`} style={{ borderRadius: 0, border: 0 }} onClick={() => setMode("text")}><Icon name="notes" size={15} />Paste transcript</button>
      </div>

      {mode === "audio" ? <AudioForm busy={busy} setBusy={setBusy} nav={nav} /> : <TextForm busy={busy} setBusy={setBusy} nav={nav} />}
    </div>
  );
}

function AudioForm({ busy, setBusy, nav }: { busy: boolean; setBusy: (b: boolean) => void; nav: (p: string) => void }) {
  const [title, setTitle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [drag, setDrag] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const submit = async () => {
    if (!file) { toast.error("Choose an audio file"); return; }
    setBusy(true);
    toast.info("Transcribing… this can take a moment");
    try {
      const r = await api.upload(title || file.name, file);
      if (r.transcribed) { toast.success("Transcribed & summarized"); nav(`/notes/${r.meeting_id}`); }
      else { toast.warn(r.message || "Saved as draft — paste a transcript"); nav(`/notes/${r.meeting_id}`); }
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };

  return (
    <div className="panel"><div className="panel__body">
      <div className="fgroup"><label className="flabel">Meeting title</label><input className="field" value={title} placeholder="e.g. Q3 Planning" onChange={(e) => setTitle(e.target.value)} /></div>
      <div className="fgroup">
        <label className="flabel">Audio file</label>
        <div className={`dropzone ${drag ? "drag" : ""}`} onClick={() => inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); if (e.dataTransfer.files[0]) setFile(e.dataTransfer.files[0]); }}>
          <Icon name="upload" size={32} />
          <div style={{ fontWeight: 600 }}>{file ? file.name : "Drop an audio file or click to browse"}</div>
          <div style={{ fontSize: 12.5, color: "var(--ink-faint)", marginTop: 4 }}>{file ? `${(file.size / 1048576).toFixed(1)} MB` : "MP3, WAV, M4A, OGG…"}</div>
          <input ref={inputRef} type="file" accept="audio/*,video/*" style={{ display: "none" }} onChange={(e) => setFile(e.target.files?.[0] || null)} />
        </div>
      </div>
      <p style={{ fontSize: 12.5, color: "var(--ink-soft)" }}>Transcription uses the local Whisper engine. If it isn't installed, the note is saved as a draft so you can paste a transcript instead.</p>
      <div className="row"><div className="spacer" /><button className="btn btn--primary" disabled={busy} onClick={submit}>{busy ? "Transcribing…" : "Transcribe & summarize"}</button></div>
    </div></div>
  );
}

function TextForm({ busy, setBusy, nav }: { busy: boolean; setBusy: (b: boolean) => void; nav: (p: string) => void }) {
  const [form, setForm] = useState({ title: "", transcript: "", participants: "", occurred_at: "", duration_min: "" });
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    if (!form.transcript.trim()) { toast.error("Paste a transcript first"); return; }
    setBusy(true);
    try {
      const detail = await api.createMeeting({
        title: form.title || "Untitled meeting",
        transcript: form.transcript,
        participants: form.participants.split(",").map((s) => s.trim()).filter(Boolean),
        occurred_at: form.occurred_at || undefined,
        duration_sec: form.duration_min ? Number(form.duration_min) * 60 : 0,
      });
      toast.success("Note created");
      nav(`/notes/${detail.meeting.id}`);
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };

  return (
    <div className="panel"><div className="panel__body">
      <div className="frow">
        <div className="fgroup"><label className="flabel">Meeting title</label><input className="field" value={form.title} placeholder="e.g. Sprint Retro" onChange={(e) => set("title", e.target.value)} /></div>
        <div className="fgroup"><label className="flabel">Participants (comma separated)</label><input className="field" value={form.participants} placeholder="Aysel, David, Priya" onChange={(e) => set("participants", e.target.value)} /></div>
      </div>
      <div className="frow">
        <div className="fgroup"><label className="flabel">Date</label><input className="field" type="date" value={form.occurred_at} onChange={(e) => set("occurred_at", e.target.value)} /></div>
        <div className="fgroup"><label className="flabel">Duration (minutes)</label><input className="field" type="number" value={form.duration_min} placeholder="45" onChange={(e) => set("duration_min", e.target.value)} /></div>
      </div>
      <div className="fgroup"><label className="flabel">Transcript</label><textarea className="field" style={{ minHeight: 200 }} value={form.transcript} placeholder="Paste the meeting transcript here. The AI will extract a summary, key points, decisions, and action items." onChange={(e) => set("transcript", e.target.value)} /></div>
      <div className="row"><div className="spacer" /><button className="btn btn--primary" disabled={busy} onClick={submit}>{busy ? "Generating…" : "Generate notes"}</button></div>
    </div></div>
  );
}
