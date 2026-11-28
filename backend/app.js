import express from "express";
import dotenv from "dotenv";
import path from "path";
import cors from "cors";
import { fileURLToPath } from "url";
import connectDB from "./src/config/db.js";

// Aarogya Routes
import authRoutes from "./src/routes/auth.js";
import userAuthRoutes from "./src/routes/userAuth.js";
import doctorRoutes from "./src/routes/doctor.js";
import hospitalRoutes from "./src/routes/hospital.js";
import treatmentRoutes from "./src/routes/treatment.js";
import adminRoutes from "./src/routes/adminRoutes.js";
import userRoutes from "./src/routes/userRoutes.js";
import enquiryRoutes from "./src/routes/enquiry.js";
import supportRoutes from "./src/routes/support.js";
import specialtiesRoutes from "./src/routes/specialties.js";
import medicalEquipmentsRoutes from "./src/routes/medicalEquipments.js";

dotenv.config();
const app = express();
connectDB();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const allowedOrigins = [
  process.env.ALLOWED_ORIGINS && process.env.ALLOWED_ORIGINS.split(",").map((origin) => origin.trim()),
  process.env.FRONTEND_URL,
  "https://aarogyaadminpanel.vercel.app",
  "https://aarogyaglobalfrontend.vercel.app",
  "http://localhost:3000",
  "*"
]
  .flat()
  .filter(Boolean)
  .map((origin) => origin.replace(/\/$/, ""));

const hasWildcardOrigin = allowedOrigins.includes("*");

const corsOptions = {
  origin: (origin, callback) => {
    const normalizedOrigin = origin ? origin.replace(/\/$/, "") : origin;
    if (!normalizedOrigin || hasWildcardOrigin || allowedOrigins.includes(normalizedOrigin)) {
      return callback(null, true);
    }
    console.warn(`CORS rejected origin: ${origin}`);
    return callback(new Error("Not allowed by CORS"));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Requested-With",
    "Accept",
    "Origin",
    "Access-Control-Allow-Headers"
  ],
  exposedHeaders: ["Content-Disposition"],
  optionsSuccessStatus: 204,
};

// Static File Setup with CORS for images
app.use("/uploads", cors(corsOptions), express.static(path.join(__dirname, "uploads")));
app.use("/api/uploads", cors(corsOptions), express.static(path.join(__dirname, "uploads")));

// Middleware
app.use(cors(corsOptions));
app.options("*", cors(corsOptions));
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

// Health check route
app.get("/", (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Aarogya Global Medical Tourism API is running successfully!',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      userAuth: '/api/user-auth',
      doctors: '/api/doctors',
      hospitals: '/api/hospitals',
      specialties: '/api/specialties',
      medicalEquipments: '/api/medical-equipments',
      treatments: '/api/treatments',
      admin: '/api/admin',
      users: '/api/users',
      enquiries: '/api/enquiries',
      support: '/api/support'
    }
  });
});

// Route Registrations
app.use('/api/auth', authRoutes);  // Admin authentication
app.use('/api/user-auth', userAuthRoutes);  // User authentication (Firebase)
app.use('/api/doctors', doctorRoutes);
app.use('/api/hospitals', hospitalRoutes);
app.use('/api/treatments', treatmentRoutes);
app.use('/api/admin', adminRoutes);  // Admin user management
app.use('/api/users', userRoutes);  // User management (frontend users)
app.use('/api/enquiries', enquiryRoutes);  // Enquiry management
app.use('/api/support', supportRoutes);  // Support ticket management
app.use('/api/specialties', specialtiesRoutes);  // Hospital specialities master
app.use('/api/medical-equipments', medicalEquipmentsRoutes);  // Medical equipments master
 
// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    success: false, 
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ 
    success: false, 
    message: 'Route not found' 
  });
});

export default app;
