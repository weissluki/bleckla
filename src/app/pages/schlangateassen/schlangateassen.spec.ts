import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Schlangateassen } from './schlangateassen';

describe('Schlangateassen', () => {
  const clearStorage = (): void => {
    localStorage.removeItem('schlagnate_teamData');
    localStorage.removeItem('schlagnate_maxPoints');
    localStorage.removeItem('schlagnate_historyStack');
  };

  beforeEach(clearStorage);
  afterEach(clearStorage);

  it('rejects point targets below 100, above 5000, or fractional', () => {
    const game = new Schlangateassen();
    game.openMax();

    for (const value of [99, 5001, 100.5]) {
      game.maxInput = value;
      game.submitMax();

      expect(game.maxPoints).toBe(1000);
      expect(game.modal).toBe('max');
      expect(game.inputError).toBeTrue();
    }
  });

  it('accepts and persists both point-target boundaries', () => {
    const game = new Schlangateassen();

    game.openMax();
    game.maxInput = 100;
    game.submitMax();
    expect(game.maxPoints).toBe(100);

    game.openMax();
    game.maxInput = 5000;
    game.submitMax();

    expect(game.maxPoints).toBe(5000);
    expect(game.modal).toBeNull();
    expect(new Schlangateassen().maxPoints).toBe(5000);
  });

  it('fills the custom target input from a preset', () => {
    const game = new Schlangateassen();
    game.openMax();
    game.inputError = true;

    game.selectMaxPreset(750);

    expect(game.maxInput).toBe(750);
    expect(game.inputError).toBeFalse();
    expect(game.modal).toBe('max');
    game.submitMax();
    expect(game.maxPoints).toBe(750);
  });

  it('focuses the popup input when opened and blurs it when closed', async () => {
    await TestBed.configureTestingModule({
      imports: [Schlangateassen],
      providers: [provideRouter([])]
    }).compileComponents();
    const fixture = TestBed.createComponent(Schlangateassen);
    fixture.detectChanges();

    fixture.componentInstance.openPoints('left');
    fixture.detectChanges();
    const input = fixture.nativeElement.querySelector('.modal-overlay.active input') as HTMLInputElement;
    expect(document.activeElement).toBe(input);

    fixture.componentInstance.modal = null;
    fixture.detectChanges();
    expect(document.activeElement).not.toBe(input);
    fixture.destroy();
  });

  it('clamps saved point targets to the allowed range', () => {
    for (const [value, expected] of [[50, 100], [6000, 5000]]) {
      clearStorage();
      localStorage.setItem('schlagnate_maxPoints', value.toString());
      expect(new Schlangateassen().maxPoints).toBe(expected);
    }
  });
});
