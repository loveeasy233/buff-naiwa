import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { MUSCLE_LABEL, STATE_ROASTS, POSE_ROASTS, CAPTIONS, POKE_LINES, REGION_LINES, LAB_REPORTS, EVENT_LINES, IDLE_LINES, MOOD_LINES, dynamicRoast } from "./roasts.js";
import { muscleScores, scoresToMorphs, bellyFromWeight, detectState } from "./hevy-map.js";
import { PERSONAS, TEMPLATES } from "./mock.js";

const MUSCLES = Object.keys(MUSCLE_LABEL);
const POSES = ["none","double_biceps","back_spread","side_chest","laugh","lie","wall","trophy","thinker","most_muscular","selfie"];
const POSE_LABEL = {none:["🧍 Just standing","🧍 就站着"],double_biceps:["💪 Double biceps","💪 双臂屈臂"],
 back_spread:["🦅 Back spread","🦅 背展"],side_chest:["🫠 Side chest","🫠 侧展胸"],laugh:["🤣 Belly laugh","🤣 捧腹大笑"],
 lie:["🛌 Lie flat","🛌 躺平"],wall:["🧱 Wall hug","🧱 扶墙"],trophy:["🏆 Victory wave","🏆 胜利挥手"],
 thinker:["🤔 Thinker","🤔 思考者"],most_muscular:["🦍 Most muscular","🦍 最强挤压"],selfie:["🤳 Mirror selfie","🤳 镜面自拍"]};
const PRESETS = {
  base:{}, skipleg:{chest:1.3,shoulders:1.3,biceps:1.4,triceps:1.3,forearms:1.0,lats:1.2,traps:1.0,belly:0.5},
  balanced:Object.fromEntries(MUSCLES.filter(m=>m!=="belly").map(m=>[m,1.0])),
  ghost:{belly:1.1,chest:-0.5,shoulders:-0.5,biceps:-0.5,triceps:-0.5,quads:-0.5,calves:-0.5,glutes:-0.4},
  max:Object.fromEntries(MUSCLES.map(m=>[m,1.6])),
  pr:{chest:1.4,shoulders:1.4,biceps:1.5,triceps:1.4,quads:1.2,calves:1.2,traps:1.1,forearms:1.0,lats:1.2},
  laugh:{chest:1.2,shoulders:1.2,biceps:1.3,triceps:1.2,quads:1.0,calves:1.0,traps:0.8},
  dead:{belly:0.8,shoulders:-0.3,biceps:-0.3,quads:-0.3},
  mushroom:{belly:1.1,chest:-0.5,shoulders:-0.5,biceps:-0.5,quads:-0.5,calves:-0.5},
  wall:{quads:1.5,hamstrings:1.3,glutes:1.3,calves:1.4,belly:0.3},
  fresh:{chest:1.1,shoulders:1.1,biceps:1.2,triceps:1.1,quads:0.9,calves:0.9,traps:0.9},
  deload:{chest:0.35,shoulders:0.35,biceps:0.3,quads:0.35,belly:0.55},
  creatine:{chest:1.15,shoulders:1.15,biceps:1.2,triceps:1.15,quads:1.0,calves:1.0,belly:0.85,neck:0.8},
  cardio:{quads:0.75,hamstrings:0.7,calves:0.95,glutes:0.6,belly:-0.25,chest:0.25,biceps:0.2},
};
const PRESET_LABEL = {base:["Untrained","未训练"],skipleg:["Skip-leg day","不练腿"],balanced:["Balanced","均衡"],
 max:["MAXIMUM","拉满"],pr:["🏆 New PR","🏆 新 PR"],fresh:["Just trained","刚练完"],laugh:["Leg day lol","练腿笑死"],
 wall:["Wall hugger","扶墙"],dead:["11pm lifter","深夜练"],mushroom:["🍄 Day 3 off","🍄 断练三天"],
 ghost:["Ghost mode","幽灵模式"],deload:["🧘 Deload","🧘 减载"],creatine:["🥄 Creatine bloat","🥄 肌酸水肿"],
 cardio:["🏃 Cardio escape","🏃 有氧逃犯"]};
const STATE_PROPS = {
  pr:["prop_laugh_mouth","prop_teeth","prop_trophy_cup","prop_trophy_stem","prop_trophy_base","prop_sweat_top","prop_medal"],
  laugh:["prop_laugh_mouth","prop_teeth","prop_blush_L","prop_blush_R"],
  dead:["prop_lid_L","prop_lid_R","prop_sweat_L","prop_sweat_R"],
  mushroom:["prop_lid_L","prop_lid_R","prop_mushroom_stem","prop_mushroom_cap"],
  wall:["prop_lid_L","prop_lid_R","prop_sweat_L","prop_sweat_R","prop_sweat_top"],
  fresh:["prop_blush_L","prop_blush_R","prop_sweat_L","prop_sweat_R","prop_headband"],
  ghost:["prop_lid_L","prop_lid_R"],
  creatine:["prop_protein_tub","prop_protein_lid","prop_protein_label"],
  cardio:["prop_headband","prop_sweat_L","prop_sweat_R"],
  skipleg:["prop_drumstick_meat","prop_drumstick_bone"],
  max:["prop_sunglasses_L","prop_sunglasses_R","prop_belt","prop_belt_buckle"],
};
const POSE_PROPS = {laugh:["prop_laugh_mouth","prop_teeth","prop_blush_L","prop_blush_R"],
  wall:["prop_sweat_L","prop_sweat_R"],selfie:["prop_phone"],trophy:["prop_medal"],
  lie:["prop_lid_L","prop_lid_R"],thinker:["prop_lid_L","prop_lid_R"]};
const OUTFITS = {gymbro:{label:["🏋️ Gym bro","🏋️ 老哥装"],props:["prop_headband","prop_belt","prop_belt_buckle","prop_protein_tub","prop_protein_lid","prop_protein_label","prop_dumbbell_bar","prop_dumbbell_L","prop_dumbbell_R"]},
  cool:{label:["😎 Too cool","😎 拽"],props:["prop_sunglasses_L","prop_sunglasses_R","prop_medal"]},
  party:{label:["🥳 Party frog","🥳 派对蛙"],props:["prop_party_hat","prop_blush_L","prop_blush_R"]},
  chicken:{label:["🍗 Chicken legs","🍗 鸡腿"],props:["prop_drumstick_meat","prop_drumstick_bone"]}};
const BGS = {yellow:["🟨 Naiwa yellow","🟨 奶蛙黄"],gym:["🏋️ Gym","🏋️ 健身房"],beach:["🏖️ Beach","🏖️ 海滩"],
  office:["💼 Office","💼 办公室"],podium:["🏆 Podium","🏆 领奖台"],void:["🌌 Void","🌌 虚空"]};
const CARDS = {roast:["🔥 Roast card","🔥 毒舌卡"],challenge:["⚔️ Challenge a friend","⚔️ 挑战朋友"],
  weekly:["📅 Weekly report","📅 周报卡"],compare:["🪞 Before / after","🪞 前后对比"]};
const I18N = {states:["Frog states","蛙的状态"],personas:["Demo Hevy humans","演示人类"],poses:["📸 Pose for the screenshot","📸 截图前摆个 pose"],
  outfit:["Outfit & props","装扮与道具"],studio:["Share studio","分享工作室"],stats:["Muscle report card","肌群成绩单"]};
const LOAD_TIPS = [["Tip: poke the frog. It loves that. (It does not.)","小贴士：戳蛙。它超爱。（并不）"],
  ["Tip: leg day builds character. And quads.","小贴士：练腿塑造品格，还有股四头。"],
  ["Tip: the mushroom is load-bearing.","小贴士：蘑菇是承重结构。"]];

let lang=0, currentState="skipleg", currentPose="none", outfit=null;
let captionIdx = Math.floor(Math.random()*CAPTIONS.length);
const values = Object.fromEntries(MUSCLES.map(m=>[m,0]));
const poseValues = Object.fromEntries(POSES.slice(1).map(p=>[p,0]));
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = id => document.getElementById(id);
$("loadTip").textContent = LOAD_TIPS[Math.floor(Math.random()*LOAD_TIPS.length)][0];

const canvas=$("gl");
let renderer;
try{ renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true}); }
catch(e){ document.getElementById("loading").innerHTML=
  "The frog needs WebGL. It refuses to be a JPEG.<br><small>蛙需要 WebGL，它拒绝当一张图。</small>";
  throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<820?1.6:2));
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.05;
renderer.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene();
scene.background=(()=>{const c=document.createElement("canvas");c.width=16;c.height=512;
  const x=c.getContext("2d");const g=x.createLinearGradient(0,0,0,512);
  g.addColorStop(0,"#f7e7bd");g.addColorStop(0.55,"#eec25e");g.addColorStop(1,"#d99a2b");
  x.fillStyle=g;x.fillRect(0,0,16,512);const t=new THREE.CanvasTexture(c);
  t.colorSpace=THREE.SRGBColorSpace;return t;})();
const pmrem=new THREE.PMREMGenerator(renderer);
scene.environment=pmrem.fromScene(new RoomEnvironment(),0.04).texture;
scene.environmentIntensity=0.55;
const camera=new THREE.PerspectiveCamera(32,1,0.1,100);
camera.position.set(0,2.9,14.6);
const controls=new OrbitControls(camera,canvas);
controls.target.set(0,2.5,0); controls.enablePan=false;
controls.minDistance=8; controls.maxDistance=20; controls.rotateSpeed=0.85; controls.zoomSpeed=0.8;
controls.maxPolarAngle=Math.PI*0.62; controls.enableDamping=true; controls.autoRotateSpeed=2.2;
canvas.addEventListener("pointerdown",()=>{if(controls.autoRotate){controls.autoRotate=false;$("turntable")?.classList.remove("on");}});
scene.add(new THREE.HemisphereLight(0xfff6e0,0x8a6a3a,0.55));
const key=new THREE.DirectionalLight(0xfff2dd,2.6); key.position.set(-6,9,5); scene.add(key);
const fill=new THREE.DirectionalLight(0xdde8ff,0.55); fill.position.set(5,3,5); scene.add(fill);
const rim=new THREE.DirectionalLight(0xffe9b0,1.3); rim.position.set(0,6,-7); scene.add(rim);
// soft contact shadow disc
const shadowTex=(()=>{const c=document.createElement("canvas");c.width=c.height=256;
  const x=c.getContext("2d");const g=x.createRadialGradient(128,128,10,128,128,128);
  g.addColorStop(0,"rgba(0,0,0,0.42)");g.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=g;x.fillRect(0,0,256,256);
  return new THREE.CanvasTexture(c);})();
