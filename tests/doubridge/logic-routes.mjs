/* Pure puzzle logic regression, not an official runtime/visual test. */
import assert from 'node:assert/strict';
import {createState} from '../../doubridge/engine/state.js';
const s=createState();const app={invalidate(){}};
const routes=[
 '右2左2下2右2下2左2下3右上右3下4右10上3右下左下2左2上6左4锤左4上2右7上2左2右4',
 '右3左3下2右4左下2左3下4右2下2右锤右8上2左5右上2左2上2右2上4锤右6下2左右上2右3',
 '右4下4右3下2左7下2右2下2右2左4下2右16上4左上6左2右3上2左3',
 '右8下2左6下4右3左3上2左2下4右3下4左3上2右3上2锤右9上4左2上2右4上2',
 '下2右2下2左2下4右2下2左2下2右6上8左2上4左2右4下2右3下2右2左3下4右4下2右2下2左6右8上4右上2左上锤上5左3右4',
 '右3下2右左下2锤左3右4下8左4右4上4右3锤右上2左2上6右3左下4右2下4左2下2左2下2右4上2右4下2右2左2上2左2上2右上2左上6右5'];
const dirs={上:'ArrowUp',下:'ArrowDown',左:'ArrowLeft',右:'ArrowRight'};
for(let i=0;i<routes.length;i++){
 await s.start(i,app);const l=s.level;assert(l.isLevelLoaded);
 let pressed='';l.setGameState({inputManager:{isKeyPressed:c=>c===pressed,isKeyDown:()=>false}});
 function step(c){pressed=c;l.update(16);pressed='';for(let j=1;j<10;j++)l.update(16);}
 for(const [,hammer,d,n] of routes[i].matchAll(/(锤?)([上下左右])(\d*)/g)){if(hammer){step(dirs[d]);step('Space');}for(let j=0;j<Number(n||1);j++)step(dirs[d]);}
 assert(l.isLevelCompleted,'level '+i+' not completed');assert.equal(l.player.health,l.player.maxHealth);assert.equal(l.player.diamondsCollected,l.currentLevel.targetDiamonds);
 console.log(i+1,l.currentLevel.name,l.player.diamondsCollected,'complete');
}
console.log('PASS six original puzzle routes (logic only)');
