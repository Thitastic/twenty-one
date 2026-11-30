import {fittedSprite} from '../utils/display';
import {tr} from '../game/i18n';
import { Assets, BlurFilter, Container, Graphics, Rectangle, Sprite, Text, Texture, Ticker } from 'pixi.js';
import { FONT } from './ui';
import type { Item } from '../game/catalog';

const metal = {
  Common: [0x633c23, 0xc58b51, 0xf0c19a],
  Rare: [0x535d64, 0xb7c1c8, 0xf2f6f8],
  Epic: [0x80551e, 0xdab35c, 0xffe6a1],
  Legendary: [0x65400e, 0xe9ae36, 0xfff0b1],
} as const;

const rarityTextColors: Record<string, string> = {
  Common: '#f6d49d',
  Rare: '#58a6ff',
  Epic: '#b67cff',
  Legendary: '#f2c14e',
};

export class TrumpCard extends Container {
  private tooltip?: HTMLDivElement;
  private hovered = false;
  private pressed = false;
  private zoom = 1;
  private lift = 0;
  private size = 0;
  private readonly face = new Container();
  private readonly shadow = new Graphics();
  private readonly blur = new BlurFilter({ strength: 3 });
  private readonly artBlur = new BlurFilter({ strength: 2, quality: 2 });
  private artShadow?: Sprite;
  private time = Math.random() * 6;
  private readonly item: Item;

  constructor(item: Item, w: number, onClick: () => void) {
    super();
    this.item = item;
    this.size = w;
    const [dark, mid, light] = metal[item.rarity as keyof typeof metal] ?? metal.Common;

    this.hitArea = new Rectangle(-3, -3, w+6, w+6);

    this.shadow.roundRect(-w / 2, -w / 2, w, w, 7).fill(0x000000);
    this.shadow.alpha = 0.5;
    this.shadow.filters = [this.blur];
    this.addChild(this.shadow, this.face);

    this.face.position.set(w / 2, w / 2);

    const frame = new Graphics()
      .roundRect(-w / 2, -w / 2 + 6, w, w, 7).fill(dark)
      .roundRect(-w / 2 + 1, -w / 2 + 3, w - 2, w, 7).fill(mid)
      .roundRect(-w / 2, -w / 2, w, w, 7).fill(mid)
      .stroke({ color: light, width: 2 })
      .roundRect(-w / 2 + 4, -w / 2 + 4, w - 8, w - 8, 5).fill(dark)
      .stroke({ color: mid, width: 1 });
    this.face.addChild(frame);

    const inset = new Graphics()
      .roundRect(-w / 2 + 7, -w / 2 + 7, w - 14, w - 14, 4)
      .fill({ color: 0x000000, alpha: 0.18 })
      .stroke({ color: light, width: 1, alpha: 0.6 });
    this.face.addChild(inset);

    const shine = new Graphics()
      .moveTo(-w / 2 + 7, w / 2 - 8)
      .lineTo(-w / 2 + 7, -w / 2 + 7)
      .lineTo(w / 2 - 8, -w / 2 + 7)
      .stroke({ color: light, width: 1.5, alpha: 0.75 });
    this.face.addChild(shine);

    const art = new Container();
    this.face.addChild(art);

    const fallback = new Text({
      text: '✦',
      style: { fontFamily: FONT, fontSize: w * 0.37, fill: light },
    });
    fallback.anchor.set(0.5);
    fallback.y = 0;
    art.addChild(fallback);

    if (item.asset) {
      void Assets.load<Texture>(item.asset)
        .then((tex) => {
          if (this.destroyed) return;
          fallback.visible = false;
          const sp = fittedSprite(tex,w * 0.78);
          const shade = fittedSprite(tex,w * 0.78);
          shade.tint = 0x000000;
          shade.alpha = 0.65;
          shade.filters = [this.artBlur];
          shade.position.set(3, 4);
          this.artShadow = shade;
          art.addChild(shade, sp);
        })
        .catch(() => { /* ignore missing asset */ });
    }

    this.eventMode = 'static';
    this.cursor = 'pointer';
    this.on('pointertap', onClick);
    this.on('pointerover', (e) => {
      this.hovered = true;
      this.showTooltip(e);
    });
    this.on('pointermove', (e) => {
      if (this.hovered) this.positionTooltip(e);
    });
    this.on('pointerout', () => {
      this.hovered = false;
      this.pressed = false;
      this.hideTooltip();
    });
    this.on('pointerdown', (e) => {
      this.pressed = true;
      if(e.pointerType==='touch')this.showTooltip(e);
    });
    this.on('pointerup', (e) => {
      this.pressed = false; if(e.pointerType==='touch')this.hideTooltip();
    });
    this.on('pointerupoutside', () => {
      this.pressed = false; this.hideTooltip();
    });

    Ticker.shared.add(this.tick, this);
    this.shadow.position.set(w / 2 + 2, w / 2 + 5);
  }

