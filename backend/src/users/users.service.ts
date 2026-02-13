import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        timezone: true,
        avatarUrl: true,
        isActive: true,
        emailVerified: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async update(id: string, updateUserDto: UpdateUserDto) {
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.prisma.user.update({
      where: { id },
      data: updateUserDto,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        timezone: true,
        avatarUrl: true,
        isActive: true,
        emailVerified: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  async deactivate(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    await this.prisma.user.update({
      where: { id },
      data: { isActive: false },
    });

    // Delete all refresh tokens
    await this.prisma.refreshToken.deleteMany({
      where: { userId: id },
    });
  }

  async getStats(userId: string) {
    const [totalHabits, activeHabits, archivedHabits, totalCompletions] = await Promise.all([
      this.prisma.habit.count({
        where: { userId },
      }),
      this.prisma.habit.count({
        where: { userId, isArchived: false },
      }),
      this.prisma.habit.count({
        where: { userId, isArchived: true },
      }),
      this.prisma.habitLog.count({
        where: {
          habit: { userId },
          completed: true,
        },
      }),
    ]);

    // Get longest streak across all habits
    const longestStreakHabit = await this.prisma.habit.findFirst({
      where: { userId },
      orderBy: { longestStreak: 'desc' },
      select: { longestStreak: true },
    });

    return {
      totalHabits,
      activeHabits,
      archivedHabits,
      totalCompletions,
      longestStreakEver: longestStreakHabit?.longestStreak || 0,
    };
  }
}
