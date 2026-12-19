import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  HeartPulse,
  ShieldCheck,
  Stethoscope,
  User,
  Mail,
  Lock,
  Phone,
  Eye,
  EyeOff,
  CheckCircle2,
  ArrowRight,
  KeyRound,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const ROLES = [
  {
    id: 'patient',
    label: 'Patient',
    icon: User,
    desc: 'Browse 24+ specialists across 8 departments, book slots & pay via Razorpay',
  },
  {
    id: 'doctor',
    label: 'Doctor',
    icon: Stethoscope,
    desc: 'Manage patient queues, record vitals & issue digital e-prescriptions',
  },
  {
    id: 'admin',
    label: 'Admin',
    icon: ShieldCheck,
    desc: 'Manage doctors, clinic appointments, patients & Razorpay revenue',
  },
];

const SPECIALIZATIONS = [
  'Cardiology',
  'Dermatology',
  'Orthopedics',
  'Pediatrics',
  'Neurology',
  'Gynecology',
  'Ophthalmology',
  'General Medicine',
];

const LoginPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, login, registerAccount } = useAuth();

  const initialRole = searchParams.get('role') || 'patient';
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';

  const [role, setRole] = useState(
    ['patient', 'doctor', 'admin'].includes(initialRole) ? initialRole : 'patient'
  );
  const [mode, setMode] = useState(initialMode);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showDirectory, setShowDirectory] = useState(false);
  const [directoryAccounts, setDirectoryAccounts] = useState([]);
  const [directoryFilter, setDirectoryFilter] = useState('all');

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    gender: 'Male',
    age: '',
    specialization: 'Cardiology',
    qualification: 'MBBS, MD',
    experience: '5',
    consultationFee: '800',
  });

  useEffect(() => {
    if (user) {
      navigate(`/${user.role}`, { replace: true });
    }
  }, [user, navigate]);

  const openHiddenDirectory = async () => {
    setShowDirectory(true);
    try {
      const { data } = await api.get('/auth/directory');
      setDirectoryAccounts(data.accounts || []);
    } catch {
      toast.error('Failed to load accounts directory');
    }
  };

  const selectAccountFromDirectory = (acc) => {
    setRole(acc.role);
    setMode('login');
    setForm((prev) => ({
      ...prev,
      email: acc.email,
      password: 'Password@123',
    }));
    setShowDirectory(false);
    toast.success(`Selected ${acc.name} (${acc.role})`);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === 'register' && (role === 'patient' || role === 'doctor')) {
        const payload = {
          name: form.name,
          email: form.email,
          password: form.password,
          role,
          phone: form.phone,
          gender: form.gender,
          age: form.age,
          ...(role === 'doctor'
            ? {
                specialization: form.specialization,
                qualification: form.qualification,
                experience: form.experience,
                consultationFee: form.consultationFee,
              }
            : {}),
        };
        const loggedUser = await registerAccount(payload);
        toast.success(`Account created! Welcome, ${loggedUser.name}`);
        navigate(`/${loggedUser.role}`);
      } else {
        const loggedUser = await login(form.email, form.password, role);
        toast.success(`Signed in as ${loggedUser.name}`);
        navigate(`/${loggedUser.role}`);
      }
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        'Server connection error. Please ensure backend is running.';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const activeRoleMeta = ROLES.find((r) => r.id === role);

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl shadow-slate-200/80 border border-slate-200 overflow-hidden grid lg:grid-cols-12">
        {/* Left Branded Panel */}
        <div className="lg:col-span-5 bg-gradient-to-br from-slate-950 via-teal-950 to-teal-900 text-white p-8 sm:p-10 flex flex-col justify-between">
          <div>
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-teal-500 text-slate-950 flex items-center justify-center shadow-sm">
                <HeartPulse className="w-6 h-6" />
              </div>
              <div>
                <span className="font-bold text-xl tracking-tight block leading-none">
                  MediCare Pro
                </span>
                <span className="text-[10px] font-semibold text-teal-300 uppercase tracking-widest">
                  Hospital Suite
                </span>
              </div>
            </Link>

            <h2 className="text-2xl sm:text-3xl font-extrabold mt-10 leading-snug">
              Unified Healthcare Access Portal
            </h2>
            <p className="text-sm text-teal-100/85 mt-3 leading-relaxed">
              {activeRoleMeta?.desc}
            </p>

            <div className="mt-8 space-y-3.5">
              {[
                'Open registration for Patients & Doctors',
                'Role-isolated JWT authentication',
                'Real-time slot locking across 24+ specialists',
                'Razorpay checkout with PIN verification',
              ].map((item) => (
                <div key={item} className="flex items-center gap-2.5 text-xs text-teal-50">
                  <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-white/15 text-xs text-teal-200/80">
            <Link to="/" className="text-white font-semibold underline">
              ← Return to Clinic Home
            </Link>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
          <div className="mb-6">
            <h1 className="text-xl font-bold text-slate-900">
              {mode === 'register'
                ? `Create ${activeRoleMeta?.label} Account`
                : `${activeRoleMeta?.label} Portal Sign In`}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Sign in with your account or register a new Patient / Doctor account
            </p>
          </div>

          {/* Role Selector Tabs */}
          <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-xl mb-6">
            {ROLES.map((r) => {
              const Icon = r.icon;
              const active = role === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    setRole(r.id);
                    if (r.id === 'admin') setMode('login');
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-white text-teal-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {r.label}
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && role !== 'admin' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder={role === 'doctor' ? 'Dr. Meera Kapoor' : 'Rahul Verma'}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="text"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        placeholder="+91 98765 43210"
                        className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                    </div>
                  </div>
                  {role === 'patient' ? (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Age</label>
                      <input
                        type="number"
                        min="1"
                        max="120"
                        value={form.age}
                        onChange={(e) => setForm({ ...form, age: e.target.value })}
                        placeholder="30"
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Specialization
                      </label>
                      <select
                        value={form.specialization}
                        onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                        className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                      >
                        {SPECIALIZATIONS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {role === 'doctor' && (
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Qualification
                      </label>
                      <input
                        type="text"
                        required
                        value={form.qualification}
                        onChange={(e) => setForm({ ...form, qualification: e.target.value })}
                        placeholder="MBBS, MD"
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Exp (Yrs)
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
                        Fee (₹)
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
                )}
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder={`you@example.com`}
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'register'
                ? `Create ${activeRoleMeta?.label} Account`
                : `Sign In to ${activeRoleMeta?.label} Dashboard`}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {role !== 'admin' && (
            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
                className="text-xs font-semibold text-teal-600 hover:text-teal-700 cursor-pointer"
              >
                {mode === 'login'
                  ? `New ${activeRoleMeta?.label}? Create an account`
                  : 'Already have an account? Sign in'}
              </button>
            </div>
          )}

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
            <span>Seeded default password: <strong className="font-mono text-slate-600">Password@123</strong></span>
            <button
              type="button"
              onClick={openHiddenDirectory}
              className="inline-flex items-center gap-1 font-semibold text-teal-600 hover:text-teal-700 cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" />
              All Accounts Menu
            </button>
          </div>
        </div>
      </div>

      {/* Hidden Registered Accounts Directory Drawer */}
      {showDirectory && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex justify-end">
          <div className="bg-white w-full max-w-md h-full shadow-2xl flex flex-col border-l border-slate-200">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-950 text-white">
              <div>
                <h3 className="text-base font-bold">Registered Accounts Directory</h3>
                <p className="text-[11px] text-slate-400">
                  Click any Admin, Doctor, or Patient to fill login ({directoryAccounts.length} total)
                </p>
              </div>
              <button
                onClick={() => setShowDirectory(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 border-b border-slate-100 flex gap-1.5 bg-slate-50">
              {['all', 'admin', 'doctor', 'patient'].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setDirectoryFilter(f)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold capitalize border cursor-pointer ${
                    directoryFilter === f
                      ? 'bg-teal-600 text-white border-teal-600'
                      : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {directoryAccounts
                .filter((a) => directoryFilter === 'all' || a.role === directoryFilter)
                .map((acc) => (
                  <button
                    key={acc._id}
                    type="button"
                    onClick={() => selectAccountFromDirectory(acc)}
                    className="w-full text-left p-3 rounded-xl border border-slate-200 hover:border-teal-400 hover:bg-teal-50/40 transition-all flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{acc.name}</p>
                      <p className="text-xs font-mono text-slate-500 truncate">{acc.email}</p>
                      {acc.specialization && (
                        <p className="text-[11px] font-semibold text-teal-600 mt-0.5">
                          {acc.specialization}
                        </p>
                      )}
                    </div>
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full shrink-0 ${
                        acc.role === 'admin'
                          ? 'bg-indigo-100 text-indigo-700'
                          : acc.role === 'doctor'
                          ? 'bg-teal-100 text-teal-700'
                          : 'bg-sky-100 text-sky-700'
                      }`}
                    >
                      {acc.role}
                    </span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LoginPage;
