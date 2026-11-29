import { Assets, Container, Sprite, Texture } from 'pixi.js';

/** Remove display objects and release their listeners/tickers, retaining shared textures. */
export function clearChildren(parent: Container): void {
  for (const child of parent.removeChildren()) child.destroy({ children: true });
}

/** Centered sprite, preserving the texture aspect ratio. */
export function fittedSprite(texture: Texture, width: number, height = width): Sprite {
  const sprite = new Sprite(texture);
  sprite.anchor.set(.5);
  sprite.scale.set(Math.min(width / Math.max(1, texture.width), height / Math.max(1, texture.height)));
  return sprite;
}

/** Load art safely even when a screen is replaced before loading completes. */
export async function mountArt(parent: Container, path: string, width: number, height = width): Promise<Sprite | undefined> {
  let texture: Texture;
  try { texture = await Assets.load<Texture>(path); } catch { return undefined; }
  if (parent.destroyed) return undefined;
  const sprite = fittedSprite(texture, width, height);
  parent.addChild(sprite);
  return sprite;
}
