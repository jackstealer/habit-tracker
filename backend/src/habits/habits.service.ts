import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateHabitDto, UpdateHabitDto, ToggleHabitDto } from './dto/habit.dto';

@Injectable()
export class HabitsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, createHabitDto: CreateHabitDto) {
    const { startDate, customDays, ...rest } = createHabitDto;

    return this.prisma.habit.create({
      data: {
        ...rest,
        userId,
        startDate: startDate ? new Date(startDate) : new Date(),
        customDays: customDays ? customDays.join(',') : '',
      },
      include: {
        logs: {
          orderBy: { date: 'desc' },
          take: 30,
        },
      },
    });
  }

  async findAll(userId: string, includeArchived = false) {
    const habits = await this.prisma.habit.findMany({
      where: {
        userId,
        isArchived: includeArchived ? undefined : false,
      },
      include: {
        logs: {
          orderBy: { date: 'desc' },
          take: 30,
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return habits.map(habit => this.enrichHabitWithStats({
      ...habit,
      customDays: habit.customDays ? habit.customDays.split(',').filter(Boolean).map(Number) : [],
    }));
  }

  async findOne(userId: string, habitId: string) {
    const habit = await this.prisma.habit.findFirst({
      where: { id: habitId, userId },
      include: {
        logs: {
          orderBy: { date: 'desc' },
          take: 90, // Last 90 days
        },
      },
    });

    if (!habit) {
      throw new NotFoundException('Habit not found');
    }

    return this.enrichHabitWithStats({
      ...habit,
      customDays: habit.customDays ? habit.customDays.split(',').filter(Boolean).map(Number) : [],
    });
  }

  async update(userId: string, habitId: string, updateHabitDto: UpdateHabitDto) {
    const habit = await this.prisma.habit.findFirst({
      where: { id: habitId, userId },
    });

    if (!habit) {
      throw new NotFoundException('Habit not found');
    }

    const { customDays, ...rest } = updateHabitDto;
    const updateData: any = { ...rest };
    if (customDays !== undefined) {
      updateData.customDays = customDays.join(',');
    }

    return this.prisma.habit.update({
      where: { id: habitId },
      data: updateData,
      include: {
        logs: {
          orderBy: { date: 'desc' },
          take: 30,
        },
      },
    });
  }

  async archive(userId: string, habitId: string) {
    const habit = await this.prisma.habit.findFirst({
      where: { id: habitId, userId },
    });

    if (!habit) {
      throw new NotFoundException('Habit not found');
    }

    return this.prisma.habit.update({
      where: { id: habitId },
      data: { isArchived: true },
    });
  }

  async unarchive(userId: string, habitId: string) {
    const habit = await this.prisma.habit.findFirst({
      where: { id: habitId, userId },
    });

    if (!habit) {
      throw new NotFoundException('Habit not found');
    }

    return this.prisma.habit.update({
      where: { id: habitId },
      data: { isArchived: false },
    });
  }

  async delete(userId: string, habitId: string) {
    const habit = await this.prisma.habit.findFirst({
      where: { id: habitId, userId },
    });

    if (!habit) {
      throw new NotFoundException('Habit not found');
    }

    await this.prisma.habit.delete({
      where: { id: habitId },
    });
  }

  async toggleCompletion(userId: string, habitId: string, toggleDto: ToggleHabitDto) {
    const habit = await this.prisma.habit.findFirst({
      where: { id: habitId, userId },
    });

    if (!habit) {
      throw new NotFoundException('Habit not found');
    }

    const date = new Date(toggleDto.date);
    date.setHours(0, 0, 0, 0);

    // Check if the date is valid (not in the future, not before habit start date)
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (date > today) {
      throw new BadRequestException('Cannot track habits for future dates');
    }

    const startDate = new Date(habit.startDate);
    startDate.setHours(0, 0, 0, 0);

    if (date < startDate) {
      throw new BadRequestException('Cannot track habits before the start date');
    }

    // Find existing log for this date
    const existingLog = await this.prisma.habitLog.findUnique({
      where: {
        habitId_date: {
          habitId,
          date,
        },
      },
    });

    let log;
    if (existingLog) {
      // Toggle completion
      log = await this.prisma.habitLog.update({
        where: { id: existingLog.id },
        data: {
          completed: !existingLog.completed,
          count: !existingLog.completed ? 1 : 0,
          notes: toggleDto.notes,
        },
      });
    } else {
      // Create new log
      log = await this.prisma.habitLog.create({
        data: {
          habitId,
          date,
          completed: true,
          count: 1,
          notes: toggleDto.notes,
        },
      });
    }

    // Update streaks
    await this.updateStreaks(habitId);

    return log;
  }

  async getLogsForDateRange(userId: string, habitId: string, startDate: string, endDate: string) {
    const habit = await this.prisma.habit.findFirst({
      where: { id: habitId, userId },
    });

    if (!habit) {
      throw new NotFoundException('Habit not found');
    }

    return this.prisma.habitLog.findMany({
      where: {
        habitId,
        date: {
          gte: new Date(startDate),
          lte: new Date(endDate),
        },
      },
      orderBy: { date: 'asc' },
    });
  }

  async getTodayHabits(userId: string, timezone: string = 'UTC') {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dayOfWeek = today.getDay();

    const habits = await this.prisma.habit.findMany({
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
      orderBy: { createdAt: 'asc' },
    });

    // Filter habits based on frequency (since SQLite doesn't support array operations)
    const filteredHabits = habits.filter(habit => {
      if (habit.frequency === 'DAILY') return true;
      if (habit.frequency === 'WEEKLY') return true;
      if (habit.frequency === 'CUSTOM') {
        const customDays = habit.customDays ? habit.customDays.split(',').map(Number) : [];
        return customDays.includes(dayOfWeek);
      }
      return false;
    });

    return filteredHabits.map(habit => ({
      ...habit,
      customDays: habit.customDays ? habit.customDays.split(',').map(Number) : [],
      completedToday: habit.logs.length > 0 && habit.logs[0].completed,
      todayLog: habit.logs[0] || null,
    }));
  }

  private async updateStreaks(habitId: string) {
    const habit = await this.prisma.habit.findUnique({
      where: { id: habitId },
      include: {
        logs: {
          where: { completed: true },
          orderBy: { date: 'desc' },
        },
      },
    });

    if (!habit) return;

    // Calculate current streak
    let currentStreak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const sortedLogs = habit.logs.map(log => {
      const date = new Date(log.date);
      date.setHours(0, 0, 0, 0);
      return date;
    });

    if (sortedLogs.length > 0) {
      let checkDate = new Date(today);

      // Check if today is completed, if not, start from yesterday
      const todayCompleted = sortedLogs.some(d => d.getTime() === today.getTime());
      if (!todayCompleted) {
        checkDate.setDate(checkDate.getDate() - 1);
      }

      for (let i = 0; i < sortedLogs.length; i++) {
        const logDate = sortedLogs[i];

        // For daily habits, check consecutive days
        if (habit.frequency === 'DAILY') {
          if (logDate.getTime() === checkDate.getTime()) {
            currentStreak++;
            checkDate.setDate(checkDate.getDate() - 1);
          } else if (logDate.getTime() < checkDate.getTime()) {
            break;
          }
        } else if (habit.frequency === 'WEEKLY') {
          // For weekly habits, check if completed within the week
          const weekStart = new Date(checkDate);
          weekStart.setDate(weekStart.getDate() - weekStart.getDay());
          const weekEnd = new Date(weekStart);
          weekEnd.setDate(weekEnd.getDate() + 6);

          if (logDate >= weekStart && logDate <= weekEnd) {
            currentStreak++;
            checkDate.setDate(checkDate.getDate() - 7);
          } else {
            break;
          }
        } else if (habit.frequency === 'CUSTOM') {
          // For custom habits, check custom days
          const customDaysArray = habit.customDays ? habit.customDays.split(',').filter(Boolean).map(Number) : [];
          const dayOfWeek = checkDate.getDay();
          if (customDaysArray.includes(dayOfWeek)) {
            if (logDate.getTime() === checkDate.getTime()) {
              currentStreak++;
            } else {
              break;
            }
          }
          checkDate.setDate(checkDate.getDate() - 1);
        }
      }
    }

    // Update longest streak if current is higher
    const longestStreak = Math.max(currentStreak, habit.longestStreak);
    const lastCompletedAt = sortedLogs.length > 0 ? sortedLogs[0] : null;

    await this.prisma.habit.update({
      where: { id: habitId },
      data: {
        currentStreak,
        longestStreak,
        lastCompletedAt,
      },
    });
  }

  private enrichHabitWithStats(habit: any) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const logs = habit.logs || [];
    const completedDays = logs.filter((log: any) => log.completed).length;
    const totalDays = logs.length;
    const completionRate = totalDays > 0 ? (completedDays / totalDays) * 100 : 0;

    // Check if completed today
    const todayLog = logs.find((log: any) => {
      const logDate = new Date(log.date);
      logDate.setHours(0, 0, 0, 0);
      return logDate.getTime() === today.getTime();
    });

    return {
      ...habit,
      completedToday: todayLog?.completed || false,
      completionRate: Math.round(completionRate),
      totalCompletions: completedDays,
    };
  }
}
