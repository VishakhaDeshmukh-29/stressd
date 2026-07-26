import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { getFeatureImportances } from '@/lib/stressModel';

const labels: Record<string, string> = {
  sdnn: 'SDNN', rmssd: 'RMSSD', mean_rr: 'Mean RR',
  sleep_hours: 'Sleep', caffeine_mg: 'Caffeine', exercise_min: 'Exercise',
  screen_hours: 'Screen', water_liters: 'Water', social_score: 'Social',
};

const colors = [
  'hsl(199, 89%, 48%)', 'hsl(280, 65%, 60%)', 'hsl(142, 71%, 45%)',
  'hsl(38, 92%, 50%)', 'hsl(0, 72%, 51%)', 'hsl(199, 70%, 60%)',
  'hsl(280, 50%, 50%)', 'hsl(142, 50%, 55%)', 'hsl(38, 70%, 60%)',
];

export default function FeatureImportanceChart() {
  const importances = getFeatureImportances();
  const data = Object.entries(importances)
    .sort((a, b) => b[1] - a[1])
    .map(([key, value]) => ({
      name: labels[key] || key,
      importance: Math.round(value * 1000) / 10,
    }));

  return (
    <ResponsiveContainer width="100%" height={250}>
      <BarChart data={data} layout="vertical" margin={{ left: 10 }}>
        <XAxis type="number" tick={{ fill: 'hsl(215, 20%, 55%)', fontSize: 12 }} axisLine={false} tickLine={false} />
        <YAxis type="category" dataKey="name" tick={{ fill: 'hsl(210, 40%, 92%)', fontSize: 12 }} axisLine={false} tickLine={false} width={70} />
        <Tooltip
          contentStyle={{ background: 'hsl(222, 41%, 9%)', border: '1px solid hsl(222, 30%, 18%)', borderRadius: 8, color: 'hsl(210, 40%, 92%)' }}
          formatter={(value: number) => [`${value}%`, 'Importance']}
        />
        <Bar dataKey="importance" radius={[0, 4, 4, 0]}>
          {data.map((_, i) => (
            <Cell key={i} fill={colors[i % colors.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
