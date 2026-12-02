import React, { useState, useEffect } from 'react';
import { Bell, MapPin, Calendar, Filter, Search, ChevronRight, X } from 'lucide-react';
import { Button, Card, Input } from './components/UI';
import api from './services/api';
import { format } from 'date-fns';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';
import { useGlobal } from './context/GlobalContext';

export default function AlertsPage() {
  const { t } = useTranslation();
  const { alerts: globalAlerts } = useGlobal();
  const [apiAlerts, setApiAlerts] = useState<any[]>([]);
  const [filter, setFilter] = useState('');
  const [selectedAlert, setSelectedAlert] = useState<any | null>(null);

  useEffect(() => {
    fetchAlerts();
  }, []);

  const fetchAlerts = async () => {
    try {
      const res = await api.get('/alerts');
      setApiAlerts(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  // Merge API alerts and global context alerts
  const allAlerts = [...globalAlerts, ...apiAlerts];

  const filteredAlerts = allAlerts.filter(alert => 
    (alert.name || alert.type || '').toLowerCase().includes(filter.toLowerCase()) ||
    alert.status.toLowerCase().includes(filter.toLowerCase()) ||
    format(new Date(alert.timestamp), 'MMM d, yyyy h:mm a').toLowerCase().includes(filter.toLowerCase())
  );

  const selectedSensor = React.useMemo(() => {
    if (!selectedAlert) return null;
    if (selectedAlert.sensorData) return selectedAlert.sensorData;
    if (!selectedAlert.sensorSnapshot) return null;
    try {
      return JSON.parse(selectedAlert.sensorSnapshot);
    } catch {
      return null;
    }
  }, [selectedAlert]);

  return (
    <div className="p-6 lg:p-10 max-w-7xl mx-auto w-full h-full overflow-y-auto">
      <header className="mb-10">
        <h1 className="text-3xl font-black text-primary-dark tracking-tight uppercase">{t('alerts')}</h1>
        <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-1">Review and manage all past emergency notifications</p>
      </header>

      <Card className="mb-8 p-4 border-slate-200">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text"
              placeholder="Search by name, time, or status..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 outline-none focus:border-primary-blue focus:ring-2 focus:ring-primary-blue/20 transition-smooth text-sm"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </div>
          <Button variant="secondary" className="sm:w-auto rounded-xl">
            <Filter size={18} />
            Filter
          </Button>
        </div>
      </Card>

      <div className="bg-white rounded-[32px] border border-slate-200 overflow-hidden card-shadow">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 text-slate-400 text-[10px] font-black uppercase tracking-widest">
                <th className="px-6 py-4">Alert Details</th>
                <th className="px-6 py-4">Location</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAlerts.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-20 text-center text-slate-300 font-bold text-sm">
                    No alerts found matching your criteria
                  </td>
                </tr>
              ) : (
                filteredAlerts.map((alert, index) => (
                  <tr key={alert.id || index} className="hover:bg-slate-50 transition-smooth group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-red-100 text-red-600 rounded-xl flex items-center justify-center shadow-inner">
                          <Bell size={20} />
                        </div>
                        <div>
                          <p className="font-black text-primary-dark text-sm tracking-tight">{alert.name || alert.type || 'Fall Detected'}</p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1">
                            <Calendar size={10} />
                            {format(new Date(alert.timestamp), 'MMM d, yyyy • h:mm a')}
                          </p>
                          {alert.airbagStatus && (
                             <p className="text-[10px] font-bold text-blue-500 uppercase tracking-widest mt-1">
                                Airbag: {alert.airbagStatus}
                             </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                        <MapPin size={14} className="text-primary-blue" />
                        <span>{alert.latitude?.toFixed(4) || '0.0000'}, {alert.longitude?.toFixed(4) || '0.0000'}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-green-100 text-green-800">
                        {alert.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <Button onClick={() => setSelectedAlert(alert)} variant="ghost" size="sm" className="group-hover:translate-x-1 transition-smooth text-[10px] uppercase font-black tracking-widest text-primary-blue">
                        Details <ChevronRight size={16} />
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      {selectedAlert && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-6">
          <Card className="w-full max-w-2xl p-0 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h2 className="text-xl font-black text-primary-dark">{selectedAlert.name || 'Fall detected'}</h2>
                <p className="text-xs font-bold text-slate-400">{format(new Date(selectedAlert.timestamp), 'MMM d, yyyy h:mm:ss a')}</p>
              </div>
              <button onClick={() => setSelectedAlert(null)} className="rounded-xl p-2 text-slate-400 hover:bg-slate-100">
                <X size={18} />
              </button>
            </div>
            <div className="grid gap-4 p-5 md:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="mb-3 text-[10px] font-black uppercase tracking-widest text-slate-400">Fall Moment Sensors</p>
                {selectedSensor ? (
                  <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                    {['ax', 'ay', 'az', 'gx', 'gy', 'gz', 'magnitude'].map((key) => (
                      <div key={key} className="flex justify-between rounded-lg bg-white px-3 py-2">
                        <span className="text-slate-400">{key}</span>
                        <span className="font-black">{Number(selectedSensor[key] || 0).toFixed(key === 'magnitude' ? 3 : 2)}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm font-bold text-slate-400">No sensor snapshot stored for this alert.</p>
                )}
              </div>
              <div className="rounded-xl bg-slate-50 p-4 text-sm font-bold text-slate-600">
                <p className="mb-3 text-[10px] font-black uppercase tracking-widest text-slate-400">Details</p>
                <p>Movement: {selectedAlert.movementType || 'FALL_DETECTED'}</p>
                <p>Status: {selectedAlert.status}</p>
                <p>Latitude: {selectedAlert.latitude ?? 'Unavailable'}</p>
                <p>Longitude: {selectedAlert.longitude ?? 'Unavailable'}</p>
                <p className="mt-3 break-words text-xs text-slate-500">{selectedAlert.message}</p>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
