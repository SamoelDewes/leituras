export type BookStatus = "unread" | "reading" | "read" | "abandoned";

export interface Profile {
  id: string;
  username: string;
  full_name: string;
  avatar_url: string | null;
  preferred_icon: "wand" | "cat";
  created_at: string;
  updated_at: string;
}

export interface Author {
  id: string;
  user_id: string;
  name: string;
  notes: string | null;
  created_at: string;
}

export interface Book {
  id: string;
  user_id: string;
  author_id: string | null;
  title: string;
  cover_url: string | null;
  page_count: number;
  status: BookStatus;
  rating: number | null;
  review: string | null;
  finished_at: string | null;
  abandoned_at: string | null;
  created_at: string;
  updated_at: string;
  author?: {
    id: string;
    name: string;
  } | null;
}

export interface Challenge {
  id: string;
  user_id: string;
  year: number;
  title: string;
  description: string | null;
  completed: boolean;
  book_id: string | null;
  sort_order: number;
  completed_at: string | null;
  created_at: string;
  book?: {
    id: string;
    title: string;
    cover_url: string | null;
  } | null;
}

export interface YearlyStats {
  books_read: number;
  pages_read: number;
  average_rating: number | null;
  rated_books: number;
  challenges_completed: number;
  challenges_total: number;
}

export interface ReadingDay {
  id: string;
  user_id: string;
  reading_date: string; // YYYY-MM-DD
  minutes_read: number;
  created_at: string;
}

export interface ReadingSession {
  id: string;
  user_id: string;
  book_id: string | null;
  reading_date: string; // YYYY-MM-DD
  duration_seconds: number;
  started_at: string;
  ended_at: string;
  created_at: string;
  book?: {
    id: string;
    title: string;
    cover_url: string | null;
  } | null;
}

export interface PushSubscriptionRecord {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  user_agent: string | null;
  created_at: string;
  updated_at: string;
}

export interface NotificationPreferences {
  user_id: string;
  reminder_enabled: boolean;
  reminder_time: string; // HH:MM:SS
  timezone: string;
  only_if_not_read_today: boolean;
  last_reminded_date: string | null;
  created_at: string;
  updated_at: string;
}
