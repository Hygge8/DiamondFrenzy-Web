/* Node smoke test of native entry point; fake tt and canvas, not real-device certification. */
const assert=require('node:assert/strict');
const path=require('node:path');
const root=path.resolve(__dirname,'../../douyin');
let frame, clock=0, contexts=[], store=new Map(), events={}, calls=[];
const compact=process.env.DF_COMPACT==='1';
const visual=process.env.DF_VISUAL; const fs=require('node:fs');
if(visual && process.env.DF_CJK_FONT) require('@napi-rs/canvas').GlobalFonts.registerFromPath(process.env.DF_CJK_FONT,'PreviewCJK');
global.GameGlobal={};
const fakeGradient={addColorStop(){}};
function createCanvas(){
  if(visual){ const canv=require('@napi-rs/canvas').createCanvas(360,800);const c=canv.getContext('2d');const orig=c.fillText.bind(c);c.fillText=(s,x,y)=>{calls.push({s:String(s),x,y});const old=c.font;c.font=old.replace('sans-serif','PreviewCJK');orig(s,x,y);c.font=old;};contexts.push(c);return canv; }
  const canv={width:360,height:800};
  const c={canvas:canv,fillText(s,x,y){calls.push({s:String(s),x,y});},createRadialGradient(){return fakeGradient;},createLinearGradient(){return fakeGradient;}};
  for(const k of ['fillRect','strokeRect','setTransform','save','restore','translate','scale','drawImage','clearRect','beginPath','closePath','arc','fill','stroke','moveTo','lineTo'])c[k]=()=>{};
  canv.getContext=()=>c;contexts.push(c);return canv;
}
global.tt={
  getSystemInfoSync:()=>({windowWidth:360,windowHeight:compact?600:800,pixelRatio:2,safeArea:compact?{top:56,bottom:566}:{top:30,bottom:770}}),
  createCanvas,getStorageSync:k=>store.get(k),setStorageSync:(k,v)=>store.set(k,JSON.parse(JSON.stringify(v))),checkScene:o=>o.success({isExist:true}),navigateToScene:o=>{assert.equal(o.scene,'sidebar');o.success?.({});},
};
for(const name of ['TouchStart','TouchMove','TouchEnd','TouchCancel','Hide','Show'])tt['on'+name]=cb=>events[name]=cb;
global.requestAnimationFrame=cb=>{frame=cb;return 1;};
Date.now=()=>clock;
require(path.join(root,'game.js'));
function draw(ms=16){clock+=ms;calls=[];frame();return calls.map(x=>x.s);}
function tapLabel(s,hold=false){const match=calls.find(x=>x.s===s);assert.ok(match,'missing label '+s);const t={clientX:match.x,clientY:match.y,identifier:1};events.TouchStart({changedTouches:[t],touches:[t]});if(!hold)events.TouchEnd({changedTouches:[t],touches:[]});}
const tick=()=>new Promise(r=>setImmediate(r));
function snap(n){if(visual){fs.mkdirSync(visual,{recursive:true});fs.writeFileSync(path.join(visual,n+'.png'),contexts[0].canvas.toBuffer('image/png'));}}
async function main(){
 assert.ok(draw().includes('开始游戏'));
 const tag=calls.find(t=>t.s==='原创六关 · 格子冒险');const start=calls.find(t=>t.s==='开始游戏');
 assert(tag.y+7<=start.y-23-8,'home tagline overlaps button');snap('home');assert.ok(contexts.length>=3);tapLabel('侧边栏回访纪念章');draw();tapLabel('前往侧边栏');events.Show({launch_from:'homepage',location:'sidebar_card'});draw();tapLabel('领取纪念章');assert.ok(draw().includes('纪念章已领取'));assert.equal(store.get('diamond_frenzy_douyin_v1_sidebar_badge'),true);tapLabel('‹ 返回');draw();
 tapLabel('游戏设置');assert.ok(draw().includes('轻松 · 5心'));tapLabel('轻松 · 5心');draw();assert.equal(store.get('diamond_frenzy_douyin_v1_setting_difficulty'),'easy');
 tapLabel('音效：开启');draw();assert.equal(store.get('diamond_frenzy_douyin_v1_sound'),false);
 tapLabel('‹ 返回');draw();tapLabel('关卡选择');const cards=draw();snap('levels');assert.equal(cards.filter(x=>x.includes('颗钻石')).length,6);
 // tap the first card by its drawn title
 const first=calls.find(x=>x.s.includes('遗迹入口'));assert(first);events.TouchStart({changedTouches:[{clientX:first.x,clientY:first.y,identifier:1}]});await tick();
 const hud=draw();snap('game');assert.ok(hud.includes('生命 5/5'));assert.ok(hud.includes('钻石 0/6  钥匙 0'));assert.ok(store.has('diamond_frenzy_douyin_v1_progress'));
 tapLabel('▶',true);draw(16);draw(100);draw(100);events.TouchCancel({});draw();
 assert.ok(calls.some(x=>x.s.startsWith('钻石 1/')));
 tapLabel('暂停');assert.ok(draw().includes('游戏暂停'));snap('pause');events.Hide();events.Show();assert.ok(draw().includes('游戏暂停'));tapLabel('继续探险');assert.ok(draw().includes('暂停'));
 tapLabel('重开');await tick();assert.ok(draw().includes('钻石 0/6  钥匙 0'));
 // run all original paths using the exact ported LevelManager.
 const routes=[
 '右2左2下2右2下2左2下3右上右3下4右10上3右下左下2左2上6左4锤左4上2右7上2左2右4',
 '右3左3下2右4左下2左3下4右2下2右锤右8上2左5右上2左2上2右2上4锤右6下2左右上2右3',
 '右4下4右3下2左7下2右2下2右2左4下2右16上4左上6左2右3上2左3',
 '右8下2左6下4右3左3上2左2下4右3下4左3上2右3上2锤右9上4左2上2右4上2',
 '下2右2下2左2下4右2下2左2下2右6上8左2上4左2右4下2右3下2右2左3下4右4下2右2下2左6右8上4右上2左上锤上5左3右4',
 '右3下2右左下2锤左3右4下8左4右4上4右3锤右上2左2上6右3左下4右2下4左2下2左2下2右4上2右4下2右2左2上2左2上2右上2左上6右5'];
 const dirs={上:'ArrowUp',下:'ArrowDown',左:'ArrowLeft',右:'ArrowRight'};
 for(let i=0;i<routes.length;i++){
   const l=new GameGlobal.LevelManager();assert(await l.loadLevel(i));
   let pressed='';l.setGameState({inputManager:{isKeyPressed:c=>c===pressed,isKeyDown:()=>false}});
   function step(c){pressed=c;l.update(16);pressed='';for(let j=1;j<10;j++)l.update(16);}
   for(const [,hammer,d,n] of routes[i].matchAll(/(锤?)([上下左右])(\d*)/g)){if(hammer){step(dirs[d]);step('Space');}for(let j=0;j<Number(n||1);j++)step(dirs[d]);}
   assert(l.isLevelCompleted,'level '+i+' not completed');assert.equal(l.player.health,l.player.maxHealth);assert.equal(l.player.diamondsCollected,l.currentLevel.targetDiamonds);
 }
 console.log('PASS native entry, settings, sound toggle, 6 level cards, touch hold/cancel, pause/hide/show, restart, persisted progress, sidebar reward guard, six complete puzzle routes');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
