import {playSound} from '../utils/audio';
import {gameSpeed} from '../game/settings';
import { screenPanel } from '../components/ScreenPanel';
import { createGoldText, createText, createButton, setInteractiveEnabled } from '../components/ui';
import { Container, Graphics, Ticker } from 'pixi.js';

export type BindStats = { wins: number; blackjacks: number; five: number; noDamage?: boolean; faustGold?: number; interest?: number };
export function bindGold(bind: number, stats: BindStats) {
  const clear = bind === 2 ? 5 : 3;
  const wins = stats.wins;
  const blackjack = stats.blackjacks;
  const five = stats.five * 2;
  const perfect = stats.noDamage === true ? 5 : 0;
  const faust = stats.faustGold ?? 0;
  const interest = stats.interest ?? 0;
  const payable = clear + wins + blackjack + five + perfect + interest;
  return { clear, wins, blackjack, five, perfect, faust, interest, payable, total: payable + faust };
}

export function rewardScreen(parent: Container, level: number, name: string,
  stats: BindStats, reward: ReturnType<typeof bindGold>, before: number,
  victory: boolean, onContinue: () => void, onMenu?:()=>void) {
  const root = new Container();
  parent.addChild(root);
  screenPanel(root, true);
  createText(root, victory ? 'VICTORY' : 'BIND CLEARED', 640, 75, 38);
  createText(root, `Level ${level} · ${name}`, 640, 121, 23);
  root.addChild(new Graphics().roundRect(310, 150, 660, 390, 16).fill(0x102b27)
    .stroke({ color: 0x9d8655, width: 1 }));
  const rows: [string,number,boolean][] = [
    ['Bind Clear', reward.clear, true],
    [`Five-card Charlie × ${stats.five}`, reward.five, true],
    [`Blackjack × ${stats.blackjacks}`, reward.blackjack, true],
    [`Rounds Won × ${stats.wins}`, reward.wins, true],
    ['Perfect Bind', reward.perfect, true],
    ["Devil's Bargain (already paid)", reward.faust, false],
    ['Jester Interest', reward.interest, true],
  ];
  const entries=rows.map(([label,value,payable],i)=>{
    const group=new Container();root.addChild(group);
    const y=173+i*37;
    createText(group,label,350,y,21,0xf6d49d,'left');
    const amount=createGoldText(group,'+0',895,y,23,0xe9bc59);
    group.addChild(new Graphics().rect(350,y+20,580,1).fill(0x446055));
    group.alpha=0;group.y=9;
    return {group,amount,value,payable};
  });
  createText(root,'TOTAL REWARD',350,455,23,0xf6d49d,'left');
  const total=createGoldText(root,'+0',895,455,30,0xe9bc59);
  createText(root,'NEW REWARD',350,501,19,0xaec9b9,'left');
  const payableTotal=createGoldText(root,'+0',895,501,24,0xe9bc59);
  const balance=createGoldText(root,String(before),640,580,34);
  createText(root,'YOUR GOLD',640,550,17,0xaec9b9);
  let confirmed=false;
  const proceed=createButton(root,victory?'Continue':'Visit Shop',640,646,()=>{
    if(confirmed)return;confirmed=true;onContinue();
  },{size:'sm'});
  setInteractiveEnabled(proceed,false);
  if(onMenu)createButton(root,'Main Menu',1100,646,onMenu,{size:'sm'});
  let elapsed=0;let lastSum=0;
  const duration=520, interval=600, delay=250;
  const tick=(ticker:Ticker)=>{
    if(root.destroyed){Ticker.shared.remove(tick);return;}
    elapsed+=Math.min(50,ticker.deltaMS)*gameSpeed();
    let sum=0,pay=0;
    entries.forEach(({group,amount,value,payable},i)=>{
      const p=Math.max(0,Math.min(1,(elapsed-delay-i*interval)/duration));
      const eased=1-Math.pow(1-p,3);
      group.alpha=Math.min(1,p*3);group.y=9*(1-eased);
      const n=Math.round(value*eased);
      amount.set(`+${n}`);sum+=n;if(payable)pay+=n;
    });
    if(sum>lastSum){playSound('cashing');lastSum=sum;}total.set(`+${sum}`);payableTotal.set(`+${pay}`);balance.set(String(before+pay));
    if(elapsed>=delay+(entries.length-1)*interval+duration){
      setInteractiveEnabled(proceed,true);Ticker.shared.remove(tick);
    }
  };
  Ticker.shared.add(tick);
  root.once('destroyed',()=>Ticker.shared.remove(tick));
  return root;
}
