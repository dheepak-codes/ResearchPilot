"""Makes one REAL call to each API. Run from the backend folder."""
import time

from app import config, graph, services
from app.main import explain


for name, call in [("Tavily", lambda: services.web_search("what is LangGraph")),
                   (f"Gemini ({config.GEMINI_MODEL})", lambda: services.ask_llm(graph.Plan, graph.planner_prompt("What is LangGraph?")))]:
    print(f"Testing {name}...", flush=True)
    start = time.monotonic()
    try:
        call()
        print(f"  OK in {time.monotonic() - start:.1f}s")
    except Exception as exc:
        print(f"  FAILED after {time.monotonic() - start:.1f}s: {explain(exc)}\n  {type(exc).__name__}: {str(exc)[:500]}")
