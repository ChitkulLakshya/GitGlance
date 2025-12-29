const Groq = require('groq-sdk');
require('dotenv').config(); // Ensure env vars are loaded

let groqInstance = null;
const getGroq = () => {
  if (!process.env.GROQ_API_KEY) {
    console.error("CRITICAL: GROQ_API_KEY is missing in process.env");
    throw new Error("GROQ_API_KEY is missing");
  }
  if (!groqInstance) {
    groqInstance = new Groq({
      apiKey: process.env.GROQ_API_KEY,
    });
  }
  return groqInstance;
};

const analyzeProfileWithAI = async (profile, repos) => {
  try {
    const groq = getGroq();
    const repoSummary = repos.slice(0, 20).map(r => ({
      name: r.name,
      stars: r.stargazers_count,
      language: r.language,
      updated: r.updated_at
    }));

    const prompt = `
      Analyze this GitHub profile:
      Username: ${profile.login}
      Bio: ${profile.bio || 'None'}
      Public Repos: ${profile.public_repos}
      Followers: ${profile.followers}
      Total Stars: ${repos.reduce((acc, r) => acc + r.stargazers_count, 0)}
      
      Recent Repos (Top 20): ${JSON.stringify(repoSummary)}

      Provide a JSON response with:
      - score (0-100)
      - summary (string, max 2 sentences)
      - strengths (array of strings)
      - weaknesses (array of strings)
      - suggestions (string, a single paragraph of actionable advice)
    `;

    const completion = await groq.chat.completions.create({
      messages: [{ role: "system", content: "You are a GitHub profile analyzer. Output valid JSON only." }, { role: "user", content: prompt }],
      model: "llama-3.3-70b-versatile",
      response_format: { type: "json_object" },
    });

    return JSON.parse(completion.choices[0].message.content);
  } catch (error) {
    console.error("Groq Profile Analysis Error:", error);
    // Fallback to basic scoring if AI fails
    return {
      score: 50,
      summary: "AI analysis unavailable. Basic profile data shown.",
      strengths: [],
      weaknesses: [],
      suggestions: "Check back later for AI insights."
    };
  }
};

const analyzeRepoWithAI = async (repo) => {
  try {
    const groq = getGroq();
    const prompt = `
      Analyze this GitHub repository:
      Name: ${repo.name}
      Description: ${repo.description || 'None'}
      Language: ${repo.language}
      Stars: ${repo.stargazers_count}
      Forks: ${repo.forks_count}
      Last Update: ${repo.updated_at}
      Has Issues: ${repo.has_issues}
      Has Wiki: ${repo.has_wiki}

      Provide a JSON response with:
      - score (0-100)
      - strengths (array of strings)
      - weaknesses (array of strings)
      - suggestions (string, a single paragraph of advice)
    `;

    const completion = await groq.chat.completions.create({
      messages: [{ role: "system", content: "You are a code reviewer. Output valid JSON only." }, { role: "user", content: prompt }],
      model: "llama-3.3-70b-versatile",
      response_format: { type: "json_object" },
    });

    const analysis = JSON.parse(completion.choices[0].message.content);
    return {
      repoName: repo.name,
      stars: repo.stargazers_count,
      language: repo.language,
      ...analysis
    };
  } catch (error) {
    console.error(`Groq Repo Analysis Error for ${repo.name}:`, error);
    return {
      repoName: repo.name,
      stars: repo.stargazers_count,
      language: repo.language,
      score: 0,
      strengths: [],
      weaknesses: [],
      suggestions: "AI analysis failed."
    };
  }
};

module.exports = {
  analyzeProfileWithAI,
  analyzeRepoWithAI
};
