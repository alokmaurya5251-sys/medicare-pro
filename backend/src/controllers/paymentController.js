import crypto from 'crypto';
import Razorpay from 'razorpay';
import Appointment from '../models/Appointment.js';
import DoctorProfile from '../models/DoctorProfile.js';
import User from '../models/User.js';

const isDemoMode = () => {
  const keyId = process.env.RAZORPAY_KEY_ID || '';
  const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
  return (
    !keyId ||
    !keySecret ||
    !keyId.startsWith('rzp_') ||
    keyId.includes('demo') ||
    keyId.includes('xxxxxx') ||
    keySecret.includes('demo') ||
    keySecret.includes('xxxxxx')
  );
};

const getRazorpayClient = () => {
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
};

export const getRazorpayConfig = async (req, res) => {
  res.json({
    keyId: process.env.RAZORPAY_KEY_ID || 'rzp_test_demo_key_id',
    demoMode: isDemoMode(),
  });
};

export const createRazorpayOrder = async (req, res) => {
  try {
    const {
      doctorProfileId,
      appointmentDate,
      timeSlot,
      reason,
      consultationType,
    } = req.body;

    if (!doctorProfileId || !appointmentDate || !timeSlot) {
      return res.status(400).json({
        message: 'Doctor, appointment date, and time slot are required',
      });
    }

    const doctorProfile = await DoctorProfile.findById(doctorProfileId).populate(
      'user',
      'name email isActive'
    );

    if (!doctorProfile || !doctorProfile.user || !doctorProfile.user.isActive) {
      return res.status(404).json({ message: 'Doctor not found' });
    }

    if (!doctorProfile.isAvailable || !doctorProfile.isApproved) {
      return res.status(400).json({ message: 'This doctor is currently unavailable for booking' });
    }

    const existingSlot = await Appointment.findOne({
      doctor: doctorProfile.user._id,
      appointmentDate,
      timeSlot,
      status: { $in: ['confirmed', 'completed'] },
    });

    if (existingSlot) {
      return res.status(409).json({
        message: 'This time slot is already booked. Please select another slot.',
      });
    }

    const amountInPaise = Math.round(doctorProfile.consultationFee * 100);
    const demo = isDemoMode();
    let order;

    if (demo) {
      order = {
        id: `order_demo_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        amount: amountInPaise,
        currency: 'INR',
        receipt: `rcpt_${Date.now()}`,
        status: 'created',
      };
    } else {
      const razorpay = getRazorpayClient();
      order = await razorpay.orders.create({
        amount: amountInPaise,
        currency: 'INR',
        receipt: `rcpt_${req.user._id.toString().slice(-6)}_${Date.now()}`,
        notes: {
          patientId: req.user._id.toString(),
          doctorId: doctorProfile.user._id.toString(),
          appointmentDate,
          timeSlot,
        },
      });
    }

    const appointment = await Appointment.create({
      patient: req.user._id,
      doctor: doctorProfile.user._id,
      doctorProfile: doctorProfile._id,
      appointmentDate,
      timeSlot,
      reason: reason || 'General Consultation',
      consultationType: consultationType || 'In-Clinic',
      status: 'pending_payment',
      consultationFee: doctorProfile.consultationFee,
      paymentStatus: 'pending',
      razorpayOrderId: order.id,
    });

    res.status(201).json({
      appointmentId: appointment._id,
      order,
      keyId: process.env.RAZORPAY_KEY_ID || 'rzp_test_demo_key_id',
      demoMode: demo,
      doctorName: doctorProfile.user.name,
      specialization: doctorProfile.specialization,
    });
  } catch (error) {
    console.error('Create Razorpay Order Error:', error);
    const errMsg =
      error?.error?.description || error.message || 'Failed to initiate Razorpay order';
    res.status(500).json({ message: errMsg });
  }
};

export const verifyRazorpayPayment = async (req, res) => {
  try {
    const {
      appointmentId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      paymentPin,
      demoMode,
    } = req.body;

    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) {
      return res.status(404).json({ message: 'Appointment record not found' });
    }

    if (appointment.patient.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to verify this appointment' });
    }

    const demo = isDemoMode() && Boolean(demoMode);

    if (demo) {
      const patientUser = await User.findById(req.user._id).select('+paymentPin');
      const expectedPin = patientUser?.paymentPin || '1234';
      if (!paymentPin || String(paymentPin).trim() !== expectedPin) {
        return res.status(400).json({
          message: `Invalid Payment PIN. Please enter your 4-6 digit PIN (default: ${expectedPin}).`,
        });
      }
    } else {
      const body = `${razorpay_order_id}|${razorpay_payment_id}`;
      const expectedSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(body)
        .digest('hex');

      if (expectedSignature !== razorpay_signature) {
        appointment.paymentStatus = 'failed';
        await appointment.save();
        return res.status(400).json({ message: 'Invalid Razorpay payment signature' });
      }
    }

    const conflict = await Appointment.findOne({
      _id: { $ne: appointment._id },
      doctor: appointment.doctor,
      appointmentDate: appointment.appointmentDate,
      timeSlot: appointment.timeSlot,
      status: { $in: ['confirmed', 'completed'] },
    });

    if (conflict) {
      return res.status(409).json({
        message: 'Slot was booked by another patient while payment was in progress',
      });
    }

    appointment.paymentStatus = 'paid';
    appointment.status = 'confirmed';
    appointment.razorpayOrderId = razorpay_order_id || appointment.razorpayOrderId;
    appointment.razorpayPaymentId = razorpay_payment_id || `pay_rzp_${Date.now()}`;
    appointment.razorpaySignature =
      razorpay_signature ||
      crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || 'rzp_secret')
        .update(`${appointment.razorpayOrderId}|${appointment.razorpayPaymentId}`)
        .digest('hex');
    appointment.paidAt = new Date();
    await appointment.save();

    const populated = await Appointment.findById(appointment._id)
      .populate('doctor', 'name email phone')
      .populate('doctorProfile', 'specialization qualification consultationFee')
      .populate('patient', 'name email phone');

    res.json({
      message: 'Payment verified and appointment confirmed',
      appointment: populated,
    });
  } catch (error) {
    console.error('Verify Razorpay Payment Error:', error);
    res.status(500).json({ message: error.message || 'Payment verification failed' });
  }
};
