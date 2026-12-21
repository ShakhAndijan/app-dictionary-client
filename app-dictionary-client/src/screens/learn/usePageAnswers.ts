import { useState } from 'react';
import * as learnApi from '../../api/learnApi';
import { CheckResult } from '../../api/learnApi';
import { ExerciseData } from './ExerciseView';

export interface PageProps {
  code: string;
  /** Items that share one text or one audio. */
  groups: ExerciseData[][];
  onFinish: (answers: { key: string; answer: string }[]) => void | Promise<void>;
}

/** The answers of a lesson made of pages: every page's questions are checked together, then the next page opens. */
export function usePageAnswers({ code, groups, onFinish }: PageProps) {
  const [gi, setGi] = useState(0);
  const [values, setValues] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<Record<string, CheckResult> | null>(null);
  const [collected, setCollected] = useState<{ key: string; answer: string }[]>([]);
  const [marks, setMarks] = useState<(boolean | undefined)[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const group = groups[gi];
  const last = gi + 1 === groups.length;
  const has = (it: ExerciseData) => !!(values[it.id] ?? '').trim();
  const answered = group.filter(has).length;
  const correct = feedback ? group.filter((it) => feedback[it.id]?.correct).length : 0;

  /** Checks the page; gives the results, or null when it could not. */
  const check = async () => {
    if (busy || answered < group.length) return null;
    setBusy(true);
    setError('');
    try {
      const res = await Promise.all(group.map((it) => learnApi.checkAnswer(code, it.id, values[it.id].trim())));
      const map: Record<string, CheckResult> = {};
      group.forEach((it, i) => {
        map[it.id] = res[i];
      });
      setFeedback(map);
      setMarks((p) => {
        const n = [...p];
        n[gi] = group.every((it) => map[it.id]?.correct);
        return n;
      });
      return map;
    } catch {
      setError("Tekshirib bo'lmadi. Aloqani tekshirib, qayta urinib ko'ring.");
      return null;
    } finally {
      setBusy(false);
    }
  };

  /** Opens the next page, or hands in the lesson after the last one (then false). */
  const next = async () => {
    if (busy) return false;
    const all = [...collected, ...group.map((it) => ({ key: it.id, answer: values[it.id].trim() }))];
    if (last) {
      setBusy(true);
      try {
        await onFinish(all);
      } finally {
        setBusy(false);
      }
      return false;
    }
    setCollected(all);
    setFeedback(null);
    setGi(gi + 1);
    return true;
  };

  const answer = (id: string, value: string) => setValues((p) => ({ ...p, [id]: value }));

  return { gi, group, last, values, answer, has, answered, feedback, correct, marks, busy, error, check, next };
}
