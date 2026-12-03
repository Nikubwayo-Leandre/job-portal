const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();

// --- REQUIRED FOR RENDER RATE LIMITING ---
app.set('trust proxy', 1);

// --- GLOBAL TIMEOUT ---
app.use((req, res, next) => {
  res.setTimeout(50000, () => {
    console.log('⏰ Request Timeout:', req.path);
    return res.status(408).json({ error: 'Request timeout. The server is waking up.' });
  });
  next();
});

// --- CORS ---
const allowedOrigins = [
  'http://localhost:5173',
  'https://job-portal-gold-seven.vercel.app'
];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin) return callback(null, true);
    if (allowedOrigins.indexOf(origin) === -1) {
      return callback(new Error('CORS policy does not allow this origin.'), false);
    }
    return callback(null, true);
  },
  credentials: true
}));

app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// --- DATABASE ---
mongoose.connect(process.env.MONGO_URI, {
  maxPoolSize: 100,
  serverSelectionTimeoutMS: 5000,
})
  .then(() => console.log('✅ MongoDB Connected Successfully'))
  .catch((err) => console.log('❌ DB Connection Error:', err));

// --- ROUTES ---
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/jobs', require('./routes/jobs'));
app.use('/api/applications', require('./routes/applications'));

app.get('/', (req, res) => {
  res.send('Job Portal API is running!');
});

// --- GLOBAL ERROR HANDLER ---
// This will catch any crash and print it to the Render logs so we can see it!
app.use((err, req, res, next) => {
  console.error("🔥 GLOBAL SERVER ERROR:", err.message);
  res.status(500).json({ error: 'Internal Server Error', details: err.message });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));