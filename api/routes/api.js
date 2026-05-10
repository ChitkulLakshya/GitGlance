const express = require('express');
const router = express.Router();
const githubController = require('../controllers/githubController');

// Public Repo Analysis (Main Entry Point)
router.post('/public/analyze', githubController.analyzePublicRepo);

// For compatibility or direct owner/repo analysis
router.post('/analyze-repo', githubController.analyzePublicRepo);

module.exports = router;
