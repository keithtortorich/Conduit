# NIM Agent Desktop

NIM Agent Desktop — zero-setup desktop app for NVIDIA NIM models.

## Value Proposition
- **Zero-Setup**: Access 80+ NVIDIA NIM-hosted models without manual environment or config file fiddling.
- **Native Hermes Integration**: Built-in Hermes 3 fine-tune support with reasoning bug workarounds pre-applied.
- **Provider Switching**: One-click switching between NVIDIA NIM and OpenRouter.
- **Local Control**: Runs as a local desktop app with a dedicated FastAPI backend.

## Quick Start

### Prerequisites
- Node.js 18+
- Python 3.12+
- NVIDIA NIM API Key (from [build.nvidia.com](https://build.nvidia.com))

### Developer Setup

1. **Clone and Install Dependencies**
   ```bash
   # Backend
   cd backend
   python -m venv venv
   source venv/bin/activate
   pip install -r requirements.txt

   # Frontend
   cd ..
   npm install
   ```

2. **Run in Development Mode**
   ```bash
   # In one terminal (Backend)
   cd backend
   source venv/bin/activate
   python main.py

   # In another terminal (Frontend)
   npm run dev
   ```

3. **Setup on First Launch**
   - Enter your NVIDIA API Key when prompted.
   - The app will automatically fetch the latest model catalog and start the chat interface.

## Architecture

```text
Electron Frontend (React) <==> IPC <==> FastAPI Backend (Python) <==> NVIDIA NIM / OpenRouter
```

- **Electron Frontend**: User interface for chat, model selection, and settings.
- **IPC Bridge**: Secure communication between the UI and the local Python backend.
- **FastAPI Backend**: Orchestrates API calls, manages the model catalog, and handles provider logic.
- **Providers**: Native integration with NVIDIA NIM (OpenAI-compatible) and OpenRouter fallback.

## Development Workflow
- Backend changes in `backend/` are handled via FastAPI.
- Frontend changes in `src/` use Vite's HMR for instant updates.
- The backend port is dynamically allocated and communicated to Electron via stdout.

## Build & Packaging
The project uses `electron-builder` for packaging. Refer to `electron-builder.yml` for configuration details.
To build the application:
```bash
npm run build
```

## Curated Model Catalog
The backend includes a curated list of top models in `backend/data/curated_models.json`. This list serves as a fallback if the live NIM API is unreachable.
Top picks include:
- `nvidia/hermes-3-llama-3.1-70b`
- `nvidia/nemotron-4-340b-instruct`
- `meta/llama-3.1-405b-instruct`
- `mistralai/mixtral-8x22b-instruct-v0.1`

## Screenshots
*(Screenshots placeholder)*
