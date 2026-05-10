const projectService = require('../services/projectService');

const getProjects = async (req, res, next) => {
  try {
    // Get username from authenticated user
    const username = req.user.username;
    const projects = await projectService.getProjectsForUser(username);
    
    // Add profile image from user session to each project
    const projectsWithImage = projects.map(p => ({
      ...p,
      imageUrl: req.user.avatarUrl || ''
    }));

    res.json(projectsWithImage);
  } catch (error) {
    next(error);
  }
};

const addProject = async (req, res, next) => {
  try {
    const { name, description, techStack, liveUrl, repoUrl } = req.body;
    
    if (!name) {
      return res.status(400).json({ error: 'Project name is required' });
    }

    const newProject = {
      id: Date.now().toString(),
      username: req.user.username,
      name,
      description: description || '',
      techStack: Array.isArray(techStack) ? techStack : (techStack ? techStack.split(',').map(s => s.trim()) : []),
      liveUrl: liveUrl || '',
      repoUrl: repoUrl || '',
      createdAt: new Date().toISOString()
    };

    await projectService.addProject(newProject);
    res.status(201).json(newProject);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProjects,
  addProject
};
