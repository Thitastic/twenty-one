import { mountArt } from '../utils/display';
import { Container, Graphics, Sprite, Text, Ticker } from 'pixi.js';

const asset = '/assets/games/coin.png';

export function goldCoin(parent: Container, x: number, y: number, size = 24) {
  const wrap = new Container();
  wrap.position.set(x, y);
  wrap.eventMode = 'none';
  parent.addChild(wrap);

  const floatRoot = new Container();
  wrap.addChild(floatRoot);

  const fallback = new Graphics()
    .circle(0, 0, size * 0.43).fill(0xd9ad46)
    .circle(0, 0, size * 0.32).stroke({ color: 0x80591c, width: 2 });
  floatRoot.addChild(fallback);

  let art: Sprite | null = null;
  void mountArt(floatRoot, asset, size).then((sprite) => {
    if (sprite && !wrap.destroyed) {
      art = sprite as Sprite;
      fallback.destroy();
    }
  });

  const shadow = new Graphics().ellipse(0, size * 0.28, size * 0.28, size * 0.12).fill({ color: 0x000000, alpha: 0.22 });
  wrap.addChildAt(shadow, 0);

  let t = Math.random() * Math.PI * 2;
  const tick = (ticker: Ticker) => {
    t += ticker.deltaMS * 0.0032;
    const bob = Math.sin(t) * Math.max(1.2, size * 0.06);
    const sway = Math.cos(t * 0.85) * 0.05;
    floatRoot.y = bob;
    floatRoot.rotation = sway;
    shadow.scale.x = 1 - Math.abs(bob) * 0.015;
    shadow.alpha = 0.22 - Math.abs(bob) * 0.01;
    if (art) art.rotation = -sway * 0.35;
  };
  Ticker.shared.add(tick);
  wrap.once('destroyed', () => Ticker.shared.remove(tick));
  return wrap;
}

/** Keep a centered text + coin group aligned, even when the amount changes. */
export function layoutGoldCoin(label: Text, coin: Container, x: number, y: number, size: number) {
  const gap = 4;
  label.x = x - (size + gap) / 2;
  coin.position.set(label.x + label.width / 2 + gap + size / 2, y);
}
