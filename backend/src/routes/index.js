// Export all routes for easy importing
import authRoutes from './auth.js';
import doctorRoutes from './doctor.js';
import hospitalRoutes from './hospital.js';
import treatmentRoutes from './treatment.js';
import enquiryRoutes from './enquiry.js';
import supportRoutes from './support.js';

export {
  authRoutes,
  doctorRoutes,
  hospitalRoutes,
  treatmentRoutes,
  enquiryRoutes,
  supportRoutes
};

export default {
  auth: authRoutes,
  doctor: doctorRoutes,
  hospital: hospitalRoutes,
  treatment: treatmentRoutes,
  enquiry: enquiryRoutes,
  support: supportRoutes
};
