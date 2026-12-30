import { GameGlobal } from './ns.js';
import './MathUtils.js';
import './Entity.js';
import './Player.js';
import './TileArt.js';
import './LevelManager.js';
export {GameGlobal};
export function createState(){
const s={level:new GameGlobal.LevelManager(),page:"home",difficulty:"normal",sound:false,completed:{},result:null,busy:false,paused:false,pressed:null,held:null,loadSequence:0,clips:new Map()};
GameGlobal.StorageUtils={get:(key,fallback)=>key==="setting_difficulty"?s.difficulty:fallback};
GameGlobal.audioManager={playSFX(name,volume){if(!s.sound||!name||!['collect_diamond.wav','player_hurt.wav','level_complete.wav','game_over.wav','key.wav','gate.wav','hammer.wav','break.wav'].includes(name)||typeof Audio!=="function")return;try{let clip=s.clips.get(name);if(!clip){clip=new Audio('audio/'+name.replace('.wav','.mp3'));s.clips.set(name,clip);}clip.currentTime=0;clip.volume=volume||.7;const promise=clip.play();if(promise&&promise.catch)promise.catch(()=>{});}catch(_){}}};
s.stopSound=()=>{for(const clip of s.clips.values())try{clip.pause();}catch(_){}};
const input={isKeyPressed:key=>s.pressed===key,isKeyDown:key=>s.held===key};
s.sync=()=>s.level.setGameState({isPaused:s.paused||s.busy||s.page!=='play',inputManager:input});
s.clear=()=>{s.pressed=null;s.held=null;};
s.start=async(index,app)=>{if(s.busy)return;const n=++s.loadSequence;s.busy=true;s.clear();s.page='play';s.paused=false;s.result=null;s.sync();try{if(!await s.level.loadLevel(index))throw new Error('load');}catch(_){if(n===s.loadSequence)s.page='error';}finally{if(n===s.loadSequence){s.busy=false;s.sync();app.invalidate();}}};
s.nav=page=>{s.loadSequence++;s.busy=false;s.page=page;s.paused=false;s.clear();s.stopSound();s.sync();};
s.action=key=>{if(s.page!=='play'||s.paused||s.busy)return;s.pressed=key;s.sync();s.level.update(0);s.pressed=null;};
s.level.onLevelComplete=data=>{s.result=data;s.completed[s.level.currentLevelIndex]=true;s.nav('complete');};
s.level.onLevelFail=data=>{s.result=data;s.nav('failed');};
s.sync();
return s;
}
