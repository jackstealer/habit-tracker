// Type definitions for the Habit Tracker application

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string | null;
  timezone: string;
  avatarUrl: string | null;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResponse {
  user: User;
  tokens: AuthTokens;
}

export type HabitFrequency = 'DAILY' | 'WEEKLY' | 'CUSTOM';

export interface Habit {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  color: string;
  icon: string;
  frequency: HabitFrequency;
  customDays: number[];
  reminderTime: string | null;
  startDate: string;
  targetCount: number;
  isArchived: boolean;
  currentStreak: number;
  longestStreak: number;
  lastCompletedAt: string | null;
  createdAt: string;
  updatedAt: string;
  completedToday?: boolean;
  completionRate?: number;
  totalCompletions?: number;
  logs?: HabitLog[];
}

export interface HabitLog {
  id: string;
  habitId: string;
  date: string;
  completed: boolean;
  count: number;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateHabitInput {
  title: string;
  description?: string;
  color?: string;
  icon?: string;
  frequency?: HabitFrequency;
  customDays?: number[];
  reminderTime?: string;
  startDate?: string;
  targetCount?: number;
}

export interface UpdateHabitInput {
  title?: string;
  description?: string;
  color?: string;
  icon?: string;
  frequency?: HabitFrequency;
  customDays?: number[];
  reminderTime?: string;
  targetCount?: number;
}

export interface ToggleHabitInput {
  date: string;
  notes?: string;
}

export interface DashboardStats {
  today: {
    total: number;
    completed: number;
    percentage: number;
  };
  streaks: {
    average: number;
    best: number;
  };
  weekly: {
    completed: number;
    total: number;
    percentage: number;
  };
  habits: Array<{
    id: string;
    title: string;
    color: string;
    icon: string;
    currentStreak: number;
    longestStreak: number;
    completedToday: boolean;
  }>;
}

export interface DailyStats {
  date: string;
  completed: number;
  total: number;
  percentage: number;
}

export interface HeatmapData {
  date: string;
  count: number;
  level: number;
}

export interface WeeklyStats {
  week: string;
  startDate: string;
  endDate: string;
  completed: number;
  total: number;
  percentage: number;
}

export interface MonthlyStats {
  month: string;
  year: number;
  completed: number;
  total: number;
  percentage: number;
}

export interface HabitAnalytics {
  habit: {
    id: string;
    title: string;
    color: string;
    icon: string;
    currentStreak: number;
    longestStreak: number;
    startDate: string;
  };
  stats: {
    totalCompletions: number;
    totalTrackedDays: number;
    completionRate: number;
    currentStreak: number;
    longestStreak: number;
  };
  streaksHistory: Array<{
    date: string;
    streak: number;
  }>;
}
