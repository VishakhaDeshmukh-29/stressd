import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Minus, Brain } from 'lucide-react';
import type { PredictionResult } from '@/lib/stressModel';

interface Props {
  current: PredictionResult;
  previous: PredictionResult | null;
}

export default function StressInsight({ current, previous }: Props) {
  const diff = previous ? current.stress_percentage - previous.stress_percentage : 0;
  const trend = !previous
    ? { icon: Brain, label: 'First Analysis', color: 'text-primary', bg: 'bg-primary/10 border-primary/20', message: 'This is your first analysis. Run another to see trends.' }
    : diff > 3
    ? { icon: TrendingUp, label: 'Increasing', color: 'text-destructive', bg: 'bg-destructive/10 border-destructive/20', message: `⚠️ Your stress increased by ${diff}% since last analysis.` }
    : diff < -3
    ? { icon: TrendingDown, label: 'Improving', color: 'text-success', bg: 'bg-success/10 border-success/20', message: `✅ Your stress decreased by ${Math.abs(diff)}% — great improvement!` }
    : { icon: Minus, label: 'Stable', color: 'text-muted-foreground', bg: 'bg-secondary border-border', message: 'Your stress level is stable compared to last analysis.' };

  const Icon = trend.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 }}
      className={`glass-card p-5 border ${trend.bg}`}
    >
      <div className="flex items-center gap-3">
        <div className={`p-2.5 rounded-xl ${trend.bg}`}>
          <Icon className={`h-5 w-5 ${trend.color}`} />
        </div>
        <div>
          <h4 className="text-sm font-semibold text-foreground flex items-center gap-2">
            Stress Insight
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${trend.bg} ${trend.color}`}>
              {trend.label}
            </span>
          </h4>
          <p className="text-sm text-muted-foreground mt-0.5">{trend.message}</p>
        </div>
      </div>
    </motion.div>
  );
}
