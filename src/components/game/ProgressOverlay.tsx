"use client";

import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { JerseySprite } from "./JerseySprite";
import { ACHIEVEMENTS } from "@/lib/data/achievements";
import { levelForXp } from "@/lib/progress/xp";
import { KIT_VALUES, type ProgressState } from "@/lib/progress/types";
import { SKINS, isSkinUnlocked, type SkinDef } from "@/lib/cosmetics";
import { FIELD_THEMES, resolveFieldTheme } from "@/lib/game/fieldThemes";
import { GAME_UI } from "@/lib/i18n";

interface ProgressOverlayProps {
  progress: ProgressState;
  onClose: () => void;
}

type Tab = "kits" | "skins" | "fields" | "trophies";
const TAB_ORDER: readonly Tab[] = ["kits", "skins", "fields", "trophies"];

/** Forma collection: player level/XP + kit collection + achievements. Responsive for
 * narrow and landscape phones (scrollable, dvh-capped). */
export function ProgressOverlay({ progress, onClose }: ProgressOverlayProps) {
  const [tab, setTab] = useState<Tab>("kits");
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const tabRefs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});
  const lvl = levelForXp(progress.xp);
  const unlockedKits = KIT_VALUES.filter((v) => progress.counters.maxValue >= v).length;
  const unlockedSkinCount = SKINS.filter((s) => isSkinUnlocked(s, { xp: progress.xp, maxScore: progress.counters.maxScore, level: lvl.level })).length;
  const unlockedFieldCount = FIELD_THEMES.filter((theme) => theme.unlockLevel <= lvl.level).length;
  const selectedFieldTheme = resolveFieldTheme(progress.fieldThemeId, lvl.level).id;
  const tabCounts: Record<Tab, string> = {
    kits: `${unlockedKits}/${KIT_VALUES.length}`,
    skins: `${unlockedSkinCount}/${SKINS.length}`,
    fields: `${unlockedFieldCount}/${FIELD_THEMES.length}`,
    trophies: `${progress.achievements.length}/${ACHIEVEMENTS.length}`,
  };

  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);
  useEffect(() => {
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeButtonRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>("button:not([disabled]):not([tabindex='-1']), [href], [tabindex]:not([tabindex='-1'])"))
        .filter((element) => element.getClientRects().length > 0);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && (document.activeElement === first || !dialogRef.current.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !dialogRef.current.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (previousFocusRef.current?.isConnected) previousFocusRef.current.focus();
    };
  }, []);

  const handleTabKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    const current = TAB_ORDER.indexOf(tab);
    const next = event.key === "ArrowRight" ? (current + 1) % TAB_ORDER.length
      : event.key === "ArrowLeft" ? (current + TAB_ORDER.length - 1) % TAB_ORDER.length
        : event.key === "Home" ? 0
          : event.key === "End" ? TAB_ORDER.length - 1
            : -1;
    if (next < 0) return;
    event.preventDefault();
    const nextTab = TAB_ORDER[next];
    setTab(nextTab);
    tabRefs.current[nextTab]?.focus();
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0B1229]/80 p-3 backdrop-blur-[2px] sm:p-4" onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="club-dialog-title"
        className="flex max-h-[88dvh] w-full max-w-[420px] flex-col overflow-hidden rounded-3xl bg-[#131B40] text-white shadow-2xl ring-1 ring-white/10"
      >
        <h2 id="club-dialog-title" className="sr-only">{GAME_UI.progress.title}</h2>
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
          <span className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-2xl bg-[#FFC93C] text-[#0F1B3D]">
            <span className="text-[8px] font-extrabold uppercase tracking-widest text-[#654C00]">{GAME_UI.progress.level}</span>
            <span className="font-display text-lg leading-none">{lvl.level}</span>
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="truncate text-[14px] font-extrabold text-white">
                {progress.xp.toLocaleString()} XP
              </span>
              <span className="shrink-0 text-[12px] font-bold text-[#9FB0E8]">
                {lvl.needed > 0 ? GAME_UI.progress.xpToNext(lvl.needed) : GAME_UI.progress.maxLevel}
              </span>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#FFC93C] to-[#2EC4B6] transition-all duration-500"
                style={{ width: `${Math.round(lvl.pct * 100)}%` }}
              />
            </div>
          </div>
          <button
            type="button"
            ref={closeButtonRef}
            onClick={onClose}
            aria-label={GAME_UI.progress.close}
            title={GAME_UI.progress.close}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20 active:scale-95"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
              <path d="m2 2 10 10M12 2 2 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1 px-3 pt-3" role="tablist" aria-label={GAME_UI.progress.tabList} onKeyDown={handleTabKeyDown}>
          {TAB_ORDER.map((id) => (
            <button
              key={id}
              ref={(element) => { tabRefs.current[id] = element; }}
              id={`club-tab-${id}`}
              type="button"
              role="tab"
              aria-selected={tab === id}
              aria-controls="club-panel"
              tabIndex={tab === id ? 0 : -1}
              onClick={() => setTab(id)}
              className={`min-h-[48px] min-w-0 rounded-xl px-1 py-2 text-[9.5px] font-extrabold uppercase tracking-wide transition min-[390px]:text-[10.5px] ${
                tab === id ? "bg-[#FFC93C] text-[#0F1B3D]" : "bg-white/5 text-[#C7CCEA] hover:text-white"
              }`}
            >
              <span className="block truncate">{GAME_UI.progress.tabs[id]}</span>
              <span className="block text-[9px] tabular-nums">{tabCounts[id]}</span>
            </button>
          ))}
        </div>

        <div id="club-panel" role="tabpanel" aria-labelledby={`club-tab-${tab}`} tabIndex={0} className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
          {tab === "kits" ? (
            <div>
              <div className="grid grid-cols-3 gap-2 min-[420px]:grid-cols-4">
                {KIT_VALUES.map((v) => {
                  const unlocked = progress.counters.maxValue >= v;
                  return (
                    <div
                      key={v}
                      className={`flex flex-col items-center gap-0.5 rounded-2xl p-2 ring-1 ${
                        unlocked ? "bg-[#1B2450] ring-[#FFC93C]/40" : "bg-[#0F1530] ring-white/5"
                      }`}
                    >
                      <div className="relative">
                        <JerseySprite
                          value={v}
                          size={54}
                          className={unlocked ? "" : "grayscale brightness-[0.4] opacity-60"}
                        />
                        {!unlocked && (
                          <span className="absolute -bottom-1 -right-1 rounded-full bg-[#131B40] p-1 text-[#9FB0E8] shadow">
                            <svg width="10" height="10" viewBox="0 0 16 16" aria-hidden="true">
                              <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
                              <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" fill="none" stroke="currentColor" strokeWidth="1.8" />
                            </svg>
                          </span>
                        )}
                      </div>
                      <span className={`text-[12.5px] font-extrabold ${unlocked ? "text-white" : "text-[#6B79AD]"}`}>
                        {v}
                      </span>
                      <span className={`text-[10.5px] font-bold leading-none ${unlocked ? "text-[#FFC93C]" : "text-[#4A5680]"}`}>
                        {unlocked ? GAME_UI.progress.unlocked : GAME_UI.progress.kitRequirement(v)}
                      </span>
                    </div>
                  );
                })}
              </div>
              <p className="m-0 mt-3 text-center text-[10px] font-semibold leading-snug text-[#9FB0E8]">
                {GAME_UI.progress.fictionalKits}
              </p>
            </div>
          ) : tab === "skins" ? (
            <div className="grid grid-cols-2 gap-2">
              {SKINS.map((skin) => {
                const unlocked = isSkinUnlocked(skin, {
                  xp: progress.xp,
                  maxScore: progress.counters.maxScore,
                  level: lvl.level,
                });
                return (
                  <div
                    key={skin.id}
                    className={`flex items-center gap-2 rounded-2xl p-2.5 ring-1 ${
                      unlocked ? "bg-[#1B2450] ring-[#FFC93C]/40" : "bg-[#0F1530] ring-white/5 opacity-60"
                    }`}
                  >
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#0F1B3D]">
                      <JerseySprite value={2} size={48} className={unlocked ? "" : "grayscale brightness-[0.4]"} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className={`m-0 text-[12.5px] font-extrabold ${unlocked ? "text-white" : "text-[#8B97C9]"}`}>
                        {skin.name}
                      </p>
                      <p className="m-0 text-[10.5px] font-semibold leading-snug text-[#9FB0E8]">
                        {skin.description}
                      </p>
                      <p className="m-0 mt-0.5 text-[10px] font-bold text-[#6B79AD]">
                        {skin.rule === "default"
                          ? GAME_UI.progress.unlocked
                          : skin.rule === "score"
                            ? GAME_UI.progress.scoreRequirement(skin.threshold)
                            : GAME_UI.progress.levelRequirement(skin.threshold)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : tab === "fields" ? (
            <div>
              <p className="m-0 mb-3 text-[12px] font-semibold leading-snug text-[#C7CCEA]">{GAME_UI.progress.fieldDescription}</p>
              <div className="grid grid-cols-2 gap-2">
                {FIELD_THEMES.map((theme) => {
                  const unlocked = theme.unlockLevel <= lvl.level;
                  const selected = selectedFieldTheme === theme.id;
                  return (
                    <div
                      key={theme.id}
                      aria-label={`${theme.name} · ${selected ? GAME_UI.progress.selected : unlocked ? GAME_UI.progress.unlocked : GAME_UI.fieldThemes.locked(theme.unlockLevel)}`}
                      className={`min-w-0 rounded-xl border p-2 ${selected ? "border-[#FFC93C] bg-[#FFC93C]/10" : unlocked ? "border-white/15 bg-white/5" : "border-white/10 bg-[#0F1530]"}`}
                    >
                      <div className={`field-theme-preview relative h-12 w-full overflow-hidden rounded-lg ${unlocked ? "" : "grayscale opacity-60"}`} style={{ background: theme.preview }} aria-hidden="true">
                        <span className="field-theme-preview-lines" />
                      </div>
                      <div className="mt-1.5 flex min-w-0 items-center justify-between gap-1">
                        <span className="truncate text-[12px] font-extrabold text-white">{theme.name}</span>
                        {selected && <span className="shrink-0 text-[9px] font-extrabold text-[#FFC93C]">{GAME_UI.progress.selected}</span>}
                      </div>
                      <p className="m-0 mt-0.5 text-[10px] font-bold text-[#C7CCEA]">
                        {unlocked ? GAME_UI.progress.unlocked : GAME_UI.fieldThemes.locked(theme.unlockLevel)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <ul className="m-0 list-none space-y-2">
              {ACHIEVEMENTS.map((a) => {
                const has = progress.achievements.includes(a.id);
                return (
                  <li
                    key={a.id}
                    className={`flex items-center gap-3 rounded-2xl p-2.5 ring-1 ${
                      has ? "bg-[#FFC93C]/10 ring-[#FFC93C]/40" : "bg-[#0F1530] ring-white/5"
                    }`}
                  >
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                        has ? "bg-[#FFC93C] text-[#0F1B3D]" : "bg-white/5 text-[#6B79AD]"
                      }`}
                    >
                      {has ? (
                        <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true">
                          <path
                            d="M4 2h8v2a4 4 0 0 1-8 0V2ZM4 3H1.5v.5A3.5 3.5 0 0 0 5 7m7-4h2.5v.5A3.5 3.5 0 0 1 11 7m-4.5 3.5h3V13h-3m-1 0h5"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinejoin="round"
                          />
                        </svg>
                      ) : (
                        <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
                          <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
                          <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" fill="none" stroke="currentColor" strokeWidth="1.8" />
                        </svg>
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className={`m-0 text-[13px] font-extrabold ${has ? "text-white" : "text-[#8B97C9]"}`}>
                        {a.name}
                      </p>
                      <p className="m-0 text-[12px] font-semibold leading-snug text-[#9FB0E8]">{a.description}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded-md px-1.5 py-0.5 text-[12px] font-extrabold tabular-nums ${
                        has ? "bg-[#FFC93C]/20 text-[#FFC93C]" : "bg-white/5 text-[#6B79AD]"
                      }`}
                    >
                      +{a.rewardXp} XP
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
