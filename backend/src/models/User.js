import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  firebaseUid: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  email: {
    type: String,
    sparse: true, // Allows null but unique if exists
    lowercase: true,
    trim: true
  },
  phoneNumber: {
    type: String,
    sparse: true
  },
  displayName: {
    type: String,
    required: true
  },
  photoURL: {
    type: String
  },
  authProvider: {
    type: String,
    enum: ['google', 'phone', 'email'],
    required: true
  },
  emailVerified: {
    type: Boolean,
    default: false
  },
  phoneVerified: {
    type: Boolean,
    default: false
  },
  profile: {
    dateOfBirth: Date,
    gender: {
      type: String,
      enum: ['male', 'female', 'other']
    },
    address: String
  },
  lastLogin: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes for efficient queries
userSchema.index({ email: 1 }, { sparse: true });
userSchema.index({ phoneNumber: 1 }, { sparse: true });
userSchema.index({ firebaseUid: 1 }, { unique: true });

const User = mongoose.model('User', userSchema);

export default User;