const shadow=new THREE.Mesh(new THREE.PlaneGeometry(7.5,4.2),
  new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false}));
shadow.rotation.x=-Math.PI/2; shadow.position.y=0.02; scene.add(shadow);

let morphMesh=null, props={}, smileMesh=null, frog=null, pupils=[];
let mixer=null, actions={}, currentClip=null, clipBusyUntil=0, bones={};
const GAIT_BY_STATE={base:["walk",1],skipleg:["walk",1.25],balanced:["walk",1.05],max:["walk_proud",0.9],
  pr:["walk_proud",1.15],fresh:["walk_proud",1],laugh:["walk",0.9],dead:["walk_tired",0.8],
  mushroom:["idle",1],ghost:["walk_tired",0.7],wall:["walk_limp",0.85],deload:["walk_tired",1],
  creatine:["walk",0.95],cardio:["walk_proud",1.7],custom:["walk",1]};
function playClip(name,{loop=true,timeScale=1,fade=0.25,once=false}={}){
  const next=actions[name]; if(!next) return false;
  if(currentClip===name&&loop) { next.timeScale=timeScale; return true; }
  next.reset(); next.enabled=true; next.setEffectiveWeight(1);
  next.setLoop(loop?THREE.LoopRepeat:THREE.LoopOnce,Infinity);
  next.clampWhenFinished=!loop; next.timeScale=timeScale; next.play();
  const prev=actions[currentClip];
  if(prev&&prev!==next) prev.crossFadeTo(next,fade,true);
  currentClip=name;
  if(once) clipBusyUntil=performance.now()+next.getClip().duration*1000/timeScale;
  return true;
}
function gaitClip(){ return currentPose!=="none" ? ["idle",1] : (GAIT_BY_STATE[currentState]||GAIT_BY_STATE.base); }
function syncGait(fade=0.3){ if(performance.now()<clipBusyUntil) return;
  const [name,ts]=gaitClip(); playClip(name,{timeScale:reduced?0.001:ts,fade}); }
