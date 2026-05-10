# GitGlance
**AI-powered insights for every GitHub repository.**

GitGlance is a high-performance analysis tool that provides professional-grade insights into any public GitHub repository. By combining the GitHub API with Groq-powered AI, it delivers actionable scores, performance metrics, and visual data breakdowns in seconds.

## 🚀 Features
- **Instant Analysis**: Paste any GitHub URL and get results immediately.
- **AI-Powered Scoring**: Deep-dive reviews of design, speed, and maintainability.
- **Visual Analytics**: Interactive charts for language mix and technical breakdown.
- **No Login Required**: Fully public tool for quick repository auditing.

## 🛠 Tech Stack
- **Frontend**: React, Vite, Tailwind CSS, Recharts, Lucide React.
- **Backend**: Node.js, Express (Deployed via Vercel Serverless).
- **AI**: Groq SDK (Llama 3.1).

## 📦 Getting Started

### Local Development
1. Clone the repository.
2. Create a `.env` file in the root with your `GROQ_API_KEY`.
3. Install dependencies:
   ```bash
   npm install
   ```
4. Run both frontend and backend:
   ```bash
   npm run dev:all
   ```

## 🌐 Deployment
This project is optimized for **Vercel**. Simply connect your repository to Vercel, add your `GROQ_API_KEY` to the Environment Variables, and it will deploy as a unified static site + serverless API.

---
&copy; 2026 GitGlance. Powered by AI and GitHub API.
