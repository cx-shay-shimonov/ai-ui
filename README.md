# AI-UI

A ChatGPT-style conversational interface with dynamic AI-generated backgrounds.

## Features

- **Real-time Chat** — Streaming responses from GPT-4o-mini
- **Dynamic Backgrounds** — AI-generated images based on conversation context using DALL-E 3
- **Modern UI** — Clean, dark theme inspired by ChatGPT
- **Responsive Design** — Works on desktop and mobile
- **Markdown Support** — Code blocks, bold, italic formatting
- **Conversation Memory** — Maintains context throughout the chat

## Quick Start

### Prerequisites

- Node.js 18+
- OpenAI API key with GPT-4 and DALL-E access

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/cx-shay-shimonov/ai-ui.git
   cd ai-ui
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment**
   
   Create a `.env` file in the project root:
   ```
   OPENAI_API_KEY=your-api-key-here
   ```

4. **Start the server**
   ```bash
   npm start
   ```

5. **Open in browser**
   ```
   http://localhost:3000
   ```

## Project Structure

```
ai-ui/
├── index.html      # Main HTML structure
├── styles.css      # Styling (CSS variables, responsive)
├── script.js       # Frontend logic (chat, streaming, backgrounds)
├── server.js       # Express server (API proxy, DALL-E integration)
├── package.json    # Dependencies and scripts
└── .gitignore      # Ignores .env, node_modules, etc.
```

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/chat` | POST | Stream chat completions from GPT-4o-mini |
| `/api/generate-background` | POST | Generate background image with DALL-E 3 |
| `/api/health` | GET | Health check and API key status |

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `OPENAI_API_KEY` | Yes | Your OpenAI API key |
| `PORT` | No | Server port (default: 3000) |

## Tech Stack

- **Frontend**: Vanilla HTML, CSS, JavaScript
- **Backend**: Node.js, Express
- **AI**: OpenAI GPT-4o-mini, DALL-E 3

## License

MIT

## Author

[cx-shay-shimonov](https://github.com/cx-shay-shimonov)

