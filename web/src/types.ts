export interface MeetingCard {
  id: string;
  title: string;
  created_at: string;
  occurred_at: string;
  duration_sec: number;
  word_count: number;
  status: string;
  language: string;
  tags: string[];
  participants: string[];
  summary: string;
  key_points: number;
  action_items: number;
  actions_open: number;
}

export interface Meeting {
  id: string;
  title: string;
  created_at: string;
  occurred_at: string;
  duration_sec: number;
  language: string;
  source: string;
  audio_filename: string | null;
  transcript: string;
  summary: string;
  status: string;
  word_count: number;
  tags: string[];
  participants: string[];
}

export interface KeyPoint {
  id: string;
  meeting_id: string;
  text: string;
  rank: number;
  kind: string;
}

export interface ActionItem {
  id: string;
  meeting_id: string;
  text: string;
  owner: string;
  done: number;
}

export interface MeetingDetail {
  meeting: Meeting;
  key_points: KeyPoint[];
  action_items: ActionItem[];
}

export interface TrendPoint {
  label: string;
  count: number;
  minutes: number;
}

export interface DashboardData {
  stats: {
    meetings: number;
    minutes: number;
    words: number;
    actions_total: number;
    actions_open: number;
    key_points: number;
    engine: string;
  };
  trend: TrendPoint[];
  action_ratio: { done: number; open: number };
  longest: { id: string; title: string; minutes: number }[];
  recent: MeetingCard[];
}

export interface SettingsView {
  openai_configured: boolean;
  openai_masked: string;
  whisper_model: string;
  engine_available: boolean;
}

export interface LogLine {
  id: number;
  ts: number;
  level: string;
  scope: string;
  message: string;
}
