import { useEffect, useState } from "react";
import { api } from "../api";
import type { SettingsView } from "../types";
import { Icon, PasswordInput, toast } from "../ui";

const MODELS = ["tiny", "base", "small", "medium", "large-v3"];

export function Settings() {
  const [view, setView] = useState<SettingsView | null>(null);
  const [key, setKey] = useState("");
  const [model, setModel] = useState("base");
  const [busy, setBusy] = useState(false);

  const load = () => api.settings().then((s) => { setView(s); setModel(s.whisper_model); }).catch(() => {});
  useEffect(() => { load(); }, []);

  const save = async () => {
    setBusy(true);
    try {
      const payload: { openai_key?: string; whisper_model?: string } = { whisper_model: model };
      if (key.trim()) payload.openai_key = key.trim();
      const next = await api.saveSettings(payload);
      setView(next); setKey("");
      toast.success("Settings saved");
    } catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };

  return (
    <div className="wb-wide" style={{ maxWidth: 820 }}>
      <div className="page-head"><div><h1>Settings</h1><p>Transcription engine & AI provider</p></div></div>

      <div className="grid-cards">
        <div className="panel">
          <div className="panel__head"><h3>Transcription</h3><span className="sub"><Icon name="mic" size={14} /></span></div>
          <div className="panel__body">
            <div className="fgroup">
              <label className="flabel">Whisper model</label>
              <select className="field" value={model} onChange={(e) => setModel(e.target.value)}>
                {MODELS.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
              <p style={{ color: "var(--ink-soft)", fontSize: 12.5, margin: "8px 0 0" }}>
                Smaller models transcribe faster; larger ones are more accurate. Engine status:{" "}
                <b style={{ color: view?.engine_available ? "var(--teal)" : "var(--amber)" }}>{view?.engine_available ? "installed" : "fallback (paste transcripts)"}</b>.
              </p>
            </div>
          </div>
        </div>

        <div className="panel">
          <div className="panel__head"><h3>OpenAI API key</h3><span className="sub"><Icon name="key" size={14} /> AES-256-GCM vault</span></div>
          <div className="panel__body">
            <div className="fgroup">
              <label className="flabel">API key (optional)</label>
              <PasswordInput value={key} onChange={setKey} placeholder={view?.openai_configured ? view.openai_masked : "sk-…"} />
              <p style={{ color: "var(--ink-soft)", fontSize: 12.5, margin: "8px 0 0" }}>
                {view?.openai_configured ? "A key is stored (encrypted at rest). Leave blank to keep it." : "Stored encrypted with the AES-256-GCM vault — optional, for future LLM-enhanced summaries."}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="row" style={{ marginTop: 20 }}><div className="spacer" /><button className="btn btn--primary" disabled={busy} onClick={save}>{busy ? "Saving…" : "Save settings"}</button></div>
    </div>
  );
}
