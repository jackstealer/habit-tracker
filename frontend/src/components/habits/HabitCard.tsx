'use client';

import { motion } from 'framer-motion';
import { Check, Flame, MoreVertical, Archive, Trash2, Edit, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { Habit } from '@/types';
import { cn, formatDateISO, getStreakEmoji } from '@/lib/utils';
import { useHabitsStore } from '@/stores/habitsStore';
import toast from 'react-hot-toast';

interface HabitCardProps {
  habit: Habit;
  onEdit?: (habit: Habit) => void;
  showActions?: boolean;
}

export default function HabitCard({ habit, onEdit, showActions = true }: HabitCardProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { toggleHabit, archiveHabit, unarchiveHabit, deleteHabit } = useHabitsStore();

  const handleToggle = async () => {
    try {
      const today = formatDateISO(new Date());
      await toggleHabit(habit.id, today);
      if (!habit.completedToday) {
        toast.success('Great job! Keep it up! 🎉');
      }
    } catch (error) {
      toast.error('Failed to update habit');
    }
  };

  const handleArchive = async () => {
    try {
      await archiveHabit(habit.id);
      toast.success('Habit archived');
      setIsMenuOpen(false);
    } catch (error) {
      toast.error('Failed to archive habit');
    }
  };

  const handleUnarchive = async () => {
    try {
      await unarchiveHabit(habit.id);
      toast.success('Habit restored');
      setIsMenuOpen(false);
    } catch (error) {
      toast.error('Failed to restore habit');
    }
  };

  const handleDelete = async () => {
    if (confirm('Are you sure you want to delete this habit? This action cannot be undone.')) {
      try {
        await deleteHabit(habit.id);
        toast.success('Habit deleted');
        setIsMenuOpen(false);
      } catch (error) {
        toast.error('Failed to delete habit');
      }
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className={cn(
        'group relative bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4',
        'hover:shadow-md hover:border-gray-300 dark:hover:border-gray-600 transition-all duration-200',
        habit.isArchived && 'opacity-60'
      )}
    >
      <div className="flex items-start gap-4">
        {/* Completion Toggle */}
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={handleToggle}
          disabled={habit.isArchived}
          className={cn(
            'flex-shrink-0 w-10 h-10 rounded-full border-2 flex items-center justify-center transition-all duration-200',
            habit.completedToday
              ? 'border-green-500 bg-green-500 text-white'
              : 'border-gray-300 dark:border-gray-600 hover:border-primary-500 dark:hover:border-primary-400'
          )}
          style={{
            borderColor: habit.completedToday ? habit.color : undefined,
            backgroundColor: habit.completedToday ? habit.color : undefined,
          }}
        >
          {habit.completedToday && (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            >
              <Check className="w-5 h-5" />
            </motion.div>
          )}
        </motion.button>

        {/* Habit Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3
              className={cn(
                'font-semibold text-gray-900 dark:text-white truncate',
                habit.completedToday && 'line-through text-gray-500 dark:text-gray-400'
              )}
            >
              {habit.title}
            </h3>
            <span
              className="w-2 h-2 rounded-full flex-shrink-0"
              style={{ backgroundColor: habit.color }}
            />
          </div>

          {habit.description && (
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5 truncate">
              {habit.description}
            </p>
          )}

          {/* Streak Info */}
          <div className="flex items-center gap-4 mt-2">
            <div className="flex items-center gap-1 text-sm">
              <Flame className="w-4 h-4 text-orange-500" />
              <span className="text-gray-600 dark:text-gray-400">
                {habit.currentStreak} day streak
              </span>
              <span className="ml-1">{getStreakEmoji(habit.currentStreak)}</span>
            </div>
            {habit.longestStreak > 0 && habit.longestStreak > habit.currentStreak && (
              <span className="text-xs text-gray-400 dark:text-gray-500">
                Best: {habit.longestStreak}
              </span>
            )}
          </div>
        </div>

        {/* Actions Menu */}
        {showActions && (
          <div className="relative">
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="p-2 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 opacity-0 group-hover:opacity-100 transition-all"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {isMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setIsMenuOpen(false)}
                />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="absolute right-0 top-full mt-1 w-40 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 py-1 z-20"
                >
                  {onEdit && !habit.isArchived && (
                    <button
                      onClick={() => {
                        onEdit(habit);
                        setIsMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                      <Edit className="w-4 h-4" />
                      Edit
                    </button>
                  )}
                  {habit.isArchived ? (
                    <button
                      onClick={handleUnarchive}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Restore
                    </button>
                  ) : (
                    <button
                      onClick={handleArchive}
                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                      <Archive className="w-4 h-4" />
                      Archive
                    </button>
                  )}
                  <button
                    onClick={handleDelete}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-danger-600 hover:bg-danger-50 dark:hover:bg-danger-900/20"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </button>
                </motion.div>
              </>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}
