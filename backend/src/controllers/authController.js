import User from '../models/User.js';
import DoctorProfile from '../models/DoctorProfile.js';
import generateToken from '../utils/generateToken.js';

export const registerUser = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      role,
      phone,
      gender,
      age,
      address,
      medicalHistory,
      // Doctor-specific fields
      specialization,
      qualification,
      experience,
      consultationFee,
      bio,
    } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }

    const targetRole = role === 'doctor' ? 'doctor' : 'patient';

    if (targetRole === 'doctor' && (!specialization || !qualification)) {
      return res.status(400).json({
        message: 'Specialization and qualification are required for doctor registration',
      });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(400).json({ message: 'An account with this email already exists' });
    }

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      role: targetRole,
      phone: phone || '',
      gender: gender || '',
      age: age ? Number(age) : undefined,
      address: address || '',
      medicalHistory: medicalHistory || '',
    });

    let doctorProfile = null;
    if (targetRole === 'doctor') {
      doctorProfile = await DoctorProfile.create({
        user: user._id,
        specialization,
        qualification,
        experience: Number(experience) || 1,
        consultationFee: Number(consultationFee) || 800,
        bio:
          bio ||
          `Experienced ${specialization} specialist committed to evidence-based patient care.`,
        isAvailable: true,
        isApproved: true,
      });
    }

    const token = generateToken(user._id, user.role);

    res.status(201).json({
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        gender: user.gender,
        age: user.age,
        address: user.address,
        medicalHistory: user.medicalHistory,
        doctorProfile,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to register account' });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password, role } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'This account has been deactivated by admin' });
    }

    if (role && user.role !== role) {
      return res.status(403).json({
        message: `This account is registered as "${user.role}", not "${role}". Please switch to the ${user.role} login tab.`,
      });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    let doctorProfile = null;
    if (user.role === 'doctor') {
      doctorProfile = await DoctorProfile.findOne({ user: user._id });
    }

    const token = generateToken(user._id, user.role);

    res.json({
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        gender: user.gender,
        age: user.age,
        address: user.address,
        medicalHistory: user.medicalHistory,
        doctorProfile,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Login failed' });
  }
};

export const getAccountDirectory = async (req, res) => {
  try {
    const users = await User.find({ isActive: true })
      .select('name email role')
      .sort({ role: 1, name: 1 });

    const profiles = await DoctorProfile.find().select('user specialization');
    const specMap = new Map(profiles.map((p) => [p.user.toString(), p.specialization]));

    const accounts = users.map((u) => ({
      _id: u._id,
      name: u.name,
      email: u.email,
      role: u.role,
      specialization: specMap.get(u._id.toString()) || '',
    }));

    res.json({ accounts });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getMe = async (req, res) => {
  try {
    let doctorProfile = null;
    if (req.user.role === 'doctor') {
      doctorProfile = await DoctorProfile.findOne({ user: req.user._id });
    }
    res.json({
      user: {
        ...req.user.toObject(),
        doctorProfile,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const { name, phone, gender, age, address, medicalHistory, paymentPin } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (name !== undefined) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (gender !== undefined) user.gender = gender;
    if (age !== undefined) user.age = age ? Number(age) : undefined;
    if (address !== undefined) user.address = address;
    if (medicalHistory !== undefined) user.medicalHistory = medicalHistory;
    if (paymentPin !== undefined) {
      if (!/^\d{4,6}$/.test(String(paymentPin))) {
        return res.status(400).json({ message: 'Payment PIN must be 4 to 6 digits' });
      }
      user.paymentPin = String(paymentPin);
    }

    await user.save();

    res.json({
      message: 'Profile updated successfully',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        gender: user.gender,
        age: user.age,
        address: user.address,
        medicalHistory: user.medicalHistory,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
