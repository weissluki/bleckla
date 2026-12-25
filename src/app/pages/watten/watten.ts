import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BrandingFooter } from '../../shared/branding-footer/branding-footer';

type Team = 'left' | 'right';
type TeamSelection = Team | null;
type RoundPoints = 1 | 2 | 3 | 4 | 5 | 6;
type ScoreValue = -2 | RoundPoints;
type WattenModal = 'max' | 'names' | 'reset' | null;

interface WattenRound {
  id: number;
  left: ScoreValue | null;
  right: ScoreValue | null;
  animate: boolean;
}

interface WattenSnapshot {
  rounds: WattenRound[];
  roundForFour: boolean;
}

interface StoredWattenRound {
  id?: number;
  left: ScoreValue | null;
  right: ScoreValue | null;
}

@Component({
  selector: 'app-watten',
  imports: [RouterLink, FormsModule, BrandingFooter],
  templateUrl: './watten.html',
  styleUrl: './watten.scss',
})
export class Watten {
  readonly strokeSlots = [1, 2, 3, 4, 5, 6];
  readonly scoreButtons: RoundPoints[] = [2, 3, 4, 5, 6];
  readonly maxPointOptions = [11, 15, 18, 21];
  rounds: WattenRound[] = [];
  historyStack: WattenSnapshot[] = [];
  teamNames: Record<Team, string> = { left: 'Team 1', right: 'Team 2' };
  nameInputs: Record<Team, string> = { left: 'Team 1', right: 'Team 2' };
  maxPoints = 18;
  roundForFour = false;
  selectedTeam: TeamSelection = null;
  selectedStrokes = 0;
  totalAnimations: Record<Team, boolean> = { left: false, right: false };
  winnerMessage = '';
  modal: WattenModal = null;
  nameError = false;

  private readonly storageKey = 'watten_game';
  private nextRoundId = 1;

  constructor() {
    this.load();
  }

  private load(): void {
    const savedGame = localStorage.getItem(this.storageKey);
    if (!savedGame) return;

    const game = JSON.parse(savedGame) as {
      rounds?: StoredWattenRound[];
      historyStack?: Array<{ rounds: StoredWattenRound[]; roundForFour: boolean }>;
      teamNames?: Record<Team, string>;
      maxPoints?: number;
      roundForFour?: boolean;
      nextRoundId?: number;
    };
    this.rounds = this.restoreRounds(game.rounds ?? []);
    this.historyStack = (game.historyStack ?? []).map(snapshot => ({
      rounds: this.restoreRounds(snapshot.rounds),
      roundForFour: snapshot.roundForFour
    }));
    const savedNames = game.teamNames ?? this.teamNames;
    this.teamNames = {
      left: savedNames.left === 'Spieler 1' ? 'Team 1' : savedNames.left,
      right: savedNames.right === 'Spieler 2' ? 'Team 2' : savedNames.right
    };
    this.nameInputs = { ...this.teamNames };
    const savedMaxPoints = game.maxPoints ?? 18;
    this.maxPoints = this.maxPointOptions.includes(savedMaxPoints) ? savedMaxPoints : 18;
    this.roundForFour = game.roundForFour ?? false;
    this.nextRoundId = Math.max(game.nextRoundId ?? 1, ...this.rounds.map(round => round.id + 1));
    this.checkWinner();
  }

  private restoreRounds(rounds: StoredWattenRound[]): WattenRound[] {
    return rounds.map((round, index) => ({
      id: round.id ?? index + 1,
      left: round.left,
      right: round.right,
      animate: false
    }));
  }

  private save(): void {
    localStorage.setItem(this.storageKey, JSON.stringify({
      rounds: this.rounds.map(({ id, left, right }) => ({ id, left, right })),
      historyStack: this.historyStack,
      teamNames: this.teamNames,
      maxPoints: this.maxPoints,
      roundForFour: this.roundForFour,
      nextRoundId: this.nextRoundId
    }));
  }

