"""REAL Gemini calls: lists your models, then tests the ones the app uses."""
import time

from google import genai

from app import config, graph, services

client = genai.Client(api_key=config.GEMINI_API_KEY)
available = [m.name.removeprefix("models/") for m in client.models.list()
             if "generateContent" in (m.supported_actions or [])]
print("Flash models your key lists with generateContent:")
print("\n".join(f"  {n}" for n in available if "flash" in n))

for model in services.models():
    print(f"\n{model}: listed = {model in available}", flush=True)
    start = time.monotonic()
    try:
        services.call_model(model, graph.Plan, graph.planner_prompt("What is LangGraph?"))
        print(f"  OK in {time.monotonic() - start:.1f}s")
    except Exception as exc:
        print(f"  FAILED ({services.status_code(exc)}) in {time.monotonic() - start:.1f}s: {str(exc)[:300]}")
