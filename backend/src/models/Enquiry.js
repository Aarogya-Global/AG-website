import mongoose from 'mongoose';

const enquirySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    trim: true,
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  phone: {
    type: String,
    trim: true,
    maxlength: [20, 'Phone number cannot exceed 20 characters']
  },
  countryCode: {
    type: String,
    trim: true,
    maxlength: [5, 'Country code cannot exceed 5 characters']
  },
  subject: {
    type: String,
    required: [true, 'Subject is required'],
    trim: true,
    maxlength: [200, 'Subject cannot exceed 200 characters']
  },
  pageRef: {
    type: String,
    required: [true, 'Page reference is required'],
    trim: true,
    maxlength: [100, 'Page reference cannot exceed 100 characters']
  },
  message: {
    type: String,
    required: [true, 'Message is required'],
    trim: true,
    maxlength: [2000, 'Message cannot exceed 2000 characters']
  },
  formSource: {
    type: String,
    trim: true,
    maxlength: [50, 'Form source cannot exceed 50 characters']
  },
  // Additional fields for consultation forms
  specialty: {
    type: String,
    trim: true,
    maxlength: [100, 'Specialty cannot exceed 100 characters']
  },
  hospital: {
    type: String,
    trim: true,
    maxlength: [200, 'Hospital cannot exceed 200 characters']
  },
  // Additional fields for partner forms
  organizationName: {
    type: String,
    trim: true,
    maxlength: [200, 'Organization name cannot exceed 200 characters']
  },
  contactPerson: {
    type: String,
    trim: true,
    maxlength: [100, 'Contact person cannot exceed 100 characters']
  },
  organizationType: {
    type: String,
    trim: true,
    maxlength: [100, 'Organization type cannot exceed 100 characters']
  },
  services: [{
    type: String,
    trim: true,
    maxlength: [100, 'Service cannot exceed 100 characters']
  }],
  location: {
    type: String,
    trim: true,
    maxlength: [200, 'Location cannot exceed 200 characters']
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Index for better query performance
enquirySchema.index({ email: 1, createdAt: -1 });
enquirySchema.index({ pageRef: 1, createdAt: -1 });

// Virtual for formatted phone number
enquirySchema.virtual('formattedPhone').get(function() {
  if (this.countryCode && this.phone) {
    return `${this.countryCode}${this.phone}`;
  }
  return this.phone || '';
});

// Virtual for enquiry ID
enquirySchema.virtual('enquiryId').get(function() {
  const index = parseInt(this._id.toString().slice(-4), 16);
  return `EQ_${String(index).padStart(3, '0')}`;
});

export default mongoose.model('Enquiry', enquirySchema);
