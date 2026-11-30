import {mobileMode} from './MobileControls';
import {clearChildren} from '../utils/display';
import {tr} from '../game/i18n';
import { Assets, BlurFilter, Container, Graphics, Sprite, Text, Texture, Ticker } from 'pixi.js';
import type { Card } from '../game/rules';

const root = '/assets/playing-cards/';
const faces: Record<string, string> = { J: 'jack', Q: 'queen', K: 'king' };
const symbols = { heart: '♥', diamond: '♦', club: '♣', spade: '♠' };
const textures = new Map<string, Texture>();

export async function loadCardAssets() {
  try {
    const font = new FontFace('OranienViet', 'url(/fonts/OranienViet-Regular.ttf)');
    document.fonts.add(await font.load());
  } catch { console.warn('Missing OranienViet font'); }
  const paths = ['/assets/deck/default.png', ...Object.keys(symbols).map(s => `${root}${s}.png`), ...Object.values(faces).flatMap(f => Object.keys(symbols).map(s => `${root}${f}-of-${s}.png`))];
  await Promise.all(paths.map(async path => {
    try { textures.set(path, await Assets.load<Texture>(path)); }
    catch { console.warn('Missing asset:', path); }
  }));
}

export class PlayingCard extends Container {
  static readonly WIDTH = 112;
  static readonly HEIGHT = 160;
  private hiddenSide: boolean;
  private crownActive = false;
  private unavailable = false;
  private readonly body = new Container();
  private readonly ground = new Graphics();
  private readonly artBlur = new BlurFilter({ strength: 2, quality: 2 });
  private readonly groundBlur = new BlurFilter({ strength: 3, quality: 2 });
  private artShadow: Sprite | Text | null = null;
  private elapsed = Math.random() * Math.PI * 2;
  private active = true;

  constructor(public readonly card: Card, faceDown = false) {
    super();
    this.hiddenSide = faceDown;
    // Keep the external origin at the top-left for existing hand layout.
    this.body.position.set(56, 80);
    this.body.pivot.set(56, 80);
    this.ground.roundRect(-56, -80, 112, 160, 9).fill(0x000000);
    this.ground.filters = [this.groundBlur];
    this.ground.alpha = .24;
    this.addChild(this.ground, this.body);
    this.draw();
    this.animate(Ticker.shared);
    Ticker.shared.add(this.animate, this);
  }

  setCrownActive(value: boolean) {
    if (this.crownActive === value) return;
    this.crownActive = value;
    if (!this.hiddenSide) this.draw();
  }

  /** Mark a known/unavailable card in the deck overview. */
  setUnavailable(value: boolean) {
    if (this.unavailable === value) return;
    this.unavailable = value;
    if (!this.hiddenSide) this.draw();
  }

  get faceDown() { return this.hiddenSide; }
  setFaceDown(value: boolean) {
    if (value !== this.hiddenSide) { this.hiddenSide = value; this.draw(); }
  }

  setAnimationEnabled(value: boolean) {
    this.active = value;
    if (!value) this.pose(0, 0);
  }

  private animate(ticker: Ticker) {
    if (!this.active) return;
    this.elapsed += Math.min(ticker.deltaMS, 50) / 1000 * 1.65;
    this.pose(Math.sin(this.elapsed), Math.cos(this.elapsed));
  }

  private pose(sway: number, lift: number) {
    this.body.rotation = sway * .045;
    this.body.skew.set(sway * .018, 0);
    this.body.scale.set(1 - Math.abs(sway) * .012, 1);
    this.body.y = 80 - lift * 1.8;
    this.ground.position.set(56 + 3 + sway * 3, 80 + 5 + lift * 1.4);
    this.ground.rotation = this.body.rotation * .65;
    this.ground.alpha = .23 + lift * .035;
    if (this.artShadow) {
      this.artShadow.position.set(56 + 2.5 + sway * 2.2, 80 + 3.5 + lift * .8);
    }
  }

  private art(path: string, x: number, y: number, w: number, h: number, cover = false, shadow = false) {
    const tex = textures.get(path);
    if (!tex) return null;
    const sprite = new Sprite(tex);
    sprite.anchor.set(.5);
    sprite.position.set(x, y);
    const scale = (cover ? Math.max : Math.min)(w / tex.width, h / tex.height);
    sprite.scale.set(scale);
    if (shadow) {
      const silhouette = new Sprite(tex);
      silhouette.anchor.set(.5);
      silhouette.scale.set(scale);
      silhouette.tint = 0x34251b;
      silhouette.alpha = .34;
      silhouette.position.set(x + 2.5, y + 3.5);
      silhouette.filters = [this.artBlur];
      this.artShadow = silhouette;
      this.body.addChild(silhouette);
    }
    this.body.addChild(sprite);
    return sprite;
  }

