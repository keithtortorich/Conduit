---
language:
- en
license: mit
tags:
- ai-agents
- nvidia-nim
- hermes-agent
- model-catalog
- llama-3.1
pretty_name: NVIDIA NIM Curated Model Catalog for Hermes Agent
size_categories:
- n<1K
---

# NVIDIA NIM Curated Model Catalog for Hermes Agent

This dataset contains a curated list of high-performance models available via the [NVIDIA NIM](https://build.nvidia.com) API, specifically optimized and selected for use with the [Hermes Agent](https://github.com/NousResearch/Hermes-Agent).

The primary value proposition of this catalog is the inclusion of the **Hermes 3** fine-tune series (8B, 70B, 405B) hosted on NVIDIA's high-speed infrastructure, which provides elite agentic performance with zero setup.

## Model Catalog

| Model ID | Name | Owned By | Context Length | Description |
| :--- | :--- | :--- | :--- | :--- |
| `nvidia/hermes-3-llama-3.1-405b` | Hermes 3 Llama 3.1 405B | NVIDIA | 128K | Hermes 3 is the latest fine-tune of Llama 3.1 405B, optimized for agentic workflows and complex reasoning. |
| `nvidia/hermes-3-llama-3.1-70b` | Hermes 3 Llama 3.1 70B | NVIDIA | 128K | High-performance fine-tune of Llama 3.1 70B with strong instruction following. |
| `nvidia/hermes-3-llama-3.1-8b` | Hermes 3 Llama 3.1 8B | NVIDIA | 128K | Efficient and capable small model for fast agentic responses. |
| `meta/llama-3.1-405b-instruct` | Llama 3.1 405B Instruct | Meta | 128K | Meta's flagship frontier model with unmatched performance and massive scale. |
| `meta/llama-3.1-70b-instruct` | Llama 3.1 70B Instruct | Meta | 128K | The sweet spot of performance and speed for most enterprise tasks. |
| `meta/llama-3.1-8b-instruct` | Llama 3.1 8B Instruct | Meta | 128K | Ultra-fast instruction model for low-latency chat applications. |
| `nvidia/llama-3.1-nemotron-70b-instruct` | Llama 3.1 Nemotron 70B Instruct | NVIDIA | 128K | NVIDIA's customized Llama 3.1 with enhanced reasoning and chat capabilities. |
| `nvidia/nemotron-4-340b-instruct` | Nemotron-4 340B Instruct | NVIDIA | 4K | A high-performance model designed for generating high-quality synthetic data. |
| `mistralai/mixtral-8x22b-instruct-v0.1` | Mixtral 8x22B Instruct | Mistral AI | 64K | Large MoE model from Mistral AI with high efficiency and performance. |
| `mistralai/mistral-large-2-instruct` | Mistral Large 2 Instruct | Mistral AI | 128K | Mistral's latest large-scale model with top-tier reasoning and coding skills. |

## Usage with Hermes Agent

To use this catalog with the NIM Agent Desktop app, ensure your NVIDIA API key is configured. The app will automatically sync with this curated list and apply the necessary reasoning bug workarounds (e.g., `reasoning_effort` for supported models).

## How to Publish to Hugging Face

1. Install the Hugging Face CLI: `pip install huggingface_hub`
2. Login: `huggingface-cli login`
3. Create a new dataset: `huggingface-cli repo create nim-curated-models --type dataset`
4. Clone and push:
   ```bash
   git clone https://huggingface.co/datasets/your-username/nim-curated-models
   cp curated_models.json nim-curated-models/
   cp README.md nim-curated-models/
   cd nim-curated-models
   git add .
   git commit -m "Initial model catalog"
   git push
   ```

## Updates

This catalog is maintained via a periodic sync script that fetches the latest available NIMs from the official NVIDIA integrate API.
