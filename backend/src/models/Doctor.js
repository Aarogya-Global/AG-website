import mongoose from 'mongoose';

const CATEGORY_OPTIONS = ['Cardiology', 'Orthopaedics', 'Neurology', 'Oncology'];

const doctorSchema = new mongoose.Schema({
  id: {
    type: String,
    required: false, // Auto-generated in controller
    trim: true
    // Note: No uppercase constraint to keep format as d1, d2, d3, etc.
  },
  name: {
    type: String,
    required: [true, 'Doctor name is required'],
    trim: true
  },
  specialty: {
    type: String,
    required: [true, 'Specialty is required'],
    trim: true
  },
  // Category for frontend filtering (optional for backward compatibility)
  category: {
    type: String,
    trim: true,
    enum: {
      values: CATEGORY_OPTIONS,
      message: 'Category must be one of: ' + CATEGORY_OPTIONS.join(', ')
    }
  },
  image: {
    type: String,
    required: [true, 'Doctor image is required'],
    trim: true
  },
  rating: {
    type: String,
    required: [true, 'Doctor rating is required'],
    trim: true
  },
  // Short bio/intro shown on profile pages
  introduction: {
    type: String,
    trim: true,
    default: ''
  },
  experience: {
    type: String,
    required: [true, 'Experience is required'],
    trim: true
  },
  location: {
    type: String,
    required: [true, 'Location is required'],
    trim: true
  },
  // Primary hospital (main workplace) - either hospitalId or customHospitalName must be provided
  hospitalId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Hospital',
    required: function() {
      if (this instanceof mongoose.Query) {
        const update = this.getUpdate();
        const directHospitalId = update?.hospitalId ?? update?.$set?.hospitalId ?? update?.$setOnInsert?.hospitalId;
        const directCustomHospitalName = update?.customHospitalName ?? update?.$set?.customHospitalName ?? update?.$setOnInsert?.customHospitalName;

        if (directHospitalId !== undefined || directCustomHospitalName !== undefined) {
          return !directCustomHospitalName;
        }

        return false;
      }

      return !this.customHospitalName;
    }
  },
  // Custom hospital name (when hospital is not in the system)
  customHospitalName: {
    type: String,
    trim: true,
    required: function() {
      if (this instanceof mongoose.Query) {
        const update = this.getUpdate();
        const directHospitalId = update?.hospitalId ?? update?.$set?.hospitalId ?? update?.$setOnInsert?.hospitalId;
        const directCustomHospitalName = update?.customHospitalName ?? update?.$set?.customHospitalName ?? update?.$setOnInsert?.customHospitalName;

        if (directHospitalId !== undefined || directCustomHospitalName !== undefined) {
          return !directHospitalId;
        }

        return false;
      }

      return !this.hospitalId;
    }
  },
  // Designation at the primary hospital
  designation: {
    type: String,
    required: [true, 'Designation is required'],
    trim: true
  },
  // Additional hospital affiliations (manual hospital names)
  affiliatedHospitalIds: [{
    type: String,
    trim: true
  }],
  
  // Educational degrees
  degrees: [{
    name: {
      type: String,
      required: true,
      trim: true
    },
    institution: {
      type: String,
      // Made optional to allow saving degrees without institution
      required: false,
      trim: true,
      default: ''
    },
    year: {
      type: String,
      // Made optional to allow saving degrees without year
      required: false,
      trim: true,
      default: ''
    }
  }],
  
  // Professional details
  professionalExperience: [{
    position: {
      type: String,
      required: true,
      trim: true
    },
    institution: {
      type: String,
      required: true,
      trim: true
    },
    duration: {
      type: String,
      required: true,
      trim: true
    }
  }],
  specializations: [{
    type: String,
    trim: true
  }],
  awards: [{
    type: String,
    trim: true
  }],
  languages: [{
    type: String,
    trim: true
  }],
  
  // Research and publications
  researchWork: {
    type: String,
    trim: true
  },
  publications: [{
    type: String,
    trim: true
  }],
  certifications: [{
    type: String,
    trim: true
  }],
  isActive: {
    type: Boolean,
    default: true,
    required: true
  },
  // Track which admin user created this doctor
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AdminUser',
    required: false // Made optional to handle hardcoded admin case
  },
  // Track which admin user last updated this doctor
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AdminUser',
    required: false // Made optional to handle hardcoded admin case
  }
}, {
  timestamps: true
});

// Indexes for better search performance and uniqueness
doctorSchema.index({ id: 1 }, { unique: true });
doctorSchema.index({ specialty: 1 });
doctorSchema.index({ category: 1 });
doctorSchema.index({ location: 1 });
doctorSchema.index({ hospitalId: 1 });
doctorSchema.index({ designation: 1 });
doctorSchema.index({ degrees: 1 });
doctorSchema.index({ affiliatedHospitalIds: 1 });
doctorSchema.index({ isActive: 1 });
doctorSchema.index({ createdBy: 1 });
doctorSchema.index({ updatedBy: 1 });
doctorSchema.index({ createdAt: 1, _id: 1 }); // list order: oldest first, stable

// Validation: affiliatedHospitalIds must not contain duplicates
doctorSchema.path('affiliatedHospitalIds').validate(function(value) {
  if (!Array.isArray(value) || value.length === 0) return true;
  const uniqueCount = new Set(value).size;
  return uniqueCount === value.length;
}, 'Affiliated hospitals must be unique.');

const Doctor = mongoose.model('Doctor', doctorSchema);

export default Doctor; 