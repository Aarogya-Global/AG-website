import mongoose from 'mongoose';

const hospitalSchema = new mongoose.Schema({
  // Hospital ID
  id: {
    type: String,
    required: [true, 'Hospital ID is required'],
    trim: true,
    uppercase: true
  },
  
  // Hospital Name
  name: {
    type: String,
    required: [true, 'Hospital name is required'],
    trim: true
  },
  
  // Location
  location: {
    type: String,
    required: [true, 'Hospital location is required'],
    trim: true
  },
  
  // Rating
  rating: {
    userScore: {
      type: Number,
      min: 0,
      max: 10
    },
    googleRating: {
      type: Number,
      min: 0,
      max: 5
    }
  },
  
  // Overview
  overview: {
    founded: {
      type: String,
      trim: true
    },
    patients: {
      type: String,
      trim: true // e.g., "50,000+ patients annually"
    },
    doctors: {
      type: Number,
      min: 0
    },
    sizeAndCapacity: {
      ot: {
        type: Number,
        min: 0
      },
      icu: {
        type: Number,
        min: 0
      },
      patientBeds: {
        type: Number,
        min: 0
      }
    },
    clinicType: [{
      type: String,
      enum: ['Multi-Specialty', 'Super Specialty', 'General', 'Specialty', 'Chain', 'Standalone'],
      trim: true
    }],
    typeOfCare: [{
      type: String,
      enum: ['Emergency', 'Outpatient', 'Inpatient', 'Both'],
      trim: true
    }],
    ageGroup: [{
      type: String,
      enum: ['Pediatric', 'Adult', 'Geriatric', 'All Ages'],
      trim: true
    }]
  },
  
  // Specialties
  specialties: [{
    name: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      trim: true
    },
    keyServices: [{
      type: String,
      trim: true
    }],
  }],
  
  // Hospital features and facilities
  hospitalFeatures: [{
    name: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      trim: true
    },
  }],
  
  // Advanced medical equipment
  advancedMedicalEquipment: [{
    name: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      trim: true
    },
  }],

  // References to master data (hospital specialities and medical equipments)
  specialityIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'HospitalSpeciality'
  }],
  equipmentIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'MedicalEquipment'
  }],
  
  // About fields
  about: {
    description: {
      type: String,
      trim: true
    },
    vision: {
      type: String,
      trim: true
    },
    mission: {
      type: String,
      trim: true
    }
  },
  
  // Certificates & Accreditations
  accreditation: [{
    type: String,
    trim: true,
    enum: ['JCI', 'NABH', 'NABL', 'ISO', 'CAP']
  }],
  
  // Doctors
  doctors: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Doctor'
  }],
  
  // Gallery
  gallery: [{
    type: String,
    trim: true
  }],
  
  // Location & Contact
  contact: {
    website: {
      type: String,
      trim: true
    },
    address: {
      type: String,
      trim: true
    }
  },
  
  // How to Reach Us
  howToReach: {
    type: String,
    trim: true
  },
  
  // Nearby Landmarks
  nearbyLandmarks: [{
    type: {
      type: String,
      enum: ['Metro Station', 'Bus Stop', 'Railway Station', 'Airport', 'Shopping Mall', 'Hotel', 'Restaurant', 'Park', 'Other'],
      trim: true
    },
    direction: {
      type: String,
      trim: true // e.g., "North", "South-East"
    }
  }],
  
  // Additional Services
  additionalServices: [{
    name: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      trim: true
    },
    category: {
      type: String,
      enum: ['Transportation', 'Accommodation', 'Food', 'Parking', 'Banking', 'Pharmacy', 'Other'],
      trim: true
    },
    available: {
      type: Boolean,
      default: true
    },
    cost: {
      type: String,
      trim: true // e.g., "Free", "₹50/hour", "As per standard rates"
    }
  }],
  isActive: {
    type: Boolean,
    default: true,
    required: true
  },
  // Track which admin user created this hospital
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AdminUser',
    required: false // Made optional to handle hardcoded admin case
  },
  // Track which admin user last updated this hospital
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AdminUser',
    required: false // Made optional to handle hardcoded admin case
  }
  
  // Patient reviews
}, {
  timestamps: true
});

// Indexes for better search performance and uniqueness
hospitalSchema.index({ id: 1 }, { unique: true });
hospitalSchema.index({ location: 1 });
hospitalSchema.index({ 'specialties.name': 1 });
hospitalSchema.index({ 'rating.userScore': 1 });
hospitalSchema.index({ 'rating.googleRating': 1 });
hospitalSchema.index({ name: 'text', location: 'text', 'about.description': 'text' });
hospitalSchema.index({ isActive: 1 });
hospitalSchema.index({ createdBy: 1 });
hospitalSchema.index({ updatedBy: 1 });
hospitalSchema.index({ createdAt: -1, _id: -1 }); // list order: latest first, stable

const Hospital = mongoose.model('Hospital', hospitalSchema);

export default Hospital;