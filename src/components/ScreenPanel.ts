import { Container, Graphics } from 'pixi.js';
export const SCREEN_WIDTH = 1280;
export const SCREEN_HEIGHT = 720;
/** Shared background for non-combat screens. */
export function screenPanel(parent: Container, bordered = false): Graphics {
  const panel = new Graphics().roundRect(12, 12, SCREEN_WIDTH - 24, SCREEN_HEIGHT - 24, 20).fill(0x173730);
  if (bordered) panel.stroke({ color: 0x9d8655, width: 2 });
  parent.addChild(panel);
  return panel;
}
