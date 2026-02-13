import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date): string {
  const d = new Date(date);
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateShort(date: string | Date): string {
  const d = new Date(date);
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatDateISO(date: Date): string {
  return date.toISOString().split('T')[0];
}

export function getDayOfWeek(date: Date): number {
  return date.getDay();
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

export function getWeekDays(): string[] {
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
}

export function getMonthName(month: number): string {
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  return months[month];
}

export function isToday(date: string | Date): boolean {
  const d = new Date(date);
  const today = new Date();
  return (
    d.getDate() === today.getDate() &&
    d.getMonth() === today.getMonth() &&
    d.getFullYear() === today.getFullYear()
  );
}

export function isFutureDate(date: string | Date): boolean {
  const d = new Date(date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  d.setHours(0, 0, 0, 0);
  return d > today;
}

export function getStreakEmoji(streak: number): string {
  if (streak === 0) return '😴';
  if (streak < 3) return '🌱';
  if (streak < 7) return '🌿';
  if (streak < 14) return '🌳';
  if (streak < 30) return '🔥';
  if (streak < 60) return '💪';
  if (streak < 100) return '⭐';
  return '🏆';
}

export function getCompletionColor(percentage: number): string {
  if (percentage === 0) return 'bg-gray-200 dark:bg-gray-700';
  if (percentage < 25) return 'bg-red-400';
  if (percentage < 50) return 'bg-orange-400';
  if (percentage < 75) return 'bg-yellow-400';
  if (percentage < 100) return 'bg-lime-400';
  return 'bg-green-500';
}

export function getHeatmapColor(level: number, isDark: boolean = false): string {
  const lightColors = [
    'bg-gray-100',
    'bg-green-200',
    'bg-green-300',
    'bg-green-400',
    'bg-green-500',
  ];
  const darkColors = [
    'bg-gray-800',
    'bg-green-900',
    'bg-green-700',
    'bg-green-500',
    'bg-green-400',
  ];
  return isDark ? darkColors[level] : lightColors[level];
}

export const habitColors = [
  '#ef4444', // red
  '#f97316', // orange
  '#f59e0b', // amber
  '#84cc16', // lime
  '#22c55e', // green
  '#14b8a6', // teal
  '#06b6d4', // cyan
  '#3b82f6', // blue
  '#6366f1', // indigo
  '#8b5cf6', // violet
  '#a855f7', // purple
  '#ec4899', // pink
];

export const habitIcons = [
  'check',
  'star',
  'heart',
  'zap',
  'target',
  'trophy',
  'flame',
  'book',
  'dumbbell',
  'coffee',
  'moon',
  'sun',
  'droplet',
  'music',
  'pen',
  'code',
];
