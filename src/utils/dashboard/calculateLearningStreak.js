/**
 * Computes consecutive active-day learning streak using local calendar YYYY-MM-DD keys.
 * Only meaningful learning activities count (never passive page views).
 */

export function toLocalDateKey(isoOrDate) {
  const d = new Date(isoOrDate);
  if (isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function calculateLearningStreak(timestamps = [], todayDate = new Date()) {
  const validKeys = [...new Set(timestamps.map(toLocalDateKey).filter(Boolean))].sort();
  if (validKeys.length === 0) {
    return { currentStreak: 0, longestStreak: 0, lastActiveDateKey: null, totalActiveDays: 0 };
  }

  const dayToEpochDays = (key) => {
    const [y, m, d] = key.split("-").map(Number);
    return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  };

  const epochList = validKeys.map(dayToEpochDays);

  let longest = 1;
  let run = 1;
  for (let i = 1; i < epochList.length; i++) {
    if (epochList[i] === epochList[i - 1] + 1) {
      run += 1;
      if (run > longest) longest = run;
    } else {
      run = 1;
    }
  }

  const todayEpoch = dayToEpochDays(toLocalDateKey(todayDate));
  const lastEpoch = epochList[epochList.length - 1];
  let currentStreak = 0;

  // Streak remains active if learner practiced today OR yesterday
  if (todayEpoch - lastEpoch <= 1) {
    currentStreak = 1;
    for (let i = epochList.length - 1; i > 0; i--) {
      if (epochList[i] - epochList[i - 1] === 1) {
        currentStreak += 1;
      } else {
        break;
      }
    }
  }

  return {
    currentStreak,
    longestStreak: longest,
    lastActiveDateKey: validKeys[validKeys.length - 1],
    totalActiveDays: validKeys.length
  };
}
