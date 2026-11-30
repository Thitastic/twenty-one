import { Container, Graphics, Rectangle } from 'pixi.js';
import { trump } from '../game/catalog';
import { createButton, createText } from '../components/ui';
import { itemCard } from '../components/TrumpCard';
import { clearChildren } from '../utils/display';

const filters=['All','Common','Rare','Epic','Legendary'] as const;
const types=['All','Instant','Lasting'] as const;
const COLS=7, PAGE_SIZE=21, CARD_SIZE=132, CELL_W=166, CELL_H=153;

/** Read-only collection: hover for details; no selection or detail panel. */
export function openTrumpCollection(parent:Container){
  const root=new Container();parent.addChild(root);
  root.eventMode='static';root.hitArea=new Rectangle(0,0,1280,720);
  let rarity:typeof filters[number]='All',type:typeof types[number]='All',page=0;
  function render(){
    clearChildren(root);
    root.addChild(new Graphics().rect(0,0,1280,720).fill(0x102b27).roundRect(20,20,1240,680,18).fill(0x173730).stroke({color:0x9d8655,width:2}));
    createText(root,'TRUMP COLLECTION',640,51,32);
    createButton(root,'Close',1165,51,()=>root.destroy({children:true}),{size:'sm',width:100});
    const list=trump.filter(i=>(rarity==='All'||i.rarity===rarity)&&(type==='All'||i.type===type));
    createText(root,`${list.length} / ${trump.length} Trump Cards`,640,86,16,0xaec9b9);
    filters.forEach((r,i)=>{const b=createButton(root,r,104+i*158,122,()=>{rarity=r;page=0;render();},{size:'sm',width:94});if(r===rarity){const g=new Graphics().roundRect(b.x-64,b.y-23,128,46,6).stroke({color:0xf6d49d,width:1});g.eventMode='none';root.addChild(g);}});
    types.forEach((t,i)=>{const b=createButton(root,t,915+i*123,122,()=>{type=t;page=0;render();},{size:'sm',width:70});if(t===type){const g=new Graphics().roundRect(b.x-47,b.y-23,94,46,6).stroke({color:0xf6d49d,width:1});g.eventMode='none';root.addChild(g);}});
    const pages=Math.max(1,Math.ceil(list.length/PAGE_SIZE));page=Math.max(0,Math.min(page,pages-1));
    const items=list.slice(page*PAGE_SIZE,(page+1)*PAGE_SIZE);
    root.addChild(new Graphics().roundRect(38,159,1204,465,12).fill(0x102b27).stroke({color:0x446055,width:1}));
    items.forEach((item,i)=>{
      const row=Math.floor(i/COLS),col=i%COLS;
      const count=Math.min(COLS,items.length-row*COLS);
      const x=640-count*CELL_W/2+col*CELL_W+(CELL_W-CARD_SIZE)/2;
      const y=165+row*CELL_H+(CELL_H-CARD_SIZE)/2;
      const card=itemCard(root,item,x,y,CARD_SIZE,()=>{});
      card.removeAllListeners('pointertap');
    });
    if(!items.length)createText(root,'No matching cards',640,380,22);
    const prev=createButton(root,'Previous',440,660,()=>{page--;render();},{size:'sm'});prev.setDisabled(page===0);
    createText(root,`${page+1} / ${pages} · ${list.length}`,640,660,18);
    const next=createButton(root,'Next',840,660,()=>{page++;render();},{size:'sm'});next.setDisabled(page>=pages-1);
  }
  render();return root;
}
