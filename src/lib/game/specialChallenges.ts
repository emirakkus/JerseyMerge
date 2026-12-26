import { GAME_UI } from "@/lib/i18n";

export interface SpecialGoal {
  id: number;
  title: string;
  drops: number;
  value?: number;
  combo?: number;
}

export const SPECIAL_GOALS: readonly SpecialGoal[] = [
  { id: 0, title: GAME_UI.special.goals[0], drops: 10, value: 32 },
  { id: 1, title: GAME_UI.special.goals[1], drops: 15, combo: 3 },
  { id: 2, title: GAME_UI.special.goals[2], drops: 20, value: 64 },
];

export class SpecialRun {
  drops = 0;
  completed = false;
  lastDropAt: number | null = null;
  constructor(readonly goal: SpecialGoal) {}
  drop(time: number): void {
    this.drops += 1;
    this.lastDropAt = time;
  }
  merge(value: number, combo: number): void {
    if ((this.goal.value !== undefined && value >= this.goal.value) ||
        (this.goal.combo !== undefined && combo >= this.goal.combo)) this.completed = true;
  }
  shouldEnd(time: number): boolean {
    return this.completed || (this.drops >= this.goal.drops && this.lastDropAt !== null && time - this.lastDropAt >= 3000);
  }
}
