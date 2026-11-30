"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LOCAL_KEY, classify, parseAnswers, type LearnerType } from "@/lib/journeys";

/**
 * The invitation into the You section, above The List. A newcomer sees the five
 * questions; someone who has answered sees their type and a way back to their journeys.
 */
export default function YouPrompt() {
  const [state, setState] = useState<"loading" | "new" | LearnerType>("loading");

  useEffect(() => {
    const local = () => {
      try {
        const raw = localStorage.getItem(LOCAL_KEY);
        return raw ? parseAnswers(JSON.parse(raw).answers) : null;
      } catch {
        return null;
      }
    };
    // The account's answers win when signed in; otherwise this device's.
    fetch("/api/me/you")
      .then((r) => r.json())
      .catch(() => null)
      .then((d) => {
        const a = parseAnswers(d?.answers) ?? local();
        setState(a ? classify(a) : "new");
      });
  }, []);

  if (state === "loading") return <div className="youprompt-space" />;
  if (state === "new")
    return (
      <Link href="/welcome" className="youprompt">
        <span className="youprompt-dot" aria-hidden />
        <span>
          <b>New to AI, or a little wary of it?</b> Answer five questions and we&rsquo;ll lay out a path that fits you.
        </span>
        <span className="youprompt-go">Start →</span>
      </Link>
    );
  return (
    <Link href="/you" className="youprompt known" style={{ "--th": state.hue } as React.CSSProperties}>
      <span className="youprompt-dot" aria-hidden />
      <span>
        <b>{state.name}.</b> Your journeys and next step are waiting.
      </span>
      <span className="youprompt-go">Your journeys →</span>
    </Link>
  );
}
