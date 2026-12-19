import { useState, useEffect } from 'react';
import {
  CreditCard,
  ShieldCheck,
  Smartphone,
  Building2,
  X,
  Lock,
  ArrowLeft,
  KeyRound,
  AlertCircle,
} from 'lucide-react';

const RazorpayDemoModal = ({ isOpen, orderData, user, onSuccess, onClose }) => {
  const [step, setStep] = useState('method'); // 'method' | 'pin'
  const [method, setMethod] = useState('upi');
  const [upiId, setUpiId] = useState('patient@okaxis');
  const [cardNumber, setCardNumber] = useState('4532 8910 2345 1111');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCvv, setCardCvv] = useState('123');
  const [bankName, setBankName] = useState('HDFC Bank');

  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setStep('method');
      setPin('');
      setPinError('');
      setProcessing(false);
    }
  }, [isOpen, orderData]);

  if (!isOpen || !orderData) return null;

  const amountInRupees = (orderData.order.amount / 100).toLocaleString('en-IN');

  const handleProceedToPin = (e) => {
    e.preventDefault();
    setPinError('');
    setStep('pin');
  };

  const handleVerifyPinAndPay = async (e) => {
    e.preventDefault();
    if (!/^\d{4,6}$/.test(pin)) {
      setPinError('Please enter a valid 4 to 6 digit Payment PIN');
      return;
    }

    setPinError('');
    setProcessing(true);
    try {
      const paymentResponse = {
        razorpay_order_id: orderData.order.id,
        razorpay_payment_id: `pay_rzp_${Date.now()}`,
        razorpay_signature: `sig_rzp_${Date.now()}`,
        paymentPin: pin,
        demoMode: true,
      };
      await onSuccess(paymentResponse);
    } catch (err) {
      setPinError(
        err.response?.data?.message || 'PIN verification failed. Please try again.'
      );
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200">
        {/* Razorpay Header */}
        <div className="bg-[#072654] text-white p-5 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider bg-blue-500/25 text-blue-100 px-2 py-0.5 rounded">
                Razorpay Secure Gateway
              </span>
            </div>
            <h3 className="text-lg font-bold mt-1.5">MediCare Pro Clinic</h3>
            <p className="text-xs text-blue-200">
              {orderData.doctorName} • {orderData.specialization}
            </p>
          </div>
          <div className="text-right">
            <button
              onClick={onClose}
              disabled={processing}
              className="text-blue-200 hover:text-white mb-2 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <p className="text-xl font-extrabold">₹{amountInRupees}</p>
          </div>
        </div>

        {step === 'method' ? (
          <form onSubmit={handleProceedToPin} className="p-5 space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-500 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200">
              <span className="font-mono truncate max-w-[180px]">{orderData.order.id}</span>
              <span className="truncate">{user?.email}</span>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Choose Payment Method
              </p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'upi', label: 'UPI / QR', icon: Smartphone },
                  { id: 'card', label: 'Card', icon: CreditCard },
                  { id: 'netbanking', label: 'Netbanking', icon: Building2 },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = method === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setMethod(opt.id)}
                      className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
                        active
                          ? 'border-blue-600 bg-blue-50 text-blue-700 shadow-xs'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {method === 'upi' && (
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-600">
                  UPI ID (GPay / PhonePe / Paytm / BHIM)
                </label>
                <input
                  type="text"
                  required
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}

            {method === 'card' && (
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-medium text-slate-600">Card Number</label>
                  <input
                    type="text"
                    required
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-slate-600">Expiry</label>
                    <input
                      type="text"
                      required
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600">CVV</label>
                    <input
                      type="password"
                      required
                      maxLength={4}
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
              </div>
            )}

            {method === 'netbanking' && (
              <div>
                <label className="text-xs font-medium text-slate-600">Select Bank</label>
                <select
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="w-full mt-1 px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  <option>HDFC Bank</option>
                  <option>ICICI Bank</option>
                  <option>State Bank of India</option>
                  <option>Axis Bank</option>
                  <option>Kotak Mahindra Bank</option>
                </select>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#2B84EA] hover:bg-[#1e72d6] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-md transition-colors cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              Proceed to PIN Verification (₹{amountInRupees})
            </button>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>256-bit Encrypted Razorpay Checkout</span>
            </div>
          </form>
        ) : (
          <form onSubmit={handleVerifyPinAndPay} className="p-6 space-y-5">
            <button
              type="button"
              onClick={() => setStep('method')}
              disabled={processing}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Change Payment Method
            </button>

            <div className="text-center space-y-1.5">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                <KeyRound className="w-6 h-6" />
              </div>
              <h4 className="text-base font-bold text-slate-900">
                Enter {method === 'upi' ? 'UPI' : method === 'card' ? 'Card' : 'Bank'} PIN
              </h4>
              <p className="text-xs text-slate-500">
                Authorizing payment of <strong>₹{amountInRupees}</strong> to MediCare Pro Clinic
              </p>
            </div>

            <div>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                autoFocus
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                placeholder="• • • •"
                className="w-full text-center tracking-[0.6em] text-2xl font-bold py-3 border-2 border-slate-300 rounded-xl focus:outline-none focus:border-blue-600"
              />
              <p className="text-[11px] text-center text-slate-400 mt-2">
                Default PIN is <strong className="text-slate-600">1234</strong> (customizable in
                Medical Profile)
              </p>
            </div>

            {pinError && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{pinError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={processing}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-md transition-colors disabled:opacity-60 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              {processing ? 'Authorizing Payment...' : `Authorize & Pay ₹${amountInRupees}`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default RazorpayDemoModal;
