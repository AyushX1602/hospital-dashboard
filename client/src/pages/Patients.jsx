import { useState, useEffect } from 'react';
import {
  getPatients,
  confirmPatient,
  rejectPatient,
  arrivePatient,
  handoffPatient,
  outcomePatient,
  createPatient,
} from '../api';
import socket from '../socket';
import {
  Ambulance,
  Clock,
  MapPin,
  Phone,
  User,
  AlertCircle,
  CheckCircle,
  XCircle,
  ChevronDown,
  Plus,
  X,
  Loader2,
} from 'lucide-react';

const severityColors = {
  critical: 'bg-red-100 text-red-800 border-red-200',
  major: 'bg-amber-100 text-amber-800 border-amber-200',
  moderate: 'bg-blue-100 text-blue-800 border-blue-200',
  minor: 'bg-gray-100 text-gray-700 border-gray-200',
};

const statusColors = {
  incoming: 'bg-red-50 text-red-700',
  confirmed: 'bg-blue-50 text-blue-700',
  en_route: 'bg-amber-50 text-amber-700',
  arrived: 'bg-emerald-50 text-emerald-700',
  under_treatment: 'bg-purple-50 text-purple-700',
  admitted_icu: 'bg-pink-50 text-pink-700',
  discharged: 'bg-gray-50 text-gray-600',
  transferred: 'bg-gray-50 text-gray-600',
  rejected: 'bg-red-50 text-red-600',
};

function timeAgo(date) {
  if (!date) return '';
  const diff = (Date.now() - new Date(date).getTime()) / 1000;
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return new Date(date).toLocaleDateString();
}

