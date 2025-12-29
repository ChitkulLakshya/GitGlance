const axios = require('axios');

const getProjectsFromSheet = async () => {
  try {
    const spreadsheetId = process.env.GOOGLE_SHEETS_ID;
    if (!spreadsheetId) {
      console.warn("Google Sheets ID missing. Returning empty list.");
      return [];
    }

    // Using Google Visualization API to fetch data as JSON without authentication
    // Note: The Google Sheet must be shared with "Anyone with the link" or public.
    const url = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/gviz/tq?tqx=out:json`;
    
    const response = await axios.get(url);
    const text = response.data;

    // The response is wrapped in a function call: /*O_o*/ google.visualization.Query.setResponse({...});
    // We need to extract the JSON object.
    const match = text.match(/google\.visualization\.Query\.setResponse\(([\s\S]*)\);/);
    if (!match) {
        console.warn("Invalid Google Sheets response format");
        return [];
    }
    const jsonString = match[1];
    const data = JSON.parse(jsonString);

    const rows = data.table.rows;
    if (!rows || rows.length === 0) {
      return [];
    }

    // Map rows to objects
    // Columns are in data.table.cols, but we assume the order:
    // Project Name, Description, Tech Stack, Live URL, GitHub Repo URL, Username (optional/new)
    // Note: gviz rows use 'c' array for cells, and 'v' for value.
    const allProjects = rows.map(row => {
      const cells = row.c;
      return {
        name: cells[0] ? cells[0].v : '',
        description: cells[1] ? cells[1].v : '',
        techStack: cells[2] ? (cells[2].v ? cells[2].v.split(',').map(s => s.trim()) : []) : [],
        liveUrl: cells[3] ? cells[3].v : '',
        repoUrl: cells[4] ? cells[4].v : '',
        username: cells[5] ? cells[5].v : '' // Assuming username is in the 6th column
      };
    });

    return allProjects;

  } catch (error) {
    console.error('Error fetching from Google Sheets:', error.message);
    return [];
  }
};

const getProjectsForUser = async (username) => {
  const allProjects = await getProjectsFromSheet();
  // Filter by username (case-insensitive)
  return allProjects.filter(p => p.username && p.username.toLowerCase() === username.toLowerCase());
};

module.exports = {
  getProjectsFromSheet,
  getProjectsForUser
};
