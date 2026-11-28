import mongoose from 'mongoose';

const hospitalSpecialitySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Speciality name is required'],
      trim: true,
      unique: true,
    },
    description: {
      type: String,
      trim: true,
    },
    keyServices: [
      {
        type: String,
        trim: true,
      },
    ],
    isActive: {
      type: Boolean,
      default: true,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

hospitalSpecialitySchema.index({ name: 1 }, { unique: true });
hospitalSpecialitySchema.index({ isActive: 1 });

const HospitalSpeciality = mongoose.model(
  'HospitalSpeciality',
  hospitalSpecialitySchema
);

export default HospitalSpeciality;

