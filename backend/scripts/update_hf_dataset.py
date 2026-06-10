#!/usr/bin/env python3
import os
import json
import requests
import sys

# Configuration
NVIDIA_API_KEY = os.getenv("NVIDIA_API_KEY")
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODELS_FILE = os.path.join(BASE_DIR, "data", "curated_models.json")
README_FILE = os.path.join(BASE_DIR, "data", "README.md")

def fetch_nim_models():
    """Fetch live models from NVIDIA integrate API."""
    if not NVIDIA_API_KEY:
        print("Error: NVIDIA_API_KEY environment variable not set.")
        sys.exit(1)
    
    url = "https://integrate.api.nvidia.com/v1/models"
    headers = {"Authorization": f"Bearer {NVIDIA_API_KEY}"}
    
    print(f"Fetching models from {url}...")
    try:
        response = requests.get(url, headers=headers)
        response.raise_for_status()
        return response.json().get("data", [])
    except Exception as e:
        print(f"Error fetching models: {e}")
        sys.exit(1)

def filter_curated_models(all_models):
    """Filter and format models for the curated catalog."""
    # Preferred models for Hermes Agent
    keywords = ["hermes-3", "llama-3.1", "nemotron", "mixtral", "mistral-large"]
    curated = []
    
    # Track seen IDs to avoid duplicates (sometimes APIs return different versions)
    seen_ids = set()

    for m in all_models:
        model_id = m.get("id", "")
        lower_id = model_id.lower()
        
        if any(kw in lower_id for kw in keywords) and model_id not in seen_ids:
            # Basic formatting
            name = model_id.split("/")[-1].replace("-", " ").replace("instruct", "").strip().title()
            
            # Special case for Hermes
            description = f"High-performance {name} model hosted on NVIDIA NIM, optimized for agentic workflows."
            if "hermes" in lower_id:
                name = "Hermes 3 " + name.replace("Hermes 3", "").strip()
                description = f"State-of-the-art reasoning model fine-tuned for agentic workflows. Native support for tool use and complex planning."

            curated.append({
                "id": model_id,
                "name": name,
                "provider": "nvidia",
                "owned_by": m.get("owned_by", "Unknown"),
                "context_length": m.get("context_window", 128000),
                "description": description
            })
            seen_ids.add(model_id)
            
    # Sort by name for consistency
    curated.sort(key=lambda x: x["name"])
    return curated

def generate_markdown_table(curated_models):
    """Generate the markdown table for README.md."""
    lines = ["| Model ID | Name | Owned By | Context Length | Description |",
             "| :--- | :--- | :--- | :--- | :--- |"]
    
    for m in curated_models:
        ctx = f"{m['context_length'] // 1024}K" if m['context_length'] >= 1024 else str(m['context_length'])
        lines.append(f"| `{m['id']}` | {m['name']} | {m['owned_by']} | {ctx} | {m['description']} |")
    
    return "\n".join(lines)

def update_files(curated_models):
    """Update curated_models.json and README.md."""
    # Update JSON
    with open(MODELS_FILE, "w") as f:
        json.dump(curated_models, f, indent=2)
    print(f"Updated {MODELS_FILE}")
    
    # Update README.md
    if os.path.exists(README_FILE):
        with open(README_FILE, "r") as f:
            content = f.read()
        
        # Split content at the Model Catalog header
        header_text = "## Model Catalog"
        footer_text = "## Usage with Hermes Agent"
        
        if header_text in content and footer_text in content:
            parts = content.split(header_text)
            after_header = parts[1].split(footer_text)
            
            table = generate_markdown_table(curated_models)
            new_content = parts[0] + header_text + "\n\n" + table + "\n\n" + footer_text + after_header[1]
            
            with open(README_FILE, "w") as f:
                f.write(new_content)
            print(f"Updated {README_FILE}")
        else:
            print(f"Warning: Could not find table markers in {README_FILE}. Manual update required.")

if __name__ == "__main__":
    models = fetch_nim_models()
    if models:
        curated = filter_curated_models(models)
        update_files(curated)
        print(f"Successfully updated catalog with {len(curated)} models.")