  private showTooltip(e: any) {
    this.hideTooltip();
    const tip = document.createElement('div');
    this.tooltip = tip;
    const rarityColor = rarityTextColors[this.item.rarity] ?? '#f6d49d';
    Object.assign(tip.style, {
      position: 'fixed',
      zIndex: '9999',
      pointerEvents: 'none',
      maxWidth: '280px',
      padding: '10px 13px',
      border: '1px solid #c9a66c',
      borderRadius: '8px',
      background: '#102b27',
      color: '#f6d49d',
      fontFamily: FONT,
      fontSize: '18px',
      boxShadow: '0 5px 20px #0008',
      whiteSpace: 'pre-line',
      lineHeight: '1.25',
    } as CSSStyleDeclaration);

    const title = document.createElement('div');
    title.textContent = tr(this.item.name).toUpperCase();
    Object.assign(title.style, {
      fontSize: '20px',
      marginBottom: '6px',
      color: '#f6d49d',
      letterSpacing: '0.08em',
      fontWeight: 'bold',
    } as CSSStyleDeclaration);

    const meta = document.createElement('div');
    meta.innerHTML = `<span style="color:${rarityColor}">${tr(this.item.rarity).toUpperCase()}</span> · ${tr(this.item.type).toUpperCase()}`;
    Object.assign(meta.style, {
      marginBottom: '7px',
    } as CSSStyleDeclaration);

    const body = document.createElement('div');
    body.textContent = tr(this.item.effect);

    tip.append(title, meta, body);
    document.body.appendChild(tip);
    this.positionTooltip(e);
  }

  private positionTooltip(e: any) {
    if (!this.tooltip) return;
    const native = e?.nativeEvent;
    const x = native && 'clientX' in native ? Number(native.clientX) : e?.global?.x ?? 0;
    const y = native && 'clientY' in native ? Number(native.clientY) : e?.global?.y ?? 0;
    this.tooltip.style.left = Math.max(4, Math.min(x + 14, innerWidth - this.tooltip.offsetWidth - 8)) + 'px';
    this.tooltip.style.top = Math.max(4, Math.min(y + 14, innerHeight - this.tooltip.offsetHeight - 8)) + 'px';
  }

  private hideTooltip() {
    this.tooltip?.remove();
    this.tooltip = undefined;
  }

  private tick(t: Ticker) {
    this.time += t.deltaMS * 0.0018;
    const v = Math.sin(this.time);
    const k = 1 - Math.exp(-Math.min(t.deltaMS, 50) / 75);
    const targetZoom = this.pressed ? 0.96 : this.hovered ? 1.07 : 1;
    const targetLift = this.hovered ? 4 : 0;

    this.zoom += (targetZoom - this.zoom) * k;
    this.face.scale.set(this.zoom);
    this.lift += (targetLift - this.lift) * k;
    this.face.y = this.size / 2 - this.lift;
    this.face.rotation = v * (this.hovered ? 0.012 : 0.035);
    this.face.skew.x = v * 0.018;
    this.shadow.rotation = v * 0.02;
    this.shadow.alpha = 0.44 + v * 0.07;
    this.shadow.position.set(this.size / 2 + 3 + v * 2, this.size / 2 + 6 + this.lift * 0.4);
    if (this.artShadow) this.artShadow.position.set(3 + v * 2, 4);
  }

  override destroy(options?: Parameters<Container['destroy']>[0]) {
    this.hideTooltip();
    Ticker.shared.remove(this.tick, this);
    super.destroy(options);
    this.blur.destroy();
    this.artBlur.destroy();
  }
}

export function itemCard(parent: Container, item: Item, x: number, y: number, w: number, onClick: () => void) {
  const c = new TrumpCard(item, w, onClick);
  c.position.set(x, y);
  parent.addChild(c);
  return c;
}
