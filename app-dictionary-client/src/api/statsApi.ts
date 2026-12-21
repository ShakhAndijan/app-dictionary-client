import apiClient from './client';
import { DailyStats, MonthlyStats, StatsSummary } from '../types';

export function getDailyStats() {
  return apiClient.get<DailyStats[]>('/stats/daily').then((r) => r.data);
}

export function getMonthlyStats() {
  return apiClient.get<MonthlyStats[]>('/stats/monthly').then((r) => r.data);
}

export function getStatsSummary() {
  return apiClient.get<StatsSummary>('/stats/summary').then((r) => r.data);
}

/** Answers given in one study area, all-time and in the asked period. */
export interface ActivityArea {
  answered: number;
  correct: number;
  accuracy: number;
  periodAnswered: number;
}

export interface ActivityDay {
  date: string;
  words: number;
  english: number;
  dev: number;
}

/** Everything done in the three areas: words, the English course and programming. */
export interface ActivityReport {
  days: number;
  words: { answers: ActivityArea; total: number; learning: number; mastered: number; due: number };
  english: { answers: ActivityArea; level: string | null; lessonsPassed: number; lessonsTotal: number };
  dev: { answers: ActivityArea; level: string | null; lessonsPassed: number; lessonsTotal: number; labsDone: number; labsTotal: number };
  /** One entry per day of the period, today last. */
  series: ActivityDay[];
  streak: number;
  bestStreak: number;
}

export function getActivity(days = 7) {
  return apiClient.get<ActivityReport>('/stats/activity', { params: { days } }).then((r) => r.data);
}

export interface WeeklyTotals {
  answers: number;
  correct: number;
  accuracyPercent: number;
  wordsAdded: number;
  wordsPracticed: number;
  xp: number;
  activeDays: number;
  goalDays: number;
}

export interface WeeklyDay {
  date: string;
  answers: number;
  correct: number;
  wordsAdded: number;
  xp: number;
}

export interface WeeklyReport {
  weekStart: string;
  weekEnd: string;
  currentWeek: boolean;
  totals: WeeklyTotals;
  previous: WeeklyTotals;
  days: WeeklyDay[];
  bestDay: string | null;
}

export function getWeeklyReport(weeksBack = 0) {
  return apiClient.get<WeeklyReport>('/stats/weekly', { params: { weeksBack } }).then((r) => r.data);
}