  private draw() {
    this.artShadow = null;
    clearChildren(this.body);
    const w = 112, h = 160;
    this.body.addChild(new Graphics().roundRect(0, 2, w, h, 9).fill(0xd5bc91));
    this.body.addChild(new Graphics().roundRect(0, 0, w, h, 9).fill(0xfff3dc).stroke({ color: 0xb99a63, width: 1 }));
    if (this.hiddenSide) {
      const back = this.art('/assets/deck/default.png', w / 2, h / 2, w, h, true);
      if (back) {
        const mask = new Graphics().roundRect(0, 0, w, h, 9).fill(0xffffff);
        this.body.addChild(mask);
        back.mask = mask;
      } else {
        this.body.addChild(new Graphics().roundRect(5, 5, w - 10, h - 10, 6).fill(0x873b2c).stroke({ color: 0xd5b477, width: 2 }));
        const t = new Text({ text: '✦', style: { fontFamily: 'OranienViet, Georgia, serif', fontSize: 52, fill: 0xf3cd8f } });
        t.anchor.set(.5); t.position.set(w / 2, h / 2); this.body.addChild(t);
      }
      return;
    }
    const { rank, suit } = this.card;
    const color = ['heart', 'diamond'].includes(suit) ? 0xa63124 : 0x303b38;
    const face = faces[rank];
    const path = face ? `${root}${face}-of-${suit}.png` : `${root}${suit}.png`;
    if (!this.art(path, w / 2, h / 2, face ? (mobileMode()?70:94) : (mobileMode()?37:48), face ? (mobileMode()?94:125) : (mobileMode()?42:54), false, true)) {
      const value = face ? `${rank}\n${symbols[suit]}` : symbols[suit];
      const makeText = (fill: number) => new Text({ text: value, style: { fontFamily: 'OranienViet, Georgia, serif', fontSize: mobileMode() ? (face?29:38) : (face?35:52), fill, align: 'center' } });
      const shadow = makeText(0x34251b);
      shadow.anchor.set(.5); shadow.position.set(58.5, 83.5); shadow.alpha = .34; shadow.filters = [this.artBlur];
      this.artShadow = shadow; this.body.addChild(shadow);
      const t = makeText(color); t.anchor.set(.5); t.position.set(w / 2, h / 2); this.body.addChild(t);
    }
    const corner = () => new Text({ text: rank, style: { fontFamily: 'OranienViet, Georgia, serif', fontSize: mobileMode()?36:24, fill: color } });
    const a = corner(); a.position.set(8, 3); this.body.addChild(a);
    const b = corner(); b.position.set(w - 8, h - 3); b.rotation = Math.PI; this.body.addChild(b);
    if(this.card.owner==='player' && this.card.buff){const buff=new Text({text:tr(this.card.buff==='hologram'?`Hologram ${this.card.delta??0}`:this.card.buff==='mirror'?'Mirror':'Lucky'),style:{fontFamily:'OranienViet',fontSize:13,fill:0xffffff}});buff.anchor.set(.5);buff.position.set(56,135);this.body.addChild(new Graphics().roundRect(12,125,88,20,4).fill(0x426e67),buff);}
    if(this.card.rank==='A'&&this.card.aceOne){
      const badge=new Text({text:tr('1 POINT'),style:{fontFamily:'OranienViet, Georgia, serif',fontSize:13,fill:0xffe8b4}});badge.anchor.set(.5);badge.position.set(56,119);
      this.body.addChild(new Graphics().roundRect(3,3,106,154,7).stroke({color:0xbc883c,width:2}).roundRect(19,109,74,20,5).fill(0x634722).stroke({color:0xe8b85e,width:1}),badge);
    }
    if(this.crownActive && !this.card.nullified && face){
      const badge=new Text({text:'1 / 11',style:{fontFamily:'OranienViet, Georgia, serif',fontSize:14,fill:0xffe8b4}});
      badge.anchor.set(.5);badge.position.set(56,119);
      const crown=new Graphics().poly([43,98,41,88,49,92,56,84,63,92,71,88,69,98]).fill(0xeac36b).stroke({color:0x79501c,width:1});
      this.body.addChild(new Graphics().roundRect(3,3,106,154,7).stroke({color:0xd5a747,width:2}).roundRect(19,108,74,22,5).fill(0x634722).stroke({color:0xe8b85e,width:1}),crown,badge);
    }
    if (this.card.nullified || this.unavailable) {
      const mark = new Graphics()
        .roundRect(0, 0, w, h, 9).fill({ color: 0x102b27, alpha: this.unavailable ? .68 : .45 })
        .moveTo(15, 19).lineTo(w - 15, h - 19)
        .moveTo(w - 15, 19).lineTo(15, h - 19)
        .stroke({ color: 0x38211d, width: 10, cap: 'round' })
        .moveTo(15, 19).lineTo(w - 15, h - 19)
        .moveTo(w - 15, 19).lineTo(15, h - 19)
        .stroke({ color: 0xe77969, width: 5, cap: 'round' });
      mark.eventMode = 'none';
      this.body.addChild(mark);
    }
    this.pose(this.active ? Math.sin(this.elapsed) : 0, this.active ? Math.cos(this.elapsed) : 0);
  }

  override destroy(options?: Parameters<Container['destroy']>[0]) {
    Ticker.shared.remove(this.animate, this);
    super.destroy(options);
    this.artBlur.destroy();
    this.groundBlur.destroy();
  }
}
