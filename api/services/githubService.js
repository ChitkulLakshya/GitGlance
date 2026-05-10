const axios = require('axios');

const GITHUB_API_BASE = 'https://api.github.com';

const getHeaders = (token) => {
  const headers = {
    'Accept': 'application/vnd.github.v3+json'
  };
  if (token) {
    headers['Authorization'] = `token ${token}`;
  } else if (process.env.GITHUB_TOKEN) {
    headers['Authorization'] = `token ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
};

const logError = (error, context) => {
  if (error.response) {
    console.error(`Error in ${context}:`);
    console.error(`- Status: ${error.response.status}`);
    console.error(`- URL: ${error.config.url}`);
    console.error(`- Message: ${JSON.stringify(error.response.data)}`);
  } else {
    console.error(`Error in ${context}: ${error.message}`);
  }
};

const getUserProfile = async (username, token) => {
  try {
    // If token is provided but no username (fetching own profile), use /user endpoint
    const url = username ? `${GITHUB_API_BASE}/users/${username}` : `${GITHUB_API_BASE}/user`;
    const response = await axios.get(url, {
      headers: getHeaders(token)
    });
    return response.data;
  } catch (error) {
    logError(error, 'getUserProfile');
    throw error;
  }
};

const getUserRepos = async (username, token) => {
  try {
    // If token is provided but no username, use /user/repos
    const url = username 
      ? `${GITHUB_API_BASE}/users/${username}/repos?per_page=100&sort=updated`
      : `${GITHUB_API_BASE}/user/repos?per_page=100&sort=updated&type=owner`;
      
    const response = await axios.get(url, {
      headers: getHeaders(token)
    });
    return response.data;
  } catch (error) {
    logError(error, 'getUserRepos');
    throw error;
  }
};

const getRepoDetails = async (owner, repo) => {
  try {
    const [repoData, languages, contents, commits] = await Promise.all([
      axios.get(`${GITHUB_API_BASE}/repos/${owner}/${repo}`, { headers: getHeaders() }),
      axios.get(`${GITHUB_API_BASE}/repos/${owner}/${repo}/languages`, { headers: getHeaders() }),
      axios.get(`${GITHUB_API_BASE}/repos/${owner}/${repo}/contents`, { headers: getHeaders() }).catch(() => ({ data: [] })), // Handle empty repos or no access
      axios.get(`${GITHUB_API_BASE}/repos/${owner}/${repo}/commits?per_page=1`, { headers: getHeaders() }).catch(() => ({ data: [] })) // Check for commits
    ]);

    return {
      ...repoData.data,
      languages: languages.data,
      contents: contents.data,
      hasCommits: commits.data.length > 0
    };
  } catch (error) {
    console.error(`Error fetching details for repo ${repo}:`, error.message);
    // Return minimal data if detailed fetch fails
    return null;
  }
};

// Helper to get commit activity stats (last year)
const getCommitActivity = async (owner, repo) => {
    try {
        const response = await axios.get(`${GITHUB_API_BASE}/repos/${owner}/${repo}/stats/participation`, { headers: getHeaders() });
        return response.data;
    } catch (error) {
        return null;
    }
}

module.exports = {
  getUserProfile,
  getUserRepos,
  getRepoDetails,
  getCommitActivity
};
