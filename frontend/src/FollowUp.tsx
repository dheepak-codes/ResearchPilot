import { useState } from "react";
import Markdown from "react-markdown";

const API = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export default function FollowUp({ report }: { report: string }) {
  const [turns, setTurns] = useState<{ q: string; a: string }[]>([]);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function ask() {
    setBusy(true); setError("");
    try {
      const history = turns.slice(-2).flatMap((t) => [`User: ${t.q}`, `Assistant: ${t.a.slice(0, 1200)}`]);
      const res = await fetch(`${API}/api/research/followup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ report, question: question.trim(), history }),
        signal: AbortSignal.timeout(300_000),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(typeof data?.detail === "string" ? data.detail : `Request failed (${res.status})`);
      setTurns((t) => [...t, { q: question.trim(), a: data.answer }]);
      setQuestion("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="no-print report mt-8 border-t border-gray-200">
      <h2>Ask a follow-up</h2>
      {turns.map((t, i) => <div key={i}><p className="font-semibold">{t.q}</p><Markdown>{t.a}</Markdown></div>)}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div className="flex gap-2">
        <input value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={1000} aria-label="Follow-up question"
          className="min-w-0 flex-1 rounded-md border border-gray-300 bg-white px-3" />
        <button className="btn btn-blue" disabled={busy || question.trim().length < 3} onClick={ask}>{busy ? "Answering" : "Ask"}</button>
      </div>
    </section>
  );
}
