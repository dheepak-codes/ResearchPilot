import { useState } from "react";
import Markdown from "react-markdown";
import { Check, Circle, Copy, Download, LoaderCircle, Printer, Search, X } from "lucide-react";
import { AGENTS } from "./agents";
import { useResearch } from "./useResearch";
import FollowUp from "./FollowUp";

const ICONS = { pending: Circle, running: LoaderCircle, completed: Check, failed: X };
const TOPICS = ["How do solid-state batteries compare with lithium-ion?", "What are the main defences against LLM prompt injection?"];

export default function Workspace() {
  const [question, setQuestion] = useState("");
  const { statuses, sources, report, error, busy, start } = useResearch();
  const started = busy || error || report;

  function download() {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([report], { type: "text/markdown" }));
    link.download = "research-report.md";
    link.click();
    URL.revokeObjectURL(link.href);
  }

  return (
    <main className="mx-auto max-w-5xl px-5 py-10">
      <div className="no-print">
        <h1 className="text-2xl font-semibold mb-4">What would you like to research today?</h1>
        <textarea value={question} onChange={(e) => setQuestion(e.target.value)} rows={3} maxLength={1000}
          aria-label="Research question" placeholder="Ask anything. Discover everything..."
          className="w-full rounded-lg border border-gray-300 bg-white p-4 outline-blue-600" />
        <div className="mt-2 flex flex-wrap gap-2">
          <button className="btn btn-blue" disabled={busy || question.trim().length < 5} onClick={() => start(question.trim())}>
            <Search size={16} /> {busy ? "Researching" : "Start research"}
          </button>
          {!started && TOPICS.map((t) => <button key={t} className="btn" onClick={() => setQuestion(t)}>{t}</button>)}
        </div>
      </div>

      {started && (
        <div className="mt-8 grid gap-8 md:grid-cols-[16rem_1fr]">
          <aside className="no-print">
            <ul aria-live="polite">
              {AGENTS.map(({ id, name }) => {
                const status = statuses[id] ?? "pending";
                const Icon = ICONS[status];
                return (
                  <li key={id} className="flex gap-3 py-2">
                    <Icon size={18} className={status === "running" ? "animate-spin text-blue-600" : status === "failed" ? "text-red-600" : "text-gray-500"} />
                    <div><p className="text-sm font-medium">{name}</p><p className="text-xs text-gray-500 capitalize">{status}</p></div>
                  </li>
                );
              })}
            </ul>
            <p className="mt-5 text-sm font-medium">Sources found: {sources.length}</p>
            {sources.map((s) => <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="mt-2 block text-xs text-blue-700 underline">{s.title}</a>)}
          </aside>
          <section className="min-w-0">
            {error && <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
            {report && (
              <>
                <div className="no-print mb-5 flex flex-wrap gap-2">
                  <button className="btn" onClick={() => navigator.clipboard.writeText(report)}><Copy size={15} /> Copy</button>
                  <button className="btn" onClick={download}><Download size={15} /> Export Markdown</button>
                  <button className="btn" onClick={() => window.print()}><Printer size={15} /> Save as PDF</button>
                </div>
                <article className="report"><Markdown>{report}</Markdown></article>
                <FollowUp key={report} report={report} />
              </>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
