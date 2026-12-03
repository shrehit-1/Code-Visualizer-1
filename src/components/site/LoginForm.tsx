"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { KeyRound, Mail, Loader2, Info } from "lucide-react";

export function LoginForm() {
  const plan = useSearchParams().get("plan");
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "notice">("idle");
  return (
    <div className="card w-full max-w-md p-8 shadow-2xl">
      <h1 className="text-2xl font-bold">Welcome back</h1>
      <p className="mt-1.5 text-sm text-mute">
        Log in to sync your history{plan ? <> and continue with the <span className="font-semibold capitalize text-white">{plan}</span> plan</> : null}.
      </p>
      <button className="btn btn-ghost mt-7 w-full !py-3" onClick={() => setState("notice")}>
        <KeyRound size={17} /> Continue with GitHub
      </button>
      <div className="my-6 flex items-center gap-3 text-xs text-dim">
        <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setState("sending");
          setTimeout(() => setState("notice"), 600);
        }}
      >
        <label className="text-xs font-medium text-mute" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="mt-1.5 w-full rounded-xl border border-line bg-ink/60 px-4 py-3 text-sm outline-none transition-colors placeholder:text-dim focus:border-coral"
        />
        <button type="submit" className="btn btn-primary mt-4 w-full !py-3" disabled={state === "sending"}>
          {state === "sending" ? <Loader2 size={16} className="animate-spin" /> : <Mail size={16} />} Email me a sign-in link
        </button>
      </form>
      {state === "notice" && (
        <div className="mt-5 flex gap-2.5 rounded-xl border border-cyan/30 bg-cyan/10 p-3.5 text-sm text-[#bdf3fb] sv-fade">
          <Info size={16} className="mt-0.5 shrink-0" />
          <span>Accounts aren&apos;t enabled on this deployment yet. Everything in StepViz works without signing in, and your history is kept in this browser.</span>
        </div>
      )}
      <p className="mt-6 text-center text-xs text-dim">By continuing you agree to the StepViz terms and privacy policy.</p>
    </div>
  );
}
