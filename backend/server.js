import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import { createServer } from 'http';
import app from './app.js';

const server = createServer(app);

// Connect MongoDB and start server
mongoose
  .connect(process.env.MONGODB_URI || process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
  })
  .then(() => {
    console.log('✅ MongoDB connected');
    
    const PORT = process.env.PORT || 5000;
    server
      .listen(PORT, () => {
        console.log(`🚀 Server running at http://localhost:${PORT}`);
        console.log(`📊 Health check: http://localhost:${PORT}`);
        console.log(`🏥 Aarogya Global Medical Tourism API`);
      })
      .on('error', (err) => {
        console.error('❌ Server startup error:', err.message);
      });
  })
  .catch((err) => {
    console.error('❌ MongoDB connection error:', err.message);
  });
