import {playSound} from '../utils/audio';
import {tween,easeOutCubic} from '../utils/animation';
import { Container, Graphics, type Ticker } from 'pixi.js';
import { itemCard } from './TrumpCard';
import type { Item } from '../game/catalog';
type Point = { x:number; y:number };
const USE_CENTER:Point={x:598,y:350};
export class TrumpMotion {
  constructor(private layer:Container, private ticker:Ticker) { layer.eventMode='none'; }
  private tween(ms:number, draw:(p:number)=>void) { return tween(this.ticker,ms,draw); }
  private async fly(item:Item, from:Point, to:Point, fromSize:number, toSize:number, thrown:boolean) {
    const wrap=new Container();this.layer.addChild(wrap);const card=itemCard(wrap,item,-40,-40,80,()=>{});card.eventMode='none';
    try {await this.tween(thrown?680:480,p=>{const t=easeOutCubic(p);wrap.position.set(from.x+(to.x-from.x)*t,from.y+(to.y-from.y)*t-100*Math.sin(Math.PI*p));wrap.rotation=(thrown?Math.PI*2:0.6)*Math.sin(Math.PI*p);wrap.scale.set((fromSize+(toSize-fromSize)*t+20*Math.sin(Math.PI*p))/80);});} finally {wrap.destroy({children:true});}
  }
  receive(item:Item,to:Point,size=80){return this.fly(item,{x:640,y:760},to,42,size,true);}
  async use(item:Item,from:Point,to?:Point,fromSize=80,pinSize=44){const center=USE_CENTER;await this.fly(item,from,center,fromSize,112,true);const ring=new Graphics();this.layer.addChild(ring);try{await this.tween(220,p=>{ring.clear().circle(center.x,center.y,30+95*p).stroke({color:0xffdf90,width:4*(1-p)+1,alpha:1-p});});}finally{ring.destroy();}if(to)await this.fly(item,center,to,112,pinSize,false);else await this.burst(item,center,112);}
  /** Two staggered healing rays originate at the same point as the Trump burst. */
  async heal(targets:Point[],onImpact:(index:number)=>void,start:Point=USE_CENTER){
    await Promise.all(targets.map(async (target,i)=>{
      const ray=new Graphics(), glow=new Graphics();this.layer.addChild(ray,glow);
      const path=(p:number)=>({x:start.x+(target.x-start.x)*p,y:start.y+(target.y-start.y)*p+(i===0?-65:65)*Math.sin(Math.PI*p)});
      try{
        await this.tween(560+i*100,p=>{
          const t=Math.max(0,(p*(560+i*100)-i*100)/560);
          ray.clear();if(t===0)return;
          for(let j=9;j>=0;j--){const a=path(Math.max(0,t-j*.018)),b=path(Math.max(0,t-(j+1)*.018));const alpha=(1-j/10);ray.moveTo(b.x,b.y).lineTo(a.x,a.y).stroke({color:0x32e695,width:9*alpha,alpha:.25*alpha});ray.moveTo(b.x,b.y).lineTo(a.x,a.y).stroke({color:0xafffcb,width:3*alpha,alpha});}
          const head=path(t);ray.circle(head.x,head.y,5).fill({color:0x5cff9e,alpha:.65}).circle(head.x,head.y,2.5).fill(0xeaffed);
        });
        ray.clear();onImpact(i);
        await this.tween(240,p=>{glow.clear().circle(target.x,target.y,4+17*p).stroke({color:0x72ffa7,width:3*(1-p)+.5,alpha:1-p}).circle(target.x,target.y,5+5*p).fill({color:0x65ff9a,alpha:.35*(1-p)});});
      }finally{ray.destroy();glow.destroy();}
    }));
  }
  async burst(item:Item,at:Point,size=44){
    const wrap=new Container(); wrap.position.set(at.x,at.y); this.layer.addChild(wrap);
    const card=itemCard(wrap,item,-size/2,-size/2,size,()=>{}); card.eventMode='none';
    const colors={Common:0xc58b51,Rare:0xb7c1c8,Epic:0xdab35c,Legendary:0xe9ae36};
    const color=colors[item.rarity];
    const flash=new Graphics(), cracks=new Graphics(); wrap.addChild(cracks,flash);
    const pieces=Array.from({length:22},(_,i)=>{
      const r=3+(i%4)*1.7;
      const g=new Graphics().poly([0,-r,r*.85,r*.35,-r*.7,r*.65]).fill(i%3===0?0xffedc1:color).stroke({color:0xffe6b1,width:.6});
      g.visible=false; wrap.addChild(g);
      return {g,a:i*2.39996,r:35+(i%6)*13};
    });
    try {
      await this.tween(150,p=>{
        card.alpha=1; wrap.rotation=Math.sin(p*35)*.055*p;
        cracks.clear();
        for(let i=0;i<6;i++){const a=i*Math.PI/3;cracks.moveTo(0,0).lineTo(Math.cos(a+.2)*size*.18*p,Math.sin(a+.2)*size*.18*p).lineTo(Math.cos(a)*size*.49*p,Math.sin(a)*size*.49*p);}
        cracks.stroke({color:0xffedbd,width:1.5,alpha:p});
      });
      wrap.rotation=0; cracks.visible=false; playSound('broken-trump');
      await this.tween(530,p=>{
        card.alpha=Math.max(0,1-p*9);
        flash.clear().circle(0,0,8+size*p).stroke({color:0xffdf90,width:3*(1-p)+.5,alpha:(1-p)**2});
        for(const {g,a,r} of pieces){g.visible=true;g.position.set(Math.cos(a)*r*p,Math.sin(a)*r*p+40*p*p);g.rotation=a+p*5;g.alpha=(1-p)**.65;g.scale.set(1-p*.45);}
      });
    } finally {wrap.destroy({children:true});}
  }
}
