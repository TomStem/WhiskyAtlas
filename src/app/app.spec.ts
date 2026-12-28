import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  async function setup() {
    await TestBed.configureTestingModule({ imports: [App] }).compileComponents();
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('toont de eerste ruimte', async () => {
    const { el } = await setup();
    expect(el.querySelector('h1')?.textContent).toContain('Piramideverkenner');
    expect(el.querySelector('#room-title')?.textContent).toContain('De Ingang');
  });

  it('navigeert met volgende en via het diagram', async () => {
    const { fixture, el } = await setup();
    (el.querySelectorAll('.nav-btn')[1] as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(el.querySelector('#room-title')?.textContent).toContain('De Afdaling');

    const graf = el.querySelector('g.room[aria-label*="Grafkamer"]') as SVGElement;
    graf.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await fixture.whenStable();
    expect(el.querySelector('#room-title')?.textContent).toContain('De Grafkamer');
    expect(graf.getAttribute('aria-pressed')).toBe('true');
    expect((el.querySelectorAll('.nav-btn')[1] as HTMLButtonElement).disabled).toBe(true);
  });
});
