import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getHospital, getTodayStats, getActivity, getPatients } from '../api';
import socket from '../socket';
import {
  BedDouble,
  HeartPulse,
  Activity,
  Users,
  Clock,
  Ambulance,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  ChevronRight,
  Zap,
} from 'lucide-react';

function StatusBadge({ status }) {
  const map = {
    available: { bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-500', label: '🟢 Available' },
    busy: { bg: 'bg-amber-50', text: 'text-amber-700', dot: 'bg-amber-500', label: '🟡 Busy' },
    critical: { bg: 'bg-red-50', text: 'text-red-700', dot: 'bg-red-500', label: '🔴 Critical' },
  };
  const s = map[status] || map.available;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${s.bg} ${s.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot}`}></span>
      {s.label}
    </span>
  );
}

function ProgressBar({ value, max, color = 'emerald' }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  const colors = {
    emerald: 'from-emerald-400 to-emerald-600',
    amber: 'from-amber-400 to-amber-600',
    red: 'from-red-400 to-red-600',
    blue: 'from-blue-400 to-blue-600',
  };
  const barColor = pct > 60 ? colors.emerald : pct > 30 ? colors.amber : colors.red;
  return (
    <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
      <div
        className={`h-full bg-gradient-to-r ${barColor} rounded-full transition-all duration-700 ease-out relative overflow-hidden`}
        style={{ width: `${pct}%` }}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-[shimmer_2s_infinite]" />
      </div>
    </div>
  );
}

function timeAgo(date) {
  if (!date) return 'Never';
  const diff = (Date.now() - new Date(date).getTime()) / 1000;
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} hr ago`;
  return `${Math.floor(diff / 86400)} days ago`;
}

function actionLabel(action) {
  const labels = {
    capacity_update: 'Capacity updated',
    patient_confirmed: 'Patient confirmed',
    patient_arrived: 'Patient arrived',
    patient_discharged: 'Patient discharged',
    patient_rejected: 'Patient rejected',
    status_change: 'Status changed',
    patient_handoff: 'Handoff completed',
  };
  return labels[action] || action;
}

export default function Dashboard() {
  const [hospital, setHospital] = useState(null);
  const [stats, setStats] = useState(null);
  const [activities, setActivities] = useState([]);
  const [incomingPatients, setIncomingPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchData = async () => {
    try {
      const [hospRes, statsRes, actRes, patRes] = await Promise.all([
        getHospital(),
        getTodayStats(),
        getActivity(10),
        getPatients('incoming,confirmed,en_route'),
      ]);
      setHospital(hospRes.data.hospital);
      setStats(statsRes.data.stats);
      setActivities(actRes.data.activities);
      setIncomingPatients(patRes.data.patients);
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();

    socket.on('capacity:updated', (data) => {
      setHospital(data.hospital);
    });
    socket.on('patient:incoming', () => fetchData());
    socket.on('patient:confirmed', () => fetchData());
    socket.on('patient:arrived', () => fetchData());

    return () => {
      socket.off('capacity:updated');
      socket.off('patient:incoming');
      socket.off('patient:confirmed');
      socket.off('patient:arrived');
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-3 border-gray-200 border-t-blue-600 rounded-full animate-spin" />
      </div>
    );
  }

  const erPct = hospital ? Math.round((hospital.emergencyBeds.available / hospital.emergencyBeds.total) * 100) : 0;
  const icuPct = hospital ? Math.round((hospital.icuBeds.available / hospital.icuBeds.total) * 100) : 0;
  const lastUpdatedWarning = hospital && (Date.now() - new Date(hospital.lastUpdatedAt).getTime()) > 2 * 60 * 60 * 1000;

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{hospital?.name || 'Dashboard'}</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            ID: {hospital?.hospitalId} · {hospital?.address}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge status={hospital?.status} />
          <button
            onClick={() => navigate('/capacity')}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 text-white text-sm font-semibold shadow-lg shadow-blue-200 hover:shadow-xl hover:shadow-blue-300 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200"
          >
            <Zap className="w-4 h-4" />
            Quick Update
          </button>
        </div>
      </div>

      {/* Last updated warning */}
      {lastUpdatedWarning && (
        <div className="flex items-center gap-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>
            <strong>Capacity data is stale!</strong> Last updated {timeAgo(hospital?.lastUpdatedAt)}.
            <button onClick={() => navigate('/capacity')} className="ml-1 underline font-medium">Update now</button>
          </span>
        </div>
      )}

      {/* Capacity Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Emergency Beds */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
              <BedDouble className="w-5 h-5 text-blue-600" />
            </div>
            <span className="text-xs font-medium text-gray-400">Emergency</span>
          </div>
          <div className="text-3xl font-bold text-gray-900">
            {hospital?.emergencyBeds.available} <span className="text-lg font-normal text-gray-400">/ {hospital?.emergencyBeds.total}</span>
          </div>
          <ProgressBar value={hospital?.emergencyBeds.available} max={hospital?.emergencyBeds.total} />
          <p className="text-xs text-gray-400 mt-2">{erPct}% available</p>
        </div>

        {/* ICU Beds */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center">
              <HeartPulse className="w-5 h-5 text-purple-600" />
            </div>
            <span className="text-xs font-medium text-gray-400">ICU</span>
          </div>
          <div className="text-3xl font-bold text-gray-900">
            {hospital?.icuBeds.available} <span className="text-lg font-normal text-gray-400">/ {hospital?.icuBeds.total}</span>
          </div>
          <ProgressBar value={hospital?.icuBeds.available} max={hospital?.icuBeds.total} />
          <p className="text-xs text-gray-400 mt-2">{icuPct}% available</p>
        </div>

        {/* Patients Today */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center">
              <Users className="w-5 h-5 text-emerald-600" />
            </div>
            <span className="text-xs font-medium text-gray-400">Today</span>
          </div>
          <div className="text-3xl font-bold text-gray-900">{stats?.totalPatientsToday || 0}</div>
          <p className="text-sm text-gray-500 mt-1">Patients received</p>
          <p className="text-xs text-blue-600 mt-1 font-medium">{stats?.emergeAiPatients || 0} from EMERGE-AI</p>
        </div>

        {/* Active Patients */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center">
              <Activity className="w-5 h-5 text-amber-600" />
            </div>
            <span className="text-xs font-medium text-gray-400">Active</span>
          </div>
          <div className="text-3xl font-bold text-gray-900">{stats?.activePatients || 0}</div>
          <p className="text-sm text-gray-500 mt-1">Currently in care</p>
          <p className="text-xs text-gray-400 mt-1">Avg wait: {stats?.avgWaitMinutes || 0} min</p>
        </div>
      </div>

      {/* Bottom grid: Incoming Alerts + Activity Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Incoming Alerts */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-50">
            <h3 className="font-semibold text-gray-900 flex items-center gap-2">
              <Ambulance className="w-5 h-5 text-red-500" />
              Incoming Alerts
            </h3>
            <span className="text-xs text-gray-400">{incomingPatients.length} active</span>
          </div>
          <div className="divide-y divide-gray-50">
            {incomingPatients.length === 0 ? (
              <div className="p-8 text-center text-sm text-gray-400">
                <CheckCircle className="w-8 h-8 mx-auto mb-2 text-emerald-300" />
                No incoming patients
              </div>
            ) : (
              incomingPatients.map((p) => (
                <div
                  key={p._id}
                  className="flex items-center gap-4 px-5 py-3 hover:bg-gray-50 cursor-pointer transition"
                  onClick={() => navigate(`/patients`)}
                >
                  <div className={`w-3 h-3 rounded-full shrink-0 ${
                    p.severity === 'critical' ? 'bg-red-500 animate-pulse-soft' :
                    p.severity === 'major' ? 'bg-amber-500' :
                    'bg-emerald-500'
                  }`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{p.injuries}</p>
                    <p className="text-xs text-gray-400">ETA {p.etaMinutes} min · {p.severity} · {p.ambulanceId || 'N/A'}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-300" />
                </div>
              ))
            )}
          </div>
        </div>

        {/* Activity Feed */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-50">
            <h3 className="font-semibold text-gray-900 flex items-center gap-2">
              <Clock className="w-5 h-5 text-blue-500" />
              Recent Activity
            </h3>
            <span className="text-xs text-gray-400">{stats?.capacityUpdatesToday || 0} updates today</span>
          </div>
          <div className="divide-y divide-gray-50 max-h-72 overflow-auto">
            {activities.length === 0 ? (
              <div className="p-8 text-center text-sm text-gray-400">No recent activity</div>
            ) : (
              activities.map((act) => (
                <div key={act._id} className="flex items-start gap-3 px-5 py-3">
                  <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center shrink-0 mt-0.5">
                    <TrendingUp className="w-4 h-4 text-blue-500" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm text-gray-800">{actionLabel(act.action)}</p>
                    <p className="text-xs text-gray-400">
                      {act.userId?.name || 'System'} · {timeAgo(act.createdAt)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
