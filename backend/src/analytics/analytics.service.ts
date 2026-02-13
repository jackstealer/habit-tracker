import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface DailyStats {
  date: string;
  completed: number;
  total: number;
  percentage: number;
}

export interface HeatmapData {
  date: string;
  count: number;
  level: number; // 0-4 for intensity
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

@Injectable()
export class AnalyticsService {
  constructor(private prisma: PrismaService) {}

  async getDashboardStats(userId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dayOfWeek = today.getDay();

    // Get all active habits
    const allHabits = await this.prisma.habit.findMany({
      where: {
        userId,
        isArchived: false,
        startDate: { lte: today },
      },
      include: {
        logs: {
          where: { date: today },
          take: 1,
        },
      },
    });

    // Filter habits for today (since SQLite doesn't support array operations)
    const activeHabits = allHabits.filter(h => {
      if (h.frequency === 'DAILY') return true;
      if (h.frequency === 'WEEKLY') return true;
      if (h.frequency === 'CUSTOM') {
        const customDays = h.customDays ? h.customDays.split(',').filter(Boolean).map(Number) : [];
        return customDays.includes(dayOfWeek);
      }
      return false;
    });

    const totalHabitsToday = activeHabits.length;
    const completedToday = activeHabits.filter(
      (h) => h.logs.length > 0 && h.logs[0].completed,
    ).length;

    // Calculate current streaks
    const totalCurrentStreak = activeHabits.reduce(
      (sum, h) => sum + h.currentStreak,
      0,
    );
    const avgCurrentStreak = activeHabits.length > 0
      ? Math.round(totalCurrentStreak / activeHabits.length)
      : 0;

    // Get best streak
    const bestStreak = Math.max(...activeHabits.map((h) => h.longestStreak), 0);

    // Calculate weekly completion rate
    const weekStart = new Date(today);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());

    const weeklyLogs = await this.prisma.habitLog.findMany({
      where: {
        habit: { userId, isArchived: false },
        date: { gte: weekStart, lte: today },
      },
    });

    const weeklyCompleted = weeklyLogs.filter((l) => l.completed).length;
    const weeklyTotal = weeklyLogs.length;
    const weeklyRate = weeklyTotal > 0 ? Math.round((weeklyCompleted / weeklyTotal) * 100) : 0;

    return {
      today: {
        total: totalHabitsToday,
        completed: completedToday,
        percentage: totalHabitsToday > 0
          ? Math.round((completedToday / totalHabitsToday) * 100)
          : 0,
      },
      streaks: {
        average: avgCurrentStreak,
        best: bestStreak,
      },
      weekly: {
        completed: weeklyCompleted,
        total: weeklyTotal,
        percentage: weeklyRate,
      },
      habits: activeHabits.map((h) => ({
        id: h.id,
        title: h.title,
        color: h.color,
        icon: h.icon,
        currentStreak: h.currentStreak,
        longestStreak: h.longestStreak,
        completedToday: h.logs.length > 0 && h.logs[0].completed,
      })),
    };
  }

