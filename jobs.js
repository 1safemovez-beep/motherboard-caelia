/* The Orchestrator on the page: give Caelia a job, watch each step in plain words, say yes or no, answer her.
   Also her delegation map, the Brain Module checklist, and what she kept from each file. Everything shown here comes from her brain.
   © 2026 Alicia Spears / Caelia Systems */
(function(){
  "use strict";
  const $j=(id)=>document.getElementById(id); let J=null, open="", t=null, busy=false, typing={};
  const old=(r)=>/NOT_FOUND|HTTP 404/i.test(r.note||r.error||"")?"Her side still needs its update.":r.note||"This couldn't be loaded just now.";
  const api=async(path,body)=>{ const r=await BrainAPI.request("/caelia"+path,body,body===undefined?"GET":"POST"); if(!r.ok) throw new Error(old(r)); return r; };
  const card=(id,title,html)=>{ const c=document.createElement("div"); c.className="card"; c.id=id; c.innerHTML=`<h4>${title}</h4>${html}`; return c; };
  const small=(x,color)=>`<small style="display:block;color:var(--${color||"dim"});overflow-wrap:anywhere;white-space:pre-wrap">${esc(x)}</small>`;
  const COLOR={Done:"ok","Needs your yes":"warn","Has a question for you":"warn","Could not do it":"warn","Ready. The last part is yours":"cyan"};
  const TOP={working:"Working on it",waiting:"Waiting its turn","needs you":"Needs you",paused:"Paused","ready for you":"Ready for you",done:"Done",stopped:"Stopped"};
  const made=(f)=>`<button class="btn sm ghost" type="button" data-made="${esc(f.id)}" style="margin:6px 6px 0 0;max-width:100%;overflow-wrap:anywhere;white-space:normal">Open ${esc(f.name)}</button>`;
  document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-made]"); if(!b) return; b.disabled=true; api("/made/"+encodeURIComponent(b.dataset.made)).then(r=>{ const f=r.file, raw=atob(f.data), u=new Uint8Array(raw.length); for(let i=0;i<raw.length;i++) u[i]=raw.charCodeAt(i); const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([u],{type:f.mime})); a.download=f.name; document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),60000); }).catch(x=>toast(x.message)).finally(()=>{ b.disabled=false; }); });
  function step(j,s){
    const by=s.by?(s.by===s.name?s.by:s.by+" did it as "+s.name):s.name;
    return `<div style="border-left:2px solid var(--${COLOR[s.words]||"dim"});padding:2px 0 2px 10px;margin:8px 0"><div style="overflow-wrap:anywhere">${s.n}. ${esc(s.say)}</div><b style="font-size:12px;color:var(--${COLOR[s.words]||"dim"})">${esc(s.words)}</b>${small(by+(s.level?" · practice level "+s.level:"")+(s.used&&s.used.length?" · really used: "+[...new Set(s.used)].join(", ").replace(/_/g," "):""))}
      ${s.mind?small("AI: "+[...new Set(s.minds||[s.mind])].join(", then ")):""}${(s.files||[]).map(made).join("")}${s.question?small(s.question,"cyan"):""}${s.why?small(s.why):""}${s.how?small("What she learned: "+s.how):""}${s.better?small("Next time she will try: "+s.better,"cyan"):""}${s.result?`<details><summary style="font-size:12px">What came back</summary><p style="font-size:12.5px;white-space:pre-wrap;overflow-wrap:anywhere;margin:6px 0">${esc(s.result)}</p>${(s.sources||[]).map(x=>/^https?:/.test(x.url)?`<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer" style="display:block;font-size:12px;color:var(--cyan);overflow-wrap:anywhere">${esc(x.title)}</a>`:"").join("")}</details>`:""}</div>`;
  }
  function job(j){
    const s=j.steps.find(x=>["yes","answer","failed"].includes(x.status)), q=j.question||(s&&s.status==="answer"), help=s&&s.status==="failed", going=["working","waiting"].includes(j.status), b=(what,label,ghost)=>`<button class="btn sm${ghost?" ghost":""}" data-jdo="${what}">${label}</button>`;
    const now=j.steps.find(x=>["working","again","other"].includes(x.status)), done=j.steps.filter(x=>["done","yours","skipped"].includes(x.status)).length;
    return `<div class="cs-box" style="margin-top:8px" data-job="${esc(j.id)}"><b style="overflow-wrap:anywhere">${esc(j.understood||j.task)}</b><div style="font-size:12.5px;color:var(--${j.status==="done"?"ok":["needs you","paused"].includes(j.status)?"warn":"cyan"})">${TOP[j.status]||esc(j.status)}${j.steps.length?" · "+done+" of "+j.steps.length+" steps":""}</div>
      ${now?small("Now: "+now.say):""}${j.why?small(j.why):""}${j.question?small(j.question,"cyan"):""}${s&&s.status==="yes"?small("Can I do this? "+s.say,"cyan"):""}${s&&s.status==="answer"?small(s.question,"cyan"):""}
      ${q||help?`<input class="tinput" data-jsay maxlength="1000" placeholder="${help?"Tell her what she needs":"Your answer"}" aria-label="${help?"Tell her what she needs":"Your answer"}" style="margin-top:8px">`:""}
      <div class="rowflex" style="flex-wrap:wrap;margin-top:8px">${s&&s.status==="yes"?b("yes","Yes, do it")+b("no","No",1):""}${q||help?b("answer","Tell her"):""}${s&&s.status==="failed"?b("again","Try again")+b("skip","Skip that step",1):""}${!s&&!j.question&&["needs you","paused"].includes(j.status)?b("again","Carry on"):""}${["done","ready for you","stopped"].includes(j.status)?"":b("stop","Stop",1)}</div>
      ${j.report?`<p style="font-size:13px;white-space:pre-wrap;overflow-wrap:anywhere;margin:8px 0 0">${esc(j.report)}</p>${j.rated?small(j.rated==="good"?"You said: good":"You said: "+j.rated):`<div class="rowflex" style="flex-wrap:wrap;margin-top:8px">${b("good","Good job")}<input class="tinput" data-jbetter maxlength="300" placeholder="What could be better?" aria-label="What could be better?" style="flex:1;min-width:140px">${b("better","Tell her",1)}</div>`}`:""}
      <details data-jopen ${open===j.id||going?"open":""}><summary style="font-size:12.5px;margin-top:6px">Steps and log</summary>${j.planMind?small("Planned by: "+j.planMind+(j.reportMind?" · Report by: "+j.reportMind:"")):""}${j.steps.map(x=>step(j,x)).join("")}<div style="margin-top:6px">${j.log.slice(-15).map(l=>small(new Date(l.ts).toLocaleTimeString([],{hour:"numeric",minute:"2-digit"})+"  "+l.text)).join("")}</div></details></div>`;
  }
  function paint(){
    const box=$j("jbList"); if(!box) return; const a=document.activeElement; const again=()=>{ clearTimeout(t); if(J.jobs.some(j=>["working","waiting"].includes(j.status))) t=setTimeout(()=>load().catch(again),4000); }; again(); if(a&&box.contains(a)&&a.value) return;
    const kept={}; box.querySelectorAll("[data-job] input").forEach(i=>{ if(i.value) kept[i.closest("[data-job]").dataset.job+(i.dataset.jbetter!==undefined?"b":"s")]=i.value; }); // words typed but not sent are kept
    const L=J.jobs, over=j=>["done","stopped"].includes(j.status), newest=L.find(j=>j.status==="done"), now=L.filter(j=>!over(j)||j===newest), past=L.filter(j=>over(j)&&j!==newest);
    box.innerHTML=(now.map(job).join("")||`<p class="note">No job is going.</p>`)+(past.length?`<details style="margin-top:10px"><summary style="font-size:12.5px">Finished (${past.length})</summary>${past.map(job).join("")}</details>`:"");
    box.querySelectorAll("[data-job] input").forEach(i=>{ const v=kept[i.closest("[data-job]").dataset.job+(i.dataset.jbetter!==undefined?"b":"s")]; if(v) i.value=v; });
  }
  async function load(){ if(!$j("jbList")||!BrainAPI.pass) return; J=await api("/jobs"); paint(); }
  const run=async(f)=>{ if(busy) return toast("One moment, still working on the last tap."); busy=true; const n=$j("jbNote"); try{ if(n) n.textContent=""; await f(); }catch(e){ if(n) n.textContent=e.message; else toast(e.message); } busy=false; };
  function tasks(B){
    const c=card("jbCard","Give Caelia a job",`<textarea class="tinput" id="jbNew" rows="2" maxlength="2000" placeholder="What do you want done?" aria-label="What do you want done?"></textarea><button class="btn" id="jbGo" type="button" style="margin-top:8px">Start</button><p class="note" style="margin-top:8px">She works out the steps, picks who does each one, and asks you before anything is sent, paid, posted or deleted.</p><p id="jbNote" role="status" style="font-size:13px;color:var(--warn);margin:6px 0 0"></p><div id="jbList"></div>`); B.prepend(c);
    $j("jbGo").onclick=()=>run(async()=>{ const v=$j("jbNew").value.trim(); if(!v) return void($j("jbNote").textContent="Say what you want done."); await api("/jobs",{task:v}); $j("jbNew").value=""; await load(); });
    c.addEventListener("click",e=>{ const b=e.target.closest("[data-jdo]"); if(!b) return; const box=b.closest("[data-job]"), i=box.querySelector(b.dataset.jdo==="better"?"[data-jbetter]":"[data-jsay]"), words=i?i.value.trim():undefined; if(["answer","better"].includes(b.dataset.jdo)&&!words) return void($j("jbNote").textContent="Type your answer first."); run(async()=>{ await api("/jobs/"+encodeURIComponent(box.dataset.job)+"/"+b.dataset.jdo,{words}); if(i) i.value=""; await load(); }); });
    c.addEventListener("toggle",e=>{ if(e.target.matches&&e.target.matches("[data-jopen]")) open=e.target.open?e.target.closest("[data-job]").dataset.job:""; },true); run(load);
  }
  const ST={connected:["CONNECTED","ok"],here:["CAELIA","ok"],"not connected":["NOT CONNECTED","dim"],"ready, never used":["READY, NEVER USED","cyan"],"not working":["NOT WORKING","warn"],"waiting for Alicia":["WAITING FOR YOU","warn"]};
  function agents(B){
    const c=card("agMap","Who Caelia hands work to",`<div id="agList"><p class="note">Loading…</p></div>`); B.prepend(c);
    const go=()=>run(async()=>{ const r=await api("/jobs"), e=$j("agList"); if(!e) return; const row=a=>`<div class="listitem"><div class="lt"><b>${esc(a.name)}</b><div class="ls" style="white-space:normal">${esc(a.takes)}${a.reportsTo&&!["caelia","alicia"].includes(a.reportsTo)?" · under "+esc(a.reportsTo):""}${/yes, every time/.test(a.may)?" · only with your yes":""}${a.ai?" · AI: "+esc(a.ai):""}</div>${(a.practice||[]).map(p=>`<div class="ls" style="white-space:normal;color:var(--cyan)">Caelia practiced: ${esc(p.kind)} · ${p.times} time${p.times===1?"":"s"} · level ${p.level}</div>`).join("")}${a.state==="waiting for Alicia"?`<div class="ls" style="white-space:normal">${esc(a.note)}</div><div class="rowflex" style="margin-top:6px"><button class="btn sm" data-ag="yes" data-id="${esc(a.id)}">Yes, add</button><button class="btn sm ghost" data-ag="no" data-id="${esc(a.id)}">No</button></div>`:""}</div><b style="font-size:10.5px;text-align:right;color:var(--${ST[a.state][1]})">${ST[a.state][0]}</b></div>`;
      e.innerHTML=`<p class="note" style="margin:0 0 8px">Caelia does the first job of every kind herself, then teaches it and hands it on. Until someone is connected, she keeps doing it. “Connected” only shows after they gave back a real result.</p>`+r.agents.map(row).join(""); }).catch(()=>{});
    c.addEventListener("click",e=>{ const b=e.target.closest("[data-ag]"); if(b) run(async()=>{ await api("/agents/"+b.dataset.id+"/"+b.dataset.ag,{}); }).then(go); }); go();
  }
  const MS={working:["WORKING","ok"],partly:["PARTLY","cyan"],built:["BUILT, NOT PROVEN","cyan"],missing:["MISSING","warn"]};
  function map(B){
    const c=card("bmMap","Your Brain Module",`<div id="bmList"><p class="note">Loading…</p></div>`); B.prepend(c);
    run(async()=>{ const r=await api("/map"), e=$j("bmList"); if(e) e.innerHTML=r.map.map(l=>`<details ${l.layer==="Brain Core"?"open":""} style="margin-top:6px"><summary><b>${esc(l.layer)}</b> <span style="font-size:12px;color:var(--dim)">${l.parts.filter(p=>p.state==="working").length} of ${l.parts.length} working</span></summary>${l.parts.map(p=>`<div class="listitem"><div class="lt"><b>${esc(p.name)}</b>${p.note?`<div class="ls" style="white-space:normal">${esc(p.note)}</div>`:""}</div><b style="font-size:10.5px;text-align:right;color:var(--${MS[p.state][1]})">${MS[p.state][0]}</b></div>`).join("")}</details>`).join(""); });
  }
  let ft=null;
  function files(B){
    const c=card("flKept","What she kept",`<div id="flList"><p class="note">Loading…</p></div>`); B.append(c); let n=0;
    const go=()=>run(async()=>{ const r=await api("/files"), e=$j("flList"); if(!e) return; e.innerHTML=((r.made||[]).length?`<b style="font-size:13px">Files she made</b><div>${r.made.map(made).join("")}</div>`:"")+(r.files.map(f=>`<div class="cs-box" style="margin-top:8px"><b style="overflow-wrap:anywhere">${esc(f.title)}</b>${small(f.status==="done"?f.about||"Read":f.status==="reading"?"Reading it now":"Waiting: "+(f.why||""),f.status==="done"?"dim":"cyan")}${(f.points||[]).length?`<ul style="margin:6px 0 0;padding-left:18px;font-size:12.5px;line-height:1.5">${f.points.map(p=>`<li style="overflow-wrap:anywhere">${esc(p.text)}${p.unsure?" <i>(not sure)</i>":""}</li>`).join("")}</ul>`:f.status==="done"?small("Nothing new in it."):""}</div>`).join("")||`<p class="note">Nothing yet.</p>`)+`<button class="btn sm ghost" id="flRest" type="button" style="margin-top:10px">Work through files from before</button>`;
      $j("flRest").onclick=()=>run(async()=>{ const x=await api("/files/rest",{}); toast(x.started?x.started+" to go through.":"Nothing left from before."); n=0; ft=setTimeout(go,3000); }); clearTimeout(ft); if(n++<60) ft=setTimeout(go,r.files.some(f=>f.status==="reading")?3000:9000); }); go();
  }
  /* Called each time a page of the side drawer opens. */
  /* One tap from Agents or Automations: it becomes a real job, and the page shows it working. */
  window.giveJob=async(task,icon,said)=>{ if(!BrainAPI.pass) return toast("Sign in first."); try{ await api("/jobs",{task}); logActivity(icon,said); openView("tasks"); toast("Caelia has it. Watch it here."); }catch(x){ toast(x.message); } };
  /* Are the apps up? Checked when this opens or when Alicia taps, and every check is kept so the graph is real. */
  function apps(){
    const box=$j("appUp"); if(!box) return; if(!BrainAPI.pass){ box.innerHTML=`<p class="sysnote">Sign in to see your apps.</p>`; return; }
    box.innerHTML=`<h4>Are they up?</h4><p class="sysnote" role="status">Checking…</p>`;
    api("/apps/check",{}).then(r=>{ const e=$j("appUp"); if(!e) return; e.innerHTML=`<h4>Are they up?</h4>`+(r.apps.map(a=>{ const h=(a.history||[]).slice(-24); return `<div class="sysbox" style="margin-bottom:8px"><div class="rowflex" style="justify-content:space-between"><b style="font-size:13px;overflow-wrap:anywhere">${esc(a.app)}</b><span class="pill" style="color:var(--${a.up?"ok":"warn"});border:1px solid currentColor">${a.up?"UP":"NOT UP"}</span></div>${small(a.up?(a.ms/1000).toFixed(1)+" seconds to answer"+(a.title?" · "+a.title:""):a.why||"did not answer")}${h.length>1?spark(h.map(x=>x.up?x.ms:0),a.up?"#34e0a1":"#ffcf5c",a.app+", speed of the last "+h.length+" checks"):small("The line starts after the next check.")}</div>`; }).join("")||small(r.note||"No app on the list has a web address yet."))+`<button class="btn sm ghost" type="button" id="appAgain">Check again</button>`+small("Up and speed only. Sales and visits need each app to send them."); $j("appAgain").onclick=apps; }).catch(x=>{ const e=$j("appUp"); if(e) e.innerHTML=`<h4>Are they up?</h4>${small(x.message,"warn")}`; });
  }
  window.viewExtras=function(v){
    if(v==="apps"||v==="analytics") apps();
    clearTimeout(t); clearTimeout(ft); const f={tasks,agents,plugins:map,files}[v], B=document.getElementById("drawerBody"); if(!f||!B||!BrainAPI.pass) return; busy=false; f(B);
  };
  addEventListener("caelia-signed-out",()=>{ J=null; clearTimeout(t); clearTimeout(ft); for(const id of ["jbCard","agMap","bmMap","flKept"]){ const e=$j(id); if(e) e.remove(); } });
})();
