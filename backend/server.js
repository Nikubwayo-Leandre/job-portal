const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();

// Trust proxy for Render
app.set('trust proxy', 1);

// CORS configuration - allows requests from any origin for clean deployment
// (You can restrict this to your specific Vercel URL later if needed)
app.use(cors({
  origin: true,
  credentials: true
}));

app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Connect to MongoDB with connection pooling for high concurrency
mongoose.connect(process.env.MONGO_URI, {
  maxPoolSize: 100, 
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