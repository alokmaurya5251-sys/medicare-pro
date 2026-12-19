import DoctorProfile from '../models/DoctorProfile.js';
import Appointment from '../models/Appointment.js';
import { logAudit } from '../utils/auditLogger.js';

export const getPublicDoctors = async (req, res) => {
  try {
    const { search, specialization } = req.query;
    const query = { isApproved: true };

    if (specialization && specialization !== 'All') {
      query.specialization = { $regex: specialization, $options: 'i' };
    }

    let doctors = await DoctorProfile.find(query)
      .populate('user', 'name email phone gender isActive')
      .sort({ experience: -1 });

    doctors = doctors.filter((doc) => doc.user && doc.user.isActive);

    if (search) {
      const q = search.toLowerCase();
      doctors = doctors.filter(
        (doc) =>
          doc.user.name.toLowerCase().includes(q) ||
          doc.specialization.toLowerCase().includes(q) ||
          doc.qualification.toLowerCase().includes(q)
      );
    }

    res.json({ doctors });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getDoctorAvailability = async (req, res) => {
  try {
    const { date } = req.query;
    const doctor = await DoctorProfile.findById(req.params.id).populate(
      'user',
      'name email phone gender'
    );

    if (!doctor) {
      return res.status(404).json({ message: 'Doctor not found' });
    }

    let bookedSlots = [];
    if (date) {
      const appointments = await Appointment.find({
        doctor: doctor.user._id,
        appointmentDate: date,
        status: { $in: ['confirmed', 'completed'] },
      }).select('timeSlot');
      bookedSlots = appointments.map((a) => a.timeSlot);
    }

    res.json({ doctor, bookedSlots });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getMyDoctorDashboard = async (req, res) => {
  try {
    const doctorProfile = await DoctorProfile.findOne({ user: req.user._id }).populate(
      'user',
      'name email phone gender'
    );

    if (!doctorProfile) {
      return res.status(404).json({ message: 'Doctor profile not found' });
    }

    const appointments = await Appointment.find({
      doctor: req.user._id,
      status: { $ne: 'pending_payment' },
    })
      .sort({ appointmentDate: 1, createdAt: -1 })
      .populate('patient', 'name email phone age gender medicalHistory');

    const totalAppointments = appointments.length;
    const confirmedCount = appointments.filter((a) => a.status === 'confirmed').length;
    const completedCount = appointments.filter((a) => a.status === 'completed').length;
    const totalEarnings = appointments
      .filter((a) => a.paymentStatus === 'paid' && a.status !== 'cancelled')
      .reduce((sum, a) => sum + (a.consultationFee || 0), 0);

    res.json({
      doctorProfile,
      stats: {
        totalAppointments,
        confirmedCount,
        completedCount,
        totalEarnings,
      },
      appointments,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateMyDoctorProfile = async (req, res) => {
  try {
    const { consultationFee, bio, isAvailable, availableDays, timeSlots } = req.body;
    const doctorProfile = await DoctorProfile.findOne({ user: req.user._id });

    if (!doctorProfile) {
      return res.status(404).json({ message: 'Doctor profile not found' });
    }

    if (consultationFee !== undefined) doctorProfile.consultationFee = Number(consultationFee);
    if (bio !== undefined) doctorProfile.bio = bio;
    if (isAvailable !== undefined) doctorProfile.isAvailable = Boolean(isAvailable);
    if (Array.isArray(availableDays)) doctorProfile.availableDays = availableDays;
    if (Array.isArray(timeSlots)) doctorProfile.timeSlots = timeSlots;

    await doctorProfile.save();
    res.json({ message: 'Doctor profile updated successfully', doctorProfile });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateAppointmentByDoctor = async (req, res) => {
  try {
    const {
      status,
      doctorNotes,
      prescription,
      structuredPrescription,
      diagnosis,
      vitals,
    } = req.body;
    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    if (appointment.doctor.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this appointment' });
    }

    if (status) {
      appointment.status = status;
      if (status === 'cancelled' && appointment.paymentStatus === 'paid') {
        appointment.paymentStatus = 'refunded';
        appointment.refundDetails = {
          refundId: `rfnd_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          refundAmount: appointment.consultationFee,
          refundedAt: new Date(),
          reason: 'Cancelled by doctor',
        };
      }
    }
    if (doctorNotes !== undefined) appointment.doctorNotes = doctorNotes;
    if (prescription !== undefined) appointment.prescription = prescription;
    if (Array.isArray(structuredPrescription)) {
      appointment.structuredPrescription = structuredPrescription.filter(
        (item) => item && item.medicine && item.medicine.trim()
      );
    }
    if (diagnosis !== undefined) appointment.diagnosis = diagnosis;
    if (vitals !== undefined) appointment.vitals = vitals;

    await appointment.save();

    await logAudit({
      user: req.user,
      action: 'CONSULTATION_SAVED',
      targetType: 'Appointment',
      targetId: appointment._id,
      details: `Doctor updated consultation (${appointment.status})${diagnosis ? ` — Diagnosis: ${diagnosis}` : ''}`,
    });

    const updated = await Appointment.findById(appointment._id).populate(
      'patient',
      'name email phone age gender medicalHistory'
    );

    res.json({ message: 'Appointment updated successfully', appointment: updated });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
