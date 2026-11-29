import {goldCoin,layoutGoldCoin} from './GoldCoin';
import {fittedSprite} from '../utils/display';
import {tr,watchLanguage} from '../game/i18n';
import {Assets,Container,Graphics,Text,Texture} from 'pixi.js';
import {STAND_LIMIT} from '../game/campaign';
import { Button, FONT } from './button';
export { FONT } from './button';
export function createText(scene: Container, value: string, x: number, y: number, size = 20, color = 0xf6d49d, align: 'left' | 'center' = 'center') {
  const t = new Text({ text: tr(value), style: { fontFamily: FONT, fontSize: size, fill: color, align } });
  t.anchor.set(align === 'center' ? .5 : 0, .5);
  t.position.set(x, y);
  scene.addChild(t);
  if(value){const off=watchLanguage(()=>{if(!t.destroyed)t.text=tr(value);});t.once('destroyed',off);}
  return t;
}

// Existing screens now instantiate the reusable Button component.
export { Button, createButton } from './button';

export function setInteractiveEnabled(c: Container, on: boolean) {
  if (c instanceof Button) { c.setDisabled(!on); return; }
  c.eventMode = on ? 'static' : 'none';
  c.cursor = on ? 'pointer' : 'default';
  c.alpha = on ? 1 : .35;
}

export function createPipMeter(scene: Container, x: number, y: number, max: number, options?: { pipW?: number; pipH?: number; gap?: number; maxWidth?: number; activeColor?: number; inactiveColor?: number; }) {
  const wrap = new Container();
  wrap.position.set(x, y);
  scene.addChild(wrap);
  const bar = new Graphics();
  wrap.addChild(bar);
  const preferred = options?.pipW ?? 19;
  const height = options?.pipH ?? 10;
  const maxWidth = options?.maxWidth ?? 168;
  return {
    wrap,
    set(value: number, capacity = max) {
      const count = Math.max(0, Math.floor(capacity));
      bar.clear();
      if (!count) return;
      const gap = Math.min(options?.gap ?? 4, maxWidth / (count * 2));
      const width = Math.min(preferred, (maxWidth - (count - 1) * gap) / count);
      for (let i = 0; i < count; i++) {
        bar.roundRect(i * (width + gap), 0, width, height, Math.min(3, width / 2, height / 2))
          .fill(i < value ? (options?.activeColor ?? 0xd66b59) : (options?.inactiveColor ?? 0x102b27));
      }
    }
  };
}

export function createStandDots(scene: Container, x: number, y: number) {
  return createPipMeter(scene, x, y, STAND_LIMIT, { pipW: 18, pipH: 10, gap: 6 });
}

export async function loadChipSprite() {
  try {
    const tex = await Assets.load<Texture>('/assets/games/chips.png');
    return fittedSprite(tex,70);
  } catch {
    const placeholder = new Graphics()
      .circle(0, 0, 30).fill(0xc9a66c)
      .circle(0, 0, 22).stroke({ color: 0x19423a, width: 5 });
    return placeholder;
  }
}

export function tag(parent:Container,x:number,y:number){const g=new Graphics();parent.addChild(g);const t=createText(parent,'',x,y,17);return {set(value:string){t.text=tr(value);g.clear();if(value)g.roundRect(x-t.width/2-14,y-15,t.width+28,30,8).fill(0x102b27).stroke({color:0x9d8655,width:1});}};}

/** Monetary amount with an asset instead of a currency suffix. */
export function createGoldText(scene:Container,value:string,x:number,y:number,size=20,color=0xf6d49d){
  const label=createText(scene,value,x,y,size,color);
  const iconSize=Math.round(size*.95);
  const coin=goldCoin(scene,x,y,iconSize);
  const layout=()=>layoutGoldCoin(label,coin,x,y,iconSize);
  layout();
  return {label,coin,set(value:string){label.text=tr(value);layout();}};
}
