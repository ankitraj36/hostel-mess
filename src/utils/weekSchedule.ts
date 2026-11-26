import { HostelType } from '../data/menuTypes';

/**
 * Standardized timezone for ITER Campus dining schedules (Indian Standard Time).
 * Using Asia/Kolkata guarantees identical week/day/meal behavior regardless of
 * what timezone the user's browser, phone, or hosting server is configured with.
 */
export const MESS_TIMEZONE = 'Asia/Kolkata';

const MS_PER_DAY = 86_400_000;
const IST_OFFSET_MINUTES = 330; // UTC+05:30 year-round (no DST)

export interface ScheduleCycleConfig {
  /** Calendar date (in Asia/Kolkata) of a Monday that begins an anchor cycle week */
  anchorMonday: {
    year: number;
    month: number; // 1-based (1 = January .. 12 = December)
    day: number;
  };
  /** 1-based week number assigned to `anchorMonday` */
  anchorWeekNumber: number;
  /** Number of weeks before repeating (e.g. 4 for Ladies Hostel, 1 for Boys Hostel) */
  totalWeeks: number;
  timeZone: string;
}

/**
 * Girls (Ladies) Hostel 4-Week Monday-to-Sunday Rotation Configuration
 *
 * Schedule cycle rule: Week 1 -> Week 2 -> Week 3 -> Week 4 -> Week 1 (Monday–Sunday)
 *
 * Verified historical alignment in Asia/Kolkata:
 * - Mon 2026-11-02 to Sun 2026-11-08: Week 2 (when Week 2 schedule was confirmed active)
 * - Mon 2026-11-09 to Sun 2026-11-15: Week 3
 * - Mon 2026-11-16 to Sun 2026-11-22: Week 4
 * - Mon 2026-11-23 to Sun 2026-11-29: Week 1  <-- Anchor Week 1
 * - Mon 2026-11-30 to Sun 2026-12-06: Week 2
 * - Mon 2026-12-07 to Sun 2026-12-13: Week 3
 * - Mon 2026-12-14 to Sun 2026-12-20: Week 4
 * - Mon 2026-12-21 to Sun 2026-12-27: Week 1
 */
export const GIRLS_SCHEDULE_CONFIG: ScheduleCycleConfig = {
  anchorMonday: { year: 2026, month: 11, day: 23 },
  anchorWeekNumber: 1,
  totalWeeks: 4,
  timeZone: MESS_TIMEZONE,
};

export interface ISTDateParts {
  year: number;
  month: number; // 1..12
  day: number;   // 1..31
  dayIndex: number; // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  dayName: string;
  dayShort: string;
  monthName: string;
  hour: number;   // 0..23
  minute: number; // 0..59
  second: number; // 0..59
  minutesFromMidnight: number;
  dateKey: string; // YYYY-MM-DD in Asia/Kolkata
}

const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

const DAY_SHORT_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

const istPartsFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: MESS_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

const istDateDisplayFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: MESS_TIMEZONE,
  weekday: 'long',
  month: 'long',
  day: 'numeric',
});

const istTimeDisplayFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: MESS_TIMEZONE,
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
});

/**
 * Ensures any Date input resolves to a valid Date object (falls back to current time if invalid).
 */
export function toValidDate(input?: Date | number | string): Date {
  if (input instanceof Date) {
    return Number.isNaN(input.getTime()) ? new Date() : input;
  }
  if (typeof input === 'number' || typeof input === 'string') {
    const parsed = new Date(input);
    return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  }
  return new Date();
}

/**
 * Extracts calendar date and clock components strictly in Asia/Kolkata (IST),
 * independent of the host OS/browser timezone.
 */
export function getISTDateParts(date: Date = new Date()): ISTDateParts {
  const safeDate = toValidDate(date);

  let year = 0;
  let month = 0;
  let day = 0;
  let hour = 0;
  let minute = 0;
  let second = 0;

  try {
    const parts = istPartsFormatter.formatToParts(safeDate);
    const readPart = (type: Intl.DateTimeFormatPartTypes): number => {
      const value = parts.find((p) => p.type === type)?.value;
      return value ? Number.parseInt(value, 10) : NaN;
    };

    year = readPart('year');
    month = readPart('month');
    day = readPart('day');
    hour = readPart('hour') % 24;
    minute = readPart('minute');
    second = readPart('second');
  } catch {
    year = NaN;
  }

  // Exact mathematical fallback if Intl fails in a stripped runtime (IST has zero DST)
  if (
    !Number.isFinite(year) ||
    !Number.isFinite(month) ||
    !Number.isFinite(day) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    const shifted = new Date(safeDate.getTime() + IST_OFFSET_MINUTES * 60_000);
    year = shifted.getUTCFullYear();
    month = shifted.getUTCMonth() + 1;
    day = shifted.getUTCDate();
    hour = shifted.getUTCHours();
    minute = shifted.getUTCMinutes();
    second = shifted.getUTCSeconds();
  }

  const safeHour = Number.isFinite(hour) ? hour % 24 : 0;
  const safeMinute = Number.isFinite(minute) ? minute % 60 : 0;
  const safeSecond = Number.isFinite(second) ? second % 60 : 0;

  // Compute day-of-week purely from the Gregorian IST calendar date using UTC calendar math
  const dayIndex = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  const dateKey = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  return {
    year,
    month,
    day,
    dayIndex,
    dayName: DAY_NAMES[dayIndex],
    dayShort: DAY_SHORT_NAMES[dayIndex],
    monthName: MONTH_NAMES[month - 1] || MONTH_NAMES[0],
    hour: safeHour,
    minute: safeMinute,
    second: safeSecond,
    minutesFromMidnight: safeHour * 60 + safeMinute,
    dateKey,
  };
}

