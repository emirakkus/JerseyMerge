"use client";

import type { ScoreEntry } from "@/lib/game/scoring";
import { formatTime } from "@/lib/game/format";
import { BADGES } from "@/lib/game/badges";
import { ACHIEVEMENTS } from "@/lib/data/achievements";
import type { DailyResultInfo } from "@/lib/daily/types";
import { rankBadgeClass } from "./Leaderboard";
import { GAME_UI } from "@/lib/i18n";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { createChallengeCode, type FriendChallenge } from "@/lib/game/friendChallenge";
import { renderMatchCard } from "@/lib/game/matchCard";
import type { SpecialGoal } from "@/lib/game/specialChallenges";

interface GameOverModalProps {
  score: number;
  best: number;
  timeMs: number;
  fieldName: string;
  isNewBest: boolean;
  top: ScoreEntry[];
  newBadges: string[];
  newTrophies?: string[];
  daily?: DailyResultInfo | null;
  challenge?: FriendChallenge | null;
  challengeSeed: number;
  challengeMaxLevel: number;
  bestCombo: number;
  specialGoal?: SpecialGoal | null;
  specialSuccess?: boolean;
  onRetrySpecial: () => void;
  playerName: string;
  allowFriendChallenge: boolean;
  onPlayAgain: () => void;
  onRematch: (challenge: FriendChallenge) => void;
  onMenu: () => void;
}

function cheerLine(score: number): string {
  if (score >= 500) return GAME_UI.wonderfulGame;
  if (score >= 200) return GAME_UI.greatGame;
  if (score >= 50) return GAME_UI.niceKicks;
  return GAME_UI.keepPracticing;
}

const cardBackdropStyle: CSSProperties = {
  position: "fixed", inset: 0, zIndex: 50, display: "flex",
  alignItems: "center", justifyContent: "center",
  padding: "max(12px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right)) max(12px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left))",
  background: "rgba(5, 9, 25, .78)", boxSizing: "border-box",
};
const cardSheetStyle: CSSProperties = {
  position: "relative", inset: "auto", width: "min(100%, 440px)", maxWidth: "440px",
  maxHeight: "100%", minHeight: 0, boxSizing: "border-box", display: "flex",
  flexDirection: "column", alignItems: "stretch", justifyContent: "flex-start",
  gap: "12px", padding: "16px", overflowY: "auto", overscrollBehavior: "contain",
  border: "1px solid rgba(255,255,255,.18)", borderRadius: "22px",
  background: "linear-gradient(155deg, #172249, #291e53)", color: "#fff",
  boxShadow: "0 16px 48px rgba(0,0,0,.4)",
};
const cardButtonStyle: CSSProperties = {
  minHeight: 44, minWidth: 0, borderRadius: 12, padding: "8px 10px",
  border: "1px solid rgba(255,255,255,.18)", background: "rgba(255,255,255,.08)",
  color: "#f1f3ff", fontWeight: 800, cursor: "pointer",
};

