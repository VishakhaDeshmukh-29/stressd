import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

interface Props {
  probabilities: number[]; // [low_frac, medium_frac, high_frac] — fractions 0–1
}

const COLORS = ['hsl(142, 71%, 45%)', 'hsl(38, 92%, 50%)', 'hsl(0, 72%, 51%)'];
const LABELS = ['Low', 'Medium', 'High'];

export default function StressDistributionChart({ probabilities }: Props) {
  const data = LABELS.map((name, i) => {
    const raw = probabilities?.[i] ?? 0;
    // Handle both fraction (0–1) and percentage (0–100)
    const pct = raw <= 1 ? Math.round(raw * 1000) / 10 : Math.round(raw * 10) / 10;
    return { name, value: pct };
  });

  const hasData = data.some(d => d.value > 0);

  if (!hasData) {
    return (
      <div className="flex items-center justify-center h-[250px] text-muted-foreground text-sm">
        Run an analysis to see probability distribution
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={250}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius={55}
          outerRadius={85}
          paddingAngle={4}
          dataKey="value"
        >
          {data.map((_, i) => (
            <Cell key={`cell-${i}`} fill={COLORS[i % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip
          contentStyle={{
            background: 'hsl(222, 41%, 9%)',
            border: '1px solid hsl(222, 30%, 18%)',
            borderRadius: 8,
            color: 'hsl(210, 40%, 92%)',
          }}
          formatter={(value: number) => [`${value}%`, 'Probability']}
        />
        <Legend
          formatter={(value) => (
            <span style={{ color: 'hsl(210, 40%, 92%)' }}>{value}</span>
          )}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}