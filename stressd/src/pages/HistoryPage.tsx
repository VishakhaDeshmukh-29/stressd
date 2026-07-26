import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '@/hooks/useAuth';
import { History as HistoryIcon, Trash2, Heart, Activity, Zap, Calendar, User, Shield } from 'lucide-react';
import { format } from 'date-fns';
import { getHistory, deleteHistoryEntry, clearHistory, type HistoryEntry } from '@/lib/localHistory';

type PredictionRow = HistoryEntry;

export default function HistoryPage() {
  const [records, setRecords] = useState<PredictionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const { displayName } = useAuth();

  useEffect(() => {
    setRecords(getHistory());
    setLoading(false);
  }, []);

  const deleteRecord = (id: string) => {
    deleteHistoryEntry(id);
    setRecords(prev => prev.filter(r => r.id !== id));
  };

  const clearAll = () => {
    clearHistory();
    setRecords([]);
  };

  const getLevelColor = (prediction: string) => {
    if (prediction === 'Low') return 'text-success';
    if (prediction === 'Medium') return 'text-warning';
    return 'text-destructive';
  };

  const getLevelBg = (prediction: string) => {
    if (prediction === 'Low') return 'bg-success/10 border-success/30';
    if (prediction === 'Medium') return 'bg-warning/10 border-warning/30';
    return 'bg-destructive/10 border-destructive/30';
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <Activity className="h-8 w-8 text-primary animate-spin" />
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
            <HistoryIcon className="h-8 w-8 text-primary" />
            Prediction History
          </h1>
          <p className="text-muted-foreground mt-1">{records.length} analyses recorded</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="glass-card px-4 py-2 flex items-center gap-2">
            <User className="h-4 w-4 text-primary" />
            <span className="text-sm font-medium text-foreground">{displayName}</span>
          </div>
          {records.length > 0 && (
            <button
              onClick={clearAll}
              className="px-4 py-2 rounded-lg bg-destructive/10 text-destructive hover:bg-destructive/20 text-sm font-medium transition-colors flex items-center gap-2"
            >
              <Trash2 className="h-4 w-4" /> Clear All
            </button>
          )}
        </div>
        {records.length === 0 && <p className="text-muted-foreground text-sm">No history yet</p>}
      </div>

      {records.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <HistoryIcon className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground text-lg">No predictions yet. Run your first analysis from the Dashboard.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">
                  <span className="flex items-center gap-1.5"><User className="h-3.5 w-3.5" /> User</span>
                </th>
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">Stress Level</th>
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">
                  <span className="flex items-center gap-1.5"><Heart className="h-3.5 w-3.5" /> SDNN</span>
                </th>
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">
                  <span className="flex items-center gap-1.5"><Activity className="h-3.5 w-3.5" /> RMSSD</span>
                </th>
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">
                  <span className="flex items-center gap-1.5"><Zap className="h-3.5 w-3.5" /> Mean RR</span>
                </th>
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">
                  <span className="flex items-center gap-1.5"><Shield className="h-3.5 w-3.5" /> Confidence</span>
                </th>
                <th className="text-left py-3 px-4 text-muted-foreground font-medium">
                  <span className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" /> Date & Time</span>
                </th>
                <th className="py-3 px-4"></th>
              </tr>
            </thead>
            <tbody>
              {records.map((record, i) => (
                <motion.tr
                  key={record.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className="border-b border-border/50 hover:bg-secondary/30 transition-colors"
                >
                  <td className="py-3 px-4">
                    <span className="font-medium text-foreground">{displayName}</span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <span className={`px-2.5 py-1 rounded-full border text-xs font-semibold ${getLevelBg(record.prediction)} ${getLevelColor(record.prediction)}`}>
                        {record.prediction}
                      </span>
                      <span className="text-muted-foreground">— {record.stress_percentage}%</span>
                    </div>
                    {record.hidden_stress && (
                      <span className="text-xs text-warning bg-warning/10 px-2 py-0.5 rounded mt-1 inline-block">Hidden Stress</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-foreground font-mono">{record.sdnn} <span className="text-muted-foreground text-xs">ms</span></td>
                  <td className="py-3 px-4 text-foreground font-mono">{record.rmssd} <span className="text-muted-foreground text-xs">ms</span></td>
                  <td className="py-3 px-4 text-foreground font-mono">{record.mean_rr} <span className="text-muted-foreground text-xs">ms</span></td>
                  <td className="py-3 px-4">
                    <span className="text-primary font-semibold">{record.confidence_score}%</span>
                  </td>
                  <td className="py-3 px-4 text-muted-foreground text-xs whitespace-nowrap">
                    {format(new Date(record.created_at), 'MMM dd, yyyy HH:mm')}
                  </td>
                  <td className="py-3 px-4">
                    <button
                      onClick={() => deleteRecord(record.id)}
                      className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