export function GameOverModal({
  score,
  best,
  timeMs,
  fieldName,
  isNewBest,
  top,
  newBadges,
  newTrophies,
  daily,
  challenge,
  challengeSeed,
  challengeMaxLevel,
  bestCombo,
  specialGoal,
  specialSuccess,
  onRetrySpecial,
  playerName,
  allowFriendChallenge,
  onPlayAgain,
  onRematch,
  onMenu,
}: GameOverModalProps) {
  const [shareToast, setShareToast] = useState("");
  const [cardOpen, setCardOpen] = useState(false);
  const cardDialog = useRef<HTMLDivElement>(null);
  const cardTrigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!cardOpen) return;
    const dialog = cardDialog.current;
    dialog?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
    return () => cardTrigger.current?.focus();
  }, [cardOpen]);
  const [card, setCard] = useState<{ blob: Blob; url: string } | null>(null);
  useEffect(() => {
    if (!cardOpen) return;
    let cancelled = false;
    let url = "";
    renderMatchCard(score, challengeMaxLevel, bestCombo, timeMs, fieldName).then((blob) => {
      if (cancelled) return;
      url = URL.createObjectURL(blob);
      setCard({ blob, url });
    }).catch(() => { if (!cancelled) setShareToast(GAME_UI.matchCard.error); });
    return () => { cancelled = true; if (url) URL.revokeObjectURL(url); };
  }, [cardOpen, score, challengeMaxLevel, bestCombo, timeMs, fieldName]);
  const shareMatchCard = async (action: "share" | "download" | "copy") => {
    if (!card) return;
    try {
      const file = new File([card.blob], "jersey-merge.png", { type: "image/png" });
      if (action === "copy") {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": card.blob })]);
        setShareToast(GAME_UI.matchCard.copied);
        return;
      }
      if (action === "share" && navigator.canShare?.({ files: [file] })) {
        try { await navigator.share({ files: [file], title: GAME_UI.matchCard.title }); return; }
        catch (error) { if (error instanceof DOMException && error.name === "AbortError") return; }
      }
      const link = document.createElement("a");
      link.href = card.url;
      link.download = file.name;
      link.click();
      setShareToast(GAME_UI.matchCard.download);
    } catch {
      setShareToast(GAME_UI.matchCard.error);
    }
  };
  const shareOrCopy = async (title: string, text: string, copiedMessage: string): Promise<void> => {
    setShareToast("");
    if (navigator.share) {
      try {
        await navigator.share({ title, text });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setShareToast(copiedMessage);
    } catch {
      setShareToast(GAME_UI.shareError);
    }
    window.setTimeout(() => setShareToast(""), 2200);
  };
  const shareFriendChallenge = async () => {
    const code = createChallengeCode({
      seed: challengeSeed,
      score,
      maxLevel: challengeMaxLevel,
      name: playerName,
    });
    const url = new URL(window.location.href);
    url.search = "";
    url.searchParams.set("c", code);
    const link = url.toString();
    const text = GAME_UI.friendChallenge.shareText(score, link);
    await shareOrCopy(GAME_UI.friendChallenge.button, text, GAME_UI.friendChallenge.copied);
  };
  const shareDaily = async () => {
    if (!daily) return;
    const dayNo = daily.dayKey.replaceAll("-", "");
    const highest = daily.maxValue ?? 2;
    const chainValues = [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048];
    const chain = chainValues.filter((v) => v <= highest).map(() => "👕").join("");
    const card = GAME_UI.shareCard(dayNo, score, highest, daily.streak ?? 0, chain, window.location.origin);
    await shareOrCopy(GAME_UI.dailyChallenge, card, GAME_UI.copied);
  };
  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#0B1229]/80 p-4 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={GAME_UI.gameOver}
        className="w-full max-w-[330px] overflow-y-auto rounded-3xl bg-[#16204A] p-5 text-center text-white shadow-2xl ring-4 ring-[#FFC93C] max-h-[92%]"
      >
        {cardOpen && createPortal(<div className="match-card-backdrop" style={cardBackdropStyle} onClick={(e) => {
          if (e.target === e.currentTarget) { setCardOpen(false); setCard(null); setShareToast(""); }
        }}><div ref={cardDialog} className="match-card-sheet" style={cardSheetStyle} role="dialog" aria-modal="true" aria-label={GAME_UI.matchCard.preview}
          onKeyDown={(e) => {
            if (e.key === "Escape") { e.stopPropagation(); setCardOpen(false); setCard(null); setShareToast(""); }
            if (e.key === "Tab" && cardDialog.current) {
              const buttons = cardDialog.current.querySelectorAll<HTMLButtonElement>("button:not(:disabled)");
              if (e.shiftKey && document.activeElement === buttons[0]) { e.preventDefault(); buttons[buttons.length - 1]?.focus(); }
              else if (!e.shiftKey && document.activeElement === buttons[buttons.length - 1]) { e.preventDefault(); buttons[0]?.focus(); }
            }
          }}>
          <div className="match-card-heading" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>{GAME_UI.matchCard.preview}</h2>
            <button type="button" className="match-card-close" style={{ ...cardButtonStyle, width: 44, flexShrink: 0, padding: 0, fontSize: 24 }} aria-label={GAME_UI.cancel} onClick={() => { setCardOpen(false); setCard(null); setShareToast(""); }}>×</button>
          </div>
          {card && <img src={card.url} alt={GAME_UI.matchCard.alt} style={{ display: "block", width: "100%", maxWidth: "100%", height: "auto", maxHeight: "42dvh", objectFit: "contain", borderRadius: 12 }} />}
          <button type="button" className="match-card-primary" style={{ ...cardButtonStyle, background: "#ffc93c", color: "#0f1b3d" }} disabled={!card} onClick={() => void shareMatchCard("share")}>{GAME_UI.share}</button>
          <div className="match-card-actions" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(130px, 100%), 1fr))", gap: 8 }}>
            <button type="button" style={cardButtonStyle} disabled={!card} onClick={() => void shareMatchCard("download")}>{GAME_UI.matchCard.downloadAction}</button>
            {typeof ClipboardItem !== "undefined" && typeof navigator.clipboard?.write === "function" &&
              <button type="button" style={cardButtonStyle} disabled={!card} onClick={() => void shareMatchCard("copy")}>{GAME_UI.matchCard.copy}</button>}
          </div>
          <button type="button" className="match-card-replay" style={{ ...cardButtonStyle, background: "transparent", borderColor: "transparent" }} onClick={onPlayAgain}>{GAME_UI.playAgain}</button>
          <p className="match-card-status" role="status">{shareToast}</p>
        </div></div>, document.body)}
        <p className="m-0 text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#FF7A7D]">{GAME_UI.gameOver}</p>
        <h2 className="m-0 mt-1 font-display text-[26px] leading-tight tracking-tight text-white">
          {specialGoal ? (specialSuccess ? GAME_UI.special.success : GAME_UI.special.failed) : challenge ? (score > challenge.score ? GAME_UI.friendChallenge.won : GAME_UI.friendChallenge.lost) : cheerLine(score)}
        </h2>
        {specialGoal && <p className="m-0 mt-2 text-sm font-bold text-[#D8DDF2]">{GAME_UI.special.result(specialGoal.title)}</p>}

        {challenge && (
          <p className="m-0 mt-2 text-sm font-bold text-[#E3E7F5]">
            {GAME_UI.friendChallenge.difference(Math.abs(score - challenge.score))} · {GAME_UI.friendChallenge.target(challenge.score)}
          </p>
        )}

        {!challenge && isNewBest && (
          <p className="mx-auto mt-3 w-fit rounded-full bg-[#FFC93C]/15 px-3 py-1 text-xs font-extrabold uppercase tracking-[0.14em] text-[#FFC93C] ring-1 ring-[#FFC93C]/40">
            {GAME_UI.newRecord}
          </p>
        )}

        <div className="mt-4 grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-white/5 px-2 py-3 ring-1 ring-white/10">
            <p className="m-0 text-[11.5px] font-extrabold uppercase tracking-[0.08em] text-[#FFC93C]">Skor</p>
            <p className="m-0 mt-1 font-display text-[24px] tabular-nums text-[#FFC93C]">
              {score.toLocaleString()}
            </p>
          </div>
          <div className="rounded-2xl bg-white/5 px-2 py-3 ring-1 ring-white/10">
            <p className="m-0 text-[11.5px] font-extrabold uppercase tracking-[0.08em] text-white/70">{GAME_UI.duration}</p>
            <p className="m-0 mt-1 font-display text-[24px] tabular-nums text-white">{formatTime(timeMs)}</p>
          </div>
          <div className="rounded-2xl bg-white/5 px-2 py-3 ring-1 ring-white/10">
            <p className="m-0 text-[11.5px] font-extrabold uppercase tracking-[0.08em] text-[#2EC4B6]">Rekor</p>
            <p className="m-0 mt-1 font-display text-[24px] tabular-nums text-[#2EC4B6]">
              {best.toLocaleString()}
            </p>
          </div>
        </div>

        {daily && (
          <div className="mt-3 rounded-2xl bg-[#2EC4B6]/10 px-4 py-3 ring-1 ring-[#2EC4B6]/30">
            <p className="m-0 text-left text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#2EC4B6]">
              {GAME_UI.dailyChallenge} · {new Date(`${daily.dayKey}T00:00:00Z`).toLocaleDateString("tr-TR", { day: "numeric", month: "long", timeZone: "UTC" })}
            </p>
            {daily.isGuest ? (
              <p className="m-0 mt-1 text-[13px] font-semibold leading-snug text-[#C7CCEA]">
                {GAME_UI.guestRun}
              </p>
            ) : daily.error ? (
              <p className="m-0 mt-1 text-[13px] font-semibold leading-snug text-[#C7CCEA]">
                {GAME_UI.submitError}
              </p>
            ) : (
              <div className="mt-1 flex items-center justify-between">
                <span className="text-[13px] font-bold text-[#C7CCEA]">{GAME_UI.dailyRank}</span>
                <span className="font-display text-lg text-white">
                  #{daily.rank} · {GAME_UI.best} {daily.best?.toLocaleString("tr-TR")}
                </span>
              </div>
            )}
            <button type="button" onClick={shareDaily} className="mt-3 min-h-11 w-full rounded-xl bg-[#2EC4B6]/20 px-3 py-2 text-sm font-extrabold text-[#2EC4B6] ring-1 ring-[#2EC4B6]/40">{GAME_UI.share}</button>
            {shareToast && <p role="status" className="m-0 mt-2 text-xs text-white/80">{shareToast}</p>}
          </div>
        )}

        {!challenge && newTrophies && newTrophies.length > 0 && (
          <div className="mt-3">
            <p className="m-0 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#FFC93C]">
              {GAME_UI.newTrophies}
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {newTrophies.map((id) => {
                const a = ACHIEVEMENTS.find((x) => x.id === id);
                if (!a) return null;
                return (
                  <span
                    key={id}
                    className="flex items-center gap-1 rounded-full bg-[#FFC93C]/15 px-2.5 py-1 text-[11px] font-extrabold text-[#FFC93C] ring-1 ring-[#FFC93C]/40"
                  >
                    <svg width="11" height="11" viewBox="0 0 16 16" aria-hidden="true">
                      <path
                        d="M4 2h8v2a4 4 0 0 1-8 0V2ZM4 3H1.5v.5A3.5 3.5 0 0 0 5 7m7-4h2.5v.5A3.5 3.5 0 0 1 11 7m-4.5 3.5h3V13h-3m-1 0h5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinejoin="round"
                      />
                    </svg>
                    {a.name}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {!challenge && newBadges.length > 0 && (
          <div className="mt-3">
            <p className="m-0 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#FFC93C]">
              {GAME_UI.newBadges}
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {newBadges.map((id) => {
                const b = BADGES.find((x) => x.id === id);
                if (!b) return null;
                return (
                  <span
                    key={id}
                    className="flex items-center gap-1 rounded-full bg-[#FFC93C]/15 px-2.5 py-1 text-[11px] font-extrabold text-[#FFC93C] ring-1 ring-[#FFC93C]/40"
                  >
                    <svg width="11" height="11" viewBox="0 0 16 16" aria-hidden="true">
                      <path
                        d="M8 1.5 9.9 6l4.6.3-3.5 3 1.1 4.5L8 11.2l-4.1 2.6 1.1-4.5-3.5-3L6.1 6z"
                        fill="currentColor"
                      />
                    </svg>
                    {b.name}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {!challenge && top.length > 0 && (
          <div className="mt-3 rounded-2xl bg-white/5 px-4 py-3 ring-1 ring-white/10">
            <p className="m-0 text-left text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#9FB0E8]">
              {GAME_UI.topScores}
            </p>
            <ol className="m-0 mt-1.5 list-none space-y-1.5">
              {top.slice(0, 5).map((entry, i) => (
                <li key={`${entry.at}-${i}`} className="flex items-center gap-2 text-[14px]">
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[10px] font-extrabold ${rankBadgeClass(i)}`}
                  >
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-left font-bold text-white">{entry.name}</span>
                  <span className="text-[11.5px] font-semibold tabular-nums text-[#9FB0E8]">
                    {entry.timeMs > 0 ? formatTime(entry.timeMs) : ""}
                  </span>
                  <span
                    className={`w-16 text-right font-extrabold tabular-nums ${
                      i === 0 && isNewBest ? "text-[#FFC93C]" : "text-white"
                    }`}
                  >
                    {entry.score.toLocaleString()}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2">
          {specialGoal ? (
            <button type="button" onClick={onRetrySpecial} className="min-h-[56px] rounded-2xl bg-[#FFC93C] px-5 py-3 font-display text-[#0F1B3D]">{GAME_UI.playAgain}</button>
          ) : challenge ? (
            <>
              <button type="button" onClick={() => onRematch(challenge)} className="min-h-[56px] rounded-2xl bg-[#FFC93C] px-5 py-3 font-display tracking-wide text-[#0F1B3D] shadow-[0_4px_0_#D9A406] transition hover:bg-[#FFD76A] active:translate-y-[2px]">
                {GAME_UI.friendChallenge.rematch}
              </button>
              <button type="button" onClick={shareFriendChallenge} className="min-h-[48px] rounded-2xl bg-[#2EC4B6]/15 px-5 py-2.5 text-[14px] font-extrabold text-[#67e4d5] ring-1 ring-[#2EC4B6]/40">
                {GAME_UI.friendChallenge.challengeOthers}
              </button>
            </>
          ) : allowFriendChallenge ? (
            <>
              <button type="button" onClick={shareFriendChallenge} className="min-h-[48px] rounded-2xl bg-[#2EC4B6]/15 px-5 py-2.5 text-[14px] font-extrabold text-[#67e4d5] ring-1 ring-[#2EC4B6]/40">
                {GAME_UI.friendChallenge.button}
              </button>
              <button
                type="button"
                onClick={onPlayAgain}
                autoFocus
                className="min-h-[56px] rounded-2xl bg-[#FFC93C] px-5 py-3 font-display tracking-wide text-[#0F1B3D] shadow-[0_4px_0_#D9A406] transition hover:bg-[#FFD76A] active:translate-y-[2px] active:shadow-[0_2px_0_#D9A406]"
              >
                {GAME_UI.playAgain}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onPlayAgain}
              autoFocus
              className="min-h-[56px] rounded-2xl bg-[#FFC93C] px-5 py-3 font-display tracking-wide text-[#0F1B3D] shadow-[0_4px_0_#D9A406] transition hover:bg-[#FFD76A] active:translate-y-[2px] active:shadow-[0_2px_0_#D9A406]"
            >
              {GAME_UI.playAgain}
            </button>
          )}
          <button ref={cardTrigger} type="button" onClick={() => { setShareToast(""); setCardOpen(true); }} className="min-h-[48px] rounded-2xl bg-[#2EC4B6]/15 px-5 py-2.5 text-sm font-extrabold text-[#67e4d5] ring-1 ring-[#2EC4B6]/40">{GAME_UI.matchCard.button}</button>
          <button
            type="button"
            onClick={onMenu}
            className="min-h-[48px] rounded-2xl px-5 py-2.5 text-[14px] font-extrabold text-[#C7CCEA] ring-1 ring-white/15 transition hover:bg-white/5 hover:text-white active:scale-[0.98]"
          >
            {GAME_UI.mainMenu}
          </button>
        </div>
        {shareToast && <p role="status" className="m-0 mt-2 text-xs text-white/85">{shareToast}</p>}
        <p className="m-0 mt-3 text-[12.5px] font-semibold text-[#9FB0E8]">
          {GAME_UI.restartTip}
        </p>
      </div>
    </div>
  );
}
