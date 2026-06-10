import httpx
import asyncio
import sys
import json

async def test_status(base_url):
    async with httpx.AsyncClient() as client:
        response = await client.get(f"{base_url}/status")
        print(f"Status: {response.status_code}")
        print(json.dumps(response.json(), indent=2))

async def test_get_models(base_url):
    async with httpx.AsyncClient() as client:
        response = await client.get(f"{base_url}/models")
        print(f"Models: {response.status_code}")
        print(json.dumps(response.json(), indent=2))

async def test_update_settings(base_url, api_key):
    async with httpx.AsyncClient() as client:
        response = await client.post(
            f"{base_url}/settings",
            json={"nvidia_api_key": api_key}
        )
        print(f"Update Settings: {response.status_code}")
        print(json.dumps(response.json(), indent=2))

async def test_chat_stream(base_url, model):
    print(f"Testing Chat Stream for model: {model}")
    payload = {
        "model": model,
        "messages": [{"role": "user", "content": "Hello, who are you?"}],
        "stream": True
    }
    async with httpx.AsyncClient(timeout=60.0) as client:
        async with client.stream("POST", f"{base_url}/chat", json=payload) as response:
            print(f"Chat Stream: {response.status_code}")
            async for line in response.aiter_lines():
                if line:
                    print(line)

async def main():
    if len(sys.argv) < 2:
        print("Usage: python test_backend.py <PORT> [NVIDIA_API_KEY] [MODEL_ID]")
        return

    port = sys.argv[1]
    base_url = f"http://localhost:{port}/api"
    
    print(f"Testing Backend on port {port}...")
    await test_status(base_url)
    await test_get_models(base_url)
    
    if len(sys.argv) > 2:
        api_key = sys.argv[2]
        await test_update_settings(base_url, api_key)
        await test_get_models(base_url)
        
        if len(sys.argv) > 3:
            model = sys.argv[3]
            await test_chat_stream(base_url, model)

if __name__ == "__main__":
    asyncio.run(main())
