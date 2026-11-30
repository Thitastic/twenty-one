import {clearChildren,fittedSprite} from '../utils/display';
import { Assets, Container, Graphics, Texture } from 'pixi.js';

export type ChipKind = 'base' | 'bust' | 'blackjack' | 'shield' | 'hp';
const paths: Record<ChipKind,string> = {base:'chips',bust:'bust-chip',blackjack:'blackjack-chip',shield:'shield-chip',hp:'hp-chip'};

/** One chip per HP, with a compact grid that fits the stake panel. */
export class StakeChips extends Container {
  private signature = '';
  private diameter = 34;
  private centers: {x:number;y:number}[] = [];
  private constructor(private textures: Partial<Record<ChipKind,Texture>>) { super(); }
  static async create() {
    const textures: Partial<Record<ChipKind,Texture>> = {};
    await Promise.all((Object.keys(paths) as ChipKind[]).map(async kind=>{
      try { textures[kind] = await Assets.load<Texture>(`/assets/games/${paths[kind]}.png`); } catch { /* fallback */ }
    }));
    return new StakeChips(textures);
  }
  chip(size: number, kind: ChipKind = 'base'): Container {
    const texture = this.textures[kind];
    const chip = new Container();
    if (texture) {
      const sprite = fittedSprite(texture,size);
      chip.addChild(sprite);
    } else {
      chip.addChild(new Graphics().circle(1, 2, size*.45).fill(0x55321c)
        .circle(0, 0, size*.45).fill(({base:0xc9a66c,bust:0xb74c40,blackjack:0xe9bd56,shield:0x71b6dc,hp:0x68bd79})[kind])
        .circle(0, 0, size*.31).stroke({color:0x19423a,width:Math.max(1,size*.065)}));
    }
    return chip;
  }
  set(value: number | ChipKind[]) {
    const kinds:ChipKind[] = typeof value === 'number' ? Array.from({length:Math.max(0,Math.floor(value))},()=> 'base') : value;
    const n=kinds.length, signature=kinds.join(',');
    if (signature === this.signature) return;
    this.signature=signature;
    clearChildren(this);
    this.centers = [];
    if (!n) return;
    // Fit within 156 x 78, reducing chip diameter as the stake grows.
    const cols = Math.min(n, Math.max(3, Math.ceil(Math.sqrt(n*2))));
    const rows = Math.ceil(n/cols);
    const size = Math.min(48, 156/cols, 78/rows);
    this.diameter=size*.94;
    for(let i=0;i<n;i++) {
      const row=Math.floor(i/cols), col=i%cols;
      const rowCount=Math.min(cols,n-row*cols);
      const x=(col-(rowCount-1)/2)*size, y=(row-(rows-1)/2)*size;
      const chip=this.chip(size*.94,kinds[i]); chip.position.set(x,y); this.addChild(chip);
      this.centers.push({x,y});
    }
  }
  get chipSize(){return this.diameter;}
  hide(index:number){const chip=this.children[index];if(chip)chip.visible=false;}
  replace(index:number,kind:ChipKind){const old=this.children[index];if(!old)return;const chip=this.chip(this.diameter,kind);chip.position.copyFrom(old.position);this.removeChild(old);old.destroy({children:true});this.addChildAt(chip,index);return chip;}
  source(index:number) {
    const p=this.centers[index%Math.max(1,this.centers.length)] ?? {x:0,y:0};
    return {x:this.x+p.x,y:this.y+p.y};
  }
}
