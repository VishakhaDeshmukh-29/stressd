import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Activity, Brain, Heart, Zap, Moon, Coffee, Dumbbell, Monitor, Droplets, Users, AlertTriangle, TrendingUp, Shield, FileText, Smile, Briefcase, Wifi, WifiOff } from 'lucide-react';
import { predictStress, type PredictionInput, type PredictionResult } from '@/lib/stressModel';
import { generateStressReport } from '@/lib/generateReport';
import { addHistoryEntry } from '@/lib/localHistory';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import StressGauge from '@/components/StressGauge';
import FeatureImportanceChart from '@/components/FeatureImportanceChart';
import StressDistributionChart from '@/components/StressDistributionChart';
import DoctorInterpretation from '@/components/DoctorInterpretation';
import AIRecommendations from '@/components/AIRecommendations';
import StressInsight from '@/components/StressInsight';
import StressTrendGraph, { type TrendPoint } from '@/components/StressTrendGraph';
import SimulationMode from '@/components/SimulationMode';
import ECGWave from '@/components/ECGWave';
import LiveHardwareWidget from '@/components/LiveHardwareWidget';

const BACKEND_URL = 'http://localhost:5000';
const HARDWARE_URL = 'http://localhost:5000/hardware/latest';
const SENSOR_POLL_MS = 2000;

interface HardwareSensorData {
  bpm: number; sdnn: number; rmssd: number; mean_rr: number;
  eda_mean: number; gsr_raw: number; connected: boolean;
}

async function tryBackendPredict(input: PredictionInput): Promise<PredictionResult | null> {
  try {
    const controller = new AbortController();
    const t = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(`${BACKEND_URL}/predict`, {
      method: 'POST',
      mode: 'cors',
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(input),
      signal: controller.signal,
    });
    clearTimeout(t);
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    if (!data) return null;
    const labelMap: Record<string, 'Low' | 'Medium' | 'High'> = {
      'Low': 'Low', 'low': 'Low', '0': 'Low',
      'Medium': 'Medium', 'medium': 'Medium', 'Moderate': 'Medium', '1': 'Medium',
      'High': 'High', 'high': 'High', 'Very High': 'High', '2': 'High', '3': 'High',
    };
    const prediction = labelMap[String(data.prediction)] ?? 'Medium';
    let probabilities = data.probabilities;
    if (!Array.isArray(probabilities) || probabilities.length < 3) {
      const win = (data.confidence_score ?? 70) / 100;
      const lose = (1 - win) / 2;
      probabilities = [
        prediction === 'Low' ? win : lose,
        prediction === 'Medium' ? win : lose,
        prediction === 'High' ? win : lose,
      ];
    }
    // Combine with local model for explanation/recommendations
    const local = predictStress(input);
    return {
      ...local,
      prediction,
      stress_percentage: data.stress_percentage ?? local.stress_percentage,
      confidence_score: data.confidence_score ?? local.confidence_score,
      probabilities,
    };
  } catch {
    return null;
  }
}

const defaultInput: PredictionInput = {
  sdnn: 40, rmssd: 30, mean_rr: 750,
  sleep_hours: 7, caffeine_mg: 150, exercise_min: 30,
  screen_hours: 6, water_liters: 2, social_score: 6,
  mood_rating: 6, work_hours: 8,
};

const inputFields = [
  { key: 'sdnn', label: 'SDNN', unit: 'ms', icon: Heart, min: 5, max: 100, step: 1, desc: 'Standard deviation of NN intervals', sensor: true },
  { key: 'rmssd', label: 'RMSSD', unit: 'ms', icon: Activity, min: 5, max: 80, step: 1, desc: 'Root mean square of successive differences', sensor: true },
  { key: 'mean_rr', label: 'Mean RR', unit: 'ms', icon: Zap, min: 400, max: 1100, step: 10, desc: 'Mean R-R interval duration', sensor: true },
  { key: 'sleep_hours', label: 'Sleep', unit: 'hrs', icon: Moon, min: 1, max: 12, step: 0.5, desc: 'Hours of sleep last night', sensor: false },
  { key: 'caffeine_mg', label: 'Caffeine', unit: 'mg', icon: Coffee, min: 0, max: 600, step: 25, desc: 'Daily caffeine intake', sensor: false },
  { key: 'exercise_min', label: 'Exercise', unit: 'min', icon: Dumbbell, min: 0, max: 120, step: 5, desc: 'Daily physical activity', sensor: false },
  { key: 'screen_hours', label: 'Screen Time', unit: 'hrs', icon: Monitor, min: 0, max: 18, step: 0.5, desc: 'Daily screen exposure', sensor: false },
  { key: 'water_liters', label: 'Water Intake', unit: 'L', icon: Droplets, min: 0.2, max: 5, step: 0.1, desc: 'Daily water consumption', sensor: false },
  { key: 'social_score', label: 'Social Wellbeing', unit: 'out of 10', icon: Users, min: 1, max: 10, step: 1, desc: 'Self-rated social connectedness', sensor: false },
  { key: 'mood_rating', label: 'Mood Rating', unit: 'out of 10', icon: Smile, min: 1, max: 10, step: 1, desc: 'Self-reported current mood', sensor: false },
  { key: 'work_hours', label: 'Work Hours', unit: 'hrs', icon: Briefcase, min: 0, max: 16, step: 0.5, desc: 'Daily working hours', sensor: false },
];

