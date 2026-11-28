import Treatment from '../models/Treatment.js';
import AdminUser from '../models/AdminUser.js';

// @desc    Get all treatments
// @route   GET /api/treatments
// @access  Public
export const getTreatments = async (req, res) => {
  try {
    const { category, hospital, doctor } = req.query;
    let filter = {};
    
    // Add filters based on query parameters
    if (category) {
      filter.category = category;
    }
    if (hospital) {
      filter.topHospitals = hospital;
    }
    if (doctor) {
      filter.topDoctors = doctor;
    }
    
    // Latest first (by creation only; _id tie-breaker). Updating a treatment must not change list position.
    const treatments = await Treatment.find(filter)
      .populate('topHospitals', 'id name location rating image gallery displayImage specialties hospitalFeatures')
      .populate('topDoctors', 'id name specialty experience image')
      .sort({ createdAt: -1, _id: -1 });
    
    res.json({
      success: true,
      count: treatments.length,
      data: treatments
    });
  } catch (error) {
    console.error('Get treatments error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// @desc    Get treatment by ID
// @route   GET /api/treatments/:id
// @access  Public
export const getTreatmentById = async (req, res) => {
  try {
    // Use the custom 'id' field instead of MongoDB's '_id'
    const treatment = await Treatment.findOne({ 
      id: req.params.id
    })
      .populate('topHospitals', 'id name location rating image gallery displayImage specialties hospitalFeatures')
      .populate('topDoctors', 'id name specialty experience image')
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email');
    
    if (!treatment) {
      return res.status(404).json({
        success: false,
        message: 'Treatment not found'
      });
    }
    
    res.json({
      success: true,
      data: treatment
    });
  } catch (error) {
    console.error('Get treatment by ID error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// @desc    Get treatments by category
// @route   GET /api/treatments/category/:category
// @access  Public
export const getTreatmentsByCategory = async (req, res) => {
  try {
    // Order by creation only; _id tie-breaker
    const treatments = await Treatment.find({ 
      category: req.params.category
    })
      .populate('topHospitals', 'id name location rating image gallery displayImage specialties hospitalFeatures')
      .populate('topDoctors', 'id name specialty experience image')
      .sort({ createdAt: -1, _id: -1 });
    
    res.json({
      success: true,
      count: treatments.length,
      data: treatments
    });
  } catch (error) {
    console.error('Get treatments by category error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// @desc    Create new treatment
// @route   POST /api/treatments
// @access  Private (Admin only)
export const createTreatment = async (req, res) => {
  try {
    const treatmentData = {
      ...req.body,
      image: req.savedFiles?.image || req.body.image || '/uploads/treatments/default.jpg',
      // Handle arrays - check if they're strings (form-data) or already objects (JSON)
      topHospitals: Array.isArray(req.body.topHospitals) ? req.body.topHospitals : 
                   (typeof req.body.topHospitals === 'string' ? JSON.parse(req.body.topHospitals) : []),
      topDoctors: Array.isArray(req.body.topDoctors) ? req.body.topDoctors : 
                 (typeof req.body.topDoctors === 'string' ? JSON.parse(req.body.topDoctors) : []),
      diagnosticTools: Array.isArray(req.body.diagnosticTools) ? req.body.diagnosticTools : 
                      (typeof req.body.diagnosticTools === 'string' ? JSON.parse(req.body.diagnosticTools) : []),
      advancedTreatmentOptions: Array.isArray(req.body.advancedTreatmentOptions) ? req.body.advancedTreatmentOptions : 
                               (typeof req.body.advancedTreatmentOptions === 'string' ? JSON.parse(req.body.advancedTreatmentOptions) : []),
      advantages: Array.isArray(req.body.advantages) ? req.body.advantages : 
                 (typeof req.body.advantages === 'string' ? JSON.parse(req.body.advantages) : []),
      faq: Array.isArray(req.body.faq) ? req.body.faq : 
           (typeof req.body.faq === 'string' ? JSON.parse(req.body.faq) : []),
      // Handle createdBy and updatedBy - create special ObjectId for hardcoded admin
      ...(req.user.id === 'hardcoded-admin-id' ? {
        createdBy: new (await import('mongoose')).Types.ObjectId('000000000000000000000001'),
        updatedBy: new (await import('mongoose')).Types.ObjectId('000000000000000000000001')
      } : {
        createdBy: req.user.id,
        updatedBy: req.user.id
      }),
    };
    
    const treatment = await Treatment.create(treatmentData);
    
    // Populate the created treatment with user data
    const populatedTreatment = await Treatment.findById(treatment._id)
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email');
    
    res.status(201).json({
      success: true,
      message: 'Treatment created successfully',
      data: populatedTreatment
    });
  } catch (error) {
    console.error('Create treatment error:', error);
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
        message: 'Treatment with this ID already exists'
      });
    }
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// @desc    Update treatment
// @route   PUT /api/treatments/:id
// @access  Private (Admin only)
export const updateTreatment = async (req, res) => {
  try {
    console.log('🏥 Update treatment request:', {
      treatmentId: req.params.id,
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

    const updateData = { ...req.body };
    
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
    
    // Handle arrays - check if they're strings (form-data) or already objects (JSON)
    if (req.body.topHospitals) {
      updateData.topHospitals = Array.isArray(req.body.topHospitals) ? req.body.topHospitals : 
                               JSON.parse(req.body.topHospitals);
    }
    if (req.body.topDoctors) {
      updateData.topDoctors = Array.isArray(req.body.topDoctors) ? req.body.topDoctors : 
                             JSON.parse(req.body.topDoctors);
    }
    if (req.body.diagnosticTools) {
      updateData.diagnosticTools = Array.isArray(req.body.diagnosticTools) ? req.body.diagnosticTools : 
                                  JSON.parse(req.body.diagnosticTools);
    }
    if (req.body.advancedTreatmentOptions) {
      updateData.advancedTreatmentOptions = Array.isArray(req.body.advancedTreatmentOptions) ? req.body.advancedTreatmentOptions : 
                                           JSON.parse(req.body.advancedTreatmentOptions);
    }
    if (req.body.advantages) {
      updateData.advantages = Array.isArray(req.body.advantages) ? req.body.advantages : 
                             JSON.parse(req.body.advantages);
    }
    if (req.body.faq) {
      updateData.faq = Array.isArray(req.body.faq) ? req.body.faq : 
                      JSON.parse(req.body.faq);
    }
    
    const treatment = await Treatment.findOneAndUpdate(
      { id: req.params.id },
      updateData,
      { new: true, runValidators: true }
    ).populate('createdBy', 'name email').populate('updatedBy', 'name email');
    
    if (!treatment) {
      return res.status(404).json({
        success: false,
        message: 'Treatment not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Treatment updated successfully',
      data: treatment
    });
  } catch (error) {
    console.error('❌ Update treatment error:', error);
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

// @desc    Delete treatment
// @route   DELETE /api/treatments/:id
// @access  Private (Admin only)
export const deleteTreatment = async (req, res) => {
  try {
    const treatment = await Treatment.findOneAndDelete({ id: req.params.id });
    
    if (!treatment) {
      return res.status(404).json({
        success: false,
        message: 'Treatment not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Treatment deleted successfully'
    });
  } catch (error) {
    console.error('Delete treatment error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};
