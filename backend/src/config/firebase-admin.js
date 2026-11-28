import admin from 'firebase-admin';
import dotenv from 'dotenv';

dotenv.config();

let firebaseApp = null;

// Initialize Firebase Admin SDK
const initializeFirebase = () => {
  if (firebaseApp) {
    return firebaseApp;
  }

  try {
    const serviceAccount = {
      type: "service_account",
      project_id: process.env.FIREBASE_PROJECT_ID,
      private_key: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      client_email: process.env.FIREBASE_CLIENT_EMAIL,
    };

    // Check if required environment variables are present
    if (!serviceAccount.project_id || !serviceAccount.private_key || !serviceAccount.client_email) {
      console.warn('⚠️  Firebase Admin SDK credentials not found. Firebase auth will not work.');
      console.warn('   Please configure FIREBASE_PROJECT_ID, FIREBASE_PRIVATE_KEY, and FIREBASE_CLIENT_EMAIL in .env');
      return null;
    }

    if (!admin.apps.length) {
      firebaseApp = admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
      });
      console.log('✅ Firebase Admin SDK initialized successfully');
    } else {
      firebaseApp = admin.app();
    }

    return firebaseApp;
  } catch (error) {
    console.error('❌ Firebase Admin SDK initialization error:', error.message);
    return null;
  }
};

// Verify Firebase ID Token
export const verifyFirebaseToken = async (idToken) => {
  try {
    const app = initializeFirebase();
    
    if (!app) {
      throw new Error('Firebase Admin SDK not initialized');
    }

    const decodedToken = await admin.auth().verifyIdToken(idToken);
    return decodedToken;
  } catch (error) {
    console.error('❌ Firebase token verification error:', error.message);
    throw new Error('Invalid Firebase token');
  }
};

// Initialize on import
initializeFirebase();

export default admin;

