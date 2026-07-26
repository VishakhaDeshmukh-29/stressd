import { motion } from 'framer-motion';
import { BarChart3 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine, Cell, LabelList } from 'recharts';

export interface TrendPoint {
  attempt: number;
  stress: number;
  label: string;
}

const tooltipStyle = {
  background: 'hsl(222, 41%, 9%)',
  border: '1px solid hsl(222, 30%, 18%)',
  borderRadius: 8,
  color: 'hsl(210, 40%, 92%)',
};

interface Props {
  data: TrendPoint[];
}

export default function StressTrendGraph({ data }: Props) {
  if (data.length < 2) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="glass-card p-6"
    >
      <h3 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
        <BarChart3 className="h-5 w-5 text-primary" />
        Stress Trend Graph
      </h3>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={data}>
          <defs>
            <linearGradient id="barGradLow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(199, 89%, 48%)" />
              <stop offset="100%" stopColor="hsl(199, 89%, 28%)" />
            </linearGradient>
            <linearGradient id="barGradHigh" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(0, 72%, 51%)" />
              <stop offset="100%" stopColor="hsl(0, 72%, 31%)" />
            </linearGradient>
            <linearGradient id="barGradMed" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(45, 93%, 47%)" />
              <stop offset="100%" stopColor="hsl(45, 93%, 30%)" />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(222, 30%, 18%)" vertical={false} />
          <XAxis dataKey="label" tick={{ fill: 'hsl(215, 20%, 55%)', fontSize: 11 }} axisLine={false} />
          <YAxis tick={{ fill: 'hsl(215, 20%, 55%)', fontSize: 11 }} axisLine={false} domain={[0, 100]} />
          <Tooltip contentStyle={tooltipStyle} />
          <ReferenceLine
            y={70}
            stroke="hsl(0, 72%, 51%)"
            strokeDasharray="4 4"
            label={{ value: 'High Stress Zone', fill: 'hsl(0, 72%, 51%)', fontSize: 10, position: 'insideTopRight' }}
          />
          <Bar dataKey="stress" name="Stress %" radius={[4, 4, 0, 0]} maxBarSize={40}>
            <LabelList dataKey="stress" position="top" fill="hsl(215, 20%, 65%)" fontSize={11} formatter={(v: number) => `${v}%`} />
            {data.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={entry.stress >= 70 ? 'url(#barGradHigh)' : entry.stress >= 40 ? 'url(#barGradMed)' : 'url(#barGradLow)'}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </motion.div>
  );
}
