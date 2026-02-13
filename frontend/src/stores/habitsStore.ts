import { create } from 'zustand';
import { Habit, CreateHabitInput, UpdateHabitInput } from '@/types';
import { habitsApi } from '@/lib/api';

interface HabitsState {
  habits: Habit[];
  todayHabits: Habit[];
  selectedHabit: Habit | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchHabits: (includeArchived?: boolean) => Promise<void>;
  fetchTodayHabits: () => Promise<void>;
  fetchHabit: (id: string) => Promise<Habit>;
  createHabit: (data: CreateHabitInput) => Promise<Habit>;
  updateHabit: (id: string, data: UpdateHabitInput) => Promise<Habit>;
  archiveHabit: (id: string) => Promise<void>;
  unarchiveHabit: (id: string) => Promise<void>;
  deleteHabit: (id: string) => Promise<void>;
  toggleHabit: (id: string, date: string, notes?: string) => Promise<void>;
  setSelectedHabit: (habit: Habit | null) => void;
  clearError: () => void;
}

export const useHabitsStore = create<HabitsState>((set, get) => ({
  habits: [],
  todayHabits: [],
  selectedHabit: null,
  isLoading: false,
  error: null,

  fetchHabits: async (includeArchived = false) => {
    set({ isLoading: true, error: null });
    try {
      const response = await habitsApi.getAll(includeArchived);
      set({ habits: response.data, isLoading: false });
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to fetch habits';
      set({ error: message, isLoading: false });
    }
  },

  fetchTodayHabits: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await habitsApi.getToday();
      set({ todayHabits: response.data, isLoading: false });
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to fetch today habits';
      set({ error: message, isLoading: false });
    }
  },

  fetchHabit: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await habitsApi.getOne(id);
      set({ selectedHabit: response.data, isLoading: false });
      return response.data;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to fetch habit';
      set({ error: message, isLoading: false });
      throw error;
    }
  },

  createHabit: async (data: CreateHabitInput) => {
    set({ isLoading: true, error: null });
    try {
      const response = await habitsApi.create(data);
      const newHabit = response.data;
      set((state) => ({
        habits: [newHabit, ...state.habits],
        todayHabits: [newHabit, ...state.todayHabits],
        isLoading: false,
      }));
      return newHabit;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to create habit';
      set({ error: message, isLoading: false });
      throw error;
    }
  },

  updateHabit: async (id: string, data: UpdateHabitInput) => {
    set({ isLoading: true, error: null });
    try {
      const response = await habitsApi.update(id, data);
      const updatedHabit = response.data;
      set((state) => ({
        habits: state.habits.map((h) => (h.id === id ? updatedHabit : h)),
        todayHabits: state.todayHabits.map((h) => (h.id === id ? updatedHabit : h)),
        selectedHabit: state.selectedHabit?.id === id ? updatedHabit : state.selectedHabit,
        isLoading: false,
      }));
      return updatedHabit;
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to update habit';
      set({ error: message, isLoading: false });
      throw error;
    }
  },

  archiveHabit: async (id: string) => {
    try {
      await habitsApi.archive(id);
      set((state) => ({
        habits: state.habits.map((h) => (h.id === id ? { ...h, isArchived: true } : h)),
        todayHabits: state.todayHabits.filter((h) => h.id !== id),
      }));
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to archive habit';
      set({ error: message });
      throw error;
    }
  },

  unarchiveHabit: async (id: string) => {
    try {
      await habitsApi.unarchive(id);
      set((state) => ({
        habits: state.habits.map((h) => (h.id === id ? { ...h, isArchived: false } : h)),
      }));
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to unarchive habit';
      set({ error: message });
      throw error;
    }
  },

  deleteHabit: async (id: string) => {
    try {
      await habitsApi.delete(id);
      set((state) => ({
        habits: state.habits.filter((h) => h.id !== id),
        todayHabits: state.todayHabits.filter((h) => h.id !== id),
        selectedHabit: state.selectedHabit?.id === id ? null : state.selectedHabit,
      }));
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to delete habit';
      set({ error: message });
      throw error;
    }
  },

  toggleHabit: async (id: string, date: string, notes?: string) => {
    try {
      await habitsApi.toggle(id, { date, notes });

      // Update local state
      set((state) => ({
        todayHabits: state.todayHabits.map((h) => {
          if (h.id === id) {
            const newCompleted = !h.completedToday;
            return {
              ...h,
              completedToday: newCompleted,
              currentStreak: newCompleted ? h.currentStreak + 1 : Math.max(0, h.currentStreak - 1),
            };
          }
          return h;
        }),
        habits: state.habits.map((h) => {
          if (h.id === id) {
            const newCompleted = !h.completedToday;
            return {
              ...h,
              completedToday: newCompleted,
              currentStreak: newCompleted ? h.currentStreak + 1 : Math.max(0, h.currentStreak - 1),
            };
          }
          return h;
        }),
      }));
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to toggle habit';
      set({ error: message });
      throw error;
    }
  },

  setSelectedHabit: (habit: Habit | null) => set({ selectedHabit: habit }),

  clearError: () => set({ error: null }),
}));
