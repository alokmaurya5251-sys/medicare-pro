import Appointment from '../models/Appointment.js';
import { logAudit } from '../utils/auditLogger.js';

export const getMyAppointments = async (req, res) => {
  try {
    const appointments = await Appointment.find({
      patient: req.user._id,
      status: { $ne: 'pending_payment' },
    })
      .sort({ createdAt: -1 })
      .populate('doctor', 'name email phone')
      .populate('doctorProfile', 'specialization qualification consultationFee timeSlots availableDays');

    res.json({ appointments });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const cancelMyAppointment = async (req, res) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    if (appointment.patient.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to cancel this appointment' });
    }

    if (appointment.status === 'completed') {
      return res.status(400).json({ message: 'Completed appointments cannot be cancelled' });
    }

    appointment.status = 'cancelled';
    if (appointment.paymentStatus === 'paid') {
      appointment.paymentStatus = 'refunded';
      appointment.refundDetails = {
        refundId: `rfnd_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        refundAmount: appointment.consultationFee,
        refundedAt: new Date(),
        reason: req.body?.reason || 'Cancelled by patient',
      };
    }
    await appointment.save();

    await logAudit({
      user: req.user,
      action: 'APPOINTMENT_CANCELLED_REFUND',
      targetType: 'Appointment',
      targetId: appointment._id,
      details: `Cancelled appointment (${appointment.appointmentDate} ${appointment.timeSlot}). Refund ₹${appointment.consultationFee} processed.`,
    });

    res.json({ message: 'Appointment cancelled and refund processed', appointment });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const rescheduleMyAppointment = async (req, res) => {
  try {
    const { appointmentDate, timeSlot } = req.body;
    if (!appointmentDate || !timeSlot) {
      return res.status(400).json({ message: 'New date and time slot are required' });
    }

    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    if (appointment.patient.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to reschedule this appointment' });
    }

    if (appointment.status !== 'confirmed') {
      return res.status(400).json({ message: 'Only confirmed appointments can be rescheduled' });
    }

    const conflict = await Appointment.findOne({
      _id: { $ne: appointment._id },
      doctor: appointment.doctor,
      appointmentDate,
      timeSlot,
      status: { $in: ['confirmed', 'completed'] },
    });

    if (conflict) {
      return res.status(409).json({ message: 'Selected slot is already booked. Choose another.' });
    }

    const oldSlot = `${appointment.appointmentDate} ${appointment.timeSlot}`;
    appointment.appointmentDate = appointmentDate;
    appointment.timeSlot = timeSlot;
    await appointment.save();

    await logAudit({
      user: req.user,
      action: 'APPOINTMENT_RESCHEDULED',
      targetType: 'Appointment',
      targetId: appointment._id,
      details: `Rescheduled from ${oldSlot} to ${appointmentDate} ${timeSlot}`,
    });

    res.json({ message: 'Appointment rescheduled successfully', appointment });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const uploadAppointmentReport = async (req, res) => {
  try {
    const { title, category, fileData } = req.body;
    if (!fileData) {
      return res.status(400).json({ message: 'Report file or link is required' });
    }

    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ message: 'Appointment not found' });
    }

    if (appointment.patient.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to upload reports to this appointment' });
    }

    appointment.medicalReports.push({
      title: title || 'Medical Report',
      category: category || 'Lab Report',
      fileData,
      uploadedAt: new Date(),
    });
    await appointment.save();

    await logAudit({
      user: req.user,
      action: 'MEDICAL_REPORT_UPLOADED',
      targetType: 'Appointment',
      targetId: appointment._id,
      details: `Uploaded ${category || 'Lab Report'}: ${title || 'Medical Report'}`,
    });

    res.status(201).json({
      message: 'Medical report attached to appointment',
      medicalReports: appointment.medicalReports,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
