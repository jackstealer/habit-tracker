'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Inbox } from 'lucide-react';
import { Habit } from '@/types';
import HabitCard from './HabitCard';
import { Button } from '@/components/ui';

interface HabitListProps {
  habits: Habit[];
  onEdit?: (habit: Habit) => void;
  onCreateNew?: () => void;
  showEmptyState?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
}

export default function HabitList({
  habits,
  onEdit,
  onCreateNew,
  showEmptyState = true,
  emptyTitle = 'No habits yet',
  emptyDescription = 'Create your first habit to start building better routines.',
}: HabitListProps) {
  if (habits.length === 0 && showEmptyState) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center justify-center py-16 px-4"
      >
        <div className="w-16 h-16 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mb-4">
          <Inbox className="w-8 h-8 text-gray-400" />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          {emptyTitle}
        </h3>
        <p className="text-gray-500 dark:text-gray-400 text-center max-w-sm mb-6">
          {emptyDescription}
        </p>
        {onCreateNew && (
          <Button onClick={onCreateNew} leftIcon={<Plus className="w-4 h-4" />}>
            Create Habit
          </Button>
        )}
      </motion.div>
    );
  }

  return (
    <div className="space-y-3">
      <AnimatePresence mode="popLayout">
        {habits.map((habit) => (
          <HabitCard key={habit.id} habit={habit} onEdit={onEdit} />
        ))}
      </AnimatePresence>
    </div>
  );
}
