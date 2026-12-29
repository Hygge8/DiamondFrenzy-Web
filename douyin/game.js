/* Diamond Frenzy Web contributors — MIT; see LICENSE.txt. Native Douyin test port. */
'use strict';
let latestLaunch={}, onVisible=null, sidebarSupported=false;
tt.onShow(options=>{latestLaunch=options||{};if(onVisible)onVisible();});
if(typeof tt.checkScene==='function'){
  try{tt.checkScene({scene:'sidebar',success:r=>{sidebarSupported=r.isExist===true;},fail:()=>{sidebarSupported=false;}});}catch(_){}
}
require('./src/MathUtils.js');
require('./src/Entity.js');
require('./src/Player.js');
require('./src/TileArt.js');
require('./src/LevelManager.js');
const info = tt.getSystemInfoSync();
const width = info.windowWidth || info.screenWidth;
const height = info.windowHeight || info.screenHeight;
const dpr = Math.max(1, Math.min(2, info.pixelRatio || 1));
const screen = tt.createCanvas(); // first canvas must be the only onscreen canvas
screen.width = Math.round(width * dpr); screen.height = Math.round(height * dpr);
const ctx = screen.getContext('2d');
const scale = Math.min(width / 360, height / 600);
const W = width / scale, H = height / scale;
const safe = info.safeArea || {top:0,bottom:height};
const top = Math.max(46, (safe.top || 0) / scale + 14);
const bottom = Math.max(14, (height - (safe.bottom || height)) / scale + 12);
const margin = 14;
const bw = W - margin * 2;
const boardTop = top + 84;
const boardH = Math.min(bw * 15 / 12, Math.max(160, H - bottom - boardTop - 164));
const board = tt.createCanvas();
board.width = 768; board.height = Math.max(320, Math.round(boardH / bw * board.width));
const boardCtx = board.getContext('2d');
const storePrefix = 'diamond_frenzy_douyin_v1_';
let storageOK = true;
function load(key, fallback) {
  try { const value=tt.getStorageSync(storePrefix+key); return value === '' || value == null ? fallback : value; }
  catch (_) { storageOK=false; return fallback; }
}
function save(key,value) {
  try { tt.setStorageSync(storePrefix+key,value); return true; }
  catch (_) {storageOK=false;return false;}
}
GameGlobal.StorageUtils = {get:load,set:save};
const defaultProgress = {lastLevelIndex:0, completedLevels:{}};
let progress=load('progress',defaultProgress);
if (!progress || typeof progress!=='object') progress={...defaultProgress};
if (!progress.completedLevels || typeof progress.completedLevels!=='object') progress.completedLevels={};
let difficulty = load('setting_difficulty','normal');
if (!['easy','normal','hard'].includes(difficulty)) difficulty='normal';
let sound = load('sound',true) !== false;
let badge = load('sidebar_badge',false)===true;
let sidebarMessage='';
function fromSidebar(){return latestLaunch.launch_from==='homepage'&&latestLaunch.location==='sidebar_card';}
function claimBadge(){
  if(!badge&&fromSidebar()){
    if(save('sidebar_badge',true)){badge=true;sidebarMessage='已获得回访纪念章';}
    else sidebarMessage='设备存储失败，请稍后再试';
  }
}
function goSidebar(){
  sidebarMessage='';
  if(!sidebarSupported||typeof tt.navigateToScene!=='function')return;
  tt.navigateToScene({scene:'sidebar',fail:()=>{sidebarMessage='当前无法跳转，请从抖音首页打开侧边栏';}});
}
let clips = new Map();
function stopSound(){for(const clip of clips.values())try{clip.stop();}catch(_){}}
GameGlobal.audioManager = {playSFX(name, volume) {
  if (!sound || typeof tt.createInnerAudioContext !== 'function') return;
  try {
    const files=['collect_diamond.wav','player_hurt.wav','level_complete.wav','game_over.wav','key.wav','gate.wav','hammer.wav','break.wav'];
    if (!files.includes(name)) return;
    if (!clips.has(name)) { const c=tt.createInnerAudioContext(); c.src='audio/'+name; if(c.onError)c.onError(()=>{}); clips.set(name,c); }
    const c=clips.get(name); c.stop(); c.volume=Math.max(0,Math.min(1,volume||0.7)); c.play();
  } catch (_) {}
}};
const level = new GameGlobal.LevelManager();
level.viewportWidth=board.width; level.viewportHeight=board.height;
let page='home', overlay=null, held=null, loadSeq=0, busy=false, hidden=false, last=null, buttons=[], result=null;
const pressed = {key:null};
const input={isKeyPressed(code){return pressed.key===code;},isKeyDown(code){return held && held.key===code;}};
function state(){level.setGameState({isPaused:!!overlay||hidden||page!=='play'||busy,inputManager:input});}
function clearTouch(){held=null;pressed.key=null;}
function home(){loadSeq++;busy=false;page='home';overlay=null;clearTouch();stopSound();state();}
function nav(p){loadSeq++;busy=false;page=p;overlay=null;clearTouch();state();}
function bounded(n){return Math.max(0,Math.min(level.levels.length-1,Math.floor(Number(n)||0)));}
async function play(index){
  if(busy)return;
  const seq=++loadSeq;busy=true;clearTouch();overlay=null;page='play';result=null;state();
  try {
    if(!await level.loadLevel(bounded(index)))throw Error('load');
    if(seq!==loadSeq)return;
    progress.lastLevelIndex=level.currentLevelIndex;save('progress',progress);
  } catch(e){if(seq===loadSeq)overlay='error';}
  finally{if(seq===loadSeq){busy=false;last=null;state();}}
}
level.onLevelComplete = data=>{
  clearTouch();result=data;overlay='complete';
  const k=String(level.currentLevelIndex), old=progress.completedLevels[k]||{};
  progress.completedLevels[k]={completed:true,bestScore:Math.max(old.bestScore||0,data.score),bestTime:old.bestTime?Math.min(old.bestTime,data.time):data.time};
  progress.lastLevelIndex=Math.min(level.levels.length-1,level.currentLevelIndex+1);
  save('progress',progress);state();
};
level.onLevelFail=data=>{clearTouch();result=data;overlay='failed';GameGlobal.audioManager.playSFX('game_over.wav',0.7);state();};
function pause(){if(page==='play'&&!overlay&&!busy){overlay='pause';clearTouch();stopSound();state();}}
function resume(){if(overlay==='pause'){overlay=null;last=null;clearTouch();state();}}
function action(key){if(page!=='play'||overlay||busy||hidden)return;pressed.key=key;level.update(0);pressed.key=null;}
function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
function txt(s,x,y,size=16,color='#e5f1e0',align='left'){ctx.font=size+'px sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(String(s),x,y);}
function button(label,x,y,w,h,fn,opts={}){
  rect(x,y,w,h,opts.primary?'#d3a854':opts.active?'#205b5a':'#173d40');
  ctx.strokeStyle=opts.primary?'#ffe1a1':'#447776';ctx.lineWidth=1;ctx.strokeRect(x+0.5,y+0.5,w-1,h-1);
  txt(label,x+w/2,y+h/2,opts.size||16,opts.primary?'#102426':'#f4f2df','center');
  buttons.push({x,y,w,h,fn,key:opts.key});
}
function centerButton(label,y,fn,primary=false){button(label,margin,y,W-margin*2,46,fn,{primary});}
function base(){rect(0,0,W,H,'#0b2228');rect(0,0,W,top-8,'#102c30');}
function heading(title){button('‹ 返回',margin,top,72,38,home,{size:14});txt(title,W/2+27,top+19,20,'#f7d896','center');}
function timeStr(ms){const n=Math.max(0,Math.ceil(ms/1000));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');}
function renderHome(){
  // Reserve the entire button stack and footer first; the hero scales into
  // the remaining space, including short screens with tall safe areas.
  const sy=Math.min(top+273,H-bottom-(sidebarSupported?238:188));
  const titleY=sy-85, gemBottom=titleY-24;
  const gemSize=Math.max(32,Math.min(92,gemBottom-top-8));
  GameGlobal.TileArt.icon(ctx,'diamond',W/2-gemSize/2,gemBottom-gemSize,gemSize);
  txt('钻石狂潮',W/2,titleY,32,'#f7d896','center');
  txt('遗 迹 探 险',W/2,sy-50,18,'#8be4de','center');
  txt('原创六关 · 格子冒险',W/2,sy-21,14,'#9cbebd','center');
  centerButton(progress.lastLevelIndex?'继续探险':'开始游戏',sy,()=>play(progress.lastLevelIndex),true);
  centerButton('关卡选择',sy+55,()=>nav('levels'));
  button('探险手册',margin,sy+110,(W-40)/2,42,()=>nav('help'));
  button('游戏设置',W/2+6,sy+110,(W-40)/2,42,()=>nav('settings'));
  if(sidebarSupported)centerButton(badge?'回访纪念章 · 已领取':'侧边栏回访纪念章',sy+158,()=>nav('sidebar'));
  txt('已完成 '+Object.keys(progress.completedLevels).length+' / '+level.levels.length+' 关',W/2,H-bottom-12,13,'#9cbebd','center');
}
function renderLevels(){
  heading('选择关卡');
  const y=top+56, h=Math.min(67,(H-bottom-y-10)/6-7);
  level.getAvailableLevels().forEach((l,i)=>{
    const row=y+i*(h+7), done=progress.completedLevels[String(i)];
    button('',margin,row,bw,h,()=>play(i),{active:!!done});
    txt(String(i+1).padStart(2,'0'),margin+12,row+h/2,20,done?'#83e9bb':'#f7d896');
    txt(l.name,margin+49,row+h*.35,15);
    txt((done?'已完成 · '+done.bestScore+'分':'待探索')+' · '+l.targetDiamonds+' 颗钻石',margin+49,row+h*.72,11,'#a9c6c3');
  });
}
function renderHelp(){
  heading('探险手册');
  const lines=[['diamond','收齐钻石，打开出口'],['player','方向键移动，长按连续移动'],['boulder','巨石可横推，避免落石'],['hammer','拾锤后面向障碍点击挥锤'],['snake','碰蛇或落石会损失生命'],['key','钥匙可开启一扇矿井闸门']];
  lines.forEach((line,i)=>{const y=top+64+i*52;GameGlobal.TileArt.icon(ctx,line[0],margin+3,y,36);txt(line[1],margin+52,y+18,15);});
  txt('暂停、重开或返回菜单均不消耗关卡时间。',margin,top+64+6*52+8,12,'#a9c6c3');
}
function renderSidebar(){
  heading('回访纪念章');
  GameGlobal.TileArt.icon(ctx,'diamond',W/2-40,top+78,80);
  txt('从抖音首页侧边栏进入本游戏',W/2,top+185,16,'#e5f1e0','center');
  txt('可获得一枚本地纪念章，无现金价值。',W/2,top+216,14,'#a9c6c3','center');
  if(badge){txt('纪念章已领取',W/2,top+268,20,'#f7d896','center');}
  else if(fromSidebar())centerButton('领取纪念章',top+245,claimBadge,true);
  else centerButton('前往侧边栏',top+245,goSidebar,true);
  if(sidebarMessage)txt(sidebarMessage,W/2,top+318,13,'#a9c6c3','center');
}
function renderSettings(){
  heading('游戏设置');txt('难度（下次开关时生效）',margin,top+75,16,'#f7d896');
  ['easy','normal','hard'].forEach((d,i)=>button(['轻松 · 5心','普通 · 3心','挑战 · 1心'][i],margin,top+102+i*53,bw,43,()=>{difficulty=d;save('setting_difficulty',d);},{active:d===difficulty}));
  button(sound?'音效：开启':'音效：关闭',margin,top+277,bw,46,()=>{sound=!sound;save('sound',sound);if(!sound)stopSound();},{active:sound});
  txt(storageOK?'存档和设置仅保存在本设备':'存储失败，当前进度可能无法保留',margin,top+347,13,'#a9c6c3');
}
function renderPlay(){
  const p=level.player;
  if(busy||!p){txt('正在加载关卡…',W/2,H/2,20,'#f7d896','center');return;}
  txt((level.currentLevelIndex+1)+' / '+level.levels.length+'  '+level.currentLevel.name,margin,top+15,15,'#f7d896');
  button('重开',W-122,top+32,51,36,()=>play(level.currentLevelIndex),{size:13});
  button('暂停',W-64,top+32,50,36,pause,{size:13});
  txt('生命 '+p.health+'/'+p.maxHealth,margin,top+42,14,'#f7a4a4');
  txt('钻石 '+p.diamondsCollected+'/'+p.totalDiamonds+'  钥匙 '+p.keys,margin,top+64,14,'#8be4de');
  txt(timeStr(level.currentLevel.timeLimit-level.levelElapsedTime),W-14,top+77,12,'#f7d896','right');
  boardCtx.setTransform(1,0,0,1,0,0);boardCtx.fillStyle='#071418';boardCtx.fillRect(0,0,board.width,board.height);
  level.render(boardCtx);ctx.imageSmoothingEnabled=false;ctx.drawImage(board,margin,boardTop,bw,boardH);
  ctx.strokeStyle='#bf9951';ctx.strokeRect(margin,boardTop,bw,boardH);
  const hint=level.messageTimer>0?level.message:(p.diamondsCollected>=p.totalDiamonds?'出口已打开':'收齐钻石，找到出口');
  txt(hint,margin,boardTop+boardH+15,13,'#e2d5b4');
  const by=boardTop+boardH+30+Math.max(0,(H-bottom-boardTop-boardH-164)/2), k=Math.min(46,(W-42)/6);
  const x=margin+k;
  const controls=[['▲',x,by,'ArrowUp'],['◀',x-k,by+k,'ArrowLeft'],['▼',x,by+k,'ArrowDown'],['▶',x+k,by+k,'ArrowRight']];
  for(const [label,bx,by2,key] of controls)button(label,bx,by2,k-3,k-3,()=>action(key),{key,active:(held != null && held.key===key),size:20});
  button('挥锤',W-margin-96,by+10,96,58,()=>action('Space'),{primary:p.inventory.length>0,key:'Space'});
  txt('得分 '+p.score,W-margin-48,by+89,14,'#f7d896','center');
}
function renderOverlay(){
  buttons=[];rect(0,0,W,H,'rgba(4,12,18,0.86)');
  const y=Math.max(top+10,H/2-144);
  const titles={pause:'游戏暂停',complete:'关卡完成',failed:'探险中断',error:'加载失败'};
  txt(titles[overlay],W/2,y+24,26,'#f7d896','center');
  if(overlay==='complete'){
    txt('得分 '+result.score+'  ·  钻石 '+result.diamonds+'  ·  '+timeStr(result.time),W/2,y+60,14,'#a9e6d6','center');
    centerButton(level.currentLevelIndex+1<level.levels.length?'下一关':'返回关卡选择',y+84,()=>level.currentLevelIndex+1<level.levels.length?play(level.currentLevelIndex+1):nav('levels'),true);
  }else if(overlay==='pause'){centerButton('继续探险',y+84,resume,true);}
  else {txt((result == null ? undefined : result.reason)==='time_limit'?'本关时间用尽':'请重试本关',W/2,y+60,14,'#d4cccc','center');}
  centerButton('重新开始',y+140,()=>play(level.currentLevelIndex),overlay==='failed'||overlay==='error');
  centerButton('关卡选择',y+196,()=>nav('levels'));
  centerButton('主菜单',y+252,home);
}
function frame(){
  const now=Date.now(),dt=last===null?0:Math.max(0,Math.min(100,now-last));last=now;
  if(!hidden){
    if(page==='play'&&!busy&&!overlay){state();level.update(dt);}
    buttons=[];ctx.setTransform(dpr*scale,0,0,dpr*scale,0,0);base();
    if(page==='home')renderHome();else if(page==='levels')renderLevels();else if(page==='help')renderHelp();else if(page==='settings')renderSettings();else if(page==='sidebar')renderSidebar();else renderPlay();
    if(overlay)renderOverlay();
  }
  requestAnimationFrame(frame);
}
function coords(t){return {x:(t.clientX != null ? t.clientX : t.x != null ? t.x : t.pageX)/scale,y:(t.clientY != null ? t.clientY : t.y != null ? t.y : t.pageY)/scale};}
function hit(t){const {x,y}=coords(t);return buttons.find(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h);}
tt.onTouchStart(e=>{if(hidden||held)return;const t=(e.changedTouches == null ? undefined : e.changedTouches[0])||(e.touches == null ? undefined : e.touches[0]);if(!t)return;const b=hit(t);if(!b)return;if(b.key&&b.key!=='Space'){held={id:t.identifier,key:b.key};}b.fn();});
tt.onTouchMove(e=>{if(!held)return;const t=(e.touches||[]).find(t=>t.identifier===held.id);if(!t)return;const b=hit(t);if(!b||!b.key||b.key==='Space'){clearTouch();return;}if(b.key!==held.key){held.key=b.key;action(b.key);}});
tt.onTouchEnd(e=>{if(held&&(!(e.touches && e.touches.length)||(e.changedTouches && e.changedTouches.some(t=>t.identifier===held.id))))clearTouch();});
tt.onTouchCancel(()=>clearTouch());
tt.onHide(()=>{pause();hidden=true;clearTouch();stopSound();state();last=null;});
onVisible=()=>{hidden=false;last=null;state();};
requestAnimationFrame(frame);
