import {Container,Graphics,Rectangle} from 'pixi.js';
import {createText,createButton} from './ui';
import {itemCard} from './ItemCard';
import {type Item} from '../game/catalog';
export function chooseLegendary(parent:Container,items:Item[]):Promise<Item|undefined>{return new Promise(resolve=>{const overlay=new Container();parent.addChild(overlay);overlay.eventMode='static';overlay.hitArea=new Rectangle(0,0,1280,720);overlay.addChild(new Graphics().rect(0,0,1280,720).fill({color:0x061511,alpha:.97}));createText(overlay,'Choose Legendary',640,80,32);let done=false;const end=(item?:Item)=>{if(done)return;done=true;overlay.destroy({children:true});resolve(item);};items.forEach((item,i)=>{const x=640-items.length*80+i*160;itemCard(overlay,item,x+12,230,136,()=>end(item));createButton(overlay,'Choose',x+80,420,()=>end(item),{size:'sm'});});createButton(overlay,'Cancel',640,650,()=>end(),{size:'sm'});});}
