/* Shared lists: Notes, Apps, Agents, Automations, Money Matters and the Safe Folder's names used to stay on this phone only.
   Signed in, they now go to Caelia's brain, and what she adds comes back here. Nothing is sent when signed out.
   © 2026 Alicia Spears / Caelia Systems */
(function(){
  "use strict";
  let busy=false, again=false, timer=null, last={ok:null};
  const uid=()=>"d"+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
  const sample=(b,x)=>(b==="notes"&&((x.id===1&&/^Welcome — pin/.test(x.title))||(x.id===2&&x.title==="Tool ideas"))&&!x.body)||(b==="automations"&&((x.id===1&&x.name==="Morning briefing")||(x.id===2&&x.name==="Revenue digest"))); // the examples the page came with are not hers
  const num=(v)=>v===undefined?undefined:String(v);
  /* how each list is written on this page, and how it travels */
  const MAP={
    notes:{get:()=>state.notes,set:l=>{state.notes=l;},out:n=>({title:n.title,body:n.body,cat:n.cat}),in:(i,o)=>({...(o||{id:nid()}),title:i.title,body:i.body||"",cat:i.cat||"For You",ts:o?o.ts:Date.parse(i.ts),by:i.by})},
    apps:{get:()=>state.apps,set:l=>{state.apps=l;state.counters.apps=l.length;},out:a=>({title:a.n,url:a.u}),in:(i,o)=>({...o,n:i.title,u:i.url||"",by:i.by})},
    agents:{get:()=>state.agents,set:l=>{state.agents=l;},out:a=>({title:a.n,body:a.r}),in:(i,o)=>({...o,n:i.title,r:i.body||""})},
    automations:{get:()=>state.automations,set:l=>{state.automations=l;},out:a=>({title:a.name,cat:a.cat,on:!!a.on}),in:(i,o)=>({...(o||{id:nid()}),name:i.title,cat:i.cat||"",on:!!i.on,by:i.by})},
    money:{get:()=>[...state.money.bills.map(m=>(m.tab="bills",m)),...state.money.revenue.map(m=>(m.tab="revenue",m))],set:l=>{for(const t of ["bills","revenue"]) state.money[t]=l.filter(m=>m.tab===t);},out:m=>({title:m.label,amount:num(m.amt),cat:m.tab}),in:(i,o)=>({...o,label:i.title,amt:i.amount||"0",tab:i.cat==="revenue"?"revenue":"bills"})},
    safe:{get:()=>state.safeFiles,set:l=>{state.safeFiles=l;},out:f=>({title:f.n,body:f.locked?"locked in the private container":"name only; the file itself was never saved"}),in:(i,o)=>({...o,n:i.title,ts:o?o.ts:Date.parse(i.ts),locked:/^locked/.test(i.body||"")})}
  };
  const sig=(x)=>JSON.stringify([x.title||"",x.body||"",x.cat||"",x.url||"",x.amount||"",!!x.on]);
  async function one(b,server){
    const M=MAP[b], base=(state.boardBase||{})[b]||null, have=new Map(server.items.map(i=>[i.id,i])), taken=new Set();
    const local=M.get().filter(x=>!sample(b,x)), put=[];
    for(const x of local){ const o=M.out(x);
      if(!x.bid){ const twin=server.items.find(i=>!taken.has(i.id)&&sig(i)===sig(o)); x.bid=twin?twin.id:uid(); } taken.add(x.bid);
      if(!(base&&base[x.bid])?!have.has(x.bid):base[x.bid]!==sig(o)) put.push({id:x.bid,...o}); }
    const here=new Set(local.map(x=>x.bid)), remove=base?Object.keys(base).filter(id=>!here.has(id)&&have.has(id)):[];
    let items=server.items;
    if(put.length||remove.length||!server.synced){ const r=await BrainAPI.request("/caelia/boards/"+b,{put,remove}); if(!r.ok) throw new Error(r.note||"not saved"); items=r.items; }
    // anything typed here while that was on its way stays, and goes with the next round
    const sent=new Set(local.map(x=>x.bid)), now=M.get(), mine=new Map(now.filter(x=>x.bid).map(x=>[x.bid,x])), fresh=now.filter(x=>sample(b,x)||!x.bid||!sent.has(x.bid)), got=new Set(items.map(i=>i.id));
    const gone=new Set([...sent].filter(id=>!mine.has(id))); // removed here meanwhile
    const list=items.filter(i=>!gone.has(i.id)).map(i=>({...M.in(i,mine.get(i.id)),bid:i.id})); if(b==="notes"||b==="automations") list.sort((p,q)=>(q.ts||0)-(p.ts||0));
    const before=JSON.stringify(now); M.set(fresh.concat(list)); state.boardBase={...(state.boardBase||{}),[b]:Object.fromEntries(items.map(i=>[i.id,sig(i)]))};
    return before!==JSON.stringify(M.get());
  }
  async function sync(){
    if(!BrainAPI.pass) return; if(busy){ again=true; return; } busy=true; const pass=BrainAPI.pass; let changed=false;
    try{ const r=await BrainAPI.request("/caelia/boards",undefined,"GET"); if(!r.ok||!r.boards) throw new Error(/NOT_FOUND|HTTP 404/i.test(r.note||"")?"update":r.note||"offline");
      for(const b of Object.keys(MAP)){ if(BrainAPI.pass!==pass) return; if(r.boards[b]) changed=await one(b,r.boards[b])||changed; }
      last={ok:true}; quiet();
    }catch(e){ last={ok:false,why:e.message}; }
    finally{ busy=false; if(again){ again=false; soon(); } }
    paint(changed);
  }
  const quiet=()=>{ try{ localStorage.setItem(LSKEY,JSON.stringify(state)); }catch(e){} }; // saved here without starting another round
  const soon=()=>{ clearTimeout(timer); timer=setTimeout(sync,1200); };
  function paint(changed){
    document.querySelectorAll("[data-shared]").forEach(e=>{ e.textContent=words(); });
    if(!changed) return; try{ renderPins(); paintMoney(); paintSafe(); paintPct(); }catch(e){}
    const a=document.activeElement, typing=a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&$("#drawer").contains(a);
    if(["notes","apps","agents","automations"].includes(drawerView)&&$("#drawer").classList.contains("open")&&!typing) openView(drawerView,drawerArg);
  }
  const words=()=>!BrainAPI.pass?"Only on this phone until you sign in.":last.ok===true?"✓ Caelia can see this list.":last.ok===false?(last.why==="update"?"Only on this phone. Her side still needs its update.":"Not sent to Caelia yet. It will try again by itself."):"Sending to Caelia…";
  window.boardsChanged=()=>{ if(BrainAPI.pass&&!busy) soon(); else if(busy) again=true; };
  window.sharedLine=()=>`<p class="note" data-shared style="margin:0 0 8px">${words()}</p>`;
  window.syncBoardsNow=sync;
  /* What she can really reach. The words come from her brain, which only says "connected" after she has used it herself. */
  window.vConnections=async function(B){
    B.innerHTML=`<div class="card"><h4>What Caelia can reach</h4><div id="cnList"><p class="note">Loading…</p></div></div>`; const box=()=>$("#cnList");
    if(!BrainAPI.pass){ box().innerHTML=`<p class="note">Sign in with the triangle under Caelia to see them.</p>`; return; }
    const r=await BrainAPI.request("/caelia/connections",undefined,"GET"); if(!box()) return;
    if(!r.ok){ box().innerHTML=`<p class="note">${/NOT_FOUND|HTTP 404/i.test(r.note||"")?"Her side still needs its update.":"This couldn't be loaded just now."}</p>`; return; }
    const S={connected:["CONNECTED","ok"],ready:["READY, NOT USED YET","cyan"],"not working":["NOT WORKING","warn"],"not connected":["NOT CONNECTED","warn"]};
    box().innerHTML=r.connections.map(c=>`<div class="listitem"><div class="lt"><b>${esc(c.name)}</b>${c.needs||c.why?`<div class="ls" style="white-space:normal">${esc(c.needs?"Needs: "+c.needs:c.why)}</div>`:""}</div><b style="font-size:10.5px;text-align:right;color:var(--${S[c.state][1]})">${S[c.state][0]}</b></div>`).join("")
      +`<p class="note" style="margin-top:8px">“Connected” only shows after she has used it herself. To check them all, tell her: test your connections.</p>`;
  };
  /* Safe Folder: the file itself is locked in the private container. Alicia reads it back with the puzzle; Caelia can open it only while Alicia is talking to her.
     Phone photos are big, so a smaller copy is stored, still sharp enough to read. The photo on the phone is not touched. */
  const MAX=3*1024*1024;
  async function smaller(file){
    if(!/^image\//.test(file.type)||(file.size<=1200000&&/jpeg|png|webp|gif/.test(file.type))) return file;
    try{ const p=await createImageBitmap(file,{imageOrientation:"from-image"}), k=Math.min(1,2200/Math.max(p.width,p.height)), c=document.createElement("canvas"); c.width=Math.round(p.width*k); c.height=Math.round(p.height*k);
      const x=c.getContext("2d"); x.fillStyle="#fff"; x.fillRect(0,0,c.width,c.height); x.drawImage(p,0,0,c.width,c.height); return await new Promise(ok=>c.toBlob(b=>ok(b||file),"image/jpeg",.85)); }catch(e){ return file; }
  }
  window.lockFile=async function(file){
    if(!BrainAPI.pass) return "Sign in first."; const f=await smaller(file);
    if(/heic|heif/i.test(f.type)) return file.name+" is a HEIC photo, which can't be read. Save it as JPEG first."; if(f.size>MAX) return file.name+" is too big. The limit is 3 MB.";
    const b64=await new Promise((ok,no)=>{ const r=new FileReader(); r.onload=()=>ok(String(r.result).split(",")[1]||""); r.onerror=no; r.readAsDataURL(f); }).catch(()=>"");
    if(!b64) return file.name+" could not be read."; const r=await BrainAPI.request("/caelia/boards/safe/file",{name:file.name,mime:f.type||file.type,contentBase64:b64});
    if(!r.ok) return file.name+" was not saved. "+(r.note||""); state.safeFiles=state.safeFiles.filter(o=>o.locked||o.n!==file.name); state.safeFiles.push({n:file.name,ts:Date.now(),locked:true}); save(); return null;
  };
  addEventListener("caelia-signed-in",sync); document.addEventListener("visibilitychange",()=>{ if(!document.hidden) sync(); });
  setInterval(()=>{ if(!document.hidden) sync(); },60000); sync();
})();
