import { AfterViewChecked, Component, ElementRef, QueryList, ViewChild, ViewChildren } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BrandingFooter } from '../../shared/branding-footer/branding-footer';

type Team = 'left' | 'right';
type TeamSelection = Team | null;
type RoundPoints = 2 | 3 | 4 | 5 | 6;
type ScoreValue = -2 | RoundPoints;
type WattenModal = 'max' | 'reset' | null;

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

interface ScoreStroke {
  path: string;
  offset: number;
  delayMs: number;
}

@Component({
  selector: 'app-watten',
  imports: [RouterLink, FormsModule, BrandingFooter],
  templateUrl: './watten.html',
  styleUrl: './watten.scss',
})
export class Watten implements AfterViewChecked {
  readonly strokeSlots = [1, 2, 3, 4, 5, 6];
  readonly teamSides: Team[] = ['left', 'right'];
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
  isNamingTeams = false;
  nameError = false;

  @ViewChild('roundList') private roundList!: ElementRef<HTMLElement>;
  @ViewChildren('nameInput') private nameInputElements!: QueryList<ElementRef<HTMLInputElement>>;

  private readonly storageKey = 'watten_game';
  private scrollToLatestRound = false;
  private previousNamingState: boolean | null = null;
  private focusedNameInput: HTMLInputElement | null = null;
  private readonly numberStrokes: Record<string, readonly string[]> = {
    '-': ['M 5 16 C 9 15 14 16 19 15'],
    '0': ['M 17 4 C 11 1 5 5 4 13 C 2 22 6 29 12 29 C 19 29 22 21 20 12 C 19 8 18 5 17 4'],
    '1': ['M 7 9 C 10 7 13 4 16 3 L 16 29', 'M 10 29 C 13 28 18 29 21 29'],
    '2': ['M 5 8 C 7 2 17 2 20 7 C 24 13 17 17 12 21 C 9 24 6 26 4 29 L 21 29'],
    '3': ['M 5 5 C 11 2 19 3 19 9 C 19 13 15 15 10 16 C 16 15 21 18 20 24 C 18 31 8 31 4 26'],
    '4': ['M 17 29 L 17 3 L 3 19', 'M 3 19 L 22 19'],
    '5': ['M 20 4 L 6 4 L 5 14', 'M 5 14 C 10 11 18 12 20 18 C 23 26 15 31 8 28 C 6 27 4 26 3 24'],
    '6': ['M 19 4 C 11 4 5 10 4 19 C 3 27 9 31 16 28 C 23 25 21 16 14 15 C 9 14 5 17 4 21'],
    '7': ['M 4 4 L 21 4', 'M 21 4 L 9 29'],
    '8': [
      'M 12 15 C 7 15 5 12 5 8 C 5 1 19 1 19 8 C 19 12 16 15 12 15',
      'M 12 15 C 6 15 3 19 4 24 C 5 32 19 32 20 24 C 21 19 17 15 12 15'
    ],
    '9': [
      'M 17 16 C 13 19 6 17 5 12 C 3 5 9 1 15 4 C 21 7 21 15 18 21',
      'M 18 21 L 10 29'
    ],
  };
  private nextRoundId = 1;

  constructor() {
    this.load();
    this.scrollToLatestRound = true;
  }

  ngAfterViewChecked(): void {
    if (this.isNamingTeams !== this.previousNamingState) {
      this.previousNamingState = this.isNamingTeams;
      this.focusedNameInput?.blur();
      this.focusedNameInput = null;
      if (this.isNamingTeams) {
        this.focusedNameInput = this.nameInputElements.first?.nativeElement ?? null;
        this.focusedNameInput?.focus();
      }
    }
    if (!this.scrollToLatestRound || !this.roundList) return;
    this.scrollToLatestRound = false;
    this.roundList.nativeElement.scrollTop = this.roundList.nativeElement.scrollHeight;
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
    if (this.isNamingTeams) return;
    if (this.selectedTeam !== null || this.selectedStrokes > 0) {
      this.selectedTeam = null;
      this.selectedStrokes = 0;
      return;
    }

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

  scoreWidth(value: number): number {
    return String(value).length * 24;
  }

  scoreStrokes(value: number): ScoreStroke[] {
    return Array.from(String(value)).flatMap((character, digitIndex) => {
      const paths = this.numberStrokes[character];
      if (!paths) throw new Error(`Unsupported score character: ${character}`);
      return paths.map((path, strokeIndex) => ({
        path,
        offset: digitIndex * 24,
        delayMs: (digitIndex * 2 + strokeIndex) * 120
      }));
    });
  }

  tapField(team: Team): void {
    if (this.winnerMessage) return;
    this.scrollToLatestRound = true;
    if (this.selectedTeam !== team) {
      this.selectedTeam = team;
      this.selectedStrokes = 2;
      return;
    }
    this.selectedStrokes = Math.min(this.selectedStrokes + 1, 6);
  }

  tapScoreboard(event: MouseEvent): void {
    const scoreboard = event.currentTarget;
    if (!(scoreboard instanceof HTMLElement)) return;
    const bounds = scoreboard.getBoundingClientRect();
    this.tapField(event.clientX < bounds.left + bounds.width / 2 ? 'left' : 'right');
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
    this.scrollToLatestRound = true;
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
    return Number.isInteger(value) && value >= 2 && value <= 6;
  }

  toggleFourPointRound(): void {
    if (this.winnerMessage) return;
    this.saveState();
    this.roundForFour = !this.roundForFour;
    this.save();
  }

  toggleNames(): void {
    if (this.isNamingTeams) {
      this.saveNames();
      return;
    }
    this.nameInputs = {
      left: this.teamNames.left === 'Team 1' ? '' : this.teamNames.left,
      right: this.teamNames.right === 'Team 2' ? '' : this.teamNames.right
    };
    this.nameError = false;
    this.isNamingTeams = true;
  }

  saveNames(): void {
    const useDefaultNames = !this.nameInputs.left.trim()
      && !this.nameInputs.right.trim()
      && this.teamNames.left === 'Team 1'
      && this.teamNames.right === 'Team 2';
    const left = this.nameInputs.left.trim() || (useDefaultNames ? 'Team 1' : '');
    const right = this.nameInputs.right.trim() || (useDefaultNames ? 'Team 2' : '');
    if (!left || !right) {
      this.nameError = true;
      return;
    }
    this.teamNames = { left, right };
    this.nameInputs = { ...this.teamNames };
    this.isNamingTeams = false;
    this.scrollToLatestRound = true;
    this.nameError = false;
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
    this.isNamingTeams = false;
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
