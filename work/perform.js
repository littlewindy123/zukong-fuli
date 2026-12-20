let acting=false,gesture=0,positionFrame=0,animId=0,beat=0,rate=1,shoeSnapshot=null
let raiseFoot=null,moveToes=null
const gestureLabels=['提踵','赤足提踵','屈趾','展趾']
function motionHTML(){
 const bare=state.shoe===0&&state.sock===0
 const row=gestureLabels.map((label,i)=>i===1&&bare?'':'<button class="opt '+(gesture===i?'active':'')+'" data-step="'+i+'">'+label+'</button>').join('')
 return '<h3>足部动作</h3><div class="opts">'+row+'</div><p class="tip">'+(gesture===0?(bare?'前脚掌支撑，抬起右脚脚跟。':'脚和鞋一起抬跟，鞋底前端保持接地。'):'临时隐藏鞋袜，退出动作时恢复穿搭。')+'</p>'+
 '<div id="scrub"><div class="row"><label for="atTime">动作进度</label><output id="clockText">0.00 / 4.00 秒</output></div><input id="atTime" type="range" min="0" max="120" step="1" value="'+Math.round(positionFrame)+'">'+
 '<div class="player"><button data-dir="-1" title="上一帧">−1 帧</button><button id="playAction" class="primary">播放</button><button data-dir="1" title="下一帧">+1 帧</button></div></div>'+
 '<div class="row"><span>速度</span><button class="opt" id="playRate">'+rate+' ×</button><button class="opt" id="toStart">回到起点</button></div><p class="tip">每轮 4 秒，按 30 帧每秒分段。暂停后可逐帧查看，旋转视角不改变动作进度。</p>'
}
function syncMotion(){
 const el=$('#atTime')
 if(el){
  el.value=Math.round(positionFrame)
  $('#clockText').value=(positionFrame/30).toFixed(2)+' / 4.00 秒'
  $('#playAction').textContent=acting?'暂停':'播放'
 }
 $('#perform span').textContent=acting?'暂停动作':'播放动作'
 $('#perform').classList.toggle('active',acting)
 $('#perform').setAttribute('aria-pressed',String(acting))
}
function scrubMotion(t){
 positionFrame=clamp(t,0,120)
 // Match the four-second cycle of Humanoit's motion/foot-tests.js.
 const u=.5-.5*Math.cos(positionFrame*Math.PI/60)
 if(!raiseFoot)raiseFoot=prepareHeel()
 if(gesture<2)raiseFoot(u)
 else{
  if(!moveToes)moveToes=prepareExercise()
  moveToes(u,gesture===2?'curl':'spread')
 }
 syncMotion()
}
function pauseAction(){
 cancelAnimationFrame(animId);acting=false;beat=0;syncMotion()
}
function stopAction(){
 pauseAction()
 if(raiseFoot&&display){
  if(gesture>=2&&moveToes)moveToes(0)
  else raiseFoot(0)
 }
 positionFrame=0;gesture=0;moveToes=null;raiseFoot=null
 if(shoeSnapshot){buildLook();shoeSnapshot=null}
 syncMotion()
}
function actionTick(now){
 if(!acting||editor.hidden)return
 const tick=beat?Math.min(100,now-beat):0
 beat=now
 scrubMotion((positionFrame+tick*.03*rate)%120)
 if(!spinning)render(true)
 animId=requestAnimationFrame(actionTick)
}
function playAction(){
 if(!display||!pose||editor.hidden)return
 if(acting){pauseAction();return}
 acting=true;beat=0;syncMotion()
 animId=requestAnimationFrame(actionTick)
}
function stimulus(i){
 if(gesture===i){if(!acting)playAction();return}
 const bare=!!shoeSnapshot
 pauseAction()
 if(gesture>=2&&moveToes)moveToes(0)
 else if(raiseFoot)raiseFoot(0)
 gesture=i;positionFrame=0
 if((i>0)!==bare){
  raiseFoot=null;moveToes=null
  if(i>0){
   const saved=state
   try{state={...state,shoe:0,sock:0};buildLook();raiseFoot=prepareHeel();moveToes=prepareExercise();shoeSnapshot=saved}
   finally{state=saved}
  }else{buildLook();shoeSnapshot=null}
 }
 settings();syncMotion()
 frame(i<2?3:2);playAction()
}
$('#perform').onclick=()=>{
 if(!pose||editor.hidden)return
 if(tab!==4){commit();tab=4;settings();$('aside').scrollTop=0;frame(3)}
 playAction()
}
box.addEventListener('click',e=>{
 if(tab!==4)return
 const b=e.target.closest('button')
 if(!b)return
 if(b.dataset.step!==undefined){stimulus(+b.dataset.step);return}
 if(b.id==='playAction'){playAction();return}
 if(b.id==='playRate'){rate=rate===1?.5:rate===.5?.25:1;b.textContent=rate+' ×';return}
 if(b.dataset.dir||b.id==='toStart'){
  pauseAction()
  scrubMotion(b.id==='toStart'?0:Math.round(positionFrame)+Number(b.dataset.dir))
  render()
 }
})
box.addEventListener('input',e=>{
 if(e.target.id!=='atTime')return
 const next=e.target.valueAsNumber;pauseAction();scrubMotion(next);drawMotion()
})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&acting)pauseAction()})
