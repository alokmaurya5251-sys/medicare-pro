import { useState, useEffect } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import {
  Search,
  Calendar,
  User as UserIcon,
  Stethoscope,
  Clock,
  CreditCard,
  CheckCircle2,
  XCircle,
  FileText,
  X,
  Star,
  MapPin,
  Video,
  Building2,
  Printer,
  Activity,
  Phone,
  Award,
  Languages,
  ShieldCheck,
  MessageSquare,
  Upload,
  CalendarPlus,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import DashboardLayout from '../../components/DashboardLayout';
import RazorpayDemoModal from '../../components/RazorpayDemoModal';
import RealtimeInterpreter from '../../components/RealtimeInterpreter';
import VideoConsultRoom from '../../components/VideoConsultRoom';

const patientNav = [
  { label: 'Find Specialists', path: '/patient', icon: Stethoscope },
  { label: 'My Appointments', path: '/patient/appointments', icon: Calendar },
  { label: 'Prescriptions & Rx', path: '/patient/prescriptions', icon: FileText },
  { label: 'Medical Profile', path: '/patient/profile', icon: UserIcon },
];

const SPECIALIZATIONS = [
  'All',
  'Cardiology',
  'Dermatology',
  'Orthopedics',
  'Pediatrics',
  'Neurology',
  'Gynecology',
  'Ophthalmology',
  'General Medicine',
];

const statusStyles = {
  confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  completed: 'bg-blue-50 text-blue-700 border-blue-200',
  cancelled: 'bg-rose-50 text-rose-700 border-rose-200',
};

const FindDoctorsView = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [specialization, setSpecialization] = useState('All');
  const [sortBy, setSortBy] = useState('rating');

  // Booking & Profile modal state
  const [profileDoctor, setProfileDoctor] = useState(null);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [appointmentDate, setAppointmentDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  });
  const [bookedSlots, setBookedSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [consultationType, setConsultationType] = useState('In-Clinic');
  const [reason, setReason] = useState('');
  const [initiatingPayment, setInitiatingPayment] = useState(false);

  // Razorpay demo modal state
  const [demoOrderData, setDemoOrderData] = useState(null);

  const fetchDoctors = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/doctors', {
        params: { search, specialization },
      });
      setDoctors(data.doctors);
    } catch {
      toast.error('Failed to load doctors');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctors();
  }, [specialization]);

  const fetchBookedSlots = async (doctorId, date) => {
    try {
      const { data } = await api.get(`/doctors/${doctorId}/availability`, {
        params: { date },
      });
      setBookedSlots(data.bookedSlots || []);
    } catch {
      setBookedSlots([]);
    }
  };

  useEffect(() => {
    if (selectedDoctor && appointmentDate) {
      fetchBookedSlots(selectedDoctor._id, appointmentDate);
      setSelectedSlot('');
    }
  }, [selectedDoctor, appointmentDate]);

  const verifyPaymentOnBackend = async (appointmentId, paymentPayload) => {
    try {
      await api.post('/payments/verify', {
        appointmentId,
        ...paymentPayload,
      });
      toast.success('Payment verified & appointment confirmed!');
      setDemoOrderData(null);
      setSelectedDoctor(null);
      navigate('/patient/appointments');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Payment verification failed');
      throw err;
    }
  };

  const handleBookAndPay = async (e) => {
    e.preventDefault();
    if (!selectedSlot) {
      toast.error('Please select an available time slot');
      return;
    }

    setInitiatingPayment(true);
    try {
      const { data } = await api.post('/payments/create-order', {
        doctorProfileId: selectedDoctor._id,
        appointmentDate,
        timeSlot: selectedSlot,
        consultationType,
        reason,
      });

      if (data.demoMode) {
        setDemoOrderData(data);
      } else {
        if (!window.Razorpay) {
          toast.error('Razorpay SDK failed to load. Check internet connection.');
          return;
        }
        const options = {
          key: data.keyId,
          amount: data.order.amount,
          currency: data.order.currency,
          name: 'MediCare Pro Clinic',
          description: `${consultationType} Consultation with ${data.doctorName}`,
          order_id: data.order.id,
          prefill: {
            name: user?.name || '',
            email: user?.email || '',
            contact: user?.phone || '',
          },
          theme: {
            color: '#0d9488',
          },
          handler: async (response) => {
            await verifyPaymentOnBackend(data.appointmentId, {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              demoMode: false,
            });
          },
        };
        const rzp = new window.Razorpay(options);
        rzp.on('payment.failed', () => {
          toast.error('Razorpay payment failed or cancelled');
        });
        rzp.open();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not initiate payment');
    } finally {
      setInitiatingPayment(false);
    }
  };

  const sortedDoctors = [...doctors].sort((a, b) => {
    if (sortBy === 'fee_asc') return a.consultationFee - b.consultationFee;
    if (sortBy === 'fee_desc') return b.consultationFee - a.consultationFee;
    if (sortBy === 'exp') return b.experience - a.experience;
    return (b.rating || 4.8) - (a.rating || 4.8);
  });

  return (
    <div className="space-y-6">
      {/* Patient Welcome Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-teal-950 to-teal-900 text-white rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-teal-300 bg-teal-500/20 px-2.5 py-1 rounded-full">
            MediCare Pro Patient Portal
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold mt-2.5">
            Welcome back, {user?.name?.split(' ')[0]}
          </h2>
          <p className="text-xs text-teal-100/85 mt-1">
            Book verified specialists with real-time slot locking, Razorpay PIN checkout &amp; instant SMS receipts.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/patient/appointments')}
          className="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-semibold text-white shrink-0 cursor-pointer transition-colors"
        >
          View My Appointments →
        </button>
      </div>

      {/* Search & Filter */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchDoctors();
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by doctor name, specialization, or qualification..."
              className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3.5 py-2.5 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            <option value="rating">Sort: Top Rated</option>
            <option value="exp">Sort: Most Experienced</option>
            <option value="fee_asc">Sort: Fee Low to High</option>
            <option value="fee_desc">Sort: Fee High to Low</option>
          </select>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Search
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {SPECIALIZATIONS.map((spec) => (
            <button
              key={spec}
              type="button"
              onClick={() => setSpecialization(spec)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                specialization === spec
                  ? 'bg-teal-600 text-white border-teal-600'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {spec}
            </button>
          ))}
        </div>
      </div>

      {/* Doctors Grid */}
      {loading ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-64 bg-white rounded-2xl border border-slate-200 animate-pulse" />
          ))}
        </div>
      ) : sortedDoctors.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <p className="text-slate-500 text-sm">No doctors matched your filter criteria.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {sortedDoctors.map((doc) => (
            <div
              key={doc._id}
              className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between hover:shadow-lg transition-shadow"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    {doc.photoUrl ? (
                      <img
                        src={doc.photoUrl}
                        alt={doc.user?.name}
                        className="w-14 h-14 rounded-2xl object-cover border border-teal-100 shadow-xs shrink-0"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-2xl bg-teal-600 text-white font-bold flex items-center justify-center text-lg shadow-xs shrink-0">
                        {doc.user?.name?.replace('Dr. ', '').charAt(0)}
                      </div>
                    )}
                    <div>
                      <h3 className="font-bold text-slate-900">{doc.user?.name}</h3>
                      <p className="text-xs font-semibold text-teal-600">{doc.specialization}</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                    <Star className="w-3 h-3 fill-amber-500" />
                    {doc.rating || 4.8}
                  </span>
                </div>

                <p className="text-xs text-slate-500 mt-3 font-medium">
                  {doc.qualification} • {doc.experience} yrs exp
                </p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400 mt-1.5">
                  {doc.clinicRoom && (
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-teal-600" />
                      {doc.clinicRoom}
                    </span>
                  )}
                  {doc.consultationDuration && (
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3 text-teal-600" />
                      {doc.consultationDuration}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 mt-2.5 line-clamp-2 leading-relaxed">
                  {doc.bio}
                </p>
                {doc.services?.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-3">
                    {doc.services.slice(0, 2).map((srv) => (
                      <span
                        key={srv}
                        className="text-[10px] font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md"
                      >
                        {srv}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] text-slate-400 block">Consultation Fee</span>
                  <span className="text-base font-extrabold text-slate-900">
                    ₹{doc.consultationFee}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setProfileDoctor(doc)}
                    className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                  >
                    Full Profile
                  </button>
                  <button
                    type="button"
                    disabled={!doc.isAvailable}
                    onClick={() => setSelectedDoctor(doc)}
                    className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    {doc.isAvailable ? 'Book & Pay' : 'Unavailable'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Booking Modal */}
      {selectedDoctor && (
        <div className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                {selectedDoctor.photoUrl && (
                  <img
                    src={selectedDoctor.photoUrl}
                    alt={selectedDoctor.user?.name}
                    className="w-12 h-12 rounded-xl object-cover border border-slate-200"
                  />
                )}
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Book Appointment with {selectedDoctor.user?.name}
                  </h3>
                  <p className="text-xs text-teal-600 font-semibold">
                    {selectedDoctor.specialization} • Fee: ₹{selectedDoctor.consultationFee}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedDoctor(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleBookAndPay} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Consultation Mode
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'In-Clinic', label: 'In-Clinic Visit', icon: Building2 },
                    { id: 'Video', label: 'Video Consult', icon: Video },
                  ].map((modeOpt) => {
                    const Icon = modeOpt.icon;
                    const active = consultationType === modeOpt.id;
                    return (
                      <button
                        key={modeOpt.id}
                        type="button"
                        onClick={() => setConsultationType(modeOpt.id)}
                        className={`flex items-center justify-center gap-2 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                          active
                            ? 'bg-teal-50 border-teal-600 text-teal-700'
                            : 'bg-white border-slate-200 text-slate-600'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        {modeOpt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Select Date
                </label>
                <input
                  type="date"
                  required
                  min={new Date().toISOString().split('T')[0]}
                  value={appointmentDate}
                  onChange={(e) => setAppointmentDate(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Available Time Slots
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {selectedDoctor.timeSlots.map((slot) => {
                    const isBooked = bookedSlots.includes(slot);
                    const isSelected = selectedSlot === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        disabled={isBooked}
                        onClick={() => setSelectedSlot(slot)}
                        className={`py-2 px-2 rounded-xl text-xs font-semibold border transition-all ${
                          isBooked
                            ? 'bg-slate-100 text-slate-400 border-slate-200 line-through cursor-not-allowed'
                            : isSelected
                            ? 'bg-teal-600 text-white border-teal-600 shadow-xs cursor-pointer'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-teal-400 cursor-pointer'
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
                  Reason for Visit / Symptoms
                </label>
                <textarea
                  rows="2"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Describe your symptoms or consultation purpose..."
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <button
                type="submit"
                disabled={initiatingPayment}
                className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-md transition-colors disabled:opacity-60 cursor-pointer"
              >
                <CreditCard className="w-4 h-4" />
                {initiatingPayment
                  ? 'Initiating Razorpay...'
                  : `Pay ₹${selectedDoctor.consultationFee} & Confirm Booking`}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Deep Doctor Profile Modal */}
      {profileDoctor && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-4">
                {profileDoctor.photoUrl ? (
                  <img
                    src={profileDoctor.photoUrl}
                    alt={profileDoctor.user?.name}
                    className="w-20 h-20 rounded-2xl object-cover border border-teal-100 shadow-sm"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-2xl bg-teal-600 text-white font-bold flex items-center justify-center text-2xl">
                    {profileDoctor.user?.name?.replace('Dr. ', '').charAt(0)}
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-xl font-bold text-slate-900">
                      {profileDoctor.user?.name}
                    </h3>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                      <Star className="w-3 h-3 fill-amber-500" />
                      {profileDoctor.rating || 4.8} ({profileDoctor.reviewCount || 40} reviews)
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-teal-600 mt-0.5">
                    {profileDoctor.specialization} • {profileDoctor.qualification}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Reg No: <span className="font-mono">{profileDoctor.medicalRegNo || 'MCI-2026-10492'}</span> •{' '}
                    {profileDoctor.experience} years experience
                  </p>
                </div>
              </div>
              <button
                onClick={() => setProfileDoctor(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-400 block">Clinic Location</span>
                <strong className="text-slate-800 flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3.5 h-3.5 text-teal-600" />
                  {profileDoctor.clinicRoom || 'Main Wing'}
                </strong>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-400 block">Slot Duration</span>
                <strong className="text-slate-800 flex items-center gap-1 mt-0.5">
                  <Clock className="w-3.5 h-3.5 text-teal-600" />
                  {profileDoctor.consultationDuration || '20 mins'}
                </strong>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-400 block">Languages</span>
                <strong className="text-slate-800 flex items-center gap-1 mt-0.5">
                  <Languages className="w-3.5 h-3.5 text-teal-600" />
                  {(profileDoctor.languages || ['English', 'Hindi']).join(', ')}
                </strong>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                About Specialist
              </h4>
              <p className="text-sm text-slate-700 leading-relaxed">{profileDoctor.bio}</p>
            </div>

            {profileDoctor.services?.length > 0 && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Procedures &amp; Clinical Services
                </h4>
                <div className="flex flex-wrap gap-2">
                  {profileDoctor.services.map((srv) => (
                    <span
                      key={srv}
                      className="text-xs font-medium bg-teal-50 text-teal-800 border border-teal-200 px-3 py-1 rounded-full"
                    >
                      {srv}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {profileDoctor.awards?.length > 0 && (
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Awards &amp; Recognition
                </h4>
                <div className="space-y-1.5">
                  {profileDoctor.awards.map((awd) => (
                    <p key={awd} className="text-xs text-slate-700 flex items-center gap-2">
                      <Award className="w-4 h-4 text-amber-500 shrink-0" />
                      {awd}
                    </p>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-400 block">Consultation Fee</span>
                <span className="text-xl font-extrabold text-slate-900">
                  ₹{profileDoctor.consultationFee}
                </span>
              </div>
              <button
                type="button"
                disabled={!profileDoctor.isAvailable}
                onClick={() => {
                  const doc = profileDoctor;
                  setProfileDoctor(null);
                  setSelectedDoctor(doc);
                }}
                className="px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:bg-slate-200 text-white text-sm font-semibold cursor-pointer"
              >
                Book Appointment Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Razorpay Demo Checkout Simulator */}
      <RazorpayDemoModal
        isOpen={Boolean(demoOrderData)}
        orderData={demoOrderData}
        user={user}
        onClose={() => setDemoOrderData(null)}
        onSuccess={(paymentPayload) =>
          verifyPaymentOnBackend(demoOrderData.appointmentId, paymentPayload)
        }
      />
    </div>
  );
};

const MyAppointmentsView = () => {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [receiptApt, setReceiptApt] = useState(null);
  const [interpreterApt, setInterpreterApt] = useState(null);
  const [videoApt, setVideoApt] = useState(null);
  const [rescheduleApt, setRescheduleApt] = useState(null);
  const [rescheduleForm, setRescheduleForm] = useState({ appointmentDate: '', timeSlot: '' });
  const [rescheduling, setRescheduling] = useState(false);
  const [reportApt, setReportApt] = useState(null);
  const [reportForm, setReportForm] = useState({ title: '', category: 'Lab Report', fileData: '' });
  const [uploadingReport, setUploadingReport] = useState(false);

  const loadAppointments = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/appointments/my');
      setAppointments(data.appointments);
    } catch {
      toast.error('Failed to load appointments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAppointments();
  }, []);

  const handleCancel = async (id) => {
    try {
      await api.patch(`/appointments/${id}/cancel`);
      toast.success('Appointment cancelled & refund processed');
      loadAppointments();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot cancel appointment');
    }
  };

  const handleReschedule = async (e) => {
    e.preventDefault();
    if (!rescheduleForm.appointmentDate || !rescheduleForm.timeSlot) {
      return toast.error('Please pick a new date and time slot');
    }
    setRescheduling(true);
    try {
      await api.patch(`/appointments/${rescheduleApt._id}/reschedule`, rescheduleForm);
      toast.success('Appointment rescheduled!');
      setRescheduleApt(null);
      loadAppointments();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reschedule');
    } finally {
      setRescheduling(false);
    }
  };

  const handleReportFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      return toast.error('Please choose a file under 3 MB');
    }
    const reader = new FileReader();
    reader.onload = () => {
      setReportForm((prev) => ({
        ...prev,
        title: prev.title || file.name,
        fileData: reader.result,
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleUploadReport = async (e) => {
    e.preventDefault();
    if (!reportForm.fileData) return toast.error('Please select a file');
    setUploadingReport(true);
    try {
      await api.post(`/appointments/${reportApt._id}/reports`, reportForm);
      toast.success('Medical report uploaded!');
      setReportApt(null);
      setReportForm({ title: '', category: 'Lab Report', fileData: '' });
      loadAppointments();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to upload report');
    } finally {
      setUploadingReport(false);
    }
  };

  const downloadCalendarInvite = (apt) => {
    const cleanDate = (apt.appointmentDate || '').replace(/-/g, '');
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//MediCare Pro//Appointment//EN',
      'BEGIN:VEVENT',
      `UID:${apt._id}@medicarepro.local`,
      `DTSTART;VALUE=DATE:${cleanDate}`,
      `SUMMARY:Consultation with ${apt.doctor?.name || 'Doctor'} (${apt.timeSlot})`,
      `DESCRIPTION:${apt.consultationType || 'In-Clinic'} Consultation - ${apt.reason || 'General'}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MediCare_${apt.appointmentDate}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return <div className="h-48 bg-white rounded-2xl border border-slate-200 animate-pulse" />;
  }

  return (
    <div className="space-y-4">
      {appointments.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <Calendar className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-600 font-medium">No appointments booked yet.</p>
          <p className="text-xs text-slate-400 mt-1">
            Browse specialists to book your first consultation.
          </p>
        </div>
      ) : (
        appointments.map((apt) => (
          <div
            key={apt._id}
            className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h3 className="font-bold text-slate-900">{apt.doctor?.name}</h3>
                  <span className="text-xs font-semibold text-teal-600 bg-teal-50 px-2.5 py-0.5 rounded-full">
                    {apt.doctorProfile?.specialization}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full">
                    {apt.consultationType || 'In-Clinic'}
                  </span>
                  <span
                    className={`text-[11px] font-semibold uppercase px-2.5 py-0.5 rounded-full border ${
                      statusStyles[apt.status] || 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {apt.status}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 mt-2">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {apt.appointmentDate}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {apt.timeSlot}
                  </span>
                  <span className="flex items-center gap-1 text-emerald-700 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    ₹{apt.consultationFee} ({apt.paymentStatus})
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-center flex-wrap">
                {apt.status !== 'cancelled' && (
                  <>
                    <button
                      type="button"
                      onClick={() => setVideoApt(apt)}
                      className="px-3.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Video className="w-3.5 h-3.5" />
                      Video Call
                    </button>
                    <button
                      type="button"
                      onClick={() => setInterpreterApt(apt)}
                      className="px-3.5 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Languages className="w-3.5 h-3.5" />
                      Live Interpreter
                    </button>
                    <button
                      type="button"
                      onClick={() => setReportApt(apt)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Upload Report
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setReceiptApt(apt)}
                  className="px-3.5 py-1.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Receipt &amp; Rx
                </button>
                {apt.status === 'confirmed' && (
                  <>
                    <button
                      type="button"
                      onClick={() => downloadCalendarInvite(apt)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      title="Download .ics calendar invite"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" />
                      .ICS
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRescheduleApt(apt);
                        setRescheduleForm({
                          appointmentDate: apt.appointmentDate,
                          timeSlot: apt.timeSlot,
                        });
                      }}
                      className="px-3 py-1.5 rounded-xl border border-amber-200 text-amber-700 hover:bg-amber-50 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Reschedule
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCancel(apt._id)}
                      className="px-3.5 py-1.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Cancel
                    </button>
                  </>
                )}
              </div>
            </div>

            {(apt.diagnosis || apt.doctorNotes || apt.prescription) && (
              <div className="bg-teal-50/60 border border-teal-100 rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-teal-800">
                    <FileText className="w-4 h-4" />
                    Clinical Summary &amp; E-Prescription
                  </span>
                  {apt.vitals?.bp && (
                    <span className="text-[11px] font-medium text-teal-700 flex items-center gap-1">
                      <Activity className="w-3.5 h-3.5" />
                      BP: {apt.vitals.bp} • Temp: {apt.vitals.temp} • Pulse: {apt.vitals.pulse}
                    </span>
                  )}
                </div>
                {apt.diagnosis && (
                  <p className="text-xs text-slate-800">
                    <strong>Diagnosis:</strong> {apt.diagnosis}
                  </p>
                )}
                {apt.doctorNotes && (
                  <p className="text-xs text-slate-700">
                    <strong>Notes:</strong> {apt.doctorNotes}
                  </p>
                )}
                {apt.prescription && (
                  <p className="text-xs text-slate-700">
                    <strong>Prescription:</strong> {apt.prescription}
                  </p>
                )}
              </div>
            )}
          </div>
        ))
      )}

      {/* Printable Receipt & Prescription Modal */}
      {receiptApt && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4 mb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900">MediCare Pro Receipt &amp; Rx</h3>
                <p className="text-xs text-slate-500">Official Consultation &amp; Payment Record</p>
              </div>
              <button
                onClick={() => setReceiptApt(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div>
                  <span className="text-slate-400 block">Patient</span>
                  <strong className="text-slate-900">{user?.name}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Doctor</span>
                  <strong className="text-slate-900">{receiptApt.doctor?.name}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Date &amp; Slot</span>
                  <strong className="text-slate-900">
                    {receiptApt.appointmentDate} • {receiptApt.timeSlot}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-400 block">Amount Paid</span>
                  <strong className="text-emerald-700">
                    ₹{receiptApt.consultationFee} ({receiptApt.paymentStatus})
                  </strong>
                </div>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 space-y-1 font-mono text-[11px] text-slate-600">
                <p>Razorpay Order ID: {receiptApt.razorpayOrderId || 'N/A'}</p>
                <p>Razorpay Payment ID: {receiptApt.razorpayPaymentId || 'N/A'}</p>
                <p>Verification Code: MC-{receiptApt._id?.slice(-8).toUpperCase()}</p>
                <div className="pt-1 mt-1 border-t border-slate-100 flex justify-between text-slate-700">
                  <span>Base Consultation (excl. 18% GST):</span>
                  <span>₹{(receiptApt.consultationFee / 1.18).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span>GST (18%):</span>
                  <span>₹{(receiptApt.consultationFee - receiptApt.consultationFee / 1.18).toFixed(2)}</span>
                </div>
                {receiptApt.refundDetails?.refundId && (
                  <p className="text-amber-700 pt-1">
                    Refund ID: {receiptApt.refundDetails.refundId} (₹{receiptApt.refundDetails.refundAmount})
                  </p>
                )}
              </div>

              {receiptApt.structuredPrescription?.length > 0 && (
                <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 space-y-2">
                  <p className="font-bold text-teal-900">E-Prescription</p>
                  <table className="w-full text-left text-[11px]">
                    <thead>
                      <tr className="text-teal-800 border-b border-teal-200">
                        <th className="py-1">Medicine</th>
                        <th className="py-1">Dosage</th>
                        <th className="py-1">Freq</th>
                        <th className="py-1">Duration</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-teal-100 text-slate-700">
                      {receiptApt.structuredPrescription.map((med, i) => (
                        <tr key={i}>
                          <td className="py-1 font-semibold">{med.medicine}</td>
                          <td className="py-1">{med.dosage}</td>
                          <td className="py-1">{med.frequency}</td>
                          <td className="py-1">{med.duration}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {receiptApt.prescription && (
                <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 space-y-1">
                  <p className="font-bold text-teal-900">Rx Notes</p>
                  <p className="text-slate-700">{receiptApt.prescription}</p>
                </div>
              )}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Receipt
              </button>
            </div>
          </div>
        </div>
      )}

      <RealtimeInterpreter
        isOpen={Boolean(interpreterApt)}
        onClose={() => setInterpreterApt(null)}
        appointment={interpreterApt}
        currentUser={user}
      />

      <VideoConsultRoom
        isOpen={Boolean(videoApt)}
        onClose={() => setVideoApt(null)}
        appointment={videoApt}
        currentUser={user}
      />

      {/* Reschedule Modal */}
      {rescheduleApt && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">Reschedule Appointment</h3>
              <button onClick={() => setRescheduleApt(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleReschedule} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">New Date</label>
                <input
                  type="date"
                  value={rescheduleForm.appointmentDate}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setRescheduleForm({ ...rescheduleForm, appointmentDate: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">New Time Slot</label>
                <div className="grid grid-cols-3 gap-2">
                  {(rescheduleApt.doctorProfile?.timeSlots || ['09:00 AM', '10:00 AM', '11:00 AM', '02:00 PM', '03:00 PM', '04:00 PM']).map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setRescheduleForm({ ...rescheduleForm, timeSlot: slot })}
                      className={`py-2 px-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                        rescheduleForm.timeSlot === slot
                          ? 'bg-teal-600 text-white border-teal-600'
                          : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="submit"
                disabled={rescheduling}
                className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold cursor-pointer"
              >
                {rescheduling ? 'Rescheduling...' : 'Confirm Reschedule'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Upload Medical Report Modal */}
      {reportApt && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">Upload Medical Report</h3>
              <button onClick={() => setReportApt(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleUploadReport} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Report Title</label>
                <input
                  type="text"
                  placeholder="e.g., Complete Blood Count (CBC)"
                  value={reportForm.title}
                  onChange={(e) => setReportForm({ ...reportForm, title: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                <select
                  value={reportForm.category}
                  onChange={(e) => setReportForm({ ...reportForm, category: e.target.value })}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                >
                  <option value="Lab Report">Lab Report</option>
                  <option value="Scan / X-Ray">Scan / X-Ray</option>
                  <option value="Prior Prescription">Prior Prescription</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">File (PDF or Image, max 3MB)</label>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={handleReportFileChange}
                  className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-teal-50 file:text-teal-700 file:font-semibold"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={uploadingReport}
                className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold cursor-pointer"
              >
                {uploadingReport ? 'Uploading...' : 'Attach Report to Visit'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

const MyPrescriptionsView = () => {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/appointments/my')
      .then((res) => {
        const withRx = (res.data.appointments || []).filter(
          (a) => a.prescription || a.diagnosis || a.doctorNotes
        );
        setRecords(withRx);
      })
      .catch(() => toast.error('Failed to load prescriptions'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="h-48 bg-white rounded-2xl border border-slate-200 animate-pulse" />;
  }

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            My E-Prescriptions &amp; Clinical Records
          </h2>
          <p className="text-xs text-slate-500">
            Official diagnoses, vitals, and medications prescribed by your doctors
          </p>
        </div>
        <span className="text-xs font-semibold text-teal-700 bg-teal-50 px-3 py-1 rounded-full border border-teal-200">
          {records.length} {records.length === 1 ? 'Record' : 'Records'}
        </span>
      </div>

      {records.some((r) => r.vitals?.bp || r.vitals?.temp || r.vitals?.pulse) && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Activity className="w-4 h-4 text-teal-600" />
            Vitals History Across Visits
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {records
              .filter((r) => r.vitals?.bp || r.vitals?.temp || r.vitals?.pulse)
              .slice(0, 6)
              .map((r) => (
                <div key={r._id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                  <p className="font-bold text-slate-800">{r.appointmentDate}</p>
                  <p className="text-slate-500">{r.doctor?.name}</p>
                  <p className="text-teal-700 font-semibold">
                    BP: {r.vitals?.bp || '-'} • Temp: {r.vitals?.temp || '-'} • Pulse: {r.vitals?.pulse || '-'}
                  </p>
                </div>
              ))}
          </div>
        </div>
      )}

      {records.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <FileText className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-600 font-medium">No prescriptions issued yet.</p>
          <p className="text-xs text-slate-400 mt-1">
            Once your doctor completes a consultation and issues an e-prescription, it will appear here.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {records.map((rec) => (
            <div
              key={rec._id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="font-bold text-slate-900">{rec.doctor?.name}</h3>
                    <p className="text-xs font-semibold text-teal-600">
                      {rec.doctorProfile?.specialization}
                    </p>
                  </div>
                  <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
                    {rec.appointmentDate}
                  </span>
                </div>

                {rec.diagnosis && (
                  <div className="text-xs">
                    <span className="font-semibold text-slate-500 uppercase tracking-wider text-[10px] block">
                      Diagnosis
                    </span>
                    <p className="font-bold text-slate-900 mt-0.5">{rec.diagnosis}</p>
                  </div>
                )}

                {(rec.vitals?.bp || rec.vitals?.temp || rec.vitals?.pulse) && (
                  <div className="flex flex-wrap gap-2 text-[11px] text-teal-800 bg-teal-50/70 px-3 py-2 rounded-xl border border-teal-100">
                    {rec.vitals.bp && <span><strong>BP:</strong> {rec.vitals.bp}</span>}
                    {rec.vitals.temp && <span>• <strong>Temp:</strong> {rec.vitals.temp}</span>}
                    {rec.vitals.pulse && <span>• <strong>Pulse:</strong> {rec.vitals.pulse}</span>}
                  </div>
                )}

                {rec.prescription && (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                    <span className="font-bold text-teal-700 uppercase tracking-wider text-[10px] block">
                      Prescribed Medications (Rx)
                    </span>
                    <p className="text-slate-800 whitespace-pre-line leading-relaxed">
                      {rec.prescription}
                    </p>
                  </div>
                )}

                {rec.doctorNotes && (
                  <p className="text-xs text-slate-600">
                    <strong className="text-slate-800">Doctor Notes:</strong> {rec.doctorNotes}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Prescription
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const PatientProfileView = () => {
  const { user, refreshUser } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    gender: user?.gender || '',
    age: user?.age || '',
    address: user?.address || '',
    medicalHistory: user?.medicalHistory || '',
    paymentPin: '',
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form };
      if (!payload.paymentPin) delete payload.paymentPin;
      await api.put('/auth/profile', payload);
      await refreshUser();
      setForm((prev) => ({ ...prev, paymentPin: '' }));
      toast.success('Profile updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="bg-white rounded-2xl border border-slate-200 p-6 max-w-2xl space-y-4"
    >
      <h2 className="text-base font-bold text-slate-900">Patient Profile &amp; Medical Info</h2>
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
          <input
            type="text"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Gender</label>
          <select
            value={form.gender}
            onChange={(e) => setForm({ ...form, gender: e.target.value })}
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
          >
            <option value="">Select</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Age</label>
          <input
            type="number"
            value={form.age}
            onChange={(e) => setForm({ ...form, age: e.target.value })}
            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
          />
        </div>
      </div>
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">Address</label>
        <input
          type="text"
          value={form.address}
          onChange={(e) => setForm({ ...form, address: e.target.value })}
          className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
        />
      </div>
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">
          Medical History / Allergies
        </label>
        <textarea
          rows="3"
          value={form.medicalHistory}
          onChange={(e) => setForm({ ...form, medicalHistory: e.target.value })}
          className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
        />
      </div>
      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1">
          Set / Update Razorpay Payment PIN (4–6 digits, default: 1234)
        </label>
        <input
          type="password"
          inputMode="numeric"
          maxLength={6}
          value={form.paymentPin}
          onChange={(e) => setForm({ ...form, paymentPin: e.target.value.replace(/\D/g, '') })}
          placeholder="Leave blank to keep existing PIN"
          className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
        />
      </div>
      <button
        type="submit"
        disabled={saving}
        className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold cursor-pointer"
      >
        {saving ? 'Saving...' : 'Save Changes'}
      </button>
    </form>
  );
};

const PatientDashboard = () => {
  return (
    <DashboardLayout
      title="Patient Portal"
      subtitle="Book specialist appointments, pay via Razorpay, and access prescriptions"
      navItems={patientNav}
    >
      <Routes>
        <Route index element={<FindDoctorsView />} />
        <Route path="appointments" element={<MyAppointmentsView />} />
        <Route path="prescriptions" element={<MyPrescriptionsView />} />
        <Route path="profile" element={<PatientProfileView />} />
      </Routes>
    </DashboardLayout>
  );
};

export default PatientDashboard;
