"""The only file that talks to outside services (Gemini and Tavily)."""
import logging
import random
import time

import httpx
from langchain_google_genai import ChatGoogleGenerativeAI

from . import config

log = logging.getLogger("researchpilot")
ATTEMPTS = 2  # per model
BACKOFF = 2.0  # seconds
_last_good = None


def causes(exc):
    while exc:
        yield exc
        exc = exc.__cause__ or exc.__context__


def status_code(exc):
    return next((e.code for e in causes(exc) if isinstance(getattr(e, "code", None), int)), None)


def is_transient(exc) -> bool:
    return status_code(exc) in (500, 502, 503, 504) or any(isinstance(e, httpx.TransportError) for e in causes(exc))


def models() -> list[str]:
    names = [config.GEMINI_MODEL] + config.GEMINI_FALLBACK_MODELS.split(",")
    names = list(dict.fromkeys(n.strip() for n in names if n.strip()))
    if _last_good in names:  # start with the model that worked last time
        names.insert(0, names.pop(names.index(_last_good)))
    return names


def call_model(model: str, schema, prompt: str):
    llm = ChatGoogleGenerativeAI(model=model, google_api_key=config.GEMINI_API_KEY,
                                 thinking_level=config.GEMINI_THINKING_LEVEL,
                                 timeout=45, max_retries=1)  # retries are handled in ask_llm only
    result = llm.with_structured_output(schema).invoke(prompt)
    if result is None:
        raise ValueError("The model returned no structured output")
    return result


def ask_llm(schema, prompt: str):
    """Retry temporary errors with backoff, then move to the next model."""
    global _last_good
    last_error = None
    for model in models():
        for attempt in range(ATTEMPTS):
            try:
                result = call_model(model, schema, prompt)
                _last_good = model
                log.info("Gemini answered with %s", model)
                return result
            except Exception as exc:
                last_error = exc
                log.warning("%s attempt %d failed (%s): %s", model, attempt + 1, status_code(exc), exc)
                if status_code(exc) in (404, 429):  # missing or out of quota: never retry this model
                    break
                if not is_transient(exc):  # bad key or bad request: another model will not help
                    raise
                if attempt + 1 < ATTEMPTS:
                    time.sleep(BACKOFF * 2 ** attempt + random.random())
    raise last_error


def web_search(query: str) -> list[dict]:
    response = httpx.post(
        "https://api.tavily.com/search",
        headers={"Authorization": f"Bearer {config.TAVILY_API_KEY}"},
        json={"query": query, "max_results": 4},
        timeout=httpx.Timeout(30, connect=10),
    )
    response.raise_for_status()
    return response.json()["results"]
