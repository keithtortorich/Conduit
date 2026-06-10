# NIM Agent Desktop Backend

FastAPI backend for the NIM Agent Desktop application.

## Features
- NVIDIA NIM API Integration
- Model Catalog Management (fetch, cache, curate)
- Hermes Agent Wrapper
- Provider Abstraction (NVIDIA NIM primary, OpenRouter fallback)
- Reasoning Bug Workaround (auto-apply `reasoning_effort`)
- Rate Limit Tracking (NIM's 40 req/min)
- Config Management (automatic `~/.hermes/config.yaml` generation)

## Setup
1. Create a virtual environment:
   ```bash
   python -m venv venv
   source venv/bin/activate
   ```
2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Copy `.env.example` to `.env` and fill in your API keys.

## Running the Backend
```bash
python main.py
```
The server will start on `http://0.0.0.0:8000`.

## Testing
Run the test script:
```bash
python scripts/test_backend.py <NVIDIA_API_KEY>
```