function playOnce(name,{timeScale=1,fade=0.12}={}){
  if(!actions[name]) return false;
  playClip(name,{loop:false,once:true,timeScale,fade});
  const dur=actions[name].getClip().duration*1000/timeScale;
  setTimeout(()=>{ clipBusyUntil=0; syncGait(0.35); },dur+60);
  return true;
}
function applyValues(){
  if(!morphMesh) return;
  const dict=morphMesh.morphTargetDictionary;
  for(const m of MUSCLES) if(m in dict){const v=values[m];
    let vv=v<0?v:Math.sign(v)*Math.pow(Math.abs(v),0.92)*1.02;
    if(m==="abs"&&values.belly>0.45) vv*=Math.max(0.25,1-(values.belly-0.45));
    morphMesh.morphTargetInfluences[dict[m]]=vv;}
  for(const p of POSES.slice(1)){ const k="pose_"+p; if(k in dict) morphMesh.morphTargetInfluences[dict[k]]=poseValues[p]; }
  renderStats();
}
function applyProps(){
  const show=new Set([...(STATE_PROPS[currentState]||[]),...(POSE_PROPS[currentPose]||[]),
    ...(outfit?OUTFITS[outfit].props:[])]);
  for(const [name,obj] of Object.entries(props)){
    const vis=show.has(name);
    if(vis&&!obj.visible){obj.userData.popT=performance.now();}
    obj.visible=vis;}
  if(smileMesh) smileMesh.visible=!show.has("prop_laugh_mouth");
}
function setRoast(text){
  const r=$("roast"); r.animate(
    [{transform:"translateY(6px) scale(.985)",opacity:.4},{transform:"none",opacity:1}],
    {duration:reduced?1:260,easing:"cubic-bezier(.2,1.6,.4,1)"});
  r.textContent = text ?? (currentPose!=="none" && Math.random()<0.5
    ? POSE_ROASTS[currentPose][lang]
    : (STATE_ROASTS[currentState]?.[lang] ?? dynamicRoast(values,lang)));
}
let tween=null;
function tweenTo(toMuscles,toPose,dur=750){
  tween={fromM:{...values},toM:toMuscles,fromP:{...poseValues},toP:toPose,t0:performance.now(),dur:reduced?1:dur};
  Object.assign(values,toMuscles); Object.assign(poseValues,toPose);
  syncSliders(); applyValues(); applyProps();
}
const POSE_CAP={double_biceps:0.82,back_spread:0.85,side_chest:0.85,laugh:0.9,lie:1,wall:0.9,trophy:0.88,thinker:0.9,most_muscular:0.85,selfie:0.88};
function poseTarget(name){ return Object.fromEntries(POSES.slice(1).map(p=>[p,p===name?(POSE_CAP[p]??1):0])); }
function setPreset(name){
  currentState=name;
  const to=Object.fromEntries(MUSCLES.map(m=>[m,PRESETS[name][m]??0]));
  tweenTo(to,{...poseValues});
  document.querySelectorAll("#presets button").forEach(b=>b.classList.toggle("on",b.dataset.p===name));
  setRoast(); if(name==="pr"){ confettiBurst(); playOnce("celebrate"); sfxFanfare?.(); }
  else if(name==="laugh"){ playOnce("laugh"); sfxLaugh(); }
  else syncGait();
}
function setPose(name){
  currentPose=name;
  tweenTo({...values},poseTarget(name),650);
  document.querySelectorAll("#poses button").forEach(b=>b.classList.toggle("on",b.dataset.pose===name));
  setRoast(POSE_ROASTS[name][lang]);
  // camera auto-frame: lie/wall get a wider shot
  const dist = name==="lie"?17.5:14.6;
  camera.position.setLength(dist);
  if(name==="laugh"){ playOnce("laugh"); sfxLaugh(); } else syncGait();
}
function syncSliders(){
  document.querySelectorAll("#sliders input").forEach(inp=>inp.value=values[inp.dataset.m]);
}
function renderStats(){
  const top=Object.entries(values).filter(([k])=>k!=="belly").sort((a,b)=>b[1]-a[1]).slice(0,5);
  const bot=Object.entries(values).filter(([k])=>k!=="belly").sort((a,b)=>a[1]-b[1])[0];
  $("stats").innerHTML=top.map(([k,v])=>
    `<div class="stat"><span>${MUSCLE_LABEL[k][lang]}</span><span class="bar"><i style="width:${Math.max(2,Math.min(100,(v+0.5)/2.1*100))}%"></i></span><b>${v>=1.3?"S":v>=1?"A":v>=0.6?"B":v>=0.25?"C":"D"}</b></div>`).join("")
    +`<div class="stat"><span>💀 ${MUSCLE_LABEL[bot[0]][lang]}</span><span class="bar"><i style="width:${Math.max(2,(bot[1]+0.5)/2.1*100)}%"></i></span><b>${bot[1].toFixed(1)}</b></div>`;
}
// ---- build UI ----
function chipRow(elId,items,attr,onClick){
  const el=$(elId); el.innerHTML="";
  for(const [key,label] of items){
    const b=document.createElement("button"); b.textContent=label[lang]; b.dataset[attr]=key;
    if(attr==="persona") b.className="dashed";
    b.addEventListener("click",()=>onClick(key)); el.appendChild(b);
  }
}
function buildUI(){
  chipRow("presets",Object.keys(PRESETS).map(k=>[k,PRESET_LABEL[k]]),"p",setPreset);
  chipRow("personas",Object.keys(PERSONAS).map(k=>[k,PERSONAS[k].label]),"persona",applyPersona);
  document.querySelectorAll("#personas button").forEach(b=>{
    b.title=PERSONAS[b.dataset.persona].desc?.[lang]||"";});
  chipRow("poses",POSES.map(p=>[p,POSE_LABEL[p]]),"pose",setPose);
  chipRow("outfit",Object.keys(OUTFITS).map(k=>[k,OUTFITS[k].label]),"outfit",k=>{
    outfit = outfit===k?null:k;
    document.querySelectorAll("#outfit button").forEach(b=>b.classList.toggle("on",b.dataset.outfit===outfit));
    applyProps(); squash=1; if(outfit) setRoast(lang?"装扮上身。蛙的时尚感是训练出来的。":"Outfit on. The frog\u2019s fashion sense is load-bearing.");
  });
  document.querySelectorAll("#presets button").forEach(b=>b.classList.toggle("on",b.dataset.p===currentState));
  document.querySelectorAll("#poses button").forEach(b=>b.classList.toggle("on",b.dataset.pose===currentPose));
  const bg=$("bgSel"), card=$("cardSel");
  bg.innerHTML=Object.entries(BGS).map(([k,v])=>`<option value="${k}">${v[lang]}</option>`).join("");
  card.innerHTML=Object.entries(CARDS).map(([k,v])=>`<option value="${k}">${v[lang]}</option>`).join("");
  document.querySelectorAll("[data-i18n]").forEach(el=>el.textContent=I18N[el.dataset.i18n][lang]);
  $("share").textContent=lang?"生成分享图":"Make share image";
  $("captionBtn").textContent=lang?"🎲 换一句文案":"🎲 New caption";
  $("challengeBtn").textContent=lang?"🔗 复制挑战链接":"🔗 Copy challenge link";
  $("creatine").textContent=lang?"🥄 来勺肌酸":"🥄 Creatine";
  $("tour").textContent=lang?"▶ 评审导览":"▶ Judge tour";
  $("turntable").textContent=lang?"🔄 转台":"🔄 Turntable";
  $("pokeHint").textContent=lang?"👉 戳蛙 · 拖蛙甩飞它":"👉 poke · drag & throw the frog";
  $("chaosTitle").textContent=lang?"🌀 制造混乱":"🌀 Cause chaos";
  $("throwDumbbell").textContent=lang?"🏋️ 扔哑铃":"🏋️ Throw dumbbell";
  $("throwChicken").textContent=lang?"🍗 扔鸡腿":"🍗 Throw chicken";
  $("chaosBtn").textContent=lang?"🎲 随机事件":"🎲 Random event";
  if($("trainTitle")) $("trainTitle").textContent=lang?"🏋️ 让蛙训练":"🏋️ Make the frog train";
  for(const [id,en,zh] of [["train_squat","🦵 Squat","🦵 深蹲"],["train_curl","💪 Curl","💪 弯举"],
      ["train_laugh","🤣 Laugh","🤣 捧腹大笑"],["train_fall","🫠 Fall over","🫠 摔一跤"]])
    if($(id)) $(id).textContent=lang?zh:en;
  syncChaos();
  $("title").textContent=lang?"训练奶蛙":"BUFF NAIWA";
  $("subtitle").textContent=lang?"你的训练数据，长在蛙身上。蛙有意见。":"Your training data, grown on a frog. The frog has opinions.";
  document.querySelectorAll("#sliders span").forEach(s=>s.textContent=MUSCLE_LABEL[s.dataset.m][lang]);
}
const sliderBox=$("sliders");
for(const m of MUSCLES){
  const row=document.createElement("label"); row.className="srow";
  row.innerHTML=`<span data-m="${m}">${MUSCLE_LABEL[m][0]}</span><input type="range" min="-0.6" max="1.8" step="0.01" value="0" data-m="${m}" aria-label="${m}">`;
  row.querySelector("input").addEventListener("input",e=>{
    values[m]=parseFloat(e.target.value); currentState="custom";
    document.querySelectorAll("#presets button").forEach(b=>b.classList.remove("on"));
    applyValues(); setRoast(dynamicRoast(values,lang));
  });
  sliderBox.appendChild(row);
}
$("lang").addEventListener("click",()=>{ lang=1-lang; $("lang").textContent=lang?"EN":"中文"; buildUI(); setRoast(); renderStats(); syncHevyBox?.(); syncSharePreview?.(); });
$("captionBtn").addEventListener("click",()=>{
  captionIdx=(captionIdx+1)%CAPTIONS.length;
  const pool=Math.random()<0.35?LAB_REPORTS[Math.floor(Math.random()*LAB_REPORTS.length)][lang]
    :Math.random()<0.5&&STATE_ROASTS[currentState]?STATE_ROASTS[currentState][lang]:CAPTIONS[captionIdx][lang];
  setRoast(pool); squash=0.7;
});
$("creatine").addEventListener("click",()=>{
  const boost={...values};
  for(const m of MUSCLES) boost[m]=Math.min(1.8,(values[m]||0)+0.22);
  boost.belly=Math.min(1.4,(values.belly||0)+0.3);
  tweenTo(boost,{...poseValues},500);
  setRoast(STATE_ROASTS.creatine[lang]); confettiBurst(40); playOnce("curl",{timeScale:1.6});
  const hint=$("pokeHint"); hint.textContent=lang?"🥄 肌酸储水中…":"🥄 creatine water loading…";
  setTimeout(()=>{tweenTo(Object.fromEntries(MUSCLES.map(m=>[m,PRESETS[currentState]?.[m]??values[m]-0.22])),{...poseValues},900);
    hint.textContent=lang?"👉 戳一下蛙":"👉 poke the frog";},2600);
});
$("turntable").addEventListener("click",e=>{
  controls.autoRotate=!controls.autoRotate;
  e.currentTarget.classList.toggle("on",controls.autoRotate);
});
let tourTimer=null;
function stopTour(){clearInterval(tourTimer);tourTimer=null;$("tour").textContent=lang?"▶ 评审导览":"▶ Judge tour";}
$("tour").addEventListener("click",()=>{
  const seq=[["skipleg","double_biceps"],["mushroom","lie"],["pr","trophy"],["balanced","back_spread"],
             ["wall","wall"],["max","most_muscular"],["laugh","laugh"],["ghost","thinker"],["balanced","none"]];
  if(tourTimer){stopTour();return;}
  let i=0; $("tour").textContent=lang?"⏹ 停止导览":"⏹ Stop tour";
  const step=()=>{ if(i>=seq.length){stopTour();return;}
    setPreset(seq[i][0]); setPose(seq[i][1]);
    if(i===8){triggerEvent("seagull");setTimeout(()=>throwItem("dumbbell"),900);setTimeout(()=>playOnce("squat"),1900);}
    i++; };
  step(); tourTimer=setInterval(step,2800);
});
// challenge link: encode frog state in URL hash (social, no server)
function stateHash(){
  const data={s:currentState,p:currentPose,o:outfit,
    v:Object.fromEntries(MUSCLES.map(m=>[m,+values[m].toFixed(2)]))};
  return "#frog="+btoa(unescape(encodeURIComponent(JSON.stringify(data))));
}
$("challengeBtn").addEventListener("click",async()=>{
  const url=location.origin+location.pathname+stateHash();
  try{ await navigator.clipboard.writeText(url);
    setRoast(lang?"挑战链接复制好了。发给朋友，让蛙审判他。":"Challenge link copied. Send it to a friend. The frog will judge them."); squash=1.2; confettiBurst(36);
  }catch(e){ prompt(lang?"复制这个链接":"Copy this link",url); }
});
function loadFromHash(){
  const m=location.hash.match(/#frog=([A-Za-z0-9+/=]+)/); if(!m) return false;
  try{
    const data=JSON.parse(decodeURIComponent(escape(atob(m[1]))));
    currentState=data.s||"custom"; outfit=data.o||null;
    const to=Object.fromEntries(MUSCLES.map(k=>[k,data.v?.[k]??0]));
    currentPose=data.p||"none";
    tweenTo(to,poseTarget(currentPose),900);
    setRoast(lang?"朋友的蛙已送达。蛙开始审判。":"Your friend's frog has arrived. Judgement begins.");
    document.title=(lang?"朋友的蛙 · ":"A friend's frog · ")+document.title;
    return true;
  }catch(e){ return false; }
}
// ---- share studio ----
function drawBg(x,W,H,kind){
  const grad=(c1,c2)=>{const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,c1);g.addColorStop(1,c2);
    x.fillStyle=g;x.fillRect(0,0,W,H);};
  if(kind==="gym"){ grad("#3a3f4a","#171a21"); x.fillStyle="rgba(245,197,66,.9)";
    x.font="900 54px system-ui"; x.textAlign="center"; x.fillText("NO PAIN · NO GAIN · NO LEGS?",W/2,210);
    x.fillStyle="rgba(255,255,255,.14)";
    for(let i=0;i<5;i++){x.fillRect(70+i*200,H-360,26,300);x.fillRect(40+i*200,H-380,86,22);} }
  else if(kind==="beach"){ grad("#8fd8f2","#f7e3a1"); x.fillStyle="#ffd23e";
    x.beginPath();x.arc(W-170,240,90,0,7);x.fill(); }
  else if(kind==="office"){ grad("#dfe5ec","#aeb9c6"); x.fillStyle="#5b6b7d";
    x.font="800 44px system-ui"; x.textAlign="center"; x.fillText("Q3 GAINS REVIEW",W/2,210);
    x.strokeStyle="rgba(91,107,125,.5)";x.lineWidth=4;
    for(let i=0;i<4;i++){x.beginPath();x.moveTo(90,H-320+i*52);x.lineTo(W-90,H-320+i*52);x.stroke();} }
  else if(kind==="podium"){ grad("#f5c542","#e08a1e"); x.fillStyle="#8a5a12";
    x.fillRect(W/2-260,H-430,520,90); x.fillStyle="#fff"; x.font="900 64px system-ui";
    x.textAlign="center"; x.fillText("1",W/2,H-360); }
  else if(kind==="void"){ grad("#14101f","#000"); x.fillStyle="#fff";
    for(let i=0;i<140;i++){x.globalAlpha=Math.random();x.fillRect(Math.random()*W,Math.random()*H,3,3);} x.globalAlpha=1; }
  else { x.fillStyle="#f5c542"; x.fillRect(0,0,W,H); }
}
async function captureFrog(){
  renderer.render(scene,camera);
  const img=new Image();
  await new Promise((res,rej)=>{img.onload=res;img.onerror=rej;
    img.src=canvas.toDataURL("image/png");});
  return img;
}
function wrapText(x,text,W,y,lh,maxLines=4){
  const words=lang?[...text]:text.split(" "); let line="",lines=[];
  for(const w of words){ const t=lang?line+w:(line?line+" "+w:w);
    if(x.measureText(t).width>W-140&&line){lines.push(line);line=w;}else line=t; }
  if(line)lines.push(line);
  lines.slice(0,maxLines).forEach((l,i)=>x.fillText(l,W/2,y+i*lh));
  return Math.min(lines.length,maxLines);
}
$("share").addEventListener("click",async()=>{
  const img=await captureFrog();
  const W=1080,H=1350,c=document.createElement("canvas"); c.width=W;c.height=H;
  const x=c.getContext("2d"); const bg=$("bgSel").value, card=$("cardSel").value;
  drawBg(x,W,H,bg);
  const dark=["gym","void"].includes(bg);
  x.fillStyle=dark?"#f5c542":"#1c1c1c"; x.font="900 84px system-ui,sans-serif"; x.textAlign="center";
  x.fillText(lang?"训练奶蛙":"BUFF NAIWA",W/2,112);
  x.font="700 34px system-ui"; x.globalAlpha=.75;
  x.fillText(lang?"你的训练数据，长在蛙身上":"your training data, grown on a frog",W/2,158); x.globalAlpha=1;
  // pose badge
  x.font="800 36px system-ui"; const badge=POSE_LABEL[currentPose][lang];
  const bw=x.measureText(badge).width+44;
  x.fillStyle="#1c1c1c"; x.beginPath(); x.roundRect(W/2-bw/2,182,bw,56,28); x.fill();
  x.fillStyle="#f5c542"; x.fillText(badge,W/2,220);
  const s=Math.min((W-80)/img.width,(H-560)/img.height);
  x.drawImage(img,(W-img.width*s)/2,255,img.width*s,img.height*s);
  x.fillStyle=dark?"#fff":"#1c1c1c"; x.font="700 44px system-ui,sans-serif";
  let text=$("roast").textContent;
  if(card==="challenge") text=lang?"我蛙这样，你蛙呢？敢不敢发出来比比。":"My frog looks like this. Show me yours. Coward.";
  if(card==="weekly") text=lang?"本周战报：蛙还活着，肌群在说话。":"Weekly report: frog alive, muscles talking.";
  if(card==="compare") text=lang?"曾经的我：法棍。现在的蛙：纪念碑。":"Past me: breadstick. Current frog: monument.";
  wrapText(x,text,W,H-300,56);
  if(card==="weekly"||card==="compare"){
    const top=Object.entries(values).filter(([k])=>k!=="belly").sort((a,b)=>b[1]-a[1]).slice(0,3);
    x.font="800 36px system-ui";
    top.forEach(([k,v],i)=>{ x.fillText(`${MUSCLE_LABEL[k][lang]} ${"█".repeat(Math.max(1,Math.round((v+0.5)*6)))} ${v.toFixed(1)}`,W/2,H-190+i*48); });
    const bot=Object.entries(values).filter(([k])=>k!=="belly").sort((a,b)=>a[1]-b[1])[0];
    x.fillText(`💀 ${MUSCLE_LABEL[bot[0]][lang]} ${bot[1].toFixed(1)}`,W/2,H-190+3*48);
  }
  x.font="500 32px system-ui"; x.fillStyle=dark?"#ccc":"#555";
  x.fillText(`🌀 CHAOS ${chaosScore} · ${chaosRank()}`,W/2,H-92);
  x.fillText("powered by Hevy data · the frog judges you",W/2,H-40);
  c.toBlob(async blob=>{
    const file=new File([blob],"buff-naiwa.png",{type:"image/png"});
    if(navigator.canShare?.({files:[file]})){ try{await navigator.share({files:[file]});return;}catch(e){} }
    const a=document.createElement("a"); a.href=URL.createObjectURL(blob);
    a.download="buff-naiwa.png"; a.click();
  },"image/png");
});
// ---- confetti (canvas overlay, no lib) ----
let audioCtx=null;
function boing(){ if(reduced||muted) return;
  try{ audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();
    const o=audioCtx.createOscillator(),g=audioCtx.createGain();
    o.type="sine"; const t=audioCtx.currentTime;
    o.frequency.setValueAtTime(320+Math.random()*80,t);
    o.frequency.exponentialRampToValueAtTime(90,t+0.16);
    g.gain.setValueAtTime(0.12,t); g.gain.exponentialRampToValueAtTime(0.001,t+0.18);
    o.connect(g).connect(audioCtx.destination); o.start(t); o.stop(t+0.2);
  }catch(e){} }
