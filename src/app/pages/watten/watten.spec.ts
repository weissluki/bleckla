import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Watten } from './watten';

describe('Watten', () => {
  beforeEach(() => localStorage.removeItem('watten_game'));
  afterEach(() => localStorage.removeItem('watten_game'));

  it('selects strokes for one team and discards them when switching sides', () => {
    const game = new Watten();

    for (let i = 0; i < 10; i++) game.tapField('left');
    expect(game.selectedStrokes).toBe(6);

    game.tapField('right');
    expect(game.selectedTeam).toBe('right');
    expect(game.selectedStrokes).toBe(2);
    game.confirmSelection();

    expect(game.score('left')).toBe(0);
    expect(game.score('right')).toBe(2);

    game.recordPenalty('left');
    expect(game.score('left')).toBe(-2);
    game.undo();
    expect(game.score('left')).toBe(0);
    expect(game.score('right')).toBe(2);
    expect(game.rounds.length).toBe(1);

    game.recordScore('left', 5);
    expect(game.score('left')).toBe(5);
    expect(game.selectedTeam).toBeNull();
  });

  it('starts a new team selection at two points from the first tap', () => {
    const game = new Watten();

    game.tapField('left');

    expect(game.selectedStrokes).toBe(2);
    game.confirmSelection();
    expect(game.score('left')).toBe(2);
  });

  it('does not confirm a one-point selection', () => {
    const game = new Watten();
    game.selectedTeam = 'left';
    game.selectedStrokes = 1;

    game.confirmSelection();

    expect(game.score('left')).toBe(0);
  });

  it('selects a team when tapping anywhere on its half of the scoreboard', async () => {
    await TestBed.configureTestingModule({
      imports: [Watten],
      providers: [provideRouter([])]
    }).compileComponents();
    const fixture = TestBed.createComponent(Watten);
    fixture.detectChanges();
    const scoreboard = fixture.nativeElement.querySelector('.scoreboard') as HTMLElement;
    spyOn(scoreboard, 'getBoundingClientRect').and.returnValue(new DOMRect(0, 0, 200, 100));

    scoreboard.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 150 }));

    expect(fixture.componentInstance.selectedTeam).toBe('right');
    expect(fixture.componentInstance.selectedStrokes).toBe(2);

    const blueTotal = fixture.nativeElement.querySelector('.team-total.team-left') as HTMLButtonElement;
    blueTotal.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 50 }));
    expect(fixture.componentInstance.selectedTeam).toBe('left');
    expect(fixture.componentInstance.selectedStrokes).toBe(2);

    blueTotal.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 50 }));
    expect(fixture.componentInstance.selectedStrokes).toBe(3);
    fixture.destroy();
  });

  it('restores the four-point-round marker when undoing its score', () => {
    const game = new Watten();

    game.toggleFourPointRound();
    for (let i = 0; i < 3; i++) game.tapField('left');
    game.confirmSelection();

    expect(game.roundForFour).toBeFalse();
    expect(game.score('left')).toBe(4);

    game.undo();

    expect(game.roundForFour).toBeTrue();
    expect(game.score('left')).toBe(0);
  });

  it('cancels pending strokes before undoing the previous score', () => {
    const game = new Watten();
    game.recordScore('left', 3);
    game.tapField('right');
    game.tapField('right');

    game.undo();

    expect(game.selectedTeam).toBeNull();
    expect(game.selectedStrokes).toBe(0);
    expect(game.score('left')).toBe(3);
    expect(game.historyStack.length).toBe(1);

    game.undo();

    expect(game.score('left')).toBe(0);
    expect(game.rounds.length).toBe(0);
  });

  it('provides hand-drawing strokes for penalties, scores, and totals', () => {
    const game = new Watten();

    for (const value of [-2, 0, 2, 3, 4, 5, 6, 11, 15, 18, 21]) {
      const strokes = game.scoreStrokes(value);
      expect(strokes.length).toBeGreaterThan(0);
      expect(strokes.every(stroke => stroke.path.length > 0)).toBeTrue();
    }
  });

  it('scrolls both team histories together using one shared scrollbar', async () => {
    await TestBed.configureTestingModule({
      imports: [Watten],
      providers: [provideRouter([])]
    }).compileComponents();
    const fixture = TestBed.createComponent(Watten);
    fixture.detectChanges();

    const scoreLists = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('.score-fields')
    );
    expect(scoreLists.length).toBe(1);
    expect(fixture.nativeElement.querySelector('.round-list')).toBeNull();
    scoreLists[0].style.height = '20px';
    scoreLists[0].style.flex = 'none';

    fixture.componentInstance.recordScore('left', 2);
    fixture.componentInstance.recordScore('right', 3);
    fixture.componentInstance.recordScore('left', 4);
    fixture.detectChanges();

    expect(scoreLists[0].scrollTop).toBeGreaterThan(0);
    expect(scoreLists[0].scrollTop + scoreLists[0].clientHeight).toBe(scoreLists[0].scrollHeight);
    fixture.destroy();
  });

  it('strikes a team when it is within two points of winning', () => {
    const game = new Watten();
    game.setMaxPoints(11);
    game.recordScore('left', 5);
    game.recordScore('left', 2);
    expect(game.isStruck('left')).toBeFalse();

    game.recordScore('left', 2);
    expect(game.isStruck('left')).toBeTrue();

    game.recordScore('left', 2);
    expect(game.isStruck('left')).toBeFalse();
  });

  it('keeps the team naming screen open when a name is blank', () => {
    const game = new Watten();
    game.toggleNames();
    game.nameInputs.left = 'Luki';
    game.nameInputs.right = '  ';

    game.toggleNames();

    expect(game.isNamingTeams).toBeTrue();
    expect(game.nameError).toBeTrue();
    expect(game.teamNames).toEqual({ left: 'Team 1', right: 'Team 2' });
  });

  it('trims and saves team names from the naming screen', () => {
    const game = new Watten();
    game.toggleNames();
    game.nameInputs = { left: ' Luki ', right: ' Andi ' };

    game.toggleNames();

    expect(game.isNamingTeams).toBeFalse();
    expect(game.teamNames).toEqual({ left: 'Luki', right: 'Andi' });
    expect(new Watten().teamNames).toEqual({ left: 'Luki', right: 'Andi' });
  });

  it('uses default team names as placeholders without requiring them to be retyped', () => {
    const game = new Watten();
    game.toggleNames();

    expect(game.nameInputs).toEqual({ left: '', right: '' });
    game.saveNames();

    expect(game.isNamingTeams).toBeFalse();
    expect(game.teamNames).toEqual({ left: 'Team 1', right: 'Team 2' });
  });

  it('declares a winner at the selected target and restores saved names and scores', () => {
    const game = new Watten();
    game.nameInputs = { left: 'Luki', right: 'Andi' };
    game.saveNames();
    game.setMaxPoints(11);
    for (let i = 0; i < 6; i++) game.tapField('left');
    game.confirmSelection();
    for (let i = 0; i < 4; i++) game.tapField('left');
    game.confirmSelection();

    expect(game.winnerMessage).toBe('Luki gewinnt!');

    const restoredGame = new Watten();
    expect(restoredGame.score('left')).toBe(11);
    expect(restoredGame.maxPoints).toBe(11);
    expect(restoredGame.teamNames.left).toBe('Luki');
    expect(restoredGame.winnerMessage).toBe('Luki gewinnt!');
  });
});
