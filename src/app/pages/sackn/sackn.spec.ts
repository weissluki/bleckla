import { Sackn } from './sackn';

describe('Sackn', () => {
  const clearStorage = (): void => {
    localStorage.removeItem('sackn_count');
    localStorage.removeItem('sackn_master_names');
    localStorage.removeItem('sackn_players');
    localStorage.removeItem('sackn_setup_active');
  };

  beforeEach(clearStorage);
  afterEach(clearStorage);

  it('returns to the player picker after cancelling and confirms a new player count', () => {
    const game = new Sackn();

    game.modal = 'players';
    game.requestCount(5);

    expect(game.modal).toBe('changeCount');
    game.cancelCountChange();
    expect(game.modal).toBe('players');

    game.requestCount(5);
    game.confirmCount();

    expect(game.playerCount).toBe(5);
    expect(game.players.length).toBe(5);
    expect(game.modal).toBeNull();
  });

  it('marks the next open sack when the player score is clicked', () => {
    const game = new Sackn();
    const player = game.players[0];
    player.ticks = 5;
    player.sacks = [{ crossed: true }, { crossed: false }, { crossed: false }, { crossed: true }, { crossed: false }];

    game.boxClick(0);

    expect(player.sacks[0].crossed).toBeTrue();
    expect(player.sacks[1].crossed).toBeTrue();
    expect(player.sacks[1].animateCross).toBeTrue();
    expect(game.crossedSackCount(player)).toBe(3);
    expect(game.hasAnimatingCross(player)).toBeTrue();

    game.finishCrossAnimation(player);
    expect(game.hasAnimatingCross(player)).toBeFalse();
  });
});
