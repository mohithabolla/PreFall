import React, { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from './UI';
import api from '../services/api';
import { classifyMovement, MotionSample, MotionState } from '../utils/motionEngine';

const COLORS = ['#387ADF', '#50C4ED', '#333A73', '#FBA834', '#ef4444'];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white p-3 border border-slate-200 shadow-xl rounded-xl">
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{label}</p>
      <p className="text-sm font-black text-primary-dark">{payload[0].value}</p>
    </div>
  );
};

function stateLabel(state: MotionState) {
  return state.replace('_', ' ');
}

export default function Analytics() {
  const [readings, setReadings] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const fetchData = async () => {
      try {
        const [sensorRes, alertRes] = await Promise.all([api.get('/sensor/recent?limit=240'), api.get('/alerts')]);
        if (!active) return;
        setReadings(sensorRes.data);
        setAlerts(alertRes.data);
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchData();
    const interval = window.setInterval(fetchData, 2000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  const chartData = useMemo(
    () =>
      readings.map((reading) => ({
        time: new Date(reading.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        magnitude: Number(reading.magnitude.toFixed(3)),
        gyro: Number(reading.gyro.toFixed(1)),
      })),
    [readings],
  );

  const distributionData = useMemo(() => {
    const counts: Record<MotionState, number> = {
      IDLE: 0,
      WALKING: 0,
      RUNNING: 0,
      RANDOM_MOVEMENT: 0,
      FREE_FALL: 0,
      FALL_DETECTED: 0,
    };
    const history: MotionSample[] = [];
    let candidateImpactAt: number | null = null;

    for (const reading of readings) {
      const result = classifyMovement(reading, history, candidateImpactAt);
      candidateImpactAt = result.candidateImpactAt;
      counts[result.state] += 1;
      history.push({ magnitude: reading.magnitude, gyro: reading.gyro, timestamp: reading.timestamp });
      if (history.length > 20) history.shift();
    }

    return Object.entries(counts)
      .filter(([, value]) => value > 0)
      .map(([name, value]) => ({ name: stateLabel(name as MotionState), value }));
  }, [readings]);

  const fallTimeline = useMemo(() => {
    const buckets = new Map<string, number>();
    for (const alert of alerts) {
      const key = new Date(alert.timestamp).toLocaleDateString();
      buckets.set(key, (buckets.get(key) || 0) + 1);
    }
    return Array.from(buckets.entries()).map(([name, falls]) => ({ name, falls }));
  }, [alerts]);

  if (loading) {
    return <div className="p-6 text-sm font-bold text-slate-400">Loading real sensor analytics...</div>;
  }

  if (readings.length === 0) {
    return (
      <div className="p-6">
        <Card className="p-10 text-center">
          <p className="text-sm font-black uppercase tracking-widest text-slate-400">No ESP32 readings stored yet</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 p-6 bg-white">
      <Card className="h-80 flex flex-col border-slate-100 lg:col-span-2">
        <div className="p-4 border-b border-slate-50">
          <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Magnitude Trend</h3>
        </div>
        <div className="flex-1 p-4">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f8fafc" />
              <XAxis dataKey="time" hide />
              <YAxis domain={['auto', 'auto']} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="magnitude" stroke="#387ADF" fill="#50C4ED" fillOpacity={0.2} strokeWidth={3} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="h-80 flex flex-col border-slate-100">
        <div className="p-4 border-b border-slate-50">
          <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Movement Split</h3>
        </div>
        <div className="flex-1 p-4">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={distributionData} innerRadius={55} outerRadius={75} paddingAngle={8} dataKey="value" stroke="none">
                {distributionData.map((_entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="h-80 flex flex-col border-slate-100">
        <div className="p-4 border-b border-slate-50">
          <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Fall Events</h3>
        </div>
        <div className="flex-1 p-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={fallTimeline}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f8fafc" />
              <XAxis dataKey="name" hide />
              <YAxis allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="falls" fill="#ef4444" radius={[6, 6, 6, 6]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
