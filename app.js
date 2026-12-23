{
const {EX,W}=window.WK_DATA,V=new URL(document.currentScript.src).searchParams.get("v");
const $=id=>document.getElementById(id);
const WB=Object.fromEntries(W.map(w=>[w.id,w])),IDS=Object.fromEntries(W.map(w=>[w.key,w.id])),DEF=Object.fromEntries(W.map(w=>[w.dow,w.id]));
const SHORT={upperA:"UA",lowerA:"LA",upperB:"UB",lowerB:"LB"};
const MON=["ינואר","פברואר","מרץ","אפריל","מאי","יוני","יולי","אוגוסט","ספטמבר","אוקטובר","נובמבר","דצמבר"];
const DN=["א׳","ב׳","ג׳","ד׳","ה׳","ו׳","ש׳"],DF=["ראשון","שני","שלישי","רביעי","חמישי","שישי","שבת"];
const pad=n=>String(n).padStart(2,"0"),ds=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const pd=s=>{const [y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d)};
const dm=s=>{const [,m,d]=s.split("-").map(Number);return d+"/"+m};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

// Number ranges read left to right inside the Hebrew text
const num=s=>s.replace(/\d+(?:[:.]\d+)?(?:\s?[×–]\s?\d+(?:[:.]\d+)?)+/g,x=>`<bdi dir="ltr">${x}</bdi>`);

// The recipes site shares this origin, so every key and cache name here starts with "workouts."
const P="workouts.";
const get=(k,f)=>{try{return JSON.parse(localStorage.getItem(P+k))||f}catch(e){return f}};
let bad=false;
const put=(k,v)=>{try{localStorage.setItem(P+k,JSON.stringify(v));bad=false;return true}catch(e){bad=true;return false}};
// Ticks used to be keyed by block number (0 warm-up, 5 cardio, 1-4 strength); now by part of the workout
const key=k=>k.replace(/^(\d)-/,(_,n)=>n==="0"?"w-":n==="5"?"c-":"s-");
const fix=o=>Object.fromEntries(Object.entries(o||{}).map(([k,v])=>[key(k),v]));
let SESS,PLAN,TIMES;
const load=()=>{SESS=get("sessions",{});Object.values(SESS).forEach(x=>x.sets=fix(x.sets));PLAN=get("plan",{});TIMES=get("times",{})};
load();

let today=ds(new Date()),cur=today,view=pd(today);view.setDate(1);
const dflt=s=>DEF[pd(s).getDay()]||"rest";
const planOf=s=>PLAN[s]||dflt(s);
const sess=(s,id)=>SESS[s+"_"+id]||{date:s,workout:WB[id].key,sets:{},w:{},pct:0};
const real=x=>x.pct>0||Object.values(x.w||{}).some(Boolean);
const saveSess=(s,id,S)=>{const k=s+"_"+id;S.updated=Date.now();SESS[k]=S;if(!put("sessions",SESS))lead()};

$("sel").innerHTML=W.map(w=>`<option value="${w.id}">${w.key}, ${w.he}</option>`).join("")+`<option value="rest">מנוחה, לא התאמנתי</option>`;

// Every exercise of a workout as one flat list. Tick keys stay <part>-<exercise>-<n>
const LIST=Object.fromEntries(W.map(w=>[w.id,w.b.flatMap(b=>b.x.map(([id,rx,n,wf,side,pre,rest])=>({p:b.p,t:b.t,id,u:b.p+"-"+id,rx,n,wf,side,pre,rest:rest||0,cnt:side?n*2:n})))]));
const order=it=>it.side?Array.from({length:it.cnt},(_,i)=>i%2*it.n+(i>>1)):Array.from({length:it.cnt},(_,i)=>i);
const did=(it,S)=>order(it).filter(i=>S.sets[it.u+"-"+i]).length;
const nextSet=(it,S)=>order(it).find(i=>!S.sets[it.u+"-"+i]);
const setLbl=(it,i)=>it.side?(i<it.n?"ימין "+(i+1):"שמאל "+(i-it.n+1)):it.cnt>1?(it.pre||"סט ")+(i+1):"סיימתי";
const pctOf=(L,S)=>Math.round(L.reduce((a,it)=>a+did(it,S),0)/L.reduce((a,it)=>a+it.cnt,0)*100);
const lastW=(id,ex)=>{const a=Object.values(SESS).filter(x=>x.date<cur&&x.w&&x.w[ex]).sort((a,b)=>a.date<b.date?1:-1);
 return a.find(x=>x.workout===WB[id].key)||a[0]};
const val=s=>parseFloat(String(s).replace(",","."));
const up=(id,ex,S)=>{const l=lastW(id,ex);return l&&ex!=="assisted_pullup"&&val(S.w[ex])>val(l.w[ex])};

// The exercise on screen: the one tapped, else one already started, else the first that is left
let pick=null,tip=false;
const focus=(L,S)=>L.find(it=>it.u===pick)||L.find(it=>{const d=did(it,S);return d&&d<it.cnt})||L.find(it=>did(it,S)<it.cnt)||null;
const after=(L,S,it)=>{const i=L.indexOf(it);return [...L.slice(i+1),...L.slice(0,i)].find(x=>did(x,S)<x.cnt)||null};

const lead=()=>{const p=planOf(cur),t=p!=="rest"&&p===dflt(cur)&&TIMES[p];
 $("lead").innerHTML=bad?"השמירה במכשיר לא עובדת. אולי הדפדפן בגלישה פרטית.":p==="rest"?"":WB[p].he+(t?", "+num(esc(t)):"")};

// Exercises logged in an old session that the plan no longer has
const gone=(w,S)=>{const now=new Set(LIST[w.id].map(it=>it.u)),o={};
 for(const [k,v] of Object.entries(S.sets)){const u=k.replace(/-\d+$/,"");if(v&&!now.has(u))o[u]=(o[u]||0)+1}
 for(const [k,v] of Object.entries(S.w||{}))if(v&&!now.has("s-"+k))o["s-"+k]=o["s-"+k]||0;
 return Object.entries(o).filter(([u])=>EX[u.slice(2)]).map(([u,n])=>EX[u.slice(2)].he+[n>1?n+" סטים":n?"בוצע":"",u[0]==="s"&&S.w[u.slice(2)]?esc(S.w[u.slice(2)])+" ק״ג":""].filter(Boolean).map((t,i)=>(i?", ":": ")+t).join(""))};

const drawLaps=(w,S,it)=>{const at=it&&it.u+"-"+nextSet(it,S);
 $("laps").innerHTML=w.b.map(b=>{const L=LIST[w.id].filter(x=>x.p===b.p),k=L.flatMap(x=>order(x).map(i=>x.u+"-"+i)),n=k.filter(x=>S.sets[x]).length;
  return `<div style="--n:${Math.max(k.length,4)}"><span>${k.map(x=>`<i class="${S.sets[x]?"on":x===at?"at":""}"></i>`).join("")}</span><small>${b.t} ${n===k.length?"בוצע":num(n+"/"+k.length)}</small></div>`}).join("")};

const weight=(id,it,S)=>{const l=lastW(id,it.id),v=S.w[it.id]||"";
 return `<div class="wt"><div class="step"><button data-st="-1" aria-label="פחות משקל">−</button><input id="w" inputmode="decimal" autocomplete="off" maxlength="6" data-w="${it.id}" value="${esc(v)}" placeholder="–" aria-label="משקל בק״ג"><button data-st="1" aria-label="יותר משקל">+</button></div>
<div class="un" id="wn">${wNote(id,it,S,l)}</div></div>`};
const wNote=(id,it,S,l=lastW(id,it.id))=>{if(!l)return "<b>ק״ג</b>המשקל יחכה לך בפעם הבאה";
 return up(id,it.id,S)?`<b>ק״ג</b><span class="pb">עלית מ-${esc(l.w[it.id])}</span>`:`<b>ק״ג</b><button class="last" data-last="${esc(l.w[it.id])}">בפעם הקודמת <b style="display:inline">${esc(l.w[it.id])}</b></button>`};

const drawNow=(p,w,S,it,L)=>{const N=$("now"),x=EX[it.id],i=nextSet(it,S),part=L.filter(y=>y.p===it.p),m=it.p!=="c"&&it.rx.match(/^\d+ × ([\d–]+)(.*)$/),d=did(it,S);
 N.className="now";
 N.innerHTML=`<p class="at"><span>${i===undefined?"התרגיל הזה גמור":cur===today?"עכשיו":"התרגיל הבא"}</span><span>${it.t}, תרגיל ${part.indexOf(it)+1} מתוך ${part.length}</span></p>
<h2>${x.he}</h2><p class="en" dir="ltr">${x.en}</p>
<div class="do"><div>${x.svg}</div><div>${m?`<span class="big" dir="ltr">${m[1]}</span><span class="un">חזרות${m[2]}</span>`:`<span class="big txt">${num(it.rx)}</span>`}${it.rest&&it.p==="s"?`<span class="rs">מנוחה ${it.rest} שניות</span>`:""}</div></div>
${it.wf?weight(p,it,S):""}
<div class="sets${it.side?" sd":""}">${Array.from({length:it.cnt},(_,k)=>`<label${k===i?' class="next"':""}><input type="checkbox" data-k="${it.u}-${k}"${S.sets[it.u+"-"+k]?" checked":""}>${setLbl(it,k)}</label>`).join("")}</div>
<button class="how" id="how" aria-expanded="${tip}">${tip?"סגירת ההסבר":"איך עושים את זה"}</button>
<div class="tip"${tip?"":" hidden"}><dl><dt>לפני שמתחילים</dt><dd>${num(x.setup)}</dd><dt>ביצוע</dt><dd>${num(x.how)}</dd><dt>טעות נפוצה</dt><dd>${num(x.miss)}</dd></dl></div>`};

const drawEnd=(p,w,S,L)=>{const kg=L.filter(it=>it.wf&&S.w[it.id]);
 $("now").className="now done";
 $("now").innerHTML=`<h2>סיימת את ${w.key}</h2><p>הכול בוצע, כולל חימום וקרדיו.</p>${kg.length?`<ul>${kg.map(it=>`<li><span>${EX[it.id].he}</span><b${up(p,it.id,S)?' class="pb"':""}>${esc(S.w[it.id])} ק״ג</b></li>`).join("")}</ul>`:""}<button class="act" data-go="backup">שמירת גיבוי</button>`};

const drawRest=()=>{let s=cur,n="rest";for(let i=0;i<14&&n==="rest";i++){const d=pd(s);d.setDate(d.getDate()+1);s=ds(d);n=planOf(s)}
 $("now").className="now off";
 $("now").innerHTML=`<h2>${cur===today?"אין אימון היום":"אין אימון ביום הזה"}</h2><p>אם בכל זאת התאמנת, לחץ על "החלפה" ובחר איזה אימון עשית.</p>${n==="rest"?"":`<button class="act" data-day="${s}">האימון הבא: ${WB[n].key}, יום ${DF[pd(s).getDay()]} ${dm(s)}</button>`}`};

const drawQueue=(p,w,S,L,it)=>{const g=gone(w,S);
 $("queue").innerHTML=w.b.map(b=>`<section class="part"><h3>${b.t}</h3><p>${num(b.m)}</p>${L.filter(x=>x.p===b.p).map(x=>{const n=did(x,S),ok=n===x.cnt;
  return `<button class="row${x===it?" cur":""}${ok?" ok":""}" data-u="${x.u}"${x===it?' aria-current="true"':""}><span class="th">${EX[x.id].svg}</span><span><b>${EX[x.id].he}</b><small>${num(x.p==="c"?x.rx.split(/[.,]/)[0]:x.rx)}${S.w[x.id]&&x.wf?", "+esc(S.w[x.id])+" ק״ג":""}</small></span><span class="st">${ok?"בוצע":x.cnt>1?order(x).map((_,k)=>`<i class="${k<n?"on":""}"></i>`).join("")+`<span class="sr">${n} מתוך ${x.cnt}</span>`:""}</span></button>`}).join("")}</section>`).join("")+
 (g.length?`<section class="part"><h3>כבר לא בתוכנית</h3>${g.map(t=>`<p class="was">${t}</p>`).join("")}</section>`:"")+
 `<button id="rst">איפוס האימון הזה</button>`;
 let arm=0;$("rst").onclick=()=>{if(!arm){arm=1;$("rst").textContent="ללחוץ שוב כדי למחוק את הסימונים";setTimeout(()=>{arm=0;if($("rst"))$("rst").textContent="איפוס האימון הזה"},3500);return}
  saveSess(cur,p,{date:cur,workout:w.key,sets:{},w:{},pct:0});pick=null;stop();drawDay();scrollTo(0,0)}};

const drawDay=(anim)=>{
 const p=planOf(cur),d=pd(cur);
 $("sel").value=p;$("disc").textContent=p==="rest"?"":SHORT[p];$("disc").classList.toggle("off",p==="rest");
 $("kick").textContent=(cur===today?"היום, ":"")+"יום "+DF[d.getDay()]+" "+d.getDate()+" ב"+MON[d.getMonth()];lead();
 $("toToday").hidden=cur===today;$("laps").hidden=p==="rest";$("queue").hidden=p==="rest";
 if(p==="rest"){$("ttl").textContent="מנוחה";drawRest();$("queue").innerHTML="";dock(null);return}
 const w=WB[p],S=sess(cur,p),L=LIST[p],it=focus(L,S);$("ttl").textContent=w.key;
 drawLaps(w,S,it);it?drawNow(p,w,S,it,L):drawEnd(p,w,S,L);drawQueue(p,w,S,L,it);dock(it&&nextSet(it,S)!==undefined?it:null,S);
 if(anim){const N=$("now");void N.offsetWidth;N.classList.add("in")}};

// one tap: mark the set, start the rest, and move on when the exercise is finished
const mark=(k,on)=>{const p=planOf(cur),S=sess(cur,p),L=LIST[p],i=k.lastIndexOf("-"),u=k.slice(0,i),n=+k.slice(i+1),it=L.find(x=>x.u===u);
 S.sets[k]=on;if(!on)delete S.sets[k];S.pct=pctOf(L,S);
 const full=on&&did(it,S)===it.cnt,nx=full?after(L,S,it):it;pick=nx?nx.u:null;
 saveSess(cur,p,S);
 if(on&&nx&&it.rest&&(!it.side||S.sets[u+"-"+(n+it.n)%it.cnt])&&!(it.p==="c"&&full))start(it.rest);
 if(full)tip=false;
 drawDay(full);if(full)scrollTo({top:0,behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"});
 $("say").textContent=full?(nx?"עוברים אל "+EX[nx.id].he:"האימון גמור"):""};

const drawCal=()=>{
 $("mon").textContent=MON[view.getMonth()]+" "+view.getFullYear();
 const y=view.getFullYear(),mo=view.getMonth(),n=new Date(y,mo+1,0).getDate();
 let h=DN.map(d=>`<div class="dn">${d}</div>`).join("")+"<div></div>".repeat(view.getDay());
 for(let i=1;i<=n;i++){const s=ds(new Date(y,mo,i)),p=planOf(s),x=p!=="rest"&&SESS[s+"_"+p],pc=x?x.pct:0,mv=p!==dflt(s);
  h+=`<button class="d${s===today?" today":""}${p==="rest"?" rst":""}${pc>=100?" full":pc>0?" some":""}${mv?" mv":""}" style="--p:${pc}%" data-d="${s}" aria-label="${i} ב${MON[mo]}, ${p==="rest"?"מנוחה":WB[p].key}${pc?", "+pc+"%":""}">${i}<small>${p==="rest"?(mv?"מנוחה":""):SHORT[p]}</small></button>`}
 $("grid").innerHTML=h;
 const a=Object.values(SESS).filter(real).sort((a,b)=>a.date<b.date?1:-1);
 $("hist").innerHTML=a.length?a.map(x=>{const ws=Object.entries(x.w||{}).filter(([k,v])=>v&&EX[k]).map(([k,v])=>EX[k].he+" "+esc(v));
  return `<button class="h" data-d="${x.date}"><span class="dt">${dm(x.date)}</span><b>${x.workout}, יום ${DF[pd(x.date).getDay()]}</b><em>${x.pct}%</em>${ws.length?`<span>${ws.join(", ")}</span>`:""}</button>`}).join(""):"<p>אימון שתסמן בו סט יופיע כאן.</p>"};

const route=()=>{const v=["day","cal","backup"].includes(location.hash.slice(1))?location.hash.slice(1):"day";
 ["day","cal","backup"].forEach(k=>$("v-"+k).hidden=k!==v);
 document.querySelectorAll(".tabs a").forEach(a=>a.hash==="#"+v?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current"));
 if(v==="day")drawDay();else dock(null);if(v==="cal")drawCal();if(v==="backup"){$("msg").textContent="";info()}
 scrollTo(0,0)};
const open=s=>{if(s!==cur){cur=s;pick=null;tip=false}if(location.hash==="#day"||!location.hash)route();else location.hash="day"};

const setW=(ex,v)=>{const p=planOf(cur),S=sess(cur,p);S.w[ex]=v;saveSess(cur,p,S);const it=LIST[p].find(x=>x.id===ex&&x.wf);$("wn").innerHTML=wNote(p,it,S);
 const r=$("queue").querySelector(`[data-u="${it.u}"] small`);if(r)r.innerHTML=num(it.rx)+(v?", "+esc(v)+" ק״ג":"")};
$("now").addEventListener("change",e=>{if(e.target.dataset.k)mark(e.target.dataset.k,e.target.checked)});
$("now").addEventListener("input",e=>{if(e.target.dataset.w)setW(e.target.dataset.w,e.target.value.trim())});
$("now").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const inp=$("w");
 if(b.dataset.st){const l=lastW(planOf(cur),inp.dataset.w),v=val(inp.value);inp.value=String(Math.max(0,Math.round(((isNaN(v)?(l?val(l.w[inp.dataset.w])||0:0):v)+ +b.dataset.st)*100)/100));setW(inp.dataset.w,inp.value)}
 else if(b.dataset.last){inp.value=b.dataset.last;setW(inp.dataset.w,inp.value)}
 else if(b.id==="how"){tip=!tip;b.setAttribute("aria-expanded",tip);b.textContent=tip?"סגירת ההסבר":"איך עושים את זה";b.nextElementSibling.hidden=!tip}
 else if(b.dataset.go)location.hash=b.dataset.go;else if(b.dataset.day)open(b.dataset.day)});
$("queue").addEventListener("click",e=>{const b=e.target.closest("[data-u]");if(!b)return;pick=b.dataset.u;tip=false;drawDay(true);scrollTo(0,0)});
$("go").onclick=()=>{if($("go").dataset.k)mark($("go").dataset.k,true)};
$("sel").onchange=()=>{const v=$("sel").value;if(v===dflt(cur))delete PLAN[cur];else PLAN[cur]=v;put("plan",PLAN);pick=null;drawDay()};
$("toToday").onclick=()=>open(today);
$("grid").onclick=$("hist").onclick=e=>{const b=e.target.closest("[data-d]");if(b)open(b.dataset.d)};
$("prev").onclick=()=>{view.setMonth(view.getMonth()-1);drawCal()};
$("next").onclick=()=>{view.setMonth(view.getMonth()+1);drawCal()};

// dock and rest clock
let end=0,span=0,iv=0,lock=null;
const dock=(it,S)=>{const g=$("go");g.hidden=!it;
 if(it){const i=nextSet(it,S);g.dataset.k=it.u+"-"+i;g.textContent=it.cnt>1?"סיימתי "+setLbl(it,i):"סיימתי"}else delete g.dataset.k;
 $("dock").hidden=!it&&!iv};
const awake=async on=>{try{if(on&&!lock&&navigator.wakeLock){lock=await navigator.wakeLock.request("screen");lock.addEventListener("release",()=>lock=null)}else if(!on&&lock)await lock.release()}catch(e){lock=null}};
const mode=m=>{$("dock").classList.toggle("run",m==="run");$("dock").classList.toggle("go",m==="go");
 document.querySelectorAll("[data-t]").forEach(b=>b.hidden=m==="run");$("more").hidden=$("stop").hidden=m!=="run";$("tl").textContent=m==="go"?"המנוחה נגמרה":"מנוחה"};
const tick=()=>{const ms=Math.max(0,end-Date.now()),l=Math.ceil(ms/1000);$("tv").textContent=Math.floor(l/60)+":"+pad(l%60);$("burn").style.width=(span?ms/span*100:0)+"%";
 if(!l&&iv){clearInterval(iv);iv=0;mode("go");awake(false);$("say").textContent="המנוחה נגמרה";try{navigator.vibrate&&navigator.vibrate(300)}catch(e){}}};
const start=s=>{span=s*1000;end=Date.now()+span;clearInterval(iv);iv=setInterval(tick,250);mode("run");$("dock").hidden=false;awake(true);tick()};
const stop=()=>{end=0;span=0;clearInterval(iv);iv=0;tick();mode("");awake(false);if(!$("go").dataset.k)$("dock").hidden=true};
document.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>start(+b.dataset.t));
$("more").onclick=()=>{end+=15000;span+=15000;tick()};
$("stop").onclick=stop;

// backup
const info=()=>{const n=Object.values(SESS).filter(real).length,l=get("exported",0);
 $("binfo").textContent=(n===0?"עוד אין כאן אימונים.":n===1?"יש כאן אימון אחד.":"יש כאן "+n+" אימונים.")+(l?" הגיבוי האחרון נשמר ב-"+dm(ds(new Date(l)))+".":"")};
$("exp").onclick=async()=>{
 const f=new File([JSON.stringify({app:"workouts",version:1,exported:Date.now(),sessions:SESS,plan:PLAN,times:TIMES},null,1)],"workouts-backup-"+ds(new Date())+".json",{type:"application/json"});
 const touch=matchMedia("(pointer:coarse)").matches;
 try{if(touch&&navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({files:[f]});
  else{const a=document.createElement("a");a.href=URL.createObjectURL(f);a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
  put("exported",Date.now());info();$("msg").textContent="קובץ הגיבוי מוכן."}
 catch(e){$("msg").textContent=e.name==="AbortError"?"":"לא הצלחתי לשמור את הקובץ. אפשר לנסות שוב."}};
$("imp").onclick=()=>$("file").click();
const okDate=s=>/^\d{4}-\d\d-\d\d$/.test(s);
$("file").onchange=async()=>{const f=$("file").files[0];$("file").value="";if(!f)return;
 let d;try{d=JSON.parse(await f.text())}catch(e){}
 if(!d||d.app!=="workouts"||typeof d.sessions!=="object"){$("msg").textContent="זה לא קובץ גיבוי של האתר הזה. שום דבר לא השתנה.";return}
 let n=0;
 for(const x of Object.values(d.sessions||{})){const id=x&&IDS[x.workout];if(!id||!okDate(x.date))continue;
  const k=x.date+"_"+id,o=SESS[k];if(o&&(o.updated||0)>=(x.updated||0))continue;
  const sets={},w={};for(const [a,b] of Object.entries(x.sets||{}))if(b===true)sets[key(a)]=true;
  for(const [a,b] of Object.entries(x.w||{}))if(EX[a]&&b)w[a]=String(b).slice(0,6);
  SESS[k]={date:x.date,workout:x.workout,sets,w,pct:Math.max(0,Math.min(100,+x.pct||0)),updated:+x.updated||0};n++}
 for(const [s,p] of Object.entries(d.plan||{}))if(okDate(s)&&(WB[p]||p==="rest")&&!PLAN[s])PLAN[s]=p;
 for(const [k,t] of Object.entries(d.times||{}))if(WB[k])TIMES[k]=String(t).slice(0,20);
 const ok=put("sessions",SESS)&&put("plan",PLAN)&&put("times",TIMES);info();
 $("msg").textContent=!ok?"הקובץ נקרא, אבל השמירה במכשיר נכשלה.":n===0?"הכול כבר היה כאן, אין מה להוסיף.":n===1?"נוסף אימון אחד.":"נוספו "+n+" אימונים."};

addEventListener("hashchange",route);
addEventListener("storage",e=>{if(e.key&&e.key.startsWith(P)){load();route()}});
// An app left open overnight has to move on to the new day
document.addEventListener("visibilitychange",()=>{if(document.hidden)return;const n=ds(new Date());if(n!==today){const was=cur===today;today=n;if(was){cur=n;pick=null;view=pd(n);view.setDate(1)}route()}});
route();
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
// An app resumed from the background never reloads by itself, so look for a new version then and switch when idle
if("serviceWorker" in navigator){const sw=navigator.serviceWorker,had=!!sw.controller;let reg,due=false;
 const swap=()=>{if(due&&!iv&&document.activeElement.id!=="w")location.reload()};
 sw.register("sw.js",{updateViaCache:"none"}).then(r=>reg=r).catch(()=>{});
 // once the worker is active it has dropped other versions' caches, so a missing cache means this page is the old one
 const check=async()=>{if(!await caches.has(P+V)){due=true;swap()}};
 sw.addEventListener("controllerchange",()=>{const c=sw.controller;if(had&&c)c.state==="activated"?check():c.addEventListener("statechange",check,{once:true})});
 document.addEventListener("visibilitychange",()=>{if(document.hidden)return;swap();reg&&reg.update().catch(()=>{})})}
}
