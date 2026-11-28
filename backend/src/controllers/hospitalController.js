import Hospital from '../models/Hospital.js';
import Doctor from '../models/Doctor.js';
import AdminUser from '../models/AdminUser.js';

// Helper function to add display image from gallery
const addDisplayImage = (hospitals) => {
  return hospitals.map(hospital => {
    const hospitalObj = hospital.toObject ? hospital.toObject() : hospital;
    // Use first gallery image as display image
    hospitalObj.displayImage = hospitalObj.gallery && hospitalObj.gallery.length > 0 ? hospitalObj.gallery[0] : null;
    return hospitalObj;
  });
};

// @desc    Get all hospitals
// @route   GET /api/hospitals
// @access  Public
export const getHospitals = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', location, specialty, rating } = req.query;
    const pageNum = Math.max(parseInt(page, 10) || 1, 1)
    const pageSize = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 100)

    const filter = {}
    
    if (search) {
      const regex = { $regex: search, $options: 'i' }
      filter.$or = [
        { name: regex },
        { location: regex },
        { 'specialties.name': regex }
      ]
    }
    if (location) filter.location = { $regex: location, $options: 'i' }
    if (specialty) filter['specialties.name'] = { $regex: specialty, $options: 'i' }
    if (rating) filter['rating.userScore'] = { $gte: parseFloat(rating) }

    const total = await Hospital.countDocuments(filter)
    // Order by creation only; _id tie-breaker. Updating a hospital must not change list position.
    const hospitals = await Hospital.find(filter)
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email')
      .sort({ createdAt: -1, _id: -1 })
      .skip((pageNum - 1) * pageSize)
      .limit(pageSize)

    // Add display image from gallery
    const hospitalsWithDisplayImage = addDisplayImage(hospitals);

    res.json({
      success: true,
      page: pageNum,
      limit: pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
      data: hospitalsWithDisplayImage
    });
  } catch (error) {
    console.error('Get hospitals error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// @desc    Get hospital by ID
// @route   GET /api/hospitals/:id
// @access  Public
export const getHospitalById = async (req, res) => {
  try {
    if (process.env.NODE_ENV === 'development') {
      console.log(`Getting hospital by ID: ${req.params.id}`);
    }
    
    // Use the custom 'id' field instead of MongoDB's '_id'
    const hospital = await Hospital.findOne({ 
      id: req.params.id
    })
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email')
      .populate('specialityIds', 'name description keyServices')
      .populate('equipmentIds', 'name description');
    if (process.env.NODE_ENV === 'development') {
      console.log(`Hospital found:`, hospital ? 'Yes' : 'No');
    }
    
    if (!hospital) {
      if (process.env.NODE_ENV === 'development') {
        console.log(`Hospital ${req.params.id} not found in database`);
      }
      return res.status(404).json({
        success: false,
        message: 'Hospital not found'
      });
    }
    
    if (process.env.NODE_ENV === 'development') {
      console.log(`Hospital name: ${hospital.name}`);
    }
    
    // Dynamically fetch doctors associated with this hospital
    // Use the Mongo _id for primary relation and also match any affiliated string IDs
    const doctors = await Doctor.find({
      $or: [
        { hospitalId: hospital._id },
        { affiliatedHospitalIds: hospital.id }
      ]
    }).select('id name specialty experience location image');
    if (process.env.NODE_ENV === 'development') {
      console.log(`Found ${doctors.length} doctors for hospital ${req.params.id}`);
    }
    
    // Convert hospital to object and add doctors
    const hospitalObj = hospital.toObject ? hospital.toObject() : hospital;
    hospitalObj.doctors = doctors;
    
    // Add display image from gallery
    const hospitalWithDisplayImage = addDisplayImage([hospitalObj])[0];
    if (process.env.NODE_ENV === 'development') {
      console.log(`Hospital with display image processed successfully`);
    }
    
    res.json({
      success: true,
      data: hospitalWithDisplayImage
    });
  } catch (error) {
    console.error('Get hospital by ID error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// @desc    Create new hospital
// @route   POST /api/hospitals
// @access  Private (Admin only)
export const createHospital = async (req, res) => {
  try {
    // Handle gallery uploads
    let galleryPaths = [];
    if (req.savedFiles?.gallery) {
      galleryPaths = Array.isArray(req.savedFiles.gallery) ? req.savedFiles.gallery : [req.savedFiles.gallery];
    }

    // Handle createdBy and updatedBy - create special ObjectId for hardcoded admin
    let createdById, updatedById;
    if (req.user.id === 'hardcoded-admin-id') {
      // Create a special ObjectId for hardcoded admin (using a consistent pattern)
      const mongoose = await import('mongoose');
      createdById = new mongoose.Types.ObjectId('000000000000000000000001');
      updatedById = new mongoose.Types.ObjectId('000000000000000000000001');
    } else {
      createdById = req.user.id;
      updatedById = req.user.id;
    }
    
    // Remove rating-related fields from top level to avoid conflicts
    const { rating: _, userScore: __, googleRating: ___, ...bodyWithoutRating } = req.body;
    
    const hospitalData = {
      ...bodyWithoutRating,
      
      // Parse nested objects from form-data
      rating: (() => {
        // First try to parse rating as JSON object/string
        let raw = {};
        if (req.body.rating) {
          raw = typeof req.body.rating === 'string' ? JSON.parse(req.body.rating) : req.body.rating;
        }
        
        // Fallback: Check for individual fields (sent from add hospital form)
        if ((!raw.userScore || raw.userScore === '') && req.body.userScore !== undefined && req.body.userScore !== null && req.body.userScore !== '') {
          raw.userScore = req.body.userScore;
        }
        if ((!raw.googleRating || raw.googleRating === '') && req.body.googleRating !== undefined && req.body.googleRating !== null && req.body.googleRating !== '') {
          raw.googleRating = req.body.googleRating;
        }
        
        const rating = {};
        if (raw.userScore !== undefined && raw.userScore !== null && raw.userScore !== '') {
          rating.userScore = Number(raw.userScore);
        }
        if (raw.googleRating !== undefined && raw.googleRating !== null && raw.googleRating !== '') {
          rating.googleRating = Number(raw.googleRating);
        }
        return Object.keys(rating).length > 0 ? rating : {};
      })(),
      overview: (() => {
        const raw = typeof req.body.overview === 'string' ? JSON.parse(req.body.overview) : (req.body.overview || {});
        const overview = {
          ...raw,
          // Filter out empty enum values
          clinicType: Array.isArray(raw.clinicType) ? raw.clinicType.filter(t => t && t.trim()) : [],
          typeOfCare: Array.isArray(raw.typeOfCare) ? raw.typeOfCare.filter(t => t && t.trim()) : [],
          ageGroup: Array.isArray(raw.ageGroup) ? raw.ageGroup.filter(a => a && a.trim()) : []
        };
        // Coerce numeric fields
        if (overview.doctors !== undefined) {
          overview.doctors = Number(overview.doctors);
        }
        return overview;
      })(),
      about: typeof req.body.about === 'string' ? JSON.parse(req.body.about) : (req.body.about || {}),
      contact: typeof req.body.contact === 'string' ? JSON.parse(req.body.contact) : (req.body.contact || {}),
      
      // Handle specialityIds and equipmentIds (new checkbox-based approach)
      specialityIds: (() => {
        const raw = typeof req.body.specialityIds === 'string' ? JSON.parse(req.body.specialityIds) : (req.body.specialityIds || []);
        return Array.isArray(raw) ? raw : [];
      })(),
      equipmentIds: (() => {
        const raw = typeof req.body.equipmentIds === 'string' ? JSON.parse(req.body.equipmentIds) : (req.body.equipmentIds || []);
        return Array.isArray(raw) ? raw : [];
      })(),
      // Handle arrays - check if they're strings (form-data) or already objects (JSON)
      specialties: Array.isArray(req.body.specialties) ? req.body.specialties : 
                   (typeof req.body.specialties === 'string' ? JSON.parse(req.body.specialties) : []),
      hospitalFeatures: Array.isArray(req.body.hospitalFeatures) ? req.body.hospitalFeatures : 
                       (typeof req.body.hospitalFeatures === 'string' ? JSON.parse(req.body.hospitalFeatures) : []),
      advancedMedicalEquipment: Array.isArray(req.body.advancedMedicalEquipment) ? req.body.advancedMedicalEquipment : 
                               (typeof req.body.advancedMedicalEquipment === 'string' ? JSON.parse(req.body.advancedMedicalEquipment) : []),
      accreditation: (() => {
        const raw = Array.isArray(req.body.accreditation) ? req.body.accreditation : 
                   (typeof req.body.accreditation === 'string' ? JSON.parse(req.body.accreditation) : []);
        return raw.filter(a => a && a.trim());
      })(),
      nearbyLandmarks: (() => {
        const raw = Array.isArray(req.body.nearbyLandmarks) ? req.body.nearbyLandmarks : 
                   (typeof req.body.nearbyLandmarks === 'string' ? JSON.parse(req.body.nearbyLandmarks) : []);
        return raw.map((l) => ({
          type: l?.type || 'Other',
          direction: l?.direction
        })).filter((l) => !!l.type);
      })(),
      additionalServices: (() => {
        const raw = Array.isArray(req.body.additionalServices) ? req.body.additionalServices : 
                   (typeof req.body.additionalServices === 'string' ? JSON.parse(req.body.additionalServices) : []);
        return raw.map((s) => ({
          name: s?.name,
          description: s?.description,
          category: s?.category || 'Other',
          available: s?.available !== undefined ? s.available : true,
          cost: s?.cost
        })).filter((s) => !!s.name);
      })(),
      gallery: galleryPaths.length > 0 ? galleryPaths : 
               (Array.isArray(req.body.gallery) ? req.body.gallery : 
                (typeof req.body.gallery === 'string' ? JSON.parse(req.body.gallery) : [])),
      doctors: Array.isArray(req.body.doctors) ? req.body.doctors : 
               (typeof req.body.doctors === 'string' ? JSON.parse(req.body.doctors) : []),
      howToReach: req.body.howToReach || '',
      createdBy: createdById,
      updatedBy: updatedById,
    };
    
    const hospital = await Hospital.create(hospitalData);
    
    // Populate the created hospital with user data
    const populatedHospital = await Hospital.findById(hospital._id)
      .populate('createdBy', 'name email')
      .populate('updatedBy', 'name email');
    
    const hospitalWithDisplayImage = addDisplayImage([populatedHospital])[0];
    
    res.status(201).json({
      success: true,
      message: 'Hospital created successfully',
      data: hospitalWithDisplayImage
    });
  } catch (error) {
    console.error('Create hospital error:', error);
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
        message: 'Hospital with this ID already exists'
      });
    }
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// @desc    Update hospital
// @route   PUT /api/hospitals/:id
// @access  Private (Admin only)
export const updateHospital = async (req, res) => {
  try {
    console.log('🏥 Update hospital request:', {
      hospitalId: req.params.id,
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

    const safeParse = (value, fallback) => {
      if (Array.isArray(value) || (value && typeof value === 'object')) return value
      if (typeof value !== 'string') return fallback
      try { return JSON.parse(value) } catch { return fallback }
    }
    
    // Handle gallery uploads from uploadFactory
    if (req.savedFiles?.gallery) {
      const newGalleryFiles = Array.isArray(req.savedFiles.gallery) ? req.savedFiles.gallery : [req.savedFiles.gallery];
      
      // If gallery is also sent as JSON, merge with new files
      if (req.body.gallery) {
        const existingGallery = safeParse(req.body.gallery, []);
        // Replace file objects in existing gallery with new uploads
        const updatedGallery = existingGallery.map(item => {
          if (typeof item === 'string') {
            // Keep existing URLs
            return item;
          } else {
            // This was a file object, replace with new upload
            return newGalleryFiles.shift() || item;
          }
        });
        // Add any remaining new files
        updateData.gallery = [...updatedGallery, ...newGalleryFiles];
      } else {
        // Only new files, no existing gallery
        updateData.gallery = newGalleryFiles;
      }
    }
    
    // Handle nested objects
    if (req.body.rating) {
      updateData.rating = safeParse(req.body.rating, {})
    }
    if (req.body.overview) {
      const raw = safeParse(req.body.overview, {})
      updateData.overview = {
        ...raw,
        // Filter out empty enum values
        clinicType: Array.isArray(raw.clinicType) ? raw.clinicType.filter(t => t && t.trim()) : [],
        typeOfCare: Array.isArray(raw.typeOfCare) ? raw.typeOfCare.filter(t => t && t.trim()) : [],
        ageGroup: Array.isArray(raw.ageGroup) ? raw.ageGroup.filter(a => a && a.trim()) : []
      }
    }
    if (req.body.about) {
      updateData.about = safeParse(req.body.about, {})
    }
    if (req.body.contact) {
      updateData.contact = safeParse(req.body.contact, {})
    }
    
    // Handle specialityIds and equipmentIds (new checkbox-based approach)
    if (req.body.specialityIds !== undefined) {
      const raw = safeParse(req.body.specialityIds, [])
      updateData.specialityIds = Array.isArray(raw) ? raw : []
    }
    if (req.body.equipmentIds !== undefined) {
      const raw = safeParse(req.body.equipmentIds, [])
      updateData.equipmentIds = Array.isArray(raw) ? raw : []
    }
    // Handle arrays
    if (req.body.specialties) {
      const raw = safeParse(req.body.specialties, [])
      updateData.specialties = (Array.isArray(raw) ? raw : []).map((s) => ({
        name: s?.name,
        rating: s?.rating === '' || s?.rating === undefined ? undefined : Number(s.rating),
        doctorsCount: s?.doctorsCount === '' || s?.doctorsCount === undefined ? undefined : Number(s.doctorsCount),
        description: s?.description,
        keyServices: Array.isArray(s?.keyServices) ? s.keyServices : safeParse(s?.keyServices, [])
      })).filter((s) => !!s.name)
    }
    if (req.body.hospitalFeatures) {
      const raw = safeParse(req.body.hospitalFeatures, [])
      updateData.hospitalFeatures = (Array.isArray(raw) ? raw : []).map((hf) => ({
        name: hf?.name,
        description: hf?.description
      })).filter((hf) => !!hf.name)
    }
    if (req.body.advancedMedicalEquipment) {
      const raw = safeParse(req.body.advancedMedicalEquipment, [])
      updateData.advancedMedicalEquipment = (Array.isArray(raw) ? raw : []).map((e) => ({
        name: e?.name,
        description: e?.description
      })).filter((e) => !!e.name)
    }
    if (req.body.accreditation) {
      const raw = safeParse(req.body.accreditation, [])
      updateData.accreditation = Array.isArray(raw) ? raw.filter(a => a && a.trim()) : []
    }
    if (req.body.nearbyLandmarks) {
      const raw = safeParse(req.body.nearbyLandmarks, [])
      updateData.nearbyLandmarks = (Array.isArray(raw) ? raw : []).map((l) => ({
        type: l?.type || 'Other',
        direction: l?.direction
      })).filter((l) => !!l.type)
    }
    if (req.body.additionalServices) {
      const raw = safeParse(req.body.additionalServices, [])
      updateData.additionalServices = (Array.isArray(raw) ? raw : []).map((s) => ({
        name: s?.name,
        description: s?.description,
        category: s?.category || 'Other',
        available: s?.available !== undefined ? s.available : true,
        cost: s?.cost
      })).filter((s) => !!s.name)
    }
    // Handle gallery when no new files are uploaded
    if (req.body.gallery && !req.savedFiles?.gallery) {
      const raw = safeParse(req.body.gallery, [])
      updateData.gallery = Array.isArray(raw) ? raw : []
    }
    if (req.body.doctors) {
      const raw = safeParse(req.body.doctors, [])
      updateData.doctors = Array.isArray(raw) ? raw : []
    }
    if (req.body.howToReach) {
      updateData.howToReach = req.body.howToReach
    }

    // Coerce numeric fields
    if (updateData.rating?.userScore !== undefined) updateData.rating.userScore = Number(updateData.rating.userScore)
    if (updateData.rating?.googleRating !== undefined) updateData.rating.googleRating = Number(updateData.rating.googleRating)
    if (updateData.overview?.doctors !== undefined) updateData.overview.doctors = Number(updateData.overview.doctors)
    
    const hospital = await Hospital.findOneAndUpdate(
      { id: req.params.id },
      updateData,
      { new: true, runValidators: true }
    ).populate('createdBy', 'name email').populate('updatedBy', 'name email');
    
    if (!hospital) {
      return res.status(404).json({
        success: false,
        message: 'Hospital not found'
      });
    }
    
    // Add display image from gallery
    const hospitalWithDisplayImage = addDisplayImage([hospital])[0];
    
    res.json({
      success: true,
      message: 'Hospital updated successfully',
      data: hospitalWithDisplayImage
    });
  } catch (error) {
    console.error('❌ Update hospital error:', error);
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

// @desc    Delete hospital
// @route   DELETE /api/hospitals/:id
// @access  Private (Admin only)
export const deleteHospital = async (req, res) => {
  try {
    console.log('🗑️ Delete hospital request:', {
      hospitalId: req.params.id,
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

    const hospital = await Hospital.findOneAndDelete({ id: req.params.id });
    
    if (!hospital) {
      console.log(`❌ Hospital ${req.params.id} not found`);
      return res.status(404).json({
        success: false,
        message: 'Hospital not found'
      });
    }
    
    console.log(`✅ Hospital ${req.params.id} deleted successfully`);
    res.json({
      success: true,
      message: 'Hospital deleted successfully'
    });
  } catch (error) {
    console.error('❌ Delete hospital error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};

// @desc    Add review to hospital
// @route   POST /api/hospitals/:id/reviews
// @access  Public
export const addHospitalReview = async (req, res) => {
  try {
    const hospital = await Hospital.findById(req.params.id);
    
    if (!hospital) {
      return res.status(404).json({
        success: false,
        message: 'Hospital not found'
      });
    }
    
    // Generate unique review ID
    const reviewId = (hospital.reviews?.length || 0) + 1;
    const newReview = {
      id: reviewId,
      ...req.body,
      date: new Date().toISOString().split('T')[0]
    };
    
    // Initialize reviews array if it doesn't exist
    if (!hospital.reviews) {
      hospital.reviews = [];
    }
    
    hospital.reviews.push(newReview);
    await hospital.save();
    
    res.status(201).json({
      success: true,
      message: 'Review added successfully',
      data: newReview
    });
  } catch (error) {
    console.error('Add hospital review error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
};