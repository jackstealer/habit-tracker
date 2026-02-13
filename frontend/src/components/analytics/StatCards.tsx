'use client';

import { motion } from 'framer-motion';
import { TrendingUp, Target, Flame, CheckCircle } from 'lucide-react';
import { Card, CardContent, ProgressBar } from '@/components/ui';
import { DashboardStats } from '@/types';
import { cn } from '@/lib/utils';

interface StatCardsProps {
  stats: DashboardStats;
}

export default function StatCards({ stats }: StatCardsProps) {
  const cards = [
    {
      title: "Today's Progress",
      value: `${stats.today.completed}/${stats.today.total}`,
      subtitle: `${stats.today.percentage}% complete`,
      icon: CheckCircle,
      color: 'text-green-500',
      bgColor: 'bg-green-50 dark:bg-green-900/20',
      progress: stats.today.percentage,
    },
    {
      title: 'Current Streak',
      value: `${stats.streaks.average}`,
      subtitle: 'days average',
      icon: Flame,
      color: 'text-orange-500',
      bgColor: 'bg-orange-50 dark:bg-orange-900/20',
    },
    {
      title: 'Best Streak',
      value: `${stats.streaks.best}`,
      subtitle: 'days record',
      icon: TrendingUp,
      color: 'text-purple-500',
      bgColor: 'bg-purple-50 dark:bg-purple-900/20',
    },
    {
      title: 'Weekly Rate',
      value: `${stats.weekly.percentage}%`,
      subtitle: `${stats.weekly.completed}/${stats.weekly.total} this week`,
      icon: Target,
      color: 'text-blue-500',
      bgColor: 'bg-blue-50 dark:bg-blue-900/20',
      progress: stats.weekly.percentage,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card, index) => (
        <motion.div
          key={card.title}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: index * 0.1 }}
        >
          <Card className="h-full">
            <CardContent className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                    {card.title}
                  </p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                    {card.value}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                    {card.subtitle}
                  </p>
                </div>
                <div className={cn('p-3 rounded-xl', card.bgColor)}>
                  <card.icon className={cn('w-6 h-6', card.color)} />
                </div>
              </div>
              {card.progress !== undefined && (
                <div className="mt-4">
                  <ProgressBar value={card.progress} size="sm" />
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}
