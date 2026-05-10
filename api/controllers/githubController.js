const githubService = require('../services/githubService');
const scoringService = require('../services/scoringService');

const getProfileAnalysis = async (req, res, next) => {
  try {
    const accessToken = req.user.accessToken;
    
    // Fetch profile and repos in parallel using the access token
    // We pass null for username to indicate "current authenticated user"
    const [profile, repos] = await Promise.all([
      githubService.getUserProfile(null, accessToken),
      githubService.getUserRepos(null, accessToken)
    ]);

    const analysis = await scoringService.analyzeProfileWithAI(profile, repos);

    const totalStars = repos.reduce((acc, repo) => acc + repo.stargazers_count, 0);
    const totalForks = repos.reduce((acc, repo) => acc + repo.forks_count, 0);

    res.json({
      username: profile.login,
      profileUrl: profile.html_url,
      avatarUrl: profile.avatar_url,
      name: profile.name,
      followers: profile.followers,
      publicRepos: profile.public_repos,
      totalStars,
      totalForks,
      ...analysis
    });
  } catch (error) {
    if (error.response && error.response.status === 404) {
      return res.status(404).json({ error: 'User not found' });
    }
    next(error);
  }
};

const getRepoScoring = async (req, res, next) => {
  try {
    const accessToken = req.user.accessToken;
    const repos = await githubService.getUserRepos(null, accessToken);

    // Limit to top 10 most recently updated repos for AI analysis to ensure performance
    const topRepos = repos.slice(0, 10);

    const scoredRepos = await Promise.all(
      topRepos.map(repo => scoringService.analyzeRepoWithAI(repo))
    );

    // Sort by score descending
    scoredRepos.sort((a, b) => b.score - a.score);

    res.json(scoredRepos);
  } catch (error) {
    next(error);
  }
};

const analyzeRepo = async (req, res, next) => {
  try {
    const { owner, repo } = req.body;
    if (!owner || !repo) {
      return res.status(400).json({ error: 'Owner and repo name are required' });
    }

    // Fetch repo details first
    // We can use getRepoDetails from githubService, but analyzeRepoWithAI expects a standard GitHub repo object
    // Let's fetch the standard repo object using getUserRepos logic or a new getRepo
    // Actually, getRepoDetails returns a superset, so it should be fine if we just pass what's needed.
    // But analyzeRepoWithAI uses: name, description, language, stargazers_count, forks_count, updated_at, has_issues, has_wiki
    
    // Let's use getRepoDetails but we need to make sure it has these fields.
    // getRepoDetails returns ...repoData.data which is the standard object.
    
    const repoData = await githubService.getRepoDetails(owner, repo);
    
    if (!repoData) {
      return res.status(404).json({ error: 'Repository not found' });
    }

    const analysis = await scoringService.analyzeRepoWithAI(repoData);
    res.json(analysis);

  } catch (error) {
    next(error);
  }
};

const analyzePublicRepo = async (req, res, next) => {
  try {
    const { url } = req.body;
    if (!url) {
      return res.status(400).json({ error: 'GitHub URL is required' });
    }

    // Basic URL parsing: https://github.com/owner/repo or github.com/owner/repo
    const match = url.match(/github\.com\/([^/]+)\/([^/]+)/);
    if (!match) {
      return res.status(400).json({ error: 'Invalid GitHub URL. Please provide a link like https://github.com/owner/repo' });
    }

    const owner = match[1];
    const repo = match[2].replace(/\.git$/, '').split('?')[0]; // Clean up .git or query params

    const repoData = await githubService.getRepoDetails(owner, repo);
    
    if (!repoData) {
      return res.status(404).json({ error: 'Repository not found' });
    }

    const analysis = await scoringService.analyzeRepoWithAI(repoData);
    
    // Include more repo data for the chart
    res.json({
      ...analysis,
      fullData: {
        name: repoData.name,
        description: repoData.description,
        stargazers_count: repoData.stargazers_count,
        forks_count: repoData.forks_count,
        open_issues_count: repoData.open_issues_count,
        language: repoData.language,
        languages: repoData.languages,
        html_url: repoData.html_url,
        owner: {
          login: repoData.owner.login,
          avatar_url: repoData.owner.avatar_url
        }
      }
    });

  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProfileAnalysis,
  getRepoScoring,
  analyzeRepo,
  analyzePublicRepo
};