  async getWeeklyProgress(userId: string, startDate?: string, endDate?: string): Promise<DailyStats[]> {
    const end = endDate ? new Date(endDate) : new Date();
    end.setHours(23, 59, 59, 999);

    const start = startDate ? new Date(startDate) : new Date(end);
    if (!startDate) {
      start.setDate(start.getDate() - 6); // Last 7 days
    }
    start.setHours(0, 0, 0, 0);

    const habits = await this.prisma.habit.findMany({
      where: {
        userId,
        isArchived: false,
        startDate: { lte: end },
      },
    });

    const logs = await this.prisma.habitLog.findMany({
      where: {
        habit: { userId, isArchived: false },
        date: { gte: start, lte: end },
      },
      include: {
        habit: true,
      },
    });

    const dailyStats: DailyStats[] = [];
    const currentDate = new Date(start);

    while (currentDate <= end) {
      const dateStr = currentDate.toISOString().split('T')[0];
      const dayOfWeek = currentDate.getDay();

      // Count habits scheduled for this day
      const scheduledHabits = habits.filter((h) => {
        const habitStart = new Date(h.startDate);
        habitStart.setHours(0, 0, 0, 0);
        if (currentDate < habitStart) return false;

        if (h.frequency === 'DAILY') return true;
        if (h.frequency === 'WEEKLY') return true;
        if (h.frequency === 'CUSTOM') {
          const customDays = h.customDays ? h.customDays.split(',').filter(Boolean).map(Number) : [];
          return customDays.includes(dayOfWeek);
        }
        return false;
      });

      const dayLogs = logs.filter((l) => {
        const logDate = new Date(l.date).toISOString().split('T')[0];
        return logDate === dateStr;
      });

      const completed = dayLogs.filter((l) => l.completed).length;
      const total = scheduledHabits.length;

      dailyStats.push({
        date: dateStr,
        completed,
        total,
        percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
      });

      currentDate.setDate(currentDate.getDate() + 1);
    }

    return dailyStats;
  }

  async getMonthlyProgress(userId: string, year?: number, month?: number): Promise<DailyStats[]> {
    const now = new Date();
    const targetYear = year || now.getFullYear();
    const targetMonth = month !== undefined ? month : now.getMonth();

    const start = new Date(targetYear, targetMonth, 1);
    const end = new Date(targetYear, targetMonth + 1, 0);
    end.setHours(23, 59, 59, 999);

    return this.getWeeklyProgress(
      userId,
      start.toISOString(),
      end.toISOString(),
    );
  }

  async getHeatmapData(userId: string, months: number = 12): Promise<HeatmapData[]> {
    const end = new Date();
    end.setHours(23, 59, 59, 999);

    const start = new Date();
    start.setMonth(start.getMonth() - months);
    start.setHours(0, 0, 0, 0);

    const logs = await this.prisma.habitLog.findMany({
      where: {
        habit: { userId, isArchived: false },
        date: { gte: start, lte: end },
        completed: true,
      },
    });

    // Group by date
    const dateMap = new Map<string, number>();
    logs.forEach((log) => {
      const dateStr = new Date(log.date).toISOString().split('T')[0];
      dateMap.set(dateStr, (dateMap.get(dateStr) || 0) + 1);
    });

    // Calculate max for level calculation
    const maxCount = Math.max(...dateMap.values(), 1);

    const heatmapData: HeatmapData[] = [];
    const currentDate = new Date(start);

    while (currentDate <= end) {
      const dateStr = currentDate.toISOString().split('T')[0];
      const count = dateMap.get(dateStr) || 0;
      const level = Math.min(Math.ceil((count / maxCount) * 4), 4);

      heatmapData.push({
        date: dateStr,
        count,
        level: count > 0 ? level : 0,
      });

      currentDate.setDate(currentDate.getDate() + 1);
    }

    return heatmapData;
  }

  async getHabitAnalytics(userId: string, habitId: string) {
    const habit = await this.prisma.habit.findFirst({
      where: { id: habitId, userId },
      include: {
        logs: {
          orderBy: { date: 'desc' },
        },
      },
    });

    if (!habit) {
      throw new Error('Habit not found');
    }

    const completedLogs = habit.logs.filter((l) => l.completed);
    const totalLogs = habit.logs.length;
    const completionRate = totalLogs > 0
      ? Math.round((completedLogs.length / totalLogs) * 100)
      : 0;

    // Calculate streaks history
    const streaksHistory: { date: string; streak: number }[] = [];
    let currentStreak = 0;
    let lastDate: Date | null = null;

    const sortedLogs = [...habit.logs].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
    );

