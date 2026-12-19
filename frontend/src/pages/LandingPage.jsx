import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  HeartPulse,
  ShieldCheck,
  Stethoscope,
  UserCheck,
  CalendarCheck,
  CreditCard,
  ArrowRight,
  Clock,
  Star,
  Award,
  Activity,
  Building2,
  Download,
} from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const DEPARTMENTS = [
  { name: 'Cardiology', desc: 'Heart & vascular care, ECG, echo', count: 'Senior DM Specialists' },
  { name: 'Dermatology', desc: 'Clinical & laser skin treatments', count: 'MD Dermatologists' },
  { name: 'Orthopedics', desc: 'Joint, spine & sports injury care', count: 'MS Ortho Surgeons' },
  { name: 'Pediatrics', desc: 'Childhood wellness & immunizations', count: 'Pediatric Care' },
  { name: 'Neurology', desc: 'Brain, migraine & nerve disorders', count: 'DM Neurologists' },
  { name: 'Gynecology', desc: 'Women wellness & maternity care', count: 'OB-GYN Specialists' },
  { name: 'Ophthalmology', desc: 'Vision, cataract & LASIK center', count: 'Eye Surgeons' },
  { name: 'General Medicine', desc: 'Preventive & internal medicine', count: 'Primary Physicians' },
];

