import apiClient from './client';

/** One daily goal with what was done towards it today. */
export interface GoalProgress {
  key: string;
  target: number;
  done: number;
}

export function getTodayGoals(): Promise<GoalProgress[]> {
  return apiClient.get<GoalProgress[]>('/goals/today').then((r) => r.data);
}
