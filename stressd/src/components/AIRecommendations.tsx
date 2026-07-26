import { motion } from 'framer-motion';
import { Moon, Coffee, Monitor, Droplets, Dumbbell, Sparkles, CheckCircle, AlertTriangle, Brain, Heart } from 'lucide-react';
import type { PredictionInput, PredictionResult } from '@/lib/stressModel';

interface Recommendation {
  icon: React.ElementType;
  text: string;
  severity: 'critical' | 'warning' | 'info';
}

function getRecommendations(input: PredictionInput, result: PredictionResult): Recommendation[] {
  const recs: Recommendation[] = [];

  // ✅ Always add stress-level based recs FIRST
  if (result.prediction === 'High') {
    recs.push({
      icon: AlertTriangle,
      text: 'High stress detected. Consider speaking to a healthcare professional if this persists for more than 2 weeks.',
      severity: 'critical',
    });
    recs.push({
      icon: Brain,
      text: 'Practice mindfulness meditation for 10 minutes daily — this can lower stress biomarkers by up to 23%.',
      severity: 'critical',
    });
  }

  if (result.prediction === 'Medium') {
    recs.push({
      icon: Heart,
      text: 'Moderate stress detected. Try 4-7-8 breathing: inhale 4s, hold 7s, exhale 8s. Repeat 4 times.',
      severity: 'warning',
    });
  }

  // ✅ Lifestyle-based recs
  if (input.sleep_hours < 7) {
    recs.push({
      icon: Moon,
      text: `You slept ${input.sleep_hours} hours. Aim for 7–9 hours — poor sleep raises cortisol by up to 37%.`,
      severity: 'warning',
    });
  }
  if (input.caffeine_mg > 200) {
    recs.push({
      icon: Coffee,
      text: `Your caffeine intake is ${input.caffeine_mg}mg — reduce to under 200mg. Switch to herbal teas after 2pm.`,
      severity: 'warning',
    });
  }
  if (input.screen_hours > 6) {
    recs.push({
      icon: Monitor,
      text: `${input.screen_hours} hours of screen time detected. Use the 20-20-20 rule: every 20 min, look 20 feet away for 20 seconds.`,
      severity: 'warning',
    });
  }
  if (input.water_liters < 2) {
    recs.push({
      icon: Droplets,
      text: `You consumed ${input.water_liters}L of water. Increase to at least 2L daily — dehydration amplifies stress hormones.`,
      severity: 'warning',
    });
  }
  if (input.exercise_min < 20) {
    recs.push({
      icon: Dumbbell,
      text: `Only ${input.exercise_min} minutes of exercise today. Even a 20-minute brisk walk significantly reduces cortisol.`,
      severity: 'warning',
    });
  }

  // ✅ Only show "Great job!" if Low stress AND all lifestyle is fine
  if (recs.length === 0 && result.prediction === 'Low') {
    recs.push({
      icon: CheckCircle,
      text: 'Great job! Your stress levels and lifestyle metrics are within healthy ranges. Keep it up!',
      severity: 'info',
    });
  }

  return recs;
}

interface Props {
  input: PredictionInput;
  result: PredictionResult;
}

export default function AIRecommendations({ input, result }: Props) {
  const recommendations = getRecommendations(input, result);

  const severityStyles = {
    critical: {
      card: 'bg-destructive/5 border border-destructive/25',
      icon: 'bg-destructive/15',
      text: 'text-destructive',
    },
    warning: {
      card: 'bg-warning/5 border border-warning/20',
      icon: 'bg-warning/15',
      text: 'text-warning',
    },
    info: {
      card: 'bg-success/5 border border-success/20',
      icon: 'bg-success/15',
      text: 'text-success',
    },
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="glass-card p-6"
    >
      <h3 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
        <Sparkles className="h-5 w-5 text-accent" />
        Recommendations
        {result.prediction === 'High' && (
          <span className="ml-auto text-xs font-semibold px-2 py-1 rounded-full bg-destructive/15 text-destructive">
            High Stress Alert
          </span>
        )}
        {result.prediction === 'Medium' && (
          <span className="ml-auto text-xs font-semibold px-2 py-1 rounded-full bg-warning/15 text-warning">
            Moderate Stress
          </span>
        )}
      </h3>
      <div className="space-y-3">
        {recommendations.map((rec, i) => {
          const Icon = rec.icon;
          const styles = severityStyles[rec.severity];
          return (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15 + i * 0.08 }}
              className={`flex items-start gap-3 p-3 rounded-lg ${styles.card}`}
            >
              <div className={`p-1.5 rounded-lg shrink-0 ${styles.icon}`}>
                <Icon className={`h-4 w-4 ${styles.text}`} />
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">{rec.text}</p>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}