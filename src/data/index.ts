import { HostelInfo, HostelType, DailyMenu, WeekMenu } from './menuTypes';
import { boysHostelInfo, girlsHostelInfo } from './menuParser';
import {
  MESS_TIMEZONE,
  GIRLS_SCHEDULE_CONFIG,
  calculateCycleWeekNumber,
  getISTDateParts,
  toValidDate,
} from '../utils/weekSchedule';

export * from './menuTypes';
export { boysHostelInfo, girlsHostelInfo } from './menuParser';
export { MESS_TIMEZONE, GIRLS_SCHEDULE_CONFIG };

export const hostels: Record<HostelType, HostelInfo> = {
  boys: boysHostelInfo,
  girls: girlsHostelInfo,
};

export function getHostelInfo(type: HostelType): HostelInfo {
  return hostels[type] || boysHostelInfo;
}

/**
 * Normalizes an explicitly supplied week number, returning undefined if absent or invalid.
 */
function normalizeOptionalWeek(weekNumber?: number): number | undefined {
  if (typeof weekNumber !== 'number' || !Number.isFinite(weekNumber)) {
    return undefined;
  }
  const intWeek = Math.trunc(weekNumber);
  return intWeek >= 1 ? intWeek : undefined;
}

/**
 * Automatically calculates the active menu week number for a given date in Asia/Kolkata (IST).
 * - Boys Hostel: independent 1-week repeating menu -> always returns 1.
 * - Girls (Ladies) Hostel: Monday-to-Sunday 4-week repeating cycle (Week 1 -> 2 -> 3 -> 4 -> 1).
 *   When `hostelType` is omitted, returns the 4-week calendar cycle week (1..4).
 */
export function getCurrentWeekNumber(
  date: Date = new Date(),
  hostelType?: HostelType
): number {
  const safeDate = toValidDate(date);
  if (hostelType === 'boys') {
    return 1;
  }
  const totalWeeks = girlsHostelInfo.totalWeeks || GIRLS_SCHEDULE_CONFIG.totalWeeks;
  return calculateCycleWeekNumber(safeDate, totalWeeks);
}

/**
 * Get a specific week's menu for a hostel safely.
 * - Boys Hostel has a single 1-week schedule (always returns Week 1).
 * - Girls Hostel has 4 rotating weeks; out-of-range or missing week numbers fall back safely.
 */
export function getHostelWeek(hostelType: HostelType, weekNum: number = 1): WeekMenu {
  const hostel = getHostelInfo(hostelType);
  if (!Array.isArray(hostel.weeks) || hostel.weeks.length === 0) {
    return { weekNumber: 1, weekLabel: 'Week 1', days: [] };
  }

  if (hostel.rotationType === 'weekly' || hostel.weeks.length === 1) {
    return hostel.weeks[0];
  }

  const requestedWeek = normalizeOptionalWeek(weekNum);
  if (requestedWeek !== undefined) {
    const exactMatch = hostel.weeks.find((w) => w.weekNumber === requestedWeek);
    if (exactMatch) {
      return exactMatch;
    }
  }

  return hostel.weeks[0];
}

/**
 * Get Today's menu for a hostel in Asia/Kolkata (IST).
 * Defaults to the automatically calculated active week when `weekNumber` is omitted.
 */
export function getTodayMenu(
  hostelType: HostelType,
  date: Date = new Date(),
  weekNumber?: number
): DailyMenu | undefined {
  const safeDate = toValidDate(date);
  const effectiveWeek =
    normalizeOptionalWeek(weekNumber) ?? getCurrentWeekNumber(safeDate, hostelType);
  const weekMenu = getHostelWeek(hostelType, effectiveWeek);

  if (!weekMenu || !Array.isArray(weekMenu.days) || weekMenu.days.length === 0) {
    return undefined;
  }

  const currentDayIndex = getISTDateParts(safeDate).dayIndex; // 0 = Sun, 1 = Mon, ..., 6 = Sat
  return weekMenu.days.find((m) => m.dayIndex === currentDayIndex) || weekMenu.days[0];
}

/**
 * Get a specific day's menu for a hostel and week.
 * Defaults to the automatically calculated active week for `referenceDate` when `weekNumber` is omitted.
 */
export function getDayMenu(
  hostelType: HostelType,
  dayName: string,
  weekNumber?: number,
  referenceDate: Date = new Date()
): DailyMenu | undefined {
  if (typeof dayName !== 'string' || dayName.trim().length === 0) {
    return undefined;
  }

  const effectiveWeek =
    normalizeOptionalWeek(weekNumber) ??
    getCurrentWeekNumber(toValidDate(referenceDate), hostelType);
  const weekMenu = getHostelWeek(hostelType, effectiveWeek);

  if (!weekMenu || !Array.isArray(weekMenu.days) || weekMenu.days.length === 0) {
    return undefined;
  }

  const normalizedDay = dayName.trim().toLowerCase();
  return weekMenu.days.find((m) => m.day.toLowerCase() === normalizedDay);
}
