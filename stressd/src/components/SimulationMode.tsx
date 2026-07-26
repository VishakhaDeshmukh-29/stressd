import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FlaskConical, ArrowRight, TrendingDown } from 'lucide-react';
import { predictStress, type PredictionInput, type PredictionResult } from '@/lib/stressModel';

interface Props {
  input: PredictionInput;
  currentResult: PredictionResult;
}

export default function SimulationMode({ input, currentResult }: Props) {
  const [simResult, setSimResult] = useState<PredictionResult | null>(null);

  const handleSimulate = () => {
    const improved: PredictionInput = {
      ...input,
      sleep_hours: Math.min(12, input.sleep_hours + 1),
      caffeine_mg: Math.max(0, input.caffeine_mg - 50),
      exercise_min: Math.min(120, input.exercise_min + 10),
      screen_hours: Math.max(0, input.screen_hours - 1),
      water_liters: Math.min(5, input.water_liters + 0.5),
    };
    setSimResult(predictStress(improved));
  };

  const diff = simResult ? currentResult.stress_percentage - simResult.stress_percentage : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.25 }}
      className="glass-card p-6"
    >
      <h3 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
        <FlaskConical className="h-5 w-5 text-accent" />
        What-If Simulation
      </h3>
      <p className="text-sm text-muted-foreground mb-4">
        See how improving your lifestyle by small amounts could reduce stress.
      </p>

      <button
        onClick={handleSimulate}
        className="flex items-center gap-2 px-5 py-2.5 rounded-xl gradient-primary text-primary-foreground font-semibold hover:opacity-90 transition-all hover:shadow-lg hover:shadow-primary/25 text-sm"
      >
        <FlaskConical className="h-4 w-4" />
        Simulate Improvement
      </button>

      <AnimatePresence>
        {simResult && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-5"
          >
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-secondary border border-border">
                <p className="text-xs text-muted-foreground mb-1">Current Stress</p>
                <p className="text-3xl font-black text-foreground">{currentResult.stress_percentage}%</p>
                <p className="text-xs text-muted-foreground mt-1">{currentResult.prediction}</p>
              </div>
              <div className="p-4 rounded-xl bg-success/5 border border-success/20">
                <p className="text-xs text-muted-foreground mb-1">Improved Stress</p>
                <p className="text-3xl font-black text-success">{simResult.stress_percentage}%</p>
                <p className="text-xs text-success mt-1">{simResult.prediction}</p>
              </div>
            </div>
            {diff > 0 && (
              <div className="mt-3 flex items-center gap-2 text-sm text-success">
                <TrendingDown className="h-4 w-4" />
                <span className="font-medium">Potential reduction of {diff}% stress</span>
              </div>
            )}
            <div className="mt-3 text-xs text-muted-foreground space-y-1">
              <p>Simulated changes: +1hr sleep, −50mg caffeine, +10min exercise, −1hr screen, +0.5L water</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
