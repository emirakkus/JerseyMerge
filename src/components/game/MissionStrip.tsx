"use client";

import type { MissionView } from "@/lib/game/missions";
import { GAME_UI } from "@/lib/i18n";

interface MissionStripProps {
  missions: MissionView[];
}

/** Per-match mission chips (larger text, comfortable tap-free display). */
export function MissionStrip({ missions }: MissionStripProps) {
  return (
    <div className="match-missions" aria-label={GAME_UI.missionsLabel}>
      {missions.map((m) => {
        const prog = Math.min(m.progress, m.target);
        return (
          <div
            key={m.id}
            title={GAME_UI.missionTooltip(m.title, m.reward)}
            className={`match-mission${m.done ? " is-done" : ""}`}
          >
            <div className="match-mission-head">
              <span className="match-mission-title">{m.title}</span>
              <span className="match-mission-count" aria-label={GAME_UI.missionProgress(m.title, prog, m.target)}>{m.done ? "✓" : `${prog}/${m.target}`}</span>
            </div>
            <div className="match-mission-foot">
              <div className="match-mission-track" role="progressbar" aria-label={GAME_UI.missionProgress(m.title, prog, m.target)} aria-valuemin={0} aria-valuemax={m.target} aria-valuenow={prog}>
                <div className="match-mission-fill" style={{ width: `${(prog / m.target) * 100}%` }} />
              </div>
              <span className="match-mission-reward">{GAME_UI.missionReward(m.reward)}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
