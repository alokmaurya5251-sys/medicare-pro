import { useState, useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import {
  LayoutDashboard,
  Stethoscope,
  Calendar,
  Users,
  IndianRupee,
  Plus,
  Trash2,
  CreditCard,
  Search,
  Settings,
  TrendingUp,
  X,
  ShieldCheck,
  Camera,
  Upload,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import DashboardLayout from '../../components/DashboardLayout';

const adminNav = [
  { label: 'Clinic Overview', path: '/admin', icon: LayoutDashboard },
  { label: 'Manage Doctors', path: '/admin/doctors', icon: Stethoscope },
  { label: 'All Appointments', path: '/admin/appointments', icon: Calendar },
  { label: 'Razorpay Payments', path: '/admin/payments', icon: CreditCard },
  { label: 'Patients Directory', path: '/admin/patients', icon: Users },
  { label: 'Audit Logs', path: '/admin/audit-logs', icon: ShieldCheck },
  { label: 'Gateway Settings', path: '/admin/gateways', icon: Settings },
];

const AdminOverview = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('/admin/stats');
        setData(res.data);
      } catch {
        toast.error('Failed to load clinic stats');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return <div className="h-48 bg-white rounded-2xl border border-slate-200 animate-pulse" />;
  }

  const stats = data?.stats || {};
  const recent = data?.recentAppointments || [];

  // Compute specialty breakdown from recent appointments
  const specMap = {};
  for (const apt of recent) {
    const spec = apt.doctorProfile?.specialization || 'General';
    if (!specMap[spec]) specMap[spec] = { count: 0, revenue: 0 };
    specMap[spec].count += 1;
    if (apt.paymentStatus === 'paid') specMap[spec].revenue += apt.consultationFee || 0;
  }
  const specEntries = Object.entries(specMap).sort((a, b) => b[1].revenue - a[1].revenue);
  const maxRevenue = Math.max(...specEntries.map(([, v]) => v.revenue), 1);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Total Revenue (Razorpay)',
            value: `₹${(stats.totalRevenue || 0).toLocaleString('en-IN')}`,
            sub: 'Verified settlements',
            icon: IndianRupee,
            color: 'text-emerald-600 bg-emerald-50 border-emerald-200',
          },
          {
            label: 'Total Appointments',
            value: stats.totalAppointments || 0,
            sub: `${stats.confirmedAppointments || 0} confirmed • ${stats.completedAppointments || 0} completed`,
            icon: Calendar,
            color: 'text-sky-600 bg-sky-50 border-sky-200',
          },
          {
            label: 'Active Doctors',
            value: stats.totalDoctors || 0,
            sub: 'Across 8 specialties',
            icon: Stethoscope,
            color: 'text-teal-600 bg-teal-50 border-teal-200',
          },
          {
            label: 'Registered Patients',
            value: stats.totalPatients || 0,
            sub: 'Verified accounts',
            icon: Users,
            color: 'text-indigo-600 bg-indigo-50 border-indigo-200',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md transition-shadow"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">{card.label}</span>
                <div className={`w-9 h-9 rounded-xl border flex items-center justify-center ${card.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-extrabold text-slate-900 mt-2.5 tracking-tight">
                {card.value}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Analytics Row */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-teal-600" />
                Revenue by Department
              </h2>
              <p className="text-xs text-slate-500">Razorpay collections across clinical specialties</p>
            </div>
          </div>
          {specEntries.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">No transaction data yet.</p>
          ) : (
            <div className="space-y-4">
              {specEntries.map(([spec, info]) => (
                <div key={spec} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">
                      {spec} ({info.count} bookings)
                    </span>
                    <span className="font-bold text-slate-900">
                      ₹{info.revenue.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-teal-500 to-emerald-500 rounded-full transition-all duration-500"
                      style={{ width: `${Math.max(10, (info.revenue / maxRevenue) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-gradient-to-br from-slate-900 to-teal-950 text-white rounded-2xl p-6 flex flex-col justify-between shadow-lg">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-teal-300 bg-teal-500/20 px-2.5 py-1 rounded-full">
              Clinic Health Score
            </span>
            <h3 className="text-xl font-extrabold mt-4">Operational Summary</h3>
            <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
              Real-time appointment fulfillment and Razorpay payment settlement health.
            </p>
          </div>
          <div className="space-y-3 mt-6">
            <div className="flex items-center justify-between text-xs bg-white/10 rounded-xl px-3.5 py-2.5">
              <span className="text-slate-200">Confirmed Queue</span>
              <strong className="text-teal-300">{stats.confirmedAppointments || 0}</strong>
            </div>
            <div className="flex items-center justify-between text-xs bg-white/10 rounded-xl px-3.5 py-2.5">
              <span className="text-slate-200">Completed Visits</span>
              <strong className="text-emerald-300">{stats.completedAppointments || 0}</strong>
            </div>
            <div className="flex items-center justify-between text-xs bg-white/10 rounded-xl px-3.5 py-2.5">
              <span className="text-slate-200">Gateway Mode</span>
              <strong className="text-sky-300">Razorpay Verified</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Appointments & Payments */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">
            Recent Bookings &amp; Razorpay Transactions
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
              <tr>
                <th className="px-6 py-3">Patient</th>
                <th className="px-6 py-3">Doctor</th>
                <th className="px-6 py-3">Date &amp; Slot</th>
                <th className="px-6 py-3">Razorpay Payment ID</th>
                <th className="px-6 py-3">Amount</th>
                <th className="px-6 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recent.map((apt) => (
                <tr key={apt._id} className="hover:bg-slate-50/60">
                  <td className="px-6 py-3.5 font-medium text-slate-900">{apt.patient?.name}</td>
                  <td className="px-6 py-3.5">
                    <p className="font-medium text-slate-800">{apt.doctor?.name}</p>
                    <p className="text-xs text-teal-600">{apt.doctorProfile?.specialization}</p>
                  </td>
                  <td className="px-6 py-3.5 text-xs text-slate-600">
                    {apt.appointmentDate} • {apt.timeSlot}
                  </td>
                  <td className="px-6 py-3.5 font-mono text-xs text-slate-500">
                    {apt.razorpayPaymentId || '—'}
                  </td>
                  <td className="px-6 py-3.5 font-semibold text-slate-900">
                    ₹{apt.consultationFee}
                  </td>
                  <td className="px-6 py-3.5">
                    <span className="text-xs font-semibold capitalize px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                      {apt.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const ManageDoctorsView = () => {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: 'Password@123',
    phone: '',
    specialization: 'Cardiology',
    qualification: 'MBBS, MD',
    experience: 5,
    consultationFee: 800,
    bio: '',
    photoUrl: '',
  });
  const [photoPreviewError, setPhotoPreviewError] = useState(false);

  const loadDoctors = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/doctors');
      setDoctors(data.doctors);
    } catch {
      toast.error('Failed to load doctors');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDoctors();
  }, []);

  const handleCreateDoctor = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await api.post('/admin/doctors', form);
      toast.success('Doctor added successfully');
      setShowModal(false);
      setForm({
        name: '',
        email: '',
        password: 'Password@123',
        phone: '',
        specialization: 'Cardiology',
        qualification: 'MBBS, MD',
        experience: 5,
        consultationFee: 800,
        bio: '',
        photoUrl: '',
      });
      setPhotoPreviewError(false);
      loadDoctors();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add doctor');
    } finally {
      setCreating(false);
    }
  };

  const handlePhotoFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be smaller than 5MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 400;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.85);
        setPhotoPreviewError(false);
        setForm((prev) => ({ ...prev, photoUrl: compressedDataUrl }));
      };
      img.onerror = () => {
        toast.error('Could not process selected image');
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleToggle = async (id) => {
    try {
      const { data } = await api.patch(`/admin/doctors/${id}/toggle-availability`);
      toast.success(data.message);
      loadDoctors();
    } catch {
      toast.error('Failed to update availability');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Remove this doctor from the clinic?')) return;
    try {
      await api.delete(`/admin/doctors/${id}`);
      toast.success('Doctor removed');
      loadDoctors();
    } catch {
      toast.error('Failed to delete doctor');
    }
  };

  const filtered = doctors.filter(
    (d) =>
      d.user?.name?.toLowerCase().includes(search.toLowerCase()) ||
      d.specialization?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search doctors..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
          />
        </div>
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add New Doctor
        </button>
      </div>

      {loading ? (
        <div className="h-48 bg-white rounded-2xl border border-slate-200 animate-pulse" />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="px-6 py-3">Doctor</th>
                  <th className="px-6 py-3">Specialization</th>
                  <th className="px-6 py-3">Experience</th>
                  <th className="px-6 py-3">Fee</th>
                  <th className="px-6 py-3">Availability</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((doc) => (
                  <tr key={doc._id} className="hover:bg-slate-50/60">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        {doc.photoUrl ? (
                          <img
                            src={doc.photoUrl}
                            alt={doc.user?.name}
                            className="w-10 h-10 rounded-xl object-cover border border-slate-200 shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 font-bold flex items-center justify-center text-sm shrink-0">
                            {doc.user?.name?.replace('Dr. ', '').charAt(0)}
                          </div>
                        )}
                        <div>
                          <p className="font-semibold text-slate-900">{doc.user?.name}</p>
                          <p className="text-xs text-slate-500">{doc.user?.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="font-medium text-teal-700">{doc.specialization}</p>
                      <p className="text-xs text-slate-500">{doc.qualification}</p>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-600">{doc.experience} yrs</td>
                    <td className="px-6 py-4 font-semibold text-slate-900">
                      ₹{doc.consultationFee}
                    </td>
                    <td className="px-6 py-4">
                      <button
                        type="button"
                        onClick={() => handleToggle(doc._id)}
                        className={`text-xs font-semibold px-3 py-1 rounded-full border cursor-pointer ${
                          doc.isAvailable
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-500 border-slate-200'
                        }`}
                      >
                        {doc.isAvailable ? 'Available' : 'Unavailable'}
                      </button>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(doc._id)}
                        className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Remove Doctor"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Doctor Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Add New Doctor</h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateDoctor} className="space-y-3.5">
              {/* Doctor Photo Section */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Doctor Photo
                </label>
                <div className="flex items-center gap-3.5">
                  {form.photoUrl && !photoPreviewError ? (
                    <img
                      src={form.photoUrl}
                      alt="Doctor preview"
                      onError={() => setPhotoPreviewError(true)}
                      className="w-16 h-16 rounded-2xl object-cover border border-slate-200 bg-white shrink-0"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-teal-50 border border-teal-200 text-teal-600 flex items-center justify-center shrink-0">
                      <Camera className="w-6 h-6" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        Upload Photo
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handlePhotoFileChange}
                          className="hidden"
                        />
                      </label>
                      {form.photoUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setForm((prev) => ({ ...prev, photoUrl: '' }));
                            setPhotoPreviewError(false);
                          }}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-medium text-slate-600 cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <input
                      type="url"
                      value={form.photoUrl.startsWith('data:') ? '' : form.photoUrl}
                      onChange={(e) => {
                        setPhotoPreviewError(false);
                        setForm((prev) => ({ ...prev, photoUrl: e.target.value }));
                      }}
                      placeholder="Or paste photo URL (https://...)"
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Doctor Name
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Dr. Meera Kapoor"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="meera@medicare.com"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Password
                  </label>
                  <input
                    type="text"
                    required
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+91 98..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Specialization
                  </label>
                  <select
                    value={form.specialization}
                    onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  >
                    <option>Cardiology</option>
                    <option>Dermatology</option>
                    <option>Orthopedics</option>
                    <option>Pediatrics</option>
                    <option>Neurology</option>
                    <option>Gynecology</option>
                    <option>Ophthalmology</option>
                    <option>General Medicine</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Qualification
                  </label>
                  <input
                    type="text"
                    required
                    value={form.qualification}
                    onChange={(e) => setForm({ ...form, qualification: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Experience (Years)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.experience}
                    onChange={(e) => setForm({ ...form, experience: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Fee (INR ₹)
                  </label>
                  <input
                    type="number"
                    min="100"
                    value={form.consultationFee}
                    onChange={(e) => setForm({ ...form, consultationFee: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Bio</label>
                <textarea
                  rows="2"
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>

              <button
                type="submit"
                disabled={creating}
                className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold cursor-pointer"
              >
                {creating ? 'Adding Doctor...' : 'Create Doctor Account'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const AdminAppointmentsView = () => {
  const [appointments, setAppointments] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');

  const load = async () => {
    try {
      const { data } = await api.get('/admin/appointments', {
        params: { status: statusFilter },
      });
      setAppointments(data.appointments);
    } catch {
      toast.error('Failed to load appointments');
    }
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const handleStatusChange = async (id, status) => {
    try {
      await api.patch(`/admin/appointments/${id}/status`, { status });
      toast.success('Appointment status updated');
      load();
    } catch {
      toast.error('Failed to update status');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2 className="text-base font-bold text-slate-900">All Clinic Appointments</h2>
        <div className="flex gap-2">
          {['all', 'confirmed', 'completed', 'cancelled'].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize border cursor-pointer ${
                statusFilter === s
                  ? 'bg-teal-600 text-white border-teal-600'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
              <tr>
                <th className="px-6 py-3">Patient</th>
                <th className="px-6 py-3">Doctor</th>
                <th className="px-6 py-3">Schedule</th>
                <th className="px-6 py-3">Payment</th>
                <th className="px-6 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {appointments.map((apt) => (
                <tr key={apt._id}>
                  <td className="px-6 py-4">
                    <p className="font-semibold text-slate-900">{apt.patient?.name}</p>
                    <p className="text-xs text-slate-500">{apt.patient?.phone}</p>
                  </td>
                  <td className="px-6 py-4">
                    <p className="font-medium text-slate-800">{apt.doctor?.name}</p>
                    <p className="text-xs text-teal-600">{apt.doctorProfile?.specialization}</p>
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-600">
                    {apt.appointmentDate} • {apt.timeSlot}
                  </td>
                  <td className="px-6 py-4 text-xs">
                    <span className="font-semibold text-emerald-700">
                      ₹{apt.consultationFee} ({apt.paymentStatus})
                    </span>
                    {apt.razorpayPaymentId && (
                      <p className="font-mono text-[11px] text-slate-400">
                        {apt.razorpayPaymentId}
                      </p>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <select
                      value={apt.status}
                      onChange={(e) => handleStatusChange(apt._id, e.target.value)}
                      className="text-xs font-semibold border border-slate-200 rounded-lg px-2.5 py-1.5 bg-slate-50"
                    >
                      <option value="confirmed">Confirmed</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const AdminPaymentsView = () => {
  const [appointments, setAppointments] = useState([]);

  useEffect(() => {
    api
      .get('/admin/appointments')
      .then((res) => setAppointments(res.data.appointments || []))
      .catch(() => toast.error('Failed to load Razorpay ledger'));
  }, []);

  const totalPaid = appointments
    .filter((a) => a.paymentStatus === 'paid')
    .reduce((sum, a) => sum + (a.consultationFee || 0), 0);

  return (
    <div className="space-y-4">
      <div className="bg-white p-5 rounded-2xl border border-slate-200 flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900">Razorpay Financial Ledger</h2>
          <p className="text-xs text-slate-500">All verified consultation orders and payments</p>
        </div>
        <div className="text-right">
          <span className="text-xs text-slate-400 block">Net Collected</span>
          <span className="text-xl font-extrabold text-emerald-600">
            ₹{totalPaid.toLocaleString('en-IN')}
          </span>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
              <tr>
                <th className="px-6 py-3">Order ID</th>
                <th className="px-6 py-3">Payment ID</th>
                <th className="px-6 py-3">Patient</th>
                <th className="px-6 py-3">Doctor</th>
                <th className="px-6 py-3">Amount</th>
                <th className="px-6 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {appointments.map((apt) => (
                <tr key={apt._id}>
                  <td className="px-6 py-3.5 font-mono text-xs text-slate-600">
                    {apt.razorpayOrderId || '—'}
                  </td>
                  <td className="px-6 py-3.5 font-mono text-xs text-slate-600">
                    {apt.razorpayPaymentId || '—'}
                  </td>
                  <td className="px-6 py-3.5 text-slate-900 font-medium">{apt.patient?.name}</td>
                  <td className="px-6 py-3.5 text-slate-700">{apt.doctor?.name}</td>
                  <td className="px-6 py-3.5 font-bold text-slate-900">₹{apt.consultationFee}</td>
                  <td className="px-6 py-3.5">
                    <span
                      className={`text-xs font-semibold uppercase px-2.5 py-0.5 rounded-full ${
                        apt.paymentStatus === 'paid'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {apt.paymentStatus}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const AdminPatientsView = () => {
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    api
      .get('/admin/patients')
      .then((res) => setPatients(res.data.patients))
      .catch(() => toast.error('Failed to load patients'));
  }, []);

  const filtered = patients.filter(
    (p) =>
      p.name?.toLowerCase().includes(search.toLowerCase()) ||
      p.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="relative w-full sm:w-72">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search patients..."
          className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl"
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">
            Registered Patients ({filtered.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
              <tr>
                <th className="px-6 py-3">Name</th>
                <th className="px-6 py-3">Email</th>
                <th className="px-6 py-3">Phone</th>
                <th className="px-6 py-3">Age / Gender</th>
                <th className="px-6 py-3">Address</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((p) => (
                <tr key={p._id}>
                  <td className="px-6 py-3.5 font-semibold text-slate-900">{p.name}</td>
                  <td className="px-6 py-3.5 text-slate-600">{p.email}</td>
                  <td className="px-6 py-3.5 text-slate-600">{p.phone || '—'}</td>
                  <td className="px-6 py-3.5 text-xs text-slate-600">
                    {p.age ? `${p.age} yrs` : '—'} {p.gender ? `• ${p.gender}` : ''}
                  </td>
                  <td className="px-6 py-3.5 text-xs text-slate-500">{p.address || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const AdminGatewaysView = () => {
  const [form, setForm] = useState({
    RAZORPAY_KEY_ID: '',
    RAZORPAY_KEY_SECRET: '',
  });
  const [status, setStatus] = useState(null);
  const [saving, setSaving] = useState(false);

  const loadConfig = async () => {
    try {
      const { data } = await api.get('/admin/gateway-config');
      setStatus(data);
    } catch {
      toast.error('Failed to load gateway config');
    }
  };

  useEffect(() => {
    loadConfig();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    if (form.RAZORPAY_KEY_ID && !form.RAZORPAY_KEY_ID.trim().startsWith('rzp_')) {
      toast.error('Razorpay Key ID must start with rzp_test_ or rzp_live_');
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.put('/admin/gateway-config', form);
      toast.success(data.message);
      setForm({ RAZORPAY_KEY_ID: '', RAZORPAY_KEY_SECRET: '' });
      loadConfig();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save Razorpay config');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900">Razorpay Payment Gateway Settings</h2>
        <p className="text-xs text-slate-500">
          Configure your Razorpay Key ID &amp; Key Secret for live/test Razorpay Checkout, or leave
          default demo keys to use the PIN-verified Razorpay Gateway.
        </p>

        {status && (
          <div className="text-xs bg-slate-50 p-4 rounded-xl border border-slate-200 flex items-center justify-between">
            <div>
              <span className="text-slate-400 block">Active Razorpay Key ID</span>
              <strong className="text-slate-800 font-mono">
                {status.razorpayKeyId || 'Demo Mode'}
              </strong>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
              {status.hasRazorpaySecret ? 'Secret Configured' : 'Demo Secret'}
            </span>
          </div>
        )}

        <form onSubmit={handleSave} autoComplete="off" className="space-y-4 pt-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Razorpay Key ID
            </label>
            <input
              type="text"
              name="razorpay_key_id"
              autoComplete="off"
              value={form.RAZORPAY_KEY_ID}
              onChange={(e) => setForm({ ...form, RAZORPAY_KEY_ID: e.target.value })}
              placeholder="rzp_test_..."
              className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Razorpay Key Secret
            </label>
            <input
              type="password"
              name="razorpay_key_secret"
              autoComplete="new-password"
              value={form.RAZORPAY_KEY_SECRET}
              onChange={(e) => setForm({ ...form, RAZORPAY_KEY_SECRET: e.target.value })}
              placeholder="••••••••"
              className="w-full px-3.5 py-2 text-xs border border-slate-300 rounded-xl"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Razorpay Keys'}
          </button>
        </form>
      </div>
    </div>
  );
};

const AdminAuditLogsView = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/audit-logs')
      .then((res) => setLogs(res.data.logs || []))
      .catch(() => toast.error('Failed to load audit logs'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="h-48 bg-white rounded-2xl border border-slate-200 animate-pulse" />;
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900">System &amp; Clinical Audit Trail</h2>
          <p className="text-xs text-slate-500">Recent security, scheduling, and consultation events</p>
        </div>
        <span className="text-xs font-semibold text-teal-700 bg-teal-50 px-3 py-1 rounded-full border border-teal-200">
          {logs.length} Events
        </span>
      </div>
      {logs.length === 0 ? (
        <div className="p-10 text-center text-sm text-slate-500">No audit events recorded yet.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3">Timestamp</th>
                <th className="px-5 py-3">Actor</th>
                <th className="px-5 py-3">Action</th>
                <th className="px-5 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((log) => (
                <tr key={log._id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3 text-slate-500 whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="px-5 py-3 font-semibold text-slate-800">
                    {log.actorName} <span className="text-slate-400 font-normal">({log.actorRole})</span>
                  </td>
                  <td className="px-5 py-3">
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-mono text-[11px]">
                      {log.action}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-slate-600">{log.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

const AdminDashboard = () => {
  return (
    <DashboardLayout
      title="Admin Console"
      subtitle="Manage clinic doctors, appointments, patients, and Razorpay revenue"
      navItems={adminNav}
    >
      <Routes>
        <Route index element={<AdminOverview />} />
        <Route path="doctors" element={<ManageDoctorsView />} />
        <Route path="appointments" element={<AdminAppointmentsView />} />
        <Route path="payments" element={<AdminPaymentsView />} />
        <Route path="patients" element={<AdminPatientsView />} />
        <Route path="audit-logs" element={<AdminAuditLogsView />} />
        <Route path="gateways" element={<AdminGatewaysView />} />
      </Routes>
    </DashboardLayout>
  );
};

export default AdminDashboard;
