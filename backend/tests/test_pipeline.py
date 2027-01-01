import json
import time

import httpx
import pytest
from google.genai import errors

from app import graph, main, services


def fake_llm(schema, prompt):
    if schema is graph.Plan:
        return graph.Plan(objective="Test", queries=["q"])
    if schema is graph.Analysis:
        return graph.Analysis(insights=[], conflicts=[], claims=[
            graph.Claim(text="Real claim", source_id=1, quote="water boils at 100 C"),
            graph.Claim(text="Made-up claim", source_id=1, quote="not in the source")])
    if schema is graph.Verification:
        return graph.Verification(follow_up_queries=["more"], verdicts=[
            graph.Verdict(index=0, supported=True), graph.Verdict(index=1, supported=True)])
    return graph.Report(title="T", executive_summary="S", key_findings=[], detailed_analysis="D", limitations=[])


def test_pipeline_rejects_fake_quotes_and_retries_search(monkeypatch):
    monkeypatch.setattr(services, "ask_llm", fake_llm)
    monkeypatch.setattr(services, "web_search", lambda q: [
        {"title": "A", "url": "https://example.com", "content": "At sea level water boils at 100 C."}])
    events = [json.loads(line) for line in main.events("When does water boil?")]
    assert [e["agent"] for e in events if e["status"] == "completed"].count("researcher") == 2
    report = events[-1]["report"]
    assert "Made-up claim" in report.split("## Unsupported claims")[1]
    assert "https://example.com" in report


def test_failed_planner_is_reported(monkeypatch):
    def broken(schema, prompt):
        raise httpx.ReadTimeout("slow")
    monkeypatch.setattr(services, "ask_llm", broken)
    last = json.loads(list(main.events("A question"))[-1])
    assert (last["agent"], last["status"]) == ("planner", "failed")
    assert "in time" in last["error"]


def test_hanging_planner_is_stopped(monkeypatch):
    monkeypatch.setattr(services, "ask_llm", lambda s, p: time.sleep(3))
    monkeypatch.setattr(main, "TOTAL_TIMEOUT", 0.5)
    monkeypatch.setattr(main, "HEARTBEAT", 0.1)
    last = json.loads(list(main.events("A question"))[-1])
    assert last["status"] == "failed"


@pytest.mark.parametrize("code, expected", [
    (503, ["a", "a", "b"]),  # retry, then fall back
    (429, ["a", "b"]),       # no retry on quota
    (403, ["a"]),            # bad key: stop at once
])
def test_retry_and_fallback(monkeypatch, code, expected):
    calls = []

    def call(model, schema, prompt):
        calls.append(model)
        if model == "a":
            raise errors.APIError(code, {"error": {"message": "x"}})
        return "ok"

    monkeypatch.setattr(services, "call_model", call)
    monkeypatch.setattr(services, "models", lambda: ["a", "b"])
    monkeypatch.setattr(services, "BACKOFF", 0)
    if code == 403:
        with pytest.raises(errors.APIError):
            services.ask_llm(None, "p")
    else:
        assert services.ask_llm(None, "p") == "ok"
    assert calls == expected
