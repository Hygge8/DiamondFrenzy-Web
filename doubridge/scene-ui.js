import { GameGlobal } from './engine/state.js';
const C={bg:'#0b2228',panel:'#102c30',button:'#173d40',border:'#447776',gold:'#f7d896',ink:'#e5f1e0',mint:'#8be4de',muted:'#9cbebd'};
const directions=[['←','ArrowLeft'],['↑','ArrowUp'],['↓','ArrowDown'],['→','ArrowRight']];
function text(ctx,t,x,y,sz,col,font,w){ctx.font=sz+'px '+font;ctx.textAlign='center';ctx.textBaseline='middle';if(w){while(sz>19&&ctx.measureText(String(t)).width>w){sz--;ctx.font=sz+'px '+font;}}ctx.fillStyle=col;ctx.fillText(String(t),x,y);}
function rect(ctx,x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
const isHit=(p,o)=>p.x>=o.x&&p.x<=o.x+o.w&&p.y>=o.y&&p.y<=o.y+o.h;
function timeStr(ms){const n=Math.max(0,Math.ceil(ms/1000));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');}
export function createSceneUI(detail){
let app=null,buttons=[],press=null,boardCanvas=null,boardCtx=null;
function s(){return app.store;}
function action(id){const st=s(),lv=st.level;
 if(id==='detail')return 'enter-detail';
 if(id==='start')st.start(lv.isLevelLoaded?lv.currentLevelIndex:0,app);
 else if(id==='next'){if(lv.currentLevelIndex+1<lv.levels.length)st.start(lv.currentLevelIndex+1,app);else st.nav(detail?'levels':'home');}
 else if(id==='restart')st.start(lv.currentLevelIndex,app);
 else if(id==='pause'){st.paused=!st.paused;st.clear();st.stopSound();st.sync();}
 else if(id==='hammer')st.action('Space');
 else if(id.startsWith('Arrow'))st.action(id);
 else if(id.startsWith('level:'))st.start(Number(id.split(':')[1]),app);
 else if(id.startsWith('difficulty:'))st.difficulty=id.split(':')[1];
 else if(id==='sound'){st.sound=!st.sound;if(!st.sound)st.stopSound();}
 else if(['home','levels','help','settings'].includes(id))st.nav(id);
}
function btn(ctx,label,id,x,y,w,h,primary=false){const isPressed=press&&press.b.id===id&&!press.moved;rect(ctx,x,y,w,h,isPressed?'#38736c':primary?'#d3a854':C.button);ctx.strokeStyle=primary?'#ffe1a1':C.border;ctx.lineWidth=2;ctx.strokeRect(x+1,y+1,w-2,h-2);text(ctx,label,x+w/2,y+h/2,Math.min(36,h*.48),primary?'#102426':C.ink,app.font,w-10);buttons.push({id,x,y,w,h});}
function row(ctx,labels,y,b,h=88){const gap=8,bw=b.right-b.left,w=(bw-gap*(labels.length-1))/labels.length;labels.forEach(([label,id,primary],i)=>btn(ctx,label,id,b.left+i*(w+gap),y,w,h,primary));}
function one(ctx,label,id,y,b,primary=false){row(ctx,[[label,id,primary]],y,b);}
function header(ctx,label,sub,b){const w=b.right-b.left,cx=(b.left+b.right)/2;let band=app.centeredBand(b.top,b.top+108);text(ctx,label,band.cx,b.top+33,46,C.gold,app.font,band.width-12);text(ctx,sub,cx,b.top+82,28,C.mint,app.font,w-10);}
function box(ctx,b){const w=b.right-b.left,h=b.bottom-b.top;rect(ctx,b.left,b.top,w,h,C.panel);}
function home(ctx,b){const bw=b.right-b.left,bh=b.bottom-b.top,cx=(b.left+b.right)/2;header(ctx,'钻石狂潮','六关遗迹 · 格子冒险',b);const size=Math.min(156,bw*.37,bh*.23);GameGlobal.TileArt.icon(ctx,'diamond',cx-size/2,b.top+122,size);const y=b.top+135+size;one(ctx,'开始探险','start',y,b,true);one(ctx,detail?'选择关卡':'体验全部六关',detail?'levels':'detail',y+100,b);if(detail){row(ctx,[['探险手册','help'],['游戏设置','settings']],y+200,b);}text(ctx,'已完成 '+Object.keys(s().completed).length+'/6 关',cx,Math.min(b.bottom-20,y+(detail?316:215)),26,C.muted,app.font,bw-10);}
function menu(ctx,b){const st=s(),w=b.right-b.left,cx=(b.left+b.right)/2,top=b.top;const page=st.page;if(page==='levels'){header(ctx,'选择关卡','每关均可独立体验',b);let y=top+112;const rowH=Math.min(96,Math.max(88,(b.bottom-y-100-6*7)/6));st.level.getAvailableLevels().forEach((l,i)=>{one(ctx,(i+1)+'  '+l.name,'level:'+i,y+i*(rowH+7),b,!!st.completed[i]);});one(ctx,'返回主菜单','home',b.bottom-92,b);}
 else if(page==='help'){header(ctx,'探险手册','收齐钻石，再找到出口',b);const items=[['diamond','收齐钻石开启出口'],['player','方向键点击移动'],['boulder','巨石可横推，避免落石'],['hammer','拾锤后面向障碍挥锤'],['snake','避开蛇和落石'],['key','钥匙打开一扇闸门']];const y=top+120,step=Math.min(90,(b.bottom-y-120)/6);items.forEach((it,i)=>{GameGlobal.TileArt.icon(ctx,it[0],b.left+8,y+i*step,Math.min(54,step-8));text(ctx,it[1],cx+24,y+i*step+27,29,C.ink,app.font,w-72);});one(ctx,'返回主菜单','home',b.bottom-92,b);}
 else{header(ctx,'游戏设置','难度下次开关生效',b);[['轻松 · 5心','easy'],['普通 · 3心','normal'],['挑战 · 1心','hard']].forEach((it,i)=>one(ctx,it[0],'difficulty:'+it[1],top+115+i*100,b,st.difficulty===it[1]));one(ctx,st.sound?'音效开启':'音效关闭','sound',top+415,b,st.sound);one(ctx,'返回主菜单','home',b.bottom-92,b);}
}
function play(ctx,b){const st=s(),lv=st.level,p=lv.player,w=b.right-b.left,h=b.bottom-b.top,cx=(b.left+b.right)/2;header(ctx,lv.currentLevel?.name||'准备探险',p?'生命 '+p.health+'/'+p.maxHealth+'  钻石 '+p.diamondsCollected+'/'+p.totalDiamonds:'正在准备关卡',b);
 if(st.busy||!p){one(ctx,'请稍候','home',b.bottom-92,b);return;}
 const narrow=w<384, rows=narrow?2:1, hbtn=88, gap=8, footerRows=detail?2:2, controlH=(rows+footerRows)*hbtn+(rows+footerRows-1)*gap+52;
 const boardX=b.left,boardY=b.top+112,boardH=Math.max(144,h-112-controlH),viewportW=lv.tileSize*12,viewportH=Math.round(Math.max(lv.tileSize*3,viewportW*boardH/w));
 lv.viewportWidth=viewportW;lv.viewportHeight=viewportH;
 if(!boardCanvas){boardCanvas=document.createElement('canvas');boardCanvas.width=viewportW;boardCanvas.height=viewportH;boardCtx=boardCanvas.getContext('2d');}if(boardCanvas.width!==viewportW)boardCanvas.width=viewportW;if(boardCanvas.height!==viewportH)boardCanvas.height=viewportH;boardCtx.setTransform(1,0,0,1,0,0);rect(boardCtx,0,0,viewportW,viewportH,'#071418');lv.render(boardCtx);ctx.imageSmoothingEnabled=false;ctx.drawImage(boardCanvas,boardX,boardY,w,boardH);ctx.strokeStyle='#bf9951';ctx.lineWidth=2;ctx.strokeRect(boardX+1,boardY+1,w-2,boardH-2);
 let controlY=boardY+boardH+34;const hint=st.paused?'已暂停':lv.messageTimer>0?lv.message:'收齐钻石，找到出口';
 text(ctx,hint,cx,boardY+boardH+17,25,C.gold,app.font,w-12);
 if(narrow){row(ctx,directions.slice(0,2),controlY,b);row(ctx,directions.slice(2),controlY+96,b);controlY+=192;}else{row(ctx,directions,controlY,b);controlY+=96;}
 row(ctx,[['挥锤','hammer',p.inventory.length>0],[st.paused?'继续':'暂停','pause'],['重开','restart']],controlY,b);
 row(ctx,detail?[['关卡','levels'],['返回菜单','home']]:[['全部六关','detail',true]],controlY+96,b);
}
function result(ctx,b){const st=s(),lv=st.level,cx=(b.left+b.right)/2,w=b.right-b.left;header(ctx,st.page==='complete'?'关卡完成':st.page==='error'?'加载失败':'探险中断',st.result?'得分 '+(st.result.score||0)+' · '+timeStr(st.result.time||0):'请重试本关',b);const size=Math.min(160,w*.36);GameGlobal.TileArt.icon(ctx,'diamond',cx-size/2,b.top+118,size);let y=b.top+135+size;if(st.page==='complete'){one(ctx,'下一关','next',y,b,true);y+=100;}one(ctx,'重新开始','restart',y,b);one(ctx,detail?'选择关卡':'体验全部六关',detail?'levels':'detail',y+100,b);one(ctx,'返回主菜单','home',y+200,b);}
return{
mount(a){app=a;press=null;buttons=[];if(!detail&&['levels','help','settings'].includes(s().page))s().nav('home');},
unmount(){if(app){s().clear();s().stopSound();}press=null;buttons=[];app=null;},
cancelPress(){if(app){s().clear();s().stopSound();}press=null;},
onLayout(){press=null;if(app)s().clear();},
update(dt){if(!app)return false;const st=s();st.sync();if(st.page==='play'&&!st.paused&&!st.busy){st.level.update(dt*1000);return true;}return false;},
onPointer(type,p,e){if(!app)return;if(type==='pointerdown'){const b=buttons.find(o=>isHit(p,o));if(b&&app.isPointInteractive(p)){press={b,id:e.pointerId,t:e.timeStamp,x:e.clientX,y:e.clientY,moved:false};app.invalidate();}return;}
 if(!press||e.pointerId!==press.id)return;
 if(Math.hypot(e.clientX-press.x,e.clientY-press.y)>20)press.moved=true;
 if(type==='pointercancel'){press=null;return;}if(type==='pointerup'){const hit=press;press=null;if(!hit.moved&&e.timeStamp-hit.t<=750&&isHit(p,hit.b)&&app.isPointInteractive(p))return action(hit.b.id);}},
render(ctx){if(!app)return;buttons=[];ctx.setTransform(1,0,0,1,0,0);rect(ctx,0,0,app.canvas.width,app.canvas.height,C.bg);if(!app.box)return;app.applyDesignTransform(ctx);const b=app.box;const page=s().page;box(ctx,b);if(page==='home')home(ctx,b);else if(page==='play')play(ctx,b);else if(detail&&['levels','help','settings'].includes(page))menu(ctx,b);else if(['complete','failed','error'].includes(page))result(ctx,b);else home(ctx,b);}
};}
