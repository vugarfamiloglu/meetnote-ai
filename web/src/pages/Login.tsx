import { useState } from "react";
import { api } from "../api";
import { Icon, PasswordInput, toast } from "../ui";

export function Login({ onAuthed }: { onAuthed: () => void }) {
  const [passcode, setPasscode] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!passcode || busy) return;
    setBusy(true);
    try {
      await api.login(passcode);
      toast.success("Studio unlocked");
      onAuthed();
    } catch (e) {
      toast.error((e as Error).message || "Wrong passcode");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login">
      <div className="login__card">
        <div className="login__brand">
          <div className="brand__mark"><Icon name="notes" size={22} /></div>
          <div>
            <div className="login__title">MeetNote AI</div>
            <div className="brand__sub">AI meeting notes studio</div>
          </div>
        </div>
        <p className="login__sub">Enter your passcode to open the studio and start turning conversations into notes.</p>
        <label className="flabel">Passcode</label>
        <PasswordInput value={passcode} onChange={setPasscode} placeholder="Studio passcode" autoFocus onEnter={submit} />
        <button className="btn btn--primary" style={{ width: "100%", justifyContent: "center", marginTop: 16 }} disabled={busy} onClick={submit}>
          {busy ? "Unlocking…" : "Open studio"}
        </button>
        <div className="login__hint">Demo passcode · note-the-meeting</div>
      </div>
    </div>
  );
}
