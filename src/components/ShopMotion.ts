import {gameSpeed} from '../game/settings';
import {easeOutCubic} from '../utils/animation';
import {Container,Ticker} from 'pixi.js';
/** Animate the wrapper, not the card itself, preserving its own hover animation. */
export function shopMotion(node:Container,delay=0,interactive=false,enter=true){
 const wrapper=new Container();const parent=node.parent;if(!parent)return node;
 const index=parent.getChildIndex(node);const x=node.x,y=node.y;
 parent.removeChild(node);parent.addChildAt(wrapper,index);wrapper.position.set(x,y);node.position.set(0,0);wrapper.addChild(node);
 let elapsed=0,hover=false,pressed=false,zoom=1;
 if(interactive){node.eventMode='static';node.cursor='pointer';node.on('pointerover',()=>hover=true);node.on('pointerout',()=>{hover=false;pressed=false;});node.on('pointerdown',()=>pressed=true);node.on('pointerup',()=>pressed=false);node.on('pointerupoutside',()=>pressed=false);}
 function tick(t:Ticker){if(wrapper.destroyed||node.destroyed){Ticker.shared.remove(tick);return;}const dt=Math.min(t.deltaMS,50)*gameSpeed();elapsed+=dt;const p=enter?Math.max(0,Math.min(1,(elapsed-delay)/330)):1;const e=easeOutCubic(p);const target=pressed?.94:hover?1.045:1;zoom+=(target-zoom)*(1-Math.exp(-dt/65));wrapper.alpha=e;wrapper.y=y+(1-e)*15-(hover?3:0);wrapper.scale.set((.96+.04*e)*zoom);if(p===1&&!interactive)Ticker.shared.remove(tick);}
 if(enter){wrapper.alpha=0;wrapper.y=y+15;}Ticker.shared.add(tick);wrapper.on('destroyed',()=>Ticker.shared.remove(tick));return wrapper;
}
