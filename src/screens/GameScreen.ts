import {mobileMode} from '../components/MobileControls';
import {dragToDiscard} from '../utils/drag';
import {chooseLegendary} from '../components/LegendaryChoice';
import {gameSpeed} from '../game/settings';
import {playSound} from '../utils/audio';
import {clearChildren} from '../utils/display';
import {tween as animate,easeOutCubic as ease} from '../utils/animation';
import {SCREEN_WIDTH as W,SCREEN_HEIGHT as H} from '../components/ScreenPanel';
import {tr} from '../game/i18n';
import {deckOdds} from '../game/deckOdds';
import {HandNotice} from '../components/HandNotice';
import {random, newSeed, setSeed, normalizeSeed, validSeed, getRandomState, restoreRandomState} from '../game/random';
import { Application, Assets, Container, Graphics, Rectangle, Sprite, Text, Texture } from 'pixi.js';
import { PlayingCard, loadCardAssets } from '../components/PlayingCard';
import { makeDeck, evaluate, label, hasCrown, suits, ranks, key, type Card } from '../game/rules';
import { PLAYER_HP, LEVELS, STAND_LIMIT, BASE_STAKE, BINDS, roundDamage, shieldDamage, bossMaxHP, rollCurse, playerStandLimit, nullifyHighest, type Curse } from '../game/campaign';

const FONT = 'OranienViet, Georgia, serif';
const LEFT = 220;

const TABLE_W = 748;

function sleep(ms: number) { return new Promise<void>(resolve => setTimeout(resolve, ms/gameSpeed())); }

