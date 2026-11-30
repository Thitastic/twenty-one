import {random} from './random';
export type Rarity='Common'|'Rare'|'Epic'|'Legendary';
export type Item={id:string;name:string;type:'Instant'|'Lasting';rarity:Rarity;effect:string;asset?:string;roundsLeft?:number;charges?:number;rewardId?:string};
const t=(id:string,name:string,type:'Instant'|'Lasting',rarity:Rarity,effect:string,asset?:string):Item=>({id,name,type,rarity,effect,asset:asset&&`/assets/trump-cards/${asset}.png`});
export const trump=[
 t('midas',"Midas' Greed",'Instant','Rare','Your opponent immediately draws 1 card, even if they have ended their draw phase (up to 5 cards total).','midas-greed'),
 t('argus',"Argus' Slumber",'Instant','Rare','Destroy a card in either hand.','argus'),
 t('trojan',"Trojan Gift",'Instant','Common','Give one of your cards to the opponent.','trojan'),
 t('moirai',"Threads of Fate",'Instant','Epic','Swap one card from each hand.','morirai'),
 t('defy',"Defy Fate",'Instant','Common','Discard your latest draw and draw another.','defy-the-fate'),
 t('heaven',"Ascension",'Lasting','Epic','Target becomes 26; Blackjack disabled.','heaven'),
 t('tartarus',"Damnation",'Lasting','Epic','Target becomes 16; Blackjack disabled.','tatarus'),
 t('anubis',"Anubis' Judgment",'Lasting','Legendary','Lower valid score wins; higher bust wins. Blackjack disabled.','anubis'),
 t('rubicon',"Double or Nothing",'Lasting','Rare','Double your bet.','rubicon'),
 t('ares',"Ares' Fury",'Lasting','Common','Increase your bet by 1.','spark'),
 t('aegis',"Asterion's Shield",'Lasting','Rare','Halve your HP loss, blocking at least 1 damage.','asterion'),
 t('minotaur',"King's Privilege",'Lasting','Epic','Win ties.','throne'),
 t('gordian',"Purging Flame",'Instant','Rare','Remove one active Lasting card.','gordian'),
 t('pandora',"Gemini",'Instant','Rare','Receive two random Common or Rare Trump Cards.','pandora'),
 t('crown',"Royal Decree",'Lasting','Legendary','Your J, Q, K count as 1 or 11.','crown'),
 t('faust',"Devil's Bargain",'Lasting','Legendary','Win: double your gold (gain at least 15). Loss: halve your gold (lose at least 4).','faustian-bargain'),
 t('pan',"Pan's Blessing",'Instant','Common','Restore 2 HP.','pan-soul'),
 t('third',"The Three",'Instant','Common','Draw a random remaining 3.','3rd'),
 t('fifth',"The Five",'Instant','Common','Draw a random remaining 5.','5th'),
 t('seventh',"The Seven",'Instant','Common','Draw a random remaining 7.','7th'),
 t('minium',"Humble Ace",'Instant','Common','Choose a face-up Ace. It counts as exactly 1 point until the round ends.','minium'),
 t('hammer',"Forge of Sacrifice",'Instant','Epic','Destroy all other Trump Cards in your inventory (at least 2). Receive one random Legendary Trump Card.','hammer'),
 t('trident',"Reaper’s Toll",'Lasting','Epic','Triple the current stake.','trump-025'),
 t('ambrosia',"Ambrosia",'Lasting','Rare','If you win, restore HP equal to the final stake instead of dealing damage.','trump-026'),
 t('lifeline',"Last Breath",'Lasting','Rare','For 3 rounds, each card draw has a 25% chance to grant a random Trump Card while HP is below 50%.','trump-027'),
 t('echo',"Echo of Fate",'Instant','Rare','Create a copy of the last Trump Card you used.','trump-028'),
 t('satchel',"Endless Satchel",'Lasting','Rare','Gain +1 Trump Card slot for the current Bind.','trump-029'),
 t('royal','Royal Trinity','Lasting','Legendary','If your hand contains J, Q and K, you win the round.','trump-030'),
 t('oracle','Oracle’s Vision','Instant','Epic','Turn the top two cards of the deck face up without drawing them.','trump-031'),
 t('cocoon','Alchemist’s Crucible','Lasting','Rare','Occupies one additional empty Trump slot each completed round, up to five slots total. Sell to receive a reward based on extra slots: Common, Rare, Epic, or a chosen Legendary.','trump-032'),
 t('market','Merchant’s Favor','Lasting','Epic','While held, gain one extra Trump offer in each Shop and your first reroll is free.','trump-033'),
 t('infernal',"Infernal Contract",'Instant','Legendary','Sacrifice half of your current HP to permanently gain +1 Trump slot.','trump-034'),
 t('lantern',"Lantern of Judgment",'Instant','Common','Choose one of your cards to learn whether the boss hidden card is higher or lower (ties count as higher).','trump-035')];
export const prices:Record<Rarity,number>={Common:3,Rare:5,Epic:8,Legendary:12};
export const randomItem=(items:Item[])=>{const weights={Common:60,Rare:25,Epic:12,Legendary:3};let n=random()*items.reduce((s,i)=>s+weights[i.rarity],0);return items.find(i=>(n-=weights[i.rarity])<0)??items[0];};
export const rerollCost=(n:number)=>n===0?1:n*2;

export function uniqueTrump(count:number):Item[]{const pool=[...trump],out:Item[]=[];while(pool.length&&out.length<count){const item=randomItem(pool);out.push(item);pool.splice(pool.indexOf(item),1);}return out;}

/** Half of the base price, rounded down; merchant discounts do not affect resale. */
export const sellPrice = (item: Item): number => Math.floor(prices[item.rarity] / 2);

export const occupiedSlots=(items:Item[])=>items.reduce((n,i)=>n+1+(i.id==='cocoon'?Math.min(4,Math.max(0,i.charges??0)):0),0);
export const passiveTrump=(i:Item)=>i.id==='cocoon'||i.id==='market';
export const cruciblePool=(i:Item)=>trump.filter(t=>t.rarity===(['Common','Common','Rare','Epic','Legendary'] as const)[Math.min(4,Math.max(0,i.charges??0))]);
export function growCrucibles(items:Item[],limit:number){for(const i of items)if(i.id==='cocoon'&&(i.charges??0)<4&&occupiedSlots(items)<limit){i.charges=(i.charges??0)+1;i.rewardId=i.charges<4?randomItem(cruciblePool(i)).id:undefined;}}

// Copies are visual slots of one linked inventory group; they cannot be sold independently.
export function crucibleSlots(items:Item[]):Item[]{return [...items,...items.flatMap(i=>i.id==='cocoon'?Array<Item>(Math.min(4,Math.max(0,i.charges??0))).fill(i):[])];}
export function cruciblePreview(i:Item):Item{return i.id!=='cocoon'?i:{...i,effect:i.effect+'\n'+((i.charges??0)>=4?'Reward: Choose Legendary':(i.charges??0)>0?'Reward: '+(cruciblePool(i).find(t=>t.id===i.rewardId)?.name??cruciblePool(i)[0]?.rarity??''):'Reward: None')+'\nSell price: 2 Gold (entire group)'};}
