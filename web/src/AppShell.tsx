import { ReactNode, useEffect, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { api } from "./api";
import { confirmDialog, Icon, toast } from "./ui";

const NAV = [
  { to: "/", icon: "dashboard", label: "Dashboard", end: true },
  { to: "/notes", icon: "notes", label: "Notes" },
  { to: "/new", icon: "mic", label: "New note" },
  { to: "/logs", icon: "logs", label: "Activity" },
  { to: "/settings", icon: "settings", label: "Settings" },
];

function deriveHeader(path: string): { crumb: string; title: string } {
  if (path.startsWith("/notes/")) return { crumb: "Meeting", title: "Note detail" };
  if (path.startsWith("/notes")) return { crumb: "Library", title: "All notes" };
  if (path.startsWith("/new")) return { crumb: "Create", title: "New note" };
  if (path.startsWith("/logs")) return { crumb: "System", title: "Activity log" };
  if (path.startsWith("/settings")) return { crumb: "Config", title: "Settings" };
  return { crumb: "Studio", title: "Overview" };
}

export function AppShell({ children, onLogout }: { children: ReactNode; onLogout: () => void }) {
  const loc = useLocation();
  const nav = useNavigate();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem("mn-collapsed") === "1");
  const [theme, setTheme] = useState(() => document.documentElement.getAttribute("data-theme") || "light");
  const [scrolled, setScrolled] = useState(false);
  const [q, setQ] = useState("");
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = mainRef.current;
    if (!el) return;
    const onScroll = () => setScrolled(el.scrollTop > 8);
    el.addEventListener("scroll", onScroll);
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  const toggleCollapse = () => setCollapsed((c) => { localStorage.setItem("mn-collapsed", c ? "0" : "1"); return !c; });
  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("mn-theme", next);
    setTheme(next);
  };

  const search = (term: string) => {
    setQ(term);
    nav(`/notes${term ? `?q=${encodeURIComponent(term)}` : ""}`, { replace: loc.pathname.startsWith("/notes") });
  };

  const doLogout = async () => {
    const ok = await confirmDialog({ title: "Sign out of the studio?", message: "Your session will end and you'll return to the passcode screen.", confirmText: "Sign out", danger: true });
    if (!ok) return;
    await api.logout().catch(() => {});
    onLogout();
    toast.info("Signed out");
    nav("/");
  };

  const head = deriveHeader(loc.pathname);

  return (
    <div className={`app-shell ${collapsed ? "is-collapsed" : ""}`}>
      <aside className="sidebar">
        <button className="dogear" onClick={toggleCollapse} title={collapsed ? "Expand" : "Collapse"} aria-label="Toggle sidebar" />
        <div className="brand">
          <div className="brand__mark"><Icon name="notes" size={20} /></div>
          <div className="brand__text">
            <div className="brand__name">MeetNote</div>
            <div className="brand__sub">AI Studio</div>
          </div>
        </div>
        <nav className="nav">
          <div className="nav__label">Workspace</div>
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `nav__item ${isActive ? "active" : ""}`} title={n.label}>
              <Icon name={n.icon} size={18} />
              <span className="nav__text">{n.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidefoot">Notes that write themselves.</div>
      </aside>

      <header className={`topbar ${scrolled ? "is-scrolled" : ""}`}>
        <div className="topbar__head">
          <span className="topbar__crumb">{head.crumb}</span>
          <span className="topbar__title">{head.title}</span>
        </div>
        <div className="topsearch">
          <Icon name="search" size={16} />
          <input
            value={q}
            placeholder="Search transcripts, summaries…"
            onChange={(e) => search(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") nav(`/notes?q=${encodeURIComponent(q)}`); }}
          />
          <kbd>/</kbd>
        </div>
        <div className="top-right">
          <button className="btn btn--primary btn--sm" onClick={() => nav("/new")}><Icon name="plus" size={15} />New note</button>
          <button className="iconbtn" onClick={toggleTheme} title="Toggle theme"><Icon name={theme === "dark" ? "sun" : "moon"} size={17} /></button>
          <button className="iconbtn" onClick={doLogout} title="Sign out"><Icon name="logout" size={17} /></button>
        </div>
      </header>

      <main className="workbench" ref={mainRef}>{children}</main>
    </div>
  );
}
