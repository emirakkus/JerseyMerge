"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";
import { GAME_UI } from "@/lib/i18n";
import { JerseySprite } from "./JerseySprite";

interface FirstRunGuideProps {
  step: 0 | 1;
  onContinue: () => void;
  onSkip: () => void;
  onLater: () => void;
}

export function FirstRunGuide({ step, onContinue, onSkip, onLater }: FirstRunGuideProps) {
  const primaryRef = useRef<HTMLButtonElement>(null);
  const skipRef = useRef<HTMLButtonElement>(null);
  const laterRef = useRef<HTMLButtonElement>(null);
  const copy = GAME_UI.firstRunGuide.steps[step];

  useEffect(() => {
    primaryRef.current?.focus();
  }, [step]);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>): void => {
    if (event.key === "Escape") {
      event.preventDefault();
      onLater();
      return;
    }
    if (event.key !== "Tab") return;

    const first = primaryRef.current;
    const last = laterRef.current;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    } else if (step === 0 && !event.shiftKey && document.activeElement === skipRef.current) {
      event.preventDefault();
      last?.focus();
    }
  };

  return (
    <div className="first-run-guide-backdrop">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="first-run-guide-title"
        aria-describedby="first-run-guide-body"
        className="first-run-guide"
        onKeyDown={onKeyDown}
      >
        <div className="first-run-guide-progress" aria-live="polite">
          <span>{GAME_UI.firstRunGuide.progress(step + 1)}</span>
          <span className="first-run-guide-track" aria-hidden="true">
            <span style={{ width: step === 0 ? "50%" : "100%" }} />
          </span>
        </div>
        <h2 id="first-run-guide-title">{copy.title}</h2>
        <div className="first-run-guide-visual" aria-hidden="true">
          {step === 0 ? (
            <>
              <JerseySprite value={2} size={54} />
              <svg width="28" height="28" viewBox="0 0 24 24">
                <path d="M12 3v15m-6-6 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <JerseySprite value={2} size={54} />
            </>
          ) : (
            <>
              <JerseySprite value={2} size={48} />
              <span className="first-run-guide-operator">+</span>
              <JerseySprite value={2} size={48} />
              <svg width="25" height="25" viewBox="0 0 24 24">
                <path d="M4 12h15m-6-6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <JerseySprite value={4} size={54} />
            </>
          )}
        </div>
        <p id="first-run-guide-body">{copy.body}</p>
        {step === 1 && <p>{GAME_UI.powerupHint}</p>}
        <div className="first-run-guide-actions">
          <button ref={primaryRef} type="button" onClick={onContinue} className="first-run-guide-primary">
            {step === 0 ? GAME_UI.firstRunGuide.continue : GAME_UI.firstRunGuide.start}
          </button>
          {step === 0 && (
            <button ref={skipRef} type="button" onClick={onSkip} className="first-run-guide-secondary">
              {GAME_UI.firstRunGuide.skip}
            </button>
          )}
          <button ref={laterRef} type="button" onClick={onLater} className="first-run-guide-later">
            {GAME_UI.firstRunGuide.later}
          </button>
        </div>
      </section>
    </div>
  );
}
