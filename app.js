{
const {EX,W}=window.WK_DATA;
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
let SESS,PLAN,TIMES;
const load=()=>{SESS=get("sessions",{});PLAN=get("plan",{});TIMES=get("times",{})};
load();

let today=ds(new Date()),cur=today,view=pd(today);view.setDate(1);
const dflt=s=>DEF[pd(s).getDay()]||"rest";
const planOf=s=>PLAN[s]||dflt(s);
const sess=(s,id)=>SESS[s+"_"+id]||{date:s,workout:WB[id].key,sets:{},w:{},pct:0};
const real=x=>x.pct>0||Object.values(x.w||{}).some(Boolean);
const saveSess=(s,id,S)=>{const k=s+"_"+id;S.updated=Date.now();SESS[k]=S;if(!put("sessions",SESS))lead()};

$("sel").innerHTML=W.map(w=>`<option value="${w.id}">${w.key}, ${w.he}</option>`).join("")+`<option value="rest">מנוחה, לא התאמנתי</option>`;

const lead=()=>{const p=planOf(cur),t=p!=="rest"&&p===dflt(cur)&&TIMES[p];
 $("lead").innerHTML=bad?"השמירה במכשיר לא עובדת. אולי הדפדפן בגלישה פרטית.":p==="rest"?"אין אימון ביום הזה. אם בכל זאת התאמנת, בחר איזה אימון עשית.":WB[p].he+(t?", "+num(esc(t)):"")};

const lastW=(id,ex)=>{const a=Object.values(SESS).filter(x=>x.date<cur&&x.w&&x.w[ex]).sort((a,b)=>a.date<b.date?1:-1);
 return a.find(x=>x.workout===WB[id].key)||a[0]};
const setLbl=(n,side,pre,i)=>side?(i<n?"ימין "+(i+1):"שמאל "+(i-n+1)):n>1?(pre||"סט ")+(i+1):"סיימתי";

const drawDay=()=>{
 const p=planOf(cur),d=pd(cur);
 $("sel").value=p;$("toToday").hidden=cur===today;
 $("kick").textContent=(cur===today?"היום, ":"")+"יום "+DF[d.getDay()]+" "+d.getDate()+" ב"+MON[d.getMonth()];
 $("prog").hidden=p==="rest";lead();
 if(p==="rest"){$("ttl").textContent="מנוחה";$("m").innerHTML="";return}
 const w=WB[p],S=sess(cur,p);$("ttl").textContent=w.key;
 $("m").innerHTML=w.b.map((b,bi)=>`<section><h2>${b.t}<span class="ok"></span></h2><p class="rest">${num(b.m)}</p>`+b.x.map(([id,rx,n,wf,side,pre])=>{
  const e=EX[id],l=wf&&lastW(p,id),u=bi+"-"+id;
  return `<div class="ex"><button class="top" aria-expanded="false" aria-controls="t-${u}"><span class="th">${e.svg}</span><span><span class="nm">${e.he}</span><span class="en" dir="ltr" style="text-align:right">${e.en}</span><span class="rx">${num(rx)}</span><span class="more">איך עושים</span></span></button>
<div class="tip" id="t-${u}" hidden></div>
<div class="sets${side?" sd":""}">${Array.from({length:side?n*2:n},(_,i)=>`<label><input type="checkbox" data-k="${u}-${i}" data-r="${b.r||0}"${S.sets[u+"-"+i]?" checked":""}>${setLbl(n,side,pre,i)}</label>`).join("")}</div>
${wf?`<div class="wt"><label for="w-${u}">${id==="assisted_pullup"?"משקל עזרה, ק״ג":"משקל, ק״ג"}</label><input id="w-${u}" inputmode="decimal" autocomplete="off" maxlength="6" data-w="${id}" value="${esc(S.w[id]||"")}">${l?`<span class="last">פעם קודמת <b>${esc(l.w[id])}</b> (${dm(l.date)})</span>`:""}</div>`:""}</div>`}).join("")+`</section>`).join("")+
 `<div class="end"><button id="rst">איפוס האימון הזה</button></div>`;
 prog();
 let arm=0;$("rst").onclick=()=>{if(!arm){arm=1;$("rst").textContent="ללחוץ שוב כדי למחוק את הסימונים";setTimeout(()=>{arm=0;if($("rst"))$("rst").textContent="איפוס האימון הזה"},3500);return}
  saveSess(cur,p,{date:cur,workout:w.key,sets:{},w:{},pct:0});stop();drawDay()}};
const prog=()=>{const b=[...$("m").querySelectorAll("[data-k]")],pc=Math.round(b.filter(c=>c.checked).length/b.length*100);
 $("pct").textContent=pc+"%";$("pb").style.width=pc+"%";
 $("m").querySelectorAll("section").forEach(s=>s.querySelector(".ok").textContent=[...s.querySelectorAll("[data-k]")].every(c=>c.checked)?"בוצע":"");
 return pc};

const drawCal=()=>{
 $("mon").textContent=MON[view.getMonth()]+" "+view.getFullYear();
 const y=view.getFullYear(),mo=view.getMonth(),n=new Date(y,mo+1,0).getDate();
 let h=DN.map(d=>`<div class="dn">${d}</div>`).join("")+"<div></div>".repeat(view.getDay());
 for(let i=1;i<=n;i++){const s=ds(new Date(y,mo,i)),p=planOf(s),x=p!=="rest"&&SESS[s+"_"+p],pc=x?x.pct:0,mv=p!==dflt(s);
  h+=`<button class="d${s===today?" today":""}${p==="rest"?" rst":""}${pc>=100?" full":pc>0?" part":""}${mv?" mv":""}" data-d="${s}" aria-label="${i} ב${MON[mo]}, ${p==="rest"?"מנוחה":WB[p].key}${pc?", "+pc+"%":""}">${i}<small>${p==="rest"?(mv?"מנוחה":""):SHORT[p]}</small></button>`}
 $("grid").innerHTML=h;
 const a=Object.values(SESS).filter(real).sort((a,b)=>a.date<b.date?1:-1);
 $("hist").innerHTML=a.length?a.map(x=>{const ws=Object.entries(x.w||{}).filter(([k,v])=>v&&EX[k]).map(([k,v])=>EX[k].he+" "+esc(v));
  return `<button class="h" data-d="${x.date}" data-i="${IDS[x.workout]}">${x.workout}, יום ${DF[pd(x.date).getDay()]} ${dm(x.date)}<b>${x.pct}%</b>${ws.length?`<span>${ws.join(" · ")}</span>`:""}</button>`}).join(""):"<p>אימון שתסמן בו סט יופיע כאן.</p>"};

const route=()=>{const v=["day","cal","backup"].includes(location.hash.slice(1))?location.hash.slice(1):"day";
 ["day","cal","backup"].forEach(k=>$("v-"+k).hidden=k!==v);
 document.querySelectorAll(".topnav a").forEach(a=>a.hash==="#"+v?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current"));
 $("timer").hidden=v!=="day"&&!end;
 if(v==="day")drawDay();if(v==="cal")drawCal();if(v==="backup"){$("msg").textContent="";info()}
 scrollTo(0,0)};
const open=s=>{cur=s;if(location.hash==="#day"||!location.hash)route();else location.hash="day"};

$("m").addEventListener("click",e=>{const t=e.target.closest(".top");if(!t)return;const box=t.nextElementSibling,o=box.hidden;
 if(o&&!box.innerHTML){const x=EX[t.getAttribute("aria-controls").split("-")[2]];box.innerHTML=`<div class="big">${x.svg}</div><dl><dt>לפני שמתחילים</dt><dd>${num(x.setup)}</dd><dt>ביצוע</dt><dd>${num(x.how)}</dd><dt>טעות נפוצה</dt><dd>${num(x.miss)}</dd></dl>`}
 box.hidden=!o;t.setAttribute("aria-expanded",o);t.querySelector(".more").textContent=o?"סגירה":"איך עושים"});
$("m").addEventListener("change",e=>{const c=e.target;if(!c.dataset.k)return;const p=planOf(cur),S=sess(cur,p);
 S.sets[c.dataset.k]=c.checked;S.pct=prog();saveSess(cur,p,S);
 if(c.checked&&+c.dataset.r){const a=c.closest("section").querySelectorAll(".ex");if(c.closest(".ex")===a[a.length-1])start(+c.dataset.r)}});
$("m").addEventListener("input",e=>{const i=e.target;if(!i.dataset.w)return;const p=planOf(cur),S=sess(cur,p);S.w[i.dataset.w]=i.value.trim();saveSess(cur,p,S)});
$("sel").onchange=()=>{const v=$("sel").value;if(v===dflt(cur))delete PLAN[cur];else PLAN[cur]=v;put("plan",PLAN);drawDay()};
$("toToday").onclick=()=>open(today);
$("grid").onclick=e=>{const b=e.target.closest("[data-d]");if(b)open(b.dataset.d)};
$("hist").onclick=e=>{const b=e.target.closest("[data-d]");if(b)open(b.dataset.d)};
$("prev").onclick=()=>{view.setMonth(view.getMonth()-1);drawCal()};
$("next").onclick=()=>{view.setMonth(view.getMonth()+1);drawCal()};

// rest timer
let end=0,iv=0;
const tick=()=>{const l=Math.max(0,Math.ceil((end-Date.now())/1000));$("tv").textContent=Math.floor(l/60)+":"+pad(l%60);
 if(!l&&iv){clearInterval(iv);iv=0;$("timer").className="go";$("tl").textContent="אפשר להמשיך";try{navigator.vibrate&&navigator.vibrate(300)}catch(e){}}};
const start=s=>{end=Date.now()+s*1000;clearInterval(iv);iv=setInterval(tick,250);$("timer").className="run";$("tl").textContent="מנוחה";$("stop").hidden=false;tick()};
const stop=()=>{end=0;clearInterval(iv);iv=0;$("tv").textContent="0:00";$("timer").className="";$("tl").textContent="מנוחה";$("stop").hidden=true};
document.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>start(+b.dataset.t));
$("stop").onclick=()=>{stop();if($("v-day").hidden)$("timer").hidden=true};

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
  const sets={},w={};for(const [a,b] of Object.entries(x.sets||{}))if(b===true)sets[a]=true;
  for(const [a,b] of Object.entries(x.w||{}))if(EX[a]&&b)w[a]=String(b).slice(0,6);
  SESS[k]={date:x.date,workout:x.workout,sets,w,pct:Math.max(0,Math.min(100,+x.pct||0)),updated:+x.updated||0};n++}
 for(const [s,p] of Object.entries(d.plan||{}))if(okDate(s)&&(WB[p]||p==="rest")&&!PLAN[s])PLAN[s]=p;
 for(const [k,t] of Object.entries(d.times||{}))if(WB[k])TIMES[k]=String(t).slice(0,20);
 const ok=put("sessions",SESS)&&put("plan",PLAN)&&put("times",TIMES);info();
 $("msg").textContent=!ok?"הקובץ נקרא, אבל השמירה במכשיר נכשלה.":n===0?"הכול כבר היה כאן, אין מה להוסיף.":n===1?"נוסף אימון אחד.":"נוספו "+n+" אימונים."};

addEventListener("hashchange",route);
addEventListener("storage",e=>{if(e.key&&e.key.startsWith(P)){load();route()}});
// An app left open overnight has to move on to the new day
document.addEventListener("visibilitychange",()=>{if(document.hidden)return;const n=ds(new Date());if(n!==today){const was=cur===today;today=n;if(was){cur=n;view=pd(n);view.setDate(1)}route()}});
route();
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
if("serviceWorker" in navigator)navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).catch(()=>{});
}
