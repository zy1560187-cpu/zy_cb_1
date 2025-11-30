export interface Affirmation {
  id: string;
  text: string;
  audioBase64: string;
  createdAt: number;
}

export interface VoiceProfile {
  exists: boolean;
  recordedAt: number;
}