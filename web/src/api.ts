import type { DashboardData, LogLine, MeetingCard, MeetingDetail, SettingsView } from "./types";

async function req<T>(method: string, path: string, body?: unknown): Promise<T> {
  const opts: RequestInit = { method, credentials: "same-origin" };
  if (body !== undefined) {
    opts.headers = { "Content-Type": "application/json" };
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(path, opts);
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error((data && (data.detail || data.error)) || `${res.status} ${res.statusText}`);
  return data as T;
}

export const api = {
  session: () => req<{ authed: boolean }>("GET", "/api/session"),
  login: (passcode: string) => req<{ ok: boolean }>("POST", "/api/login", { passcode }),
  logout: () => req<{ ok: boolean }>("POST", "/api/logout"),

  dashboard: () => req<DashboardData>("GET", "/api/dashboard"),

  meetings: (search?: string) =>
    req<MeetingCard[]>("GET", `/api/meetings${search ? `?search=${encodeURIComponent(search)}` : ""}`),
  meeting: (id: string) => req<MeetingDetail>("GET", `/api/meetings/${id}`),
  createMeeting: (m: Record<string, unknown>) => req<MeetingDetail>("POST", "/api/meetings", m),
  updateMeeting: (id: string, m: Record<string, unknown>) => req<MeetingDetail>("PUT", `/api/meetings/${id}`, m),
  regenerate: (id: string) => req<MeetingDetail>("POST", `/api/meetings/${id}/regenerate`),
  deleteMeeting: (id: string) => req<{ ok: boolean }>("DELETE", `/api/meetings/${id}`),
  toggleAction: (id: string) => req<{ ok: boolean }>("POST", `/api/actions/${id}/toggle`),
  pdfUrl: (id: string) => `/api/meetings/${id}/pdf`,

  async upload(title: string, file: File): Promise<{ meeting_id: string; transcribed: boolean; message: string }> {
    const fd = new FormData();
    fd.append("title", title);
    fd.append("file", file);
    const res = await fetch("/api/meetings/upload", { method: "POST", credentials: "same-origin", body: fd });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "upload failed");
    return data;
  },

  logs: (after: number) => req<LogLine[]>("GET", `/api/logs?after=${after}`),
  settings: () => req<SettingsView>("GET", "/api/settings"),
  saveSettings: (s: { openai_key?: string; whisper_model?: string }) => req<SettingsView>("PUT", "/api/settings", s),
};
