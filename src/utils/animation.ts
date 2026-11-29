import {gameSpeed} from '../game/settings';
import type { Ticker } from 'pixi.js';
export const easeOutCubic = (p: number) => 1 - Math.pow(1 - p, 3);

/** Frame-based animation; never consumes the gameplay RNG. */
export function tween(ticker: Ticker, ms: number, update: (p: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    if (ms <= 0) { update(1); resolve(); return; }
    let elapsed = 0;
    const step = (frame: Ticker) => {
      try {
        elapsed += Math.min(frame.deltaMS, 50)*gameSpeed();
        const p = Math.min(1, elapsed / ms);
        update(p);
        if (p === 1) { ticker.remove(step); resolve(); }
      } catch (error) { ticker.remove(step); reject(error); }
    };
    update(0);
    ticker.add(step);
  });
}
