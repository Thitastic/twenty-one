import {Container,Rectangle,type FederatedPointerEvent} from 'pixi.js';
/** Drag an object in its parent's local coordinates. Restore position unless dropped. */
export function dragToDiscard(card:Container,root:Container,zone:Rectangle,onHover:(over:boolean)=>void,onDrop:()=>void,second?:{zone:Rectangle;onHover:(over:boolean)=>void;onDrop:()=>void},canDrag:()=>boolean=()=>true){
 const origin={x:card.x,y:card.y};let pointer:number|undefined;let start={x:0,y:0};let offset={x:0,y:0};let moved=false;
 card.on('pointerdown',(e:FederatedPointerEvent)=>{if(pointer!==undefined||!canDrag())return;pointer=e.pointerId;const p=root.toLocal(e.global);start={x:p.x,y:p.y};offset={x:p.x-card.x,y:p.y-card.y};moved=false;});
 const move=(e:FederatedPointerEvent)=>{if(pointer!==e.pointerId)return;const p=root.toLocal(e.global);if(Math.hypot(p.x-start.x,p.y-start.y)>8)moved=true;if(!moved)return;root.setChildIndex(card,root.children.length-1);card.position.set(p.x-offset.x,p.y-offset.y);onHover(zone.contains(p.x,p.y));second?.onHover(second.zone.contains(p.x,p.y));};
 const finish=(e:FederatedPointerEvent,cancel=false)=>{if(pointer!==e.pointerId)return;pointer=undefined;const p=root.toLocal(e.global);const drop=!cancel&&moved&&zone.contains(p.x,p.y);const sell=!cancel&&moved&&!!second?.zone.contains(p.x,p.y);card.position.set(origin.x,origin.y);onHover(false);second?.onHover(false);if(sell||drop){e.stopPropagation();queueMicrotask(()=>{if(!canDrag())return;if(sell)second?.onDrop();else onDrop();});}};
 card.on('globalpointermove',move);card.on('pointerup',e=>finish(e));card.on('pointerupoutside',e=>finish(e));card.on('pointercancel',e=>finish(e,true));
 return ()=>moved;
}
