import { useEffect, useState } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { api } from "./api";
import { AppShell } from "./AppShell";
import { Icon, UIHost } from "./ui";
import { Login } from "./pages/Login";
import { Dashboard } from "./pages/Dashboard";
import { Notes } from "./pages/Notes";
import { MeetingDetail } from "./pages/MeetingDetail";
import { NewNote } from "./pages/NewNote";
import { Logs } from "./pages/Logs";
import { Settings } from "./pages/Settings";

export default function App() {
  const [authed, setAuthed] = useState<boolean | null>(null);

  useEffect(() => {
    api.session().then((s) => setAuthed(s.authed)).catch(() => setAuthed(false));
  }, []);

  if (authed === null) {
    return (
      <div className="login">
        <div className="login__card" style={{ display: "grid", placeItems: "center", gap: 12 }}>
          <div className="brand__mark"><Icon name="notes" size={20} /></div>
          <div className="mono" style={{ color: "var(--ink-faint)", fontSize: 12 }}>Opening studio…</div>
        </div>
      </div>
    );
  }

  if (!authed) {
    return (<><Login onAuthed={() => setAuthed(true)} /><UIHost /></>);
  }

  return (
    <BrowserRouter>
      <AppShell onLogout={() => setAuthed(false)}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/notes" element={<Notes />} />
          <Route path="/notes/:id" element={<MeetingDetail />} />
          <Route path="/new" element={<NewNote />} />
          <Route path="/logs" element={<Logs />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </AppShell>
      <UIHost />
    </BrowserRouter>
  );
}
