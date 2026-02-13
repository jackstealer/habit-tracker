'use client';

import { useMemo } from 'react';
import { cn } from '@/lib/utils';
import { HeatmapData } from '@/types';

interface HeatmapCalendarProps {
  data: HeatmapData[];
  className?: string;
}

export default function HeatmapCalendar({ data, className }: HeatmapCalendarProps) {
  const { weeks, months } = useMemo(() => {
    const weeks: HeatmapData[][] = [];
    const months: { name: string; index: number }[] = [];

    let currentWeek: HeatmapData[] = [];
    let lastMonth = -1;

    // Pad the beginning to align with day of week
    const firstDate = data.length > 0 ? new Date(data[0].date) : new Date();
    const startPadding = firstDate.getDay();
    for (let i = 0; i < startPadding; i++) {
      currentWeek.push({ date: '', count: 0, level: 0 });
    }

    data.forEach((item, index) => {
      const date = new Date(item.date);
      const month = date.getMonth();
      const dayOfWeek = date.getDay();

      // Track month changes
      if (month !== lastMonth) {
        months.push({
          name: date.toLocaleString('default', { month: 'short' }),
          index: weeks.length,
        });
        lastMonth = month;
      }

      currentWeek.push(item);

      // New week starts on Sunday (0)
      if (dayOfWeek === 6 || index === data.length - 1) {
        weeks.push(currentWeek);
        currentWeek = [];
      }
    });

    return { weeks, months };
  }, [data]);

  const getLevelColor = (level: number) => {
    const colors = [
      'bg-gray-100 dark:bg-gray-800',
      'bg-green-200 dark:bg-green-900',
      'bg-green-300 dark:bg-green-700',
      'bg-green-400 dark:bg-green-500',
      'bg-green-500 dark:bg-green-400',
    ];
    return colors[level] || colors[0];
  };

  const dayLabels = ['', 'Mon', '', 'Wed', '', 'Fri', ''];

  return (
    <div className={cn('overflow-x-auto', className)}>
      {/* Month labels */}
      <div className="flex mb-1 ml-8">
        {months.map((month, index) => (
          <div
            key={`${month.name}-${index}`}
            className="text-xs text-gray-500 dark:text-gray-400"
            style={{
              marginLeft: index === 0 ? 0 : `${(month.index - (months[index - 1]?.index || 0)) * 14 - 20}px`,
            }}
          >
            {month.name}
          </div>
        ))}
      </div>

      <div className="flex">
        {/* Day labels */}
        <div className="flex flex-col gap-[3px] mr-2">
          {dayLabels.map((label, index) => (
            <div
              key={index}
              className="h-[11px] text-xs text-gray-500 dark:text-gray-400 flex items-center"
            >
              {label}
            </div>
          ))}
        </div>

        {/* Heatmap grid */}
        <div className="flex gap-[3px]">
          {weeks.map((week, weekIndex) => (
            <div key={weekIndex} className="flex flex-col gap-[3px]">
              {week.map((day, dayIndex) => (
                <div
                  key={`${weekIndex}-${dayIndex}`}
                  className={cn(
                    'w-[11px] h-[11px] rounded-sm transition-colors',
                    day.date ? getLevelColor(day.level) : 'bg-transparent'
                  )}
                  title={
                    day.date
                      ? `${new Date(day.date).toLocaleDateString()}: ${day.count} ${day.count === 1 ? 'habit' : 'habits'} completed`
                      : ''
                  }
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-end mt-2 gap-1 text-xs text-gray-500 dark:text-gray-400">
        <span>Less</span>
        {[0, 1, 2, 3, 4].map((level) => (
          <div
            key={level}
            className={cn('w-[11px] h-[11px] rounded-sm', getLevelColor(level))}
          />
        ))}
        <span>More</span>
      </div>
    </div>
  );
}
