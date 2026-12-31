/* Caelia's memory, inside Hidden Admin. Uses the same sign-in as the rest of Hidden Admin; the backend refuses anyone else.
   © 2026 Alicia Spears / Caelia Systems */
(function(){
  "use strict";
  let box=null, busy=false;
  const $m=(id)=>document.getElementById(id);
  const el=(tag,text,cls)=>{ const e=document.createElement(tag); if(text!==undefined) e.textContent=text; if(cls) e.className=cls; return e; };
  const say=(t)=>{ const e=$m("mmNote"); if(e) e.textContent=t||""; };
  const btn=(label,fn)=>{ const b=el("button",label,"btn sm ghost"); b.type="button"; b.style.margin="6px 6px 0 0"; b.onclick=fn; return b; };
  function row(text,small){ const d=el("div",undefined,"cs-ev"); d.style.overflowWrap="anywhere"; d.append(el("div",text)); if(small){ const s=el("small",small); s.style.cssText="display:block;color:var(--dim)"; d.append(s); } return d; }
  function fill(id,list,make,none){ const e=$m(id); if(e) e.replaceChildren(...(list.length?list.map(make):[el("p",none||"Nothing here.","note")])); }

  async function api(path,body){
    const pass=BrainAPI.pass; if(!pass) throw new Error("Please sign in again.");
    const r=await BrainAPI.request("/caelia/memory"+path,body,body===undefined?"GET":"POST");
    if(BrainAPI.pass!==pass||!box||box.hidden) throw null; // signed out or closed while waiting: show nothing
    if(r.ok) return r;
    if(/UNAUTHORIZED/i.test(r.note||"")){ BrainAPI.logout(); toast("Please sign in again"); throw null; }
    throw new Error(/NOT_FOUND|HTTP 404/i.test(r.note||"")?"Her memory can't open here until the backend update is live.":(r.note||r.error||"Something went wrong."));
  }
  async function run(work){ if(busy) return; busy=true; try{ await work(); }catch(e){ if(e) say(e.message); } busy=false; }
  const act=(id,what,body,done)=>run(async()=>{ await api("/items/"+encodeURIComponent(id)+"/"+what,body||{}); await load(); say(done); loadNums(); });

  /* Caelia sorts her own memory. Here Alicia sees how it stands, answers one plain question at a time, or ticks many. */
  let M=null, at=0, poll=null; const total=(c)=>c.forAlicia+c.forCaelia, s1=(n,w)=>n+" "+w+(n===1?"":"s");
  const settle=(b,done)=>run(async()=>{ const r=await api("/mind/settle",b); await load(); say(b.ids?r.done+" done. "+total(r.before)+" waiting before, "+total(r.after)+" now."+(r.left.length?" "+r.left.length+" need your own words.":""):done); loadNums(); });
  function one(){
    const L=M.doubts, e=$m("mmOne"); if(!L.length) return e.replaceChildren(el("p","Nothing needs you right now.","note")); at=at%L.length; const d=L[at], c=el("div",undefined,"cs-ev"); c.style.overflowWrap="anywhere";
    const q=el("div",d.ask); q.style.cssText="font-size:15px;font-weight:700;line-height:1.4"; c.append(q);
    const more=[d.kind==="rule"?"This would change how she behaves.":"", d.guess?(d.kind==="rule"?"What she thinks: ":"Her best guess: ")+d.guess:"", d.kind==="disagree"?"Newer: "+d.new+"  |  Older: "+d.old:"", d.why?"Why she asks: "+d.why:""].filter(Boolean);
    for(const m of more){ const s=el("small",m); s.style.cssText="display:block;color:var(--dim);margin-top:4px"; c.append(s); }
    const yes=d.kind==="disagree"?"Keep the newer":"Yes", no=d.kind==="disagree"?"Keep the older":"No"; if(d.kind!=="doubt"||d.guess) c.append(btn(yes,()=>settle({id:d.id,what:"yes"},"Done.")));
    c.append(btn(no,()=>settle({id:d.id,what:"no"},"Done."))); if(L.length>1) c.append(btn("Skip",()=>{ at++; one(); }));
    if(d.kind!=="rule"){ const a=el("input",undefined,"tinput"); a.placeholder="Or tell her in your own words"; a.setAttribute("aria-label","Your answer"); a.style.marginTop="8px"; c.append(a,btn("Tell her",()=>settle({id:d.id,what:"say",words:a.value},"She has it and will file it herself."))); }
    const n=el("small",(at+1)+" of "+L.length); n.style.cssText="display:block;color:var(--dim);margin-top:8px"; c.append(n); e.replaceChildren(c);
  }
  function many(id,title,L,label,yes,no){ // tick some or all, then one tap for the lot
    const e=$m(id); if(!L.length) return e.replaceChildren(); const x=el("details"); x.open=!!(e.firstChild&&e.firstChild.open); x.append(el("summary",title+" ("+L.length+")")); const box=el("div"); box.style.cssText="max-height:320px;overflow:auto"; const marks=[];
    for(const i of L){ const r=el("label",undefined,"cs-ev"); r.style.cssText="display:flex;gap:10px;align-items:flex-start;overflow-wrap:anywhere"; const k=el("input"); k.type="checkbox"; k.value=i.id; k.style.cssText="width:20px;height:20px;flex:none"; marks.push(k); const d=el("div",label(i)); const s=el("small",[i.container,i.guess&&"her guess: "+i.guess,i.why].filter(Boolean).join(" · ")); s.style.cssText="display:block;color:var(--dim)"; d.append(s); r.append(k,d); box.append(r); }
    const go=(what)=>{ const ids=marks.filter(k=>k.checked).map(k=>k.value); if(!ids.length) return say("Tick some first."); settle({ids,what}); }; const all=btn("Tick all",()=>{ const on=marks.some(k=>!k.checked); marks.forEach(k=>{ k.checked=on; }); all.textContent=on?"Untick all":"Tick all"; });
    x.append(all,btn(yes,()=>go("yes")),btn(no,()=>go("no")),box); e.replaceChildren(x);
  }
  function mind(){
    const c=M.counts, r=M.run, e=$m("mmHow"); $m("mmCount").textContent=c.forAlicia?c.forAlicia+" for you":""; const p=[];
    if(M.running) p.push(el("p","Caelia is working through her memory. "+(r&&r.left!==undefined?r.left:c.forCaelia)+" left."));
    else if(c.forCaelia) p.push(el("p",s1(c.forCaelia,"thing")+" for Caelia to sort. She does some each time you two talk, or she can do them all now."),btn("Let Caelia sort them now",()=>run(async()=>{ await api("/mind/start",{}); await load(); })));
    else p.push(el("p","Caelia has sorted everything."));
    if(r&&r.after){ const d=r.did, b=el("div",undefined,"cs-ev"); const t=el("div","Last round: "+total(r.before)+" waiting before, "+total(r.after)+" after"); t.style.fontWeight="700"; const w=[[d.answered,"answered by her"],[d.filed,"filed as main points"],[d.unsure,"kept, but unsure"],[d.repeat,"repeats folded together"],[d.dropped,"not worth keeping"],[d.asked,"left for you"]].filter(y=>y[0]).map(y=>y[0]+" "+y[1]).join(", "); const s=el("small",(w||"nothing changed")+(r.stopped?". Stopped early: "+r.stopped:"")); s.style.cssText="display:block;color:var(--dim)"; b.append(t,s); if(M.canUndo) b.append(btn("Undo that round",()=>run(async()=>{ const u=await api("/mind/undo",{}); await load(); say(u.undone+" put back the way they were."); loadNums(); }))); p.push(b); }
    e.replaceChildren(...p); one(); many("mmMany","See all of them at once",M.doubts.length>1?M.doubts:[],i=>i.ask,"Yes to ticked","No to ticked"); many("mmUnsure","What she kept but was unsure about",M.unsure,i=>i.text,"Right","Not right");
    clearTimeout(poll); if(M.running) poll=setTimeout(()=>{ if(box&&!box.hidden) run(load); },4000);
  }
  async function showLog(){
    const d=await api("/log?date="+encodeURIComponent($m("mmDay").value)), out=$m("mmLog");
    out.replaceChildren(el("p",d.rawNotes+" raw notes saved this day","note"));
    const part=(title,list,make)=>{ const x=el("details"); x.append(el("summary",title+" ("+list.length+")")); (list.length?list.map(make):[el("p","Nothing here.","note")]).forEach(n=>x.append(n)); out.append(x); };
    part("Learned",d.learned,e=>row(e.text,"from "+e.by+(e.ownIdea?" · her own choice":"")+(e.why?" · her reason: "+e.why:"")));
    part("Saved",d.filed,e=>row(e.text,e.container));
    part("Not important",d.discarded,e=>{ const r=row(e.text,"why: "+e.reason+" · decided by "+e.decidedBy);
      if(e.itemId&&e.reason!=="already saved"&&String(e.itemId).startsWith("dis_")) r.append(btn("This was important",()=>act(e.itemId,"restore",null,"Brought back. It is waiting for you to sort it."))); return r; });
    part("Settled or moved",d.decided,e=>row(e.text,e.event));
  }
  async function showBox(){ const d=await api("/items?container="+encodeURIComponent($m("mmBox").value));
    fill("mmItems",d.items,i=>row(i.text,[i.type==="guess"?"her guess":i.type==="cause"?"the why":i.type,i.project,i.person,i.status,i.reason,i.answer&&"answer: "+i.answer].filter(Boolean).join(" · "))); }
  async function load(){
    const d=await api(""), sel=$m("mmBox"), keep=sel.value;
    sel.replaceChildren(...d.containers.map(c=>{ const o=el("option",c.name+" ("+c.count+(c.waiting?", "+c.waiting+" for you":"")+")"); o.value=c.name; return o; }));
    if(keep) sel.value=keep; if(!$m("mmDay").value) $m("mmDay").value=d.today;
    M=await api("/mind"); mind(); $m("mmIn").hidden=false;
    await showLog(); await showBox();
  }
  /* Notes typed into the old Memory page stayed on this device. Nothing is removed; each goes to Caelia only when Alicia taps. */
  function oldNotes(){
    const l=(state.facts||[]).filter(f=>f.id!==1&&!f.sent), e=$m("mmOld"); e.hidden=!l.length;
    fill("mmOldList",l,f=>{ const r=row(f.text,new Date(f.ts).toLocaleDateString()); r.append(btn("Send to Caelia",()=>run(async()=>{ await api("/notes",{text:f.text}); f.sent=true; save(); oldNotes(); await load(); say("Caelia has it."); }))); return r; });
  }
  const sub=(title,inner)=>`<div class="cs-box" style="margin-top:10px"><h5>${title}</h5>${inner}</div>`;
  window.openMemoryCard=function(card){
    box=card; box.hidden=false;
    if(!$m("mmIn")){
      box.innerHTML=`<div class="rowflex"><h4 style="margin:0">🧠 Caelia's Memory</h4><span class="note" id="mmCount" style="margin:0 0 0 auto"></span></div>
        <p class="note" style="margin-top:4px">She sorts her own memory. If she is unsure she keeps the main point and lists it below. Nothing that changes how she behaves is used until you say yes, here or while you talk with her.</p><p class="note" id="mmNote" role="status">Loading…</p>
        <div id="mmIn" hidden>`
        +`<div id="mmHow"></div>`+sub("Only you can settle",`<div id="mmOne"></div><div id="mmMany" style="margin-top:8px"></div>`)+`<div id="mmUnsure" style="margin-top:10px"></div>`
        +sub("Give her a note",`<textarea class="tinput" id="mmText" rows="3" aria-label="Note for Caelia"></textarea><button class="btn sm" id="mmAdd" type="button" style="margin-top:6px">Save note</button>`)
        +sub("Find something",`<div class="rowflex"><input class="tinput" id="mmQ" aria-label="Words to look for" placeholder="Words to look for"><button class="btn sm" id="mmFind" type="button">Search</button></div><div id="mmFound"></div>`)
        +sub("Daily log",`<div class="rowflex"><input class="tinput" id="mmDay" type="date" aria-label="Day"><button class="btn sm ghost" id="mmSave" type="button">Download</button></div><div id="mmLog"></div>`)
        +sub("Everything she has saved",`<select class="tinput" id="mmBox" aria-label="Container"></select><div id="mmItems" style="max-height:320px;overflow:auto"></div>`)
        +`<div class="cs-box" id="mmOld" style="margin-top:10px" hidden><h5>Older notes only on this device</h5><div id="mmOldList"></div></div></div>`;
      $m("mmAdd").onclick=()=>run(async()=>{ const t=$m("mmText").value.trim(); if(!t) return say("Type the note first."); const r=await api("/notes",{text:t}); $m("mmText").value=""; await load(); say("Saved. "+r.filed.length+" filed, "+r.waiting.length+" for Caelia to work out, "+r.discarded.length+" set aside."); loadNums(); });
      $m("mmFind").onclick=()=>run(async()=>{ const d=await api("/search?q="+encodeURIComponent($m("mmQ").value)); fill("mmFound",d.results,i=>row(i.text,i.day+" · "+i.container+(i.status==="waiting"?" · waiting":"")+(i.answer?" · answer: "+i.answer:""))); });
      $m("mmDay").onchange=()=>run(showLog); $m("mmBox").onchange=()=>run(showBox);
      $m("mmSave").onclick=()=>run(async()=>{ const d=await api("/log?format=text&date="+encodeURIComponent($m("mmDay").value)), a=el("a"), u=URL.createObjectURL(new Blob([d.text],{type:"text/plain"})); a.href=u; a.download="caelia-log-"+d.day+".txt"; a.click(); setTimeout(()=>URL.revokeObjectURL(u),2000); });
    }
    oldNotes(); run(async()=>{ await load(); say(""); });
  };
  /* The Memory circle: her memory has one home, so it opens Hidden Admin at that card (or asks for the sign-in first). */
  let wanted=false;
  const show=()=>{ wanted=false; setTimeout(()=>{ const c=$m("memCard"); if(c&&!c.hidden) c.scrollIntoView({block:"start"}); },60); };
  window.openMemory=async function(){ wanted=true; await $m("crystalBtn").onclick(); if($m("admin").classList.contains("open")) show(); };
  new MutationObserver(()=>{ if(wanted&&$m("admin").classList.contains("open")) show(); }).observe($m("admin"),{attributes:true,attributeFilter:["class"]});
  $m("gateCancel").addEventListener("click",()=>{ wanted=false; });
  addEventListener("caelia-signed-out",()=>{ if(box){ box.innerHTML=""; box.hidden=true; } });
})();
