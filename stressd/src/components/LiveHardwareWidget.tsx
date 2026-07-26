import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, Activity, Zap, Wifi, WifiOff, RefreshCw, Brain } from 'lucide-react';

interface HardwareData {
  gsr_raw: number;
  eda_mean: number;
  bpm: number;
  sdnn: number;
  rmssd: number;
  mean_rr: number;
  connected: boolean;
}

const HARDWARE_URL = 'http://localhost:5000/hardware/latest';
const POLL_INTERVAL = 1500;
const MAX_HISTORY = 30;

function getEdaLabel(eda: number): { label: string; color: string } {
  if (eda < 0.3) return { label: 'Calm',     color: 'text-emerald-400' };
  if (eda < 0.5) return { label: 'Mild',     color: 'text-yellow-400'  };
  if (eda < 0.7) return { label: 'Elevated', color: 'text-orange-400'  };
  return               { label: 'High',      color: 'text-red-400'     };
}

function getStressColor(eda: number): string {
  if (eda < 0.3) return '#34d399';
  if (eda < 0.5) return '#fbbf24';
  if (eda < 0.7) return '#fb923c';
  return '#f87171';
}

function getBpmStatus(bpm: number): { label: string; color: string } {
  if (bpm === 0)  return { label: 'Detecting...', color: 'text-muted-foreground' };
  if (bpm < 60)   return { label: 'Low',          color: 'text-blue-400'         };
  if (bpm < 100)  return { label: 'Normal',       color: 'text-emerald-400'      };
  if (bpm < 120)  return { label: 'Elevated',     color: 'text-yellow-400'       };
  return            { label: 'High',              color: 'text-red-400'          };
}

