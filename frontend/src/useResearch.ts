import { useState } from "react";

const API = import.meta.env.VITE_API_URL ?? "http://localhost:8000";
export type Status = "pending" | "running" | "completed" | "failed";
export type Source = { title: string; url: string };

export function useResearch() {
  const [statuses, setStatuses] = useState<Record<string, Status>>({});
  const [sources, setSources] = useState<Source[]>([]);
  const [report, setReport] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function start(question: string) {
    setStatuses({}); setSources([]); setReport(""); setError(""); setBusy(true);
    let finished = false;
    // Give up if the backend is silent for 30s, or after 5 minutes in total
    const controller = new AbortController();
    let idle = setTimeout(() => controller.abort(), 30_000);
    const total = setTimeout(() => controller.abort(), 450_000);
    try {
      const res = await fetch(`${API}/api/research`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        const body = await res.json().catch(() => null);
        throw new Error(typeof body?.detail === "string" ? body.detail : `Request failed (${res.status})`);
      }
      // The backend sends one JSON event per line
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        clearTimeout(idle);
        idle = setTimeout(() => controller.abort(), 30_000);
        const lines = (buffer + value).split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines.filter(Boolean)) {
          const event = JSON.parse(line);
          if (event.agent) setStatuses((s) => ({ ...s, [event.agent]: event.status }));
          if (event.sources) setSources(event.sources);
          if (event.report) { setReport(event.report); finished = true; }
          if (event.error) { setError(event.error); finished = true; }
        }
      }
      if (!finished) setError("The connection ended before the report was ready. Try again.");
    } catch (e) {
      setError(controller.signal.aborted ? "The backend stopped responding. Check its terminal and try again." : e instanceof TypeError ? "Cannot reach the backend. Check that it is running on port 8000." : (e as Error).message);
    } finally {
      clearTimeout(idle);
      clearTimeout(total);
      // Nothing is still running once the request is over
      setStatuses((s) => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v === "running" ? "failed" : v])));
      setBusy(false);
    }
  }
  return { statuses, sources, report, error, busy, start };
}
