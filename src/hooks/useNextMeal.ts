import { useState, useEffect } from 'react';
import { Meal, HostelType } from '../data/menuTypes';
import { getTodayMenu, getCurrentWeekNumber } from '../data';
import { addISTDays, getISTDateParts } from '../utils/weekSchedule';

export interface NextMealState {
  meal: Meal | null;
  statusLabel: 'NOW SERVING' | 'UP NEXT' | 'TOMORROW MORNING';
  isCurrentlyServing: boolean;
  isTomorrow: boolean;
  targetDayName: string;
  timeNote: string;
}

function formatStartsIn(diffMinutes: number): string {
  const safeDiff = Math.max(0, diffMinutes);
  const hours = Math.floor(safeDiff / 60);
  const mins = safeDiff % 60;
  return hours > 0 ? `Starts in ${hours}h ${mins}m` : `Starts in ${mins}m`;
}

export function useNextMeal(hostelType: HostelType, weekNumber?: number): NextMealState {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const syncNow = () => setNow(new Date());
    const timer = setInterval(syncNow, 15000);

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

  const activeWeekToday = getCurrentWeekNumber(now, hostelType);
  const effectiveWeek = weekNumber ?? activeWeekToday;
  const todayMenu = getTodayMenu(hostelType, now, effectiveWeek);

  if (!todayMenu || !Array.isArray(todayMenu.meals) || todayMenu.meals.length === 0) {
    return {
      meal: null,
      statusLabel: 'UP NEXT',
      isCurrentlyServing: false,
      isTomorrow: false,
      targetDayName: 'Today',
      timeNote: 'Menu not available',
    };
  }

  const currentMinutes = getISTDateParts(now).minutesFromMidnight;

  // Sort meals chronologically to handle any missing or custom meal slots safely
  const sortedMeals = [...todayMenu.meals].sort((a, b) => a.startMinutes - b.startMinutes);

  // 1. Check if any meal is currently being served in IST
  const activeMeal = sortedMeals.find(
    (m) => currentMinutes >= m.startMinutes && currentMinutes <= m.endMinutes
  );
  if (activeMeal) {
    const remaining = activeMeal.endMinutes - currentMinutes;
    return {
      meal: activeMeal,
      statusLabel: 'NOW SERVING',
      isCurrentlyServing: true,
      isTomorrow: false,
      targetDayName: todayMenu.day,
      timeNote: `Serving now · Closes in ${remaining}m`,
    };
  }

  // 2. Check for the next upcoming meal later today
  const upcomingMeal = sortedMeals.find((m) => currentMinutes < m.startMinutes);
  if (upcomingMeal) {
    return {
      meal: upcomingMeal,
      statusLabel: 'UP NEXT',
      isCurrentlyServing: false,
      isTomorrow: false,
      targetDayName: todayMenu.day,
      timeNote: formatStartsIn(upcomingMeal.startMinutes - currentMinutes),
    };
  }

  // 3. After today's last meal: preview Tomorrow Morning's breakfast in IST.
  // When viewing the active schedule on Sunday night, automatically roll forward to next week's Monday!
  const tomorrowDate = addISTDays(now, 1);
  const isFollowingActiveSchedule = weekNumber === undefined || weekNumber === activeWeekToday;
  const tomorrowWeek = isFollowingActiveSchedule
    ? getCurrentWeekNumber(tomorrowDate, hostelType)
    : effectiveWeek;

  const tomorrowDayMenu = getTodayMenu(hostelType, tomorrowDate, tomorrowWeek);
  const tomorrowSortedMeals = tomorrowDayMenu?.meals
    ? [...tomorrowDayMenu.meals].sort((a, b) => a.startMinutes - b.startMinutes)
    : [];
  const tomorrowBreakfast =
    tomorrowSortedMeals.find((m) => m.type === 'breakfast') || tomorrowSortedMeals[0] || null;

  if (!tomorrowBreakfast || !tomorrowDayMenu) {
    return {
      meal: null,
      statusLabel: 'UP NEXT',
      isCurrentlyServing: false,
      isTomorrow: false,
      targetDayName: 'Today',
      timeNote: 'Menu not available',
    };
  }

  return {
    meal: tomorrowBreakfast,
    statusLabel: 'TOMORROW MORNING',
    isCurrentlyServing: false,
    isTomorrow: true,
    targetDayName: tomorrowDayMenu.day,
    timeNote: `Mess opens at ${tomorrowBreakfast.startTime} tomorrow`,
  };
}
