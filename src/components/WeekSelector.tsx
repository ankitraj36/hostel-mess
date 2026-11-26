import React from 'react';
import { CalendarRange, RotateCcw } from 'lucide-react';
import { HostelType } from '../data/menuTypes';
import { getCurrentWeekNumber } from '../data';

interface WeekSelectorProps {
  selectedWeek: number;
  onSelectWeek: (week: number) => void;
  currentCalendarWeek?: number;
  hostelType: HostelType;
  totalWeeks?: number;
  activeWeek?: number;
}

export const WeekSelector: React.FC<WeekSelectorProps> = ({
  selectedWeek,
  onSelectWeek,
  currentCalendarWeek,
  hostelType,
  totalWeeks = 4,
  activeWeek,
}) => {
  const isBoys = hostelType === 'boys';

  // Boys hostel only has 1 weekly menu that repeats every week
  if (isBoys || totalWeeks <= 1) {
    return (
      <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-blue-50/70 border border-blue-100 text-blue-900 text-xs font-medium mb-4">
        <CalendarRange className="w-3.5 h-3.5 text-blue-600 shrink-0" />
        <span>Weekly Repeating Schedule · Same menu repeats every week</span>
      </div>
    );
  }

  const resolvedActiveWeek =
    activeWeek ?? currentCalendarWeek ?? getCurrentWeekNumber(new Date(), hostelType);
  const weekNumbers = Array.from({ length: totalWeeks }, (_, idx) => idx + 1);
  const isPreviewingOtherWeek = selectedWeek !== resolvedActiveWeek;

  return (
    <div className="w-full mb-4 bg-white rounded-2xl p-3 sm:p-3.5 border border-[#FCE7F3] shadow-2xs">
      {/* Top Header: Schedule Label + Active Week Indicator */}
      <div className="flex items-center justify-between gap-2 mb-2.5 px-0.5 flex-wrap">
        <div className="flex items-center gap-1.5">
          <CalendarRange className="w-4 h-4 text-[#DB2777]" />
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#831843] font-heading">
            Schedule Selector
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {isPreviewingOtherWeek && (
            <button
              type="button"
              onClick={() => onSelectWeek(resolvedActiveWeek)}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold bg-gray-100 hover:bg-pink-50 text-gray-700 hover:text-[#DB2777] border border-gray-200 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              <span>Current (W{resolvedActiveWeek})</span>
            </button>
          )}

          {/* Dynamic Badge showing whichever week is currently active */}
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold bg-[#FDF2F8] text-[#DB2777] border border-[#FCE7F3] shadow-2xs">
            <span className="w-1.5 h-1.5 rounded-full bg-[#DB2777] animate-pulse shrink-0" />
            <span className="truncate">Week {resolvedActiveWeek} — Active Menu</span>
          </span>
        </div>
      </div>

      {/* Dynamic 4-Week Toggle: highlights the current calendar week & active selection */}
      <div
        role="tablist"
        aria-label="Girls Hostel 4-Week Schedule Selector"
        className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-[#FDF2F8] p-1.5 rounded-xl border border-[#FCE7F3]"
      >
        {weekNumbers.map((weekNum) => {
          const isSelected = selectedWeek === weekNum;
          const isActive = resolvedActiveWeek === weekNum;

          return (
            <button
              key={weekNum}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-current={isActive ? 'true' : undefined}
              onClick={() => onSelectWeek(weekNum)}
              className={`min-h-[48px] py-2 px-2.5 rounded-lg text-center transition-all duration-200 cursor-pointer select-none border focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#DB2777] flex flex-col items-center justify-center relative ${
                isSelected
                  ? 'bg-[#DB2777] text-white border-[#DB2777] shadow-sm font-bold'
                  : 'bg-white/85 text-[#831843] border-transparent hover:bg-white hover:border-[#FCE7F3] font-semibold active:scale-98'
              }`}
            >
              <div className="flex items-center gap-1.5 leading-tight">
                <span className="text-xs tracking-tight">Week {weekNum}</span>
                {isActive && (
                  <span
                    className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold uppercase tracking-wider ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : 'bg-[#DB2777] text-white'
                    }`}
                  >
                    Active
                  </span>
                )}
              </div>
              <span
                className={`text-[10px] leading-tight block mt-0.5 font-medium ${
                  isSelected
                    ? 'text-white/85'
                    : isActive
                    ? 'text-[#DB2777] font-semibold'
                    : 'text-gray-500'
                }`}
              >
                {isActive ? 'Running Menu' : 'Preview'}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