const ripples=[];
function spawnRipple(e){const r=canvas.getBoundingClientRect();
  ripples.push({x:e.clientX-r.left,y:e.clientY-r.top,t0:performance.now()});}
const confetti=[];
function confettiBurst(n=90){
  if(reduced) return;
  for(let i=0;i<n;i++) confetti.push({x:Math.random(),y:-0.05,vx:(Math.random()-0.5)*0.004,
    vy:0.003+Math.random()*0.005,s:5+Math.random()*7,r:Math.random()*6.28,vr:(Math.random()-0.5)*0.3,sw:Math.random()*6.28,
    c:["#f5c542","#1c1c1c","#fff","#e4572e","#2ec4b6"][i%5]});
}
const confCanvas=document.createElement("canvas");
confCanvas.style.cssText="position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
$("stage").appendChild(confCanvas);
function drawConfetti(){
  const r=canvas.getBoundingClientRect();
  confCanvas.width=r.width; confCanvas.height=r.height;
  const x=confCanvas.getContext("2d"); x.clearRect(0,0,r.width,r.height);
  for(let i=confetti.length-1;i>=0;i--){ const p=confetti[i];
    p.vy+=0.00012; p.x+=p.vx+Math.sin(p.sw+=0.08)*0.0012; p.y+=p.vy; p.r+=p.vr;
    if(p.y>1.05){confetti.splice(i,1);continue;}
    x.save(); x.translate(p.x*r.width,p.y*r.height); x.rotate(p.r);
    x.fillStyle=p.c; x.fillRect(-p.s/2,-p.s/2,p.s,p.s*0.6); x.restore();
  }
}
// ---- load frog ----
function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  renderer.setSize(w,h,false); camera.aspect=w/h; camera.fov=w<h?42:32; camera.updateProjectionMatrix();
}
addEventListener("resize",resize);
const glbUrl=window.__GLB_DATA_URL__||"naiwa_morph_meshopt.glb";
const loader=new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
loader.load(glbUrl,gltf=>{
  frog=gltf.scene; scene.add(frog);
  frog.traverse(o=>{
    if(o.morphTargetDictionary&&Object.keys(o.morphTargetDictionary).length>5) morphMesh=o;
    if(o.name.startsWith("prop_")) props[o.name]=o;
    if(o.name.includes("微笑")) smileMesh=o;
    if(o.name.includes("瞳孔")) pupils.push(o);
    if(o.isSkinnedMesh) o.frustumCulled=false;
    if(o.isBone) bones[o.name]=o;
    if(o.isMesh&&o.material&&o.material.isMeshStandardMaterial){
      o.material.roughness=Math.max(0.55,Math.min(0.78,o.material.roughness??0.65));
      o.material.envMapIntensity=0.38;
    }
  });
  mixer=new THREE.AnimationMixer(frog);
  for(const clip of gltf.animations) actions[clip.name]=mixer.clipAction(clip);
  for(const p of pupils) p.userData.basePos=p.position.clone();
  console.log("morphs",morphMesh?Object.keys(morphMesh.morphTargetDictionary):null,
    "clips",Object.keys(actions),"bones",Object.keys(bones).length);
  syncGait(0.01);
  buildUI(); resize();
  if(!loadFromHash()) setPreset("skipleg");
  if(pendingHevyData) applyHevyData(pendingHevyData);
  $("loading").style.transition="opacity .45s";$("loading").style.opacity="0";setTimeout(()=>$("loading").remove(),480);
},undefined,err=>{
  $("loading").innerHTML=(lang?"蛙加载失败。它在装死。":"The frog failed to load. It is playing dead.")
    +"<br><small>"+err.message+"</small>";
});
// ================= ALIVE FROG SYSTEM (round 4) =================
// How-to-Fish rules: the joke happens in the system, not the caption.
// Jelly physics, drag & throw, thrown objects, random events, idle agency,
// mood, chaos score. Plus: the frog is always walking somewhere.
const phys={x:0,y:0,vx:0,vy:0,rot:0,vr:0,grabbed:false};
const spring={s:0,v:0};               // jelly squash spring (s>0 squashed)
const walk={phase:0,amp:1,speed:2.4,ground:0};
const WALK_BY_STATE={base:[2.4,1],skipleg:[2.6,1.05],balanced:[2.8,1.1],max:[2.2,1.25],
  pr:[3.4,1.35],fresh:[3.0,1.15],laugh:[2.0,0.9],dead:[1.1,0.55],mushroom:[0.7,0.4],
  ghost:[0.9,0.5],wall:[0.8,0.45],deload:[1.6,0.7],creatine:[2.0,0.85],cardio:[4.2,1.3],custom:[2.4,1]};
let chaosScore=0,combo=0,comboAt=0,mood=0,strikeUntil=0,dodgeX=0,lastInteract=performance.now();
let nextEventAt=performance.now()+22000,nextIdleAt=performance.now()+9000,eventBusy=false;
const achievements=new Set(JSON.parse(localStorage.getItem("buffNaiwaAch")||"[]"));
const ACH={first_throw:["🎯 First throw","🎯 第一次投掷"],air_frog:["✈️ Air frog","✈️ 飞蛙"],
  wall_bounce:["🧱 Wall bounce","🧱 撞墙反弹"],combo5:["🔥 Combo ×5","🔥 连招×5"],
  combo10:["🌋 Combo ×10","🌋 连招×10"],strike:["✊ Frog strike","✊ 蛙罢工"],
  seagull:["🕊️ Robbed by seagull","🕊️ 被海鸥抢劫"],sneak:["🍗 Caught snacking","🍗 偷吃被抓"],
  chaos500:["🌀 Chaos 500","🌀 混乱值500"],poke50:["👉 50 pokes","👉 戳50次"]};
function chaosRank(){return chaosScore>=800?(lang?"等级：自然灾害":"rank: natural disaster")
  :chaosScore>=500?(lang?"等级：健身房祸害":"rank: gym menace")
  :chaosScore>=250?(lang?"等级：认证混乱":"rank: certified chaos")
  :chaosScore>=100?(lang?"等级：热身蛙":"rank: warm-up frog")
  :(lang?"等级：无辜蛙":"rank: innocent frog");}
function syncChaos(){const el=$("chaosHud");if(!el)return;
  el.innerHTML=`🌀 CHAOS ${chaosScore}${combo>1?` ×${combo}`:""}<small>${chaosRank()}</small>`;
  const wall=$("achieveWall");
  if(wall)wall.textContent=achievements.size?("🏅 "+[...achievements].map(id=>ACH[id]?.[lang]||id).join(" · ")):"";}
