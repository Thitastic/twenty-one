import { Container, Graphics, Rectangle } from 'pixi.js';
import { trump, prices, type Item, type Rarity } from '../game/catalog';
import { createButton, createText, createGoldText } from '../components/ui';
import { itemCard } from '../components/TrumpCard';
import { clearChildren } from '../utils/display';

const colors:Record<Rarity,number>={Common:0xf6d49d,Rare:0x58a6ff,Epic:0xb67cff,Legendary:0xf2c14e};
const filters=['All','Common','Rare','Epic','Legendary'] as const;
const types=['All','Instant','Lasting'] as const;
const PAGE_SIZE=15;

/** Read-only collection; never modifies the run or consumes gameplay RNG. */
export function openTrumpCollection(parent:Container){
  const root=new Container();parent.addChild(root);
  root.eventMode='static';root.hitArea=new Rectangle(0,0,1280,720);
  let rarity:typeof filters[number]='All',type:typeof types[number]='All',page=0;
  let selected:Item|undefined;
  const filtered=()=>trump.filter(i=>(rarity==='All'||i.rarity===rarity)&&(type==='All'||i.type===type));
  function render(){
    clearChildren(root);
    root.addChild(new Graphics().rect(0,0,1280,720).fill(0x102b27).roundRect(20,20,1240,680,18).fill(0x173730).stroke({color:0x9d8655,width:2}));
    createText(root,'TRUMP COLLECTION',640,51,32);
    createButton(root,'Close',1165,51,()=>root.destroy({children:true}),{size:'sm',width:100});
    createText(root,`${trump.length} / ${trump.length} Trump Cards`,640,86,16,0xaec9b9);
    filters.forEach((r,i)=>{const b=createButton(root,r,104+i*158,122,()=>{rarity=r;page=0;selected=undefined;render();},{size:'sm',width:94});if(r===rarity)root.addChild(new Graphics().roundRect(b.x-64,b.y-23,128,46,6).stroke({color:0xf6d49d,width:1}));});
    types.forEach((t,i)=>{const b=createButton(root,t,915+i*123,122,()=>{type=t;page=0;selected=undefined;render();},{size:'sm',width:70});if(t===type)root.addChild(new Graphics().roundRect(b.x-47,b.y-23,94,46,6).stroke({color:0xf6d49d,width:1}));});
    const list=filtered(),pages=Math.max(1,Math.ceil(list.length/PAGE_SIZE));page=Math.min(page,pages-1);
    const items=list.slice(page*PAGE_SIZE,(page+1)*PAGE_SIZE);if(!selected||!items.includes(selected))selected=items[0];
    root.addChild(new Graphics().roundRect(38,159,824,465,12).fill(0x102b27).stroke({color:0x446055,width:1}).roundRect(884,159,358,465,12).fill(0x102b27).stroke({color:0x446055,width:1}));
    items.forEach((item,i)=>{
      const x=52+(i%5)*162,y=169+Math.floor(i/5)*150;
      const tile=new Container();tile.position.set(x,y);root.addChild(tile);
      tile.addChild(new Graphics().roundRect(0,0,154,145,8).fill(item===selected?0x285448:0x173730).stroke({color:colors[item.rarity],width:item===selected?2:1,alpha:item===selected?1:.55}));
      const choose=()=>{if(selected!==item){selected=item;render();}};
      tile.eventMode='static';tile.cursor='pointer';tile.on('pointertap',choose);
      itemCard(tile,item,43,9,68,choose);
      const title=createText(tile,item.name,77,100,15);title.style.wordWrap=true;title.style.wordWrapWidth=145;
      createText(tile,item.rarity,77,132,13,colors[item.rarity]);
    });
    if(!items.length)createText(root,'No matching cards',450,380,22);
    if(selected){const item=selected;
      itemCard(root,item,1013,181,100,()=>{});
      const title=createText(root,item.name,1063,315,24);title.style.wordWrap=true;title.style.wordWrapWidth=330;
      createText(root,`${item.rarity} · ${item.type}`,1063,365,17,colors[item.rarity]);
      const effect=createText(root,item.effect,1063,450,20,0xf6d49d);effect.style.wordWrap=true;effect.style.wordWrapWidth=310;
      createText(root,'Base price',1018,570,17,0xaec9b9);createGoldText(root,String(prices[item.rarity]),1125,570,22);
    }
    const prev=createButton(root,'Previous',300,660,()=>{page--;selected=undefined;render();},{size:'sm'});prev.setDisabled(page===0);
    createText(root,`${page+1} / ${pages} · ${list.length}`,450,660,18);
    const next=createButton(root,'Next',600,660,()=>{page++;selected=undefined;render();},{size:'sm'});next.setDisabled(page>=pages-1);
  }
  render();return root;
}