import {createText,createButton,setInteractiveEnabled,createPipMeter,createStandDots,tag} from '../components/ui';
import {goldCoin,layoutGoldCoin} from '../components/GoldCoin';
import {createGoldText} from '../components/ui';
import {StakeChips,type ChipKind} from '../components/StakeChips';
import {RunState} from '../game/state';
import {jesterInterest} from '../game/vouchers';
import {trump,randomItem,sellPrice,occupiedSlots,passiveTrump,cruciblePool,crucibleSlots,cruciblePreview,growCrucibles,type Item} from '../game/catalog';
import {itemCard} from '../components/ItemCard';
import {TrumpMotion} from '../components/TrumpMotion';
import {bindScreen} from './BindScreen';
import {shopScreen,type ShopSave} from './ShopScreen';
import {mainMenu} from './MainMenu';
import {readSave,writeSave,deleteSave,type GameSave,type SaveScreen} from '../game/save';
import {rewardScreen, bindGold, type BindStats} from './RewardScreen';
export async function gameScreen() {
  const app = new Application();
  await app.init({ background: 0x102b27, resizeTo: window, antialias: true, autoDensity: true, resolution: Math.min(devicePixelRatio, 2) });
  document.body.appendChild(app.canvas);
  await loadCardAssets();

  const scene = new Container();
  app.stage.addChild(scene);

  // Background and panels.
  scene.addChild(
    new Graphics().roundRect(12, 12, W - 24, H - 24, 26).fill(0x19423a).stroke({ color: 0x9d8655, width: 2 }),
    new Graphics().roundRect(24, 24, LEFT - 12, H - 48, 20).fill(0x173730).stroke({ color: 0x446055, width: 1 }),
    new Graphics().roundRect(LEFT + 8, 24, TABLE_W, H - 48, 20).fill(0x1b463d).stroke({ color: 0x446055, width: 1 })
  );

  // Left sidebar HUD.
  const stageName = createText(scene, '', 40, 58, 24, 0xf6d49d, 'left');
  const stageLevel = createText(scene, '', 40, 88, 15, 0xd8c394, 'left');
  createText(scene, 'BOSS', 40, 128, 18, 0xf6d49d, 'left');
  createText(scene, 'HP', 40, 151, 13, 0xaec9b9, 'left');
  const bossHPMeter = createPipMeter(scene, 40, 164, 12);
  createText(scene, 'Stand', 40, 191, 13, 0xaec9b9, 'left');
  const bossStandDots = createStandDots(scene, 103, 186);
  scene.addChild(new Graphics().rect(40, 214, 168, 1).fill(0x446055));
  createText(scene, 'STAKE', 124, 240, 14, 0xaec9b9);
  const chipHolder = await StakeChips.create(); chipHolder.position.set(124, 291); scene.addChild(chipHolder);
  let previousStake=BASE_STAKE;
  const stakeValue = createText(scene, `${BASE_STAKE} HP`, 124, 340, 18, 0xf6d49d);
  scene.addChild(new Graphics().rect(40, 367, 168, 1).fill(0x446055));
  createText(scene, 'PLAYER', 40, 395, 18, 0xf6d49d, 'left');
  createText(scene, 'HP', 40, 418, 13, 0xaec9b9, 'left');
  const playerHPMeter = createPipMeter(scene, 40, 431, PLAYER_HP);
  createText(scene, 'Stand', 40, 458, 13, 0xaec9b9, 'left');
  const playerStandDots = createStandDots(scene, 103, 453);
  const deckHint = createText(scene, 'Deck', 124, 653, 17, 0xc9a66c);

  // Center / table HUD.
  createText(scene, 'BOSS', LEFT + TABLE_W / 2, 100, 20);
  createText(scene, 'PLAYER', LEFT + TABLE_W / 2, 404, 20);
  const bossNotice = new HandNotice(scene, app.ticker, 790, 101, 'boss');
  const playerNotice = new HandNotice(scene, app.ticker, 790, 404, 'player');
  const bossScore = tag(scene, LEFT + TABLE_W / 2, 312);
  const bossEndLabel = createText(scene, '', LEFT + TABLE_W / 2, 76, 15, 0xd8c394);
  const playerScore = tag(scene, LEFT + TABLE_W / 2, 607);
  const status = createText(scene, '', LEFT + TABLE_W / 2, 349, 22, 0xffe5b3);
  const statusCoin=goldCoin(scene,0,349,21);statusCoin.visible=false;
  let statusWithCoin='';

  const bossLayer = new Container(), playerLayer = new Container(), pile = new Container(), flight = new Container();
  scene.addChild(bossLayer, playerLayer, pile, flight);

  // Draw pile.
  const pileX = 97, pileY = 552, pileScale = .48;
  pile.position.set(pileX, pileY); pile.scale.set(pileScale);
  const pileCards: PlayingCard[] = [];
  for (let i = 0; i < 5; i++) {
    const c = new PlayingCard({ rank: 'A', suit: 'spade' }, true);
    c.setAnimationEnabled(false); c.position.set(i * 2, -i * 4); pile.addChild(c); pileCards.push(c);
  }
  const revealedPile=new Container();pile.addChild(revealedPile);revealedPile.eventMode='none';let revealSignature='';
  pile.eventMode = 'static'; pile.cursor = 'pointer';
  deckHint.eventMode = 'static'; deckHint.cursor = 'pointer';

  // Buttons.
  const menuButton=createButton(scene,'Main Menu',124,690,()=>showMenu(),{size:'sm',width:100});
  const hit = createButton(scene, 'Hit', LEFT + 130, 652, () => { void playTurn('hit'); }, { size: 'sm' });
  const stand = createButton(scene, 'Stand', LEFT + 374, 652, () => { void playTurn('stand'); }, { size: 'sm' });
  const next = createButton(scene, 'End Bind', LEFT + 618, 652, () => { if (busy || selection || modal.visible) return; if (phase === 'done') void advance(); else if (phase === 'player') void endBind(); }, { size: 'sm' });

  // Deck overview modal.
  const modal = new Container(); modal.visible = false; scene.addChild(modal);
  const shade = new Graphics().rect(0, 0, W, H).fill({ color: 0x061511, alpha: .86 }); shade.eventMode = 'static'; shade.on('pointertap', () => closeDeck()); modal.addChild(shade);
  const panel = new Container(); panel.position.set(200, 78); panel.eventMode = 'static'; panel.hitArea = new Rectangle(0, 0, 880, 560); modal.addChild(panel);
  panel.addChild(new Graphics().roundRect(0, 0, 880, 560, 18).fill(0x19423a).stroke({ color: 0xc9a66c, width: 2 }));
  createText(panel, 'DECK OVERVIEW', 440, 34, 28);
  const summary = createText(panel, '', 440, 70, 17);
  const safeLabel = createText(panel, '', 235, 98, 18, 0x9cdda9);
  const bustLabel = createText(panel, '', 645, 98, 18, 0xf09282);
  const oddsBar = new Graphics(); panel.addChild(oddsBar);
  const grid = new Container(); panel.addChild(grid);
  const suitNames = ['Hearts', 'Diamonds', 'Clubs', 'Spades'];
  suits.forEach((_,row)=>createText(panel,suitNames[row],64,125+row*94+35,15,0xf6d49d,'left'));
  createText(panel, 'Bright: unseen  •  Faded: revealed', 440, 526, 16);
  createButton(panel, 'Close', 790, 524, closeDeck, { size: 'sm' });

  const run=new RunState();
  let seed=newSeed(); setSeed(seed); run.add(randomItem(trump));
  let levelCurse:Curse|undefined=rollCurse(2);
  scene.addChild(new Graphics().roundRect(980,24,276,672,20).fill(0x173730).stroke({color:0x446055,width:1}));
  const inventory=new Container();scene.addChild(inventory);
  const motionLayer=new Container();scene.addChild(motionLayer);
  const motion=new TrumpMotion(motionLayer,app.ticker);
  let starterPending=true;
  type Side='player'|'boss';
  let bossTrump:Item[]=[];
  let bindStarted=false;
  let bindStats:BindStats={wins:0,blackjacks:0,five:0,noDamage:true,faustGold:0};
  let rewardPaid=false;
  let drawCount:Record<Side,number>={player:0,boss:0};
  let pending:Record<Side,Item[]>={player:[],boss:[]};
  const bossEffects=new Set<Item>();
  let bossHiddenSlot=-1;
  let bossExtraRounds=0;
  let lastUsedTrump:Partial<Record<Side,Item>>={};
  const bossTrumpLimit=()=>3+(bossExtraRounds>0?1:0);
  const bossSlot=(i:number)=>({x:275+i*55,y:64});
  const playerTrumpSize=mobileMode()?66:58;
  const playerSlot=(i:number)=>({x:1033+(i%3)*82,y:116+Math.floor(i/3)*(mobileMode()?70:62)});
  const pinSize=32;
  const pinSlot=(side:Side,i:number)=>({x:1008+(i%7)*36,y:(side==='player'?453:555)+Math.floor(i/7)*36});
  const effectSide=(item:Item):Side=>bossEffects.has(item)?'boss':'player';
  const effectIds=(side:Side)=>[...new Set(run.active.filter(item=>effectSide(item)===side).map(item=>item.id))];
  const effectSlot=(side:Side,id:string)=>pinSlot(side,effectIds(side).indexOf(id));
  const owned=(id:string,side:Side)=>run.active.some(i=>i.id===id&&(bossEffects.has(i)===(side==='boss')));
  function syncSlots(){run.extra=owned('satchel','player')?1:0;bossExtraRounds=owned('satchel','boss')?1:0;}
  const roundRules=()=>({...run.rules,crown:false,crownSides:{player:owned('crown','player'),boss:owned('crown','boss')}});
  function resetBindRewards(newRun=false){bindStats={wins:0,blackjacks:0,five:0,noDamage:true,faustGold:0};rewardPaid=false;bindStarted=false;bossTrump=[];drawCount={player:newRun?0:drawCount.player,boss:0};pending={player:[],boss:[]};bossEffects.clear();bossHiddenSlot=-1;lastUsedTrump={};bossExtraRounds=0;run.extra=0;}
  const bossBlockedIds=['cocoon','market','oracle','lantern','infernal'];
  const bossGrantPool=()=>trump.filter(t=>!bossBlockedIds.includes(t.id));
  function sideSlotLimit(side:Side){return side==='player'?run.trumpLimit:bossTrumpLimit();}
  function sideBag(side:Side){return side==='player'?run.trump:bossTrump;}
  function hasTrumpSpace(side:Side,count=1){return occupiedSlots(sideBag(side))+count<=sideSlotLimit(side);}
  async function grantTrump(side:Side,item?:Item){
    const bag=sideBag(side);
    if(!hasTrumpSpace(side)) return false;
    let card={...(item??randomItem(trump))};
    if(side==='boss'&&bossBlockedIds.includes(card.id)) card={...randomItem(bossGrantPool())};
    const i=bag.length;
    bag.push(card);
    if(side==='player')hiddenSlot=i;else bossHiddenSlot=i;
    refresh();
    try{await motion.receive(card,side==='player'?playerSlot(i):bossSlot(i),side==='player'?playerTrumpSize:48);}
    finally{hiddenSlot=-1;bossHiddenSlot=-1;refresh();}
    return true;
  }
  async function deliver(side:Side){
    while(pending[side].length&&hasTrumpSpace(side)){
      const card=pending[side].shift()!;
      await grantTrump(side,card);
    }
    if(!hasTrumpSpace(side)) pending[side]=[];
  }
  async function countDraw(side:Side){
    const hp=side==='player'?playerHP:bossHP;
    if(hp*2<(side==='player'?run.maxHP:bossMaxHP(level,bind,run.curse))&&owned('lifeline',side)&&random()<.25&&hasTrumpSpace(side)) await grantTrump(side,randomItem(trump));
    if(++drawCount[side]%(side==='player'?run.drawInterval:5)===0&&hasTrumpSpace(side)) await grantTrump(side,randomItem(trump));
  }

    let flyingPin:string|undefined;
  let breakingPin:number|undefined;
  let hiddenSlot=-1;
  const goldLabel=createGoldText(scene,`${run.gold}`,1130,45,24);
  const promptLabel=createText(scene,'',1115,315,17);promptLabel.style.wordWrap=true;promptLabel.style.wordWrapWidth=250;
  let selection: {item:Item;first?:Card;armed:boolean}|undefined;
  const curseLabel=createText(scene,'',1118,654,15);curseLabel.style.wordWrap=true;curseLabel.style.wordWrapWidth=245;
  const useButton=createButton(scene,'Use',1055,381,()=>{}, { size: 'sm', width: 76 });
  const sellButton=createButton(scene,'Sell',1175,381,()=>{}, { size: 'sm', width: 76, coin:true });
  sellButton.removeAllListeners('pointertap');sellButton.on('pointertap',e=>{e.stopPropagation();void sellSelected();});sellButton.visible=false;
  async function sellSelected(){if(!selection||selection.armed||busy||phase!=='player'||modal.visible)return;const item=selection.item;selection=undefined;promptLabel.text=tr('');busy=true;try{const choice=item.id==='cocoon'&&(item.charges??0)>=4?await chooseLegendary(scene,cruciblePool(item)):undefined;if(run.sell(item,choice)){refresh();await deliver('player');}}finally{busy=false;refresh();}}
  useButton.removeAllListeners('pointertap');
  useButton.on('pointertap',e=>{e.stopPropagation();activate();});
  useButton.visible=false;
  function cancel(){selection=undefined;promptLabel.text=tr('');refresh();}
  scene.eventMode='static';scene.hitArea=new Rectangle(0,0,W,H);scene.on('pointertap',e=>{if(!selection)return;let node:Container|null=e.target as Container;while(node&&node!==scene){if(node===inventory||node===useButton||node===sellButton||node===playerLayer||node===bossLayer)return;node=node.parent;}cancel();});
  let oracleRevealed=new Set<string>();
  let lastDraw:Card|undefined;
  let discarded:Card[]=[];
  let screen:Container|undefined;
  let latestSave=readSave();
  let storageFailed=false;
  let inMenu=true;
  function checkpoint(where:SaveScreen,shop?:ShopSave){
    const snapshot:GameSave={version:1,screen:where,seed,rng:getRandomState(),level,bind,playerHP,bossHP,levelCurse,
      run:{gold:run.gold,deck:run.deck,trump:run.trump,curse:run.curse,active:run.active,extra:run.extra,permSlots:run.permSlots,voucherLevel:run.voucherLevel,voucherOffer:run.voucherOffer,vouchers:[...run.vouchers]},
      starterPending,bindStarted,rewardPaid,bindStats,bossTrump,drawCount,pending,bossEffects:run.active.flatMap((item,i)=>bossEffects.has(item)?[i]:[]),lastUsedTrump,bossExtraRounds,oracleRevealed:[...oracleRevealed],
      deck,player,boss,discarded,hidden:bossViews.filter(v=>v.faceDown).map(v=>key(v.card)),lastDrawIndex:lastDraw?player.indexOf(lastDraw):-1,
      drawingClosed,bossDrawingClosed,playerEndConfirmed,bossEndConfirmed,playerStands,bossStands,outcome,shop};
    // Clone to keep the last completed action independent of in-flight mutations.
    latestSave=JSON.parse(JSON.stringify(snapshot)) as GameSave;
    storageFailed=!writeSave(latestSave);
  }
  function showMenu(){
    if(busy)return;
    if(!inMenu&&scene.visible&&phase==='player'){selection=undefined;checkpoint('round');}
    inMenu=true;scene.visible=false;screen?.destroy({children:true});
    screen=mainMenu(app.stage,latestSave,()=>{if(latestSave)resumeRun(latestSave);},resetRun,storageFailed);resize();
  }
  function resumeRun(saved:GameSave){
    inMenu=false;screen?.destroy({children:true});screen=undefined;
    const s=JSON.parse(JSON.stringify(saved)) as GameSave;
    seed=s.seed;restoreRandomState(s.rng);Object.assign(run,new RunState(),s.run,{curse:s.run.curse,voucherOffer:s.run.voucherOffer,vouchers:new Set(s.run.vouchers)});
    level=s.level;run.level=level;bind=s.bind;playerHP=s.playerHP;bossHP=s.bossHP;levelCurse=s.levelCurse;
    starterPending=s.starterPending;bindStarted=s.bindStarted;rewardPaid=s.rewardPaid;bindStats={...s.bindStats,noDamage:s.bindStats.noDamage??(!s.bindStarted),faustGold:s.bindStats.faustGold??0};bossTrump=s.bossTrump;drawCount=s.drawCount;pending=s.pending;lastUsedTrump=s.lastUsedTrump??{};bossExtraRounds=s.bossExtraRounds??0;
    bossEffects.clear();s.bossEffects.forEach(i=>{if(run.active[i])bossEffects.add(run.active[i]);});syncSlots();
    deck=s.deck;oracleRevealed=new Set(s.oracleRevealed??[]);player=s.player;boss=s.boss;discarded=s.discarded;lastDraw=player[s.lastDrawIndex];
    drawingClosed=s.drawingClosed;bossDrawingClosed=s.bossDrawingClosed;playerEndConfirmed=s.playerEndConfirmed??s.drawingClosed;bossEndConfirmed=s.bossEndConfirmed??s.bossDrawingClosed;playerStands=s.playerStands;bossStands=s.bossStands;outcome=s.outcome;
    selection=undefined;promptLabel.text='';status.text='';statusWithCoin='';busy=false;phase='done';settlementChips=false;hiddenSlot=-1;bossHiddenSlot=-1;flyingPin=undefined;breakingPin=undefined;
    modal.visible=false;clearChildren(grid);bossNotice.reset();playerNotice.reset();
    clearChildren(playerLayer);clearChildren(bossLayer);playerViews.length=0;bossViews.length=0;
    const hidden=new Set(s.hidden);
    for(const [cards,views,layer,y] of [[player,playerViews,playerLayer,430],[boss,bossViews,bossLayer,134]] as const){
      const left=LEFT+(TABLE_W-(cards.length*112+(cards.length-1)*14))/2;
      cards.forEach((c,i)=>{const v=new PlayingCard(c,layer===bossLayer&&hidden.has(key(c)));v.position.set(left+i*126,y);layer.addChild(v);views.push(v);wireCard(v,c);});
    }
    if(s.screen==='bind')showBinds();
    else if(s.screen==='shop')showShop(s.shop);
    else if(s.screen==='reward')showRewards(true);
    else {scene.visible=true;if(s.screen==='nextRound')void start();else {phase='player';refresh();}}
    resize();
  }
  function showBinds(){inMenu=false;scene.visible=false;checkpoint('bind');screen?.destroy({children:true});screen=bindScreen(app.stage,level,bind,run.gold,()=>{screen?.destroy({children:true});screen=undefined;scene.visible=true;void start();},levelCurse,seed,resetRun,showMenu);resize();}
  function resetRun(value:string){
    const requested=normalizeSeed(value);if(requested&&!validSeed(requested))return;
    seed=requested||newSeed(); setSeed(seed);
    starterPending=true; resetBindRewards(true); Object.assign(run,new RunState()); run.curse=undefined; run.add(randomItem(trump)); levelCurse=rollCurse(2);
    level=1; run.level=level; bind=0; playerHP=PLAYER_HP; bossHP=bossMaxHP(1,0);
    deck=[];player=[];boss=[];discarded=[];lastDraw=undefined;selection=undefined;lastUsedTrump={};bossExtraRounds=0;
    clearChildren(playerLayer);clearChildren(bossLayer);playerViews.length=0;bossViews.length=0;modal.visible=false;clearChildren(grid);
    drawingClosed=false;bossDrawingClosed=false;playerEndConfirmed=false;bossEndConfirmed=false;playerStands=0;bossStands=0;
    outcome='playing'; busy=false; phase='done'; showBinds();
  }
  function showRewards(restoring=false){
    if(rewardPaid&&!restoring)return;
    if(!rewardPaid)bindStats.interest=run.vouchers.has('jester')?jesterInterest(run.gold):0;
    const reward=bindGold(bind,bindStats);
    const before=rewardPaid?run.gold-reward.payable:run.gold;
    if(!rewardPaid){rewardPaid=true;run.gold+=reward.payable;}
    scene.visible=false;checkpoint('reward');screen?.destroy({children:true});
    screen=rewardScreen(app.stage,level,BINDS[bind].name,bindStats,reward,before,outcome==='victory',()=>{if(outcome==='victory'){deleteSave();latestSave=undefined;showMenu();}else showShop();},showMenu);
    resize();
  }
  function showShop(saved?:ShopSave){scene.visible=false;screen?.destroy({children:true});screen=shopScreen(app.stage,run,()=>{screen?.destroy({children:true});screen=undefined;bind++;if(bind===BINDS.length){bind=0;level++;levelCurse=rollCurse(2);}run.level=level;resetBindRewards();run.resetRound();run.curse=bind===2?levelCurse:undefined;bossHP=bossMaxHP(level,bind,run.curse);outcome='playing';showBinds();},level,{get:()=>playerHP,heal:amount=>{const before=playerHP;playerHP=Math.min(run.maxHP,playerHP+amount);return playerHP-before;}},saved,state=>checkpoint('shop',state),showMenu);resize();}
  function refreshInventory(){
    clearChildren(inventory);
    goldLabel.set(`${run.gold}`);
    createText(inventory,`TRUMP CARDS · ${run.trumpUsed}/${run.trumpLimit}`,1115,82,17);
    createText(inventory,`Draws: ${drawCount.player%run.drawInterval}/${run.drawInterval}`,1115,273,13);
    createText(inventory,'BOSS TRUMPS',330,29,13);
    for(let i=0;i<Math.max(bossTrumpLimit(),bossTrump.length);i++){
      const {x,y}=bossSlot(i);inventory.addChild(new Graphics().roundRect(x-24,y-24,48,48,5).stroke({color:0x527367,width:1}));
      if(bossTrump[i]&&i!==bossHiddenSlot){const v=itemCard(inventory,bossTrump[i],x-24,y-24,48,()=>{});v.removeAllListeners('pointertap');}
    }
    createText(inventory,`Draws: ${drawCount.boss%5}/5`,560,44,13);

    for(let i=0;i<Math.max(run.trumpLimit,run.trumpUsed);i++){
      const size=playerTrumpSize;const slot=playerSlot(i),x=slot.x-size/2,y=slot.y-size/2;
      inventory.addChild(new Graphics().roundRect(x,y,size,size,5).stroke({color:0x527367,width:1}));
      const item=crucibleSlots(run.trump)[i];
      if(item && i!==hiddenSlot){
        const v=itemCard(inventory,cruciblePreview(item),x,y,size,()=>{});
        v.hitArea=new Rectangle(-7,-2,size+14,size+4);
        v.removeAllListeners('pointertap');
        const ready=()=>!busy&&phase==='player'&&!modal.visible&&!selection?.armed&&run.trump.includes(item);
        const useZone=new Rectangle(1001,355,108,52),sellZone=new Rectangle(1121,355,108,52);
        const useHighlight=new Graphics(),sellHighlight=new Graphics();useHighlight.eventMode=sellHighlight.eventMode='none';inventory.addChild(useHighlight,sellHighlight);
        const paint=(art:Graphics,zone:Rectangle,over:boolean)=>{art.clear();if(over)art.roundRect(zone.x,zone.y,zone.width,zone.height,8).stroke({color:0xffe29a,width:3});};
        const drop=(use:boolean)=>{if(!ready()||(use&&passiveTrump(item)))return;selection={item,armed:false};if(use)void activate();else void sellSelected();};
        const wasDragged=dragToDiscard(v,inventory,useZone,over=>paint(useHighlight,useZone,over&&!passiveTrump(item)),()=>drop(true),{zone:sellZone,onHover:over=>paint(sellHighlight,sellZone,over),onDrop:()=>drop(false)},ready);
        v.on('pointertap',e=>{e.stopPropagation();if(!wasDragged()&&ready())selectItem(item);});
        if(item.id==='cocoon'){const b=new Graphics().roundRect(x+size-18,y,18,16,4).fill(0x226bb0);inventory.addChild(b);createText(inventory,String(item.charges??0),x+size-9,y+8,11,0xffffff);}
        if(selection?.item===item)inventory.addChild(new Graphics().roundRect(x-2,y-2,size+4,size+4,6).stroke({color:0xffdf90,width:2}));
      }
    }
    // Independent owner sections; equal card IDs never merge across sides.
    for(const side of ['player','boss'] as const){
      const y=side==='player'?423:525;
      createText(inventory,side==='player'?'PLAYER LASTING':'BOSS LASTING',1115,y,15);
      inventory.addChild(new Graphics().rect(995,y+12,240,1).fill(0x446055));
      const ids=effectIds(side);
      if(!ids.length)createText(inventory,'No active effects',1115,y+31,13);
      ids.forEach((id,i)=>{
        const indices=run.active.flatMap((item,j)=>item.id===id&&effectSide(item)===side&&j!==breakingPin&&!(flyingPin===item.id&&j===run.active.length-1)?[j]:[]);
        if(!indices.length)return;
        const item=run.active[indices[0]],at=pinSlot(side,i),x=at.x-pinSize/2,y=at.y-pinSize/2;
        const v=itemCard(inventory,item,x,y,pinSize,()=>{});
        v.hitArea=new Rectangle(-7,-2,pinSize+14,pinSize+4);
        v.removeAllListeners('pointertap');
        v.on('pointertap',e=>{
          e.stopPropagation();
          if(selection?.armed&&selection.item.id==='gordian'&&!busy&&phase==='player'){
            void destroyPinned(item,indices[indices.length-1],at);
          }else if(selection)cancel();else promptLabel.text=tr(item.name)+' · '+tr(item.effect);
        });
        const badge=(value:number,right:boolean)=>{const b=new Container();b.position.set(x+(right?19:-2),y-3);b.eventMode='none';b.addChild(new Graphics().roundRect(0,0,15,14,4).fill(right?0x226bb0:0xd2a83f));createText(b,String(value),7.5,7,10,right?0xffffff:0x102b27);inventory.addChild(b);};
        if(indices.length>1)badge(indices.length,false);
        if(item.roundsLeft!==undefined)badge(item.roundsLeft,true);
      });
    }

    curseLabel.text=tr(run.curse?`${run.curse.name}\n${run.curse.effect}`:'');
    useButton.visible=!selection?.armed&&!busy&&phase==='player'&&!modal.visible;
    setInteractiveEnabled(useButton,!!selection&&!passiveTrump(selection.item)&&!busy&&phase==='player');
    sellButton.visible=useButton.visible;setInteractiveEnabled(sellButton,sellButton.visible&&!!selection);if(!selection)sellButton.setText('Sell');if(selection)sellButton.setText(selection.item.id==='cocoon'&&(selection.item.charges??0)>0?'Redeem':`Sell · ${sellPrice(selection.item)}`);
    scene.addChild(motionLayer,modal);
  }
  async function destroyPinned(item:Item,index:number,at:{x:number;y:number}){
    const prior=busy; busy=true; breakingPin=index; refresh(); await motion.burst(item,at,pinSize); bossEffects.delete(run.active[index]);run.active.splice(index,1); syncSlots(); breakingPin=undefined; await complete(); busy=prior; updateDrawingState();
  }
  async function complete(afterUse?:()=>Promise<void>){
    if(!selection)return;
    const item=selection.item,i=run.trump.indexOf(item);
    const prior=busy; busy=true;
    selection=undefined;promptLabel.text=tr('');
    hiddenSlot=i;flyingPin=item.type==='Lasting'?item.id:undefined;refresh();
    const target=item.type==='Lasting'?effectSlot('player',item.id):undefined;
    try { await motion.use(item,playerSlot(Math.max(0,i)),target,playerTrumpSize,pinSize); if(afterUse)await afterUse(); if(item.id!=='echo')lastUsedTrump.player={...item}; }
    finally {if(i>=0)run.trump.splice(i,1);hiddenSlot=-1;flyingPin=undefined;busy=true;refresh();}
    try{await deliver('player');}finally{busy=prior;refresh();}
  }
  const eligibleAce=(c:Card)=>c.rank==='A'&&!c.aceOne&&!c.nullified;
  function visibleAce(c:Card){return eligibleAce(c)&&([...playerViews,...bossViews].some(v=>v.card===c&&!v.faceDown));}
  function selectItem(item:Item){if(busy||phase!=='player'||modal.visible)return;if(selection?.item===item){cancel();return;}selection={item,armed:false};promptLabel.text=tr(item.effect);refresh();}
  async function activate(){
    if(!selection||selection.armed||busy||phase!=='player')return;
    const item=selection.item;if(passiveTrump(item)){cancel();return;}selection.armed=true;
    if(item.id==='hammer'){
      const others=run.trump.filter(c=>c!==item);
      if(others.length<2){cancel();promptLabel.text=tr('Requires at least 2 other Trump Cards');return;}
      busy=true;selection=undefined;promptLabel.text=tr('');
      try{
        const old=[...run.trump];const usedIndex=old.indexOf(item);hiddenSlot=usedIndex;refresh();
        await motion.use(item,playerSlot(usedIndex),undefined,playerTrumpSize,pinSize);
        run.trump.length=0;hiddenSlot=-1;refresh();
        await Promise.all(old.map((c,i)=>i===usedIndex?Promise.resolve():motion.burst(c,playerSlot(i),playerTrumpSize)));
        const rewardItem=randomItem(trump.filter(c=>c.rarity==='Legendary'));run.add(rewardItem);lastUsedTrump.player={...item};
        hiddenSlot=0;refresh();await motion.receive(rewardItem,playerSlot(0),playerTrumpSize);hiddenSlot=-1;await deliver('player');
      }finally{hiddenSlot=-1;busy=false;refresh();}
      return;
    }
    if(item.id==='echo'){
      const copy=lastUsedTrump.player?{...lastUsedTrump.player,charges:undefined}:undefined;
      if(!copy){cancel();promptLabel.text=tr('No Trump Card to copy');return;}
      busy=true;
      try{
        await complete();
        const index=run.trump.length;
        if(run.add(copy)){
          hiddenSlot=index;refresh();
          try{await motion.receive(copy,playerSlot(index),playerTrumpSize);lastUsedTrump.player={...copy};}
          finally{hiddenSlot=-1;refresh();}
        }else promptLabel.text=tr('Not enough gold or slots');
      }finally{busy=false;refresh();}
      return;
    }
    if(item.id==='oracle'){if(!deck.length){cancel();return;}await complete(async()=>{deck.slice(-2).forEach(c=>oracleRevealed.add(key(c)));refresh();});return;}
    if(item.id==='infernal'){if(playerHP<=1){cancel();promptLabel.text=tr('Cannot use at 1 HP');return;}busy=true;try{await complete(async()=>{playerHP=Math.max(1,playerHP-Math.max(1,Math.floor(playerHP/2)));run.permSlots+=1;});}finally{busy=false;refresh();}return;}
    if(item.id==='lantern'){const hiddenCard=bossViews.find(v=>v.faceDown)?.card;if(!hiddenCard){cancel();promptLabel.text=tr('No hidden boss card');return;}promptLabel.text=tr('Select one of your cards to compare');refresh();return;}
    if(item.type==='Lasting'){
      if((item.id==='satchel'||item.id==='lifeline')&&owned(item.id,'player')){cancel();return;}
      run.active.push(item);
      if(item.id==='satchel')run.extra=1;if(item.id==='lifeline')item.roundsLeft=3;
      await complete();
      updateDrawingState();
      return;
    }
    if(item.id==='pan'){if(playerHP>=run.maxHP){cancel();promptLabel.text=tr('HP already full');return;}await complete(()=>animateHeal('player'));return;}
    const rank=({third:'3',fifth:'5',seventh:'7'} as Record<string,Card['rank']>)[item.id];
    if(rank){
      const candidates=deck.map((c,i)=>({c,i})).filter(x=>x.c.rank===rank);
      if(!candidates.length||player.length>=5){cancel();promptLabel.text=tr('No eligible card or hand is full');return;}
      const index=candidates[Math.floor(random()*candidates.length)].i;busy=true;
      try{await complete();await deal('player',false,index);}finally{busy=false;updateDrawingState();refresh();}
      return;
    }
    if(item.id==='midas'){if(!deck.length||boss.length>=5){cancel();promptLabel.text=tr('Opponent cannot draw more cards');return;}busy=true;try{await complete();await forceMidasDraws('player');}finally{busy=false;updateDrawingState();}return;}
    if(item.id==='pandora'){busy=true;try{await complete();for(let j=0;j<2;j++)if(hasTrumpSpace('player'))await grantTrump('player',randomItem(trump.filter(t=>t.rarity==='Common'||t.rarity==='Rare')));}finally{busy=false;refresh();}return;}
    if(item.id==='defy'){const i=lastDraw?player.indexOf(lastDraw):-1;if(i<0||!deck.length){cancel();promptLabel.text=tr('No draw to replace');return;}busy=true;try{await complete();discarded.push(...player.splice(i,1));rebuildHands();await deal('player');}finally{busy=false;updateDrawingState();refresh();}return;}
    if(item.id==='minium'){if(![...player,...boss].some(visibleAce)){cancel();promptLabel.text=tr('No eligible face-up Ace');return;}promptLabel.text=tr('Select a face-up Ace');refresh();return;}
    promptLabel.text=tr(item.id==='gordian'?'Select an active effect':item.id==='trojan'?'Select one of your cards':item.id==='moirai'?'Select a card from either hand':item.id==='lantern'?'Select one of your cards to compare':'Select a card to destroy');refresh();
  }
  async function handTarget(c:Card){if(busy||phase!=='player')return;const side=player.includes(c)?player:boss;if(selection){if(!selection.armed){cancel();return;}const id=selection.item.id;if(id==='minium'){if(!visibleAce(c)){promptLabel.text=tr('Select an eligible face-up Ace');return;}c.aceOne=true;}else if(id==='argus'){side.splice(side.indexOf(c),1);discarded.push(c);}else if(id==='trojan'){if(side!==player||boss.length>=5||player.length<=1){cancel();return;}player.splice(player.indexOf(c),1);c.owner='boss';boss.push(c);}else if(id==='moirai'){if(!selection.first){selection.first=c;promptLabel.text=tr('Select a card from the other hand');return;}const a=selection.first;const other=player.includes(a)?player:boss;if(other===side){cancel();return;}const i=other.indexOf(a),j=side.indexOf(c);other[i]=c;side[j]=a;c.owner=other===player?'player':'boss';a.owner=side===player?'player':'boss';}else if(id==='lantern'){if(side!==player){promptLabel.text=tr('Select one of your cards to compare');return;}const hiddenCard=bossViews.find(v=>v.faceDown)?.card;if(!hiddenCard){cancel();promptLabel.text=tr('No hidden boss card');return;}const hiddenValue=singleCardValue(hiddenCard,'boss');const compareValue=singleCardValue(c,'player');status.text=tr(hiddenValue>=compareValue?'Hidden card is higher':'Hidden card is lower');}else {cancel();return;}rebuildHands();await complete();updateDrawingState();return;}if(side===player&&c.buff==='hologram'){c.delta=c.delta===2?-2:2;rebuildHands();refresh();}}
  function rebuildHands(){const hiddenKeys=new Set(bossViews.filter(v=>v.faceDown).map(v=>key(v.card)));for(const [cards,views,layer,y] of [[player,playerViews,playerLayer,430],[boss,bossViews,bossLayer,134]] as const){clearChildren(layer);views.length=0;const left=LEFT+(TABLE_W-(cards.length*112+(cards.length-1)*14))/2;cards.forEach((c,i)=>{const v=new PlayingCard(c,layer===bossLayer&&(run.curse?.id==='hidden'||hiddenKeys.has(key(c))));v.position.set(left+i*126,y);layer.addChild(v);views.push(v);wireCard(v,c);});}}
  function singleCardValue(card:Card, side:Side){
    const crown=owned('crown',side)&&['J','Q','K'].includes(card.rank);
    if(card.rank==='A') return card.aceOne?1:11;
    if(crown) return 11;
    if(['J','Q','K'].includes(card.rank)) return 10;
    return Number(card.rank);
  }
  function wireCard(v:PlayingCard,c:Card){v.eventMode='static';v.cursor='pointer';v.on('pointertap',e=>{e.stopPropagation();handTarget(c);});if(c.owner==='player'&&c.buff==='mirror'){let x=0;v.on('pointerdown',e=>{x=e.global.x;});v.on('pointerup',e=>{if(Math.abs(e.global.x-x)<15||busy||phase!=='player')return;const i=player.indexOf(c),j=Math.max(0,Math.min(player.length-1,i+(e.global.x>x?1:-1)));player.splice(i,1);player.splice(j,0,c);rebuildHands();refresh();});}}
  // Game state.
  let deck: Card[] = [], player: Card[] = [], boss: Card[] = [];
  let phase: 'dealing' | 'player' | 'boss' | 'done' = 'done';
  let busy = false;
  let drawingClosed = false;
  let bossDrawingClosed = false;
  let playerEndConfirmed = false, bossEndConfirmed = false;
  let playerStands = 0, bossStands = 0;
  let level = 1, bind = 0, playerHP = PLAYER_HP, bossHP: number = bossMaxHP(1,0);
  let outcome: 'playing' | 'cleared' | 'defeat' | 'victory' = 'playing';
  const playerViews: PlayingCard[] = [], bossViews: PlayingCard[] = [];

  function updateDeckView() {
    clearChildren(grid);
    const exposed = new Set([...playerViews, ...bossViews].filter(v => !v.faceDown).map(v => key(v.card)).concat(discarded.map(key), player.map(key)));
    const cols = new Map<string, number>();
    run.deck.forEach(card => {
      const i = suits.indexOf(card.suit) * 13 + (cols.get(card.suit) ?? 0);
      cols.set(card.suit, (cols.get(card.suit) ?? 0) + 1);
      const v = new PlayingCard({ ...card, owner: 'player' });
      v.setAnimationEnabled(true);
      v.scale.set(.44);
      v.position.set(128 + (i % 13) * 56, 125 + Math.floor(i / 13) * 94);
      v.setUnavailable(exposed.has(key(card)));
      grid.addChild(v);
      v.eventMode = 'none';
    });
    const odds = deckOdds(run.deck, exposed, player, roundRules());
    summary.text = tr(`${odds.total} unseen · ${run.deck.length - odds.total} revealed`);
    const canDraw = deck.length > 0 && player.length < 5 && odds.total > 0 && phase === 'player' && !drawingClosed;
    const safePercent = canDraw ? Math.round(1000 * odds.safe / odds.total) / 10 : 0;
    const bustPercent = 100 - safePercent;
    safeLabel.text = `${tr('Safe')}: ${canDraw ? safePercent.toFixed(1) + '%' : '—'}`;
    bustLabel.text = `${tr('Bust')}: ${canDraw ? bustPercent.toFixed(1) + '%' : '—'}`;
    oddsBar.clear().roundRect(128, 111, 720, 5, 2).fill(0x102b27);
    if (canDraw) {
      const width = 720 * odds.safe / odds.total;
      if (width > 0) oddsBar.rect(128, 111, width, 5).fill(0x78c991);
      if (width < 720) oddsBar.rect(128 + width, 111, 720 - width, 5).fill(0xd66b59);
    }
  }

  let deckTransition = 0;
  function deckPose(p: number) {
    shade.alpha = p;
    panel.alpha = p;
    const scale = .92 + .08 * p;
    panel.scale.set(scale);
    panel.position.set(640 - 440 * scale, 358 - 280 * scale + 16 * (1 - p));
  }
  function openDeck() {
    if (busy || modal.visible || !scene.visible) return;
    if (selection) cancel();
    updateDeckView();
    modal.visible = true;
    const token = ++deckTransition;
    deckPose(0);
    refresh();
    void animate(app.ticker, 260, p => { if (token === deckTransition) deckPose(ease(p)); });
  }
  function closeDeck() {
    if (!modal.visible) return;
    const token = ++deckTransition;
    const start = panel.alpha;
    void animate(app.ticker, 160, p => { if (token === deckTransition) deckPose(start * (1 - ease(p))); }).then(() => {
      if (token !== deckTransition) return;
      modal.visible = false;
      clearChildren(grid);
      refresh();
    });
  }
  pile.on('pointertap', openDeck);
  deckHint.on('pointertap', openDeck);
  window.addEventListener('keydown', e => { if (e.key === 'Escape') {selection=undefined;promptLabel.text=tr('');closeDeck();refresh();} });

  let settlementChips=false;
  function refresh() {
    const wasClosed=drawingClosed;
    syncDrawingState();
    if(wasClosed&&!drawingClosed&&status.text===tr('Use Trump Cards or End Bind'))status.text='';
    statusCoin.visible=!!statusWithCoin&&status.text===statusWithCoin;
    status.x=LEFT+TABLE_W/2;
    if(statusCoin.visible)layoutGoldCoin(status,statusCoin,LEFT+TABLE_W/2,349,21);
    else statusWithCoin='';
    const rules=roundRules();
    for(const v of [...playerViews,...bossViews])v.setCrownActive(hasCrown(v.card,rules));
    playerNotice.update(player.length>=2?evaluate(player,roundRules()).kind:undefined);
    bossNotice.update(boss.length>=2 && bossViews.length===boss.length && bossViews.every(v=>!v.faceDown)?evaluate(boss,roundRules()).kind:undefined);
    stageName.text = tr(BINDS[bind].name);
    stageLevel.text = tr(`Level ${level} / ${LEVELS}`);
    bossHPMeter.set(bossHP, bossMaxHP(level,bind,run.curse));
    playerHPMeter.set(playerHP,run.maxHP);
    bossStandDots.set(STAND_LIMIT - bossStands);
    bossEndLabel.text = tr(bossDrawingClosed && phase !== 'done' ? 'Boss · End Bind' : '');
    playerStandDots.set(playerStandLimit(run.curse) - playerStands,playerStandLimit(run.curse));
    if(!settlementChips){if(run.stake>previousStake&&phase!=='dealing')playSound('bind-increase');previousStake=run.stake;stakeValue.text=tr(`${run.stake} HP`);chipHolder.set(run.stake);}
    bossScore.set(boss.length ? bossViews.some(v=>v.faceDown)?bossViews.every(v=>v.faceDown)?'? points':`${evaluate(bossViews.filter(v=>!v.faceDown).map(v=>v.card),roundRules()).score} + ? points`:label(boss,roundRules()):'');
    playerScore.set(player.length ? label(player,roundRules()) : '');refreshInventory();
    pileCards.forEach((c, i) => c.visible = i < Math.ceil(deck.length / 52 * 5));
    const known=deck.slice(-2).reverse().filter(c=>oracleRevealed.has(key(c)));
    const signature=known.map(key).join(',');if(signature!==revealSignature){revealSignature=signature;clearChildren(revealedPile);known.slice().reverse().forEach((card,i)=>{const v=new PlayingCard(card,false);v.setAnimationEnabled(false);v.position.set(known.length===2&&i===0?96:0,known.length===2&&i===0?-22:0);revealedPile.addChild(v);});}
    deckHint.alpha = busy ? .4 : 1;
    pile.cursor = busy ? 'default' : 'pointer';
    setInteractiveEnabled(hit, !selection && !modal.visible && !busy && phase === 'player' && !drawingClosed && player.length < 5);
    setInteractiveEnabled(stand, !selection && !modal.visible && !busy && phase === 'player' && !drawingClosed && playerStands < playerStandLimit(run.curse));
    next.visible = phase !== 'done' || (!busy && (outcome === 'defeat' || outcome === 'victory'));
    setInteractiveEnabled(next, next.visible && !selection && !modal.visible && !busy && (phase === 'done' || phase === 'player'));
    setInteractiveEnabled(menuButton,!busy&&!modal.visible&&!selection);
    if(!inMenu&&scene.visible&&!busy&&phase==='player'&&!selection)checkpoint('round');
    const endLabel=phase === 'player' ? 'End Bind' : outcome === 'cleared' ? 'Visit Shop' : outcome === 'victory' || outcome === 'defeat' ? 'Restart Run' : 'New Round';
    next.setText(endLabel);
  }

  const tween = (ms: number, update: (p: number) => void) => animate(app.ticker, ms, update);

  async function flip(c: PlayingCard) {
    if (!c.faceDown) return;
    c.setAnimationEnabled(false);
    const x = c.x;
    await tween(220, p => {
      const s = Math.max(.02, Math.abs(Math.cos(Math.PI * p)));
      if (p >= .5 && c.faceDown) c.setFaceDown(false);
      c.scale.x = s; c.x = x + 56 * (1 - s);
    });
    c.scale.x = 1; c.x = x; c.setAnimationEnabled(true);
  }

  async function deal(to: 'player' | 'boss', hidden = false, index = deck.length-1) {
    hidden=hidden||(to==='boss'&&run.curse?.id==='hidden');
    const card = index>=0 ? deck.splice(index,1)[0] : undefined; if (!card) return; oracleRevealed.delete(key(card)); playSound('taking-card'); card.owner=to;if(to==='player'){lastDraw=card;if(card.buff==='lucky'&&random()<.25&&hasTrumpSpace('player'))run.add(randomItem(trump));}
    const cards = to === 'player' ? player : boss;
    const views = to === 'player' ? playerViews : bossViews;
    const layer = to === 'player' ? playerLayer : bossLayer;
    const y = to === 'player' ? 430 : 134;
    const c = new PlayingCard(card, true); c.setAnimationEnabled(false); flight.addChild(c);

    const n = views.length + 1;
    const handWidth = n * 112 + (n - 1) * 14;
    const left = LEFT + (TABLE_W - handWidth) / 2;
    const target = left + (n - 1) * 126;
    const old = views.map(v => v.x);
    const sx = pileX + 8 * pileScale, sy = pileY - 16 * pileScale;

    refresh();
    await tween(460, p => {
      const t = ease(p), s = pileScale + (1 - pileScale) * t;
      c.scale.set(s);
      c.position.set(sx + (target - sx) * t, sy + (y - sy) * t - 38 * Math.sin(Math.PI * p));
      c.rotation = .20 * Math.sin(Math.PI * p) * (to === 'player' ? 1 : -1);
      views.forEach((v, i) => v.x = old[i] + (left + i * 126 - old[i]) * t);
    });

    layer.addChild(c); c.position.set(target, y); c.scale.set(1); c.rotation = 0;
    views.push(c); cards.push(card);
    if (!hidden) await flip(c);wireCard(c,card);
    c.setAnimationEnabled(true);
    refresh();await countDraw(to);
  }

  async function bossUseTrump():Promise<boolean>{
    const score=evaluate(boss,roundRules()).score, kind=evaluate(boss,roundRules()).kind;
    const visibleBossCards=boss.filter(c=>bossViews.some(v=>v.card===c&&!v.faceDown));
    const lastBossCard=boss[boss.length-1];
    const eligible=(item:Item)=>{
      switch(item.id){
        case 'cocoon':case 'market':case 'oracle':case 'lantern':return false;
        case 'royal':return royalHand(boss);
        case 'hammer':return bossTrump.length>=3;
        case 'pan':return bossHP<=bossMaxHP(level,bind,run.curse)-2;
        case 'midas':return player.length<5&&deck.length>0;
        case 'echo':return !!lastUsedTrump.boss&&bossTrump.length<bossTrumpLimit();
        case 'minium':return boss.some(c=>visibleAce(c)&&evaluate(boss.map(a=>a===c?{...a,aceOne:true}:a),roundRules()).kind!=='bust'&&kind==='bust')||playerViews.some(v=>!v.faceDown&&eligibleAce(v.card)&&evaluate(player.map(a=>a===v.card?{...a,aceOne:true}:a),roundRules()).score<evaluate(player,roundRules()).score);
        case 'argus':return player.length>0||boss.length>0;
        case 'trojan':return visibleBossCards.length>0&&boss.length>1&&player.length<5&&score>roundRules().target-4;
        case 'moirai':return visibleBossCards.length>0&&player.length>0&&kind==='bust';
        case 'defy':return kind==='bust'&&visibleBossCards.includes(lastBossCard)&&deck.length>0;
        case 'gordian':return run.active.some(i=>!bossEffects.has(i));
        case 'pandora':return hasTrumpSpace('boss');
        case 'infernal':return bossHP>1; 
        case 'third':case 'fifth':case 'seventh':return boss.length<5&&score<=roundRules().target-7&&deck.some(c=>c.rank===({third:'3',fifth:'5',seventh:'7'} as Record<string,string>)[item.id]);
        case 'heaven':return kind==='bust'&&score<=26;
        case 'tartarus':return score<=16&&score>=13;
        case 'anubis':return score<=13;
        case 'trident':case 'rubicon':case 'ares':return kind==='xi-dach'||kind==='five'||(kind==='normal'&&score>=19);
        case 'crown':return boss.some(c=>['J','Q','K'].includes(c.rank));
        case 'satchel':return !owned('satchel','boss');
        case 'ambrosia':return bossHP<bossMaxHP(level,bind,run.curse)&&kind!=='bust'&&(kind!=='normal'||score>=17);
        case 'lifeline':return bossHP*2<bossMaxHP(level,bind,run.curse)&&!owned('lifeline','boss');
        case 'faust':return false;
        default:return item.type==='Lasting';
      }
    };
    const choices=bossTrump.map((item,i)=>({item,i})).filter(({item})=>eligible(item));
    if(!choices.length)return false;
    const {item,i}=choices[Math.floor(random()*choices.length)];
    const from=bossSlot(i);bossHiddenSlot=i;status.text=tr(`Boss uses ${item.name}`);
    let target:{x:number;y:number}|undefined;
    if(item.type==='Lasting'){
      const effect={...item};bossEffects.add(effect);run.active.push(effect);flyingPin=item.id;target=effectSlot('boss',item.id);
      if(item.id==='satchel')bossExtraRounds=1;if(item.id==='lifeline')effect.roundsLeft=3;
    }
    refresh();try{await motion.use(item,from,target,48,pinSize);}finally{bossTrump.splice(i,1);bossHiddenSlot=-1;flyingPin=undefined;refresh();}
    const pick=<T,>(a:T[])=>a[Math.floor(random()*a.length)];
    if(item.id==='hammer'){const old=[...bossTrump];bossTrump=[];refresh();await Promise.all(old.map((c,j)=>motion.burst(c,bossSlot(j),48)));if(hasTrumpSpace('boss'))await grantTrump('boss',randomItem(trump.filter(c=>c.rarity==='Legendary')));lastUsedTrump.boss={...item};}
    if(item.id==='echo'){const copy=lastUsedTrump.boss?{...lastUsedTrump.boss}:undefined;if(copy&&bossTrump.length<bossTrumpLimit()){bossTrump.push(copy);lastUsedTrump.boss={...copy};bossHiddenSlot=bossTrump.length-1;refresh();await motion.receive(copy,bossSlot(bossHiddenSlot),48);bossHiddenSlot=-1;refresh();}return true;}
    if(item.id==='pan')await animateHeal('boss');
    if(item.id==='midas')await forceMidasDraws('boss');
    if(item.id==='minium'){const own=boss.filter(c=>visibleAce(c)&&kind==='bust'&&evaluate(boss.map(a=>a===c?{...a,aceOne:true}:a),roundRules()).kind!=='bust');const targets=own.length?own:playerViews.filter(v=>!v.faceDown&&eligibleAce(v.card)&&evaluate(player.map(a=>a===v.card?{...a,aceOne:true}:a),roundRules()).score<evaluate(player,roundRules()).score).map(v=>v.card);if(targets.length){pick(targets).aceOne=true;rebuildHands();}}
    if(item.id==='argus'){const targets=[...player,...boss];if(targets.length){const victim=pick(targets);(player.includes(victim)?player:boss).splice((player.includes(victim)?player:boss).indexOf(victim),1);discarded.push(victim);rebuildHands();}}
    if(item.id==='trojan'){const c=pick(visibleBossCards);boss.splice(boss.indexOf(c),1);c.owner='player';player.push(c);rebuildHands();}
    if(item.id==='moirai'){const a=pick(visibleBossCards),b=pick(player);boss[boss.indexOf(a)]=b;player[player.indexOf(b)]=a;a.owner='player';b.owner='boss';rebuildHands();}
    if(item.id==='defy'){discarded.push(boss.pop()!);rebuildHands();await deal('boss');}
    if(item.id==='gordian'){const victim=pick(run.active.filter(c=>!bossEffects.has(c)));const k=run.active.indexOf(victim);const at=effectSlot('player',victim.id);breakingPin=k;refresh();await motion.burst(victim,at,pinSize);run.active.splice(k,1);syncSlots();breakingPin=undefined;}
    if(item.id==='pandora'){for(let j=0;j<2;j++)if(hasTrumpSpace('boss'))await grantTrump('boss',randomItem(trump.filter(t=>t.rarity==='Common'||t.rarity==='Rare')));}
    if(item.id==='infernal'){bossHP=Math.max(1,bossHP-Math.max(1,Math.floor(bossHP/2)));bossExtraRounds+=1;}
    const rank=({third:'3',fifth:'5',seventh:'7'} as Record<string,string>)[item.id];
    if(rank){const candidates=deck.map((c,i)=>({c,i})).filter(x=>x.c.rank===rank);if(candidates.length)await deal('boss',false,pick(candidates).i);}
    if(item.id!=='faust'&&item.id!=='echo')lastUsedTrump.boss={...item};
    await deliver('boss');refresh();return true;
  }


  function royalHand(hand:Card[]){return ['J','Q','K'].every(rank=>hand.some(c=>c.rank===rank&&!c.nullified));}
  function playerTerminal() { return (owned('royal','player')&&royalHand(player))||evaluate(player,roundRules()).kind !== 'normal'; }
  function bossTerminal() { return (owned('royal','boss')&&royalHand(boss))||evaluate(boss,roundRules()).kind !== 'normal'; }
  function updateBossDrawingState() {
    bossDrawingClosed = bossEndConfirmed || bossTerminal() || !deck.length;
  }

  type DamageChip={side:Side;kind:ChipKind;blocked:boolean;noticeSide?:Side;noticeKind?:string};
  // Display the exact pre-shield stake and bonuses, then consume only actual damage.
  function damageChips(side:Side,raw:number,actual:number,winnerKind:string,loserKind:string):DamageChip[]{
    const burnBonus=winnerKind==='xi-dach'||winnerKind==='five'?2:0;
    const bustBonus=loserKind==='bust'&&raw>run.stake?1:0;
    const burn=raw>=run.stake+bustBonus+burnBonus?burnBonus:0;
    const kinds:ChipKind[]=[...Array<ChipKind>(Math.max(0,raw-bustBonus-burn)).fill('base'),...Array<ChipKind>(bustBonus).fill('bust'),...Array<ChipKind>(burn).fill('blackjack')];
    return kinds.map((kind,i)=>({side,kind,blocked:i>=actual,noticeSide:kind==='bust'?side:kind==='blackjack'?(side==='player'?'boss':'player'):undefined,noticeKind:kind==='bust'?'bust':kind==='blackjack'?winnerKind:undefined}));
  }
  async function animateAmbrosia(side:Side){
    settlementChips=true;const count=Math.max(0,Math.floor(run.stake));
    const meter=side==='player'?playerHPMeter:bossHPMeter;
    const cap=side==='player'?run.maxHP:bossMaxHP(level,bind,run.curse);
    const gap=Math.min(4,168/(cap*2)),width=Math.min(19,(168-(cap-1)*gap)/cap);
    try{chipHolder.set(count);await tween(180,p=>{for(const c of chipHolder.children)c.scale.x=Math.max(.03,1-p);});
      chipHolder.set(Array<ChipKind>(count).fill('hp'));
      await tween(180,p=>{for(const c of chipHolder.children)c.scale.x=Math.max(.03,p);});
      for(let i=0;i<count;i++){const hp=side==='player'?playerHP:bossHP;if(hp>=cap)break;
        const from=chipHolder.source(i),target={x:meter.wrap.x+hp*(width+gap)+width/2,y:meter.wrap.y+5};
        const chip=chipHolder.chip(chipHolder.chipSize,'hp');chipHolder.hide(i);motionLayer.addChild(chip);
        try{await tween(280,p=>{const t=ease(p);chip.position.set(from.x+(target.x-from.x)*t+26*Math.sin(Math.PI*p),from.y+(target.y-from.y)*t);chip.scale.set(1-.6*p);});}finally{chip.destroy({children:true});}
        if(side==='player')playerHP=Math.min(cap,playerHP+1);else bossHP=Math.min(cap,bossHP+1);
        meter.set(side==='player'?playerHP:bossHP,cap);stakeValue.text=tr(`${count-i-1} HP`);
      }
    }finally{chipHolder.set([]);stakeValue.text=tr('0 HP');}
  }
  async function animateHeal(side:Side,amount=2,source?:{x:number;y:number}){
    const meter=side==='player'?playerHPMeter:bossHPMeter;
    const capacity=side==='player'?run.maxHP:bossMaxHP(level,bind,run.curse);
    const initial=side==='player'?playerHP:bossHP;
    const gap=Math.min(4,168/(capacity*2));
    const width=Math.min(19,(168-(capacity-1)*gap)/capacity);
    const targets=Array.from({length:Math.max(0,Math.min(amount,capacity-initial))},(_,i)=>({x:meter.wrap.x+Math.min(capacity-1,initial+i)*(width+gap)+width/2,y:meter.wrap.y+5}));
    await motion.heal(targets,()=>{
      if(side==='player')playerHP=Math.min(capacity,playerHP+1);else bossHP=Math.min(capacity,bossHP+1);
      meter.set(side==='player'?playerHP:bossHP,capacity);
    },source);
  }
  async function animateDamage(side:Side, plan:DamageChip[], indices:number[], onImpact:()=>void) {
    const meter=side==='player'?playerHPMeter:bossHPMeter;
    const capacity=side==='player'?run.maxHP:bossMaxHP(level,bind,run.curse);
    const gap=Math.min(4,168/(capacity*2));
    const width=Math.min(19,(168-(capacity-1)*gap)/capacity);
    const originX=meter.wrap.x;
    for(const i of indices){
      const entry=plan[i];if(entry.blocked)continue;
      const initial=side==='player'?playerHP:bossHP;
      // Leave excess chips on the stake table until settlement cleanup.
      if(initial<=0)break;
      const target={x:originX+(initial-1)*(width+gap)+width/2,y:meter.wrap.y+5};
      const source=chipHolder.source(i);const chip=chipHolder.chip(chipHolder.chipSize,entry.kind);
      chipHolder.hide(i);motionLayer.addChild(chip);
      try{await tween(230,p=>{const t=p*p;chip.position.set(source.x+(target.x-source.x)*t+36*Math.sin(Math.PI*p),source.y+(target.y-source.y)*t);chip.rotation=p*Math.PI*2;chip.scale.set(1-.65*p);});}
      finally{chip.destroy({children:true});}
      if(side==='player')playerHP=Math.max(0,playerHP-1);else bossHP=Math.max(0,bossHP-1);
      meter.set(side==='player'?playerHP:bossHP,capacity);
      playSound('damage');onImpact();
      const impact=new Graphics().circle(0,0,8).stroke({color:0xffdf8a,width:2});impact.position.set(target.x,target.y);motionLayer.addChild(impact);
      try{await tween(160,p=>{meter.wrap.x=originX+7*Math.sin(p*Math.PI*6)*(1-p);impact.scale.set(1+p*1.5);impact.alpha=1-p;});}
      finally{meter.wrap.x=originX;impact.destroy();}
    }
  }
  async function animateSettlement(plan:DamageChip[]){
    settlementChips=true;
    try{
      chipHolder.set(plan.map(c=>c.kind));
      const bonuses=plan.map((c,i)=>({c,i})).filter(({c})=>c.noticeKind);
      let total=plan.length-bonuses.length;
      stakeValue.text=tr(`${total} HP`);
      for(const {i} of bonuses)chipHolder.hide(i);
      for(const {c,i} of bonuses){
        const notice=c.noticeSide==='player'?playerNotice:bossNotice;
        notice.hold(c.noticeKind!);
        const from={x:notice.x,y:notice.y},to=chipHolder.source(i);
        const chip=chipHolder.chip(chipHolder.chipSize,c.kind);motionLayer.addChild(chip);
        try{await tween(360,p=>{const t=ease(p);chip.position.set(from.x+(to.x-from.x)*t,from.y+(to.y-from.y)*t-55*Math.sin(Math.PI*p));chip.rotation=p*Math.PI*2;chip.scale.set(.65+.35*p);});}
        finally{chip.destroy({children:true});}
        const landed=chipHolder.children[i];if(landed)landed.visible=true;
        playSound('bind-increase');stakeValue.text=tr(`${++total} HP`);
      }
      if(bonuses.length)await sleep(350);
      playerNotice.release();bossNotice.release();
      const blocked=plan.map((c,i)=>({c,i})).filter(({c})=>c.blocked);
      if(blocked.length){
        await tween(150,p=>{for(const {i} of blocked){const chip=chipHolder.children[i];if(chip)chip.scale.x=Math.max(.03,1-p);}});
        for(const {i} of blocked)chipHolder.replace(i,'shield');
        await tween(220,p=>{for(const {i} of blocked){const chip=chipHolder.children[i];if(chip){chip.scale.x=Math.max(.03,p);chip.scale.y=1+.18*Math.sin(Math.PI*p);}}});
        await sleep(250);
        await tween(220,p=>{for(const {i} of blocked){const chip=chipHolder.children[i];if(chip){chip.alpha=1-p;chip.scale.set(1+.3*p);}}});
        for(const {i} of blocked)chipHolder.hide(i);
      }
      let remaining=plan.filter(c=>!c.blocked).length;
      stakeValue.text=tr(`${remaining} HP`);
      const onImpact=()=>{remaining=Math.max(0,remaining-1);stakeValue.text=tr(`${remaining} HP`);};
      await Promise.all((['player','boss'] as const).map(side=>animateDamage(side,plan,plan.map((c,i)=>c.side===side?i:-1).filter(i=>i>=0),onImpact)));
    }finally{playerNotice.release();bossNotice.release();chipHolder.set([]);stakeValue.text=tr(`0 HP`);}
  }

  async function finish() {
    if (phase === 'done') return;
    phase = 'done'; busy = true;
    const playerTie=owned('minotaur','player'),bossTie=owned('minotaur','boss');
    const base=roundDamage(player,boss,roundRules(),run.stake,owned('aegis','player'),playerTie&&!bossTie);
    const reversed= bossTie&&!playerTie ? roundDamage(boss,player,roundRules(),run.stake,owned('aegis','boss'),true):undefined;
    const royalPlayer=owned('royal','player')&&royalHand(player),royalBoss=owned('royal','boss')&&royalHand(boss);
    const royalResult=Number(royalPlayer)-Number(royalBoss);
    const result=royalResult|| (reversed?-reversed.result:base.result);
    let playerDamage=reversed? (owned('aegis','player')?shieldDamage(reversed.bossDamage):reversed.bossDamage):base.playerDamage;
    let bossDamage=reversed?reversed.playerDamage:owned('aegis','boss')&&base.result>0?shieldDamage(base.bossDamage):base.bossDamage;
    const handKind=evaluate(player,roundRules()).kind;
    if(result>0)bindStats.wins++;
    if(handKind==='xi-dach')bindStats.blackjacks++;
    if(handKind==='five')bindStats.five++;
    const beforeGold=run.gold;if(result>0&&owned('faust','player')){const gain=Math.max(15,run.gold);run.gold+=gain;bindStats.faustGold=(bindStats.faustGold??0)+gain;}else if(result<0&&owned('faust','player'))run.gold=Math.max(0,run.gold-Math.max(4,Math.ceil(run.gold/2)));for(const c of player){if(c.buff==='lucky'&&random()<.2)run.gold+=5;if(c.buff==='hologram'&&random()<.25)run.deck=run.deck.filter(d=>key(d)!==key(c));}
    if(result<0&&run.curse?.id==='gold')run.gold=Math.max(0,run.gold-1);
    refresh();
    const raw= reversed ? roundDamage(boss,player,roundRules(),run.stake,false,true) : roundDamage(player,boss,roundRules(),run.stake,false,playerTie&&!bossTie);
    let rawPlayer=reversed?raw.bossDamage:raw.playerDamage,rawBoss=reversed?raw.playerDamage:raw.bossDamage;
    if(royalResult){const bk=evaluate(boss,roundRules()).kind;rawPlayer=royalResult<0?run.stake+(handKind==='bust'?1:0)+(bk==='five'||bk==='xi-dach'?2:0):0;rawBoss=royalResult>0?run.stake+(bk==='bust'?1:0)+(handKind==='five'||handKind==='xi-dach'?2:0):0;}
    playerDamage=owned('aegis','player')?shieldDamage(rawPlayer):rawPlayer;bossDamage=owned('aegis','boss')?shieldDamage(rawBoss):rawBoss;
    if(result>0&&owned('ambrosia','player'))rawBoss=bossDamage=0;
    if(result<0&&owned('ambrosia','boss'))rawPlayer=playerDamage=0;
    const bossKind=evaluate(boss,roundRules()).kind;
    const plan=[...damageChips('player',rawPlayer,playerDamage,bossKind,handKind),...damageChips('boss',rawBoss,bossDamage,handKind,bossKind)];
    if(playerDamage>0)bindStats.noDamage=false;
    const playerBeforeHP=playerHP,bossBeforeHP=bossHP;
    const winner:Side|undefined=result>0?'player':result<0?'boss':undefined;
    if(winner&&owned('ambrosia',winner))await animateAmbrosia(winner);else await animateSettlement(plan);
    const actualPlayerLoss=Math.max(0,playerBeforeHP-playerHP),actualBossLoss=Math.max(0,bossBeforeHP-bossHP);
    // Only the winner who owns Ambrosia heals; bonuses and shields do not change the stake.

    const damage = actualPlayerLoss && actualBossLoss ? `Player loses ${actualPlayerLoss} HP · Boss loses ${actualBossLoss} HP` : actualPlayerLoss ? `Player loses ${actualPlayerLoss} HP` : actualBossLoss ? `Boss loses ${actualBossLoss} HP` : 'No damage';
    if (playerHP === 0) {
      outcome = 'defeat'; status.text = tr(`Game Over · ${damage}`);
    } else if (bossHP === 0) {
      if(bind===BINDS.length-1&&run.vouchers.has('medicine'))playerHP=Math.min(run.maxHP,playerHP+1);
      outcome = level === LEVELS && bind === BINDS.length - 1 ? 'victory' : 'cleared';
      status.text = tr(`${outcome === 'victory' ? 'Victory!' : 'Bind cleared!'} · ${damage}`);
    } else {
      status.text = tr(`${result > 0 ? 'You win!' : result < 0 ? 'Boss wins!' : 'Draw!'} · ${damage}`);
    }
    if(run.gold!==beforeGold){status.text+=` · ${run.gold-beforeGold>0?'+':''}${run.gold-beforeGold}`;statusWithCoin=status.text;}
    refresh();
    // Keep the result and updated HP visible before clearing lasting effects.
    await sleep(1800);
    const priorSlots=run.trumpUsed;growCrucibles(run.trump,run.trumpLimit);refresh();
    for(let i=priorSlots;i<run.trumpUsed;i++){const copy=crucibleSlots(run.trump)[i];if(copy)await motion.receive(copy,playerSlot(i),playerTrumpSize);}
    for(const item of run.active)if(item.id==='lifeline')item.roundsLeft=(item.roundsLeft??3)-1;
    const keep=(item:Item)=>outcome==='playing'&&(item.id==='satchel'||(item.id==='lifeline'&&(item.roundsLeft??0)>0));
    const expired=run.active.filter(i=>!keep(i));
    const pins=expired.filter((i,j)=>expired.findIndex(t=>t.id===i.id&&effectSide(t)===effectSide(i))===j&&!run.active.some(t=>t.id===i.id&&effectSide(t)===effectSide(i)&&keep(t))).map(item=>({item,at:effectSlot(effectSide(item),item.id)}));
    run.active=run.active.filter(keep);for(const item of expired)bossEffects.delete(item);
    syncSlots();refresh();
    await Promise.all(pins.map(({item,at})=>motion.burst(item,at,pinSize)));
    busy = false;
    if (outcome === 'cleared' || outcome === 'victory') { showRewards(); return; }
    if (outcome === 'defeat') { deleteSave();latestSave=undefined;refresh(); return; }
    checkpoint('nextRound');
    await advance();
  }

  function syncDrawingState(){updateBossDrawingState();drawingClosed=playerEndConfirmed||playerTerminal()||!deck.length;}
  function updateDrawingState(){syncDrawingState();if(drawingClosed)status.text=tr('Use Trump Cards or End Bind');else if(status.text===tr('Use Trump Cards or End Bind'))status.text='';refresh();}
  // The caster determines the opponent; both sides use the same effect.
  async function forceMidasDraws(caster: Side) {
    const opponent: Side = caster === 'player' ? 'boss' : 'player';
    const hand = opponent === 'boss' ? boss : player;
    for (let i = 0; i < 1 && deck.length && hand.length < 5; i++) {
      await deal(opponent);
    }
  }
  async function endBind(){
    // Passing while automatically locked (Bust, Blackjack, five cards or
    // empty deck) is not a voluntary surrender of future drawing rights.
    // Keep a genuine earlier confirmation, but allow Trump recovery otherwise.
    if (!playerTerminal() && deck.length > 0 && player.length < 5) playerEndConfirmed=true;
    busy=true;phase='boss';refresh();
    const bossUsedTrump=await bossUseTrump();
    updateBossDrawingState();
    if (!bossDrawingClosed) {
      while(!bossTerminal()&&deck.length&&boss.length<5&&evaluate(boss,roundRules()).kind==='normal'&&evaluate(boss,roundRules()).score<17){await deal('boss');}
      if(!bossTerminal()&&deck.length)bossEndConfirmed=true;
      updateBossDrawingState();
    }
    // End Bind closes drawing, not the right to respond to a Trump.
    if(bossUsedTrump){
      phase='player';busy=false;
      status.text=tr('Boss used a Trump Card. Respond or End Bind.');
      refresh();return;
    }
    await settle();
  }
  async function settle() {
    phase = 'boss'; busy = true; status.text = tr('Revealing hands…'); refresh();
    for (const c of bossViews) await flip(c);
    if(run.curse?.id==='nullify'){nullifyHighest(player,roundRules());nullifyHighest(boss,roundRules());rebuildHands();for(const c of bossViews)await flip(c);}
    await finish();
  }

  async function playTurn(action: 'hit' | 'stand') {
    syncDrawingState();
    if (drawingClosed || selection || busy || modal.visible || phase !== 'player' || (action === 'stand' && playerStands >= playerStandLimit(run.curse)) || (action === 'hit' && player.length >= 5)) return;
    busy = true; phase = 'boss'; status.text = tr('');
    refresh();

    if (action === 'hit') {await deal('player');if(run.curse?.id==='double'&&random()<1/4&&player.length<5&&deck.length)await deal('player');} else playerStands++;

    await bossUseTrump();
    // Each side closes its own draw phase independently.
    updateBossDrawingState();
    if (!bossDrawingClosed) {
      status.text = tr('Boss is thinking…'); refresh();
      await sleep(400);
      const score = evaluate(boss,roundRules()).score;
      // A strong hand may End Bind immediately; after two stands, the boss
      // chooses End Bind instead of drawing unnecessarily on a strong hand.
      if (score >= roundRules().target || (score >= 17 && bossStands >= STAND_LIMIT)) {
        bossEndConfirmed = true;updateBossDrawingState();
      } else if (score >= 17) {
        bossStands++;
      } else if (deck.length && boss.length < 5) {
        await deal('boss');
      }
    }
    await sleep(350);
    phase = 'player'; busy = false; status.text = tr('');
    updateDrawingState();
    refresh();
  }

  async function advance() {
    if (outcome === 'defeat' || outcome === 'victory') {
      showMenu();return;
    } else if (outcome === 'cleared') {
      showShop();return;
    }
    outcome = 'playing';
    await start();
  }

  async function start() {
    if (busy) return;
    busy = true; phase = 'dealing'; settlementChips=false;

    // End Bind confirmations belong to the previous round, never the new deal.
    playerEndConfirmed=false; bossEndConfirmed=false;
    drawingClosed=false; bossDrawingClosed=false; playerStands = 0; bossStands = 0;
    bossNotice.reset();playerNotice.reset();selection=undefined;promptLabel.text=tr('');discarded=[];lastDraw=undefined;oracleRevealed.clear();deck = makeDeck(run.deck); player = []; boss = [];
    for (const layer of [playerLayer, bossLayer]) clearChildren(layer);
    playerViews.length = 0; bossViews.length = 0;
    status.text = tr('Dealing cards…'); refresh();
    if(starterPending && run.trump.length){starterPending=false;hiddenSlot=0;refresh();try{await motion.receive(run.trump[0],playerSlot(0),playerTrumpSize);}finally{hiddenSlot=-1;refresh();}}
    if(!bindStarted){bindStarted=true;for(let i=0;i<bind+1;i++)pending.boss.push(randomItem(trump));await deliver('boss');}
    await deal('player');
    await deal('boss');
    await deal('player');
    await deal('boss', true);
    phase = 'player'; busy = false; status.text = tr(''); refresh();
    updateDrawingState();
  }

  function resize() {
    const scale = Math.min(app.screen.width / W, app.screen.height / H);
    for(const c of [scene,screen])if(c){c.scale.set(scale);c.position.set((app.screen.width-W*scale)/2,(app.screen.height-H*scale)/2);}
  }

  app.ticker.add(resize);
  resize();
  showMenu();
}


