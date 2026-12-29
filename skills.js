/* The Skills circle: what Caelia has learned, what she still needs to learn, and a place to add new ones. Alicia's sign-in only.
   © 2026 Alicia Spears / Caelia Systems */
(function(){
  "use strict";
  let L=[], B=null, busy=false, sure="", editing=null;
  const $s=(id)=>document.getElementById(id);
  const here=()=>B&&$s("skBox")&&drawerView==="skills"&&BrainAPI.pass;
  const say=(t)=>{ const e=$s("skNote"); if(e) e.textContent=t||""; };
  async function api(path,body){
    const pass=BrainAPI.pass, r=await BrainAPI.request("/caelia/skills"+path,body,body===undefined?"GET":"POST");
    if(BrainAPI.pass!==pass||!here()) throw null;
    if(r.ok) return r;
    if(/UNAUTHORIZED/i.test(r.note||"")){ BrainAPI.logout(); toast("Please sign in again"); closeDrawer(); throw null; }
    throw new Error(/NOT_FOUND|HTTP 404/i.test(r.note||"")?"That couldn't be found. Her skill box may need its update.":(r.note||"Something went wrong."));
  }
  async function run(work){ if(busy) return; busy=true; try{ await work(); }catch(e){ if(e) say(e.message); } busy=false; }
  const item=(s)=>`<details class="cs-box" style="margin-top:8px" data-sk="${esc(s.id)}"><summary style="cursor:pointer;min-height:32px"><b>${esc(s.title)}</b><br><small style="color:var(--dim)">${s.learned?"Learned":s.hasGuide?"Has instructions, still practicing":"No instructions yet"}${s.used?` · used ${s.used} time${s.used===1?"":"s"}`:""}</small></summary>
    ${s.use?`<p style="font-size:12.5px;margin:8px 0 0">For: ${esc(s.use)}</p>`:""}<div data-skguide style="white-space:pre-wrap;overflow-wrap:anywhere;font-size:12.5px;max-height:260px;overflow:auto;margin-top:8px"></div>
    <div class="rowflex" style="flex-wrap:wrap;margin-top:8px">${s.learned?`<button class="btn sm ghost" data-skdo="learning">Needs more practice</button>`:s.hasGuide?`<button class="btn sm" data-skdo="learned">She's learned it</button>`:""}${s.mine?`<button class="btn sm ghost" data-skdo="edit">${s.hasGuide?"Change it":"Teach her how"}</button><button class="btn sm ghost" data-skdo="remove">${sure===s.id?"Tap again to remove":"Remove"}</button>`:""}</div></details>`;
  function paint(){
    if(!here()) return; const a=L.filter(s=>s.learned), n=L.filter(s=>!s.learned).sort((x,y)=>(y.mine?1:0)-(x.mine?1:0)); const open=[...document.querySelectorAll("#skBox details[open]")].map(d=>d.dataset.sk);
    $s("skDoneN").textContent=a.length; $s("skNeedN").textContent=n.length;
    $s("skDone").innerHTML=a.map(item).join("")||`<p class="note">None yet. When she shows you she's good at one, tap “She's learned it.”</p>`;
    $s("skNeed").innerHTML=n.map(item).join("")||`<p class="note">Nothing left to learn. Add a new skill.</p>`;
    document.querySelectorAll("#skBox details").forEach(d=>{ d.ontoggle=()=>{ if(d.open) guide(d); }; if(open.includes(d.dataset.sk)) d.open=true; });
  }
  async function guide(d){ const e=d.querySelector("[data-skguide]"), s=L.find(x=>x.id===d.dataset.sk); if(!e||e.textContent||!s||!s.hasGuide) return; e.textContent="Loading…"; try{ e.textContent=(await api("/"+encodeURIComponent(s.id))).guide; }catch(x){ if(x) e.textContent=x.message; } }
  async function load(){ L=(await api("")).skills; paint(); }
  function form(s){ editing=s?s.id:null; $s("skName").value=s?s.title:""; $s("skUse").value=s?s.use:""; $s("skHow").value=s?s.guide||"":""; $s("skSave").textContent=s?"Save changes":"Add skill"; $s("skCancel").hidden=!s; $s("skFormT").textContent=s?"Change "+s.title:"Add a skill"; }
  window.vSkills=function(el){
    B=el; sure=""; editing=null;
    if(!BrainAPI.pass){ B.innerHTML=`<div class="card"><h4>Caelia's skills</h4><p style="font-size:13px;color:var(--dim)">Sign in with the triangle under Caelia to see them.</p></div>`; return; }
    B.innerHTML=`<div id="skBox"><p id="skNote" role="status" style="font-size:13px;margin:0 0 10px">Loading…</p>
      <div class="card"><h4>✓ Learned (<span id="skDoneN">0</span>)</h4><div id="skDone"></div></div>
      <div class="card"><h4>Needs to learn (<span id="skNeedN">0</span>)</h4><div id="skNeed"></div></div>
      <div class="card" id="skForm"><h4 id="skFormT">Add a skill</h4>
        <label style="font-size:12.5px">Skill name<input class="tinput" id="skName" maxlength="80" style="margin:4px 0 10px"></label>
        <label style="font-size:12.5px">When should she use it?<input class="tinput" id="skUse" maxlength="140" style="margin:4px 0 10px"></label>
        <label style="font-size:12.5px">How is it done? Type or paste the steps. Leave it empty if you only want it on her list for now.<textarea class="tinput" id="skHow" rows="6" maxlength="20000" style="margin:4px 0 10px"></textarea></label>
        <div class="rowflex"><button class="btn" id="skSave" type="button">Add skill</button><button class="btn ghost" id="skCancel" type="button" hidden>Cancel</button></div></div></div>`;
    $s("skSave").onclick=()=>run(async()=>{ const b={title:$s("skName").value,use:$s("skUse").value,guide:$s("skHow").value}; if(!b.title.trim()) return say("Give the skill a name."); if(editing) b.id=editing; const was=!!editing, r=await api("",b); form(null); await load(); loadNums();
      say(was?"Changed. She'll use the new version from now on.":r.hasGuide?"Added. She can use it from now on. Mark it learned when she shows you.":"Added to what she needs to learn."); $s("skNote").scrollIntoView({block:"center"}); });
    $s("skCancel").onclick=()=>form(null);
    $s("skBox").addEventListener("click",e=>{ const b=e.target.closest("[data-skdo]"); if(!b) return; const id=b.closest("[data-sk]").dataset.sk, s=L.find(x=>x.id===id), what=b.dataset.skdo; if(!s) return;
      if(what==="edit") return void run(async()=>{ form(await api("/"+encodeURIComponent(id))); $s("skForm").scrollIntoView({block:"start"}); });
      if(what==="remove"&&sure!==id){ sure=id; return paint(); } sure="";
      run(async()=>{ await api("/"+encodeURIComponent(id)+"/"+what,{}); await load(); loadNums(); say(what==="learned"?s.title+" is marked learned.":what==="remove"?s.title+" is off her list.":s.title+" is back on what she needs to learn."); }); });
    run(async()=>{ await load(); say(""); });
  };
  addEventListener("caelia-signed-out",()=>{ L=[]; if(B&&$s("skBox")){ B.innerHTML=""; closeDrawer(); } });
})();
