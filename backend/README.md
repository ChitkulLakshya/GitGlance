# GitHub Insights Backend

This is the backend service for the GitHub Profile Analyzer.

## Setup

1.  Navigate to the `backend` directory:
    ```bash
    cd backend
    ```

2.  Install dependencies:
    ```bash
    npm install
    ```

3.  Configure environment variables:
    -   Copy `.env.example` to `.env`.
    -   Fill in your GitHub Token and Google Sheets credentials.

## Running the Server

-   Development mode:
    ```bash
    npm run dev
    ```

-   Production mode:
    ```bash
    npm start
    ```

## API Endpoints

-   `GET /api/github/profile/:username` - Get profile analysis and score.
-   `GET /api/github/repos/:username` - Get repository scores.
-   `GET /api/projects` - Get projects from Google Sheets.
