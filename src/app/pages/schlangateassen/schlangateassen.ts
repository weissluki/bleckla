import { AfterViewChecked, Component, ElementRef, QueryList, ViewChildren } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BrandingFooter } from '../../shared/branding-footer/branding-footer';

type Team = 'left' | 'right';
type DirectType = 'gute' | 'schlechte';
type SchlangateassenModal = 'punkte' | 'direct' | 'max' | 'reset' | 'winner' | null;

interface TeamData {
  ticks100: number;
  ticks50: number;
  ticks20: number;
  restPoints: number;
}

interface TickMark {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  team: Team;
  thick: boolean;
  animate: boolean;
}

@Component({
  selector: 'app-schlangateassen',
  imports: [RouterLink, FormsModule, BrandingFooter],
  templateUrl: './schlangateassen.html',
  styleUrl: './schlangateassen.scss',
})
export class Schlangateassen implements AfterViewChecked {
  readonly minTargetPoints = 100;
  readonly maxTargetPoints = 5000;
  readonly targetPointPresets = [500, 750, 1000];
  maxPoints = 1000;
  selectedTeam: Team = 'left';
  targetFieldType: DirectType = 'gute';
  teamData: Record<Team, TeamData> = {
    left: { ticks100: 0, ticks50: 0, ticks20: 0, restPoints: 0 },
    right: { ticks100: 0, ticks50: 0, ticks20: 0, restPoints: 0 }
  };
  historyStack: Record<Team, TeamData>[] = [];
  tickMarks: TickMark[] = [];
  winnerMessage = '';
  modal: SchlangateassenModal = null;
  modalInput = '';
  directInput = '';
  maxInput = 1000;
  inputError = false;
  @ViewChildren('modalInput') private modalInputs!: QueryList<ElementRef<HTMLInputElement>>;

  private previousModal: SchlangateassenModal = null;
  private focusedModalInput: HTMLInputElement | null = null;

  constructor() {
    this.load();
  }

  ngAfterViewChecked(): void {
    if (this.modal === this.previousModal) return;
    this.previousModal = this.modal;
    this.focusedModalInput?.blur();
    this.focusedModalInput = null;
    if (this.modal === null) return;

    const activeInput = this.modalInputs.find(input =>
      input.nativeElement.closest('.modal-overlay')?.classList.contains('active') === true
    );
    this.focusedModalInput = activeInput?.nativeElement ?? null;
    this.focusedModalInput?.focus();
  }

  private load(): void {
    const savedData = localStorage.getItem('schlagnate_teamData');
    const savedMax = localStorage.getItem('schlagnate_maxPoints');
    const savedHistory = localStorage.getItem('schlagnate_historyStack');
    if (savedData) this.teamData = JSON.parse(savedData);
    if (savedMax !== null) {
      const parsedMax = Number(savedMax);
      if (Number.isInteger(parsedMax)) {
        this.maxPoints = Math.min(this.maxTargetPoints, Math.max(this.minTargetPoints, parsedMax));
      }
    }
    if (savedHistory) this.historyStack = JSON.parse(savedHistory);
    this.maxInput = this.maxPoints;
    this.calculate();
  }

  private save(): void {
    localStorage.setItem('schlagnate_teamData', JSON.stringify(this.teamData));
    localStorage.setItem('schlagnate_maxPoints', this.maxPoints.toString());
    localStorage.setItem('schlagnate_historyStack', JSON.stringify(this.historyStack));
  }

  private saveState(): void {
    this.historyStack.push(JSON.parse(JSON.stringify(this.teamData)));
  }

  undo(): void {
    if (!this.historyStack.length) return;
    this.teamData = this.historyStack.pop()!;
    this.calculate();
    this.save();
  }

  lineClick(team: Team, value: number): void {
    this.saveState();
    this.teamData[team][`ticks${value}` as 'ticks100' | 'ticks50' | 'ticks20']++;
    this.calculate(true);
    this.save();
  }

  private addPoints(team: Team, value: number): void {
    if (value <= 0) return;
    let remainder = value;
    const t100 = Math.floor(remainder / 100);
    remainder %= 100;
    const t50 = Math.floor(remainder / 50);
    remainder %= 50;
    const t20 = Math.floor(remainder / 20);
    remainder %= 20;
    this.teamData[team].ticks100 += t100;
    this.teamData[team].ticks50 += t50;
    this.teamData[team].ticks20 += t20;
    this.teamData[team].restPoints += remainder;
  }

  private splitOverflow(): void {
    (['left', 'right'] as Team[]).forEach(team => {
      if (this.teamData[team].restPoints >= 50) {
        const large = Math.floor(this.teamData[team].restPoints / 50) * 50;
        this.teamData[team].restPoints -= large;
        this.addPoints(team, large);
      }
      if (this.teamData[team].restPoints > 10) {
        while (this.teamData[team].restPoints > 10) {
          this.teamData[team].ticks20++;
          this.teamData[team].restPoints -= 20;
        }
      }
    });
  }

  total(team: Team): number {
    const d = this.teamData[team];
    return d.ticks100 * 100 + d.ticks50 * 50 + d.ticks20 * 20 + d.restPoints;
  }

