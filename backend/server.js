const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();

// --- TRUST PROXY (Required for Render) ---
app.set('trust proxy', 1);

// --- GLOBAL TIMEOUT MIDDLEWARE ---
app.use((req, res, next) => {
  res.setTimeout(25000, () => {
    console.log('⏰ Request Timeout:', req.path);
    return res.status(408).json({ error: 'Request timeout. The server is waking up. Please try again.' });
  });
  next();
});

// --- CORS CONFIGURATION ---
const allowedOrigins = [
  'http://localhost:5173',
  'https://job-portal-leandre7.vercel.app',
  'https://job-portal-nine-ivory.vercel.app'
];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin) return callback(null, true);
    if (allowedOrigins.indexOf(origin) === -1) {
      console.log("❌ CORS Blocked Origin:", origin);
      return callback(new Error('CORS policy does not allow this origin.'), false);
    }
    return callback(null, true);
  },
  credentials: true
}));

app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Connect to MongoDB with Connection Pooling (Handles many users)
mongoose.connect(process.env.MONGO_URI, {
  maxPoolSize: 100, // Allow up to 100 concurrent database connections
  serverSelectionTimeoutMS: 5000,
})
  .then(() => console.log('✅ MongoDB Connected Successfully (Pool Size: 100)'))
  .catch((err) => console.log('❌ DB Connection Error:', err));

// --- ROUTES ---
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/jobs', require('./routes/jobs'));
app.use('/api/applications', require('./routes/applications'));

app.get('/', (req, res) => {
  res.send('Job Portal API is running!');
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));