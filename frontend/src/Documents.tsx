import { useState } from "react";
import { FileText, Send, Upload } from "lucide-react";

const API = import.meta.env.VITE_API_URL ?? "http://localhost:8000";
type Ref = { n: number; page: number; text: string };
type Turn = { question: string; answer: string; references: Ref[] };

async function call(path: string, body: BodyInit, json = false) {
  const headers: Record<string, string> = {};
  if (json) headers["Content-Type"] = "application/json";
  const res = await fetch(API + path, { method: "POST", headers, body, signal: AbortSignal.timeout(300_000) })
    .catch(() => { throw new Error("The backend is unreachable or took too long."); });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(typeof data?.detail === "string" ? data.detail : `Request failed (${res.status})`);
  return data;
}

export default function Documents() {
  const [doc, setDoc] = useState<{ name: string; passages: unknown[]; vectors: string } | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function run(label: string, task: () => Promise<void>) {
    setBusy(label); setError("");
    try { await task(); } catch (e) { setError((e as Error).message); } finally { setBusy(""); }
  }

  const upload = (file: File) => run("Reading and indexing the PDF", async () => {
    if (file.size > 4 * 1024 * 1024) throw new Error("The file is larger than 4 MB.");
    const form = new FormData();
    form.append("file", file);
    setDoc(await call("/api/documents", form));
    setTurns([]);
  });

  const ask = () => run("Searching the document", async () => {
    const q = question.trim();
    const history = turns.slice(-2).flatMap((t) => [`User: ${t.question}`, `Assistant: ${t.answer.slice(0, 1200)}`]);
    const data = await call("/api/documents/ask", JSON.stringify({ question: q, history, passages: doc!.passages, vectors: doc!.vectors }), true);
    setTurns((all) => [...all, { question: q, ...data }]);
    setQuestion("");
  });

  return (
    <main className="mx-auto max-w-3xl px-5 py-10">
      <h1 className="mb-4 text-2xl font-semibold">Ask your documents</h1>
      <label className="btn"><Upload size={15} /> Upload PDF (up to 4 MB)
        <input type="file" accept="application/pdf" className="sr-only" disabled={!!busy}
          onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ""; }} />
      </label>
      {doc && <p className="mt-3 flex items-center gap-2 text-sm"><FileText size={15} /> {doc.name} ({doc.passages.length} passages)</p>}
      {turns.map((t, i) => (
        <article key={i} className="mt-6 border-t border-gray-200 pt-4">
          <h2 className="font-semibold">{t.question}</h2>
          <p className="mt-2 whitespace-pre-wrap leading-7">{t.answer}</p>
          {t.references.map((r) => (
            <details key={r.n} className="mt-2 text-sm text-gray-600">
              <summary className="cursor-pointer text-blue-700">[{r.n}] Page {r.page}</summary>{r.text}
            </details>
          ))}
        </article>
      ))}
      {busy && <p role="status" className="mt-4 text-sm text-gray-500">{busy}...</p>}
      {error && <p role="alert" className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {doc && (
        <div className="mt-6 flex gap-2">
          <input value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={1000} aria-label="Question"
            placeholder="Ask about this document" onKeyDown={(e) => e.key === "Enter" && !busy && question.trim().length >= 3 && ask()}
            className="min-w-0 flex-1 rounded-md border border-gray-300 bg-white px-3" />
          <button className="btn btn-blue" disabled={!!busy || question.trim().length < 3} onClick={ask}><Send size={15} /> Ask</button>
        </div>
      )}
    </main>
  );
}
