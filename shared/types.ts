export interface User {
  id: string;
  email: string;
  name: string;
  createdAt: Date;
}

export interface Event {
  id: string;
  userId: string;
  title: string;
  date: string;
  time: string;
  description?: string;
  isAllDay: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Habit {
  habitId: string;
  userId: string;
  name: string;
  description?: string;
  frequency: 'daily' | 'weekly' | 'monthly' | 'custom';
  targetDays?: number[];
  createdAt: Date;
  updatedAt: Date;
  isActive: boolean;
}

export interface HabitCompletion {
  completionId: string;
  habitId: string;
  userId: string;
  completedDate: Date;
  notes?: string;
  createdAt: Date;
}

export interface ParsedEvent {
  title: string;
  date: string | null;
  time: string | null;
  isHabit: boolean;
  confidence: number;
}
