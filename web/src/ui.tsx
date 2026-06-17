import { useEffect, useRef, useState } from "react";

/* ------------------------------------------------------------------ icons */

const PATHS: Record<string, string> = {
  dashboard: "M3 13h8V3H3v10Zm0 8h8v-6H3v6Zm10 0h8V11h-8v10Zm0-18v6h8V3h-8Z",
  notes: "M5 3h14a1 1 0 0 1 1 1v16l-4-3-4 3-4-3-4 3V4a1 1 0 0 1 1-1Zm2 5h10M7 12h7",
  mic: "M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3Zm6-3a6 6 0 0 1-12 0M12 18v3",
  search: "m21 21-5.2-5.2M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z",
  settings: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm9 4 2-1.5-2-3.5-2.4 1a7 7 0 0 0-1.7-1l-.4-2.5h-4l-.4 2.5a7 7 0 0 0-1.7 1l-2.4-1-2 3.5L3 12l-2 1.5 2 3.5 2.4-1a7 7 0 0 0 1.7 1l.4 2.5h4l.4-2.5a7 7 0 0 0 1.7-1l2.4 1 2-3.5L21 12Z",
  logs: "M4 5h16M4 10h16M4 15h10M4 20h13",
  sun: "M12 17a5 5 0 1 1 0-10 5 5 0 0 1 0 10Zm0-13V1m0 22v-3m8-8h3M1 12h3m13.7-6.7 2-2M4.3 19.7l2-2m0-11.4-2-2m15.4 15.4-2-2",
  moon: "M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z",
  logout: "M16 17v-2H9V9h7V7l5 5-5 5ZM4 3h8v2H6v14h6v2H4V3Z",
  plus: "M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6V5Z",
  check: "M9 16.2 5.5 12.7 4 14.2 9 19l11-11-1.5-1.5L9 16.2Z",
  x: "m18 6-1.4-1.4L12 9.2 7.4 4.6 6 6l4.6 4.6L6 15.2 7.4 16.6 12 12l4.6 4.6L18 15.2l-4.6-4.6L18 6Z",
  trash: "M6 7h12l-1 14H7L6 7Zm3-3h6l1 2H8l1-2Zm-5 2h16v2H4V6Z",
  edit: "M3 17.2V21h3.8L18 9.8 14.2 6 3 17.2ZM20.7 7.3a1 1 0 0 0 0-1.4l-2.6-2.6a1 1 0 0 0-1.4 0l-1.8 1.8L18.9 9l1.8-1.7Z",
  chevron: "M9 6 8 7l5 5-5 5 1 1 6-6-6-6Z",
  back: "M15 6l-1-1-6 6 6 6 1-1-5-5 5-5Z",
  eye: "M12 5C6.5 5 2.7 9 1 12c1.7 3 5.5 7 11 7s9.3-4 11-7c-1.7-3-5.5-7-11-7Zm0 11a4 4 0 1 1 0-8 4 4 0 0 1 0 8Z",
  eyeoff: "M2 5.3 3.3 4 20 20.7 18.7 22l-3-3a11 11 0 0 1-3.7.6c-5.5 0-9.3-4-11-7a14 14 0 0 1 3.8-4.3L2 5.3ZM12 7a5 5 0 0 1 5 5c0 .6-.1 1.2-.3 1.7l-6.4-6.4C10.8 7.1 11.4 7 12 7Z",
  download: "M12 3v10m0 0 4-4m-4 4-4-4M5 19h14",
  sparkle: "M12 2l1.8 5.2L19 9l-5.2 1.8L12 16l-1.8-5.2L5 9l5.2-1.8L12 2Zm7 11 .9 2.6L22 16.5l-2.1.9L19 20l-.9-2.6L16 16.5l2.1-.9L19 13Z",
  upload: "M12 16V6m0 0 4 4m-4-4-4 4M5 19h14",
  play: "M8 5v14l11-7L8 5Z",
  clock: "M12 7v5l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  users: "M16 14a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm-8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm0 2c-3 0-6 1.5-6 4v2h8m4-6c-3 0-8 1.5-8 4v2h14v-2c0-2.5-3-4-6-4Z",
  tag: "M20 12l-8 8-9-9V3h8l9 9Zm-13-5a1.5 1.5 0 1 0 0 .01Z",
  dot: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z",
  word: "M5 4h14v16H5V4Zm3 4h8M8 12h8M8 16h5",
  flag: "M5 3v18H3V3h2Zm2 1h12l-2 4 2 4H7V4Z",
  key: "M14 7a4 4 0 1 0-3.5 6L9 14.5V16H7v2H4v3h5v-2.5l4.5-4.5A4 4 0 0 0 14 7Z",
};

