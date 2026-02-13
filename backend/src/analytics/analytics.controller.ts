import { Controller, Get, Query, Param, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { AnalyticsService } from './analytics.service';
import { AnalyticsQueryDto, ExportQueryDto } from './dto/analytics.dto';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('analytics')
@UseGuards(JwtAuthGuard)
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  /**
   * Get dashboard statistics
   * GET /api/v1/analytics/dashboard
   */
  @Get('dashboard')
  async getDashboard(@CurrentUser('id') userId: string) {
    return this.analyticsService.getDashboardStats(userId);
  }

  /**
   * Get weekly progress (daily breakdown)
   * GET /api/v1/analytics/weekly
   */
  @Get('weekly')
  async getWeeklyProgress(
    @CurrentUser('id') userId: string,
    @Query() query: AnalyticsQueryDto,
  ) {
    return this.analyticsService.getWeeklyProgress(
      userId,
      query.startDate,
      query.endDate,
    );
  }

  /**
   * Get monthly progress (daily breakdown)
   * GET /api/v1/analytics/monthly
   */
  @Get('monthly')
  async getMonthlyProgress(
    @CurrentUser('id') userId: string,
    @Query('year') year?: number,
    @Query('month') month?: number,
  ) {
    return this.analyticsService.getMonthlyProgress(userId, year, month);
  }

  /**
   * Get heatmap data for GitHub-style calendar
   * GET /api/v1/analytics/heatmap
   */
  @Get('heatmap')
  async getHeatmap(
    @CurrentUser('id') userId: string,
    @Query('months') months?: number,
  ) {
    return this.analyticsService.getHeatmapData(userId, months || 12);
  }

  /**
   * Get weekly comparison (last 8 weeks)
   * GET /api/v1/analytics/weekly-comparison
   */
  @Get('weekly-comparison')
  async getWeeklyComparison(@CurrentUser('id') userId: string) {
    return this.analyticsService.getWeeklyComparison(userId);
  }

  /**
   * Get monthly comparison (last 12 months)
   * GET /api/v1/analytics/monthly-comparison
   */
  @Get('monthly-comparison')
  async getMonthlyComparison(@CurrentUser('id') userId: string) {
    return this.analyticsService.getMonthlyComparison(userId);
  }

  /**
   * Get analytics for a specific habit
   * GET /api/v1/analytics/habits/:id
   */
  @Get('habits/:id')
  async getHabitAnalytics(
    @CurrentUser('id') userId: string,
    @Param('id') habitId: string,
  ) {
    return this.analyticsService.getHabitAnalytics(userId, habitId);
  }

  /**
   * Export habit data
   * GET /api/v1/analytics/export
   */
  @Get('export')
  async exportData(
    @CurrentUser('id') userId: string,
    @Query() query: ExportQueryDto,
    @Res() res: Response,
  ) {
    const data = await this.analyticsService.exportData(
      userId,
      query.startDate,
      query.endDate,
      query.format || 'json',
    );

    if (query.format === 'csv') {
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=habits-export.csv');
      return res.send(data);
    }

    return res.json(data);
  }
}