function thought(emoji,ms=2200){const el=$("thought");if(!el)return;
  el.textContent=emoji;el.style.opacity=1;clearTimeout(thought._t);
  thought._t=setTimeout(()=>el.style.opacity=0,ms);}
function toast(text){const el=$("toast");if(!el)return;el.textContent=text;el.classList.add("show");
  clearTimeout(toast._t);toast._t=setTimeout(()=>el.classList.remove("show"),2600);}
function unlock(id){if(achievements.has(id))return;achievements.add(id);
  localStorage.setItem("buffNaiwaAch",JSON.stringify([...achievements]));
  toast((lang?"🏅 成就解锁：":"🏅 Achievement: ")+(ACH[id]?.[lang]||id));confettiBurst(50);syncChaos();}
function addChaos(n){const now=performance.now();
  combo=(now-comboAt<2600)?combo+1:1;comboAt=now;
  const mult=1+Math.min(combo-1,9)*0.5;
  const gained=Math.round(n*mult);chaosScore+=gained;
  const pop=document.createElement("div");pop.className="scoreFloat";
  pop.textContent="+"+gained+(combo>1?" ×"+combo:"");
  pop.style.left=(38+Math.random()*24)+"%";pop.style.top=(30+Math.random()*18)+"%";
  $("scorePop")?.appendChild(pop);setTimeout(()=>pop.remove(),1150);
  if(combo===5)unlock("combo5");if(combo===10)unlock("combo10");
  if(chaosScore>=500)unlock("chaos500");
  syncChaos();return mult;}
let muted=false;
function sfxFanfare(){ if(reduced||muted) return;
  try{ audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();
    [523,659,784,1047].forEach((f,i)=>{ const t=audioCtx.currentTime+i*0.11;
      const o=audioCtx.createOscillator(),g=audioCtx.createGain(),fl=audioCtx.createBiquadFilter();
      o.type="square"; o.frequency.value=f; fl.type="lowpass"; fl.frequency.value=2400;
      g.gain.setValueAtTime(0.09,t); g.gain.exponentialRampToValueAtTime(0.001,t+(i===3?0.55:0.16));
      o.connect(fl).connect(g).connect(audioCtx.destination); o.start(t); o.stop(t+0.6); });
  }catch(e){} }
// ---- sound design (round 5): all WebAudio-synthesized, zero audio files ----
let noiseBuf=null, audioUnlocked=false;
function ensureAudio(){ try{
    audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();
    if(audioCtx.state==="suspended") audioCtx.resume();
    if(!noiseBuf){ noiseBuf=audioCtx.createBuffer(1,audioCtx.sampleRate*0.5,audioCtx.sampleRate);
      const d=noiseBuf.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1; }
    audioUnlocked=true;
  }catch(e){} }
addEventListener("pointerdown",ensureAudio,{passive:true});
addEventListener("keydown",ensureAudio);
const jit=()=>0.92+Math.random()*0.16;
function blip(f0,f1,dur,type="sine",gain=0.1,delay=0){ if(reduced||muted||!audioUnlocked) return;
  try{ const t=audioCtx.currentTime+delay,o=audioCtx.createOscillator(),g=audioCtx.createGain();
    o.type=type; o.frequency.setValueAtTime(f0*jit(),t);
    o.frequency.exponentialRampToValueAtTime(Math.max(30,f1*jit()),t+dur);
    g.gain.setValueAtTime(gain,t); g.gain.exponentialRampToValueAtTime(0.001,t+dur+0.03);
    o.connect(g).connect(audioCtx.destination); o.start(t); o.stop(t+dur+0.06); }catch(e){} }
function noiseHit(dur,f0,f1,type="lowpass",gain=0.15,q=1,delay=0){ if(reduced||muted||!audioUnlocked) return;
  try{ const t=audioCtx.currentTime+delay,src=audioCtx.createBufferSource(); src.buffer=noiseBuf;
    const fl=audioCtx.createBiquadFilter(); fl.type=type; fl.Q.value=q;
    fl.frequency.setValueAtTime(f0*jit(),t); fl.frequency.exponentialRampToValueAtTime(f1*jit(),t+dur);
    const g=audioCtx.createGain(); g.gain.setValueAtTime(gain,t);
    g.gain.exponentialRampToValueAtTime(0.001,t+dur+0.02);
    src.connect(fl).connect(g).connect(audioCtx.destination); src.start(t); src.stop(t+dur+0.05); }catch(e){} }
let stepSide=0;
function sfxStep(heavy=false){ stepSide=1-stepSide;
  noiseHit(0.08,heavy?300:420,120,"lowpass",heavy?0.20:0.10);
  blip((heavy?95:120)*(stepSide?1.05:0.95),65,0.09,"sine",heavy?0.16:0.08); }
function sfxScream(){ blip(880,240,0.45,"sawtooth",0.07); blip(1320,360,0.45,"square",0.03); }
function sfxLaugh(){ for(let i=0;i<4;i++) blip(480+i*35,330+i*25,0.09,"square",0.055,i*0.16); }
function sfxGrunt(){ blip(95,58,0.4,"sawtooth",0.10); noiseHit(0.35,320,180,"lowpass",0.06); }
function sfxClang(){ blip(2200,2100,0.28,"square",0.035); blip(3310,3200,0.22,"square",0.025); }
function sfxWhoosh(){ noiseHit(0.3,420,1700,"bandpass",0.16,1.6); }
function sfxGull(){ blip(1450,920,0.09,"square",0.05); blip(1500,950,0.09,"square",0.05,0.13); }
function sfx(kind){if(reduced||muted)return;
  try{audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();
    const t=audioCtx.currentTime,o=audioCtx.createOscillator(),g=audioCtx.createGain();
    const P={boing:[340,90,.16,"sine",.12],thud:[120,45,.14,"triangle",.2],
      squeak:[700,1200,.09,"sine",.07],pop:[500,900,.06,"square",.05],
      whistle:[600,1600,.35,"sine",.06],splat:[220,60,.2,"sawtooth",.08]}[kind]||[340,90,.16,"sine",.12];
    o.type=P[3];o.frequency.setValueAtTime(P[0]*(0.92+Math.random()*0.16),t);
    o.frequency.exponentialRampToValueAtTime(P[1],t+P[2]);
    g.gain.setValueAtTime(P[4],t);g.gain.exponentialRampToValueAtTime(0.001,t+P[2]+0.03);
    o.connect(g).connect(audioCtx.destination);o.start(t);o.stop(t+P[2]+0.05);
  }catch(e){}}
// emoji sprite actors (thrown things, seagulls, mushrooms with ambitions)
const actors=[];
function emojiSprite(emoji,size=1.1){
  const c=document.createElement("canvas");c.width=c.height=160;
  const x=c.getContext("2d");x.font="120px system-ui";x.textAlign="center";x.textBaseline="middle";
  x.fillText(emoji,80,86);
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));
  sp.scale.set(size,size,1);scene.add(sp);return sp;}
function spawnActor(emoji,{x=0,y=6,z=1.2,vx=0,vy=0,size=1.1,grav=-9,life=6,spin=0,onHit=null,onDone=null}={}){
  const sp=emojiSprite(emoji,size);sp.position.set(x,y,z);
  const a={sp,vx,vy,grav,life,spin,onHit,onDone,hit:false,t:0};
  actors.push(a);return a;}
const THROWABLES={dumbbell:["🏋️",1.5,"thud",26],chicken:["🍗",1.2,"splat",18],
  protein:["🥛",1.3,"splat",20],trophy:["🏆",1.3,"thud",24],creatine:["🥄",0.9,"pop",12]};
function throwItem(kind="dumbbell"){
  const [emoji,size,sound,pts]=THROWABLES[kind]||THROWABLES.dumbbell;
  const fromLeft=Math.random()<0.5;
  spawnActor(emoji,{x:fromLeft?-6.5:6.5,y:5.6+Math.random(),vx:(fromLeft?1:-1)*(3.4+Math.random()),
    vy:1.2,size,spin:(Math.random()-0.5)*7,
    onHit:()=>{spring.v+=kind==="dumbbell"?7:4.5;phys.vx+=(fromLeft?1:-1)*1.6;sfx(sound);
      addChaos(pts);unlock("first_throw");
      setRoast(kind==="dumbbell"
        ?(lang?"哑铃命中。蛙的减载周被迫提前。":"Dumbbell landed. The frog's deload week starts now.")
        :(lang?"鸡腿命中。蛙表示这算投喂，不算攻击。":"Chicken landed. The frog counts this as feeding, not assault."));}});
  lastInteract=performance.now();}
function pokeRegion(region){
  pokeCount++;lastInteract=performance.now();
  if(Math.random()<0.55) playOnce("poke",{fade:0.06});
  const power={head:3.2,belly:5.2,arm:3.8,leg:2.6}[region]||4;
  spring.v+=power;sfx(region==="belly"?"boing":region==="head"?"squeak":"pop");
  addChaos(6);
  const lines=REGION_LINES[region]||POKE_LINES;
  setRoast(lines[Math.floor(Math.random()*lines.length)][lang]);
  $("pokeHint").textContent=(lang?"👉 戳蛙 ×":"👉 pokes ×")+pokeCount;
  if(pokeCount===50)unlock("poke50");
  // mood: rapid poking annoys the frog
  mood=Math.min(10,mood+1.6);
  if(mood>6&&performance.now()>strikeUntil){
    dodgeX=(Math.random()<0.5?-1:1)*1.7;setRoast(MOOD_LINES.annoyed[lang]);sfx("whistle");}
  if(mood>=10){strikeUntil=performance.now()+4200;mood=0;unlock("strike");
    setRoast(MOOD_LINES.strike[lang]);addChaos(30);
    setTimeout(()=>{if(performance.now()>=strikeUntil)setRoast(MOOD_LINES.forgive[lang]);},4400);}}
