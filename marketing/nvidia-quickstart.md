# Get started with Hermes Agent + NVIDIA NIM in 5 minutes

Are you looking to build powerful, reasoning-capable AI agents without the headache of infrastructure management? NVIDIA NIM (NVIDIA Inference Microservices) and Nous Research's Hermes 3 are the perfect pair for your next agentic workflow.

This guide shows you how to get up and running with the **NIM Agent Desktop** app, providing zero-setup access to the elite Hermes 3 fine-tune series.

## Why Hermes 3 on NVIDIA NIM?

**Hermes 3** is a state-of-the-art fine-tune of Llama 3.1, specifically optimized for:
- Agentic workflows (tool use, planning, and execution)
- Complex multi-step reasoning
- High instruction adherence

NVIDIA NIM hosts these models on high-performance infrastructure with an OpenAI-compatible API, giving you frontier-level speed and reliability.

## 1. Get Your NVIDIA API Key

1. Visit [build.nvidia.com](https://build.nvidia.com).
2. Browse to any model (e.g., `hermes-3-llama-3.1-70b`).
3. Click **Get API Key**. 
4. **Note:** NVIDIA provides 1,000 free credits to every developer — no credit card required, and they don't expire until used.

## 2. Choose Your Interface

### Option A: NIM Agent Desktop (Recommended)
The easiest way to use Hermes is our desktop app. It handles everything:
- Native integration with 80+ NIM-hosted models.
- One-click provider switching.
- Automatic application of the reasoning bug workaround (see below).

**Setup:**
1. Download and install the NIM Agent Desktop app.
2. Enter your NVIDIA API key in the settings.
3. Select `Hermes 3 Llama 3.1 70B` from the catalog and start chatting!

### Option B: CLI / Python
If you prefer the terminal, you can use the `hermes-agent` CLI.

**Installation:**
```bash
pip install hermes-agent
```

**Configuration:**
Set your environment variables:
```bash
export NVIDIA_API_KEY="your_api_key_here"
```

## 3. Pro-Tip: The Reasoning Bug Workaround

When using reasoning models (like Hermes 3) via the NIM API, you might notice that `reasoning_content` sometimes returns `null` if not requested correctly. 

Our desktop app applies this workaround automatically. If you're building your own integration, ensure you pass `reasoning_effort: "high"` in the `extra_body` of your API calls:

```python
# Example for developers
response = client.chat.completions.create(
    model="nvidia/hermes-3-llama-3.1-70b",
    messages=[{"role": "user", "content": "Plan a complex research task."}],
    extra_body={
        "reasoning_effort": "high"
    }
)
```

## Summary

With 1,000 free credits and the power of Hermes 3 on NVIDIA NIM, you have everything you need to start building world-class AI agents today.

**Join the community:**
- [GitHub: NIM Agent Desktop](https://github.com/Conduit-AI/nim-agent-desktop)
- [NVIDIA Developer Forum](https://forums.developer.nvidia.com/)