export default function Dashboard() {
  const [input, setInput] = useState<PredictionInput>(defaultInput);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [previousResult, setPreviousResult] = useState<PredictionResult | null>(null);
  const [trendData, setTrendData] = useState<TrendPoint[]>([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [sensorConnected, setSensorConnected] = useState(false);
  const [sensorBpm, setSensorBpm] = useState(0);
  const { user, displayName } = useAuth();
  const { toast } = useToast();

  // Poll hardware sensor and auto-fill HRV fields
  useEffect(() => {
    const poll = async () => {
      try {
        const controller = new AbortController();
        const t = setTimeout(() => controller.abort(), 1800);
        const res = await fetch(HARDWARE_URL, { signal: controller.signal, cache: 'no-store' });
        clearTimeout(t);
        if (!res.ok) { setSensorConnected(false); return; }
        const json = await res.json().catch(() => null) as HardwareSensorData | null;
        if (json && json.connected === true) {
          setSensorConnected(true);
          setSensorBpm(json.bpm ?? 0);
          setInput(prev => ({
            ...prev,
            sdnn:    (json.sdnn    > 0) ? parseFloat(json.sdnn.toFixed(1))    : prev.sdnn,
            rmssd:   (json.rmssd   > 0) ? parseFloat(json.rmssd.toFixed(1))   : prev.rmssd,
            mean_rr: (json.mean_rr > 0) ? parseFloat(json.mean_rr.toFixed(0)) : prev.mean_rr,
          }));
        } else {
          setSensorConnected(false);
        }
      } catch {
        setSensorConnected(false);
      }
    };
    poll();
    const id = setInterval(poll, SENSOR_POLL_MS);
    return () => clearInterval(id);
  }, []);

  const handleAnalyze = async () => {
    setAnalyzing(true);
    const backendResult = await tryBackendPredict(input);
    const prediction = backendResult ?? predictStress(input);
    if (backendResult) {
      toast({ title: 'Backend prediction', description: 'Used Flask ML server at localhost:5000' });
    } else {
      await new Promise(r => setTimeout(r, 400));
    }

    // Track trend
    setPreviousResult(result);
    setResult(prediction);
    setTrendData(prev => {
      const next = [...prev, {
        attempt: prev.length + 1,
        stress: prediction.stress_percentage,
        label: `#${prev.length + 1}`,
      }];
      return next.slice(-10);
    });

    try {
      addHistoryEntry({
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
        prediction: prediction.prediction,
        stress_percentage: prediction.stress_percentage,
        confidence_score: prediction.confidence_score,
        sdnn: input.sdnn,
        rmssd: input.rmssd,
        mean_rr: input.mean_rr,
        sleep_hours: input.sleep_hours,
        caffeine_mg: input.caffeine_mg,
        exercise_min: input.exercise_min,
        screen_hours: input.screen_hours,
        water_liters: input.water_liters,
        social_score: input.social_score,
        hidden_stress: prediction.hidden_stress,
      });
      toast({ title: 'Analysis complete', description: `Stress Level: ${prediction.prediction}` });
    } catch (e: any) {
      toast({ title: 'Save failed', description: e?.message ?? 'Could not save', variant: 'destructive' });
    }
    setAnalyzing(false);
  };

  const handleGenerateReport = () => {
    if (!result) return;
    generateStressReport({
      userName: displayName || 'Patient',
      input,
      result,
      generatedAt: new Date(),
    });
    toast({ title: 'Report generated', description: 'PDF downloaded successfully' });
  };

  const stressColor = !result ? 'primary' : result.prediction === 'Low' ? 'success' : result.prediction === 'Medium' ? 'warning' : 'destructive';

  return (
    <div className="max-w-7xl mx-auto space-y-8 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-foreground tracking-tight">Stress Analysis Dashboard</h1>
          <p className="text-muted-foreground mt-1">
            {sensorConnected
              ? 'Live sensor connected — HRV fields are auto-filled from your hardware'
              : 'Enter your biometrics and lifestyle data for AI-powered stress prediction'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {sensorConnected ? (
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-semibold border border-emerald-500/30">
              <Wifi className="h-3.5 w-3.5" /> Sensor Live
            </span>
          ) : (
            <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-muted text-muted-foreground text-xs font-semibold border border-border">
              <WifiOff className="h-3.5 w-3.5" /> No Sensor
            </span>
          )}
          {result && (
            <button
              onClick={handleGenerateReport}
              className="flex items-center gap-2 px-4 py-2 rounded-xl glass-card text-sm font-semibold text-muted-foreground hover:text-foreground hover:border-primary/30 transition-all"
            >
              <FileText className="h-4 w-4" />
              Generate Report
            </button>
          )}
        </div>
      </div>

      {/* Live ECG Wave - reacts to real sensor BPM if available, else stress prediction */}
      {(() => {
        const ecgBpm = sensorConnected && sensorBpm > 0
          ? sensorBpm
          : result
            ? result.prediction === 'High' ? 160 : result.prediction === 'Medium' ? 90 : 50
            : 72;
        const ecgColor = result
          ? result.prediction === 'High' ? 'hsl(0, 84%, 60%)'
            : result.prediction === 'Medium' ? 'hsl(38, 92%, 50%)'
            : 'hsl(142, 71%, 45%)'
          : 'hsl(199, 89%, 48%)';
        const ecgLabel = result
          ? result.prediction === 'High' ? 'Elevated'
            : result.prediction === 'Medium' ? 'Moderate'
            : 'Relaxed'
          : 'Resting';
        return (
          <div className="glass-card p-5 overflow-hidden">
            <div className="flex items-center gap-2 mb-3">
              <Heart className="h-5 w-5 text-destructive animate-pulse" />
              <h3 className="text-sm font-semibold text-muted-foreground">Live ECG Waveform</h3>
              {sensorConnected && sensorBpm > 0 && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 font-semibold">Real Sensor</span>
              )}
              <span className="ml-auto flex items-center gap-2">
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full" style={{ backgroundColor: ecgColor + '22', color: ecgColor }}>{ecgLabel}</span>
                <span className="text-xs text-muted-foreground font-mono">{ecgBpm} BPM</span>
              </span>
            </div>
            <ECGWave heartRate={ecgBpm} color={ecgColor} height={100} />
          </div>
        );
      })()}

      {/* Stress Insight */}
      {result && <StressInsight current={result} previous={previousResult} />}

      {/* Result Cards */}
      {result && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5"
        >
          <div className={`glass-card p-5 glow-${stressColor} group hover:scale-[1.02] transition-transform duration-300`}>
            <div className="flex items-center gap-3 mb-3">
              <div className={`p-2.5 rounded-xl bg-${stressColor}/20`}>
                <Brain className={`h-5 w-5 text-${stressColor}`} />
              </div>
              <span className="text-sm text-muted-foreground font-medium">Stress Level</span>
            </div>
            <div className={`text-4xl font-black text-${stressColor}`}>{result.stress_percentage}%</div>
            <div className="text-sm text-muted-foreground mt-1">{result.prediction} Stress</div>
          </div>

          <div className="glass-card p-5 group hover:scale-[1.02] transition-transform duration-300">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2.5 rounded-xl bg-primary/20">
                <Shield className="h-5 w-5 text-primary" />
              </div>
              <span className="text-sm text-muted-foreground font-medium">ML Confidence</span>
            </div>
            <div className="text-4xl font-black text-primary">{result.confidence_score}%</div>
            <div className="text-sm text-muted-foreground mt-1">Model certainty</div>
          </div>

          <div className="glass-card p-5 group hover:scale-[1.02] transition-transform duration-300">
            <div className="flex items-center gap-3 mb-3">
              <div className="p-2.5 rounded-xl bg-accent/20">
                <TrendingUp className="h-5 w-5 text-accent" />
              </div>
              <span className="text-sm text-muted-foreground font-medium">Prediction</span>
            </div>
            <div className="text-3xl font-black text-foreground">{result.prediction}</div>
            <div className="text-sm text-muted-foreground mt-1">ML Classification</div>
          </div>

          {result.hidden_stress && (
            <div className="glass-card p-5 border-warning/50 group hover:scale-[1.02] transition-transform duration-300">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2.5 rounded-xl bg-warning/20">
                  <AlertTriangle className="h-5 w-5 text-warning" />
                </div>
                <span className="text-sm text-warning font-semibold">Hidden Stress</span>
              </div>
              <div className="text-sm text-muted-foreground">{result.hidden_stress_message}</div>
            </div>
          )}
        </motion.div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Input Form */}
        <div className="lg:col-span-2 glass-card p-6">
          <h2 className="text-xl font-bold text-foreground mb-5 flex items-center gap-2">
            <Activity className="h-5 w-5 text-primary" />
            Biometric & Lifestyle Input
          </h2>
          {sensorConnected && (
            <div className="mb-4 flex items-start gap-2 px-3 py-2 rounded-lg bg-emerald-500/5 border border-emerald-500/20">
              <Wifi className="h-4 w-4 text-emerald-400 mt-0.5 shrink-0" />
              <p className="text-xs text-emerald-300">
                Hardware connected — SDNN, RMSSD and Mean RR are auto-filled from your pulse sensor.
                {sensorBpm > 0 ? ` Current BPM: ${sensorBpm}.` : ' Waiting for BPM (keep finger still on sensor)...'}
              </p>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {inputFields.map(({ key, label, unit, icon: Icon, min, max, step, desc, sensor }) => {
              const isFromSensor = sensor && sensorConnected;
              return (
                <div key={key} className="space-y-2 group">
                  <label className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                    <Icon className="h-4 w-4 text-primary" />
                    {label}
                    <span className="text-muted-foreground font-normal text-xs">({unit})</span>
                    {isFromSensor && (
                      <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 font-bold">LIVE</span>
                    )}
                  </label>
                  <input
                    type="number"
                    min={min}
                    max={max}
                    step={step}
                    value={input[key as keyof PredictionInput]}
                    readOnly={isFromSensor}
                    onChange={e => {
                      if (isFromSensor) return;
                      setInput(prev => ({ ...prev, [key]: parseFloat(e.target.value) || 0 }));
                    }}
                    className={`w-full px-3 py-2.5 border rounded-lg text-sm transition-all ${
                      isFromSensor
                        ? 'bg-emerald-500/5 border-emerald-500/30 text-emerald-300 cursor-default'
                        : 'bg-input border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 hover:border-primary/30'
                    }`}
                  />
                  <p className="text-xs text-muted-foreground">{isFromSensor ? '📡 Auto-filled from pulse sensor' : desc}</p>
                </div>
              );
            })}
          </div>

          <button
            onClick={handleAnalyze}
            disabled={analyzing}
            className="mt-7 w-full py-3.5 rounded-xl gradient-primary text-primary-foreground font-bold text-base flex items-center justify-center gap-2 hover:opacity-90 hover:shadow-lg hover:shadow-primary/25 transition-all disabled:opacity-50"
          >
            {analyzing ? (
              <>
                <Activity className="h-5 w-5 animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <Brain className="h-5 w-5" />
                Run Stress Analysis
              </>
            )}
          </button>
        </div>

        {/* Gauge + Live Sensor + Simulation */}
        <div className="space-y-6">
          <div className="glass-card p-6">
            <h3 className="text-lg font-bold text-foreground mb-4">Stress Gauge</h3>
            <StressGauge percentage={result?.stress_percentage ?? 0} level={result?.prediction ?? 'N/A'} />
          </div>
          <LiveHardwareWidget />
          {result && <SimulationMode input={input} currentResult={result} />}
        </div>
      </div>

      {/* AI Recommendations */}
      {result && <AIRecommendations input={input} result={result} />}

      {/* Stress Trend Graph */}
      <StressTrendGraph data={trendData} />

      {/* Charts Row */}
      {result && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 lg:grid-cols-2 gap-6"
        >
          <div className="glass-card p-6">
            <h3 className="text-lg font-bold text-foreground mb-4">Feature Importance (Explainable AI)</h3>
            <FeatureImportanceChart />
          </div>
          <div className="glass-card p-6">
            <h3 className="text-lg font-bold text-foreground mb-4">Prediction Probability Distribution</h3>
            <StressDistributionChart probabilities={result.probabilities} />
          </div>
        </motion.div>
      )}

      {/* Doctor Interpretation */}
      {result && <DoctorInterpretation result={result} input={input} />}
    </div>
  );
}
