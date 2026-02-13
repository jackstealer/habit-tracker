'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Calendar } from 'lucide-react';
import { DashboardLayout } from '@/components/layout';
import { Button, Card, CardContent, CardHeader, ProgressBar } from '@/components/ui';
import { HabitList, HabitForm } from '@/components/habits';
import { StatCards, WeeklyChart, HeatmapCalendar } from '@/components/analytics';
import { useHabitsStore } from '@/stores/habitsStore';
import { useAuthStore } from '@/stores/authStore';
import { analyticsApi } from '@/lib/api';
import { DashboardStats, DailyStats, HeatmapData, Habit } from '@/types';
import { formatDate } from '@/lib/utils';

export default function DashboardPage() {
  const { user } = useAuthStore();
  const { todayHabits, fetchTodayHabits } = useHabitsStore();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null);
  const [weeklyData, setWeeklyData] = useState<DailyStats[]>([]);
  const [heatmapData, setHeatmapData] = useState<HeatmapData[]>([]);
  const [, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, weeklyRes, heatmapRes] = await Promise.all([
          analyticsApi.getDashboard(),
          analyticsApi.getWeekly(),
          analyticsApi.getHeatmap(6),
        ]);

        setDashboardStats(statsRes.data);
        setWeeklyData(weeklyRes.data);
        setHeatmapData(heatmapRes.data);
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
    fetchTodayHabits();
  }, [fetchTodayHabits]);

  const handleEdit = (habit: Habit) => {
    setEditingHabit(habit);
    setIsFormOpen(true);
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingHabit(null);
  };

  const today = new Date();
  const greeting = () => {
    const hour = today.getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const completedToday = todayHabits.filter((h) => h.completedToday).length;
  const totalToday = todayHabits.length;
  const todayProgress = totalToday > 0 ? (completedToday / totalToday) * 100 : 0;

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <motion.h1
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white"
            >
              {greeting()}, {user?.firstName}! 👋
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-gray-600 dark:text-gray-400 mt-1 flex items-center gap-2"
            >
              <Calendar className="w-4 h-4" />
              {formatDate(today)}
            </motion.p>
          </div>
          <Button
            onClick={() => setIsFormOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            New Habit
          </Button>
        </div>

        {/* Stats Cards */}
        {dashboardStats && <StatCards stats={dashboardStats} />}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Today's Habits */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                      Today's Habits
                    </h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {completedToday} of {totalToday} completed
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-2xl font-bold text-gray-900 dark:text-white">
                      {Math.round(todayProgress)}%
                    </span>
                  </div>
                </div>
                <ProgressBar value={todayProgress} className="mt-3" />
              </CardHeader>
              <CardContent>
                <HabitList
                  habits={todayHabits}
                  onEdit={handleEdit}
                  onCreateNew={() => setIsFormOpen(true)}
                  emptyTitle="No habits for today"
                  emptyDescription="Create a habit to get started on your journey!"
                />
              </CardContent>
            </Card>
          </div>

          {/* Weekly Progress Chart */}
          <div className="lg:col-span-1">
            <Card className="h-full">
              <CardHeader>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                  This Week
                </h2>
              </CardHeader>
              <CardContent>
                {weeklyData.length > 0 ? (
                  <WeeklyChart data={weeklyData} type="bar" />
                ) : (
                  <div className="h-48 flex items-center justify-center text-gray-500">
                    No data yet
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Activity Heatmap */}
        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Activity Overview
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Your habit completion history
            </p>
          </CardHeader>
          <CardContent>
            {heatmapData.length > 0 ? (
              <HeatmapCalendar data={heatmapData} />
            ) : (
              <div className="h-32 flex items-center justify-center text-gray-500">
                Complete some habits to see your activity!
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Habit Form Modal */}
      <HabitForm
        isOpen={isFormOpen}
        onClose={handleCloseForm}
        habit={editingHabit}
      />
    </DashboardLayout>
  );
}
