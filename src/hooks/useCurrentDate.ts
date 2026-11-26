import { useState, useEffect } from 'react';
import { getCurrentWeekNumber } from '../data';
import {
  formatISTDate,
  formatISTTime,
  getISTDateParts,
  getISTGreeting,
} from '../utils/weekSchedule';

export interface CurrentDateInfo {
  date: Date;
  dayName: string;
  dayShort: string;
  dayIndex: number;
  dayOfMonth: number;
  weekOfMonth: number; // 1, 2, 3, or 4 (4-week IST cycle)
  activeGirlsWeek: number; // Active running week (1..4) for Ladies Hostel
  monthName: string;
  formattedDate: string;
  timeString: string;
  greeting: string;
  dateKey: string; // YYYY-MM-DD in Asia/Kolkata
}

export function useCurrentDate(): CurrentDateInfo {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const syncNow = () => setNow(new Date());
    const timer = setInterval(syncNow, 15000);

    // Re-sync immediately when a backgrounded mobile/desktop tab wakes up
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        syncNow();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', syncNow);

    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', syncNow);
    };
  }, []);

  const ist = getISTDateParts(now);
  const activeGirlsWeek = getCurrentWeekNumber(now, 'girls');

  return {
    date: now,
    dayName: ist.dayName,
    dayShort: ist.dayShort,
    dayIndex: ist.dayIndex,
    dayOfMonth: ist.day,
    weekOfMonth: activeGirlsWeek,
    activeGirlsWeek,
    monthName: ist.monthName,
    formattedDate: formatISTDate(now),
    timeString: formatISTTime(now),
    greeting: getISTGreeting(ist.hour),
    dateKey: ist.dateKey,
  };
}
