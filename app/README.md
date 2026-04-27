# Slack AI Data Bot

A simple Slack bot built in Node.js that converts natural language queries to SQL using Langchain and executes them on a Postgres database.

## Prerequisites

- Node.js (v16+)
- PostgreSQL (running locally or remote)
- Slack App with Socket Mode Enabled
- Gemini API Key

## Setup

1. **Clone the repository** (or navigate to this directory)

2. **Install dependencies**:
   ```sh
   npm install
   ```

3. **Database Setup**:
   Create the analytics database and run the setup script to create tables and insert mock data.
   ```sh
   node db/setup.js
   ```

4. **Environment Variables**:
   Copy the example environment variable file.
   ```sh
   cp .env.example .env
   ```
   Update the vars in `.env` with your actual Slack app secrets and Gemini keys.
   - For Slack setup, go to api.slack.com > apps, create a new app. Get your 'Bot User OAuth Token' (`xoxb-...`) and 'Signing Secret'. Enable "Socket Mode".

5. **Run the App**:
   ```sh
   npm start
   ```

## Usage
In Slack, enter:
`/ask-data total orders by region for 2025-09-02`
a