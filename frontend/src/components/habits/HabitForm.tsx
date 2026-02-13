'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { Button, Input, Modal } from '@/components/ui';
import { Habit, CreateHabitInput, UpdateHabitInput, HabitFrequency } from '@/types';
import { habitColors, habitIcons, cn } from '@/lib/utils';
import { useHabitsStore } from '@/stores/habitsStore';
import toast from 'react-hot-toast';

interface HabitFormProps {
  isOpen: boolean;
  onClose: () => void;
  habit?: Habit | null;
}

const DAYS_OF_WEEK = [
  { value: 0, label: 'Sun' },
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
];

export default function HabitForm({ isOpen, onClose, habit }: HabitFormProps) {
  const { createHabit, updateHabit } = useHabitsStore();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    color: habitColors[8], // indigo
    icon: 'check',
    frequency: 'DAILY' as HabitFrequency,
    customDays: [] as number[],
    reminderTime: '',
    startDate: new Date().toISOString().split('T')[0],
    targetCount: 1,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (habit) {
      setFormData({
        title: habit.title,
        description: habit.description || '',
        color: habit.color,
        icon: habit.icon,
        frequency: habit.frequency,
        customDays: habit.customDays,
        reminderTime: habit.reminderTime || '',
        startDate: new Date(habit.startDate).toISOString().split('T')[0],
        targetCount: habit.targetCount,
      });
    } else {
      setFormData({
        title: '',
        description: '',
        color: habitColors[8],
        icon: 'check',
        frequency: 'DAILY',
        customDays: [],
        reminderTime: '',
        startDate: new Date().toISOString().split('T')[0],
        targetCount: 1,
      });
    }
    setErrors({});
  }, [habit, isOpen]);

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    } else if (formData.title.length > 100) {
      newErrors.title = 'Title must be less than 100 characters';
    }

    if (formData.description && formData.description.length > 500) {
      newErrors.description = 'Description must be less than 500 characters';
    }

    if (formData.frequency === 'CUSTOM' && formData.customDays.length === 0) {
      newErrors.customDays = 'Select at least one day';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const data: CreateHabitInput | UpdateHabitInput = {
        title: formData.title.trim(),
        description: formData.description.trim() || undefined,
        color: formData.color,
        icon: formData.icon,
        frequency: formData.frequency,
        customDays: formData.frequency === 'CUSTOM' ? formData.customDays : undefined,
        reminderTime: formData.reminderTime || undefined,
        targetCount: formData.targetCount,
      };

      if (habit) {
        await updateHabit(habit.id, data);
        toast.success('Habit updated successfully!');
      } else {
        await createHabit({ ...data, startDate: formData.startDate } as CreateHabitInput);
        toast.success('Habit created successfully! 🎯');
      }
      onClose();
    } catch (error) {
      toast.error(habit ? 'Failed to update habit' : 'Failed to create habit');
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleCustomDay = (day: number) => {
    setFormData((prev) => ({
      ...prev,
      customDays: prev.customDays.includes(day)
        ? prev.customDays.filter((d) => d !== day)
        : [...prev.customDays, day],
    }));
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={habit ? 'Edit Habit' : 'Create New Habit'} size="lg">
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Title */}
        <Input
          label="Habit Title"
          placeholder="e.g., Morning Meditation"
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          error={errors.title}
        />

        {/* Description */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
            Description (optional)
          </label>
          <textarea
            placeholder="Add a description..."
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            rows={2}
            className="block w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-4 py-2.5 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
          {errors.description && (
            <p className="mt-1.5 text-sm text-danger-600">{errors.description}</p>
          )}
        </div>

        {/* Color Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Color
          </label>
          <div className="flex flex-wrap gap-2">
            {habitColors.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => setFormData({ ...formData, color })}
                className={cn(
                  'w-8 h-8 rounded-full transition-transform hover:scale-110',
                  formData.color === color && 'ring-2 ring-offset-2 ring-primary-500 scale-110'
                )}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        </div>

        {/* Frequency */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Frequency
          </label>
          <div className="flex gap-2">
            {(['DAILY', 'WEEKLY', 'CUSTOM'] as HabitFrequency[]).map((freq) => (
              <button
                key={freq}
                type="button"
                onClick={() => setFormData({ ...formData, frequency: freq })}
                className={cn(
                  'px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                  formData.frequency === freq
                    ? 'bg-primary-600 text-white'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                )}
              >
                {freq.charAt(0) + freq.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Days */}
        {formData.frequency === 'CUSTOM' && (
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Select Days
            </label>
            <div className="flex gap-2">
              {DAYS_OF_WEEK.map((day) => (
                <button
                  key={day.value}
                  type="button"
                  onClick={() => toggleCustomDay(day.value)}
                  className={cn(
                    'w-10 h-10 rounded-lg text-sm font-medium transition-colors',
                    formData.customDays.includes(day.value)
                      ? 'bg-primary-600 text-white'
                      : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                  )}
                >
                  {day.label}
                </button>
              ))}
            </div>
            {errors.customDays && (
              <p className="mt-1.5 text-sm text-danger-600">{errors.customDays}</p>
            )}
          </div>
        )}

        {/* Start Date (only for new habits) */}
        {!habit && (
          <Input
            type="date"
            label="Start Date"
            value={formData.startDate}
            onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
          />
        )}

        {/* Reminder Time */}
        <Input
          type="time"
          label="Reminder Time (optional)"
          value={formData.reminderTime}
          onChange={(e) => setFormData({ ...formData, reminderTime: e.target.value })}
          helperText="Reminders coming soon!"
        />

        {/* Actions */}
        <div className="flex gap-3 pt-4">
          <Button type="button" variant="secondary" onClick={onClose} className="flex-1">
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting} className="flex-1">
            {habit ? 'Save Changes' : 'Create Habit'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
