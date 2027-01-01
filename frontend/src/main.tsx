import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Compass, FileText, Search } from "lucide-react";
import { AGENTS } from "./agents";
import Workspace from "./Workspace";
import Documents from "./Documents";
import "./index.css";

function App() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const onChange = () => setHash(location.hash);
    addEventListener("hashchange", onChange);
    return () => removeEventListener("hashchange", onChange);
  }, []);
  const inApp = hash === "#research"; // #how and #about scroll the home page

  return (
    <>
      <nav className="no-print flex items-center justify-between border-b border-gray-200 px-5 py-3">
        <a href="#" className="flex items-center gap-2 font-semibold"><Compass size={20} className="text-blue-600" /> ResearchPilot</a>
        <div className="flex items-center gap-4 text-sm">
          {!inApp && <><a href="#how">How it works</a><a href="#about">About</a></>}
          <a href="#documents">Documents</a>
          <a href="#research" className="btn btn-blue">Get started</a>
        </div>
      </nav>
      {/* Workspace stays mounted so a report is not lost when you visit the home page */}
      <div hidden={!inApp && hash !== "#documents"}>
        <div className="md:flex">
          <aside className="no-print flex gap-1 border-b border-gray-200 p-3 text-sm md:min-h-screen md:w-52 md:flex-col md:border-r md:border-b-0">
            <a href="#research" aria-current={inApp ? "page" : undefined} className="flex items-center gap-2 rounded-md px-3 py-2 aria-[current=page]:bg-blue-50"><Search size={16} /> New research</a>
            <a href="#documents" aria-current={inApp ? undefined : "page"} className="flex items-center gap-2 rounded-md px-3 py-2 aria-[current=page]:bg-blue-50"><FileText size={16} /> Documents</a>
          </aside>
          <div className="min-w-0 flex-1">
            <div hidden={!inApp}><Workspace /></div>
            <div hidden={hash !== "#documents"}><Documents /></div>
          </div>
        </div>
      </div>
      {!inApp && hash !== "#documents" && (
        <main className="mx-auto max-w-5xl px-5">
          <header className="py-20">
            <h1 className="max-w-2xl text-5xl font-semibold tracking-tight">Research, Without the Busywork.</h1>
            <p className="mt-5 max-w-xl text-lg text-gray-600">An intelligent research platform that discovers information, analyses evidence, verifies findings and generates comprehensive research reports through specialised AI agents.</p>
            <div className="mt-7 flex gap-3"><a href="#research" className="btn btn-blue">Start researching</a><a href="#how" className="btn">Explore features</a></div>
          </header>
          <section id="how" className="border-t border-gray-200 py-12">
            <h2 className="mb-6 text-2xl font-semibold">How it works</h2>
            <ol>{AGENTS.map((a, i) => (
              <li key={a.id} className="grid gap-1 border-b border-gray-200 py-4 sm:grid-cols-[2rem_14rem_1fr]">
                <span className="text-blue-600">{i + 1}</span><span className="font-medium">{a.name}</span><span className="text-gray-600">{a.text}</span>
              </li>))}
            </ol>
          </section>
          <section id="about" className="py-8">
            <h2 className="text-2xl font-semibold">About</h2>
            <p className="mt-2 max-w-xl text-gray-600">A portfolio project built with React, FastAPI and LangGraph. Verification reduces errors but cannot remove them, so check important claims in the sources.</p>
          </section>
          <footer className="border-t border-gray-200 py-6 text-sm text-gray-500">ResearchPilot</footer>
        </main>
      )}
    </>
  );
}

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
