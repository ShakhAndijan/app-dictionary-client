/**
 * Compares a typed sentence with the expected one, only for showing the learner how close they were.
 * Nothing here decides whether the answer counts: that stays with the server.
 */

export interface DiffWord {
  text: string;
  ok: boolean;
}

export interface SentenceDiff {
  /** Learner's words; ok=false marks the ones that are wrong or extra. */
  user: DiffWord[];
  /** Expected words; ok=false marks the ones the learner missed or changed. */
  right: DiffWord[];
  /** 0-100, from character edit distance, so a small typo costs little. */
  percent: number;
}

const norm = (w: string) => w.toLowerCase().replace(/[’‘`]/g, "'").replace(/[^a-z0-9']/g, '');

function levenshtein(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

export function diffSentence(typed: string, expected: string): SentenceDiff {
  const u = typed.trim().split(/\s+/).filter(Boolean);
  const r = expected.trim().split(/\s+/).filter(Boolean);
  const un = u.map(norm);
  const rn = r.map(norm);

  // Longest common subsequence of words: those are the ones in the right place.
  const dp = Array.from({ length: u.length + 1 }, () => new Array<number>(r.length + 1).fill(0));
  for (let i = u.length - 1; i >= 0; i--) {
    for (let j = r.length - 1; j >= 0; j--) {
      dp[i][j] = un[i] && un[i] === rn[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const uOk = new Array<boolean>(u.length).fill(false);
  const rOk = new Array<boolean>(r.length).fill(false);
  for (let i = 0, j = 0; i < u.length && j < r.length; ) {
    if (un[i] && un[i] === rn[j]) {
      uOk[i++] = true;
      rOk[j++] = true;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }

  const a = un.filter(Boolean).join(' ');
  const b = rn.filter(Boolean).join(' ');
  const longest = Math.max(a.length, b.length);
  const percent = longest === 0 ? 0 : Math.max(0, Math.round((1 - levenshtein(a, b) / longest) * 100));

  return {
    user: u.map((text, i) => ({ text, ok: uOk[i] })),
    right: r.map((text, i) => ({ text, ok: rOk[i] })),
    percent,
  };
}
