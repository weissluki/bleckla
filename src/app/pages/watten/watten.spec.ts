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
    expect(game.selectedStrokes).toBe(1);
    game.tapField('right');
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

  it('restores the four-point-round marker when undoing its score', () => {
    const game = new Watten();

    game.toggleFourPointRound();
    for (let i = 0; i < 4; i++) game.tapField('left');
    game.confirmSelection();

    expect(game.roundForFour).toBeFalse();
    expect(game.score('left')).toBe(4);

    game.undo();

    expect(game.roundForFour).toBeTrue();
    expect(game.score('left')).toBe(0);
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

  it('declares a winner at the selected target and restores saved names and scores', () => {
    const game = new Watten();
    game.nameInputs = { left: 'Luki', right: 'Andi' };
    game.saveNames();
    game.setMaxPoints(11);
    for (let i = 0; i < 6; i++) game.tapField('left');
    game.confirmSelection();
    for (let i = 0; i < 5; i++) game.tapField('left');
    game.confirmSelection();

    expect(game.winnerMessage).toBe('Luki gewinnt!');

    const restoredGame = new Watten();
    expect(restoredGame.score('left')).toBe(11);
    expect(restoredGame.maxPoints).toBe(11);
    expect(restoredGame.teamNames.left).toBe('Luki');
    expect(restoredGame.winnerMessage).toBe('Luki gewinnt!');
  });
});
