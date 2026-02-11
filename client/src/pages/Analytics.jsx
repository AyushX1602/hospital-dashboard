import { useState, useEffect } from 'react';
import { getTodayStats, getHistory } from '../api';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import {
  TrendingUp,
  Users,
  Clock,
  Activity,
  Ambulance,
  BarChart3,
} from 'lucide-react';

const SEVERITY_COLORS = {
  minor: '#9CA3AF',
  moderate: '#3B82F6',
  major: '#F59E0B',
  critical: '#EF4444',
};

export default function Analytics() {
  const [stats, setStats] = useState(null);
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(7);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, histRes] = await Promise.all([
          getTodayStats(),
          getHistory(days),
        ]);
        setStats(statsRes.data.stats);
        setHistory(histRes.data.history);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [days]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-3 border-gray-200 border-t-blue-600 rounded-full animate-spin" />
      </div>
    );
  }

  const severityData = stats?.severityBreakdown
    ? Object.entries(stats.severityBreakdown).map(([k, v]) => ({ name: k, value: v }))
    : [];

  const dailyPatientsData = history?.dailyPatients?.map((d) => ({
    date: d._id.split('-').slice(1).join('/'),
    patients: d.count,
  })) || [];

  const statCards = [
    { icon: Users, label: 'Patients Today', value: stats?.totalPatientsToday || 0, color: 'blue' },
    { icon: Ambulance, label: 'From EMERGE-AI', value: stats?.emergeAiPatients || 0, color: 'emerald' },
    { icon: Activity, label: 'Active Patients', value: stats?.activePatients || 0, color: 'amber' },
    { icon: Clock, label: 'Avg Wait (min)', value: stats?.avgWaitMinutes || 0, color: 'purple' },
    { icon: TrendingUp, label: 'Updates Today', value: stats?.capacityUpdatesToday || 0, color: 'pink' },
  ];

  const colorClasses = {
    blue: { bg: 'bg-blue-50', icon: 'text-blue-600' },
    emerald: { bg: 'bg-emerald-50', icon: 'text-emerald-600' },
    amber: { bg: 'bg-amber-50', icon: 'text-amber-600' },
    purple: { bg: 'bg-purple-50', icon: 'text-purple-600' },
    pink: { bg: 'bg-pink-50', icon: 'text-pink-600' },
  };

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
          <p className="text-sm text-gray-500">Hospital performance overview</p>
        </div>
        <select
          value={days}
          onChange={(e) => { setDays(parseInt(e.target.value)); setLoading(true); }}
          className="px-3 py-2 rounded-lg border border-gray-200 text-sm text-gray-600 focus:border-blue-500 outline-none"
        >
          <option value={7}>Last 7 days</option>
          <option value={14}>Last 14 days</option>
          <option value={30}>Last 30 days</option>
        </select>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {statCards.map((card) => (
          <div key={card.label} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
            <div className={`w-9 h-9 rounded-xl ${colorClasses[card.color].bg} flex items-center justify-center mb-3`}>
              <card.icon className={`w-4 h-4 ${colorClasses[card.color].icon}`} />
            </div>
            <div className="text-2xl font-bold text-gray-900">{card.value}</div>
            <p className="text-xs text-gray-400 mt-0.5">{card.label}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Patients Bar Chart */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-500" />
            Daily Patients
          </h3>
          {dailyPatientsData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={dailyPatientsData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="#9ca3af" />
                <YAxis tick={{ fontSize: 12 }} stroke="#9ca3af" allowDecimals={false} />
                <Tooltip
                  contentStyle={{ borderRadius: '12px', border: '1px solid #e5e7eb', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                />
                <Bar dataKey="patients" fill="#3B82F6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[250px] flex items-center justify-center text-sm text-gray-400">No data for this period</div>
          )}
        </div>

        {/* Severity Pie Chart */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Activity className="w-5 h-5 text-amber-500" />
            Severity Breakdown
          </h3>
          {severityData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={severityData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={90}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {severityData.map((entry) => (
                    <Cell key={entry.name} fill={SEVERITY_COLORS[entry.name] || '#9CA3AF'} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend
                  formatter={(value) => <span className="text-sm text-gray-600 capitalize">{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[250px] flex items-center justify-center text-sm text-gray-400">No data</div>
          )}
        </div>
      </div>
    </div>
  );
}
