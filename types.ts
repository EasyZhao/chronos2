
export interface JournalEntry {
  id: string;
  date: string; // ISO format
  startTime: string; // 24h format HH:mm
  endTime: string; // 24h format HH:mm
  activity: string;
  description: string;
  category: string;
}

export type DashboardView = 'daily' | 'weekly' | 'monthly' | 'stats';

export interface VoiceTranscriptPart {
  text: string;
  isUser: boolean;
}
