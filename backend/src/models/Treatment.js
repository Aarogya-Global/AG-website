import mongoose from 'mongoose';

const CATEGORY_OPTIONS = ['Cardiology', 'Orthopaedics', 'Neurology', 'Oncology'];

const treatmentSchema = new mongoose.Schema({
  // Treatment ID
  id: {
    type: String,
    required: [true, 'Treatment ID is required'],
    trim: true,
    uppercase: true
  },
  
  // Treatment Category (same predefined options as doctors)
  category: {
    type: String,
    required: [true, 'Treatment category is required'],
    trim: true,
    enum: {
      values: CATEGORY_OPTIONS,
      message: 'Category must be one of: ' + CATEGORY_OPTIONS.join(', ')
    }
  },
  
  // Treatment Name
  name: {
    type: String,
    required: [true, 'Treatment name is required'],
    trim: true
  },
  
  // Image
  image: {
    type: String,
    trim: true
  },
  
  // Description
  description: {
    type: String,
    required: [true, 'Treatment description is required'],
    trim: true
  },
  
  // Duration
  duration: {
    type: String,
    required: [true, 'Treatment duration is required'],
    trim: true
  },
  
  // Recovery
  recovery: {
    type: String,
    required: [true, 'Recovery information is required'],
    trim: true
  },
  
  // Top Hospitals
  topHospitals: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Hospital'
  }],
  
  // What helps to find the best hospital?
  hospitalSelectionHelp: {
    type: String,
    trim: true
  },
  
  // Top Doctors
  topDoctors: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Doctor'
  }],
  
  // How to select the best doctor?
  doctorSelectionHelp: {
    type: String,
    trim: true
  },
  
  // Diagnostic Tools
  diagnosticTools: [{
    type: String,
    trim: true
  }],
  
  // Advanced Treatment Options
  advancedTreatmentOptions: [{
    type: String,
    trim: true
  }],
  
  // Advantages
  advantages: [{
    type: String,
    trim: true
  }],
  
  // Treatment Cost & Considerations
  costConsiderations: {
    type: String,
    required: [true, 'Cost considerations is required'],
    trim: true
  },
  
  // FAQ
  faq: [{
    question: {
      type: String,
      required: true,
      trim: true
    },
    answer: {
      type: String,
      required: true,
      trim: true
    }
  }],
  isActive: {
    type: Boolean,
    default: true,
    required: true
  },
  // Track which admin user created this treatment
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AdminUser',
    required: false // Made optional to handle hardcoded admin case
  },
  // Track which admin user last updated this treatment
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'AdminUser',
    required: false // Made optional to handle hardcoded admin case
  }
}, {
  timestamps: true
});

// Indexes for better search performance and uniqueness
treatmentSchema.index({ id: 1 }, { unique: true });
treatmentSchema.index({ category: 1 });
treatmentSchema.index({ name: 1 });
treatmentSchema.index({ topHospitals: 1 });
treatmentSchema.index({ topDoctors: 1 });
treatmentSchema.index({ isActive: 1 });
treatmentSchema.index({ createdBy: 1 });
treatmentSchema.index({ updatedBy: 1 });
treatmentSchema.index({ createdAt: -1, _id: -1 }); // list order: latest first, stable

const Treatment = mongoose.model('Treatment', treatmentSchema);

export default Treatment;