    sortedLogs.forEach((log) => {
      if (log.completed) {
        if (lastDate) {
          const dayDiff = Math.floor(
            (new Date(log.date).getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24),
          );
          if (dayDiff === 1) {
            currentStreak++;
          } else {
            currentStreak = 1;
          }
        } else {
          currentStreak = 1;
        }
        lastDate = new Date(log.date);
        streaksHistory.push({
          date: new Date(log.date).toISOString().split('T')[0],
          streak: currentStreak,
        });
      }
    });

    return {
      habit: {
        id: habit.id,
        title: habit.title,
        color: habit.color,
        icon: habit.icon,
        currentStreak: habit.currentStreak,
        longestStreak: habit.longestStreak,
        startDate: habit.startDate,
      },
      stats: {
        totalCompletions: completedLogs.length,
        totalTrackedDays: totalLogs,
        completionRate,
        currentStreak: habit.currentStreak,
        longestStreak: habit.longestStreak,
      },
      streaksHistory: streaksHistory.slice(-30), // Last 30 entries
    };
  }

  async getWeeklyComparison(userId: string): Promise<WeeklyStats[]> {
    const weeks: WeeklyStats[] = [];
    const today = new Date();

    for (let i = 0; i < 8; i++) {
      const weekEnd = new Date(today);
      weekEnd.setDate(today.getDate() - (i * 7));
      weekEnd.setHours(23, 59, 59, 999);

      const weekStart = new Date(weekEnd);
      weekStart.setDate(weekEnd.getDate() - 6);
      weekStart.setHours(0, 0, 0, 0);

      const logs = await this.prisma.habitLog.findMany({
        where: {
          habit: { userId, isArchived: false },
          date: { gte: weekStart, lte: weekEnd },
        },
      });

      const completed = logs.filter((l) => l.completed).length;
      const total = logs.length;

      weeks.push({
        week: `Week ${8 - i}`,
        startDate: weekStart.toISOString().split('T')[0],
        endDate: weekEnd.toISOString().split('T')[0],
        completed,
        total,
        percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
      });
    }

    return weeks.reverse();
  }

  async getMonthlyComparison(userId: string): Promise<MonthlyStats[]> {
    const months: MonthlyStats[] = [];
    const today = new Date();

    for (let i = 0; i < 12; i++) {
      const monthStart = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const monthEnd = new Date(today.getFullYear(), today.getMonth() - i + 1, 0);
      monthEnd.setHours(23, 59, 59, 999);

      const logs = await this.prisma.habitLog.findMany({
        where: {
          habit: { userId, isArchived: false },
          date: { gte: monthStart, lte: monthEnd },
        },
      });

      const completed = logs.filter((l) => l.completed).length;
      const total = logs.length;

      const monthNames = [
        'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
        'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
      ];

      months.push({
        month: monthNames[monthStart.getMonth()],
        year: monthStart.getFullYear(),
        completed,
        total,
        percentage: total > 0 ? Math.round((completed / total) * 100) : 0,
      });
    }

    return months.reverse();
  }

  async exportData(userId: string, startDate?: string, endDate?: string, format: 'csv' | 'json' = 'json') {
    const start = startDate ? new Date(startDate) : new Date(0);
    const end = endDate ? new Date(endDate) : new Date();

    const habits = await this.prisma.habit.findMany({
      where: { userId },
      include: {
        logs: {
          where: {
            date: { gte: start, lte: end },
          },
          orderBy: { date: 'asc' },
        },
      },
    });

    if (format === 'json') {
      return habits;
    }

    // Generate CSV
    const rows: string[] = ['Habit,Date,Completed,Notes'];

    habits.forEach((habit) => {
      habit.logs.forEach((log) => {
        const date = new Date(log.date).toISOString().split('T')[0];
        const notes = log.notes ? `"${log.notes.replace(/"/g, '""')}"` : '';
        rows.push(`"${habit.title}",${date},${log.completed},${notes}`);
      });
    });

    return rows.join('\n');
  }
}
