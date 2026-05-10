const express = require('express');
const cors = require('cors');
const apiRoutes = require('./routes/api');

const app = express();

// Trust proxy is required for Render/Heroku
app.set('trust proxy', 1);

// Middleware
const allowedOrigins = [
  "http://localhost:8080",
  "http://localhost:5173",
  "http://localhost:3000",
  "https://code-scope-git.vercel.app",
  "https://codescope.onrender.com", 
  process.env.CLIENT_URL
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // In development, allow all origins for ease of use
    if (!origin || process.env.NODE_ENV !== 'production') return callback(null, true);
    
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      console.log("Blocked by CORS:", origin);
      callback(new Error('Not allowed by CORS'));
    }
  },
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  credentials: true,
  allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json());

// Routes
app.use('/api', apiRoutes);

// Basic Health Check
app.get('/health', (req, res) => res.json({ status: 'ok', service: 'GitGlance API' }));

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'Internal Server Error',
    message: err.message
  });
});

module.exports = app;
