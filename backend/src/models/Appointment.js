import mongoose from 'mongoose';

const appointmentSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    doctorProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'DoctorProfile',
      required: true,
    },
    appointmentDate: {
      type: String,
      required: [true, 'Appointment date is required'],
    },
    timeSlot: {
      type: String,
      required: [true, 'Time slot is required'],
    },
    reason: {
      type: String,
      trim: true,
      default: 'General Consultation',
    },
    status: {
      type: String,
      enum: ['pending_payment', 'confirmed', 'completed', 'cancelled'],
      default: 'pending_payment',
    },
    consultationFee: {
      type: Number,
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending',
    },
    razorpayOrderId: {
      type: String,
      default: '',
    },
    razorpayPaymentId: {
      type: String,
      default: '',
    },
    razorpaySignature: {
      type: String,
      default: '',
    },
    paidAt: {
      type: Date,
    },
    doctorNotes: {
      type: String,
      trim: true,
      default: '',
    },
    diagnosis: {
      type: String,
      trim: true,
      default: '',
    },
    vitals: {
      bp: { type: String, default: '' },
      temp: { type: String, default: '' },
      pulse: { type: String, default: '' },
    },
    prescription: {
      type: String,
      trim: true,
      default: '',
    },
    structuredPrescription: [
      {
        medicine: { type: String, trim: true, default: '' },
        dosage: { type: String, trim: true, default: '' },
        frequency: { type: String, trim: true, default: '' },
        duration: { type: String, trim: true, default: '' },
        instructions: { type: String, trim: true, default: '' },
      },
    ],
    medicalReports: [
      {
        title: { type: String, trim: true, default: 'Medical Report' },
        category: { type: String, trim: true, default: 'Lab Report' },
        fileData: { type: String, default: '' },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    interpreterTranscript: [
      {
        id: { type: String, default: '' },
        senderId: { type: String, default: '' },
        senderName: { type: String, default: '' },
        senderRole: { type: String, default: '' },
        originalText: { type: String, default: '' },
        translatedText: { type: String, default: '' },
        sourceLang: { type: String, default: '' },
        targetLang: { type: String, default: '' },
        timestamp: { type: String, default: '' },
      },
    ],
    refundDetails: {
      refundId: { type: String, default: '' },
      refundAmount: { type: Number, default: 0 },
      refundedAt: { type: Date },
      reason: { type: String, default: '' },
    },
    consultationType: {
      type: String,
      enum: ['In-Clinic', 'Video'],
      default: 'In-Clinic',
    },
    patientPhone: {
      type: String,
      default: '',
    },
    smsNotification: {
      sent: { type: Boolean, default: false },
      phone: { type: String, default: '' },
      message: { type: String, default: '' },
      provider: { type: String, default: '' },
      sid: { type: String, default: '' },
      sentAt: { type: Date },
    },
  },
  { timestamps: true }
);

appointmentSchema.index({ doctor: 1, appointmentDate: 1, timeSlot: 1 });
appointmentSchema.index({ patient: 1, createdAt: -1 });

const Appointment = mongoose.model('Appointment', appointmentSchema);
export default Appointment;
