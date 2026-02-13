'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Download, BarChart3, TrendingUp, Calendar } from 'lucide-react';
import { DashboardLayout } from '@/components/layout';
import { Button, Card, CardContent, CardHeader, Spinner } from '@/components/ui';
import { HeatmapCalendar, WeeklyChart, MonthlyChart } from '@/components/analytics';
import { analyticsApi } from '@/lib/api';
import { DailyStats, HeatmapData, MonthlyStats, WeeklyStats } from '@/types';
import { cn } from '@/lib/utils';
import toast from 'react-hot-toast';

type ChartType = 'bar' | 'line' | 'area';

export default function AnalyticsPage() {
  const [weeklyData, setWeeklyData] = useState<DailyStats[]>([]);
  const [monthlyData, setMonthlyData] = useState<DailyStats[]>([]);
  const [heatmapData, setHeatmapData] = useState<HeatmapData[]>([]);
  const [weeklyComparison, setWeeklyComparison] = useState<WeeklyStats[]>([]);
  const [monthlyComparison, setMonthlyComparison] = useState<MonthlyStats[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [chartType, setChartType] = useState<ChartType>('bar');
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [weekly, monthly, heatmap, weekComp, monthComp] = await Promise.all([
          analyticsApi.getWeekly(),
          analyticsApi.getMonthly(),
          analyticsApi.getHeatmap(12),
          analyticsApi.getWeeklyComparison(),
          analyticsApi.getMonthlyComparison(),
        ]);

        setWeeklyData(weekly.data);
        setMonthlyData(monthly.data);
        setHeatmapData(heatmap.data);
        setWeeklyComparison(weekComp.data);
        setMonthlyComparison(monthComp.data);
      } catch (error) {
        console.error('Failed to fetch analytics:', error);
        toast.error('Failed to load analytics data');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleExport = async (format: 'csv' | 'json') => {
    setIsExporting(true);
    try {
      const response = await analyticsApi.exportData(format);

      if (format === 'csv') {
        const blob = new Blob([response.data], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `habits-export-${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
      } else {
        const blob = new Blob([JSON.stringify(response.data, null, 2)], { type: 'application/json' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `habits-export-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        window.URL.revokeObjectURL(url);
      }

      toast.success(`Data exported as ${format.toUpperCase()}`);
    } catch (error) {
      toast.error('Failed to export data');
    } finally {
      setIsExporting(false);
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <Spinner size="lg" />
        </div>
      </DashboardLayout>
    );
  }

  const chartTypes: { value: ChartType; label: string }[] = [
    { value: 'bar', label: 'Bar' },
    { value: 'line', label: 'Line' },
    { value: 'area', label: 'Area' },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <motion.h1
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white"
            >
              Analytics
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-gray-600 dark:text-gray-400 mt-1"
            >
              Track your progress and insights
            </motion.p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => handleExport('csv')}
              isLoading={isExporting}
              leftIcon={<Download className="w-4 h-4" />}
            >
              Export CSV
            </Button>
            <Button
              variant="outline"
              onClick={() => handleExport('json')}
              isLoading={isExporting}
              leftIcon={<Download className="w-4 h-4" />}
            >
              Export JSON
            </Button>
          </div>
        </div>

        {/* Activity Heatmap */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary-600" />
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Activity Calendar
              </h2>
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Your habit completion over the past year
            </p>
          </CardHeader>
          <CardContent>
            <HeatmapCalendar data={heatmapData} />
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Weekly Progress */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-primary-600" />
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                    This Week
                  </h2>
                </div>
                <div className="flex gap-1">
                  {chartTypes.map((type) => (
                    <button
                      key={type.value}
                      onClick={() => setChartType(type.value)}
                      className={cn(
                        'px-3 py-1 rounded text-sm transition-colors',
                        chartType === type.value
                          ? 'bg-primary-600 text-white'
                          : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'
                      )}
                    >
                      {type.label}
                    </button>
                  ))}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <WeeklyChart data={weeklyData} type={chartType} />
            </CardContent>
          </Card>

          {/* Monthly Progress */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-green-600" />
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  This Month
                </h2>
              </div>
            </CardHeader>
            <CardContent>
              <WeeklyChart data={monthlyData} type="area" />
            </CardContent>
          </Card>
        </div>

        {/* Monthly Comparison */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-purple-600" />
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Monthly Trends
              </h2>
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Completion rate over the past 12 months
            </p>
          </CardHeader>
          <CardContent>
            <MonthlyChart data={monthlyComparison} />
          </CardContent>
        </Card>

        {/* Stats Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {weeklyComparison.length > 0 && (
            <>
              <Card>
                <CardContent className="p-5">
                  <p className="text-sm text-gray-500 dark:text-gray-400">This Week</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                    {weeklyComparison[weeklyComparison.length - 1]?.percentage || 0}%
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    completion rate
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Last Week</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                    {weeklyComparison[weeklyComparison.length - 2]?.percentage || 0}%
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    completion rate
                  </p>
                </CardContent>
              </Card>
            </>
          )}
          {monthlyComparison.length > 0 && (
            <>
              <Card>
                <CardContent className="p-5">
                  <p className="text-sm text-gray-500 dark:text-gray-400">This Month</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                    {monthlyComparison[monthlyComparison.length - 1]?.percentage || 0}%
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    completion rate
                  </p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <p className="text-sm text-gray-500 dark:text-gray-400">Best Month</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                    {Math.max(...monthlyComparison.map((m) => m.percentage))}%
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    highest rate
                  </p>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
