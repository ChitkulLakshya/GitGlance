const fs = require('fs').promises;
const path = require('path');

const DATA_FILE = path.join(__dirname, '../../data/projects.json');

const ensureDataDir = async () => {
  const dir = path.dirname(DATA_FILE);
  try {
    await fs.access(dir);
  } catch {
    await fs.mkdir(dir, { recursive: true });
  }
};

const getAllProjects = async () => {
  try {
    await ensureDataDir();
    try {
      const data = await fs.readFile(DATA_FILE, 'utf8');
      return JSON.parse(data);
    } catch (error) {
      if (error.code === 'ENOENT') return [];
      throw error;
    }
  } catch (error) {
    console.error("Error reading projects:", error);
    return [];
  }
};

const addProject = async (project) => {
  const projects = await getAllProjects();
  projects.push(project);
  await fs.writeFile(DATA_FILE, JSON.stringify(projects, null, 2));
  return project;
};

const getProjectsForUser = async (username) => {
  const projects = await getAllProjects();
  return projects.filter(p => p.username && p.username.toLowerCase() === username.toLowerCase());
};

module.exports = {
  getAllProjects,
  addProject,
  getProjectsForUser
};
