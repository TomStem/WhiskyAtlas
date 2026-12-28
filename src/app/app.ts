import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { ROOMS, Room } from './rooms';

@Component({
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly rooms: readonly Room[] = ROOMS;
  protected readonly index = signal(0);
  protected readonly room = computed(() => this.rooms[this.index()]);
  protected readonly hasPrev = computed(() => this.index() > 0);
  protected readonly hasNext = computed(() => this.index() < this.rooms.length - 1);

  protected select(i: number): void {
    this.index.set(i);
  }

  protected step(delta: number): void {
    const next = this.index() + delta;
    if (next >= 0 && next < this.rooms.length) this.index.set(next);
  }

  protected onKey(event: KeyboardEvent, i: number): void {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.select(i);
    }
  }

  protected state(i: number): 'active' | 'passed' | 'ahead' {
    const a = this.index();
    return i === a ? 'active' : i < a ? 'passed' : 'ahead';
  }
}
