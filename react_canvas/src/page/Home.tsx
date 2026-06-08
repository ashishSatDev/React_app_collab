"use client";

import React from "react";
import Calculator from "../components/Calculator";

export default function Home() {
  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center bg-zinc-950 font-sans overflow-hidden py-12 px-4 sm:px-6 lg:px-8">
      {/* Decorative gradient meshes */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-500/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] rounded-full bg-purple-500/10 blur-[130px] pointer-events-none" />
      <div className="absolute top-[30%] right-[10%] w-[40%] h-[40%] rounded-full bg-blue-500/5 blur-[100px] pointer-events-none" />

      {/* Workspace Grid Background */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f29370a_1px,transparent_1px),linear-gradient(to_bottom,#1f29370a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none opacity-50" />

      {/* Main Content Area */}
      <div className="relative z-10 w-full max-w-5xl flex flex-col items-center gap-8">
        
        {/* Branding / Title */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800/80 text-zinc-400 text-xs font-semibold uppercase tracking-wider select-none">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
            Active Math Engine
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-zinc-100 via-zinc-200 to-indigo-300 bg-clip-text text-transparent">
            Collab Canvas Calculator
          </h1>
          <p className="text-zinc-400 max-w-md mx-auto text-sm sm:text-base leading-relaxed">
            A premium, high-fidelity scientific calculator equipped with keyboard hotkeys, custom formula parsing, and history ledger.
          </p>
        </div>

        {/* Calculator Render */}
        <div className="w-full flex justify-center">
          <Calculator />
        </div>

        {/* Footer/Keyboard Guide */}
        <div className="w-full max-w-lg text-center mt-4 p-4 rounded-2xl bg-zinc-900/40 border border-zinc-800/40 backdrop-blur-sm">
          <h3 className="text-xs font-semibold uppercase tracking-widest text-zinc-500 mb-2">Keyboard Shortcuts</h3>
          <div className="flex flex-wrap justify-center gap-2 text-[10px] text-zinc-400">
            <span className="bg-zinc-850 px-2 py-1 rounded border border-zinc-800 font-mono">0-9</span>
            <span>Numbers</span>
            <span className="text-zinc-600">•</span>
            <span className="bg-zinc-850 px-2 py-1 rounded border border-zinc-800 font-mono">+ - * /</span>
            <span>Operators</span>
            <span className="text-zinc-600">•</span>
            <span className="bg-zinc-850 px-2 py-1 rounded border border-zinc-800 font-mono">Enter / =</span>
            <span>Solve</span>
            <span className="text-zinc-600">•</span>
            <span className="bg-zinc-850 px-2 py-1 rounded border border-zinc-800 font-mono">Backspace</span>
            <span>Delete</span>
            <span className="text-zinc-600">•</span>
            <span className="bg-zinc-850 px-2 py-1 rounded border border-zinc-800 font-mono">Esc</span>
            <span>Clear</span>
          </div>
        </div>

      </div>
    </div>
  );
}
