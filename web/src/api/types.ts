export interface UserRead {
  id: string;
  email: string;
  name: string;
  birth_date: string | null;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export interface HabitRead {
  id: string;
  name: string;
  description: string | null;
  color: string;
  created_at: string;
  archived_at: string | null;
}

export interface HabitLogRead {
  habit_id: string;
  date: string;
  completed: boolean;
}

export interface ProfileRead extends UserRead {
  age: number | null;
  zodiac: string | null;
  interests: string[];
}

export interface ReasonRead {
  tag: string;
  weight: number;
  contribution: number;
}

export interface ScoredNewsRead {
  id: string;
  title: string;
  url: string;
  source: string;
  summary: string | null;
  published_at: string;
  categories: string[];
  score: number;
  reasons: ReasonRead[];
  user_feedback: number | null;
}

export interface AdaptationInfo {
  weights: Record<string, number>;
  feedback_count: number;
}

export interface HoroscopeResult { sign: string; date: string; text: string; disclaimer: string; }
export interface AffirmationResult { date: string; text: string; disclaimer: string; }
export interface TarotResult { id: string; card: string; meaning: string; disclaimer: string; }
export interface DiceResult { id: string; result: number; }