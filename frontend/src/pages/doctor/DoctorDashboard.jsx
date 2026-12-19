import { useState, useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import {
  LayoutDashboard,
  Settings,
  Calendar,
  CheckCircle2,
  XCircle,
  Clock,
  IndianRupee,
  FileEdit,
  Users,
  X,
  Languages,
  Video,
  Plus,
  Trash2,
  FileText,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import DashboardLayout from '../../components/DashboardLayout';
import RealtimeInterpreter from '../../components/RealtimeInterpreter';
import VideoConsultRoom from '../../components/VideoConsultRoom';

const doctorNav = [
  { label: 'Appointments & Overview', path: '/doctor', icon: LayoutDashboard },
  { label: 'My Patients', path: '/doctor/patients', icon: Users },
  { label: 'Schedule & Settings', path: '/doctor/schedule', icon: Settings },
];

const ALL_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const ALL_SLOTS = [
  '09:00 AM',
  '09:30 AM',
  '10:00 AM',
  '10:30 AM',
  '11:00 AM',
  '11:30 AM',
  '02:00 PM',
  '02:30 PM',
  '03:00 PM',
  '04:00 PM',
  '05:00 PM',
  '06:00 PM',
];

const DoctorOverview = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingApt, setEditingApt] = useState(null);
  const [interpreterApt, setInterpreterApt] = useState(null);
  const [videoApt, setVideoApt] = useState(null);
  const [notesForm, setNotesForm] = useState({
    status: 'completed',
    diagnosis: '',
    bp: '',
    temp: '',
    pulse: '',
    doctorNotes: '',
    prescription: '',
    structuredPrescription: [],
  });
  const [saving, setSaving] = useState(false);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const res = await api.get('/doctors/me/dashboard');
      setData(res.data);
    } catch {
      toast.error('Failed to load doctor dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const openConsultModal = (apt) => {
    setEditingApt(apt);
    setNotesForm({
      status: apt.status === 'confirmed' ? 'completed' : apt.status,
      diagnosis: apt.diagnosis || '',
      bp: apt.vitals?.bp || '',
      temp: apt.vitals?.temp || '',
      pulse: apt.vitals?.pulse || '',
      doctorNotes: apt.doctorNotes || '',
      prescription: apt.prescription || '',
      structuredPrescription: Array.isArray(apt.structuredPrescription)
        ? apt.structuredPrescription
        : [],
    });
  };

  const addRxRow = () => {
    setNotesForm((prev) => ({
      ...prev,
      structuredPrescription: [
        ...prev.structuredPrescription,
        { medicine: '', dosage: '', frequency: '1-0-1', duration: '5 days', instructions: 'After Meals' },
      ],
    }));
  };

  const updateRxRow = (idx, field, value) => {
    setNotesForm((prev) => {
      const updated = [...prev.structuredPrescription];
      updated[idx] = { ...updated[idx], [field]: value };
      return { ...prev, structuredPrescription: updated };
    });
  };

  const removeRxRow = (idx) => {
    setNotesForm((prev) => ({
      ...prev,
      structuredPrescription: prev.structuredPrescription.filter((_, i) => i !== idx),
    }));
  };

  const handleSaveConsultation = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch(`/doctors/me/appointments/${editingApt._id}`, {
        status: notesForm.status,
        diagnosis: notesForm.diagnosis,
        vitals: {
          bp: notesForm.bp,
          temp: notesForm.temp,
          pulse: notesForm.pulse,
        },
        doctorNotes: notesForm.doctorNotes,
        prescription: notesForm.prescription,
        structuredPrescription: notesForm.structuredPrescription,
      });
      toast.success('Consultation record & e-prescription saved');
      setEditingApt(null);
      loadDashboard();
    } catch {
      toast.error('Failed to update appointment');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (aptId, newStatus) => {
    try {
      await api.patch(`/doctors/me/appointments/${aptId}`, { status: newStatus });
      toast.success(
        newStatus === 'confirmed'
          ? 'Appointment confirmed!'
          : 'Appointment cancelled & refund initiated'
      );
      loadDashboard();
    } catch {
      toast.error('Failed to update appointment status');
    }
  };

  if (loading) {
    return <div className="h-48 bg-white rounded-2xl border border-slate-200 animate-pulse" />;
  }

  const stats = data?.stats || {};
  const profile = data?.doctorProfile || {};
  const appointments = (data?.appointments || []).filter((apt) => {
    const matchStatus = statusFilter === 'all' || apt.status === statusFilter;
    const matchSearch =
      !searchQuery.trim() ||
      apt.patient?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      apt.reason?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchStatus && matchSearch;
  });

  const completionRate = stats.totalAppointments
    ? Math.round(((stats.completedCount || 0) / stats.totalAppointments) * 100)
    : 0;

  return (
    <div className="space-y-6">
      {/* Executive Doctor Hero Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-teal-950 to-teal-900 text-white rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg">
        <div className="flex items-center gap-4">
          {profile.photoUrl ? (
            <img
              src={profile.photoUrl}
              alt={profile.user?.name}
              className="w-16 h-16 rounded-2xl object-cover border-2 border-teal-400/50 shadow-md shrink-0"
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-teal-500 text-slate-950 font-extrabold flex items-center justify-center text-2xl shrink-0">
              {profile.user?.name?.replace('Dr. ', '').charAt(0) || 'D'}
            </div>
          )}
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-extrabold">{profile.user?.name || 'Doctor Workspace'}</h2>
              <span
                className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${
                  profile.isAvailable
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30'
                    : 'bg-rose-500/20 text-rose-300 border-rose-400/30'
                }`}
              >
                {profile.isAvailable ? 'Accepting Patients' : 'Unavailable'}
              </span>
            </div>
            <p className="text-xs text-teal-200 mt-1">
              {profile.specialization} • {profile.qualification} • {profile.clinicRoom || 'OPD Suite'}
            </p>
            <p className="text-[11px] text-slate-300 mt-1">
              Reg: <span className="font-mono">{profile.medicalRegNo || 'MCI-2026'}</span> • Fee: ₹
              {profile.consultationFee} • Completion Rate: {completionRate}%
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 self-start md:self-center">
          <div className="bg-white/10 border border-white/15 rounded-xl px-4 py-2.5 text-center">
            <span className="text-[10px] uppercase tracking-wider text-teal-200 block">Rating</span>
            <strong className="text-base font-extrabold text-amber-300">
              {profile.rating || 4.8} ★
            </strong>
          </div>
          <div className="bg-white/10 border border-white/15 rounded-xl px-4 py-2.5 text-center">
            <span className="text-[10px] uppercase tracking-wider text-teal-200 block">
              Slot Time
            </span>
            <strong className="text-base font-extrabold text-white">
              {profile.consultationDuration || '20m'}
            </strong>
          </div>
        </div>
      </div>
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Total Appointments',
            value: stats.totalAppointments || 0,
            icon: Calendar,
            color: 'text-sky-600 bg-sky-50',
          },
          {
            label: 'Upcoming Confirmed',
            value: stats.confirmedCount || 0,
            icon: Clock,
            color: 'text-amber-600 bg-amber-50',
          },
          {
            label: 'Completed Visits',
            value: stats.completedCount || 0,
            icon: CheckCircle2,
            color: 'text-emerald-600 bg-emerald-50',
          },
          {
            label: 'Total Earnings',
            value: `₹${(stats.totalEarnings || 0).toLocaleString('en-IN')}`,
            icon: IndianRupee,
            color: 'text-teal-600 bg-teal-50',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{card.label}</span>
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${card.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-slate-900 mt-2">{card.value}</p>
            </div>
          );
        })}
      </div>

      {/* Appointments Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Patient Appointment Queue</h2>
            <p className="text-xs text-slate-500">Filter by status or search patient name</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search patient..."
              className="px-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            {['all', 'confirmed', 'completed', 'cancelled'].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize border cursor-pointer ${
                  statusFilter === s
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {appointments.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No appointments scheduled yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="px-6 py-3">Patient</th>
                  <th className="px-6 py-3">Date &amp; Slot</th>
                  <th className="px-6 py-3">Mode &amp; Reason</th>
                  <th className="px-6 py-3">Payment</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {appointments.map((apt) => (
                  <tr key={apt._id} className="hover:bg-slate-50/60">
                    <td className="px-6 py-4">
                      <p className="font-semibold text-slate-900">{apt.patient?.name}</p>
                      <p className="text-xs text-slate-500">
                        {apt.patient?.age ? `${apt.patient.age}y` : ''}{' '}
                        {apt.patient?.gender || ''} • {apt.patient?.phone}
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-medium text-slate-800">{apt.appointmentDate}</p>
                      <p className="text-xs text-slate-500">{apt.timeSlot}</p>
                    </td>
                    <td className="px-6 py-4 max-w-xs">
                      <span className="text-[11px] font-semibold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full">
                        {apt.consultationType || 'In-Clinic'}
                      </span>
                      <p className="text-xs text-slate-700 truncate mt-1">{apt.reason}</p>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                        ₹{apt.consultationFee} • {apt.paymentStatus}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`text-xs font-semibold capitalize px-2.5 py-1 rounded-full ${
                          apt.status === 'confirmed'
                            ? 'bg-amber-50 text-amber-700'
                            : apt.status === 'completed'
                            ? 'bg-blue-50 text-blue-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {apt.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5 flex-wrap">
                        {apt.status !== 'confirmed' && apt.status !== 'completed' && (
                          <button
                            type="button"
                            onClick={() => handleQuickStatus(apt._id, 'confirmed')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold cursor-pointer"
                            title="Confirm Appointment"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Confirm
                          </button>
                        )}
                        {apt.status !== 'cancelled' && apt.status !== 'completed' && (
                          <button
                            type="button"
                            onClick={() => handleQuickStatus(apt._id, 'cancelled')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                            title="Cancel Appointment"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Cancel
                          </button>
                        )}
                        {apt.status !== 'cancelled' && (
                          <>
                            <button
                              type="button"
                              onClick={() => setVideoApt(apt)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold cursor-pointer"
                              title="Join WebRTC Video Consultation"
                            >
                              <Video className="w-3.5 h-3.5" />
                              Video Call
                            </button>
                            <button
                              type="button"
                              onClick={() => setInterpreterApt(apt)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold cursor-pointer"
                              title="Open Realtime Voice & Text Interpreter"
                            >
                              <Languages className="w-3.5 h-3.5" />
                              Interpreter
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => openConsultModal(apt)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-700 text-xs font-semibold cursor-pointer"
                        >
                          <FileEdit className="w-3.5 h-3.5" />
                          Consult / Rx
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Consultation & E-Prescription Modal */}
      {editingApt && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Consultation: {editingApt.patient?.name}
                </h3>
                <p className="text-xs text-slate-500">
                  {editingApt.appointmentDate} at {editingApt.timeSlot}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setVideoApt(editingApt)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold cursor-pointer"
                >
                  <Video className="w-3.5 h-3.5" />
                  Video Call
                </button>
                <button
                  type="button"
                  onClick={() => setInterpreterApt(editingApt)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold cursor-pointer"
                >
                  <Languages className="w-3.5 h-3.5" />
                  Live Interpreter
                </button>
                <button
                  onClick={() => setEditingApt(null)}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {editingApt.patient?.medicalHistory && (
              <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                <strong>Patient Medical History:</strong> {editingApt.patient.medicalHistory}
              </div>
            )}

            <form onSubmit={handleSaveConsultation} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Appointment Status
                  </label>
                  <select
                    value={notesForm.status}
                    onChange={(e) => setNotesForm({ ...notesForm, status: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                  >
                    <option value="confirmed">Confirmed</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Primary Diagnosis
                  </label>
                  <input
                    type="text"
                    value={notesForm.diagnosis}
                    onChange={(e) => setNotesForm({ ...notesForm, diagnosis: e.target.value })}
                    placeholder="e.g. Viral Fever"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">BP</label>
                  <input
                    type="text"
                    value={notesForm.bp}
                    onChange={(e) => setNotesForm({ ...notesForm, bp: e.target.value })}
                    placeholder="120/80 mmHg"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Temp</label>
                  <input
                    type="text"
                    value={notesForm.temp}
                    onChange={(e) => setNotesForm({ ...notesForm, temp: e.target.value })}
                    placeholder="98.6°F"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Pulse</label>
                  <input
                    type="text"
                    value={notesForm.pulse}
                    onChange={(e) => setNotesForm({ ...notesForm, pulse: e.target.value })}
                    placeholder="72 bpm"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Clinical Notes
                </label>
                <textarea
                  rows="2"
                  value={notesForm.doctorNotes}
                  onChange={(e) => setNotesForm({ ...notesForm, doctorNotes: e.target.value })}
                  placeholder="Observations, advice, follow-up instructions..."
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>

              {editingApt.medicalReports?.length > 0 && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
                  <p className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-teal-600" />
                    Patient Uploaded Reports ({editingApt.medicalReports.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {editingApt.medicalReports.map((rep, i) => (
                      <a
                        key={i}
                        href={rep.fileData}
                        target="_blank"
                        rel="noreferrer"
                        download={rep.title || 'report'}
                        className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-medium text-teal-700 hover:bg-teal-50"
                      >
                        {rep.title} ({rep.category})
                      </a>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Structured E-Prescription (Medicines)
                  </label>
                  <button
                    type="button"
                    onClick={addRxRow}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-700 text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Medicine
                  </button>
                </div>

                {notesForm.structuredPrescription.length > 0 && (
                  <div className="space-y-2 mb-3">
                    {notesForm.structuredPrescription.map((row, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-12 gap-1.5 items-center bg-slate-50 p-2 rounded-xl border border-slate-200"
                      >
                        <input
                          type="text"
                          placeholder="Medicine"
                          value={row.medicine}
                          onChange={(e) => updateRxRow(idx, 'medicine', e.target.value)}
                          className="col-span-4 px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                        />
                        <input
                          type="text"
                          placeholder="Dosage (500mg)"
                          value={row.dosage}
                          onChange={(e) => updateRxRow(idx, 'dosage', e.target.value)}
                          className="col-span-2 px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                        />
                        <input
                          type="text"
                          placeholder="1-0-1"
                          value={row.frequency}
                          onChange={(e) => updateRxRow(idx, 'frequency', e.target.value)}
                          className="col-span-2 px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                        />
                        <input
                          type="text"
                          placeholder="5 days"
                          value={row.duration}
                          onChange={(e) => updateRxRow(idx, 'duration', e.target.value)}
                          className="col-span-3 px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => removeRxRow(idx)}
                          className="col-span-1 p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer flex justify-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Additional Rx Notes
                </label>
                <textarea
                  rows="2"
                  value={notesForm.prescription}
                  onChange={(e) => setNotesForm({ ...notesForm, prescription: e.target.value })}
                  placeholder="Medications, dosage, and duration..."
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Consultation & E-Prescription'}
              </button>
            </form>
          </div>
        </div>
      )}

      <RealtimeInterpreter
        isOpen={Boolean(interpreterApt)}
        onClose={() => setInterpreterApt(null)}
        appointment={interpreterApt}
        currentUser={user}
        onInsertNotes={(transcript) => {
          if (!editingApt && interpreterApt) {
            openConsultModal(interpreterApt);
          }
          setNotesForm((prev) => ({
            ...prev,
            doctorNotes: prev.doctorNotes
              ? `${prev.doctorNotes}\n\n--- Interpreter Transcript ---\n${transcript}`
              : `--- Interpreter Transcript ---\n${transcript}`,
          }));
          setInterpreterApt(null);
        }}
      />

      <VideoConsultRoom
        isOpen={Boolean(videoApt)}
        onClose={() => setVideoApt(null)}
        appointment={videoApt}
        currentUser={user}
      />
    </div>
  );
};

const DoctorPatientsView = () => {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/doctors/me/dashboard')
      .then((res) => {
        const map = new Map();
        for (const apt of res.data.appointments || []) {
          if (!apt.patient) continue;
          const existing = map.get(apt.patient._id);
          if (existing) {
            existing.visits += 1;
          } else {
            map.set(apt.patient._id, {
              ...apt.patient,
              visits: 1,
              lastVisit: apt.appointmentDate,
            });
          }
        }
        setPatients(Array.from(map.values()));
      })
      .catch(() => toast.error('Failed to load patients'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="h-48 bg-white rounded-2xl border border-slate-200 animate-pulse" />;
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-100">
        <h2 className="text-base font-bold text-slate-900">My Patients ({patients.length})</h2>
      </div>
      {patients.length === 0 ? (
        <div className="p-10 text-center text-sm text-slate-500">No patients seen yet.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
              <tr>
                <th className="px-6 py-3">Patient</th>
                <th className="px-6 py-3">Age / Gender</th>
                <th className="px-6 py-3">Medical History</th>
                <th className="px-6 py-3">Total Visits</th>
                <th className="px-6 py-3">Last Visit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {patients.map((p) => (
                <tr key={p._id}>
                  <td className="px-6 py-4">
                    <p className="font-semibold text-slate-900">{p.name}</p>
                    <p className="text-xs text-slate-500">{p.phone || p.email}</p>
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-600">
                    {p.age ? `${p.age} yrs` : '—'} • {p.gender || '—'}
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-600 max-w-xs truncate">
                    {p.medicalHistory || 'None recorded'}
                  </td>
                  <td className="px-6 py-4 font-semibold text-teal-700">{p.visits}</td>
                  <td className="px-6 py-4 text-xs text-slate-500">{p.lastVisit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

const DoctorScheduleView = () => {
  const [form, setForm] = useState({
    consultationFee: 500,
    bio: '',
    isAvailable: true,
    availableDays: [],
    timeSlots: [],
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/doctors/me/dashboard');
        const p = data.doctorProfile;
        setForm({
          consultationFee: p.consultationFee,
          bio: p.bio,
          isAvailable: p.isAvailable,
          availableDays: p.availableDays || [],
          timeSlots: p.timeSlots || [],
        });
      } catch {
        toast.error('Failed to load profile');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const toggleItem = (field, value) => {
    setForm((prev) => {
      const exists = prev[field].includes(value);
      return {
        ...prev,
        [field]: exists ? prev[field].filter((x) => x !== value) : [...prev[field], value],
      };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/doctors/me/profile', form);
      toast.success('Doctor schedule & settings updated');
    } catch {
      toast.error('Failed to update settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="h-48 bg-white rounded-2xl border border-slate-200 animate-pulse" />;
  }

  return (
    <form
      onSubmit={handleSave}
      className="bg-white rounded-2xl border border-slate-200 p-6 max-w-3xl space-y-6"
    >
      <h2 className="text-base font-bold text-slate-900">Availability &amp; Consultation Settings</h2>

      <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200">
        <div>
          <p className="text-sm font-semibold text-slate-800">Accepting New Appointments</p>
          <p className="text-xs text-slate-500">
            Toggle off if you are on leave or unavailable for bookings
          </p>
        </div>
        <input
          type="checkbox"
          checked={form.isAvailable}
          onChange={(e) => setForm({ ...form, isAvailable: e.target.checked })}
          className="w-5 h-5 accent-teal-600 cursor-pointer"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-2">Available Days</label>
        <div className="flex flex-wrap gap-2">
          {ALL_DAYS.map((day) => {
            const active = form.availableDays.includes(day);
            return (
              <button
                key={day}
                type="button"
                onClick={() => toggleItem('availableDays', day)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                  active
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                {day}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-2">
          Active Time Slots
        </label>
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {ALL_SLOTS.map((slot) => {
            const active = form.timeSlots.includes(slot);
            return (
              <button
                key={slot}
                type="button"
                onClick={() => toggleItem('timeSlots', slot)}
                className={`py-2 px-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                  active
                    ? 'bg-teal-50 text-teal-700 border-teal-500'
                    : 'bg-white text-slate-500 border-slate-200'
                }`}
              >
                {slot}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">
          Consultation Fee (INR ₹)
        </label>
        <input
          type="number"
          min="100"
          value={form.consultationFee}
          onChange={(e) => setForm({ ...form, consultationFee: e.target.value })}
          className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">Professional Bio</label>
        <textarea
          rows="3"
          value={form.bio}
          onChange={(e) => setForm({ ...form, bio: e.target.value })}
          className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
        />
      </div>

      <button
        type="submit"
        disabled={saving}
        className="px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold cursor-pointer"
      >
        {saving ? 'Saving...' : 'Save Schedule Settings'}
      </button>
    </form>
  );
};

const DoctorDashboard = () => {
  return (
    <DashboardLayout
      title="Doctor Workspace"
      subtitle="Manage patient consultations, vitals, e-prescriptions, and schedule"
      navItems={doctorNav}
    >
      <Routes>
        <Route index element={<DoctorOverview />} />
        <Route path="patients" element={<DoctorPatientsView />} />
        <Route path="schedule" element={<DoctorScheduleView />} />
      </Routes>
    </DashboardLayout>
  );
};

export default DoctorDashboard;
