import { AfterViewChecked, Component, ElementRef, QueryList, ViewChildren } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BrandingFooter } from '../../shared/branding-footer/branding-footer';

interface Sack { crossed: boolean; animateOutline?: boolean; animateCross?: boolean; }
interface Player { name: string; ticks: number; animatingTick: number | null; sacks: Sack[]; finished: boolean; rank: number; }

@Component({
  selector: 'app-sackn',
  imports: [RouterLink, FormsModule, BrandingFooter],
  templateUrl: './sackn.html',
  styleUrl: './sackn.scss',
})
export class Sackn implements AfterViewChecked {
  playerCount = 4;
  pendingPlayerCount = 4;
  players: Player[] = [];
  historyStack: Player[][] = [];
  isSetupActive = false;
  savedNamesMaster = ['', '', '', '', ''];
  modal: 'players' | 'reset' | 'changeCount' | 'winner' | null = null;
  winnerText = '';
  @ViewChildren('nameInput') private nameInputElements!: QueryList<ElementRef<HTMLInputElement>>;

  private previousSetupState: boolean | null = null;
  private focusedNameInput: HTMLInputElement | null = null;

  constructor() { this.init(); }

  ngAfterViewChecked(): void {
    if (this.isSetupActive === this.previousSetupState) return;
    this.previousSetupState = this.isSetupActive;
    this.focusedNameInput?.blur();
    this.focusedNameInput = null;
    if (this.isSetupActive) {
      this.focusedNameInput = this.nameInputElements.first?.nativeElement ?? null;
      this.focusedNameInput?.focus();
    }
  }

  private init(): void {
    const savedCount = localStorage.getItem('sackn_count');
    if (savedCount) this.playerCount = parseInt(savedCount, 10);
    const masterNames = localStorage.getItem('sackn_master_names');
    if (masterNames) this.savedNamesMaster = JSON.parse(masterNames);
    const savedPlayers = localStorage.getItem('sackn_players');
    this.isSetupActive = localStorage.getItem('sackn_setup_active') === 'true';
    if (savedPlayers) {
      this.players = JSON.parse(savedPlayers);
      this.players.forEach((p, idx) => {
        p.animatingTick = null;
        p.sacks.forEach(sack => {
          sack.animateOutline = false;
          sack.animateCross = false;
        });
        if (idx < 5) this.savedNamesMaster[idx] = p.name.startsWith('Spieler ') && p.name === `Spieler ${idx + 1}` ? '' : p.name;
      });
    } else {
      this.generateFresh();
      this.isSetupActive = false;
    }
  }

  generateFresh(): void {
    this.players = [];
    for (let i = 0; i < this.playerCount; i++) {
      this.players.push({ name: this.savedNamesMaster[i] || `Spieler ${i + 1}`, ticks: 0, animatingTick: null, sacks: [], finished: false, rank: 0 });
    }
  }

  private saveState(): void {
    this.historyStack.push(JSON.parse(JSON.stringify(this.players)));
    if (this.historyStack.length > 15) this.historyStack.shift();
  }

  undo(): void {
    if (this.isSetupActive || !this.historyStack.length) return;
    this.players = this.historyStack.pop()!;
    this.players.forEach(player => {
      player.animatingTick = null;
      player.sacks.forEach(sack => {
        sack.animateOutline = false;
        sack.animateCross = false;
      });
    });
    this.save();
  }

  private save(): void {
    localStorage.setItem('sackn_count', this.playerCount.toString());
    localStorage.setItem('sackn_players', JSON.stringify(this.players));
    localStorage.setItem('sackn_master_names', JSON.stringify(this.savedNamesMaster));
    localStorage.setItem('sackn_setup_active', this.isSetupActive.toString());
  }

  requestCount(num: number): void {
    if (num === this.playerCount) {
      this.modal = this.isSetupActive ? 'players' : null;
      return;
    }
    this.pendingPlayerCount = num;
    if (this.isSetupActive) {
      this.playerCount = num;
      this.generateFresh();
      this.save();
      this.modal = 'players';
    } else {
      this.modal = 'changeCount';
    }
  }

  cancelCountChange(): void {
    this.modal = 'players';
  }

  confirmCount(): void {
    this.saveState();
    this.playerCount = this.pendingPlayerCount;
    this.generateFresh();
    this.modal = null;
    this.save();
  }

  toggleNames(): void {
    this.isSetupActive = !this.isSetupActive;
    if (!this.isSetupActive) this.applyNames();
    this.save();
  }

  applyNames(): void {
    for (let i = 0; i < this.playerCount; i++) {
      const value = this.savedNamesMaster[i].trim();
      this.savedNamesMaster[i] = value;
      this.players[i].name = value || `Spieler ${i + 1}`;
    }
  }

  closeSetup(): void {
    this.applyNames();
    this.isSetupActive = false;
    this.save();
  }

  boxClick(index: number): void {
    const player = this.players[index];
    if (player.finished) return;
    this.saveState();
    if (player.ticks < 5) {
      player.ticks++;
      player.animatingTick = player.ticks;
      if (player.ticks === 5 && !player.sacks.some(s => !s.crossed)) this.finish(player);
    } else {
      const open = player.sacks.find(s => !s.crossed);
      if (open) {
        open.crossed = true;
        open.animateCross = true;
        if (!player.sacks.some(s => !s.crossed)) this.finish(player);
      }
    }
    this.save();
  }

  addSack(index: number): void {
    const player = this.players[index];
    if (player.finished) return;
    this.saveState();
    player.sacks.push({ crossed: false, animateOutline: true });
    this.save();
  }

  crossedSackCount(player: Player): number {
    return player.sacks.filter(sack => sack.crossed).length;
  }

  hasAnimatingCross(player: Player): boolean {
    return player.sacks.some(sack => sack.animateCross);
  }

  finishCrossAnimation(player: Player): void {
    player.sacks.forEach(sack => sack.animateCross = false);
  }

  private finish(player: Player): void {
    const finishedCount = this.players.filter(p => p.finished).length;
    player.finished = true;
    player.rank = finishedCount + 1;
    this.checkEnd();
  }

  private checkEnd(): void {
    const active = this.players.filter(p => !p.finished);
    if (active.length <= 1 && this.players.length > 1) {
      if (active.length === 1) {
        active[0].finished = true;
        active[0].rank = this.players.length;
      }
      this.winnerText = [...this.players].sort((a, b) => a.rank - b.rank).map(p => `${p.rank}. ${p.name}`).join('\n');
      this.modal = 'winner';
    }
  }

  reset(): void {
    this.historyStack = [];
    this.generateFresh();
    this.isSetupActive = false;
    this.modal = null;
    this.save();
  }
}
