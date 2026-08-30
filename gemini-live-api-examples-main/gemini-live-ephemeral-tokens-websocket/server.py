#!/usr/bin/env python3
"""Server for Gemini Live API with Ephemeral Tokens
Provides an endpoint to generate ephemeral tokens and serves static files.
"""

import asyncio
import json
import mimetypes
import os
import datetime

from aiohttp import web
from google import genai
from google.genai import types
from pydantic import BaseModel
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

# Configuration
HTTP_PORT = 8000  # Port for HTTP server
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY")

# Initialize the Gemini GenAI client
if not GEMINI_API_KEY:
    print("⚠️ Warning: GEMINI_API_KEY not found in environment. Please set it in .env or as an environment variable.")
    # Fallback to default client which might pick up GOOGLE_API_KEY
    client = genai.Client(http_options={"api_version": "v1alpha"})
else:
    client = genai.Client(api_key=GEMINI_API_KEY, http_options={"api_version": "v1alpha"})


async def get_ephemeral_token(request):
    """Generates an ephemeral token for the Gemini Live API."""
    try:
        # Optional: Allow client to pass an API key
        # data = await request.json()
        # api_key = data.get("api_key")
        # if api_key:
        #     local_client = genai.Client(api_key=api_key, http_options={'api_version': 'v1alpha'})
        # else:
        #     local_client = client

        now = datetime.datetime.now(tz=datetime.timezone.utc)
        expire_time = now + datetime.timedelta(minutes=30)
        
        # Create an ephemeral token
        token = client.auth_tokens.create(
            config={
                "uses": 1,
                "expire_time": expire_time.isoformat(),
                "new_session_expire_time": (now + datetime.timedelta(minutes=1)).isoformat(),
                "http_options": {"api_version": "v1alpha"},
            }
        )

        return web.json_response({
            "token": token.name,
            "expires_at": expire_time.isoformat()
        })
    except Exception as e:
        print(f"Error generating ephemeral token: {e}")
        return web.json_response({"error": str(e)}, status=500)


class SessionAnalysis(BaseModel):
    score: int
    strengths: list[str]
    growth_opportunities: list[str]
    communication_clarity: int
    problem_solving: int
    domain_expertise: int
    coach_insight: str

async def analyze_session(request):
    """Analyzes the interview transcript using Gemini to generate a JSON report."""
    try:
        data = await request.json()
        transcript = data.get("transcript", "")
        
        if not transcript or len(transcript.strip()) < 10:
            return web.json_response({
                "score": 0,
                "strengths": ["N/A"],
                "growth_opportunities": ["Not enough data."],
                "communication_clarity": 0,
                "problem_solving": 0,
                "domain_expertise": 0,
                "coach_insight": "The conversation was too short to generate a meaningful report."
            })

        prompt = f"""
You are an expert technical interviewer and career coach.
Please evaluate the following interview transcript and generate a structured JSON report.
The report must include:
- score: an overall score from 0-100.
- strengths: a list of exactly 3 short phrases (max 3 words each) describing the candidate's strengths.
- growth_opportunities: a list of exactly 2 sentences describing areas for improvement.
- communication_clarity: a score from 0-100.
- problem_solving: a score from 0-100.
- domain_expertise: a score from 0-100.
- coach_insight: A single, encouraging, personalized sentence quoting or referencing something specific they said.

Transcript:
{transcript}
"""

        # We'll use a standard text model for the analysis
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=SessionAnalysis,
            ),
        )

        # Parse and return
        analysis = json.loads(response.text)
        return web.json_response(analysis)
        
    except Exception as e:
        print(f"Error analyzing session: {e}")
        return web.json_response({"error": str(e)}, status=500)


async def serve_static_file(request):
    """Serve static files from the frontend directory."""
    path = request.match_info.get("path", "index.html")

    # Security: prevent directory traversal
    path = path.lstrip("/")
    if ".." in path:
        return web.Response(text="Invalid path", status=400)

    # Default to index.html
    if not path or path == "/":
        path = "index.html"

    # Get the full file path - serve from frontend folder
    frontend_dir = os.path.join(os.path.dirname(__file__), "frontend")
    file_path = os.path.join(frontend_dir, path)

    # Check if file exists
    if not os.path.exists(file_path) or not os.path.isfile(file_path):
        return web.Response(text="File not found", status=404)

    # Determine content type
    content_type, _ = mimetypes.guess_type(file_path)
    if content_type is None:
        content_type = "application/octet-stream"

    # Read and serve the file
    try:
        with open(file_path, "rb") as f:
            content = f.read()
        return web.Response(body=content, content_type=content_type)
    except Exception as e:
        print(f"Error serving file {path}: {e}")
        return web.Response(text="Internal server error", status=500)


async def main():
    """Starts the HTTP server."""
    app = web.Application()
    
    # API endpoints
    app.router.add_post("/api/token", get_ephemeral_token)
    app.router.add_post("/api/analyze-session", analyze_session)
    
    # Static files
    app.router.add_get("/", serve_static_file)
    app.router.add_get("/{path:.*}", serve_static_file)

    runner = web.AppRunner(app)
    await runner.setup()
    site = web.TCPSite(runner, "0.0.0.0", HTTP_PORT)
    await site.start()
    
    print(f"""
============================================================
  Blen AI Form Filler Server
============================================================
  Web Interface: http://localhost:{HTTP_PORT}
  API Endpoint:  POST /api/token
  
  Open http://localhost:{HTTP_PORT} in your browser to start!
============================================================
""")
    
    # Keep the server running
    while True:
        await asyncio.sleep(3600)


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\n👋 Server stopped")