// ---- random events: short physical theatre ----
const EVENTS={
  seagull(){sfxWhoosh();setTimeout(sfxGull,250);const ch=spawnActor("🍗",{x:1.6,y:3.4,vx:0,vy:0,grav:0,size:1.1,life:5});
    const gull=spawnActor("🕊️",{x:-7,y:5.4,vx:4.6,vy:-0.5,grav:0,size:1.5,life:5,
      onDone:()=>{}});
    gull.follow=ch;ch.stealAt=performance.now()+1250;
    thought("🕊️🍗?!");setRoast(EVENT_LINES.seagull[lang]);sfx("whistle");addChaos(35);unlock("seagull");},
  spill(){spawnActor("🥛",{x:2.6,y:6.4,vx:-0.6,vy:0,size:1.5,spin:5,
    onHit:()=>{spring.v+=3;sfx("splat");confettiBurst(30);}});
    setRoast(EVENT_LINES.spill[lang]);addChaos(25);},
  trophy(){playOnce("celebrate");spawnActor("🏆",{x:phys.x+0.9,y:7,vx:0,vy:0,size:1.4,spin:2,
    onHit:()=>{spring.v+=6;phys.vr+=2.4;sfx("thud");}});
    setRoast(EVENT_LINES.trophy[lang]);addChaos(30);},
  mushroom(){const db=spawnActor("🏋️",{x:-2.4,y:0.7,vx:0,vy:0,grav:0,size:1.3,life:5});
    const m=spawnActor("🍄",{x:-6.5,y:0.8,vx:3.2,vy:0,grav:0,size:1.2,life:5});
    m.follow=db;db.stealAt=performance.now()+1250;
    thought("🍄💪");setRoast(EVENT_LINES.mushroom[lang]);sfx("pop");addChaos(35);},
  sneak(){playOnce("curl");const ch=spawnActor("🍗",{x:phys.x+1.5,y:2.6,vx:0,vy:0,grav:0,size:1.15,life:3.2});
    spring.v+=2.5;sfx("squeak");
    setTimeout(()=>{ch.sp.position.x=phys.x+0.5;spring.v+=4;sfx("boing");},900);
    thought("🍗😋");setRoast(EVENT_LINES.sneak[lang]);addChaos(28);unlock("sneak");},
  sneeze(){spring.v-=7;phys.vy=3.4;confettiBurst(70);sfx("splat");setTimeout(()=>playOnce("fall",{fade:0.05}),650);
    setRoast(EVENT_LINES.sneeze[lang]);addChaos(32);},
  stairs(){playOnce("fall",{fade:0.05});spring.v+=4;sfx("whistle");
    setTimeout(()=>{spring.v+=6;sfx("thud");},650);
    setRoast(EVENT_LINES.stairs[lang]);addChaos(30);},
  mirror(){setTimeout(()=>playOnce("curl"),1200);spawnActor("🪞",{x:3.1,y:3.2,vx:0,vy:0,grav:0,size:1.7,life:3.4});
    setPose("selfie");setRoast(EVENT_LINES.mirror[lang]);addChaos(22);},
};
function triggerEvent(name){
  const keys=Object.keys(EVENTS);
  const key=name&&EVENTS[name]?name:keys[Math.floor(Math.random()*keys.length)];
  eventBusy=true;EVENTS[key]();
  setTimeout(()=>eventBusy=false,2600);
  nextEventAt=performance.now()+20000+Math.random()*18000;
  return key;}
function idleBehavior(){
  const roll=Math.random();
  if(currentState==="ghost"||currentState==="mushroom"){
    setRoast(lang?"蛙躺平了。走路是明天的事。":"The frog is horizontal. Walking is tomorrow's problem.");return;}
  if(roll<0.3){spring.v+=2.2;sfx("squeak");}                       // counts abs / belly pat
  else if(roll<0.45){playOnce(Math.random()<0.5?"squat":"curl");
    setRoast(lang?"蛙自己加练了。它卷起来了。":"The frog is training on its own now. It has become the grind.");return;}
  else if(roll<0.60){phys.vy=2.2;spring.v+=3;sfx("boing");}        // happy hop
  else if(roll<0.75){setPose(Math.random()<0.5?"double_biceps":"selfie");
    setTimeout(()=>{if(currentPose!=="none")setPose("none");},3200);} // mirror flex
  else{spring.v-=3.5;sfx("whistle");}                              // yawn stretch
  thought(["💭🍗","🪞💪","🥱","🍄","🏋️?"][Math.floor(Math.random()*5)]);
  setRoast(Math.random()<0.45?LAB_REPORTS[Math.floor(Math.random()*LAB_REPORTS.length)][lang]
    :IDLE_LINES[Math.floor(Math.random()*IDLE_LINES.length)][lang]);
  nextIdleAt=performance.now()+9000+Math.random()*7000;}
// walking ground: dashed lane flowing under the frog
const groundTex=(()=>{const c=document.createElement("canvas");c.width=256;c.height=256;
  const x=c.getContext("2d");x.clearRect(0,0,256,256);
  x.fillStyle="rgba(28,28,28,0.16)";x.fillRect(108,18,40,120);
  x.fillStyle="rgba(255,255,255,0.20)";x.fillRect(8,0,10,256);x.fillRect(238,0,10,256);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1,5);return t;})();
const ground=new THREE.Mesh(new THREE.PlaneGeometry(7,22),
  new THREE.MeshBasicMaterial({map:groundTex,transparent:true,depthWrite:false}));
ground.rotation.x=-Math.PI/2;ground.position.set(0,0.01,2);scene.add(ground);
const walkUniforms={uWalkPhase:{value:0},uWalkAmp:{value:1}};
function installWalkShader(mat){
  mat.onBeforeCompile=sh=>{
    sh.uniforms.uWalkPhase=walkUniforms.uWalkPhase;
    sh.uniforms.uWalkAmp=walkUniforms.uWalkAmp;
    sh.vertexShader="uniform float uWalkPhase;\nuniform float uWalkAmp;\n"+sh.vertexShader.replace(
      "#include <morphtarget_vertex>",`#include <morphtarget_vertex>
      {
        vec3 wp = transformed * 3.6998 + vec3(-0.371, 2.163, 0.463);
        float side = sign(wp.x);
        float legW = smoothstep(2.0, 1.15, wp.y) * step(0.08, abs(wp.x));
        float legA = sin(uWalkPhase + (side > 0.0 ? 0.0 : 3.14159)) * 0.34 * uWalkAmp * legW;
        vec2 lp = vec2(wp.z, wp.y - 1.9);
        float lc = cos(legA), ls = sin(legA);
        wp.z = lp.x * lc - lp.y * ls;
        wp.y = 1.9 + lp.x * ls + lp.y * lc;
        float armW = smoothstep(0.78, 1.12, abs(wp.x)) * smoothstep(4.0, 3.4, wp.y) * smoothstep(1.7, 2.2, wp.y);
        float armA = sin(uWalkPhase + (side > 0.0 ? 3.14159 : 0.0)) * 0.46 * uWalkAmp * armW;
        vec2 ap = vec2(wp.z, wp.y - 3.55);
        float ac = cos(armA), as2 = sin(armA);
        wp.z = mix(wp.z, ap.x * ac - ap.y * as2, armW);
        wp.y = mix(wp.y, 3.55 + ap.x * as2 + ap.y * ac, armW);
        float bellyW = smoothstep(0.9, 0.2, abs(wp.x)) * smoothstep(1.4, 2.1, wp.y) * smoothstep(3.3, 2.7, wp.y);
        wp.z += sin(uWalkPhase * 2.0 - 0.9) * 0.045 * uWalkAmp * bellyW;
      
        transformed = (wp - vec3(-0.371, 2.163, 0.463)) / 3.6998;
      }`);
  };}
