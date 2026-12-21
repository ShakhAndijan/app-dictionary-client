import { useCallback, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getTodayGoals, GoalProgress } from '../../api/goalsApi';
import { getOverview, Overview } from '../../api/learnApi';
import { getProgress, Progress } from '../../api/progressApi';
import { getReviewSummary } from '../../api/reviewApi';
import { ActivityReport, getActivity } from '../../api/statsApi';
import { ReviewSummary } from '../../types';
import { extractErrorMessage } from '../../utils/errors';

export interface HomeData {
  activity?: ActivityReport;
  goals?: GoalProgress[];
  progress?: Progress;
  review?: ReviewSummary;
  course?: Overview;
}

const cacheKey = (userId: number) => `home_v1_${userId}`;

/**
 * The numbers of the home screen. The last ones seen are kept on the phone, so the screen opens filled in
 * and still says something without internet; one failing request does not blank the others.
 */
export function useHomeData(userId: number | undefined, modules: string[]) {
  const [data, setData] = useState<HomeData>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const wanted = useRef(0);
  const course = modules.includes('course') || modules.includes('ielts');
  const words = modules.includes('words');

  useEffect(() => {
    if (!userId) return;
    let live = true;
    AsyncStorage.getItem(cacheKey(userId))
      // Whatever has already arrived from the server is newer than the stored copy.
      .then((raw) => {
        if (live && raw) setData((now) => ({ ...(JSON.parse(raw) as HomeData), ...now }));
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [userId]);

  const load = useCallback(async () => {
    if (!userId) return;
    const run = ++wanted.current;
    const fresh: HomeData = {};
    const [first] = await Promise.allSettled([
      getActivity(7).then((v) => void (fresh.activity = v)),
      getTodayGoals().then((v) => void (fresh.goals = v)),
      getProgress().then((v) => void (fresh.progress = v)),
      words ? getReviewSummary().then((v) => void (fresh.review = v)) : undefined,
      course ? getOverview().then((v) => void (fresh.course = v)) : undefined,
    ]);
    if (run !== wanted.current) return;
    setData((old) => {
      const next = { ...old, ...fresh };
      AsyncStorage.setItem(cacheKey(userId), JSON.stringify(next)).catch(() => undefined);
      return next;
    });
    setError(first.status === 'rejected' ? extractErrorMessage(first.reason, "Statistikani yuklab bo'lmadi") : '');
    setLoading(false);
  }, [userId, words, course]);

  return { data, loading, error, load };
}