/**
 * Given IST calendar components, returns the UTC midnight timestamp (ms) of the
 * Monday that starts that Monday-to-Sunday week.
 *
 * JavaScript `getDay()` / `getUTCDay()` returns 0 for Sunday and 1..6 for Mon..Sat.
 * Using `(dayIndex + 6) % 7` maps Monday -> 0, Tuesday -> 1, ..., Sunday -> 6,
 * ensuring Sunday remains part of the week that began on Monday.
 */
export function getMondayOfISTWeekUtcMs(
  parts: Pick<ISTDateParts, 'year' | 'month' | 'day' | 'dayIndex'>
): number {
  const daysSinceMonday = (parts.dayIndex + 6) % 7;
  const todayUtcMs = Date.UTC(parts.year, parts.month - 1, parts.day);
  return todayUtcMs - daysSinceMonday * MS_PER_DAY;
}

/**
 * Calculates the active 1-based rotation week number (e.g. 1..4) for a Monday-to-Sunday
 * repeating schedule in Asia/Kolkata.
 *
 * Uses exact UTC calendar-day boundaries so month lengths (28/29/30/31), leap years,
 * and year transitions (Dec 31 -> Jan 1) never introduce off-by-one or drift bugs.
 */
export function calculateCycleWeekNumber(
  date: Date = new Date(),
  totalWeeks: number = GIRLS_SCHEDULE_CONFIG.totalWeeks,
  config: ScheduleCycleConfig = GIRLS_SCHEDULE_CONFIG
): number {
  if (!Number.isFinite(totalWeeks) || totalWeeks <= 1) {
    return 1;
  }

  const safeWeeks = Math.trunc(totalWeeks);
  const istParts = getISTDateParts(date);
  const currentMondayUtcMs = getMondayOfISTWeekUtcMs(istParts);

  const anchorMondayUtcMs = Date.UTC(
    config.anchorMonday.year,
    config.anchorMonday.month - 1,
    config.anchorMonday.day
  );

  const weeksElapsed = Math.round(
    (currentMondayUtcMs - anchorMondayUtcMs) / (7 * MS_PER_DAY)
  );

  const anchorZeroBased = (Math.trunc(config.anchorWeekNumber) - 1) % safeWeeks;
  // Positive modulo ensures dates before or after anchor wrap cleanly in 0..(safeWeeks - 1)
  const weekZeroBased =
    (((anchorZeroBased + weeksElapsed) % safeWeeks) + safeWeeks) % safeWeeks;

  return weekZeroBased + 1;
}

/**
 * Resolves the active week number independently per hostel portal.
 * - Boys Hostel: always 1 (1-week repeating schedule)
 * - Girls Hostel: dynamic 1..4 Monday-to-Sunday cycle in Asia/Kolkata
 */
export function resolveActiveWeekForHostel(
  hostelType: HostelType,
  date: Date = new Date(),
  totalWeeks?: number
): number {
  if (hostelType === 'boys') {
    return 1;
  }
  return calculateCycleWeekNumber(
    date,
    totalWeeks ?? GIRLS_SCHEDULE_CONFIG.totalWeeks
  );
}

/**
 * Shifts a Date by N calendar days. Since India Standard Time (Asia/Kolkata)
 * has no Daylight Saving Time, adding `days * 86_400_000` ms shifts the IST
 * calendar date cleanly across month/year boundaries.
 */
export function addISTDays(date: Date, days: number): Date {
  const safeDate = toValidDate(date);
  return new Date(safeDate.getTime() + days * MS_PER_DAY);
}

export function formatISTDate(date: Date = new Date()): string {
  return istDateDisplayFormatter.format(toValidDate(date));
}

export function formatISTTime(date: Date = new Date()): string {
  return istTimeDisplayFormatter.format(toValidDate(date));
}

export function getISTGreeting(hour: number): string {
  if (hour >= 5 && hour < 12) {
    return 'Good Morning';
  }
  if (hour >= 12 && hour < 16) {
    return 'Good Afternoon';
  }
  return 'Good Evening';
}