const LandingPage = () => {
  const { user } = useAuth();
  const [doctors, setDoctors] = useState([]);

  useEffect(() => {
    api
      .get('/doctors')
      .then((res) => setDoctors((res.data.doctors || []).slice(0, 6)))
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Top Bar */}
      <header className="border-b border-slate-100 sticky top-0 bg-white/95 backdrop-blur-md z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-sm">
              <HeartPulse className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight block leading-none">
                MediCare Pro
              </span>
              <span className="text-[10px] font-semibold text-teal-600 uppercase tracking-widest">
                Multi-Specialty Hospital
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#specialties" className="hover:text-teal-600 transition-colors">
              Specialties
            </a>
            <a href="#doctors" className="hover:text-teal-600 transition-colors">
              Our Doctors
            </a>
            <a href="#portals" className="hover:text-teal-600 transition-colors">
              Portals
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <a
              href="/MediCare_Pro_Project_File.pdf"
              download="MediCare_Pro_Project_File.pdf"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-teal-600" />
              Project PDF
            </a>
            {user ? (
              <Link
                to={`/${user.role}`}
                className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold flex items-center gap-1.5 transition-colors"
              >
                Open {user.role.charAt(0).toUpperCase() + user.role.slice(1)} Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  to="/login?mode=register"
                  className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold shadow-sm transition-colors"
                >
                  Book Appointment
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-teal-950 via-teal-900 to-slate-900 text-white pt-20 pb-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-teal-500/20 border border-teal-400/30 text-teal-200 text-xs font-semibold mb-6">
              <CreditCard className="w-3.5 h-3.5" />
              Instant Consultation Booking Powered by Razorpay
            </span>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
              Enterprise Healthcare &amp; Appointment Management
            </h1>

            <p className="mt-5 text-base sm:text-lg text-teal-100/90 leading-relaxed max-w-2xl">
              Book verified specialist doctors in real time, pay securely with Razorpay UPI/Cards,
              and manage clinical records across unified <strong>Patient</strong>,{' '}
              <strong>Doctor</strong>, and <strong>Admin</strong> dashboards.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/login?role=patient"
                className="px-6 py-3.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-sm flex items-center gap-2 shadow-lg transition-all"
              >
                Patient Portal
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/login?role=doctor"
                className="px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 font-semibold text-sm transition-all"
              >
                Doctor Workspace
              </Link>
              <Link
                to="/login?role=admin"
                className="px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 font-semibold text-sm transition-all"
              >
                Admin Console
              </Link>
            </div>
          </div>

          {/* Metrics Bar */}
          <div className="mt-14 grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Specialty Departments', value: '8+', icon: Building2 },
              { label: 'Patient Satisfaction', value: '4.9 ★', icon: Star },
              { label: 'Slot Confirmation', value: 'Instant', icon: Clock },
              { label: 'Payment Security', value: 'Razorpay', icon: ShieldCheck },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-2xl p-4 flex items-center gap-3.5"
                >
                  <div className="w-10 h-10 rounded-xl bg-teal-500/20 text-teal-300 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xl font-extrabold text-white leading-none">{stat.value}</p>
                    <p className="text-xs text-teal-100/80 mt-1">{stat.label}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Specialties */}
      <section id="specialties" className="py-16 bg-slate-50 border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-teal-600">
                Clinical Excellence
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
                Centers of Medical Specialties
              </h2>
            </div>
            <Link
              to="/login?role=patient"
              className="text-sm font-semibold text-teal-600 hover:text-teal-700 flex items-center gap-1"
            >
              Browse all specialists <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {DEPARTMENTS.map((dept) => (
              <div
                key={dept.name}
                className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-teal-300 hover:shadow-md transition-all"
              >
                <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center mb-3">
                  <Activity className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900">{dept.name}</h3>
                <p className="text-xs text-slate-500 mt-1">{dept.desc}</p>
                <p className="text-[11px] font-semibold text-teal-700 mt-3">{dept.count}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Doctors */}
      {doctors.length > 0 && (
        <section id="doctors" className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-teal-600">
              Board-Certified Team
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Meet Our Top Specialists
            </h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {doctors.map((doc) => (
              <div
                key={doc._id}
                className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between hover:shadow-lg transition-shadow"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      {doc.photoUrl ? (
                        <img
                          src={doc.photoUrl}
                          alt={doc.user?.name}
                          className="w-14 h-14 rounded-2xl object-cover border border-teal-100 shadow-xs shrink-0"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-2xl bg-teal-600 text-white font-bold flex items-center justify-center text-lg shrink-0">
                          {doc.user?.name?.replace('Dr. ', '').charAt(0)}
                        </div>
                      )}
                      <div>
                        <h3 className="font-bold text-slate-900">{doc.user?.name}</h3>
                        <p className="text-xs font-semibold text-teal-600">{doc.specialization}</p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
                      <Star className="w-3 h-3 fill-amber-500" />
                      {doc.rating || 4.8}
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 mt-3 flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-teal-600" />
                    {doc.qualification} • {doc.experience} yrs exp
                  </p>
                  <p className="text-xs text-slate-600 mt-2.5 line-clamp-2 leading-relaxed">
                    {doc.bio}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] text-slate-400 block">Consultation Fee</span>
                    <span className="text-base font-extrabold text-slate-900">
                      ₹{doc.consultationFee}
                    </span>
                  </div>
                  <Link
                    to="/login?role=patient"
                    className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold transition-colors"
                  >
                    Book Slot
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Three Portals */}
      <section id="portals" className="py-16 bg-slate-50 border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Three Role-Based Dashboards
            </h2>
            <p className="text-slate-500 mt-2 text-sm">
              Dedicated portals engineered for patients, clinicians, and hospital administrators
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="p-6 rounded-2xl border border-slate-200 bg-white">
              <div className="w-11 h-11 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center mb-4">
                <UserCheck className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Patient Portal</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Search specialists, check live slot availability, pay via Razorpay, and download
                receipts &amp; e-prescriptions.
              </p>
              <Link
                to="/login?role=patient"
                className="inline-flex items-center gap-1 text-xs font-bold text-sky-600 mt-4 hover:underline"
              >
                Sign in as Patient <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="p-6 rounded-2xl border border-slate-200 bg-white">
              <div className="w-11 h-11 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center mb-4">
                <Stethoscope className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Doctor Workspace</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Manage patient queues, record vitals &amp; diagnoses, issue prescriptions, and
                configure consultation schedules.
              </p>
              <Link
                to="/login?role=doctor"
                className="inline-flex items-center gap-1 text-xs font-bold text-teal-600 mt-4 hover:underline"
              >
                Sign in as Doctor <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="p-6 rounded-2xl border border-slate-200 bg-white">
              <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Admin Console</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Onboard specialists, monitor clinic-wide appointments, manage patient records, and
                audit Razorpay revenue.
              </p>
              <Link
                to="/login?role=admin"
                className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 mt-4 hover:underline"
              >
                Sign in as Admin <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="bg-slate-900 text-slate-400 py-8 text-center text-xs">
        <p>© {new Date().getFullYear()} MediCare Pro Multi-Specialty Clinic • MERN + Razorpay</p>
      </footer>
    </div>
  );
};

export default LandingPage;
