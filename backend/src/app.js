const express = require('express');
const cors = require('cors');
const session = require('express-session');
// const passport = require('./config/passport'); // Removed
const apiRoutes = require('./routes/api');
const authRoutes = require('./routes/auth');

const app = express();

// Trust proxy is required for secure cookies on Render/Heroku
app.set('trust proxy', 1);

// Middleware
const allowedOrigins = [
  "http://localhost:8080",
  "http://localhost:5173",
  "https://code-scope-git.vercel.app",
  "https://codescope.onrender.com", // Allow self-origin
  process.env.CLIENT_URL
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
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

app.use(session({
  secret: process.env.SESSION_SECRET || "keyboard cat",
  resave: false,
  saveUninitialized: false,
  cookie: { 
    secure: process.env.NODE_ENV === 'production', // Secure in production
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax', // None for cross-site
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Middleware to make session user available as req.user for compatibility
app.use((req, res, next) => {
  if (req.session && req.session.user) {
    req.user = req.session.user;
  }
  next();
});

// Routes
app.use('/auth', authRoutes);
app.use('/api', apiRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'Internal Server Error',
    message: err.message
  });
});

module.exports = app;
