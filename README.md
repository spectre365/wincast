# Raycast Clone (Electron + React)

A beautiful Raycast-style launcher built with Electron, React, and Vite. Features AI integration with Google's Gemini API.

## Features

- 🚀 Fast command launcher with fuzzy search
- 🤖 AI assistant powered by Google Gemini
- ⌨️ Keyboard shortcuts (Ctrl+Space / Cmd+Space)
- 🎨 Beautiful Raycast-inspired UI
- 🔍 Smart command search
- 💻 Cross-platform (Windows, macOS, Linux)

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set up Gemini API Key:**
   
   Get your API key from [Google AI Studio](https://makersuite.google.com/app/apikey)
   
   Then create a `.env` file in the project root:
   
   ```bash
   # Copy the example file
   cp .env.example .env
   ```
   
   Edit the `.env` file and add your API key:
   
   ```env
   GEMINI_API_KEY=your-api-key-here
   ```
   
   > **Note:** The `.env` file is already in `.gitignore` and will not be committed to version control, keeping your API key secure.

3. **Run in development mode:**
   ```bash
   npm run dev
   ```
   This starts both the Vite dev server and Electron.

4. **Build for production:**
   ```bash
   npm run build:renderer
   npm start
   ```

## Usage

- Press **Ctrl+Space** (Windows/Linux) or **Cmd+Space** (macOS) to open the launcher
- Type to search commands or ask AI questions
- Use **Arrow keys** to navigate
- Press **Enter** to execute
- Press **Escape** to close or clear

## Commands

- **Ask AI** - Chat with Gemini AI
- **Calculator** - Open system calculator
- **Notes** - Open notes app
- **Search Web** - Search with default browser
- **Terminal** - Open terminal

## Tech Stack

- Electron
- React
- Vite
- Fuse.js (fuzzy search)
- Google Generative AI (Gemini)
