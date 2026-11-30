import {mobileMode} from './MobileControls';
import {playSound} from '../utils/audio';
import {goldCoin} from './GoldCoin';
import {tr,watchLanguage} from '../game/i18n';
import { Assets, Container, Graphics, Rectangle, Sprite, Text, Texture, Ticker } from 'pixi.js';

export const FONT = 'OranienViet, Georgia, Arial, serif';

export type ButtonSize = 'sm' | 'md' | 'lg';

export const BUTTON_SIZES = {
  sm: { width: 130, height: 34, fontSize: 17, textYOffset: 4 },
  md: { width: 200, height: 44, fontSize: 21, textYOffset: 5 },
  lg: { width: 250, height: 56, fontSize: 26, textYOffset: 6 },
} as const;

export interface ButtonOptions {
  size?: ButtonSize;
  width?: number;
  height?: number;
  fontSize?: number;
  textColor?: number;
  background?: string;
  disabled?: boolean;
  coin?: boolean;
}

const textures = new Map<string, Promise<Texture | null>>();
function loadTexture(path: string) {
  let texture = textures.get(path);
  if (!texture) {
    texture = Assets.load<Texture>(path).catch(() => null);
    textures.set(path, texture);
  }
  return texture;
}

export class Button extends Container {
  readonly labelText: Text;
  private readonly backgroundLayer = new Container();
  private readonly flash: Graphics;
  private hovered = false;
  private pressed = false;
  private zoom = 1;
  private lift = 0;
  private flashAmount = 0;
  private readonly textYOffset: number;
  private readonly coinIcon?: Container;
  private readonly coinSize: number;
  private title: string;

  constructor(title: string, action: () => void = () => {}, options: ButtonOptions = {}) {
    super();
    this.title = title;
    const preset = BUTTON_SIZES[options.size ?? 'md'];
    const w = options.width ?? preset.width;
    const h = (options.height ?? preset.height) * (mobileMode()?1.22:1);
    const radius = Math.min(8, h / 2, w / 2);
    this.hitArea = new Rectangle(-w / 2, -h / 2, w, h);
    const fallback = new Graphics().roundRect(-w / 2, -h / 2, w, h, radius).fill(0xc9a66c);
    this.backgroundLayer.addChild(fallback);
    this.labelText = new Text({ text: tr(title), style: {
      fontFamily: FONT, fontSize: (options.fontSize ?? preset.fontSize)*(mobileMode()?1.18:1), fill: options.textColor ?? 0x193a32,
    } });
    const off=watchLanguage(()=>{if(!this.destroyed)this.setText(this.title);});this.once('destroyed',off);
    this.labelText.anchor.set(.5);
    this.textYOffset = preset.textYOffset;
    this.labelText.y = this.textYOffset;
    // Preserve child indices used by existing GameScreen code: background 0, label 1.
    this.backgroundLayer.scale.set(1.5);
    this.addChild(this.backgroundLayer, this.labelText);
    this.coinSize = Math.round((options.fontSize ?? preset.fontSize)*.95);
    if(options.coin) this.coinIcon=goldCoin(this,0,this.textYOffset,this.coinSize);
    this.layoutLabel();
    this.flash = new Graphics().roundRect(-w / 2 + 2, -h / 2 + 2, Math.max(0,w - 4), Math.max(0,h - 4), Math.max(0,radius - 1)).fill(0xffffff);
    this.flash.alpha = 0;
    this.backgroundLayer.addChild(this.flash);
    void loadTexture(options.background ?? '/assets/ui/button-1.png').then(texture => {
      if (!texture || this.destroyed) return;
      const sprite = new Sprite(texture);
      sprite.anchor.set(.5);
      sprite.width = w;
      sprite.height = h;
      this.backgroundLayer.addChildAt(sprite, 1);
      fallback.visible = false;
    });
    this.interactiveChildren = false;
    this.setDisabled(options.disabled ?? false);
    this.on('pointerover', () => { if (this.eventMode === 'static') this.hovered = true; });
    this.on('pointerout', () => { this.hovered = false; this.pressed = false; });
    this.on('pointerdown', () => { if (this.eventMode === 'static') this.pressed = true; });
    this.on('pointerup', () => {
      if (this.pressed && this.eventMode === 'static') { this.flashAmount = .25; playSound('select'); }
      this.pressed = false;
    });
    this.on('pointerupoutside', () => { this.pressed = false; });
    this.on('pointercancel', () => { this.pressed = false; });
    // The visual click effect is independent of pointertap so screens can replace the action.
    this.on('pointertap', () => { if (this.eventMode === 'static') action(); });
    Ticker.shared.add(this.tick, this);
  }

  setText(title: string) { this.title=title; this.labelText.text = tr(title); this.layoutLabel(); return this; }
  private layoutLabel(){
    const gap=4*this.zoom;
    const iconWidth=this.coinSize*this.zoom;
    this.labelText.x=this.coinIcon?-(iconWidth+gap)/2:0;
    if(this.coinIcon){
      this.coinIcon.scale.set(this.zoom);
      this.coinIcon.position.set(this.labelText.x+this.labelText.width/2+gap+iconWidth/2,this.labelText.y);
    }
  }
  setDisabled(disabled: boolean) {
    this.eventMode = disabled ? 'none' : 'static';
    this.cursor = disabled ? 'default' : 'pointer';
    this.alpha = disabled ? .35 : 1;
    if (disabled) { this.hovered = false; this.pressed = false; }
    return this;
  }

  private tick(ticker: Ticker) {
    const enabled = this.eventMode === 'static';
    if (!enabled || !this.visible) { this.hovered = false; this.pressed = false; }
    const dt = Math.min(ticker.deltaMS, 50);
    const ease = 1 - Math.exp(-dt / 55);
    this.zoom += ((this.pressed ? .94 : this.hovered ? 1.045 : 1) - this.zoom) * ease;
    this.lift += ((this.pressed ? 2 : this.hovered ? -1 : 0) - this.lift) * ease;
    this.backgroundLayer.scale.set(this.zoom * 1.5);
    this.labelText.scale.set(this.zoom);
    this.backgroundLayer.y = this.lift;
    this.labelText.y = this.lift + this.textYOffset * this.zoom;
    this.layoutLabel();
    this.flashAmount *= Math.exp(-dt / 110);
    this.flash.alpha = enabled ? Math.max(this.hovered ? .075 : 0, this.flashAmount) : 0;
  }

  override destroy(options?: Parameters<Container['destroy']>[0]) {
    Ticker.shared.remove(this.tick, this);
    super.destroy(options);
  }
}

export function createButton(parent: Container, title: string, x: number, y: number, action: () => void, options: ButtonOptions = {}) {
  const button = new Button(title, action, options);
  button.position.set(x, y);
  parent.addChild(button);
  return button;
}
