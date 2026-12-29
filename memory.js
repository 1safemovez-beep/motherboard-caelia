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

  function waitingRow(i){
    const d=row(i.text,[i.container,"from "+i.from,i.reason,i.why&&"her reason: "+i.why].filter(Boolean).join(" · "));
    if(i.core) d.append(btn("Approve",()=>act(i.id,"approve",null,"Approved. She follows this from now on.")),btn("Reject",()=>act(i.id,"reject",null,"Rejected.")));
    else if(i.choose) d.append(btn("Keep the newer",()=>act(i.id,"answer",{keep:"new"},"Kept the newer one.")),btn("Keep the older",()=>act(i.id,"answer",{keep:"old"},"Kept the older one.")));
    else if(i.type==="question"){ const a=el("input",undefined,"tinput"); a.placeholder="Your answer"; a.setAttribute("aria-label","Your answer"); a.style.marginTop="6px";
      d.append(a,btn("Answer",()=>act(i.id,"answer",{answer:a.value},"Answer saved.")),btn("Not important",()=>act(i.id,"discard",null,"Set aside."))); }
    else { for(const c of ["People","Projects/Apps","Daily Log","Lessons","Questions"]) d.append(btn("Save in "+c,()=>act(i.id,"file",{container:c},"Saved in "+c+".")));
      d.append(btn("Not important",()=>act(i.id,"discard",null,"Set aside."))); }
    return d;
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
    sel.replaceChildren(...d.containers.map(c=>{ const o=el("option",c.name+" ("+c.count+(c.waiting?", "+c.waiting+" waiting":"")+")"); o.value=c.name; return o; }));
    if(keep) sel.value=keep; if(!$m("mmDay").value) $m("mmDay").value=d.today;
    const w=(await api("/items?status=waiting")).items; $m("mmCount").textContent=w.length?w.length+" waiting":"";
    fill("mmWaiting",w,waitingRow,"Nothing is waiting for you."); $m("mmIn").hidden=false;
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
        <p class="note" style="margin-top:4px">Keep what matters, set aside what doesn't. Nothing that changes how she behaves is used until you approve it.</p><p class="note" id="mmNote" role="status">Loading…</p>
        <div id="mmIn" hidden>`
        +sub("Waiting for you",`<div id="mmWaiting"></div>`)
        +sub("Give her a note",`<textarea class="tinput" id="mmText" rows="3" aria-label="Note for Caelia"></textarea><button class="btn sm" id="mmAdd" type="button" style="margin-top:6px">Save note</button>`)
        +sub("Find something",`<div class="rowflex"><input class="tinput" id="mmQ" aria-label="Words to look for" placeholder="Words to look for"><button class="btn sm" id="mmFind" type="button">Search</button></div><div id="mmFound"></div>`)
        +sub("Daily log",`<div class="rowflex"><input class="tinput" id="mmDay" type="date" aria-label="Day"><button class="btn sm ghost" id="mmSave" type="button">Download</button></div><div id="mmLog"></div>`)
        +sub("Everything she has saved",`<select class="tinput" id="mmBox" aria-label="Container"></select><div id="mmItems" style="max-height:320px;overflow:auto"></div>`)
        +`<div class="cs-box" id="mmOld" style="margin-top:10px" hidden><h5>Older notes only on this device</h5><div id="mmOldList"></div></div></div>`;
      $m("mmAdd").onclick=()=>run(async()=>{ const t=$m("mmText").value.trim(); if(!t) return say("Type the note first."); const r=await api("/notes",{text:t}); $m("mmText").value=""; await load(); say("Saved. "+r.filed.length+" filed, "+r.waiting.length+" waiting, "+r.discarded.length+" set aside."); loadNums(); });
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