function updateAlive(dt,t){
  const nowMs0=performance.now();const realDt=Math.min(0.5,(nowMs0-(walk._lt||nowMs0))/1000);walk._lt=nowMs0;
  dt=Math.min(0.1,Math.max(dt,realDt*0.6));
  // walk cycle: always walking unless lying / strike / grabbed
  const [sp,amp]=WALK_BY_STATE[currentState]||WALK_BY_STATE.base;
  const lying=currentPose==="lie"||currentState==="mushroom";
  const striking=performance.now()<strikeUntil;
  const targetAmp=(lying||striking||phys.grabbed||reduced)?0:amp;
  walk.amp+=(targetAmp-walk.amp)*Math.min(1,dt*4);
  const prevPhase=walk.phase;
  walk.phase+=realDt*sp*(0.35+0.65*walk.amp);
  if(audioUnlocked&&walk.amp>0.35&&currentPose==="none"&&!phys.grabbed
     &&Math.floor(prevPhase/Math.PI)!==Math.floor(walk.phase/Math.PI))
    sfxStep(currentState==="wall"||currentState==="max");
  groundTex.offset.y-=realDt*sp*0.16*walk.amp;
  if(mixer) mixer.update(reduced?0:realDt*(phys.grabbed?0.25:1));
  // jelly spring (underdamped = comedy)
  const k=90,damp=7;
  spring.v+=(-k*spring.s-damp*spring.v)*dt;
  spring.s+=spring.v*dt;
  if(Math.abs(spring.s)>1.4)spring.s=Math.sign(spring.s)*1.4;
  squash=spring.s*0.55;
  mood=Math.max(0,mood-dt*0.55);
  // frog body physics: gravity, floor/wall bounce, dodge drift
  if(!phys.grabbed){
    phys.vy-=16*dt;phys.x+=phys.vx*dt;phys.y+=phys.vy*dt;phys.rot+=phys.vr*dt;
    phys.vx*=Math.pow(0.4,dt);phys.vr*=Math.pow(0.25,dt);
    if(phys.y<=0){if(phys.vy<-3){spring.v+=Math.min(7,-phys.vy*0.85);sfx("thud");addChaos(10);
      if(phys.vy<-6){thought("💫");noiseHit(0.2,520,130,"lowpass",0.22);blip(150,50,0.25,"sine",0.2);playOnce("fall",{fade:0.05});
        setRoast(lang?"蛙落地了。蛙的灵魂还在路上。":"The frog has landed. Its soul is still in transit.");}}
      phys.y=0;phys.vy=phys.vy<-2.2?-phys.vy*0.42:0;
      phys.rot*=Math.pow(0.001,dt);}
    if(Math.abs(phys.x)>3.4){phys.x=Math.sign(phys.x)*3.4;
      if(Math.abs(phys.vx)>2.4){unlock("wall_bounce");addChaos(20);sfx("boing");
        setRoast(lang?"蛙撞墙反弹了。墙没事，蛙也没事，尊严轻伤。":"Wall bounce. Wall fine, frog fine, dignity lightly injured.");}
      phys.vx*=-0.55;}
    if(phys.y===0&&Math.abs(phys.vx)<0.6)phys.x+=(dodgeX-phys.x)*Math.min(1,dt*2.2);
    if(Math.abs(dodgeX)>0.01&&performance.now()-lastInteract>3500)dodgeX*=Math.pow(0.3,dt);
  }
  // actors
  for(let i=actors.length-1;i>=0;i--){const a=actors[i];a.t+=dt;a.life-=dt;
    a.vy+=a.grav*dt;a.sp.position.x+=a.vx*dt;a.sp.position.y+=a.vy*dt;
    a.sp.material.rotation+=a.spin*dt;
    if(a.follow&&a.follow.sp){const f=a.follow.sp.position;
      if(a.follow.stealAt&&performance.now()>a.follow.stealAt){
        f.x=a.sp.position.x;f.y=a.sp.position.y-0.55;a.follow.vx=a.vx;a.follow.grav=0;}}
    const dx=a.sp.position.x-phys.x,dy=a.sp.position.y-(2.6+phys.y);
    if(!a.hit&&a.onHit&&Math.hypot(dx,dy)<1.55){a.hit=true;a.onHit();
      a.vx*=-0.45;a.vy=Math.abs(a.vy)*0.4+1.5;a.spin*=-0.6;}
    if(a.sp.position.y<0.45&&a.grav<0){a.sp.position.y=0.45;a.vy*=-0.38;a.vx*=0.7;a.spin*=0.6;}
    if(a.life<=0||Math.abs(a.sp.position.x)>11){scene.remove(a.sp);actors.splice(i,1);a.onDone?.();}}
  // idle agency + random events (only when user is watching, not mid-drag)
  const now=performance.now();
  if(frog&&!phys.grabbed&&!document.hidden){
    if(now>nextIdleAt&&now-lastInteract>6000)idleBehavior();
    if(now>nextEventAt&&!eventBusy&&now-lastInteract>4000)triggerEvent();
  }
  return {lying,striking};
}
$("throwDumbbell")?.addEventListener("click",()=>throwItem("dumbbell"));
$("throwChicken")?.addEventListener("click",()=>throwItem("chicken"));
$("chaosBtn")?.addEventListener("click",()=>{triggerEvent();lastInteract=performance.now();});
$("muteBtn")?.addEventListener("click",e=>{muted=!muted;
  e.currentTarget.textContent=muted?(lang?"🔇 静音":"🔇 Muted"):(lang?"🔊 音效":"🔊 Sound");
  if(!muted)sfx("pop");});
syncChaos();
const TRAIN_LINES={squat:["The frog squats. The belly files a formal complaint.","蛙在深蹲。肚子正式提出抗议。"],
  curl:["Curls for the girls. The frog has no girls. Curls anyway.","弯举。蛙没有观众，照样弯。"],
  laugh:["The frog has seen your leg day history.","蛙看完了你的练腿记录。"],
  fall:["The frog has fallen. This is a deload now.","蛙摔了。这算减载。"]};
for(const name of ["squat","curl","laugh","fall"]){
  $("train_"+name)?.addEventListener("click",()=>{ lastInteract=performance.now();
    playOnce(name); addChaos(name==="fall"?18:12); setRoast(TRAIN_LINES[name][lang]);
    if(name==="fall"){ sfx("whistle"); setTimeout(()=>{noiseHit(0.18,500,140,"lowpass",0.2);blip(160,55,0.22,"sine",0.18);},420); }
    if(name==="laugh") sfxLaugh();
    if(name==="squat"){ setTimeout(sfxGrunt,650); setTimeout(sfxClang,1950); }
    if(name==="curl") for(let i=0;i<3;i++) setTimeout(()=>blip(620,980,0.09,"sine",0.05),300+i*500);
  });}
// ---- poke / squash (user-loved, keep & polish) ----
let squash=0,pokeCount=0,pressT=0,pointerNX=null,pointerNY=null;
canvas.addEventListener("pointermove",e=>{const r=canvas.getBoundingClientRect();
  pointerNX=((e.clientX-r.left)/r.width-0.5)*2; pointerNY=((e.clientY-r.top)/r.height-0.5)*2;});
let downPos=null,grabInfo=null;
const raycaster=new THREE.Raycaster();
function frogHit(e){
  if(!morphMesh) return null;
  const r=canvas.getBoundingClientRect();
  const ndc=new THREE.Vector2(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);
  raycaster.setFromCamera(ndc,camera);
  const hits=raycaster.intersectObject(morphMesh,false);
  return hits[0]||null;}
function regionOf(point){
  const y=point.y-phys.y;
  if(y>4.05)return "head";
  if(Math.abs(point.x-phys.x)>1.05&&y>1.9)return "arm";
  if(y<1.75)return "leg";
  return "belly";}
canvas.addEventListener("pointerdown",e=>{
  pressT=performance.now();downPos=[e.clientX,e.clientY];lastInteract=performance.now();
  const hit=frogHit(e);
  grabInfo=hit?{x:e.clientX,y:e.clientY,moved:false,region:regionOf(hit.point),vx:0,vy:0,lt:performance.now()}:null;
  if(hit)controls.enabled=false;
  spawnRipple(e);
});
canvas.addEventListener("pointermove",e=>{
  if(!grabInfo||!downPos)return;
  const dx=e.clientX-downPos[0],dy=e.clientY-downPos[1];
  if(!grabInfo.moved&&Math.hypot(dx,dy)>16){grabInfo.moved=true;phys.grabbed=true;
    setRoast(lang?"蛙被抓住了。蛙在重新评估这段关系。":"The frog has been grabbed. It is re-evaluating this relationship.");}
  if(grabInfo.moved){
    const r=canvas.getBoundingClientRect();
    const nx=Math.max(-3.4,Math.min(3.4,((e.clientX-r.left)/r.width-0.5)*9));
    const ny=Math.max(0,Math.min(4.6,(0.78-(e.clientY-r.top)/r.height)*7));
    const now=performance.now(),dt=Math.max(16,now-grabInfo.lt)/1000;
    grabInfo.vx=(nx-phys.x)/dt;grabInfo.vy=(ny-phys.y)/dt;grabInfo.lt=now;
    phys.x=nx;phys.y=ny;phys.rot=Math.max(-0.7,Math.min(0.7,-grabInfo.vx*0.06));
    spring.v+=Math.abs(grabInfo.vx)*0.12;
  }
});
canvas.addEventListener("pointerup",e=>{
  const held=performance.now()-pressT;
  const wasGrab=grabInfo?.moved;
  if(wasGrab){
    phys.grabbed=false;controls.enabled=true;
    phys.vx=Math.max(-9,Math.min(9,grabInfo.vx));
    phys.vy=Math.max(-2,Math.min(10,grabInfo.vy));
    phys.vr=phys.vx*0.55;spring.v+=3;sfx("whistle");if(Math.abs(phys.vx)>3.5||phys.vy>4)sfxScream();addChaos(24);
    if(Math.abs(phys.vx)>4.5||phys.vy>5){unlock("air_frog");
      setRoast(lang?"蛙起飞了。航空公司拒绝评论。":"The frog is airborne. Airlines decline to comment.");}
    else setRoast(lang?"蛙被扔出去了。它落地时会记仇的。":"Frog thrown. It will remember this at landing.");
  }else if(grabInfo){
    controls.enabled=true;
    if(held>650){spring.v-=8;setRoast(lang?"长按充气，松手泄气。蛙的尊严没了。":"Long-press inflate, release deflate. Dignity: gone.");addChaos(14);}
    else pokeRegion(grabInfo.region);
  }else if(held<300&&downPos&&Math.hypot(e.clientX-downPos[0],e.clientY-downPos[1])<8){
    // poked empty air: frog judges
    spring.v+=1.2;sfx("pop");
    setRoast(lang?"你戳了空气。蛙在旁边看着，什么都没说。":"You poked the air. The frog watched. The frog said nothing.");
  }
  grabInfo=null;downPos=null;
});
addEventListener("keydown",e=>{
  if(e.key===" "){ e.preventDefault(); squash=1; }
  const idx=parseInt(e.key)-1;
  if(idx>=0&&idx<POSES.length) setPose(POSES[idx]);
});
function applyPersona(key){
  const p=PERSONAS[key]; if(!p) return;
  const workouts=p.workouts();
  const r=muscleScores(workouts,TEMPLATES);
  const morphs=scoresToMorphs(r.scores);
  morphs.belly=bellyFromWeight(p.weights);
  currentState=detectState({workouts,lastWorkout:r.lastWorkout,prMuscles:r.prMuscles});
  if(key==="cardio") currentState="cardio";
  if(key==="deload") currentState="deload";
  tweenTo({...values,...morphs},{...poseValues},900);
  document.querySelectorAll("#presets button").forEach(b=>b.classList.remove("on"));
  setRoast((STATE_ROASTS[currentState]?.[lang]||"")+" "+dynamicRoast(values,lang));
}
document.addEventListener("visibilitychange",()=>{
  renderer.setAnimationLoop(document.hidden?null:loop);});
