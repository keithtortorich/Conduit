import time
import asyncio
from collections import deque

class RateLimiter:
    def __init__(self, requests_per_minute: int = 40):
        self.requests_per_minute = requests_per_minute
        self.request_times = deque()
        self.lock = asyncio.Lock()

    async def wait_if_needed(self):
        async with self.lock:
            now = time.time()
            # Remove times older than 1 minute
            while self.request_times and self.request_times[0] < now - 60:
                self.request_times.popleft()
            
            if len(self.request_times) >= self.requests_per_minute:
                # Wait until the oldest request is out of the 1-minute window
                sleep_time = self.request_times[0] + 60 - now
                if sleep_time > 0:
                    await asyncio.sleep(sleep_time)
                
                # Recurse to ensure we still have space after sleeping
                return await self.wait_if_needed()
            
            self.request_times.append(time.time())

    def get_status(self):
        now = time.time()
        # Clean up old records for status reporting
        while self.request_times and self.request_times[0] < now - 60:
            self.request_times.popleft()
            
        return {
            "current_rpm": len(self.request_times),
            "limit_rpm": self.requests_per_minute,
            "remaining": max(0, self.requests_per_minute - len(self.request_times))
        }

nim_rate_limiter = RateLimiter(40)
