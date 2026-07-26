import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, Activity, TrendingUp, TrendingDown, Minus, AlertTriangle, Target, Zap } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, RadarChart, PolarGrid, PolarAngleAxis, Radar, ReferenceLine } from 'recharts';
import { format } from 'date-fns';
import { predictTrend, type PredictionResult } from '@/lib/stressModel';
import { getHistory, type HistoryEntry } from '@/lib/localHistory';

type PredictionRow = HistoryEntry;

const tooltipStyle = {
  background: 'hsl(222, 41%, 9%)',
  border: '1px solid hsl(222, 30%, 18%)',
  borderRadius: 8,
  color: 'hsl(210, 40%, 92%)',
};

export default function AnalyticsPage() {
  const [records, setRecords] = useState<PredictionRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const data = getHistory()
      .slice()
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    setRecords(data);
    setLoading(false);
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Activity className="h-8 w-8 text-primary animate-spin" />
    </div>
  );

  // Anomaly detection: mark spikes
  const trendData = records.map((r, i) => {
    const stress = r.stress_percentage;
    let isAnomaly = false;
    if (i >= 2) {
      const prevAvg = records.slice(Math.max(0, i - 3), i).reduce((s, p) => s + p.stress_percentage, 0) / Math.min(i, 3);
      isAnomaly = stress - prevAvg > 15;
    }
    return {
      date: format(new Date(r.created_at), 'MMM dd HH:mm'),
      stress,
      confidence: r.confidence_score,
      anomaly: isAnomaly,
    };
  });

  const anomalyCount = trendData.filter(d => d.anomaly).length;

  const avgStress = records.length ? Math.round(records.reduce((s, r) => s + r.stress_percentage, 0) / records.length) : 0;
  const avgConfidence = records.length ? Math.round(records.reduce((s, r) => s + r.confidence_score, 0) / records.length) : 0;
  const hiddenCount = records.filter(r => r.hidden_stress).length;

  const trend = predictTrend(records.map(r => ({
    prediction: r.prediction as 'Low' | 'Medium' | 'High',
    stress_percentage: r.stress_percentage,
    confidence_score: r.confidence_score,
    probabilities: [], explanation: '', feature_contributions: {},
    hidden_stress: false, hidden_stress_message: '', recommendations: [],
  })));

  const TrendIcon = trend.includes('Increasing') ? TrendingUp : trend.includes('Decreasing') ? TrendingDown : Minus;
  const trendColor = trend.includes('Increasing') ? 'text-destructive' : trend.includes('Decreasing') ? 'text-success' : 'text-warning';

  const latest = records[records.length - 1];
  const radarData = latest ? [
    { metric: 'SDNN', value: Math.min(100, (latest.sdnn / 100) * 100) },
    { metric: 'RMSSD', value: Math.min(100, (latest.rmssd / 80) * 100) },
    { metric: 'Sleep', value: (latest.sleep_hours / 12) * 100 },
    { metric: 'Exercise', value: (latest.exercise_min / 120) * 100 },
    { metric: 'Hydration', value: (latest.water_liters / 5) * 100 },
    { metric: 'Social', value: (latest.social_score / 10) * 100 },
  ] : [];

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-3xl font-extrabold text-foreground flex items-center gap-3 tracking-tight">
          <BarChart3 className="h-8 w-8 text-primary" />
          Analytics & Insights
        </h1>
        <p className="text-muted-foreground mt-1">Comprehensive stress trend analysis and predictions</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
        {[
          { label: 'Avg Stress Level', value: `${avgStress}%`, sub: `${records.length} analyses`, color: 'text-foreground' },
          { label: 'Avg Confidence', value: `${avgConfidence}%`, sub: 'Model certainty', color: 'text-primary' },
        ].map(card => (
          <div key={card.label} className="glass-card p-5 hover:scale-[1.02] transition-transform duration-300">
            <div className="text-sm text-muted-foreground mb-1">{card.label}</div>
            <div className={`text-3xl font-black ${card.color}`}>{card.value}</div>
            <div className="text-xs text-muted-foreground mt-1">{card.sub}</div>
          </div>
        ))}
        <div className="glass-card p-5 hover:scale-[1.02] transition-transform duration-300">
          <div className="text-sm text-muted-foreground mb-1">Stress Trend</div>
          <div className={`text-2xl font-black ${trendColor} flex items-center gap-2`}>
            <TrendIcon className="h-6 w-6" /> {trend}
          </div>
          <div className="text-xs text-muted-foreground mt-1">Next 3-7 day forecast</div>
        </div>
      <div className="glass-card p-5 hover:scale-[1.02] transition-transform duration-300">
          <div className="text-sm text-muted-foreground mb-1">Hidden Stress</div>
          <div className="text-3xl font-black text-warning flex items-center gap-2">
            <AlertTriangle className="h-6 w-6" /> {hiddenCount}
          </div>
          <div className="text-xs text-muted-foreground mt-1">Latent detections</div>
          {hiddenCount > 0 ? (
            <p className="text-xs text-warning/80 mt-2 leading-relaxed">
              HRV metrics appear normal but lifestyle indicators (poor sleep, high caffeine, or low social score) suggest underlying stress your body hasn't shown yet.
            </p>
          ) : (
            <p className="text-xs text-success/80 mt-2 leading-relaxed">
              No mismatch between HRV and lifestyle — your biometrics and habits are consistent.
            </p>
          )}
        </div>
        <div className="glass-card p-5 hover:scale-[1.02] transition-transform duration-300">
          <div className="text-sm text-muted-foreground mb-1">Stress Spikes</div>
          <div className={`text-3xl font-black flex items-center gap-2 ${anomalyCount > 0 ? 'text-destructive' : 'text-success'}`}>
            <Zap className="h-6 w-6" /> {anomalyCount}
          </div>
          <div className="text-xs text-muted-foreground mt-1">Anomalies detected</div>
          {anomalyCount > 0 ? (
            <p className="text-xs text-destructive/80 mt-2 leading-relaxed">
              Sudden stress increase of &gt;15% above recent average detected — could indicate acute triggers like sleep deprivation, excess caffeine, or emotional events.
            </p>
          ) : (
            <p className="text-xs text-success/80 mt-2 leading-relaxed">
              No sudden spikes — your stress levels have been changing gradually without abrupt jumps.
            </p>
          )}
        </div>
      </div>

      {records.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <BarChart3 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground text-lg">No data yet. Run analyses from the Dashboard to see trends here.</p>
        </div>
      ) : (
        <>
          {/* Main Line Chart — Stress Over Time */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-6">
            <h3 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2 flex-wrap">
              <TrendingUp className="h-5 w-5 text-primary" />
              Stress Level Over Time
              {anomalyCount > 0 && <span className="text-xs text-destructive bg-destructive/10 px-2 py-0.5 rounded-full">{anomalyCount} spike{anomalyCount > 1 ? 's' : ''}</span>}
              {/* Inline legend badges */}
              <span className="flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full" style={{ background: 'hsla(199, 89%, 48%, 0.15)', color: 'hsl(199, 89%, 48%)' }}>
                <span className="inline-block w-4 h-[3px] rounded-full" style={{ background: 'linear-gradient(90deg, hsl(199, 89%, 48%), hsl(280, 65%, 60%), hsl(0, 72%, 51%))' }} />
                Stress %
              </span>
              <span className="flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full" style={{ background: 'hsla(142, 71%, 45%, 0.15)', color: 'hsl(142, 71%, 45%)' }}>
                <span className="inline-block w-4 h-0 border-t-2 border-dashed rounded-full" style={{ borderColor: 'hsl(142, 71%, 45%)' }} />
                Confidence %
              </span>
              <span className="flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full" style={{ background: 'hsla(0, 72%, 51%, 0.15)', color: 'hsl(0, 72%, 51%)' }}>
                <span className="inline-block w-4 h-0 border-t-2 border-dashed rounded-full" style={{ borderColor: 'hsl(0, 72%, 51%)' }} />
                High Zone (70%)
              </span>
            </h3>
            <ResponsiveContainer width="100%" height={320}>
              <LineChart data={trendData}>
                <defs>
                  <linearGradient id="stressLineGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="hsl(199, 89%, 48%)" />
                    <stop offset="50%" stopColor="hsl(280, 65%, 60%)" />
                    <stop offset="100%" stopColor="hsl(0, 72%, 51%)" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(222, 30%, 18%)" />
                <XAxis dataKey="date" tick={{ fill: 'hsl(215, 20%, 55%)', fontSize: 11 }} axisLine={false} />
                <YAxis tick={{ fill: 'hsl(215, 20%, 55%)', fontSize: 11 }} axisLine={false} domain={[0, 100]} label={{ value: 'Stress %', angle: -90, position: 'insideLeft', fill: 'hsl(215, 20%, 55%)', fontSize: 12 }} />
                <Tooltip contentStyle={tooltipStyle} />
                <ReferenceLine y={70} stroke="hsl(0, 72%, 51%)" strokeDasharray="3 3" label={{ value: 'High', fill: 'hsl(0, 72%, 51%)', fontSize: 10 }} />
                <Line
                  type="monotone"
                  dataKey="stress"
                  stroke="url(#stressLineGrad)"
                  strokeWidth={3}
                  dot={(props: any) => {
                    const { cx, cy, payload } = props;
                    if (payload?.anomaly) {
                      return <circle key={`dot-${cx}`} cx={cx} cy={cy} r={6} fill="hsl(0, 72%, 51%)" stroke="hsl(0, 72%, 70%)" strokeWidth={2} />;
                    }
                    return <circle key={`dot-${cx}`} cx={cx} cy={cy} r={3} fill="hsl(199, 89%, 48%)" stroke="hsl(222, 41%, 9%)" strokeWidth={2} />;
                  }}
                  activeDot={{ r: 6, fill: 'hsl(280, 65%, 60%)' }}
                  name="Stress %"
                  animationDuration={1500}
                />
                <Line
                  type="monotone"
                  dataKey="confidence"
                  stroke="hsl(142, 71%, 45%)"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  dot={false}
                  name="Confidence %"
                  animationDuration={1500}
                />
              </LineChart>
            </ResponsiveContainer>
          </motion.div>

          {/* Radar */}
          {radarData.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="glass-card p-6">
              <h3 className="text-lg font-bold text-foreground mb-4 flex items-center gap-2">
                <Target className="h-5 w-5 text-accent" />
                Biometric Health Radar (Latest Analysis)
              </h3>
              <div className="max-w-lg mx-auto">
                <ResponsiveContainer width="100%" height={300}>
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="hsl(222, 30%, 18%)" />
                    <PolarAngleAxis dataKey="metric" tick={{ fill: 'hsl(210, 40%, 92%)', fontSize: 12 }} />
                    <Radar dataKey="value" stroke="hsl(199, 89%, 48%)" fill="hsl(199, 89%, 48%)" fillOpacity={0.15} strokeWidth={2} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </motion.div>
          )}

          {/* Clinical Insights */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="glass-card p-6">
            <h3 className="text-lg font-bold text-foreground mb-4">Clinical Insights</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-secondary/50 border border-border">
                <h4 className="font-semibold text-foreground mb-2">Stress Pattern</h4>
                <p className="text-sm text-muted-foreground">
                  {avgStress > 60 ? 'Average stress is elevated. Regular breaks and mindfulness practices are recommended.'
                    : avgStress > 30 ? 'Moderate stress levels detected. Lifestyle factors could use optimization.'
                    : 'Stress levels are well-managed. Maintain current healthy habits.'}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-secondary/50 border border-border">
                <h4 className="font-semibold text-foreground mb-2">Trend Forecast</h4>
                <p className="text-sm text-muted-foreground">
                  {trend.includes('Increasing') ? '⚠️ Stress is trending upward. Early intervention recommended.'
                    : trend.includes('Decreasing') ? '✅ Positive trend. Recent lifestyle changes are working.'
                    : '→ Stress levels are stable. Monitor for changes.'}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-secondary/50 border border-border">
                <h4 className="font-semibold text-foreground mb-2">Clinical Note</h4>
                <p className="text-sm text-muted-foreground">
                  {hiddenCount > 0
                    ? `${hiddenCount} hidden stress event(s) detected. HRV appears normal but lifestyle indicators suggest underlying stress.`
                    : 'No hidden stress patterns detected. HRV and lifestyle metrics are consistent.'}
                </p>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </div>
  );
}
