{
const {EX,W,MUS,MN,ATL,FIG}=window.WK_DATA,V=new URL(document.currentScript.src).searchParams.get("v");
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
const calm=matchMedia("(prefers-reduced-motion:reduce)");
const ic=(n,c="")=>`<svg class="ic ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;

// Every exercise of a workout as one flat list. Tick keys stay <part>-<exercise>-<n>
const LIST=Object.fromEntries(W.map(w=>[w.id,w.b.flatMap(b=>b.x.map(([id,rx,n,wf,side,pre,rest])=>({p:b.p,t:b.t,id,u:b.p+"-"+id,rx,n,wf,side,pre,rest:rest||0,cnt:side?n*2:n})))]));
const order=it=>it.side?Array.from({length:it.cnt},(_,i)=>i%2*it.n+(i>>1)):Array.from({length:it.cnt},(_,i)=>i);
const did=(it,S)=>order(it).filter(i=>S.sets[it.u+"-"+i]).length;
const nextSet=(it,S)=>order(it).find(i=>!S.sets[it.u+"-"+i]);
const setLbl=(it,i)=>it.side?(i<it.n?"ימין "+(i+1):"שמאל "+(i-it.n+1)):it.cnt>1?(it.pre||"סט ")+(i+1):"";
const pctOf=(L,S)=>Math.round(L.reduce((a,it)=>a+did(it,S),0)/L.reduce((a,it)=>a+it.cnt,0)*100);
const val=s=>parseFloat(String(s).replace(",","."));
const lastW=(id,ex)=>{const a=Object.values(SESS).filter(x=>x.date<cur&&x.w&&x.w[ex]).sort((a,b)=>a.date<b.date?1:-1);
 return a.find(x=>x.workout===WB[id].key)||a[0]};
const up=(id,ex,S)=>{const l=lastW(id,ex);return l&&ex!=="assisted_pullup"&&val(S.w[ex])>val(l.w[ex])};

// The exercise on screen: the one tapped, else one already started, else the first that is left
let pick=null;
const focus=(L,S)=>L.find(it=>it.u===pick)||L.find(it=>{const d=did(it,S);return d&&d<it.cnt})||L.find(it=>did(it,S)<it.cnt)||null;
const after=(L,S,it)=>{const i=L.indexOf(it);return [...L.slice(i+1),...L.slice(0,i)].find(x=>did(x,S)<x.cnt)||null};

// ---- what the saved sessions say
const DAY=864e5,plus=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return ds(d)},sun=s=>plus(s,-pd(s).getDay());
const all=()=>Object.values(SESS).filter(real).sort((a,b)=>a.date<b.date?-1:1);
const strong=x=>Object.entries(x.sets||{}).filter(([k,v])=>v&&k.startsWith("s-")).length;
const cardio=x=>{const id=IDS[x.workout];return !!id&&LIST[id].filter(it=>it.p==="c").every(it=>did(it,x)===it.cnt)};
const week=s=>{const a=sun(s),b=plus(a,6),d=Array.from({length:7},(_,i)=>planOf(plus(a,i))).filter(p=>p!=="rest"),x=all().filter(y=>y.date>=a&&y.date<=b);
 return {w:x.filter(y=>y.pct>=80).length,wt:Math.max(d.length,1),s:x.reduce((n,y)=>n+strong(y),0),st:Math.max(d.reduce((n,p)=>n+LIST[p].filter(i=>i.p==="s").reduce((m,i)=>m+i.cnt,0),0),1),c:x.filter(cardio).length}};
const streak=()=>{const h=new Set(all().map(x=>sun(x.date)));let a=sun(today),n=0;if(!h.has(a))a=plus(a,-7);while(h.has(a)){n++;a=plus(a,-7)}return n};
const hist=ex=>all().filter(x=>val(x.w&&x.w[ex])>0).map(x=>({d:x.date,v:val(x.w[ex])}));
const load01=(ids,o={})=>{for(const id of ids){const m=MUS[id];if(!m)continue;m[0].forEach(k=>o[k]=1);m[1].forEach(k=>o[k]=o[k]||.5)}return o};
const worked=()=>{const from=plus(today,-13),n={};for(const x of all())if(x.date>=from)for(const [k,v] of Object.entries(x.sets)){const m=v&&k.startsWith("s-")&&MUS[k.slice(2).replace(/-\d+$/,"")];if(m)m[0].forEach(q=>n[q]=(n[q]||0)+1)}return n};

// ---- pictures
const pics={},pic=(src,cb)=>{let p=pics[src];if(!p){p=pics[src]=new Image();p.ok=0;p.q=[];p.onload=()=>{p.ok=1;p.q.splice(0).forEach(f=>f())};p.onerror=()=>{delete pics[src];p.q.length=0};p.src=src}
 if(!p.ok&&cb)p.q.push(cb);return p.ok?p:null};
// a figure sheet is about 25 MB once decoded: decode it once, and keep only the two in use
const reels=new Map(),reel=(src,cb)=>{let p=reels.get(src);if(p)reels.delete(src);else{p={q:[]};const q=p,done=b=>{if(reels.get(src)===q)q.im=b;else if(b&&b.close)b.close();q.q.splice(0).forEach(f=>f())},gone=()=>{if(reels.get(src)===q)reels.delete(src);q.q.length=0},
  plain=()=>{const im=new Image();im.onload=()=>done(im);im.onerror=gone;im.src=src};
  if("createImageBitmap"in window)fetch(src).then(r=>{if(!r.ok)throw 0;return r.blob()}).then(b=>createImageBitmap(b)).then(done).catch(plain);else plain()}
 reels.set(src,p);while(reels.size>2){const [k,o]=reels.entries().next().value;reels.delete(k);if(o.im&&o.im.close)o.im.close()}
 if(!p.im&&cb)p.q.push(cb);return p.im||null};
const fit=c=>{const r=c.getBoundingClientRect(),q=Math.min(devicePixelRatio||1,3),w=Math.round(r.width*q),h=Math.round(r.height*q);if(c.width!==w||c.height!==h){c.width=w;c.height=h}const g=c.getContext("2d");g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);return [g,w,h,q]};
// the standing body with any muscles lit, from one picture of parts
const bodyAt=(g,v,lit,x,y,h)=>{const im=pic(ATL.src);if(!im)return;const k=h/ATL.h,[bx,by]=ATL.base[v];g.drawImage(im,bx,by,ATL.w,ATL.h,x,y,ATL.w*k,h);
 for(const [m,a] of Object.entries(lit)){const t=ATL.m[m]&&ATL.m[m][v];if(!t)continue;g.globalAlpha=a;g.drawImage(im,t[0],t[1],t[2],t[3],x+t[4]*k,y+t[5]*k,t[2]*k,t[3]*k)}g.globalAlpha=1};
const pair=(c,lit)=>{if(!pic(ATL.src,()=>pair(c,lit)))return;const [g,w,h]=fit(c),b=Math.min(h*.98,w/2*ATL.h/ATL.w*1.02),bw=b*ATL.w/ATL.h;bodyAt(g,"f",lit,w/2-bw*.98,(h-b)/2,b);bodyAt(g,"b",lit,w/2-bw*.02,(h-b)/2,b)};
const hex=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
// a ring with a lit head: colour runs along the arc, the glow is a few wide faint strokes
const ring=(g,cx,cy,r,w,p,a,b,o={})=>{const s=-Math.PI/2,e=s+Math.PI*2*Math.min(p,.9999);g.lineCap="butt";
 if(!o.front){g.strokeStyle=`rgba(${hex(a)},.27)`;g.lineWidth=w;g.beginPath();g.arc(cx,cy,r,0,7);g.stroke();g.strokeStyle="rgba(255,255,255,.09)";g.lineWidth=1;g.beginPath();g.arc(cx,cy,r+w/2,0,7);g.stroke()}
 if(p<=0){if(!o.front){g.fillStyle=a;g.globalAlpha=.16;g.beginPath();g.arc(cx,cy-r,w*1.05,0,7);g.fill();g.globalAlpha=1;g.beginPath();g.arc(cx,cy-r,w/2,0,7);g.fill();g.fillStyle="rgba(255,255,255,.92)";g.beginPath();g.arc(cx,cy-r,w*.33,0,7);g.fill()}return}let q=b;if(g.createConicGradient){q=g.createConicGradient(s,cx,cy);q.addColorStop(0,a);q.addColorStop(Math.min(p,.98),b);if(p<.95){q.addColorStop(Math.min(p+.02,.97),b);q.addColorStop(1,a)}}
 g.strokeStyle=q;g.lineCap="round";if(!o.front)for(const [x,al] of [[30,.05],[20,.07],[11,.11]]){g.globalAlpha=al;g.lineWidth=w+x;g.beginPath();g.arc(cx,cy,r,s,e);g.stroke()}g.globalAlpha=1;g.lineCap="butt";g.lineWidth=w;g.beginPath();g.arc(cx,cy,r,s,e);g.stroke();
 const dot=(t,c,z)=>{g.fillStyle=c;g.beginPath();g.arc(cx+r*Math.cos(t),cy+r*Math.sin(t),z,0,7);g.fill()};if(p<.98)dot(s,a,w/2);dot(e,b,w/2);dot(e,"rgba(255,255,255,.92)",w/2-w*.17)};
let heroT=0;
const hero=(lit,wk)=>{const id=++heroT,t0=performance.now(),v=[wk.w/wk.wt,wk.s/wk.st,wk.c/wk.wt],go=t=>{if(id!==heroT||$("v-home").hidden)return;const f=calm.matches?1:Math.min(1,Math.max(0,(t-t0)/1000)),e=1-(1-f)**3;
  const draw=(c,front)=>{const [g,w,h]=fit(c),k=h/420;g.scale(k,k);if(front){g.beginPath();g.rect(0,262,390,160);g.clip()}
   ring(g,195,200,162,17,Math.min(v[0],1)*e,"#ff4d6d","#ffb35c",{front});if(front)return;ring(g,195,200,138,17,Math.min(v[1],1)*e,"#0fb8a6","#8dfbd8");ring(g,195,200,114,17,Math.min(v[2],1)*e,"#4a5bff","#a6c4ff")};
  draw($("rb"),0);draw($("rf"),1);if(f<1)requestAnimationFrame(go)};
 requestAnimationFrame(go);
 const b=()=>{if(!pic(ATL.src,()=>{if(id===heroT)b()}))return;const [g,w,h]=fit($("body")),k=h/420,bh=434*k,bw=bh*ATL.w/ATL.h;bodyAt(g,"f",lit,w/2-bw/2,7*k,bh);
  g.globalCompositeOperation="destination-in";const m=g.createLinearGradient(0,0,0,h);m.addColorStop(.80,"#000");m.addColorStop(1,"transparent");g.fillStyle=m;g.fillRect(0,0,w,h);g.globalCompositeOperation="source-over"};b()};
// an exercise in motion: 12 frames on one sheet, blended into each other
const film=c=>{let raf=0,id=null,t0=0,last=0;const N=12;
 const one=(g,im,i,x,y,s,a)=>{g.globalAlpha=a;const z=(im.naturalWidth||im.width)/4;g.drawImage(im,i%4*z,Math.floor(i/4)*z,z,z,x,y,s,s)};
 const step=t=>{const f=FIG[id];if(!f||!c.isConnected){raf=0;return}if(t-last>28||calm.matches){last=t;const im=reel(f.src,()=>{if(!raf&&c.isConnected)raf=requestAnimationFrame(step)});if(!im){raf=0;fall();return}
   const [g,w,h]=fit(c),s=Math.min(w,h),x=(w-s)/2,y=h-s;
   if(calm.matches){one(g,im,0,x,y,s,.25);one(g,im,N-1,x,y,s,1);g.globalAlpha=1;raf=0;return}
   let q;const u=(t-t0)/1000;if(f.loop)q=u/f.loop%1*N;else{const v=u%3.4,k=v<.25?0:v<1.450?(v-.25)/1.200:v<1.700?1:v<3.400?1-(v-1.700)/1.700:0;q=k*(N-1)}
   const i=Math.floor(q)%N,j=f.loop?(i+1)%N:Math.min(i+1,N-1),r=q-Math.floor(q);one(g,im,i,x,y,s,1-r);g.globalCompositeOperation="lighter";one(g,im,j,x,y,s,r);g.globalCompositeOperation="source-over";g.globalAlpha=1}
  raf=requestAnimationFrame(step)};
 const fall=()=>pair(c,load01([id]));
 return {play(x){if(x===id&&raf)return;id=x;cancelAnimationFrame(raf);raf=0;if(!id)return;if(FIG[id]){t0=performance.now();last=0;raf=requestAnimationFrame(step)}else fall()},stop(){cancelAnimationFrame(raf);raf=0;id=null}}};
let stage=null;const nxf=film($("nxf"));
// keep the figures of today's and the next workout on the phone, for when there is no signal
const store=async()=>{if(!("caches"in window)||!navigator.serviceWorker||!navigator.serviceWorker.controller)return;let s=today,ids=[];for(let i=0,n=0;i<8&&n<2;i++,s=plus(s,1)){const p=planOf(s);if(p!=="rest"){n++;ids.push(...LIST[p].map(it=>it.id))}}
 try{const c=await caches.open(P+"fig"),keep=new Set(Object.values(FIG).map(f=>new URL(f.src,location.href).href));for(const r of await c.keys())if(!keep.has(r.url))c.delete(r);
  for(const id of new Set(ids))if(FIG[id]&&!await c.match(FIG[id].src))await fetch(FIG[id].src)}catch(e){}};

// Exercises logged in an old session that the plan no longer has
const gone=(w,S)=>{const now=new Set(LIST[w.id].map(it=>it.u)),o={};
 for(const [k,v] of Object.entries(S.sets)){const u=k.replace(/-\d+$/,"");if(v&&!now.has(u))o[u]=(o[u]||0)+1}
 for(const [k,v] of Object.entries(S.w||{}))if(v&&!now.has("s-"+k))o["s-"+k]=o["s-"+k]||0;
 return Object.entries(o).filter(([u])=>EX[u.slice(2)]).map(([u,n])=>EX[u.slice(2)].he+[n>1?n+" סטים":n?"בוצע":"",u[0]==="s"&&S.w[u.slice(2)]?esc(S.w[u.slice(2)])+" ק״ג":""].filter(Boolean).map((t,i)=>(i?", ":": ")+t).join(""))};


// ---- home
const frac=(a,b)=>`<bdi>${a}</bdi><em> מתוך ${b}</em>`;
const drawHome=()=>{const p=planOf(cur),d=pd(cur),k=week(cur),n=streak();
 $("kick").textContent=(cur===today?"היום, ":"")+"יום "+DF[d.getDay()]+", "+d.getDate()+" ב"+MON[d.getMonth()];
 $("ttl").textContent=p==="rest"?"מנוחה":WB[p].he;$("toToday").hidden=cur===today;$("sel").value=p;
 $("streak").innerHTML=ic("flame")+(n>1?`<span><bdi>${n}</bdi> שבועות ברצף</span>`:n?"שבוע אחד ברצף":"מתחילים");
 $("n1").innerHTML=frac(k.w,k.wt);$("n2").innerHTML=frac(k.s,k.st);$("n3").innerHTML=frac(k.c,k.wt);
 hero(p==="rest"?load01(Object.keys(EX).filter(id=>all().some(x=>x.date>=plus(today,-6)&&Object.keys(x.sets).some(q=>q.startsWith("s-"+id+"-"))))):load01(LIST[p].filter(i=>i.p==="s").map(i=>i.id)),k);
 $("body").setAttribute("aria-label",p==="rest"?"השרירים שעבדו השבוע":"השרירים של האימון הזה");
 const S=p==="rest"?null:sess(cur,p),t=p!=="rest"&&p===dflt(cur)&&TIMES[p];
 if(p==="rest"){let s=cur,q="rest";for(let i=0;i<14&&q==="rest";i++){s=plus(s,1);q=planOf(s)}
  $("begin").hidden=q==="rest";$("begin").dataset.day=s;if(q!=="rest")$("begin").innerHTML=`האימון הבא: יום ${DF[pd(s).getDay()]}`;
  $("lead").innerHTML="אין אימון ביום הזה. אם בכל זאת התאמנת, בחר למטה איזה."}
 else{$("begin").hidden=false;delete $("begin").dataset.day;$("begin").innerHTML=S.pct>=100?ic("check")+"סיימת את האימון":S.pct?`להמשיך אימון<span><bdi>${S.pct}%</bdi></span>`:`להתחיל אימון<span>${p==="upperB"?"כשעה":"עד שעה ורבע"}</span>`;
  $("lead").innerHTML=t?w3(p)+", "+num(esc(t)):w3(p)}
 if(bad)$("lead").textContent="השמירה במכשיר לא עובדת. אולי הדפדפן בגלישה פרטית.";
 drawTrend(p)};
const w3=p=>WB[p].key;
const lead=()=>{if(!$("v-home").hidden)drawHome()};
const spark=(h,w=132,H=56)=>{const c="#ff8a5c",one=h.length<2,v=h.map(x=>x.v),a=Math.min(...v),b=Math.max(...v),X=i=>one?14:10+(w-20)*i/(h.length-1),Y=q=>one||a===b?(one?H*.72:H*.5):H-10-(H-20)*(q-a)/(b-a);
 if(!h.length)return `<svg width="${w}" height="${H}" aria-hidden="true"><path d="M10 ${H-12}L${w-10} 14" stroke="#fff" stroke-opacity=".3" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round"/></svg>`;
 const p=v.map((q,i)=>(i?"L":"M")+X(i).toFixed(1)+" "+Y(q).toFixed(1)).join(""),ex=X(v.length-1),ey=Y(v[v.length-1]);
 return `<svg width="${w}" height="${H}" aria-hidden="true"><defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${c}" stop-opacity=".35"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient></defs>${one?`<path d="M${ex} ${ey}L${w-10} 12" stroke="#fff" stroke-opacity=".38" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round"/>`:`<path d="${p}V${H}H${X(0)}z" fill="url(#sg)"/><path d="${p}" fill="none" stroke="${c}" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round"/>`}<circle cx="${ex}" cy="${ey}" r="9" fill="${c}" opacity=".3"/><circle cx="${ex}" cy="${ey}" r="4.500" fill="#fff"/></svg>`};
const drawTrend=p=>{const L=p==="rest"?Object.keys(EX):LIST[p].filter(i=>i.wf).map(i=>i.id),b=L.map(id=>({id,h:hist(id)})).sort((a,b)=>b.h.length-a.h.length)[0],n=b?b.h.length:0,D=n>1?Math.round((b.h[n-1].v-b.h[0].v)*100)/100:0;
 $("trend").innerHTML=n?`<span><small>${EX[b.id].he}</small><b><bdi>${b.h[n-1].v}</bdi> ק״ג</b>${n>1?(D>0?`<em><bdi>+${D}</bdi> מההתחלה</em>`:""):"<em>נקודת ההתחלה</em>"}</span>${spark(b.h)}`:`<span><small>המשקלים שלך</small><b style="font-size:17px">המשקל הראשון יופיע כאן</b></span>${spark([])}`};

// ---- workout
const wNote=(id,it,S,l=lastW(id,it.id))=>up(id,it.id,S)?`<span class="pb">עלית מ-<bdi>${esc(l.w[it.id])}</bdi> ק״ג</span>`:l?`פעם קודמת <bdi>${esc(l.w[it.id])}</bdi> ק״ג`:"";
const wide=v=>Math.max(1.700,String(v).length*.98)+"ch";
const drawGo=()=>{const p=planOf(cur);if(p==="rest"){location.replace("#home");return}
 const w=WB[p],S=sess(cur,p),L=LIST[p],it=focus(L,S),N=$("now");
 $("segs").innerHTML=L.map(x=>`<i class="${x===it?"at":""}" style="--p:${did(x,S)/x.cnt*100}%"></i>`).join("");clockNow();
 if(!it){stage&&stage.stop();const kg=L.filter(x=>x.wf&&S.w[x.id]);N.innerHTML=`<div class="fin"><canvas id="fin"></canvas><h2>סיימת את האימון</h2><p>${L.filter(x=>x.p==="s").reduce((a,x)=>a+x.cnt,0)} סטים וכל הקארדיו</p>${kg.length?`<ul class="card gl">${kg.map(x=>`<li><span>${EX[x.id].he}</span><b${up(p,x.id,S)?' class="pb"':""}><bdi>${esc(S.w[x.id])}</bdi> ק״ג</b></li>`).join("")}</ul>`:""}<button class="cta" data-go="home">חזרה למסך הבית</button><button class="btn gl" data-go="backup">שמירת גיבוי</button></div>`;pair($("fin"),load01(L.filter(x=>x.p==="s").map(x=>x.id)));return}
 const x=EX[it.id],i=nextSet(it,S),k=order(it).indexOf(i),reps=it.p==="s"?it.rx.replace(/^\d+ × /,""):"",m=MUS[it.id],ms=[...m[0].map(q=>[q,0]),...m[1].map(q=>[q,1])].slice(0,3),wv=S.w[it.id]||"";
 N.innerHTML=`<div class="stage"><canvas id="fig" role="img" aria-label="הדגמה של ${x.he}"></canvas><div class="mus">${ms.map(([q,s])=>`<div${s?' class="s"':""}><u></u>${MN[q]}</div>`).join("")}</div><div class="tools"><button data-tip aria-label="הסבר">${ic("info")}</button></div></div>
<div class="ex"><div><h2>${x.he}</h2><p>${it.p==="s"?`${i===undefined?"התרגיל הזה גמור":it.side?`סט <bdi>${(k>>1)+1}</bdi> מתוך <bdi>${it.n}</bdi>, צד ${i<it.n?"ימין":"שמאל"}`:`סט <bdi>${i+1}</bdi> מתוך <bdi>${it.n}</bdi>`}, ${num(reps.replace(" לכל צד",""))} חזרות`:it.t}<span id="wn">${it.wf?(n=>n?". "+n:"")(wNote(p,it,S)):""}</span></p></div><button class="gl" data-go="list" aria-label="החלפת תרגיל">${ic("list")}החלפה</button></div>
<div class="panel gl">${it.wf?`<div class="step"><button class="gl" data-st="-1" aria-label="פחות משקל">−</button><label><input id="w" style="width:${wide(wv||(lastW(p,it.id)||{w:{}}).w[it.id]||"–")}" class="${wv.length>3?"lg":""}" inputmode="decimal" autocomplete="off" maxlength="6" data-w="${it.id}" value="${esc(wv)}" placeholder="${(l=>l?esc(l.w[it.id]):"–")(lastW(p,it.id))}" aria-label="משקל בק״ג">ק״ג</label><button class="gl" data-st="1" aria-label="יותר משקל">+</button></div>`:it.p==="s"?`<p class="big">${num(reps)} חזרות</p>`:`<p class="big txt">${num(it.rx)}</p>`}
${it.cnt>1?`<div class="sets${it.side?" sd":it.cnt===8?" eight":it.cnt>4?" many":""}">${Array.from({length:it.cnt},(_,q)=>`<label${q===i?' class="next"':""}><input type="checkbox" data-k="${it.u}-${q}"${S.sets[it.u+"-"+q]?" checked":""}>${ic("check")}${setLbl(it,q)}</label>`).join("")}</div>`:""}</div>
${i===undefined?`<button class="cta" data-next>${after(L,S,it)?"לתרגיל הבא":"לסיום האימון"}</button>`:`<button class="cta" id="go" data-k="${it.u}-${i}">${ic("check")}${it.cnt>1?"סיימתי "+setLbl(it,i):"סיימתי"}</button>`}`;
 stage&&stage.stop();stage=film($("fig"));stage.play(it.id)};
const refresh=()=>{const v=now();if(v==="go")drawGo();else if(v==="home")drawHome();else if(v==="list")drawList();else if(v==="cal")drawCal();else if(v==="prog")drawProg()};

// one tap: mark the set, start the rest, and move on when the exercise is finished
const mark=(k,on)=>{const p=planOf(cur),S=sess(cur,p),L=LIST[p],i=k.lastIndexOf("-"),u=k.slice(0,i),n=+k.slice(i+1),it=L.find(x=>x.u===u);
 S.sets[k]=on;if(!on)delete S.sets[k];S.pct=pctOf(L,S);if(on&&cur===today&&!S.t0)S.t0=Date.now();
 const lw=it.wf&&!S.w[it.id]&&lastW(p,it.id);if(on&&lw)S.w[it.id]=lw.w[it.id];
 const full=on&&did(it,S)===it.cnt,nx=full?after(L,S,it):it;pick=nx?nx.u:null;
 saveSess(cur,p,S);drawGo();
 if(on&&nx&&it.rest&&(!it.side||S.sets[u+"-"+(n+it.n)%it.cnt])&&!(it.p==="c"&&full))start(it.rest);
 $("say").textContent=full?(nx?"עוברים אל "+EX[nx.id].he:"האימון גמור"):""};

// ---- exercise list
const thumb=(c,id)=>{const im=pic(ATL.th,()=>thumb(c,id));if(!im||!c.isConnected)return;const t=ATL.t[id],[g,w,h]=fit(c);if(t)g.drawImage(im,t[0],t[1],t[2],t[2],0,0,w,h)};
const drawList=()=>{const p=planOf(cur),d=pd(cur);$("lkick").textContent=cur===today?"היום":"יום "+DF[d.getDay()]+" "+dm(cur);
 $("lttl").textContent=p==="rest"?"מנוחה":WB[p].he;if(p==="rest"){$("queue").innerHTML=`<p class="sub">ביום הזה אין אימון. אפשר לבחור אימון במסך הבית.</p>`;return}
 const w=WB[p],S=sess(cur,p),L=LIST[p],it=focus(L,S),g=gone(w,S);
 $("queue").innerHTML=w.b.map(b=>`<section class="part"><h3>${b.t}</h3><p>${num(b.m)}</p>${L.filter(x=>x.p===b.p).map(x=>{const n=did(x,S),ok=n===x.cnt;
  return `<button class="row gl${x===it?" cur":""}" data-u="${x.u}"${x===it?' aria-current="true"':""}><canvas class="th" data-th="${x.id}" aria-hidden="true"></canvas><span><b>${EX[x.id].he}</b><small>${num(x.p==="c"?x.rx.split(/[.,]/)[0]:x.rx)}${S.w[x.id]&&x.wf?`, <bdi>${esc(S.w[x.id])}</bdi> ק״ג`:""}</small></span><span class="st">${ok?ic("check")+'<span class="sr">בוצע</span>':x.cnt>1?order(x).map((_,k)=>`<i class="${k<n?"on":""}"></i>`).join("")+`<span class="sr">${n} מתוך ${x.cnt}</span>`:""}</span></button>`}).join("")}</section>`).join("")+
 (g.length?`<section class="part"><h3>כבר לא בתוכנית</h3>${g.map(t=>`<p class="was">${t}</p>`).join("")}</section>`:"")+`<button id="rst">איפוס האימון הזה</button>`;
 document.querySelectorAll("[data-th]").forEach(c=>thumb(c,c.dataset.th));
 let arm=0;$("rst").onclick=()=>{if(!arm){arm=1;$("rst").textContent="ללחוץ שוב כדי למחוק את הסימונים";setTimeout(()=>{arm=0;if($("rst"))$("rst").textContent="איפוס האימון הזה"},3500);return}
  saveSess(cur,p,{date:cur,workout:w.key,sets:{},w:{},pct:0});pick=null;stop();drawList();scrollTo(0,0)}};

// ---- progress
let lift=null,dotAt=null;
const line=h=>{const w=320,H=168,x0=34,x1=w-14,y0=26,y1=H-28,v=h.map(p=>p.v),lo=Math.min(...v),hi=Math.max(...v),st=hi===lo?1:[.5,1,2,5,10,20,50].find(s=>(hi-lo)/s<=3)||100,a=Math.floor(lo/st)*st-(hi===lo?st:0),b=Math.max(Math.ceil(hi/st)*st,a+st*2);
 const t0=pd(h[0].d),t1=pd(h[h.length-1].d),X=i=>h.length<2?x0+18:x0+10+(x1-x0-20)*((pd(h[i].d)-t0)/(t1-t0||1)),Y=q=>y1-(y1-y0)*(q-a)/(b-a);let g="";for(let q=a;q<=b+1e-9;q+=st)g+=`<path d="M${x0} ${Y(q)}H${x1}" stroke="#fff" stroke-opacity=".12"/><text x="${x0-7}" y="${Y(q)+4}" text-anchor="end">${+q.toFixed(2)}</text>`;
 const s=dotAt===null||dotAt>=h.length?h.length-1:dotAt,p=v.map((q,i)=>(i?"L":"M")+X(i).toFixed(1)+" "+Y(q).toFixed(1)).join(""),sx=Math.min(Math.max(X(s),x0+22),x1-22);
 return `<svg class="ch" viewBox="0 0 ${w} ${H}" role="img" aria-label="${h.map(q=>dm(q.d)+" "+q.v).join(", ")}"><defs><linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ff8a5c" stop-opacity=".32"/><stop offset="1" stop-color="#ff8a5c" stop-opacity="0"/></linearGradient></defs>${g}${h.length<2?`<path d="M${X(0)+8} ${Y(v[0])}L${x1} ${Y(b)+6}" stroke="#fff" stroke-opacity=".35" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round"/>`:`<path d="${p}V${y1}H${X(0)}z" fill="url(#lg)"/><path d="${p}" fill="none" stroke="#ff8a5c" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round"/>`}
 ${h.map((q,i)=>`<circle cx="${X(i)}" cy="${Y(q.v)}" r="${i===s?6:4}" fill="${i===s?"#fff":"#ff8a5c"}" stroke="#241816" stroke-width="2"/><circle cx="${X(i)}" cy="${Y(q.v)}" r="16" fill="transparent" data-pt="${i}"/>`).join("")}<text class="v" x="${sx}" y="${Y(v[s])-13}" text-anchor="middle">${v[s]}</text><text x="${sx}" y="${H-7}" text-anchor="middle">${dm(h[s].d)}</text>${s&&X(s)-X(0)>60?`<text x="${X(0)+6}" y="${H-7}" text-anchor="middle">${dm(h[0].d)}</text>`:""}</svg>`};
const weeks=()=>{const A=all(),t=sun(today),f=A.length?sun(A[0].date):t,a=plus(t,-49)>f?plus(t,-49):f,n=Array.from({length:8},(_,i)=>{const s=plus(a,i*7),e=plus(s,6);return {s,n:A.filter(x=>x.date>=s&&x.date<=e).length,now:s===t,fut:s>t}}),w=320,H=132,b=H-24,k=(w-24)/8,Y=q=>b-(b-18)*Math.min(q,5)/5;
 return `<svg class="ch" viewBox="0 0 ${w} ${H}" role="img" aria-label="${n.filter(x=>!x.fut).map(x=>dm(x.s)+": "+x.n).join(", ")}"><defs><linearGradient id="wg" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffb35c"/><stop offset="1" stop-color="#ff4d5a"/></linearGradient></defs><path d="M12 ${Y(4)}H${w-12}" stroke="#c3c7d4" stroke-width="1.500" stroke-dasharray="6 4"/><text x="${w-40}" y="${Y(4)-6}" text-anchor="middle" direction="rtl">4 בשבוע</text><path d="M12 ${b}H${w-12}" stroke="#fff" stroke-opacity=".2"/>
 ${n.map((x,i)=>{const cx=12+k*(i+.5);return `${x.n?`<path d="M${cx-10} ${b}V${Y(x.n)+4}q0-4 4-4h12q4 0 4 4V${b}z" fill="url(#wg)"/><text class="v" x="${cx}" y="${Y(x.n)-7}" text-anchor="middle">${x.n}</text>`:`<path d="M${cx-10} ${b-1}h20" stroke="#fff" stroke-opacity="${x.fut?.18:.45}" stroke-width="3" stroke-linecap="round"/>`}<text x="${cx}" y="${H-6}" text-anchor="middle"${x.now?' style="fill:#fff;font-weight:600"':x.fut?' opacity=".55"':""}>${dm(x.s)}</text>`}).join("")}</svg>`};
const drawProg=()=>{const A=all(),ids=Object.keys(EX).map(id=>[id,hist(id)]).filter(x=>x[1].length).sort((a,b)=>b[1].length-a[1].length),h=ids.find(x=>x[0]===lift)||ids[0],wk=worked(),top=Object.entries(wk).sort((a,b)=>b[1]-a[1]).slice(0,6),mx=top.length?top[0][1]:1,n=streak();
 let pb=0;for(const [,q] of ids)for(let i=1;i<q.length;i++)if(q[i].v>Math.max(...q.slice(0,i).map(y=>y.v)))pb++;
 $("prog").innerHTML=`<div class="tiles"><div class="gl"><b>${A.length}</b><span>${A.length===1?"אימון":"אימונים"}</span></div><div class="gl"><b>${A.reduce((a,x)=>a+strong(x),0)}</b><span>סטים</span></div><div class="gl"><b>${pb||n}</b><span>${pb?(pb===1?"שיא חדש":"שיאים חדשים"):n===1?"שבוע ברצף":"שבועות ברצף"}</span></div></div>
<section class="card gl"><h2>המשקלים שלך</h2>${h?`<div class="pick">${ids.map(([id])=>`<button data-lift="${id}" class="${id===h[0]?"on":""}" aria-pressed="${id===h[0]}">${EX[id].he}</button>`).join("")}</div>${line(h[1])}<p class="note">${h[1].length<2?"זו נקודת ההתחלה. אחרי האימון הבא של התרגיל יופיע כאן קו.":"ק״ג בכל אימון. אפשר ללחוץ על נקודה."}</p>`:`<div style="text-align:center;padding:14px 0 4px">${spark([],220,70)}</div><p class="note">אחרי האימון הראשון שתרשום בו משקל, הגרף יתחיל כאן.</p>`}</section>
<section class="card gl"><h2>אימונים בשבוע</h2>${weeks()}</section>
<section class="card gl"><h2>שרירים שעבדו</h2><p>ב-14 הימים האחרונים</p><div class="map"><canvas id="mm" role="img" aria-label="מפת שרירים"></canvas>${top.length?`<ul>${top.map(([m,c])=>`<li><span>${MN[m]}<b>${c}</b></span><i style="width:${c/mx*100}%"></i></li>`).join("")}</ul>`:`<p class="note">כל סט שתסמן יצבע כאן את השריר שעבד.</p>`}</div>${top.length?`<p class="note">המספר הוא כמה סטים קיבל השריר.</p>`:""}</section>
<button class="card btn gl" data-go="backup" style="display:flex">גיבוי וטעינה</button>`;
 pair($("mm"),Object.fromEntries(Object.entries(wk).map(([m,c])=>[m,Math.min(1,.35+.65*c/mx)])));const on=document.querySelector(".pick .on");if(on)on.parentNode.scrollLeft=on.offsetLeft-on.parentNode.clientWidth/2+on.offsetWidth/2};

const drawCal=()=>{
 $("mon").textContent=MON[view.getMonth()]+" "+view.getFullYear();
 const y=view.getFullYear(),mo=view.getMonth(),n=new Date(y,mo+1,0).getDate();
 let h=DN.map(d=>`<div class="dn">${d}</div>`).join("")+"<div></div>".repeat(view.getDay());
 for(let i=1;i<=n;i++){const s=ds(new Date(y,mo,i)),p=planOf(s),x=p!=="rest"&&SESS[s+"_"+p],pc=x?x.pct:0,mv=p!==dflt(s);
  h+=`<button class="d${s===today?" today":""}${p==="rest"?" rst":""}${pc>=100?" full":pc>0?" some":""}${mv?" mv":""}" style="--p:${pc}%" data-d="${s}" aria-label="${i} ב${MON[mo]}, ${p==="rest"?"מנוחה":WB[p].key}${pc?", "+pc+"%":""}">${i}<small>${p==="rest"?(mv?"מנוחה":""):SHORT[p]}</small></button>`}
 $("grid").innerHTML=h;const a=all().reverse();
 $("hist").innerHTML=a.length?a.map(x=>{const ws=Object.entries(x.w||{}).filter(([k,v])=>v&&EX[k]).map(([k,v])=>EX[k].he+" "+esc(v));
  return `<button class="h gl" data-d="${x.date}"><em>${x.pct}%</em><b>${x.workout}, יום ${DF[pd(x.date).getDay()]} ${dm(x.date)}</b>${ws.length?`<span>${ws.join(", ")}</span>`:""}</button>`}).join(""):"<p>אימון שתסמן בו סט יופיע כאן.</p>"};

// ---- screens
const VW=["home","go","list","prog","cal","backup"],now=()=>{const h=location.hash.slice(1);return VW.includes(h)?h:"home"};
let was=null;
const route=()=>{const v=now(),same=v===was;was=v;VW.forEach(k=>$("v-"+k).hidden=k!==v);
 document.body.classList.toggle("go-on",v==="go");document.body.classList.toggle("hot",v==="go");
 document.querySelectorAll(".tab a").forEach(a=>a.hash==="#"+(v==="backup"?"prog":v)?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current"));
 if(v!=="go"){stage&&stage.stop();if(iv)mini(true)}
 if(v==="backup"){$("msg").textContent="";info()}else refresh();if(!same)scrollTo(0,0)};
const to=h=>{if(now()===h)route();else location.hash=h};
const open=s=>{if(s!==cur){cur=s;pick=null}to("home")};

const setW=(ex,v)=>{const p=planOf(cur),S=sess(cur,p);S.w[ex]=v;saveSess(cur,p,S);const it=LIST[p].find(x=>x.id===ex&&x.wf),n=wNote(p,it,S);$("wn").innerHTML=n?". "+n:"";$("w").classList.toggle("lg",v.length>3);$("w").style.width=wide(v||$("w").placeholder)};
$("now").addEventListener("change",e=>{if(e.target.dataset.k)mark(e.target.dataset.k,e.target.checked)});
$("now").addEventListener("input",e=>{if(e.target.dataset.w)setW(e.target.dataset.w,e.target.value.trim())});
$("now").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const inp=$("w");
 if(b.dataset.st){const l=lastW(planOf(cur),inp.dataset.w),v=val(inp.value);inp.value=String(Math.max(0,Math.round(((isNaN(v)?(l?val(l.w[inp.dataset.w])||0:0):v)+ +b.dataset.st)*100)/100));setW(inp.dataset.w,inp.value)}
 else if(b.id==="go")mark(b.dataset.k,true);
 else if("next"in b.dataset){const p=planOf(cur),S=sess(cur,p),L=LIST[p],x=after(L,S,focus(L,S));pick=x?x.u:null;drawGo()}
 else if("tip"in b.dataset)tip();
 else if(b.dataset.go)to(b.dataset.go)});
const tip=()=>{const p=planOf(cur),x=EX[focus(LIST[p],sess(cur,p)).id];$("tipt").textContent=x.he;$("tipe").textContent=x.en;$("tipd").innerHTML=`<dt>לפני שמתחילים</dt><dd>${num(x.setup)}</dd><dt>ביצוע</dt><dd>${num(x.how)}</dd><dt>טעות נפוצה</dt><dd>${num(x.miss)}</dd>`;$("tip").showModal()};
$("tipx").onclick=()=>$("tip").close();$("tip").onclick=e=>{if(e.target===$("tip"))$("tip").close()};
$("begin").onclick=()=>{const d=$("begin").dataset.day;if(d)open(d);else to("go")};
$("back").onclick=()=>to("home");$("trend").onclick=()=>to("prog");
$("queue").addEventListener("click",e=>{const b=e.target.closest("[data-u]");if(!b)return;pick=b.dataset.u;to("go")});
$("prog").addEventListener("click",e=>{const b=e.target.closest("[data-lift],[data-go],[data-pt]");if(!b)return;if(b.dataset.go)return to(b.dataset.go);if(b.dataset.lift){lift=b.dataset.lift;dotAt=null}else dotAt=+b.dataset.pt;const y=scrollY;drawProg();scrollTo(0,y)});
$("sel").onchange=()=>{const v=$("sel").value;if(v===dflt(cur))delete PLAN[cur];else PLAN[cur]=v;put("plan",PLAN);pick=null;drawHome()};
$("toToday").onclick=()=>open(today);
$("grid").onclick=$("hist").onclick=e=>{const b=e.target.closest("[data-d]");if(b)open(b.dataset.d)};
$("prev").onclick=()=>{view.setMonth(view.getMonth()-1);drawCal()};
$("next").onclick=()=>{view.setMonth(view.getMonth()+1);drawCal()};

// ---- rest clock
let end=0,span=0,iv=0,lock=null,shut=0;
const mmss=l=>Math.floor(l/60)+":"+pad(l%60);
const awake=async on=>{try{if(on&&!lock&&navigator.wakeLock){lock=await navigator.wakeLock.request("screen");lock.addEventListener("release",()=>lock=null)}else if(!on&&lock)await lock.release()}catch(e){lock=null}};
const clockNow=()=>{const p=planOf(cur),S=p!=="rest"&&sess(cur,p),t=S&&S.t0&&cur===today?Math.floor((Date.now()-S.t0)/1000):-1,l=Math.ceil(Math.max(0,end-Date.now())/1000);$("clock").classList.toggle("pb",!!iv);$("ck").textContent=iv?mmss(l):t>=0&&t<14400?(t>=3600?Math.floor(t/3600)+":"+pad(Math.floor(t/60)%60)+":"+pad(t%60):mmss(t)):"0:00"};
setInterval(()=>{if(!document.hidden&&now()==="go")clockNow()},1000);
const mini=on=>{$("rest").hidden=on;document.body.classList.toggle("resting",!on);clockNow();if(on)nxf.stop();else if(iv||end)drawNext()};
const drawNext=()=>{const p=planOf(cur),S=sess(cur,p),L=LIST[p],it=focus(L,S);if(!it)return;const i=nextSet(it,S),neu=did(it,S)===0,l=lastW(p,it.id),w=it.wf&&(S.w[it.id]||(l&&l.w[it.id]));
 $("rt").textContent=neu?"עכשיו תרגיל חדש":it.side?setLbl(it,i)+" מגיע":setLbl(it,i)+" מגיע";$("nxk").textContent=neu?"התרגיל הבא":"ממשיכים עם";$("nxt").textContent=EX[it.id].he;$("nxs").innerHTML=[w?`<bdi>${esc(w)}</bdi> ק״ג`:"",it.p==="s"?num(it.rx.replace(/^\d+ × /,"").replace(" לכל צד",""))+" חזרות":""].filter(Boolean).join(", ");nxf.play(it.id)};
const dial=ms=>{const c=$("dial"),[g,w,h]=fit(c),k=Math.min(w,h)/390,p=span?ms/span:0;g.translate(w/2-195*k,h/2-195*k);g.scale(k,k);
 const a=g.createRadialGradient(195,195,20,195,195,190);a.addColorStop(0,"rgba(15,184,166,.30)");a.addColorStop(1,"rgba(15,184,166,0)");g.fillStyle=a;g.fillRect(0,0,390,390);
 for(let i=0;i<120;i++){const t=i*Math.PI/60-Math.PI/2,r=i%10?170:165;g.strokeStyle=i/120<p?"rgba(141,251,216,.9)":"rgba(255,255,255,.17)";g.lineWidth=i%10?1.200:2;g.beginPath();g.moveTo(195+r*Math.cos(t),195+r*Math.sin(t));g.lineTo(195+179*Math.cos(t),195+179*Math.sin(t));g.stroke()}
 g.fillStyle="rgba(4,18,23,.42)";g.strokeStyle="rgba(255,255,255,.13)";g.lineWidth=1;g.beginPath();g.arc(195,195,126,0,7);g.fill();g.stroke();
 let s=7;const rnd=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<40;i++){const t=rnd()*6.283+(calm.matches?0:performance.now()/26000*(i%2?1:-1)),r=60+rnd()*62;g.fillStyle=`rgba(191,255,240,${.15+rnd()*.45})`;g.beginPath();g.arc(195+r*Math.cos(t),195+r*Math.sin(t),.6+rnd()*1.700,0,7);g.fill()}
 ring(g,195,195,147,22,p,"#0a8f9c","#a4ffe4")};
let pt=0;const paint=()=>{clearTimeout(pt);if($("rest").hidden||!iv)return;dial(Math.max(0,end-Date.now()));pt=setTimeout(()=>requestAnimationFrame(paint),calm.matches?500:50)};
const tick=()=>{const ms=Math.max(0,end-Date.now()),l=Math.ceil(ms/1000);$("tv").textContent=mmss(l);
 if(!l&&iv){clearInterval(iv);iv=0;$("tl").textContent="המנוחה נגמרה";$("stop").textContent="לסט הבא";$("more").hidden=true;dial(0);awake(false);$("say").textContent="המנוחה נגמרה";try{navigator.vibrate&&navigator.vibrate(300)}catch(e){}clockNow();shut=setTimeout(stop,6000)}};
const start=s=>{clearTimeout(shut);span=s*1000;end=Date.now()+span;clearInterval(iv);iv=setInterval(tick,250);$("tl").textContent="מנוחה";$("stop").textContent="אני מוכן";$("more").hidden=false;$("of").innerHTML=`מתוך <bdi>${mmss(s)}</bdi>`;mini(false);awake(true);tick();paint()};
const stop=()=>{clearTimeout(shut);end=0;span=0;clearInterval(iv);iv=0;$("tv").textContent="0:00";mini(true);awake(false);clockNow()};
$("more").onclick=()=>{end+=15000;span+=15000;$("of").innerHTML=`מתוך <bdi>${mmss(span/1000)}</bdi>`;tick()};
$("stop").onclick=stop;$("mini").onclick=()=>mini(true);
$("clock").onclick=()=>{if(iv){mini(false);paint()}else{const p=planOf(cur),it=focus(LIST[p],sess(cur,p));if(it)start(it.rest||60)}};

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
let rz=0;addEventListener("resize",()=>{clearTimeout(rz);rz=setTimeout(()=>{if(now()!=="go"||document.activeElement.id!=="w")refresh()},150)});
addEventListener("storage",e=>{if(e.key&&e.key.startsWith(P)){load();refresh()}});
// An app left open overnight has to move on to the new day
document.addEventListener("visibilitychange",()=>{if(document.hidden)return;const n=ds(new Date());if(n!==today){const w=cur===today;today=n;if(w){cur=n;pick=null;view=pd(n);view.setDate(1);if(now()==="go"){to("home");return}}route()}else if(iv){tick();paint()}});
route();
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
// An app resumed from the background never reloads by itself, so look for a new version then and switch when idle
if("serviceWorker" in navigator){const sw=navigator.serviceWorker,had=!!sw.controller;let reg,due=false;
 const swap=()=>{if(due&&!iv&&document.activeElement.id!=="w"&&!$("tip").open)location.reload()};
 navigator.serviceWorker.ready.then(()=>setTimeout(store,1500));sw.addEventListener("controllerchange",()=>setTimeout(store,1500));
 sw.register("sw.js",{updateViaCache:"none"}).then(r=>reg=r).catch(()=>{});
 // once the worker is active it has dropped other versions' caches, so a missing cache means this page is the old one
 const check=async()=>{if(!await caches.has(P+V)){due=true;swap()}};
 sw.addEventListener("controllerchange",()=>{const c=sw.controller;if(had&&c)c.state==="activated"?check():c.addEventListener("statechange",check,{once:true})});
 document.addEventListener("visibilitychange",()=>{if(document.hidden)return;swap();reg&&reg.update().catch(()=>{})})}
}