  private saveState(): void {
    this.historyStack.push({
      rounds: this.rounds.map(round => ({ ...round, animate: false })),
      roundForFour: this.roundForFour
    });
  }

  undo(): void {
    const previous = this.historyStack.pop();
    if (!previous) return;
    this.rounds = previous.rounds.map(round => ({ ...round, animate: false }));
    this.roundForFour = previous.roundForFour;
    this.selectedTeam = null;
    this.selectedStrokes = 0;
    this.totalAnimations = { left: false, right: false };
    this.checkWinner();
    this.save();
  }

  score(team: Team): number {
    return this.rounds.reduce((total, round) => total + (round[team] ?? 0), 0);
  }

  tapField(team: Team): void {
    if (this.winnerMessage) return;
    if (this.selectedTeam !== team) {
      this.selectedTeam = team;
      this.selectedStrokes = 1;
      return;
    }
    this.selectedStrokes = Math.min(this.selectedStrokes + 1, 6);
  }

  confirmSelection(): void {
    if (!this.selectedTeam || !this.isRoundPoints(this.selectedStrokes) || this.winnerMessage) return;
    this.recordPoints(this.selectedTeam, this.selectedStrokes);
  }

  recordPenalty(team: Team): void {
    if (this.winnerMessage) return;
    this.selectedTeam = null;
    this.selectedStrokes = 0;
    this.recordPoints(team, -2);
  }

  recordScore(team: Team, value: RoundPoints): void {
    if (this.winnerMessage) return;
    this.selectedTeam = null;
    this.selectedStrokes = 0;
    this.recordPoints(team, value);
  }

  private recordPoints(team: Team, value: ScoreValue): void {
    this.saveState();
    this.rounds.push({
      id: this.nextRoundId++,
      left: team === 'left' ? value : null,
      right: team === 'right' ? value : null,
      animate: true
    });
    this.totalAnimations[team] = true;
    this.selectedTeam = null;
    this.selectedStrokes = 0;
    if (this.roundForFour && value === 4) this.roundForFour = false;
    this.checkWinner();
    this.save();
  }

  finishRoundAnimation(id: number): void {
    const round = this.rounds.find(item => item.id === id);
    if (round) round.animate = false;
  }

  finishTotalAnimation(team: Team): void {
    this.totalAnimations[team] = false;
  }

  private isRoundPoints(value: number): value is RoundPoints {
    return this.strokeSlots.includes(value);
  }

  toggleFourPointRound(): void {
    if (this.winnerMessage) return;
    this.saveState();
    this.roundForFour = !this.roundForFour;
    this.save();
  }

  openNames(): void {
    this.nameInputs = { ...this.teamNames };
    this.nameError = false;
    this.modal = 'names';
  }

  saveNames(): void {
    const left = this.nameInputs.left.trim();
    const right = this.nameInputs.right.trim();
    if (!left || !right) {
      this.nameError = true;
      return;
    }
    this.teamNames = { left, right };
    this.nameInputs = { ...this.teamNames };
    this.modal = null;
    this.checkWinner();
    this.save();
  }

  setMaxPoints(value: number): void {
    this.maxPoints = value;
    this.modal = null;
    this.checkWinner();
    this.save();
  }

  reset(): void {
    this.rounds = [];
    this.historyStack = [];
    this.roundForFour = false;
    this.selectedTeam = null;
    this.selectedStrokes = 0;
    this.totalAnimations = { left: false, right: false };
    this.winnerMessage = '';
    this.modal = null;
    this.save();
  }

  private checkWinner(): void {
    if (this.score('left') >= this.maxPoints) this.winnerMessage = `${this.teamNames.left} gewinnt!`;
    else if (this.score('right') >= this.maxPoints) this.winnerMessage = `${this.teamNames.right} gewinnt!`;
    else this.winnerMessage = '';
  }

  isStruck(team: Team): boolean {
    const points = this.score(team);
    return points < this.maxPoints && points >= this.maxPoints - 2;
  }
}
