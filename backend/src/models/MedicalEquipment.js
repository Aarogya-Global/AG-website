import mongoose from 'mongoose';

const medicalEquipmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Equipment name is required'],
      trim: true,
      unique: true,
    },
    description: {
      type: String,
      trim: true,
    },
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

medicalEquipmentSchema.index({ name: 1 }, { unique: true });
medicalEquipmentSchema.index({ isActive: 1 });

const MedicalEquipment = mongoose.model(
  'MedicalEquipment',
  medicalEquipmentSchema
);

export default MedicalEquipment;

