import { HospitalSpeciality, MedicalEquipment } from '../models/index.js';

// -------- Specialities --------

export const listSpecialities = async (req, res) => {
  try {
    const { isActive } = req.query;
    const filter = {};
    if (isActive !== undefined) {
      filter.isActive = isActive === 'true';
    }

    const items = await HospitalSpeciality.find(filter).sort({ name: 1 });

    res.json({
      success: true,
      data: items,
    });
  } catch (error) {
    console.error('❌ List specialities error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch specialities',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
    });
  }
};

export const getSpecialityById = async (req, res) => {
  try {
    const { id } = req.params;
    const speciality = await HospitalSpeciality.findById(id);
    if (!speciality) {
      return res.status(404).json({
        success: false,
        message: 'Speciality not found',
      });
    }
    res.json({
      success: true,
      data: speciality,
    });
  } catch (error) {
    console.error('❌ Get speciality by id error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch speciality',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
    });
  }
};

export const createSpeciality = async (req, res) => {
  try {
    const { name, description, keyServices, isActive } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Speciality name is required',
      });
    }

    const existing = await HospitalSpeciality.findOne({ name: name.trim() });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'Speciality with this name already exists',
      });
    }

    const speciality = await HospitalSpeciality.create({
      name: name.trim(),
      description,
      keyServices: Array.isArray(keyServices) ? keyServices : [],
      isActive: isActive !== undefined ? !!isActive : true,
    });

    res.status(201).json({
      success: true,
      message: 'Speciality created successfully',
      data: speciality,
    });
  } catch (error) {
    console.error('❌ Create speciality error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create speciality',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
    });
  }
};

export const updateSpeciality = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, keyServices, isActive } = req.body;

    const updateData = {};
    if (name && name.trim()) updateData.name = name.trim();
    if (description !== undefined) updateData.description = description;
    if (keyServices !== undefined) {
      updateData.keyServices = Array.isArray(keyServices) ? keyServices : [];
    }
    if (isActive !== undefined) updateData.isActive = !!isActive;

    const updated = await HospitalSpeciality.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Speciality not found',
      });
    }

    res.json({
      success: true,
      message: 'Speciality updated successfully',
      data: updated,
    });
  } catch (error) {
    console.error('❌ Update speciality error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update speciality',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
    });
  }
};

export const deleteSpeciality = async (req, res) => {
  try {
    const { id } = req.params;

    const speciality = await HospitalSpeciality.findById(id);
    if (!speciality) {
      return res.status(404).json({
        success: false,
        message: 'Speciality not found',
      });
    }

    // Check if this speciality is being used by any hospital
    const Hospital = (await import('../models/Hospital.js')).default;
    const hospitalsUsingSpeciality = await Hospital.findOne({
      specialityIds: id,
    });

    if (hospitalsUsingSpeciality) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete speciality. It is currently assigned to one or more hospitals.',
      });
    }

    await HospitalSpeciality.findByIdAndDelete(id);

    res.json({
      success: true,
      message: 'Speciality deleted successfully',
    });
  } catch (error) {
    console.error('❌ Delete speciality error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete speciality',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
    });
  }
};

// -------- Medical Equipments --------

export const listEquipments = async (req, res) => {
  try {
    const { isActive } = req.query;
    const filter = {};
    if (isActive !== undefined) {
      filter.isActive = isActive === 'true';
    }

    const items = await MedicalEquipment.find(filter).sort({ name: 1 });

    res.json({
      success: true,
      data: items,
    });
  } catch (error) {
    console.error('❌ List equipments error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch medical equipments',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
    });
  }
};

export const getEquipmentById = async (req, res) => {
  try {
    const { id } = req.params;
    const equipment = await MedicalEquipment.findById(id);
    if (!equipment) {
      return res.status(404).json({
        success: false,
        message: 'Equipment not found',
      });
    }
    res.json({
      success: true,
      data: equipment,
    });
  } catch (error) {
    console.error('❌ Get equipment by id error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch equipment',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
    });
  }
};

export const createEquipment = async (req, res) => {
  try {
    const { name, description, isActive } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Equipment name is required',
      });
    }

    const existing = await MedicalEquipment.findOne({ name: name.trim() });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'Equipment with this name already exists',
      });
    }

    const equipment = await MedicalEquipment.create({
      name: name.trim(),
      description,
      isActive: isActive !== undefined ? !!isActive : true,
    });

    res.status(201).json({
      success: true,
      message: 'Equipment created successfully',
      data: equipment,
    });
  } catch (error) {
    console.error('❌ Create equipment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create equipment',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
    });
  }
};

export const updateEquipment = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, isActive } = req.body;

    const updateData = {};
    if (name && name.trim()) updateData.name = name.trim();
    if (description !== undefined) updateData.description = description;
    if (isActive !== undefined) updateData.isActive = !!isActive;

    const updated = await MedicalEquipment.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Equipment not found',
      });
    }

    res.json({
      success: true,
      message: 'Equipment updated successfully',
      data: updated,
    });
  } catch (error) {
    console.error('❌ Update equipment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update equipment',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
    });
  }
};

export const deleteEquipment = async (req, res) => {
  try {
    const { id } = req.params;

    const equipment = await MedicalEquipment.findById(id);
    if (!equipment) {
      return res.status(404).json({
        success: false,
        message: 'Equipment not found',
      });
    }

    // Check if this equipment is being used by any hospital
    const Hospital = (await import('../models/Hospital.js')).default;
    const hospitalsUsingEquipment = await Hospital.findOne({
      equipmentIds: id,
    });

    if (hospitalsUsingEquipment) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete equipment. It is currently assigned to one or more hospitals.',
      });
    }

    await MedicalEquipment.findByIdAndDelete(id);

    res.json({
      success: true,
      message: 'Equipment deleted successfully',
    });
  } catch (error) {
    console.error('❌ Delete equipment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete equipment',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
    });
  }
};