function Sparkline({ data, color }: { data: number[]; color: string }) {
  if (data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const w = 120, h = 32;
  const points = data.map((v, i) => {
    const x = (i / (data.length - 1)) * w;
    const y = h - ((v - min) / range) * (h - 4) - 2;
    return `${x},${y}`;
  }).join(' ');
  const last = data[data.length - 1];
  const lx = w;
  const ly = h - ((last - min) / range) * (h - 4) - 2;
  return (
    <svg width={w} height={h} style={{ overflow: 'visible' }}>
      <polyline points={points} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.8" />
      <circle cx={lx} cy={ly} r="2.5" fill={color} />
    </svg>
  );
}

function PulseRing({ active, color }: { active: boolean; color: string }) {
  return (
    <div className="relative flex items-center justify-center" style={{ width: 36, height: 36 }}>
      {active && (
        <motion.div
          className="absolute rounded-full"
          style={{ width: 36, height: 36, border: `1.5px solid ${color}` }}
          animate={{ scale: [1, 1.6], opacity: [0.6, 0] }}
          transition={{ duration: 1, repeat: Infinity, ease: 'easeOut' }}
        />
      )}
      <div className="rounded-full flex items-center justify-center" style={{ width: 28, height: 28, background: `${color}18` }}>
        <Heart className="h-4 w-4" style={{ color }} fill={active ? color : 'none'} />
      </div>
    </div>
  );
}

export default function LiveHardwareWidget() {
  const [data, setData] = useState<HardwareData | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [edaHistory, setEdaHistory] = useState<number[]>([]);
  const [bpmHistory, setBpmHistory] = useState<number[]>([]);
  const [heartbeat, setHeartbeat] = useState(false);
  const prevBpm = useRef(0);

  const fetchData = async () => {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 2500);
      const res = await fetch(HARDWARE_URL, { signal: controller.signal, cache: 'no-store' });
      clearTimeout(timeout);
      if (!res.ok) { setIsConnected(false); setData(null); return; }
      const json = await res.json().catch(() => null) as HardwareData | null;
      if (json && json.connected === true) {
        setData(json);
        setIsConnected(true);
        setLastUpdated(new Date());
        setEdaHistory(prev => [...prev, json.eda_mean ?? 0].slice(-MAX_HISTORY));
        if ((json.bpm ?? 0) > 0) {
          setBpmHistory(prev => [...prev, json.bpm].slice(-MAX_HISTORY));
          if (json.bpm !== prevBpm.current) {
            setHeartbeat(true);
            setTimeout(() => setHeartbeat(false), 400);
            prevBpm.current = json.bpm;
          }
        }
      } else {
        setIsConnected(false);
        setData(null);
      }
    } catch {
      setIsConnected(false);
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, POLL_INTERVAL);
    return () => clearInterval(interval);
  }, []);

  const edaInfo = data ? getEdaLabel(data.eda_mean) : null;
  const bpmStatus = data ? getBpmStatus(data.bpm) : null;
  const stressColor = data ? getStressColor(data.eda_mean) : '#888';
  const edaBarWidth = data ? Math.min(100, (data.eda_mean ?? 0) * 100) : 0;

  if (loading) {
    return (
      <div className="glass-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <div className="h-2 w-2 rounded-full bg-muted animate-pulse" />
          <h3 className="text-sm font-semibold text-foreground">Live Sensor Feed</h3>
        </div>
        <div className="space-y-3">
          {[1, 2, 3].map(i => <div key={i} className="h-10 rounded-lg bg-muted/40 animate-pulse" />)}
        </div>
      </div>
    );
  }

  if (!isConnected) {
    return (
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <WifiOff className="h-4 w-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold text-foreground">Live Sensor Feed</h3>
          <span className="ml-auto text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">Offline</span>
        </div>
        <div className="flex flex-col items-center gap-3 py-4 text-center">
          <div className="p-3 rounded-xl bg-muted/40">
            <Activity className="h-6 w-6 text-muted-foreground" />
          </div>
          <p className="text-sm text-muted-foreground">Hardware not connected</p>
          <p className="text-xs text-muted-foreground/60">
            Run <code className="bg-muted px-1 py-0.5 rounded text-xs">python serial_bridge.py</code> to start
          </p>
          <button onClick={fetchData} className="mt-1 flex items-center gap-1.5 text-xs text-accent hover:text-accent/80 transition-colors">
            <RefreshCw className="h-3 w-3" /> Retry
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-5 space-y-4">
      <div className="flex items-center gap-2">
        <motion.div className="h-2 w-2 rounded-full bg-emerald-400" animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 2, repeat: Infinity }} />
        <h3 className="text-sm font-semibold text-foreground">Live Sensor Feed</h3>
        <span className="ml-auto text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400">Live</span>
      </div>

      <div className="rounded-xl border border-border/50 bg-card/40 p-3 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PulseRing active={heartbeat && (data?.bpm ?? 0) > 0} color="#f87171" />
            <div>
              <p className="text-xs text-muted-foreground">Heart Rate</p>
              <div className="flex items-baseline gap-1">
                <AnimatePresence mode="wait">
                  <motion.span key={data?.bpm} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }} className="text-xl font-bold text-foreground">
                    {data?.bpm ?? 0}
                  </motion.span>
                </AnimatePresence>
                <span className="text-xs text-muted-foreground">BPM</span>
              </div>
            </div>
          </div>
          <div className="text-right">
            <span className={`text-xs font-medium ${bpmStatus?.color}`}>{bpmStatus?.label}</span>
            <div className="mt-1"><Sparkline data={bpmHistory} color="#f87171" /></div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {[
          { label: 'SDNN',    value: data?.sdnn?.toFixed(1)    ?? '—', unit: 'ms', icon: Brain,    color: '#a78bfa' },
          { label: 'RMSSD',   value: data?.rmssd?.toFixed(1)   ?? '—', unit: 'ms', icon: Activity, color: '#60a5fa' },
          { label: 'Mean RR', value: data?.mean_rr?.toFixed(0) ?? '—', unit: 'ms', icon: Zap,      color: '#34d399' },
        ].map(({ label, value, unit, icon: Icon, color }) => (
          <div key={label} className="rounded-lg bg-card/40 border border-border/40 p-2.5 flex flex-col gap-1">
            <div className="flex items-center gap-1">
              <Icon className="h-3 w-3" style={{ color }} />
              <span className="text-xs text-muted-foreground">{label}</span>
            </div>
            <div className="flex items-baseline gap-0.5">
              <span className="text-sm font-bold text-foreground">{value}</span>
              <span className="text-xs text-muted-foreground">{unit}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-border/50 bg-card/40 p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg" style={{ background: `${stressColor}18` }}>
              <Zap className="h-3.5 w-3.5" style={{ color: stressColor }} />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Skin Conductance (EDA)</p>
              <p className="text-xs font-medium text-foreground">
                GSR Raw: <span className="font-bold">{data?.gsr_raw ?? 0}</span>
              </p>
            </div>
          </div>
          <div className="text-right">
            <span className={`text-xs font-semibold ${edaInfo?.color}`}>{edaInfo?.label}</span>
            <p className="text-xs text-muted-foreground mt-0.5">{data?.eda_mean?.toFixed(4) ?? '0.0000'}</p>
          </div>
        </div>

        <div>
          <div className="flex justify-between text-xs text-muted-foreground mb-1">
            <span>Calm</span><span>High</span>
          </div>
          <div className="h-2 rounded-full bg-muted/50 overflow-hidden">
            <motion.div className="h-full rounded-full" style={{ background: stressColor }} animate={{ width: `${edaBarWidth}%` }} transition={{ duration: 0.6, ease: 'easeOut' }} />
          </div>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">EDA trend</span>
          <Sparkline data={edaHistory} color={stressColor} />
        </div>
      </div>

      {lastUpdated && (
        <div className="flex items-center gap-1.5 justify-end">
          <Wifi className="h-3 w-3 text-muted-foreground/50" />
          <p className="text-xs text-muted-foreground/50">Updated {lastUpdated.toLocaleTimeString()}</p>
        </div>
      )}
    </motion.div>
  );
}
