# AI Agent Builder

A React application for building and chatting with custom AI agents using Anthropic's Claude API.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Copy `.env.example` to `.env` and set your Anthropic API key:
```
ANTHROPIC_API_KEY=your_api_key_here
```

3. Start the API server in one terminal, and Vite in another:
```bash
npm run api
```
```bash
npm run dev
```

The application will be available at `http://localhost:5173`. For production,
run `npm run build` and `npm start`; set `ANTHROPIC_API_KEY` in the server's
environment. Never use the `VITE_` prefix for a secret: Vite copies those
values into the public browser bundle. The API server keeps the key on the server.
The chat route limits each client address to 20 requests per minute per server
process to reduce accidental API spending on public deployments.

## Features

- Create custom AI agents with:
  - Name and role
  - Personality traits
  - Expertise areas
  - Special instructions
- Chat with your created agents
- Manage multiple agents

## Note

You'll need an Anthropic API key to use the chat functionality. Get one from [Anthropic's website](https://www.anthropic.com/).

Each agent keeps its own conversation and draft while this page is open. Switching agents does not erase a conversation or divert a reply to a different agent. Reloading the page or deleting an agent clears its in-tab history.
