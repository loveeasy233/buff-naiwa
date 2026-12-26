// Hevy data -> frog morph values. Pure functions, unit-tested (data/test_map.mjs).
// Rules (user-decided): 4-week window, recent weighs more; sets primary,
// weight bonus; primary muscle 100%, secondary 50%; belly from bodyweight.
export const HEVY_MUSCLES = ["abdominals","shoulders","biceps","triceps","forearms",
 "quadriceps","hamstrings","calves","glutes","abductors","adductors","lats",
 "upper_back","traps","lower_back","chest","cardio","neck","full_body","other"];
// Hevy muscle -> frog morph(s). cardio/full_body/other have no morph: they
// feed state/roast logic instead of shape.
export const MUSCLE_TO_MORPH = {
  abdominals:"abs", shoulders:"shoulders", biceps:"biceps", triceps:"triceps",
  forearms:"forearms", quadriceps:"quads", hamstrings:"hamstrings", calves:"calves",
  glutes:"glutes", abductors:"abductors", adductors:"adductors", lats:"lats",
  upper_back:"upper_back", traps:"traps", lower_back:"lower_back", chest:"chest",
  neck:"neck",
};
const DAY = 86400000;
export function decayWeight(ageDays){ // half-life 14d, hard cut 28d
  if(ageDays < 0) ageDays = 0;
  if(ageDays > 28) return 0;
  return Math.pow(0.5, ageDays/14);
}
// workouts: [{start_time, exercises:[{exercise_template_id|title, sets:[{weight_kg,reps,type}]}]}]
// templates: Map id -> {primary_muscle_group, secondary_muscle_groups}
export function muscleScores(workouts, templates, now=Date.now()){
  const scores = {}; let cardioSets=0, totalSets=0, lastWorkout=null;
  let prMuscles = new Set();
  const bestWeight = {}; // templateId -> max weight before latest workout
  const sorted=[...workouts].sort((a,b)=>new Date(a.start_time)-new Date(b.start_time));
  for(const w of sorted){
    const t=new Date(w.start_time).getTime();
    if(!lastWorkout || t>lastWorkout) lastWorkout=t;
    const dw=decayWeight((now-t)/DAY);
    for(const ex of w.exercises||[]){
      const tpl=templates.get(ex.exercise_template_id) || ex.template || {};
      const primary=tpl.primary_muscle_group, secondary=tpl.secondary_muscle_groups||[];
      for(const set of ex.sets||[]){
        if(set.type && set.type!=="normal" && set.type!=="failure") continue; // skip warmups
        totalSets++;
        if(primary==="cardio"){ cardioSets++; continue; }
        // set score: 1 per set + up to +0.5 weight bonus (log-scaled, capped)
        const wb = set.weight_kg>0 ? Math.min(0.5, Math.log10(set.weight_kg+1)/4) : 0;
        const s=(1+wb)*dw;
        const add=(m,f)=>{ const morph=MUSCLE_TO_MORPH[m]; if(morph) scores[morph]=(scores[morph]||0)+s*f; };
        if(primary==="full_body"){ for(const m of Object.keys(MUSCLE_TO_MORPH)) add(m,0.25); }
        else { add(primary,1.0); for(const m of secondary) add(m,0.5); }
      }
      // PR detection: heaviest set beats all previous for this template
      const top=Math.max(0,...(ex.sets||[]).map(s=>s.weight_kg||0));
      if(top>0){
        if(bestWeight[ex.exercise_template_id]!==undefined && top>bestWeight[ex.exercise_template_id]
           && (now-t)/DAY<=3 && top>bestWeight[ex.exercise_template_id]*1.025 && MUSCLE_TO_MORPH[primary]) prMuscles.add(MUSCLE_TO_MORPH[primary]);
        bestWeight[ex.exercise_template_id]=Math.max(bestWeight[ex.exercise_template_id]||0,top);
      }
    }
  }
  return {scores, cardioSets, totalSets, lastWorkout, prMuscles:[...prMuscles]};
}
// Normalize: median-trained muscle ~= 0.8 morph; cap 1.6 (comedy), floor -0.45 shrink for untrained.
export function scoresToMorphs(scores){
  const vals=Object.values(scores).filter(v=>v>0);
  const ref = vals.length? Math.max(...vals)*0.55 : 1; // top muscle ~1.08, half-volume ~0.76
  // absolute activity gate: two workouts a month ago must NOT make a buff frog
  const total=vals.reduce((a,b)=>a+b,0);
  const activity=Math.max(0.12, Math.min(1, total/55));
  const morphs={};
  for(const morph of Object.values(MUSCLE_TO_MORPH)){
    const s=scores[morph]||0;
    morphs[morph]= s<=0? -0.45 : Math.min(1.6, 0.8*Math.sqrt(s/ref)*activity);
  }
  return morphs;
}
export function bellyFromWeight(measurements){ // [{date, weight_kg}] -> -0.4..1.2
  if(!measurements?.length) return 0.35;
  const m=[...measurements].filter(x=>x.weight_kg>0).sort((a,b)=>new Date(a.date)-new Date(b.date));
  if(m.length<2) return 0.35;
  const delta=m[m.length-1].weight_kg-m[0].weight_kg; // kg over window
  return Math.max(-0.4, Math.min(1.2, 0.35+delta*0.18));
}
export function detectState({workouts,lastWorkout,prMuscles}, now=Date.now()){
  const daysSince = lastWorkout? (now-lastWorkout)/DAY : 999;
  if(daysSince>=3) return "mushroom";
  const last=[...workouts].sort((a,b)=>new Date(b.start_time)-new Date(a.start_time))[0];
  const hour=last? new Date(last.start_time).getHours() : 12;
  const legHeavy = last && (last.exercises||[]).some(ex=>{
    const p=(ex.template||{}).primary_muscle_group;
    return ["quadriceps","hamstrings","glutes","calves"].includes(p);});
  if(prMuscles?.length) return "pr";
  if(daysSince<1 && legHeavy) return "wall";
  if(daysSince<1 && hour>=22) return "dead";
  if(daysSince<1) return "fresh";
  return "balanced";
}
