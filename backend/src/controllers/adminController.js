import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import User from '../models/User.js';
import DoctorProfile from '../models/DoctorProfile.js';
import Appointment from '../models/Appointment.js';
import AuditLog from '../models/AuditLog.js';
import { sendSmsVerificationPin } from '../utils/smsService.js';
import { logAudit } from '../utils/auditLogger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const getDashboardStats = async (req, res) => {
  try {
    const [
      totalPatients,
      totalDoctors,
      totalAppointments,
      confirmedAppointments,
      completedAppointments,
      paidAppointments,
      recentAppointments,
    ] = await Promise.all([
      User.countDocuments({ role: 'patient' }),
      DoctorProfile.countDocuments(),
      Appointment.countDocuments({ status: { $ne: 'pending_payment' } }),
      Appointment.countDocuments({ status: 'confirmed' }),
      Appointment.countDocuments({ status: 'completed' }),
      Appointment.find({ paymentStatus: 'paid' }).select('consultationFee paidAt'),
      Appointment.find({ status: { $ne: 'pending_payment' } })
        .sort({ createdAt: -1 })
        .limit(8)
        .populate('patient', 'name email phone')
        .populate('doctor', 'name email')
        .populate('doctorProfile', 'specialization'),
    ]);

    const totalRevenue = paidAppointments.reduce(
      (sum, item) => sum + (item.consultationFee || 0),
      0
    );

    res.json({
      stats: {
        totalPatients,
        totalDoctors,
        totalAppointments,
        confirmedAppointments,
        completedAppointments,
        totalRevenue,
      },
      recentAppointments,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getAllDoctors = async (req, res) => {
  try {
    const doctors = await DoctorProfile.find()
      .populate('user', 'name email phone gender isActive createdAt')
      .sort({ createdAt: -1 });
    res.json({ doctors });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createDoctor = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      gender,
      specialization,
      qualification,
      experience,
      consultationFee,
      bio,
      photoUrl,
      availableDays,
      timeSlots,
    } = req.body;

    if (!name || !email || !password || !specialization || !qualification) {
      return res.status(400).json({
        message: 'Name, email, password, specialization, and qualification are required',
      });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(400).json({ message: 'A user with this email already exists' });
    }

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      role: 'doctor',
      phone: phone || '',
      gender: gender || '',
    });

    const doctorProfile = await DoctorProfile.create({
      user: user._id,
      specialization,
      qualification,
      experience: Number(experience) || 1,
      consultationFee: Number(consultationFee) || 500,
      bio: bio || undefined,
      photoUrl: typeof photoUrl === 'string' ? photoUrl.trim() : '',
      availableDays:
        Array.isArray(availableDays) && availableDays.length > 0 ? availableDays : undefined,
      timeSlots: Array.isArray(timeSlots) && timeSlots.length > 0 ? timeSlots : undefined,
      isAvailable: true,
      isApproved: true,
    });

    const populated = await DoctorProfile.findById(doctorProfile._id).populate(
      'user',
      'name email phone gender isActive'
    );

    res.status(201).json({
      message: 'Doctor account created successfully',
      doctor: populated,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const toggleDoctorAvailability = async (req, res) => {
  try {
    const doctor = await DoctorProfile.findById(req.params.id).populate(
      'user',
      'name email phone isActive'
    );
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor not found' });
    }

    doctor.isAvailable = !doctor.isAvailable;
    await doctor.save();

    res.json({
      message: `Doctor marked as ${doctor.isAvailable ? 'Available' : 'Unavailable'}`,
      doctor,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteDoctor = async (req, res) => {
  try {
    const doctor = await DoctorProfile.findById(req.params.id);
    if (!doctor) {
      return res.status(404).json({ message: 'Doctor not found' });
    }

    await User.findByIdAndDelete(doctor.user);
    await DoctorProfile.findByIdAndDelete(doctor._id);

    res.json({ message: 'Doctor removed successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getAllPatients = async (req, res) => {
  try {
    const patients = await User.find({ role: 'patient' })
      .select('-password')
      .sort({ createdAt: -1 });
    res.json({ patients });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getAllAppointments = async (req, res) => {
  try {
    const { status, paymentStatus } = req.query;
    const filter = { status: { $ne: 'pending_payment' } };
    if (status && status !== 'all') filter.status = status;
    if (paymentStatus && paymentStatus !== 'all') filter.paymentStatus = paymentStatus;

    const appointments = await Appointment.find(filter)
      .sort({ createdAt: -1 })
      .populate('patient', 'name email phone age gender')
      .populate('doctor', 'name email phone')
      .populate('doctorProfile', 'specialization qualification consultationFee');

    res.json({ appointments });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateAppointmentStatusAdmin = async (req, res) => {
  try {
    const { status } = req.body;
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    appointment.status = status;
    await appointment.save();

    const updated = await Appointment.findById(appointment._id)
      .populate('patient', 'name email phone')
      .populate('doctor', 'name email')
      .populate('doctorProfile', 'specialization');

    res.json({ message: 'Appointment status updated', appointment: updated });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getGatewayConfig = async (req, res) => {
  res.json({
    razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
    hasRazorpaySecret: Boolean(process.env.RAZORPAY_KEY_SECRET),
    twilioSid: process.env.TWILIO_ACCOUNT_SID || '',
    twilioPhone: process.env.TWILIO_PHONE_NUMBER || '',
    hasTwilioToken: Boolean(process.env.TWILIO_AUTH_TOKEN),
    hasFast2smsKey: Boolean(process.env.FAST2SMS_API_KEY),
    hasTextbeltKey: Boolean(process.env.TEXTBELT_API_KEY),
  });
};

export const updateGatewayConfig = async (req, res) => {
  try {
    const keys = [
      'RAZORPAY_KEY_ID',
      'RAZORPAY_KEY_SECRET',
      'TWILIO_ACCOUNT_SID',
      'TWILIO_AUTH_TOKEN',
      'TWILIO_PHONE_NUMBER',
      'FAST2SMS_API_KEY',
      'TEXTBELT_API_KEY',
    ];

    const envPath = path.resolve(__dirname, '../../.env');
    let envContent = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf-8') : '';

    for (const key of keys) {
      if (req.body[key] !== undefined && String(req.body[key]).trim() !== '') {
        const val = String(req.body[key]).trim();
        process.env[key] = val;
        const regex = new RegExp(`^${key}=.*$`, 'm');
        if (regex.test(envContent)) {
          envContent = envContent.replace(regex, `${key}=${val}`);
        } else {
          envContent += `\n${key}=${val}`;
        }
      }
    }

    fs.writeFileSync(envPath, envContent.trim() + '\n', 'utf-8');
    await logAudit({
      user: req.user,
      action: 'GATEWAY_CONFIG_UPDATED',
      targetType: 'System',
      details: 'Updated payment/SMS gateway configuration in backend/.env',
    });
    res.json({ message: 'Gateway configuration saved to backend/.env and activated!' });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to update gateway config' });
  }
};

export const testSmsGateway = async (req, res) => {
  try {
    const { phone } = req.body;
    if (!phone) {
      return res.status(400).json({ message: 'Phone number is required' });
    }
    const testOtp = String(Math.floor(100000 + Math.random() * 900000));
    const result = await sendSmsVerificationPin(phone, testOtp);
    res.json({ result, testOtp: result.simulated ? testOtp : undefined });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getAuditLogs = async (req, res) => {
  try {
    const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(100);
    res.json({ logs });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
