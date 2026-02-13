import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { HabitsService } from './habits.service';
import { CreateHabitDto, UpdateHabitDto, ToggleHabitDto, HabitQueryDto } from './dto/habit.dto';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('habits')
@UseGuards(JwtAuthGuard)
export class HabitsController {
  constructor(private readonly habitsService: HabitsService) {}

  /**
   * Create a new habit
   * POST /api/v1/habits
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(
    @CurrentUser('id') userId: string,
    @Body() createHabitDto: CreateHabitDto,
  ) {
    return this.habitsService.create(userId, createHabitDto);
  }

  /**
   * Get all habits for the current user
   * GET /api/v1/habits
   */
  @Get()
  async findAll(
    @CurrentUser('id') userId: string,
    @Query() query: HabitQueryDto,
  ) {
    return this.habitsService.findAll(userId, query.includeArchived);
  }

  /**
   * Get today's habits with completion status
   * GET /api/v1/habits/today
   */
  @Get('today')
  async getTodayHabits(@CurrentUser() user: any) {
    return this.habitsService.getTodayHabits(user.id, user.timezone);
  }

  /**
   * Get a specific habit by ID
   * GET /api/v1/habits/:id
   */
  @Get(':id')
  async findOne(
    @CurrentUser('id') userId: string,
    @Param('id') habitId: string,
  ) {
    return this.habitsService.findOne(userId, habitId);
  }

  /**
   * Update a habit
   * PATCH /api/v1/habits/:id
   */
  @Patch(':id')
  async update(
    @CurrentUser('id') userId: string,
    @Param('id') habitId: string,
    @Body() updateHabitDto: UpdateHabitDto,
  ) {
    return this.habitsService.update(userId, habitId, updateHabitDto);
  }

  /**
   * Archive a habit (soft delete)
   * POST /api/v1/habits/:id/archive
   */
  @Post(':id/archive')
  @HttpCode(HttpStatus.OK)
  async archive(
    @CurrentUser('id') userId: string,
    @Param('id') habitId: string,
  ) {
    return this.habitsService.archive(userId, habitId);
  }

  /**
   * Unarchive a habit
   * POST /api/v1/habits/:id/unarchive
   */
  @Post(':id/unarchive')
  @HttpCode(HttpStatus.OK)
  async unarchive(
    @CurrentUser('id') userId: string,
    @Param('id') habitId: string,
  ) {
    return this.habitsService.unarchive(userId, habitId);
  }

  /**
   * Delete a habit permanently
   * DELETE /api/v1/habits/:id
   */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(
    @CurrentUser('id') userId: string,
    @Param('id') habitId: string,
  ) {
    return this.habitsService.delete(userId, habitId);
  }

  /**
   * Toggle habit completion for a specific date
   * POST /api/v1/habits/:id/toggle
   */
  @Post(':id/toggle')
  @HttpCode(HttpStatus.OK)
  async toggleCompletion(
    @CurrentUser('id') userId: string,
    @Param('id') habitId: string,
    @Body() toggleDto: ToggleHabitDto,
  ) {
    return this.habitsService.toggleCompletion(userId, habitId, toggleDto);
  }

  /**
   * Get habit logs for a date range
   * GET /api/v1/habits/:id/logs
   */
  @Get(':id/logs')
  async getLogs(
    @CurrentUser('id') userId: string,
    @Param('id') habitId: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
  ) {
    return this.habitsService.getLogsForDateRange(userId, habitId, startDate, endDate);
  }
}
