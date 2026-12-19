import mongoose from 'mongoose';

const doctorProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    specialization: {
      type: String,
      required: [true, 'Specialization is required'],
      trim: true,
    },
    qualification: {
      type: String,
      required: [true, 'Qualification is required'],
      trim: true,
    },
    experience: {
      type: Number,
      required: true,
      min: 0,
      default: 1,
    },
    consultationFee: {
      type: Number,
      required: true,
      min: 1,
      default: 500,
    },
    bio: {
      type: String,
      trim: true,
      default: 'Experienced medical specialist committed to patient-centered care.',
    },
    availableDays: {
      type: [String],
      default: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    },
    timeSlots: {
      type: [String],
      default: [
        '09:00 AM',
        '09:30 AM',
        '10:00 AM',
        '10:30 AM',
        '11:00 AM',
        '11:30 AM',
        '02:00 PM',
        '02:30 PM',
        '03:00 PM',
        '04:00 PM',
        '05:00 PM',
      ],
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    isApproved: {
      type: Boolean,
      default: true,
    },
    rating: {
      type: Number,
      default: 4.8,
      min: 1,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 36,
    },
    languages: {
      type: [String],
      default: ['English', 'Hindi'],
    },
    clinicRoom: {
      type: String,
      default: 'Suite 201, Main Wing',
    },
    photoUrl: {
      type: String,
      default: '',
    },
    medicalRegNo: {
      type: String,
      default: 'MCI-2026-10492',
    },
    consultationDuration: {
      type: String,
      default: '20 mins',
    },
    services: {
      type: [String],
      default: ['Comprehensive Consultation', 'Follow-up Review', 'Preventive Screening'],
    },
    awards: {
      type: [String],
      default: ['Excellence in Clinical Care'],
    },
  },
  { timestamps: true }
);

const DoctorProfile = mongoose.model('DoctorProfile', doctorProfileSchema);
export default DoctorProfile;
