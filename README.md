# ResearchPilot
Multi-agent research assistant (FastAPI + LangGraph + Gemini + Tavily).

Status: stage 1 (backend agent pipeline). Not yet built: frontend, auth, database, document RAG, deployment.

## Run (Windows PowerShell)
    cd backend
    python -m venv .venv
    .venv\Scripts\python -m pip install -r requirements.txt
    copy .env.example .env   # then add your keys
    .venv\Scripts\python -m uvicorn app.main:app --reload
Open http://localhost:8000/docs