export default function Patients() {
  const [patients, setPatients] = useState([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);
  const [actionLoading, setActionLoading] = useState('');
  const [showNewForm, setShowNewForm] = useState(false);

  const fetchPatients = async () => {
    try {
      const res = await getPatients(filter);
      setPatients(res.data.patients);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatients();
    socket.on('patient:incoming', fetchPatients);
    socket.on('patient:confirmed', fetchPatients);
    socket.on('patient:arrived', fetchPatients);
    socket.on('patient:statusUpdate', fetchPatients);
    return () => {
      socket.off('patient:incoming');
      socket.off('patient:confirmed');
      socket.off('patient:arrived');
      socket.off('patient:statusUpdate');
    };
  }, [filter]);

  const handleAction = async (action, id, data = {}) => {
    setActionLoading(`${action}-${id}`);
    try {
      if (action === 'confirm') await confirmPatient(id);
      else if (action === 'reject') await rejectPatient(id);
      else if (action === 'arrive') await arrivePatient(id, data);
      else if (action === 'handoff') await handoffPatient(id, data);
      else if (action === 'outcome') await outcomePatient(id, data);
      fetchPatients();
    } catch (err) {
      alert('Action failed: ' + (err.response?.data?.error || err.message));
    } finally {
      setActionLoading('');
    }
  };

  const filters = [
    { value: '', label: 'All' },
    { value: 'incoming,confirmed,en_route', label: 'Active' },
    { value: 'arrived,under_treatment,admitted_icu', label: 'In Care' },
    { value: 'discharged,transferred', label: 'Completed' },
  ];

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Patients</h1>
          <p className="text-sm text-gray-500">{patients.length} patients</p>
        </div>
        <button
          onClick={() => setShowNewForm(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 text-white text-sm font-semibold shadow-lg shadow-blue-200 hover:shadow-xl transition-all"
        >
          <Plus className="w-4 h-4" />
          New Patient Alert
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-2 flex-wrap">
        {filters.map((f) => (
          <button
            key={f.value}
            onClick={() => { setFilter(f.value); setLoading(true); }}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              filter === f.value
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Loading */}
      {loading ? (
        <div className="flex items-center justify-center h-32">
          <div className="w-8 h-8 border-3 border-gray-200 border-t-blue-600 rounded-full animate-spin" />
        </div>
      ) : patients.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
          <CheckCircle className="w-10 h-10 text-emerald-300 mx-auto mb-3" />
          <p className="text-gray-500">No patients found</p>
        </div>
      ) : (
        <div className="space-y-3">
          {patients.map((p) => (
            <div key={p._id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              {/* Row */}
              <div
                className="flex items-center gap-4 px-5 py-4 cursor-pointer hover:bg-gray-50/50 transition"
                onClick={() => setExpanded(expanded === p._id ? null : p._id)}
              >
                <div className={`w-3 h-3 rounded-full shrink-0 ${
                  p.severity === 'critical' ? 'bg-red-500 animate-pulse-soft' :
                  p.severity === 'major' ? 'bg-amber-500' :
                  p.severity === 'moderate' ? 'bg-blue-500' : 'bg-gray-400'
                }`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-gray-900">{p.patientId}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium border ${severityColors[p.severity]}`}>
                      {p.severity}
                    </span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColors[p.status]}`}>
                      {p.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 mt-0.5 truncate">{p.injuries}</p>
                </div>
                <span className="text-xs text-gray-400 shrink-0">{timeAgo(p.createdAt)}</span>
                <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform ${expanded === p._id ? 'rotate-180' : ''}`} />
              </div>

              {/* Expanded */}
              {expanded === p._id && (
                <div className="px-5 pb-5 pt-0 border-t border-gray-50 animate-fade-in">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                    {p.age && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <User className="w-4 h-4 text-gray-400" />
                        {p.age} / {p.gender} · {p.victims} victim(s)
                      </div>
                    )}
                    {p.incidentLocation && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <MapPin className="w-4 h-4 text-gray-400" />
                        {p.incidentLocation}
                      </div>
                    )}
                    {p.ambulanceId && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Ambulance className="w-4 h-4 text-gray-400" />
                        {p.ambulanceId} · {p.driverName}
                      </div>
                    )}
                    {p.driverContact && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Phone className="w-4 h-4 text-gray-400" />
                        {p.driverContact}
                      </div>
                    )}
                    {p.etaMinutes && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Clock className="w-4 h-4 text-gray-400" />
                        ETA: {p.etaMinutes} min
                      </div>
                    )}
                    {p.assignedBed && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <AlertCircle className="w-4 h-4 text-gray-400" />
                        Bed: {p.assignedBed} · Dr. {p.attendingDoctor}
                      </div>
                    )}
                  </div>

                  {/* Requirements */}
                  {p.requirements?.length > 0 && (
                    <div className="mt-4">
                      <p className="text-xs font-medium text-gray-500 mb-1.5">Requirements</p>
                      <div className="flex gap-2 flex-wrap">
                        {p.requirements.map((r, i) => (
                          <span key={i} className="text-xs px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-medium">
                            ✓ {r}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Handoff checklist */}
                  {p.handoff && p.status !== 'incoming' && p.status !== 'rejected' && (
                    <div className="mt-4">
                      <p className="text-xs font-medium text-gray-500 mb-1.5">Handoff Checklist</p>
                      <div className="grid grid-cols-2 gap-1.5">
                        {[
                          { key: 'vitalsRecorded', label: 'Vitals recorded' },
                          { key: 'historyReceived', label: 'History received' },
                          { key: 'scanScheduled', label: 'Scan scheduled' },
                          { key: 'familyContacted', label: 'Family contacted' },
                        ].map((item) => (
                          <div key={item.key} className="flex items-center gap-2 text-sm">
                            {p.handoff[item.key] ? (
                              <CheckCircle className="w-4 h-4 text-emerald-500" />
                            ) : (
                              <XCircle className="w-4 h-4 text-gray-300" />
                            )}
                            <span className={p.handoff[item.key] ? 'text-gray-700' : 'text-gray-400'}>
                              {item.label}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="mt-4 flex gap-2 flex-wrap">
                    {p.status === 'incoming' && (
                      <>
                        <button
                          onClick={() => handleAction('confirm', p._id)}
                          disabled={actionLoading === `confirm-${p._id}`}
                          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 transition disabled:opacity-50"
                        >
                          {actionLoading === `confirm-${p._id}` ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                          Confirm Ready
                        </button>
                        <button
                          onClick={() => handleAction('reject', p._id)}
                          disabled={actionLoading === `reject-${p._id}`}
                          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-100 text-red-700 text-sm font-medium hover:bg-red-200 transition disabled:opacity-50"
                        >
                          <XCircle className="w-4 h-4" />
                          Reject
                        </button>
                      </>
                    )}
                    {(p.status === 'confirmed' || p.status === 'en_route') && (
                      <button
                        onClick={() => handleAction('arrive', p._id, { assignedBed: `ER Bed ${Math.floor(Math.random() * 12) + 1}` })}
                        disabled={actionLoading === `arrive-${p._id}`}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition disabled:opacity-50"
                      >
                        {actionLoading === `arrive-${p._id}` ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                        Mark Arrived
                      </button>
                    )}
                    {p.status === 'arrived' && (
                      <button
                        onClick={() => handleAction('handoff', p._id, {
                          vitalsRecorded: true,
                          historyReceived: true,
                          scanScheduled: true,
                          familyContacted: true,
                        })}
                        disabled={actionLoading === `handoff-${p._id}`}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 text-white text-sm font-medium hover:bg-purple-700 transition disabled:opacity-50"
                      >
                        Complete Handoff
                      </button>
                    )}
                    {p.status === 'under_treatment' && (
                      <button
                        onClick={() => handleAction('outcome', p._id, {
                          status: 'discharged',
                          bedReleased: true,
                          outcomeNotes: 'Patient discharged after treatment',
                        })}
                        disabled={actionLoading === `outcome-${p._id}`}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 transition disabled:opacity-50"
                      >
                        Discharge
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* New Patient Modal */}
      {showNewForm && <NewPatientModal onClose={() => setShowNewForm(false)} onCreated={fetchPatients} />}
    </div>
  );
}

function NewPatientModal({ onClose, onCreated }) {
  const [form, setForm] = useState({
    severity: 'major',
    injuries: '',
    age: '',
    gender: 'M',
    incidentLocation: '',
    ambulanceId: '',
    driverName: '',
    driverContact: '',
    etaMinutes: 10,
    requirements: [],
  });
  const [saving, setSaving] = useState(false);

  const requirementOptions = ['Emergency bed', 'ICU bed', 'Neurosurgeon', 'Trauma Surgeon', 'CT Scan', 'MRI', 'Ventilator'];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createPatient({
        ...form,
        age: form.age ? parseInt(form.age) : undefined,
        etaMinutes: parseInt(form.etaMinutes),
      });
      onCreated();
      onClose();
    } catch (err) {
      alert('Failed: ' + (err.response?.data?.error || err.message));
    } finally {
      setSaving(false);
    }
  };

  const toggleReq = (r) => {
    setForm((prev) => ({
      ...prev,
      requirements: prev.requirements.includes(r)
        ? prev.requirements.filter((x) => x !== r)
        : [...prev.requirements, r],
    }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-auto m-4 animate-slide-down" style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <Ambulance className="w-5 h-5 text-red-500" />
            New Incoming Patient
          </h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 transition">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Severity</label>
              <select
                value={form.severity}
                onChange={(e) => setForm({ ...form, severity: e.target.value })}
                className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm focus:border-blue-500 outline-none"
              >
                <option value="minor">Minor</option>
                <option value="moderate">Moderate</option>
                <option value="major">Major</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">ETA (min)</label>
              <input
                type="number"
                value={form.etaMinutes}
                onChange={(e) => setForm({ ...form, etaMinutes: e.target.value })}
                className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm focus:border-blue-500 outline-none"
                min="1"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Injuries *</label>
            <input
              type="text"
              value={form.injuries}
              onChange={(e) => setForm({ ...form, injuries: e.target.value })}
              className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm focus:border-blue-500 outline-none"
              placeholder="e.g. Head trauma, fractures"
              required
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Age</label>
              <input
                type="number"
                value={form.age}
                onChange={(e) => setForm({ ...form, age: e.target.value })}
                className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm focus:border-blue-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
              <select
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
                className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm focus:border-blue-500 outline-none"
              >
                <option value="M">Male</option>
                <option value="F">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Ambulance</label>
              <input
                type="text"
                value={form.ambulanceId}
                onChange={(e) => setForm({ ...form, ambulanceId: e.target.value })}
                className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm focus:border-blue-500 outline-none"
                placeholder="AMB-ID"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Incident Location</label>
            <input
              type="text"
              value={form.incidentLocation}
              onChange={(e) => setForm({ ...form, incidentLocation: e.target.value })}
              className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm focus:border-blue-500 outline-none"
              placeholder="e.g. MG Road Junction, Pune"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Driver Name</label>
              <input
                type="text"
                value={form.driverName}
                onChange={(e) => setForm({ ...form, driverName: e.target.value })}
                className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm focus:border-blue-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Driver Contact</label>
              <input
                type="text"
                value={form.driverContact}
                onChange={(e) => setForm({ ...form, driverContact: e.target.value })}
                className="w-full px-3 py-2.5 rounded-lg border border-gray-300 text-sm focus:border-blue-500 outline-none"
                placeholder="+91-9876543210"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Requirements</label>
            <div className="flex gap-2 flex-wrap">
              {requirementOptions.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => toggleReq(r)}
                  className={`text-xs px-3 py-1.5 rounded-lg font-medium transition ${
                    form.requirements.includes(r)
                      ? 'bg-blue-100 text-blue-700 border border-blue-200'
                      : 'bg-gray-50 text-gray-600 border border-gray-200 hover:bg-gray-100'
                  }`}
                >
                  {form.requirements.includes(r) ? '✓ ' : ''}{r}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 text-white font-semibold text-sm shadow-lg shadow-blue-200 hover:shadow-xl transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Ambulance className="w-4 h-4" />}
            {saving ? 'Creating...' : 'Create Patient Alert'}
          </button>
        </form>
      </div>
    </div>
  );
}
