const express = require('express');
const router = express.Router();
const githubController = require('../controllers/githubController');
const projectsController = require('../controllers/projectsController');
const githubService = require('../services/githubService');

// Middleware to check if user is authenticated (Session or Bearer Token)
const ensureAuthenticated = async (req, res, next) => {
  // 1. Check Session (Legacy/Cookie)
  if (req.session && req.session.user) {
    req.user = req.session.user;
    return next();
  }

  // 2. Check Bearer Token (Firebase/Frontend)
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      // Verify token by fetching user profile from GitHub
      // This also gets us the username needed for other controllers
      const userProfile = await githubService.getUserProfile(null, token);
      
      req.user = {
        accessToken: token,
        username: userProfile.login,
        displayName: userProfile.name,
        avatarUrl: userProfile.avatar_url,
        id: userProfile.id
      };
      return next();
    } catch (error) {
      console.error("Token verification failed:", error.message);
      return res.status(401).json({ error: 'Invalid or expired token' });
    }
  }

  res.status(401).json({ error: 'Not authenticated' });
};

// GitHub Profile Analysis (Authenticated)
router.get('/github/profile', ensureAuthenticated, githubController.getProfileAnalysis);

// Repository Scoring (Authenticated)
router.get('/github/repos', ensureAuthenticated, githubController.getRepoScoring);
router.post('/analyze-repo', ensureAuthenticated, githubController.analyzeRepo);

// Projects (Authenticated)
router.get('/projects', ensureAuthenticated, projectsController.getProjects);
router.post('/projects', ensureAuthenticated, projectsController.addProject);

module.exports = router;
