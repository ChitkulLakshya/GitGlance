const github = require('./github');
const { ApiError } = require('./errors');

const getProfile = async (login) => {
  let user;
  try {
    ({ data: user } = await github.get(`/users/${login}`));
  } catch (error) {
    if (error.code === 'not_found') {
      throw new ApiError(404, 'user_not_found', `There is no GitHub account called ${login}.`);
    }
    throw error;
  }
  const { data } = await github.get(`/users/${user.login}/repos?per_page=100&sort=pushed&type=owner`);
  const repos = data.filter((r) => !r.private);
  const own = repos.filter((r) => !r.fork);

  const counts = {};
  for (const r of own) if (r.language) counts[r.language] = (counts[r.language] || 0) + 1;
  const withLanguage = Object.values(counts).reduce((sum, n) => sum + n, 0);

  return {
    user: {
      login: user.login,
      name: user.name,
      type: user.type,
      avatarUrl: user.avatar_url,
      url: user.html_url,
      bio: user.bio,
      location: user.location,
      followers: user.followers,
      publicRepos: user.public_repos,
      createdAt: user.created_at,
    },
    totals: {
      stars: own.reduce((sum, r) => sum + r.stargazers_count, 0),
      forks: own.reduce((sum, r) => sum + r.forks_count, 0),
      original: own.length,
      withDescription: own.filter((r) => r.description).length,
      withLicense: own.filter((r) => r.license).length,
    },
    languages: Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({ name, count, share: Math.round((count / withLanguage) * 1000) / 10 })),
    repos: repos.map((r) => ({
      name: r.name,
      fullName: r.full_name,
      description: r.description,
      language: r.language,
      stars: r.stargazers_count,
      forks: r.forks_count,
      fork: r.fork,
      archived: r.archived,
      license: r.license?.spdx_id || null,
      pushedAt: r.pushed_at,
    })),
    capped: user.public_repos > data.length,
  };
};

module.exports = { getProfile };
