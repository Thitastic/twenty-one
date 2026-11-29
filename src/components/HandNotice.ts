import {gameSpeed} from '../game/settings';
import {Container,Graphics,Text,Ticker} from 'pixi.js';
import {FONT} from './ui';
import {tr} from '../game/i18n';

/** Non-blocking announcement; callers must only supply publicly visible hand kinds. */
export class HandNotice extends Container {
  private last?: string;
  private elapsed=0;
  private held=false;
  private readonly bg=new Graphics();
  private readonly caption=new Text({text:'',style:{fontFamily:FONT,fontSize:20,fill:0xffedba,align:'center'}});
  constructor(parent:Container,private readonly ticker:Ticker,x:number,y:number,private readonly side:'player'|'boss') {
    super();this.position.set(x,y);this.eventMode='none';this.visible=false;
    this.caption.anchor.set(.5);this.addChild(this.bg,this.caption);parent.addChild(this);
    ticker.add(this.tick,this);
  }
  update(kind?:string) {
    if(kind===this.last)return;
    this.last=kind;
    if(kind!=='xi-dach'&&kind!=='five'&&kind!=='bust'){this.visible=false;return;}
    this.caption.text=`${tr(this.side==='player'?'Player':'Boss')} · ${tr(kind==='xi-dach'?'Blackjack':kind==='bust'?'Bust':'Five-card Charlie').toUpperCase()}!`;
    const width=Math.max(130,this.caption.width+26);
    this.bg.clear().roundRect(-width/2,-18,width,36,9).fill(kind==='xi-dach'?0x624720:kind==='bust'?0x612c29:0x27574a).stroke({color:kind==='xi-dach'?0xeac36b:kind==='bust'?0xe77969:0x9dd2a8,width:2});
    this.elapsed=0;this.alpha=0;this.scale.set(.85);this.visible=true;
  }
  hold(kind:string){this.last=undefined;this.update(kind);this.held=true;this.alpha=1;this.scale.set(1);}
  release(){this.held=false;this.reset();}
  reset(){this.held=false;this.last=undefined;this.visible=false;}
  private tick(t:Ticker){if(!this.visible||this.held)return;this.elapsed+=Math.min(t.deltaMS,50)*gameSpeed();const p=this.elapsed;this.alpha=Math.min(1,p/150,Math.max(0,(2400-p)/350));this.scale.set(.85+.15*Math.min(1,p/180));if(p>=2400)this.visible=false;}
  override destroy(options?:Parameters<Container['destroy']>[0]){this.ticker.remove(this.tick,this);super.destroy(options);}
}