  calculate(animateNewTicks = false): void {
    const previousTicks = new Map<string, TickMark>();
    this.tickMarks.forEach(tick => previousTicks.set(tick.id, tick));
    this.splitOverflow();
    this.tickMarks = [];
    (['left', 'right'] as Team[]).forEach(team => {
      const d = this.teamData[team];
      this.renderTicks(team, 60, d.ticks100, previousTicks, animateNewTicks);
      this.renderTicks(team, 190, d.ticks50, previousTicks, animateNewTicks, true);
      this.renderTicks(team, 320, d.ticks20, previousTicks, animateNewTicks);
    });
    this.checkWinner();
  }

  private renderTicks(team: Team, y: number, count: number, previousTicks: Map<string, TickMark>, animateNewTicks: boolean, pairAsCrosses = false): void {
    const startX = team === 'left' ? 205 : 255;
    const spacing = team === 'left' ? -9 : 9;
    const bundleSpacing = team === 'left' ? -48 : 48;
    for (let i = 0; i < count; i++) {
      const id = `${team}-${y}-${i}`;
      const previous = previousTicks.get(id);
      if (previous) {
        this.tickMarks.push(previous);
        continue;
      }
      if (pairAsCrosses) {
        const x = startX + Math.floor(i / 2) * (team === 'left' ? -26 : 26);
        const rising = i % 2 === 0;
        this.tickMarks.push({
          id,
          x1: x - 5,
          y1: rising ? y + 12 : y - 12,
          x2: x + 5,
          y2: rising ? y - 12 : y + 12,
          team,
          thick: false,
          animate: animateNewTicks
        });
        continue;
      }
      const bundle = Math.floor(i / 5);
      const index = i % 5;
      const baseX = startX + bundle * bundleSpacing;
      if (index < 4) {
        const x = baseX + index * spacing;
        const slant = (Math.random() - 0.5) * 2;
        this.tickMarks.push({ id, x1: x + slant, y1: y - 12, x2: x - spacing / 4, y2: y + 14, team, thick: false, animate: animateNewTicks });
      } else {
        const xStart = baseX - spacing * 0.5;
        const xEnd = baseX + 3 * spacing + spacing * 0.5;
        this.tickMarks.push({ id, x1: xEnd, y1: y - 8, x2: xStart, y2: y + 8, team, thick: true, animate: animateNewTicks });
      }
    }
  }

  openPoints(team: Team): void {
    this.selectedTeam = team;
    this.modalInput = '';
    this.inputError = false;
    this.modal = 'punkte';
  }

  submitPoints(): void {
    const value = parseInt(this.modalInput, 10);
    if (Number.isNaN(value) || !((value >= 0 && value <= 157) || value === 256)) {
      this.inputError = true;
      return;
    }
    this.saveState();
    this.teamData[this.selectedTeam].restPoints += value;
    if (value !== 256) {
      const opponent: Team = this.selectedTeam === 'left' ? 'right' : 'left';
      this.teamData[opponent].restPoints += 157 - value;
    }
    this.calculate(true);
    this.save();
    this.modal = null;
  }

  submitMatsch(): void {
    this.saveState();
    this.teamData[this.selectedTeam].restPoints += 256;
    this.calculate(true);
    this.save();
    this.modal = null;
  }

  openDirect(team: Team, type: DirectType): void {
    this.selectedTeam = team;
    this.targetFieldType = type;
    this.directInput = '';
    this.inputError = false;
    this.modal = 'direct';
  }

  submitDirect(): void {
    const value = parseInt(this.directInput, 10);
    if (Number.isNaN(value)) {
      this.modal = null;
      return;
    }
    const max = this.targetFieldType === 'gute' ? 157 : 20;
    if (value < 0 || value > max) {
      this.inputError = true;
      return;
    }
    this.saveState();
    this.teamData[this.selectedTeam].restPoints = this.targetFieldType === 'gute' ? Math.abs(value) : -Math.abs(value);
    this.calculate(true);
    this.save();
    this.modal = null;
  }

  openMax(): void {
    this.maxInput = this.maxPoints;
    this.inputError = false;
    this.modal = 'max';
  }

  selectMaxPreset(value: number): void {
    this.maxInput = value;
    this.inputError = false;
  }

  submitMax(): void {
    if (!Number.isInteger(this.maxInput) || this.maxInput < this.minTargetPoints || this.maxInput > this.maxTargetPoints) {
      this.inputError = true;
      return;
    }

    this.maxPoints = this.maxInput;
    this.inputError = false;
    this.save();
    this.modal = null;
  }

  reset(): void {
    this.modal = null;
    this.historyStack = [];
    this.teamData.left = { ticks100: 0, ticks50: 0, ticks20: 0, restPoints: 0 };
    this.teamData.right = { ticks100: 0, ticks50: 0, ticks20: 0, restPoints: 0 };
    this.calculate();
    this.save();
  }

  private checkWinner(): void {
    if (this.total('left') >= this.maxPoints) this.winnerMessage = 'Schreiber gwinnt!';
    else if (this.total('right') >= this.maxPoints) this.winnerMessage = 'Gegner gwinnt!';
    else this.winnerMessage = '';
  }
}
