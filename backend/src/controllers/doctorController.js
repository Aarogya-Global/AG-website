import Doctor from '../models/Doctor.js';
import AdminUser from '../models/AdminUser.js';

// @desc    Get all doctors
// @route   GET /api/doctors/list
// @access  Public
export const getDoctors = async (req, res) => {
  try {
    const { 
      specialty, 
      category,
      location, 
      hospitalId, 
      search, 
      page = 1, 
      limit = 10
    } = req.query;
    
    let filter = {};
    
    // Add filters based on query parameters
    if (specialty) {
      filter.specialty = specialty;
    }
    if (category) {
      filter.category = category;
    }
    if (location) {
      filter.location = { $regex: location, $options: 'i' };
    }
    if (hospitalId) {
      filter.hospitalId = hospitalId;
    }
    
    // Add search functionality
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { specialty: { $regex: search, $options: 'i' } },
        { location: { $regex: search, $options: 'i' } },
        { introduction: { $regex: search, $options: 'i' } },
        { 'specializations': { $regex: search, $options: 'i' } },
        { 'degrees.name': { $regex: search, $options: 'i' } },
        { 'degrees.institution': { $regex: search, $options: 'i' } }
      ];
    }
    
    // Calculate pagination
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;
    
    // Get total count for pagination
    const total = await Doctor.countDocuments(filter);
    const totalPages = Math.ceil(total / limitNum);
    
    // Oldest first (by creation only; _id tie-breaker). Updating a doctor must not change list position.
    const doctors = await Doctor.find(filter)
      .populate('hospitalId', 'id name location rating')
      .sort({ createdAt: 1, _id: 1 })
      .skip(skip)
      .limit(limitNum);
    
    res.json({
      success: true,
      count: doctors.length,
      total,
      totalPages,
      currentPage: pageNum,
      data: doctors
    });
  } catch (error) {
    console.error('Get doctors error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// @desc    Get doctor by ID
// @route   GET /api/doctors/:id
// @access  Public
export const getDoctorById = async (req, res) => {
  try {
    // Use the custom 'id' field instead of MongoDB's '_id'
    const doctor = await Doctor.findOne({ 
      id: req.params.id
    })
      .populate('hospitalId', 'id name location rating specialties')
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email');
    
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found'
      });
    }
    
    res.json({
      success: true,
      data: doctor
    });
  } catch (error) {
    console.error('Get doctor by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// @desc    Create new doctor
// @route   POST /api/doctors
// @access  Private (Admin only)
export const createDoctor = async (req, res) => {
  try {
    // Helper function to safely parse JSON strings
    const safeParse = (value, fallback) => {
      if (Array.isArray(value)) return value;
      if (value && typeof value === 'object') return value;
      if (typeof value !== 'string') return fallback;
      try {
        const parsed = JSON.parse(value);
        return Array.isArray(parsed) ? parsed : fallback;
      } catch {
        return fallback;
      }
    };

    // Auto-generate doctor ID in format D1, D2, D3, etc.
    let generatedId;
    if (!req.body.id) {
      // Find all doctors with IDs matching the pattern D{number} or d{number} (case insensitive)
      const allDoctors = await Doctor.find({}, { id: 1 }).sort({ id: 1 });
      
      // Extract numeric part from existing doctor IDs
      let maxNumber = 0;
      allDoctors.forEach(doctor => {
        if (doctor.id) {
          // Match pattern D or d followed by digits (case insensitive)
          const match = doctor.id.match(/^[dD](\d+)$/i);
          if (match) {
            const num = parseInt(match[1], 10);
            if (num > maxNumber) {
              maxNumber = num;
            }
          }
        }
      });
      
      // Generate next ID with capital D
      generatedId = `D${maxNumber + 1}`;
    } else {
      // Use provided ID if given (convert to uppercase D format)
      const trimmedId = req.body.id.trim();
      // If it's in d{number} format, convert to D{number}
      const match = trimmedId.match(/^[dD](\d+)$/i);
      if (match) {
        generatedId = `D${match[1]}`;
      } else {
        generatedId = trimmedId;
      }
    }

    // Handle custom hospital name - if provided, don't set hospitalId
    const hospitalData = {};
    if (req.body.customHospitalName && req.body.customHospitalName.trim()) {
      hospitalData.customHospitalName = req.body.customHospitalName.trim();
      // Don't set hospitalId when custom hospital name is provided
    } else if (req.body.hospitalId) {
      hospitalData.hospitalId = req.body.hospitalId;
    }

    const doctorData = {
      ...req.body,
      ...hospitalData,
      id: generatedId,
      image: req.savedFiles?.image || req.body.image || '/uploads/doctors/default.jpg',
      // Handle simple arrays - check if they're strings (form-data) or already objects (JSON)
      specializations: safeParse(req.body.specializations, []),
      awards: safeParse(req.body.awards, []),
      languages: safeParse(req.body.languages, []),
      publications: safeParse(req.body.publications, []),
      certifications: safeParse(req.body.certifications, []),
      affiliatedHospitalIds: safeParse(req.body.affiliatedHospitalIds, []),
      // Handle embedded document arrays - these need special parsing
      degrees: safeParse(req.body.degrees, []),
      professionalExperience: safeParse(req.body.professionalExperience, []),
      // Handle createdBy and updatedBy - create special ObjectId for hardcoded admin
      ...(req.user.id === 'hardcoded-admin-id' ? {
        createdBy: new (await import('mongoose')).Types.ObjectId('000000000000000000000001'),
        updatedBy: new (await import('mongoose')).Types.ObjectId('000000000000000000000001')
      } : {
        createdBy: req.user.id,
        updatedBy: req.user.id
      }),
    };
    
    const doctor = await Doctor.create(doctorData);
    
    // Populate the created doctor with user data
    const populatedDoctor = await Doctor.findById(doctor._id)
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email');
    
    res.status(201).json({
      success: true,
      message: 'Doctor created successfully',
      data: populatedDoctor
    });
  } catch (error) {
    console.error('Create doctor error:', error);
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: messages
      });
    }
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'Doctor with this ID already exists'
      });
    }
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// @desc    Update doctor
// @route   PUT /api/doctors/:id
// @access  Private (Admin only)
export const updateDoctor = async (req, res) => {
  try {
    console.log('👨‍⚕️ Update doctor request:', {
      doctorId: req.params.id,
      userId: req.user?.id,
      userRole: req.user?.role,
      hasAuth: !!req.user
    });

    // Validate authentication
    if (!req.user || !req.user.id) {
      console.log('❌ Authentication failed: No user or user ID');
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    // Handle custom hospital name - if provided, don't set hospitalId
    const hospitalUpdate = {};
    if (req.body.customHospitalName && req.body.customHospitalName.trim()) {
      hospitalUpdate.customHospitalName = req.body.customHospitalName.trim();
      hospitalUpdate.hospitalId = null; // Clear hospitalId when using custom name
    } else if (req.body.hospitalId) {
      hospitalUpdate.hospitalId = req.body.hospitalId;
      hospitalUpdate.customHospitalName = null; // Clear custom name when using hospitalId
    }

    const updateData = {
      ...req.body,
      ...hospitalUpdate
    };
    
    // Remove ID from update data - doctor ID should not be editable
    delete updateData.id;
    
    // Handle updatedBy - create special ObjectId for hardcoded admin
    if (req.user.id === 'hardcoded-admin-id') {
      const mongoose = await import('mongoose');
      updateData.updatedBy = new mongoose.Types.ObjectId('000000000000000000000001');
    } else {
      updateData.updatedBy = req.user.id;
    }
    
    if (req.savedFiles?.image) {
      updateData.image = req.savedFiles.image;
    }
    
    // Safe parsing function for JSON strings
    const safeParse = (value, fallback) => {
      if (Array.isArray(value) || (value && typeof value === 'object')) return value
      if (typeof value !== 'string') return fallback
      try { return JSON.parse(value) } catch { return fallback }
    }
    
    // Handle arrays - check if they're strings (form-data) or already objects (JSON)
    if (req.body.specializations) {
      updateData.specializations = safeParse(req.body.specializations, [])
    }
    if (req.body.degrees) {
      updateData.degrees = safeParse(req.body.degrees, [])
    }
    if (req.body.awards) {
      updateData.awards = safeParse(req.body.awards, [])
    }
    if (req.body.languages) {
      updateData.languages = safeParse(req.body.languages, [])
    }
    if (req.body.publications) {
      updateData.publications = safeParse(req.body.publications, [])
    }
    if (req.body.certifications) {
      updateData.certifications = safeParse(req.body.certifications, [])
    }
    if (req.body.affiliatedHospitalIds) {
      updateData.affiliatedHospitalIds = safeParse(req.body.affiliatedHospitalIds, [])
    }
    
    // Handle embedded document arrays - these need special parsing
    if (req.body.professionalExperience) {
      updateData.professionalExperience = safeParse(req.body.professionalExperience, [])
    }
    
    const doctor = await Doctor.findOneAndUpdate(
      { id: req.params.id },
      updateData,
      { new: true, runValidators: true, context: 'query' }
    ).populate('createdBy', 'name email').populate('updatedBy', 'name email');
    
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Doctor updated successfully',
      data: doctor
    });
  } catch (error) {
    console.error('❌ Update doctor error:', error);
    console.error('Error stack:', error.stack);
    
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(err => err.message);
      console.log('❌ Validation errors:', messages);
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: messages
      });
    }
    
    if (error.name === 'CastError') {
      console.log('❌ Cast error:', error.message);
      return res.status(400).json({
        success: false,
        message: 'Invalid data format',
        error: error.message
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// @desc    Delete doctor
// @route   DELETE /api/doctors/:id
// @access  Private (Admin only)
export const deleteDoctor = async (req, res) => {
  try {
    const doctor = await Doctor.findOneAndDelete({ id: req.params.id });
    
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: 'Doctor not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Doctor deleted successfully'
    });
  } catch (error) {
    console.error('Delete doctor error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
}; 