export function Icon({ name, size = 18 }: { name: string; size?: number }) {
  const filled = ["dashboard", "play", "plus", "check", "x", "trash", "edit", "chevron", "back", "eye", "eyeoff", "sparkle", "tag", "dot", "flag", "key", "logout"];
  const stroke = !filled.includes(name);
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"
      fill={stroke ? "none" : "currentColor"} stroke={stroke ? "currentColor" : "none"}
      strokeWidth={stroke ? 1.7 : 0} strokeLinecap="round" strokeLinejoin="round">
      <path d={PATHS[name] || PATHS.dot} />
    </svg>
  );
}

/* ------------------------------------------------------------------ toasts */

type ToastKind = "success" | "error" | "info" | "warn";
interface Toast { id: number; kind: ToastKind; text: string; }
let toastSeq = 1;
const subs = new Set<(t: Toast[]) => void>();
let toasts: Toast[] = [];
const emit = () => subs.forEach((s) => s(toasts));
function push(kind: ToastKind, text: string) {
  const t = { id: toastSeq++, kind, text };
  toasts = [...toasts, t];
  emit();
  setTimeout(() => { toasts = toasts.filter((x) => x.id !== t.id); emit(); }, 4200);
}
export const toast = {
  success: (t: string) => push("success", t),
  error: (t: string) => push("error", t),
  info: (t: string) => push("info", t),
  warn: (t: string) => push("warn", t),
};

function ToastHost() {
  const [list, setList] = useState<Toast[]>(toasts);
  useEffect(() => { const s = (t: Toast[]) => setList([...t]); subs.add(s); return () => { subs.delete(s); }; }, []);
  return (
    <div className="toast-host">
      {list.map((t) => (
        <div key={t.id} className={`toast toast--${t.kind}`}>
          <Icon name={t.kind === "success" ? "check" : t.kind === "error" ? "x" : t.kind === "warn" ? "flag" : "sparkle"} size={15} />
          <span>{t.text}</span>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------- confirm / prompt modals */

interface DialogState {
  kind: "confirm" | "prompt";
  title: string; message?: string; confirmText: string; danger?: boolean;
  defaultValue?: string; placeholder?: string;
  resolve: (v: boolean | string | null) => void;
}
let dialogSub: ((d: DialogState | null) => void) | null = null;

export function confirmDialog(o: { title: string; message?: string; confirmText?: string; danger?: boolean }): Promise<boolean> {
  return new Promise((resolve) => dialogSub?.({ kind: "confirm", title: o.title, message: o.message, confirmText: o.confirmText || "Confirm", danger: o.danger, resolve: (v) => resolve(v === true) }));
}
export function promptDialog(o: { title: string; message?: string; confirmText?: string; defaultValue?: string; placeholder?: string }): Promise<string | null> {
  return new Promise((resolve) => dialogSub?.({ kind: "prompt", title: o.title, message: o.message, confirmText: o.confirmText || "Save", defaultValue: o.defaultValue, placeholder: o.placeholder, resolve: (v) => resolve(typeof v === "string" ? v : null) }));
}

function DialogHost() {
  const [d, setD] = useState<DialogState | null>(null);
  const [val, setVal] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { dialogSub = (next) => { setD(next); setVal(next?.defaultValue || ""); }; return () => { dialogSub = null; }; }, []);
  useEffect(() => { if (d?.kind === "prompt") setTimeout(() => inputRef.current?.focus(), 30); }, [d]);
  if (!d) return null;
  const close = (v: boolean | string | null) => { d.resolve(v); setD(null); };
  return (
    <div className="modal-scrim" onMouseDown={() => close(d.kind === "confirm" ? false : null)}>
      <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
        <h3 className="modal__title">{d.title}</h3>
        {d.message && <p className="modal__msg">{d.message}</p>}
        {d.kind === "prompt" && (
          <input ref={inputRef} className="field" value={val} placeholder={d.placeholder}
            onChange={(e) => setVal(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") close(val); if (e.key === "Escape") close(null); }} />
        )}
        <div className="modal__actions">
          <button className="btn btn--ghost" onClick={() => close(d.kind === "confirm" ? false : null)}>Cancel</button>
          <button className={`btn ${d.danger ? "btn--danger" : "btn--primary"}`} onClick={() => close(d.kind === "confirm" ? true : val)}>{d.confirmText}</button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ password input */

export function PasswordInput(props: { value: string; onChange: (v: string) => void; placeholder?: string; autoFocus?: boolean; onEnter?: () => void }) {
  const [show, setShow] = useState(false);
  return (
    <div className="pw">
      <input className="field" type={show ? "text" : "password"} value={props.value} placeholder={props.placeholder} autoFocus={props.autoFocus}
        onChange={(e) => props.onChange(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") props.onEnter?.(); }} />
      <button type="button" className="pw__toggle" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide" : "Show"}>
        <Icon name={show ? "eyeoff" : "eye"} size={16} />
      </button>
    </div>
  );
}

export function UIHost() {
  return (<><ToastHost /><DialogHost /></>);
}
