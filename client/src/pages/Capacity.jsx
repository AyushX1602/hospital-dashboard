import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getHospital, updateCapacity } from '../api';
import {
  Minus,
  Plus,
  Check,
  Loader2,
  BedDouble,
  HeartPulse,
  Stethoscope,
  Monitor,
  ArrowLeft,
  CheckCircle,
} from 'lucide-react';

export default function Capacity() {
  const [hospital, setHospital] = useState(null);
  const [erAvail, setErAvail] = useState(0);
  const [icuAvail, setIcuAvail] = useState(0);
  const [specialists, setSpecialists] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [status, setStatus] = useState('available');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    getHospital().then((res) => {
      const h = res.data.hospital;
      setHospital(h);
      setErAvail(h.emergencyBeds.available);
      setIcuAvail(h.icuBeds.available);
      setSpecialists(h.specialists.map((s) => ({ ...s })));
      setEquipment(h.equipment.map((e) => ({ ...e })));
      setStatus(h.status);
      setNotes(h.notes || '');
      setLoading(false);
    });
  }, []);

  const handleSubmit = async () => {
    setSaving(true);
    try {
      await updateCapacity({
        emergencyBeds: { available: erAvail },
        icuBeds: { available: icuAvail },
        specialists: specialists.map(({ name, available }) => ({ name, available })),
        equipment: equipment.map(({ name, available, count }) => ({ name, available, count })),
        status,
        notes,
      });
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        navigate('/');
      }, 1500);
    } catch (err) {
      alert('Update failed: ' + (err.response?.data?.error || err.message));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-3 border-gray-200 border-t-blue-600 rounded-full animate-spin" />
      </div>
    );
  }

  // Success overlay
  if (success) {
    return (
      <div className="flex flex-col items-center justify-center h-64 animate-fade-in">
        <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mb-4">
          <CheckCircle className="w-8 h-8 text-emerald-600" />
        </div>
        <h2 className="text-xl font-bold text-gray-900">Capacity Updated!</h2>
        <p className="text-sm text-gray-500 mt-1">Changes broadcasted to control room</p>
      </div>
    );
  }

  const erTotal = hospital.emergencyBeds.total;
  const icuTotal = hospital.icuBeds.total;
  const erPct = Math.round((erAvail / erTotal) * 100);
  const icuPct = Math.round((icuAvail / icuTotal) * 100);

  const statusOptions = [
    { value: 'available', label: 'Available', desc: 'Accepting all patients', color: 'emerald' },
    { value: 'busy', label: 'Busy', desc: 'Limited capacity', color: 'amber' },
    { value: 'critical', label: 'Critical', desc: 'Emergency only', color: 'red' },
  ];

  return (
    <div className="animate-fade-in max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate('/')} className="p-2 rounded-lg hover:bg-gray-100 transition">
          <ArrowLeft className="w-5 h-5 text-gray-600" />
        </button>
        <div>
          <h1 className="text-xl font-bold text-gray-900">Quick Capacity Update</h1>
          <p className="text-sm text-gray-500">{hospital.name}</p>
        </div>
      </div>

      <div className="space-y-6">
        {/* Emergency Beds */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-4">
            <BedDouble className="w-5 h-5 text-blue-600" />
            <h3 className="font-semibold text-gray-900">Emergency Beds Available</h3>
          </div>
          <div className="flex items-center gap-5 mb-3">
            <button
              onClick={() => setErAvail(Math.max(0, erAvail - 1))}
              className="w-11 h-11 rounded-xl border-2 border-gray-200 flex items-center justify-center hover:border-blue-500 hover:bg-blue-50 active:scale-95 transition-all"
            >
              <Minus className="w-5 h-5 text-gray-600" />
            </button>
            <div className="text-center">
              <span className="text-4xl font-bold text-blue-600">{erAvail}</span>
              <span className="text-lg text-gray-400 ml-2">/ {erTotal} total</span>
            </div>
            <button
              onClick={() => setErAvail(Math.min(erTotal, erAvail + 1))}
              className="w-11 h-11 rounded-xl border-2 border-gray-200 flex items-center justify-center hover:border-blue-500 hover:bg-blue-50 active:scale-95 transition-all"
            >
              <Plus className="w-5 h-5 text-gray-600" />
            </button>
          </div>
          <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                erPct > 60 ? 'bg-emerald-500' : erPct > 30 ? 'bg-amber-500' : 'bg-red-500'
              }`}
              style={{ width: `${erPct}%` }}
            />
          </div>
          <p className="text-xs text-gray-400 mt-1.5">{erPct}% available</p>
        </div>

        {/* ICU Beds */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-4">
            <HeartPulse className="w-5 h-5 text-purple-600" />
            <h3 className="font-semibold text-gray-900">ICU Beds Available</h3>
          </div>
          <div className="flex items-center gap-5 mb-3">
            <button
              onClick={() => setIcuAvail(Math.max(0, icuAvail - 1))}
              className="w-11 h-11 rounded-xl border-2 border-gray-200 flex items-center justify-center hover:border-purple-500 hover:bg-purple-50 active:scale-95 transition-all"
            >
              <Minus className="w-5 h-5 text-gray-600" />
            </button>
            <div className="text-center">
              <span className="text-4xl font-bold text-purple-600">{icuAvail}</span>
              <span className="text-lg text-gray-400 ml-2">/ {icuTotal} total</span>
            </div>
            <button
              onClick={() => setIcuAvail(Math.min(icuTotal, icuAvail + 1))}
              className="w-11 h-11 rounded-xl border-2 border-gray-200 flex items-center justify-center hover:border-purple-500 hover:bg-purple-50 active:scale-95 transition-all"
            >
              <Plus className="w-5 h-5 text-gray-600" />
            </button>
          </div>
          <div className="w-full h-2.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                icuPct > 60 ? 'bg-emerald-500' : icuPct > 30 ? 'bg-amber-500' : 'bg-red-500'
              }`}
              style={{ width: `${icuPct}%` }}
            />
          </div>
          <p className="text-xs text-gray-400 mt-1.5">{icuPct}% available</p>
        </div>

        {/* Specialists */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-4">
            <Stethoscope className="w-5 h-5 text-emerald-600" />
            <h3 className="font-semibold text-gray-900">Specialists On Duty</h3>
          </div>
          <div className="space-y-2">
            {specialists.map((spec, i) => (
              <label
                key={i}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl border-2 cursor-pointer transition-all ${
                  spec.available
                    ? 'border-emerald-200 bg-emerald-50'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <input
                  type="checkbox"
                  checked={spec.available}
                  onChange={() => {
                    const updated = [...specialists];
                    updated[i] = { ...updated[i], available: !updated[i].available };
                    setSpecialists(updated);
                  }}
                  className="w-5 h-5 rounded accent-emerald-600"
                />
                <span className={`text-sm font-medium ${spec.available ? 'text-emerald-800' : 'text-gray-500'}`}>
                  {spec.name}
                </span>
                {spec.available && (
                  <span className="ml-auto text-xs bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-medium">
                    Available
                  </span>
                )}
              </label>
            ))}
          </div>
        </div>

        {/* Equipment */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-4">
            <Monitor className="w-5 h-5 text-blue-600" />
            <h3 className="font-semibold text-gray-900">Critical Equipment</h3>
          </div>
          <div className="space-y-2">
            {equipment.map((eq, i) => (
              <label
                key={i}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl border-2 cursor-pointer transition-all ${
                  eq.available
                    ? 'border-blue-200 bg-blue-50'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <input
                  type="checkbox"
                  checked={eq.available}
                  onChange={() => {
                    const updated = [...equipment];
                    updated[i] = { ...updated[i], available: !updated[i].available };
                    setEquipment(updated);
                  }}
                  className="w-5 h-5 rounded accent-blue-600"
                />
                <span className={`text-sm font-medium ${eq.available ? 'text-blue-800' : 'text-gray-500'}`}>
                  {eq.name}
                </span>
                {eq.count > 1 && (
                  <span className="text-xs text-gray-400">({eq.count} units)</span>
                )}
                {eq.available && (
                  <span className="ml-auto text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">
                    Available
                  </span>
                )}
              </label>
            ))}
          </div>
        </div>

        {/* Hospital Status */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Hospital Status</h3>
          <div className="space-y-2">
            {statusOptions.map((opt) => (
              <label
                key={opt.value}
                className={`flex items-center gap-3 px-4 py-4 rounded-xl border-2 cursor-pointer transition-all ${
                  status === opt.value
                    ? opt.color === 'emerald' ? 'border-emerald-500 bg-emerald-50' :
                      opt.color === 'amber' ? 'border-amber-500 bg-amber-50' :
                      'border-red-500 bg-red-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <input
                  type="radio"
                  name="status"
                  value={opt.value}
                  checked={status === opt.value}
                  onChange={() => setStatus(opt.value)}
                  className="w-5 h-5"
                />
                <div className={`w-3 h-3 rounded-full ${
                  opt.color === 'emerald' ? 'bg-emerald-500' :
                  opt.color === 'amber' ? 'bg-amber-500' : 'bg-red-500'
                }`} />
                <div>
                  <p className="text-sm font-semibold text-gray-900">{opt.label}</p>
                  <p className="text-xs text-gray-500">{opt.desc}</p>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* Notes */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h3 className="font-semibold text-gray-900 mb-3">Optional Notes</h3>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            placeholder="Any special notes for the control room..."
            className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none text-sm resize-none transition"
          />
        </div>

        {/* Submit */}
        <button
          onClick={handleSubmit}
          disabled={saving}
          className="w-full py-4 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-700 text-white font-bold text-lg shadow-xl shadow-blue-200 hover:shadow-2xl hover:shadow-blue-300 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Check className="w-5 h-5" />}
          {saving ? 'Updating...' : 'Update Capacity'}
        </button>

        <div className="h-4" />
      </div>
    </div>
  );
}
