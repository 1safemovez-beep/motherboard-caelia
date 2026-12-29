/* The Tasks circle: one list Alicia and Caelia share. Caelia says when she is done and what she did; Alicia checks it.
   © 2026 Alicia Spears / Caelia Systems */
(function(){
  "use strict";
  let L=[], B=null, busy=false, sure="", back="", t=null;
  const $t=(id)=>document.getElementById(id);
  const here=()=>B&&$t("tkBox")&&drawerView==="tasks"&&$("#drawer").classList.contains("open")&&BrainAPI.pass;
  const say=(x)=>{ const e=$t("tkNote"); if(e) e.textContent=x||""; };
  async function api(path,body){
    const pass=BrainAPI.pass, r=await BrainAPI.request("/caelia/tasks"+path,body,body===undefined?"GET":"POST");
    if(BrainAPI.pass!==pass||!here()) throw null;
    if(r.ok) return r;
    if(/UNAUTHORIZED/i.test(r.note||"")){ BrainAPI.logout(); toast("Please sign in again"); throw null; }
    throw new Error(r.note||"Something went wrong.");
  }
  async function run(work){ if(busy) return; busy=true; try{ await work(); }catch(e){ if(e) say(e.message); } busy=false; }
  const when=(d)=>d?new Date(d).toLocaleDateString():"";
  function item(x){
    const small=x.status==="review"?"Caelia says it's done "+when(x.doneAt):x.status==="checked"?"Checked off "+when(x.checkedAt):"Added by "+(x.addedBy==="Alicia"?"you":x.addedBy)+" "+when(x.addedAt);
    return `<div class="cs-box" style="margin-top:8px" data-tk="${esc(x.id)}"><div style="overflow-wrap:anywhere"><b>${esc(x.title)}</b></div><small style="color:var(--dim)">${esc(small)}</small>
      ${x.did?`<p style="font-size:12.5px;margin:6px 0 0;white-space:pre-wrap;overflow-wrap:anywhere">What she did: ${esc(x.did)}</p>`:""}${x.note?`<p style="font-size:12.5px;margin:6px 0 0">You sent it back: ${esc(x.note)}</p>`:""}
      ${back===x.id?`<label style="font-size:12.5px;display:block;margin-top:8px">What still needs doing?<input class="tinput" data-tkwhy maxlength="500" style="margin-top:4px"></label>`:""}
      <div class="rowflex" style="flex-wrap:wrap;margin-top:8px">${x.status==="review"?`<button class="btn sm" data-tkdo="check">Yes, it's done</button>`:""}${x.status!=="open"?`<button class="btn sm ghost" data-tkdo="back">${back===x.id?"Send it back":"Not done yet"}</button>`:`<button class="btn sm ghost" data-tkdo="check">I did it myself</button>`}<button class="btn sm ghost" data-tkdo="remove">${sure===x.id?"Tap again to remove":"Remove"}</button></div></div>`;
  }
  function paint(){
    if(!here()) return; const by=s=>L.filter(x=>x.status===s);
    [["review","tkReview","Nothing to check right now."],["open","tkOpen","Nothing on her list."],["checked","tkDone","Nothing checked off yet."]].forEach(([s,id,none])=>{ const l=by(s); $t(id+"N").textContent=l.length; $t(id).innerHTML=l.map(item).join("")||`<p class="note">${none}</p>`; });
    const old=(state.tasks||[]).filter(x=>x.status!=="complete"&&!x.given&&x.id!==1&&x.id!==2), o=$t("tkOld"); o.hidden=!old.length;
    $t("tkOldList").innerHTML=old.map(x=>`<div class="listitem"><div class="lt">${esc(x.title)}</div><button class="btn sm" data-tkgive="${esc(x.id)}">Give to Caelia</button></div>`).join("");
  }
  async function load(){ L=(await api("")).tasks; paint(); }
  const poll=()=>{ clearTimeout(t); t=setTimeout(async()=>{ if(!here()) return; if(!busy&&!back&&!document.hidden) try{ await load(); }catch(e){} poll(); },15000); };
  window.vTasks=function(el){
    B=el; sure=""; back="";
    if(!BrainAPI.pass){ B.innerHTML=`<div class="card"><h4>Tasks</h4><p style="font-size:13px;color:var(--dim)">Sign in with the triangle under Caelia to see them.</p></div>`; return; }
    B.innerHTML=`<div id="tkBox"><p id="tkNote" role="status" style="font-size:13px;margin:0 0 10px">Loading…</p>
      <div class="card"><h4>Give Caelia a task</h4><div class="rowflex"><input class="tinput" id="tkNew" maxlength="300" placeholder="What needs doing?" aria-label="What needs doing?"><button class="btn" id="tkAdd" type="button">Add</button></div><p class="note" style="margin-top:8px">She works on these while you two are talking. Ask her to look at her tasks.</p></div>
      <div class="card"><h4>For you to check (<span id="tkReviewN">0</span>)</h4><div id="tkReview"></div></div>
      <div class="card"><h4>To do (<span id="tkOpenN">0</span>)</h4><div id="tkOpen"></div></div>
      <div class="card"><h4>✓ Done and checked (<span id="tkDoneN">0</span>)</h4><div id="tkDone"></div></div>
      <div class="card" id="tkOld" hidden><h4>Older tasks only on this device</h4><div id="tkOldList"></div></div></div>`;
    const add=()=>run(async()=>{ const v=$t("tkNew").value.trim(); if(!v) return say("Say what needs doing."); await api("",{title:v}); $t("tkNew").value=""; await load(); loadNums(); say("It's on her list."); });
    $t("tkAdd").onclick=add; $t("tkNew").onkeydown=e=>{ if(e.key==="Enter") add(); };
    $t("tkBox").addEventListener("click",e=>{ const g=e.target.closest("[data-tkgive]");
      if(g){ const x=state.tasks.find(y=>String(y.id)===g.dataset.tkgive); return void run(async()=>{ await api("",{title:x.title}); x.given=true; save(); await load(); loadNums(); say("It's on her list."); }); }
      const b=e.target.closest("[data-tkdo]"); if(!b) return; const box=b.closest("[data-tk]"), id=box.dataset.tk, what=b.dataset.tkdo;
      if(what==="remove"&&sure!==id){ sure=id; return paint(); } if(what==="back"&&back!==id){ back=id; paint(); const i=document.querySelector("[data-tkwhy]"); if(i) i.focus(); return; }
      const why=box.querySelector("[data-tkwhy]"), note=why?why.value.trim():""; sure=""; back="";
      run(async()=>{ await api("/"+encodeURIComponent(id)+"/"+what,what==="back"?{note}:{}); await load(); loadNums(); say(what==="check"?"Checked off.":what==="back"?"Back on her list.":"Removed from the list."); }); });
    run(async()=>{ await load(); say(""); }); poll();
  };
  addEventListener("caelia-signed-out",()=>{ L=[]; clearTimeout(t); if(B&&$t("tkBox")){ B.innerHTML=""; closeDrawer(); } });
})();
