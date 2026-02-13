'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Archive, Filter } from 'lucide-react';
import { DashboardLayout } from '@/components/layout';
import { Button, Card, CardContent, CardHeader } from '@/components/ui';
import { HabitList, HabitForm } from '@/components/habits';
import { useHabitsStore } from '@/stores/habitsStore';
import { Habit } from '@/types';
import { cn } from '@/lib/utils';

type FilterType = 'active' | 'archived' | 'all';

export default function HabitsPage() {
  const { habits, fetchHabits, isLoading } = useHabitsStore();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [filter, setFilter] = useState<FilterType>('active');

  useEffect(() => {
    fetchHabits(true); // Include archived
  }, [fetchHabits]);

  const handleEdit = (habit: Habit) => {
    setEditingHabit(habit);
    setIsFormOpen(true);
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingHabit(null);
  };

  const filteredHabits = habits.filter((habit) => {
    if (filter === 'active') return !habit.isArchived;
    if (filter === 'archived') return habit.isArchived;
    return true;
  });

  const activeCount = habits.filter((h) => !h.isArchived).length;
  const archivedCount = habits.filter((h) => h.isArchived).length;

  const filters: { value: FilterType; label: string; count: number }[] = [
    { value: 'active', label: 'Active', count: activeCount },
    { value: 'archived', label: 'Archived', count: archivedCount },
    { value: 'all', label: 'All', count: habits.length },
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
              My Habits
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-gray-600 dark:text-gray-400 mt-1"
            >
              Manage and organize all your habits
            </motion.p>
          </div>
          <Button
            onClick={() => setIsFormOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
          >
            New Habit
          </Button>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {filters.map((f) => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className={cn(
                'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors',
                filter === f.value
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700'
              )}
            >
              {f.value === 'archived' && <Archive className="w-4 h-4" />}
              {f.label}
              <span
                className={cn(
                  'px-2 py-0.5 rounded-full text-xs',
                  filter === f.value
                    ? 'bg-white/20'
                    : 'bg-gray-200 dark:bg-gray-700'
                )}
              >
                {f.count}
              </span>
            </button>
          ))}
        </div>

        {/* Habits List */}
        <Card>
          <CardContent className="p-6">
            <HabitList
              habits={filteredHabits}
              onEdit={handleEdit}
              onCreateNew={() => setIsFormOpen(true)}
              emptyTitle={
                filter === 'archived'
                  ? 'No archived habits'
                  : 'No habits yet'
              }
              emptyDescription={
                filter === 'archived'
                  ? 'Archived habits will appear here'
                  : 'Create your first habit to start building better routines!'
              }
            />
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
