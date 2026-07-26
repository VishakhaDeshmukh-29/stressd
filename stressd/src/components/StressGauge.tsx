import { motion } from 'framer-motion';

interface StressGaugeProps {
  percentage: number;
  level: string;
}

export default function StressGauge({ percentage, level }: StressGaugeProps) {
  const radius = 80;
  const circumference = Math.PI * radius;
  const progress = (percentage / 100) * circumference;

  const getColor = () => {
    if (percentage <= 33) return 'hsl(142, 71%, 45%)';
    if (percentage <= 66) return 'hsl(38, 92%, 50%)';
    return 'hsl(0, 72%, 51%)';
  };

  const getGradientId = () => {
    if (percentage <= 33) return 'gaugeGreen';
    if (percentage <= 66) return 'gaugeYellow';
    return 'gaugeRed';
  };

  return (
    <div className="flex flex-col items-center">
      <svg width="200" height="130" viewBox="0 0 200 130">
        <defs>
          <linearGradient id="gaugeGreen" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="hsl(142, 71%, 55%)" />
            <stop offset="100%" stopColor="hsl(160, 60%, 40%)" />
          </linearGradient>
          <linearGradient id="gaugeYellow" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="hsl(38, 92%, 50%)" />
            <stop offset="100%" stopColor="hsl(25, 95%, 53%)" />
          </linearGradient>
          <linearGradient id="gaugeRed" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="hsl(0, 72%, 51%)" />
            <stop offset="100%" stopColor="hsl(350, 80%, 45%)" />
          </linearGradient>
          <filter id="gaugeShadow">
            <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor={getColor()} floodOpacity="0.5" />
          </filter>
        </defs>
        {/* Background arc */}
        <path
          d="M 20 110 A 80 80 0 0 1 180 110"
          fill="none"
          stroke="hsl(222, 30%, 15%)"
          strokeWidth="14"
          strokeLinecap="round"
        />
        {/* Progress arc with gradient */}
        <motion.path
          d="M 20 110 A 80 80 0 0 1 180 110"
          fill="none"
          stroke={`url(#${getGradientId()})`}
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference - progress }}
          transition={{ duration: 1.5, ease: 'easeOut' }}
          filter="url(#gaugeShadow)"
        />
      </svg>
      <div className="text-center -mt-10">
        <motion.div
          key={percentage}
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="text-5xl font-black text-foreground"
        >
          {percentage}%
        </motion.div>
        <div className="text-sm text-muted-foreground mt-1 font-medium">{level} Stress</div>
      </div>
    </div>
  );
}
