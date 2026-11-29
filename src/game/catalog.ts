import {random} from './random';
export type Rarity='Common'|'Rare'|'Epic'|'Legendary';
export type Item={id:string;name:string;type:'Instant'|'Lasting';rarity:Rarity;effect:string;asset?:string};
const t=(id:string,name:string,type:'Instant'|'Lasting',rarity:Rarity,effect:string,asset?:string):Item=>({id,name,type,rarity,effect,asset:asset&&`/assets/trump-cards/${asset}.png`});
export const trump=[
 t('midas',"Midas' Greed",'Instant','Rare','Your opponent immediately draws 2 cards, even if they have ended their draw phase (up to 5 cards total).','midas-greed'),
 t('argus','Argus Slumber','Instant','Rare','Nullify a card in either hand.','argus'),
 t('trojan','Trojan Gift','Instant','Common','Give one of your cards to the opponent.','trojan'),
 t('moirai',"Moirai’s Shuffle",'Instant','Epic','Swap one card from each hand.','morirai'),
 t('defy','Defy the Fates','Instant','Common','Discard your latest draw and draw another.','defy-the-fate'),
 t('heaven','Heaven','Lasting','Epic','Target becomes 24; Blackjack disabled.','heaven'),
 t('tartarus','Tartarus','Lasting','Epic','Target becomes 18; Blackjack disabled.','tatarus'),
 t('anubis','Scales of Anubis','Lasting','Legendary','Lower valid score wins; higher bust wins. Blackjack disabled.','anubis'),
 t('rubicon','Crossing the Rubicon','Lasting','Rare','Double your bet.','rubicon'),
 t('ares',"Ares’ Spark",'Lasting','Common','Increase your bet by 2.','spark'),
 t('aegis','Aegis of Asterion','Lasting','Rare','Halve your HP loss.','asterion'),
 t('minotaur',"Minotaur’s Throne",'Lasting','Epic','Win ties.','throne'),
 t('gordian','Gordian Cut','Instant','Rare','Remove one active Lasting card.','gordian'),
 t('pandora',"Pandora’s Jar",'Instant','Rare','Receive two random Trump Cards.','pandora'),
 t('crown','Crown of Camelot','Lasting','Legendary','Your J, Q, K count as 1 or 11.','crown'),
 t('faust','Faustian Bargain','Lasting','Legendary','Win: +15 gold. Loss: -4 gold.','faustian-bargain'),
 t('pan','Pan’s Soul','Instant','Common','Restore 2 HP.','pan-soul'),
 t('third','The Third','Instant','Common','Draw a random remaining 3.','3rd'),
 t('fifth','The Fifth','Instant','Common','Draw a random remaining 5.','5th'),
 t('seventh','The Seventh','Instant','Rare','Draw a random remaining 7.','7th'),
 t('minium','Minium','Instant','Common','Choose a face-up Ace. It counts as exactly 1 point until the round ends.','minium'),
 t('hammer','Spiked Hammer','Instant','Epic','Destroy all other Trump Cards in your inventory (at least 2). Receive one random Legendary Trump Card.','hammer'),
 t('trident',"Poseidon's Trident",'Lasting','Epic','Triple the current stake.','trump-025'),
 t('ambrosia','Ambrosia of Olympus','Lasting','Rare','If you win, restore HP equal to half the final stake (rounded down).','trump-026'),
 t('lifeline',"Moirai's Lifeline",'Lasting','Rare','While your HP is exactly 1, each card draw has a 20% chance to grant a random Trump Card.','trump-027'),
 t('echo',"Echo of Hermes",'Instant','Rare','Create a copy of the last Trump Card you used.','trump-028'),
 t('satchel',"Hermes' Satchel",'Lasting','Rare','Gain +1 Trump Card slot for 3 rounds.','trump-029')];
export const prices:Record<Rarity,number>={Common:3,Rare:5,Epic:8,Legendary:12};
export const randomItem=(items:Item[])=>{const weights={Common:60,Rare:25,Epic:12,Legendary:3};let n=random()*items.reduce((s,i)=>s+weights[i.rarity],0);return items.find(i=>(n-=weights[i.rarity])<0)??items[0];};
export const rerollCost=(n:number)=>n===0?1:n*2;

export function uniqueTrump(count:number):Item[]{const pool=[...trump],out:Item[]=[];while(pool.length&&out.length<count){const item=randomItem(pool);out.push(item);pool.splice(pool.indexOf(item),1);}return out;}

/** Half of the base price, rounded down; merchant discounts do not affect resale. */
export const sellPrice = (item: Item): number => Math.floor(prices[item.rarity] / 2);
