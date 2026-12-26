// Demo personas: fake Hevy histories so judges without an account still laugh.
const T=(p,s=[])=>({primary_muscle_group:p,secondary_muscle_groups:s});
export const TEMPLATES=new Map(Object.entries({
 bench:T("chest",["triceps","shoulders"]), curl:T("biceps",["forearms"]),
 row:T("lats",["biceps","upper_back"]), squat:T("quadriceps",["glutes","hamstrings"]),
 calf:T("calves"), ohp:T("shoulders",["triceps","traps"]), dead:T("hamstrings",["glutes","lower_back"]),
 crunch:T("abdominals"), shrug:T("traps",["neck"]), run:T("cardio"),
}));
const sets=(n,w)=>Array.from({length:n},()=>({weight_kg:w,reps:8,type:"normal"}));
const ex=(id,n,w)=>({exercise_template_id:id,sets:sets(n,w)});
function history(plan){ // plan: [[daysAgo, hour, [ex...]], ...]
  const now=Date.now();
  return plan.map(([d,h,exs])=>{ const t=new Date(now-d*86400000); t.setHours(h,0,0,0);
    return {start_time:t.toISOString(),exercises:exs}; });
}
export const PERSONAS={
 bro:{desc:["Benches Mondays. Legs are a rumor.","周一卧推，腿是传闻。"],label:["🏋️ Gym bro (no legs)","🏋️ 健身房老哥（没腿）"],
   workouts:()=>history([[1,19,[ex("bench",5,100),ex("curl",4,20),ex("ohp",4,50)]],
     [3,19,[ex("row",5,80),ex("curl",4,22),ex("shrug",3,90)]],
     [6,19,[ex("bench",5,95),ex("ohp",4,48)]],[9,19,[ex("row",5,75),ex("curl",4,20)]],
     [13,19,[ex("bench",5,90)]]]),
   weights:[{date:"2026-12-01",weight_kg:78},{date:"2026-12-25",weight_kg:80}]},
 balanced:{desc:["Trains everything. Even calves. Suspicious.","什么都练，包括小腿。可疑。"],label:["⚖️ Suspiciously balanced","⚖️ 均衡得可疑"],
   workouts:()=>history([[1,18,[ex("squat",4,90),ex("calf",4,60)]],
     [3,18,[ex("bench",4,75),ex("row",4,70)]],[5,18,[ex("dead",4,120),ex("crunch",3,0)]],
     [8,18,[ex("ohp",4,45),ex("curl",3,16)]],[11,18,[ex("squat",4,85),ex("calf",4,55)]],
     [15,18,[ex("bench",4,70),ex("row",4,65)]]]),
   weights:[{date:"2026-12-01",weight_kg:72},{date:"2026-12-25",weight_kg:71.4}]},
 cardio:{desc:["Runs from leg day, literally.","字面意义逃离练腿日。"],label:["🏃 Cardio escape artist","🏃 有氧逃犯"],
   workouts:()=>history([[0,7,[ex("run",1,0)]],[2,7,[ex("run",1,0),ex("crunch",2,0)]],
     [4,7,[ex("run",1,0)]],[7,7,[ex("run",1,0),ex("squat",2,40)]]]),
   weights:[{date:"2026-12-01",weight_kg:76},{date:"2026-12-25",weight_kg:73}]},
 deload:{label:["🧘 Deload dad","🧘 减载老爹"],
   workouts:()=>history([[2,17,[ex("bench",2,40),ex("row",2,35)]],
     [5,17,[ex("squat",2,50)]]]),
   weights:[{date:"2026-12-01",weight_kg:82},{date:"2026-12-25",weight_kg:82.4}]},
 ghost:{label:["👻 New Year resolution","👻 新年决心型"],
   workouts:()=>history([[24,10,[ex("bench",3,40),ex("run",1,0)]],
     [26,10,[ex("squat",3,50)]]]),
   weights:[{date:"2026-12-01",weight_kg:70},{date:"2026-12-25",weight_kg:73.5}]},
};