function loop(){
  const now=performance.now();
  if(tween){
    const u=Math.min(1,(now-tween.t0)/tween.dur);
    const e=1+2.2*Math.pow(u-1,3)+1.2*Math.pow(u-1,2); // easeOutBack overshoot = comedy
    for(const m of MUSCLES) values[m]=tween.fromM[m]+(tween.toM[m]-tween.fromM[m])*e;
    for(const p of POSES.slice(1)) poseValues[p]=tween.fromP[p]+(tween.toP[p]-tween.fromP[p])*e;
    applyValues();
    if(u>=1){ Object.assign(values,tween.toM); Object.assign(poseValues,tween.toP); applyValues(); tween=null; }
  }
  const dt=Math.min(0.05,(now-(loop._last||now))/1000)||0.016;loop._last=now;
  const alive=updateAlive(dt,now/1000);
  if(frog){
    const t=now/1000;
    const lie=currentPose==="lie"?1:0;
    const breathe=reduced?1:1+Math.sin(t*1.6)*0.008;
    frog.scale.set((1+0.17*squash)*breathe,(1-0.20*squash),(1+0.17*squash)*breathe);
    frog.position.x=phys.x;
    frog.position.y=phys.y+lie*0.4;
    frog.rotation.x=lie*-1.25;
    frog.rotation.y+=(((alive.striking)?Math.PI:0)-frog.rotation.y)*Math.min(1,dt*5);
    frog.rotation.z=phys.rot;
    shadow.position.x=phys.x;
    const shScale=Math.max(0.45,1-phys.y*0.13);
    shadow.scale.set(shScale,shScale,1);
    shadow.material.opacity=Math.max(0.35,1-phys.y*0.16);
    const blink=(t%3.7)>3.55?0.15:1;
    for(const name of ["prop_lid_L","prop_lid_R"]){
      const lid=props[name];
      if(lid&&!lid.visible&&blink<1){ lid.visible=true; lid.scale.y=blink; }
      else if(lid&&lid.visible&&blink===1&&!(STATE_PROPS[currentState]||[]).includes(name)
              &&!(POSE_PROPS[currentPose]||[]).includes(name)) lid.visible=false;
    }
    for(const p of pupils){ const b=p.userData.basePos; if(!b) continue;
      p.position.x=b.x+(pointerNX!==null?pointerNX*0.045:Math.sin(t*0.7)*0.02);
      p.position.y=b.y+(pointerNY!==null?-pointerNY*0.03:0); }
  }
  for(const obj of Object.values(props)){
    if(obj.visible&&obj.userData.popT){const u=(performance.now()-obj.userData.popT)/380;
      if(u<1){const s=0.3+0.7*(1+2.2*Math.pow(u-1,3)+1.2*Math.pow(u-1,2));
        if(!obj.userData.baseScale)obj.userData.baseScale=obj.scale.clone();
        obj.scale.copy(obj.userData.baseScale).multiplyScalar(Math.max(0.05,s));}
      else if(obj.userData.baseScale)obj.scale.copy(obj.userData.baseScale);}}
  drawConfetti();
  {const x=confCanvas.getContext("2d");
   for(let i=ripples.length-1;i>=0;i--){const p=ripples[i],u=(performance.now()-p.t0)/450;
     if(u>1){ripples.splice(i,1);continue;}
     x.beginPath();x.arc(p.x,p.y,10+u*46,0,7);
     x.strokeStyle=`rgba(28,28,28,${0.55*(1-u)})`;x.lineWidth=3.5*(1-u)+0.5;x.stroke();}}
  controls.update(); renderer.render(scene,camera);
}
renderer.setAnimationLoop(loop);
$("resetCam").addEventListener("click",()=>{camera.position.set(0,2.9,14.6);controls.target.set(0,2.5,0);});
$("zeroSliders").addEventListener("click",()=>{currentState="base";
  tweenTo(Object.fromEntries(MUSCLES.map(m=>[m,0])),poseTarget("none"),600);currentPose="none";
  document.querySelectorAll("#poses button").forEach(b=>b.classList.toggle("on",b.dataset.pose==="none"));
  setRoast();});
function syncSharePreview(){const bg=$("bgSel"),card=$("cardSel");
  $("sharePreview").textContent="🖼️ "+bg.options[bg.selectedIndex].text+" × "+card.options[card.selectedIndex].text
    +" × "+POSE_LABEL[currentPose][lang];}
$("bgSel").addEventListener("change",syncSharePreview);
$("cardSel").addEventListener("change",syncSharePreview);
$("helpBtn").addEventListener("click",()=>setRoast(lang
  ?"蛙自己会走路。拖住它甩飞 · 戳它肚子 · 扔哑铃 · 随机事件会自己发生 · 分享前先摆 pose！"
  :"The frog walks on its own. Drag it & throw it · poke its belly · throw dumbbells · random events happen · pose before you share!"));
function syncStatsNote(){$("statsNote").textContent=lang
  ?"算法：近四周组数为主、重量加成、主肌肉100%次要50%、越近权重越高。"
  :"Math: last-4-weeks sets + weight bonus, primary 100% / secondary 50%, recent weeks count more.";}
let hevyStatus={connected:false,username:null,error:null,loading:false};
let pendingHevyData=null;
function syncHevyBox(){
  const box=$("hevyBox"); if(!box) return;
  const t=lang?{title:"🔌 <b>Hevy 数据</b>",demo:"连上你的 Hevy 账号，近四周训练直接长到蛙身上。没连就看演示人类，蛙照样审判。",
    connect:"连接 Hevy",loading:"蛙正在读你的训练…",off:"断开",
    on:u=>`✅ 已连接 <b>${u||"Hevy"}</b>——这只蛙长的是你近四周的训练。`,
    err:"连接没成功，蛙先看演示人类。"}
  :{title:"🔌 <b>Hevy data</b>",demo:"Connect your Hevy account and your last 4 weeks of training grow on the frog. No account? Demo humans below; judgement is real.",
    connect:"Connect Hevy",loading:"The frog is reading your training…",off:"Disconnect",
    on:u=>`✅ Connected as <b>${u||"Hevy"}</b> — this frog is grown from your last 4 weeks.`,
    err:"Connection failed. The frog falls back to demo humans."};
  const msg=hevyStatus.loading?t.loading:hevyStatus.connected?t.on(hevyStatus.username)
    :hevyStatus.error?t.err+" "+t.demo:t.demo;
  const btn=hevyStatus.connected
    ?`<button id="disconnectHevy" style="margin-top:10px;border:2px solid #f5c542;background:transparent;color:#f5c542;border-radius:999px;padding:7px 14px;font-weight:900;cursor:pointer">${t.off}</button>`
    :`<button id="connectHevy" style="margin-top:10px;border:0;background:#f5c542;color:#1c1c1c;border-radius:999px;padding:9px 16px;font-weight:900;cursor:pointer">🔗 ${t.connect}</button>`;
  box.innerHTML=`${t.title}<div style="margin-top:4px">${msg}</div>${btn}`;
  const c=$("connectHevy"); if(c) c.addEventListener("click",()=>{ location.href="/api/auth/login"; });
  const d=$("disconnectHevy"); if(d) d.addEventListener("click",async()=>{
    try{ await fetch("/api/auth/logout",{method:"POST"}); }catch(e){}
    hevyStatus={connected:false,username:null,error:null,loading:false}; syncHevyBox(); });
}
function applyHevyData(data){
  const templates=new Map((data.templates||[]).map(t=>[t.id,t]));
  const workouts=(data.workouts||[]).map(w=>({...w,exercises:(w.exercises||[]).map(ex=>(
    {...ex,template:templates.get(ex.exercise_template_id)||ex.template||{}}))}));
  const r=muscleScores(workouts,templates);
  const morphs=scoresToMorphs(r.scores);
  morphs.belly=bellyFromWeight(data.measurements||[]);
  currentState=detectState({workouts,lastWorkout:r.lastWorkout,prMuscles:r.prMuscles});
  tweenTo({...values,...morphs},{...poseValues},1100);
  document.querySelectorAll("#presets button").forEach(b=>b.classList.remove("on"));
  setRoast((STATE_ROASTS[currentState]?.[lang]||"")+" "+dynamicRoast({...values,...morphs},lang));
  return {state:currentState,morphs,totalSets:r.totalSets};
}
async function initHevy(){
  if(!location.protocol.startsWith("http")) return; // single-file offline: demo mode
  hevyStatus.loading=true; syncHevyBox();
  try{
    const res=await fetch("/api/hevy/data",{headers:{Accept:"application/json"}});
    if(res.status===401){ hevyStatus={connected:false,username:null,error:null,loading:false}; }
    else if(!res.ok) throw new Error("hevy data "+res.status);
    else{ const data=await res.json();
      hevyStatus={connected:true,username:data.username||null,error:null,loading:false};
      pendingHevyData=data; if(frog) applyHevyData(data); }
  }catch(e){ hevyStatus={connected:false,username:null,error:String(e&&e.message||e),loading:false}; }
  syncHevyBox();
}
buildUI(); resize(); renderStats(); syncSharePreview(); syncHevyBox(); syncStatsNote(); initHevy();
window.__buffNaiwa={setPreset,setPose,values,poseValues,PRESETS,applyPersona,applyHevyData,get hevyConnected(){return hevyStatus.connected},stateHash,version:"v128",alive:{throwItem,triggerEvent,pokeRegion,idleBehavior,phys,walk,spring,sfxStep,sfxScream,sfxLaugh,sfxFanfare,get audioUnlocked(){return audioUnlocked},playOnce,playClip,get clip(){return currentClip},get clips(){return Object.keys(actions)},get bones(){return Object.keys(bones)},bonePos:n=>{const b=bones[n];if(!b)return null;const v=new THREE.Vector3();b.getWorldPosition(v);return [v.x,v.y,v.z]},get chaos(){return chaosScore},get combo(){return combo},achievements}};
