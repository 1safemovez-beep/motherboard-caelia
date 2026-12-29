"use strict";
/* The room screens on the Motherboard. This file is public, so it names only the Guest Room:
 * Alicia's private rooms come from the backend after she signs in, and open from Hidden Admin.
 * © 2026 Alicia Spears / Caelia Systems
 * Talks to the backend with the same sign-in as the rest of the Motherboard. No keys here.
 * Everything written by an AI or typed on a card goes through esc() before it is shown. */
(function(){
const css=document.createElement("style");
css.textContent=`
#drawer.wide{width:min(1180px,100vw)}
body:has(#drawer.wide.open) #installMotherboard{display:none!important}
.rm{display:flex;flex-direction:column;gap:12px;font-size:15px}
.rm .card h4{font-size:15px}.rm small{color:var(--dim);font-size:13px}
.rm .btn,.rm .tinput{font-size:15px}.rm .btn{min-height:44px}
.rm-seats{display:flex;flex-wrap:wrap;gap:8px}
.rm-seat{flex:1 1 150px;border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:rgba(16,24,64,.65)}
.rm-seat.out{opacity:.6}.rm-seat b{display:block}.rm-seat .st{font-size:13px;color:var(--cyan);display:block;margin:2px 0 6px}
.rm-seat .st.bad{color:var(--warn)}.rm-seat button{font-size:13px;color:var(--txt);background:none;border:1px solid var(--line);border-radius:999px;padding:8px 12px;min-height:36px}
.rm-log{display:flex;flex-direction:column;gap:12px;margin-top:14px}
.rm-tabs{display:flex;gap:8px;position:sticky;top:0;z-index:2;background:rgba(8,12,36,.96);padding:6px 0}
.rm-tabs button{flex:1;min-height:44px;border:1px solid var(--line);border-radius:12px;background:rgba(10,18,50,.9);color:var(--txt);font-size:15px;font-weight:600}
.rm-tabs button[aria-selected="true"]{border-color:var(--cyan);background:rgba(56,225,255,.2)}
.rm-th{border:1px solid var(--line);border-radius:14px;padding:10px 12px;background:rgba(12,20,54,.6);display:flex;flex-direction:column;gap:8px}
.rm-th .msg{align-self:stretch;max-width:none;margin:0}.rm-th>summary{cursor:pointer;min-height:30px;overflow-wrap:anywhere}
.rm-m{display:flex;flex-direction:column;gap:4px}.rm-m .put{align-self:flex-end;font-size:13px;color:var(--cyan);background:none;border:0;min-height:34px;padding:4px 8px}
.rm .tag{color:var(--txt);font-size:13.5px}
.rm-sub{border-color:var(--cyan)}.rm-sub p{white-space:pre-wrap;overflow-wrap:anywhere;margin:6px 0}
.rm-log .msg{font-size:15px;white-space:pre-wrap;overflow-wrap:anywhere}.rm-log .msg i{display:block;font-style:normal;font-size:12.5px;color:var(--dim);margin-bottom:3px}
.rm-to{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}
.rm-to button{border:1px solid var(--line);background:rgba(10,18,50,.9);color:var(--txt);border-radius:999px;padding:8px 14px;min-height:40px;font-size:14px}
.rm-to button.on{border-color:var(--cyan);background:rgba(56,225,255,.2)}
.rm-say{display:flex;flex-wrap:wrap;gap:8px}.rm-say textarea{flex:1 0 100%;resize:none;max-height:34vh;line-height:1.4;font-family:inherit}
.rm-say .btn{flex:1}.rm-say .mic.on{background:linear-gradient(135deg,var(--purple),var(--pink))}
.rm-board{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(230px,1fr))}
.rm-col{border:1px solid rgba(90,140,255,.2);border-radius:12px;padding:10px;background:rgba(10,16,44,.6)}
.rm-col h4{font-size:14px;margin:0 0 8px;color:#dce6ff}
.rm-card{border:1px solid rgba(90,140,255,.25);border-radius:10px;padding:10px;margin-bottom:8px;background:rgba(20,30,74,.6);overflow-wrap:anywhere}
.rm-card summary{cursor:pointer;min-height:28px}.rm-card .acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.rm-card .btn{font-size:13.5px;padding:8px 12px}
.rm-card p{margin:6px 0;white-space:pre-wrap}.rm-line{display:flex;justify-content:space-between;gap:10px;align-items:center}
.rm-book{white-space:pre-wrap;overflow-wrap:anywhere;font:14px/1.5 ui-monospace,monospace;max-height:50vh;overflow-y:auto}`;
document.head.appendChild(css);

const $id=(i)=>document.getElementById(i);
let room=null, S=null, timer=null, pick=[], draft={}, note="", bookOpen=false, bookText="", opened=new Set(), tab="talk", put=new Set(), editing=false, sig={}, sure="", busy=false;
const live=()=>room&&drawerView===room&&$id("drawer").classList.contains("open");
const api=(p,b)=>BrainAPI.request("/rooms/"+room+p,b,b===undefined?"GET":"POST");
const err=(r)=>/UNAUTHORIZED|Owner/i.test(r.note||"")?"Please sign in again.":r.note&&!/^(HTTP|Failed to fetch)/.test(r.note)?r.note:"Couldn't reach the room. Check your internet and try again.";
const set=(id,html)=>{ if(sig[id]!==html){ sig[id]=html; const e=$id(id); if(e) e.innerHTML=html; } }; // redraw only what changed, so typing is never disturbed
const who=(id)=>id==="alicia"?"You":(S.seats.find(s=>s.id===id)||{name:"A guest who was removed"}).name;
const when=(ts)=>new Date(ts).toLocaleString([], {month:"short",day:"numeric",hour:"numeric",minute:"2-digit"});

const tagged=(m)=>m.tag||who(m.from); // Guest Room messages carry a name tag the room put on
const learns=()=>S.columns.some(c=>c.id==="learned");

function signIn(B){
  clearTimeout(timer);
  B.innerHTML=`<div class="rm"><div class="card"><h4>Sign in</h4><p style="margin-bottom:8px">This room is for you. Use your Motherboard password.</p>
    <input class="tinput" id="rmPw" type="password" autocomplete="current-password" aria-label="Password"><button class="btn" id="rmIn" style="margin-top:8px">Sign in</button><p id="rmErr" role="status" style="margin-top:8px"></p></div></div>`;
  const go=async()=>{ const r=await BrainAPI.login($id("rmPw").value); if(r.ok) return open_(B,room); $id("rmErr").textContent=r.status===401?"That password didn't work.":"Couldn't sign in. Try again."; };
  $id("rmIn").onclick=go; $id("rmPw").onkeydown=e=>{ if(e.key==="Enter") go(); };
}
function open_(B,r){
  if(room!==r){ mic.off(); pick=[]; note=""; bookOpen=false; opened.clear(); tab="talk"; put.clear(); editing=false; }
  room=r; S=null; sig={}; $id("drawer").classList.add("wide");
  if(!BrainAPI.pass) return signIn(B);
  B.innerHTML=`<div class="rm"><div class="rm-tabs" role="tablist"><button type="button" role="tab" data-tab="talk">Talk</button><button type="button" role="tab" data-tab="board">Board</button><button type="button" role="tab" data-tab="people">People</button></div><p id="rmNote" role="status"></p>
    <div data-pane="people"><div id="rmSeats" class="rm-seats"></div></div><div id="rmWait"></div>
    <div data-pane="talk"><div id="rmSub"></div><div class="card"><div id="rmTo" class="rm-to"></div>
      <div class="rm-say"><textarea class="tinput" id="rmText" rows="2" maxlength="4000" placeholder="Say it once. Everyone hears you." aria-label="Message"></textarea>
      <button class="btn ghost mic" id="rmMic" type="button">🎤 Speak</button><button class="btn ghost" id="rmCancel" type="button" hidden>Cancel</button><button class="btn" id="rmSend" type="button">Send</button></div>
      <p id="rmMicNote" role="status" style="margin-top:6px"></p><div id="rmThrough"></div></div><div id="rmLog" class="rm-log" aria-live="polite"></div></div>
    <div data-pane="board"><div class="card"><h4>New card</h4><input class="tinput" id="rmCard" maxlength="200" placeholder="Jot it down" aria-label="New card">
      <textarea class="tinput" id="rmDetail" rows="2" maxlength="4000" placeholder="Details (optional)" aria-label="Card details" style="margin-top:8px"></textarea>
      <div class="rowflex" style="margin-top:8px;flex-wrap:wrap"><select class="tinput" id="rmCol" aria-label="Column" style="flex:1 1 180px;width:auto"></select><button class="btn" id="rmAdd" type="button">Add card</button></div></div>
    <div id="rmBoard" class="rm-board" style="margin:12px 0"></div><div class="card"><div id="rmBook"></div></div></div><div id="rmFoot"></div></div>`; showTab();
  $id("rmText").value=draft[r]||"";
  $id("rmText").oninput=()=>{ draft[room]=$id("rmText").value; };
  $id("rmText").onfocus=()=>mic.pause("Paused so you can fix it. Tap Speak to keep going.");
  $id("rmSend").onclick=send; $id("rmMic").onclick=()=>mic.tap(); $id("rmCancel").onclick=()=>mic.cancel();
  $id("rmAdd").onclick=async()=>{ const t=$id("rmCard").value.trim(); if(!t) return tell("Write something on the card first.");
    if(await post("/cards",{title:t,detail:$id("rmDetail").value.trim(),col:$id("rmCol").value})){ $id("rmCard").value=""; $id("rmDetail").value=""; tell("Card added."); } };
  mic.paint(); setTimeout(load,0); // the panel is marked open just after this runs
}
function tell(t){ note=t||""; const e=$id("rmNote"); if(e) e.textContent=note; }
async function load(){
  clearTimeout(timer); if(!live()) return mic.pause();
  const asked=room; const r=await api(""); if(!live()||room!==asked) return;
  if(!r.ok){ if(/UNAUTHORIZED/i.test(r.note||"")){ BrainAPI.logout(); toast("Please sign in again"); return; } tell(err(r)); timer=setTimeout(load,8000); return; }
  if(note.startsWith("Couldn't reach")) tell("");
  const first=!S; S=r; paint(first);
  const moving=S.through||S.talk.some(m=>m.waitingOn&&m.waitingOn.length)||S.cards.some(c=>c.busy);
  timer=setTimeout(load,document.hidden?30000:moving?1500:8000);
}
async function post(path,body){
  if(busy) return null; busy=true;
  const r=await api(path,body||{}); busy=false;
  if(!r.ok){ tell(err(r)); return null; }
  tell(r.message||""); await load(); return r;
}
async function send(){
  const btn=$id("rmSend"); if(btn.disabled) return; btn.disabled=true;
  try{ await mic.finish(); const t=$id("rmText").value.trim(); if(!t) return tell("Say or type something first.");
    const r=await post("/say",{text:t,to:pick}); if(r){ $id("rmText").value=""; draft[room]=""; mic.done(); }
  }finally{ const b=$id("rmSend"); if(b) b.disabled=false; }
}
const btn=(act,id,label,cls)=>`<button class="btn sm ${cls===undefined?"ghost":cls}" type="button" data-a="${act}" data-id="${esc(id)}">${label}</button>`;
function cardHTML(c){
  const wait=c.claim, k=c.id;
  const body=(c.detail?`<p>${esc(c.detail)}</p>`:"")+(c.gap?`<p><small>Still unclear:</small> ${esc(c.gap)}</p>`:"")+
    (c.working&&c.working.length?`<p><small>What's working</small>\n${c.working.map(x=>"• "+esc(x)).join("\n")}</p>`:"")+(c.notWorking&&c.notWorking.length?`<p><small>What's not working</small>\n${c.notWorking.map(x=>"• "+esc(x)).join("\n")}</p>`:"")+
    c.log.map(l=>`<p><small>${esc(l.who)}, ${when(l.ts)}</small>\n${esc(l.text)}</p>`).join("");
  const study=learns()?btn("work:claude",k,"Study with Claude")+btn("work:gpt",k,"Study with GPT")+btn("work:self",k,"Study by herself"):btn("work:any",k,"Work on this together");
  const acts=c.busy?"<small>Working on it now…</small>":wait?"":(c.col==="anything"||room==="guest"?"":study)+btn("yes",k,"Close: Yes")+btn("no",k,"Close: No");
  const move=c.busy?"":`<select class="tinput" data-move="${esc(k)}" aria-label="Move card" style="width:auto;font-size:13.5px"><option value="">Move to…</option>${S.columns.filter(x=>x.id!==c.col&&!(learns()&&x.id==="learned")).map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join("")}</select>`+btn("delete",k,sure===k?"Tap again to delete for good":"Delete");
  return `<details class="rm-card" data-card="${esc(k)}" ${opened.has(k)?"open":""}><summary><b>#${c.n}</b> ${esc(c.title)}${wait?"<br><small>Waiting for you, at the top</small>":""}${c.problem?`<br><small style="color:var(--warn)">Stopped: ${esc(c.problem)}</small>`:""}${c.busy?"<br><small>Working on it now…</small>":""}</summary>${body}<div class="acts">${acts}${move}</div></details>`;
}
function paint(first){
  set("rmSeats",room==="guest"?here():S.seats.map(s=>`<div class="rm-seat ${s.open?"":"out"}"><b>${esc(s.name)}</b><span class="st ${/Failed|Not/.test(s.status)?"bad":""}">${esc(s.status)}${s.why?": "+esc(s.why):""}</span><button type="button" data-door="${esc(s.id)}" data-open="${s.open?"":"1"}">${s.open?"Send out":"Let in"}</button></div>`).join("")+`<div class="rm-seat"><b>Alicia</b><span class="st">You hold the doors</span></div>`);
  set("rmWait",(S.cards.some(c=>c.claim)||S.secretary.length)?`<div class="card" style="border-color:var(--pink)"><h4>Waiting for you</h4>`+
    S.cards.filter(c=>c.claim).map(c=>`<div class="rm-card"><b>#${c.n} ${esc(c.title)}</b><p>${learns()?"She says she learned: ":"Suggested solution: "}${esc(c.claim.solution||c.claim.bullet)}</p><small>Checked by: ${esc(c.claim.checkedBy)}. AI can be wrong.</small>
      <div class="acts">${btn("yes",c.id,learns()?"Yes, she learned it":"Yes, solved","")}${btn("no",c.id,"No")}${btn("notyet",c.id,"Not yet, keep working")}</div></div>`).join("")+
    S.secretary.map(c=>`<div class="rm-card"><b>Secretary:</b> #${c.n} ${esc(c.title)} is closed. Keep the details, or just the one-line answer?<div class="acts">${btn("keep",c.id,"Keep the details","")}${btn("shrink",c.id,sure===c.id?"Tap again: details are deleted for good":"Just the one line")}</div></div>`).join("")+`</div>`:"");
  set("rmLog",threads()||`<p><small>Nothing said yet. Say something and everyone in the room hears it.</small></p>`);
  pick=pick.filter(p=>S.seats.some(s=>s.id===p&&s.open));
  set("rmTo",`<button type="button" data-to="" class="${pick.length?"":"on"}" aria-pressed="${!pick.length}">Everyone</button>`+S.seats.filter(s=>s.open).map(s=>`<button type="button" data-to="${s.id}" class="${pick.includes(s.id)?"on":""}" aria-pressed="${pick.includes(s.id)}">Only ${esc(s.name.replace(/ \(.*/,""))}</button>`).join("")+(pick.length?`<small style="align-self:center">Private: the others won't see this.</small>`:""));
  paintSubject(); showTab();
  set("rmCol",S.columns.filter(c=>!(learns()&&c.id==="learned")).map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join(""));
  set("rmBoard",S.columns.map(c=>{ const l=S.cards.filter(x=>x.col===c.id); return `<div class="rm-col"><h4>${esc(c.name)} (${l.length})</h4>${l.map(cardHTML).join("")||"<small>Empty</small>"}</div>`; }).join(""));
  set("rmFoot",`<div class="card"><div class="rm-line"><span>Answers used today</span><b>${S.used} of ${S.max}</b></div>
    ${room==="guest"?"<small>When a guest speaks, Caelia answers once. Claude and GPT speak when you talk or tap Talk it through.</small>":`<div class="rm-line" style="margin-top:10px"><span>Let them work on cards while I'm away<br><small>Up to ${S.awayMax} cards a day (${S.awayUsed} today). Uses your AI credit.</small></span><button class="btn ${S.away?"":"ghost"}" type="button" data-away="${S.away?"":"1"}" aria-pressed="${S.away}">${S.away?"On":"Off"}</button></div>`}</div>`);
  paintBook();
}
const ago=(ts)=>{ const m=Math.floor((Date.now()-Date.parse(ts))/60000); return !ts?"":m<2?"here now":"last looked "+(m<60?m+" min ago":when(ts)); };
function showTab(){
  document.querySelectorAll("#drawerBody [data-pane]").forEach(e=>{ e.hidden=e.dataset.pane!==tab; });
  document.querySelectorAll("#drawerBody [data-tab]").forEach(b=>{ b.setAttribute("aria-selected",b.dataset.tab===tab); if(S&&b.dataset.tab==="board"&&b.textContent!=="Board ("+S.cards.length+")") b.textContent="Board ("+S.cards.length+")"; });
}
/* One block for each thing you say, newest first, with every answer under it in order. */
function threads(){
  const by=new Map(S.talk.map(m=>[m.id,m])), root=(m)=>{ let r=m,i=0; while(r.re&&by.has(r.re)&&i++<9) r=by.get(r.re); return r.id; }, T=new Map();
  S.talk.forEach(m=>{ const k=root(m); T.has(k)?T.get(k).push(m):T.set(k,[m]); });
  const one=(m)=>`<div class="rm-m"><div class="msg ${m.from==="alicia"?"u":"c"}"><i>${m.tag?`<b class="tag">${esc(m.tag)}</b>${m.from==="alicia"?" (you)":""}`:esc(who(m.from))}${m.private?" · private with "+esc(m.heard.map(who).join(" and ")):""} · ${when(m.ts)}</i>${esc(m.text)}</div>`+
    (m.waitingOn&&m.waitingOn.length?`<small>Waiting on ${esc(m.waitingOn.map(who).join(", "))}…</small>`:"")+
    Object.entries(m.failed||{}).map(([s,w])=>`<p><small style="color:var(--warn)">${esc(who(s))} ${esc(w)}.</small> <button class="btn sm ghost" type="button" data-retry="${esc(m.id)}" data-seat="${esc(s)}">Try again</button></p>`).join("")+
    `<button type="button" class="put" data-put="${esc(m.id)}">${put.has(m.id)?"On the board ✓":"Put on board"}</button></div>`;
  return [...T.values()].reverse().map((l,i)=>{ const k="t-"+l[0].id, t=l[0].text; if(i===0) return `<div class="rm-th">${l.map(one).join("")}</div>`;
    return `<details class="rm-th" data-card="${esc(k)}" ${opened.has(k)?"open":""}><summary><b>${esc(tagged(l[0]))}:</b> ${esc(t.length>90?t.slice(0,89)+"…":t)}<br><small>${when(l[0].ts)} · ${l.length-1} ${l.length===2?"answer":"answers"}</small></summary>${l.map(one).join("")}</details>`; }).join("");
}
function paintSubject(){
  if(room!=="guest"||!S) return; const s=S.subject;
  set("rmSub",editing||!s?`<div class="card rm-sub" style="margin-bottom:12px"><h4>What are we here to work on?</h4><input class="tinput" id="rmSubT" maxlength="200" placeholder="The subject" aria-label="Subject" value="${esc(s?s.title:"")}">
    <textarea class="tinput" id="rmSubD" rows="3" maxlength="3000" placeholder="What everyone needs to know about it" aria-label="Subject details" style="margin-top:8px">${esc(s&&s.detail||"")}</textarea>
    <p><small>Every guest in the room can read this. Leave out passwords and anything private.</small></p><div class="rowflex"><button class="btn" type="button" data-sub="save">Open this subject</button>${s?`<button class="btn ghost" type="button" data-sub="cancel">Cancel</button>`:""}</div></div>`
    :`<div class="card rm-sub" style="margin-bottom:12px"><small>Subject</small><h4>${esc(s.title)}</h4>${s.detail?`<p>${esc(s.detail)}</p>`:""}<div class="rowflex"><button class="btn sm ghost" type="button" data-sub="edit">Change</button><button class="btn sm ghost" type="button" data-sub="close">Close subject</button></div></div>`);
  const n=S.seats.filter(x=>!x.guest&&x.open&&!/Not connected/.test(x.status)).length, t=S.through;
  set("rmThrough",t?`<div class="rm-line" style="margin-top:10px"><span>${t.stopping?"Stopping after this answer…":`Talking it through, round ${t.round}${t.rounds?` of ${t.rounds}`:", until you stop it"}`}</span><button class="btn sm ghost" type="button" data-through="stop">Stop</button></div>`
    :`<p style="margin-top:10px"><b>Talk it through</b><br><small>They go back and forth. You have no round cap. It stops when you tap Stop, when you speak, or at today's limit of ${S.max} answers. Uses your AI credit.</small></p><div class="rowflex" style="flex-wrap:wrap">${[1,3,5,10].map(r=>`<button class="btn sm ghost" type="button" data-through="${r}" ${n?"":"disabled"}>${r} ${r===1?"round":"rounds"} (${n*r} answers)</button>`).join("")}<button class="btn sm ghost" type="button" data-through="open" ${n?"":"disabled"}>Until I stop it</button></div>${S.throughNote?`<p><small>${esc(S.throughNote)}</small></p>`:""}`);
}
function paintBook(){ set("rmBook",`<div class="rm-line"><h4 style="margin:0">${esc(S.book)}</h4><span class="rowflex"><button class="btn sm ghost" type="button" data-book="see">${bookOpen?"Hide":"Read"}</button><button class="btn sm ghost" type="button" data-book="save">Download</button></span></div>${bookOpen?`<div class="rm-book" style="margin-top:10px">${esc(bookText)}</div>`:""}`); }
document.addEventListener("toggle",e=>{ const k=e.target.dataset&&e.target.dataset.card; if(k) e.target.open?opened.add(k):opened.delete(k); },true);
document.addEventListener("change",e=>{ const k=e.target.dataset&&e.target.dataset.move; if(k&&e.target.value&&live()) post("/cards/"+k+"/move",{col:e.target.value}); });
document.addEventListener("click",async e=>{
  if(!live()||!S) return; const b=e.target.closest("button"); if(!b||!$id("drawerBody").contains(b)) return; const d=b.dataset;
  if(d.a){ const [act,by]=d.a.split(":");
    if((act==="delete"||act==="shrink")&&sure!==d.id){ sure=d.id; paint(); setTimeout(()=>{ if(sure===d.id){ sure=""; if(live()&&S) paint(); } },5000); return; }
    sure=""; const r=await post("/cards/"+d.id+"/"+act,by?{by}:{});
    if(r){ if(r.memory==="waiting") tell("Closed. This would change how Caelia behaves, so it is also waiting for you on her memory page."); else if(r.memory==="saved") tell("Yes. It's in her memory now."); else if(r.started) tell("Started. You can leave this open or come back later."); } return; }
  if(d.tab){ tab=d.tab; return showTab(); }
  if(d.put){ const m=S.talk.find(x=>x.id===d.put); if(!m||put.has(m.id)) return; const t=m.text.replace(/\s+/g," ").trim(), first=t.split(/(?<=[.!?])\s/)[0];
    if(await post("/cards",{title:(first.length>140?first.slice(0,139)+"…":first),detail:tagged(m)+": "+m.text.slice(0,3900)})){ put.add(m.id); tell("On the board."); paint(); } return; }
  if(d.sub==="edit"){ editing=true; return paintSubject(); }
  if(d.sub==="cancel"){ editing=false; return paintSubject(); }
  if(d.sub==="save"){ const title=$id("rmSubT").value.trim(); if(!title) return tell("Give the subject a name."); if(await post("/subject",{title,detail:$id("rmSubD").value.trim()})){ editing=false; tell("Everyone in the room can see the subject now."); paintSubject(); } return; }
  if(d.sub==="close"){ if(await post("/subject",{title:""})) tell("Subject closed."); return; }
  if(d.through){ return void post("/through",d.through==="stop"?{stop:true}:{rounds:d.through==="open"?"open":+d.through}); }
  if(d.door!==undefined) return void post("/door",{seat:d.door,open:!!d.open});
  if(d.away!==undefined) return void post("/away",{on:!!d.away});
  if(d.retry) return void post("/retry",{id:d.retry,seat:d.seat});
  if(d.to!==undefined){ pick=!d.to?[]:pick.includes(d.to)?pick.filter(x=>x!==d.to):pick.concat(d.to); return paint(); }
  if(d.book){ if(d.book==="see"&&bookOpen){ bookOpen=false; return paintBook(); } const r=await api("/workbook"); if(!r.ok) return tell(err(r)); bookText=r.text;
    if(d.book==="see"){ bookOpen=true; paintBook(); } else { const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([r.text],{type:"text/plain"})); a.download=S.book.replace(/ /g,"-")+".txt"; a.click(); } }
});

/* Guest Room, People: only who is in the room now. */
const here=()=>[["Alicia","host/owner",""]].concat(S.seats.filter(s=>s.open&&!/Not connected|not here yet/.test(s.status)).map(s=>[s.name.replace(/ \(.*/,""),s.guest?"guest/"+(s.role||s.guest):s.id==="caelia"?"Guest Room only":"tutor",s.guest?ago(s.lastSeen):s.status+(s.why?": "+s.why:"")])).map(([n,t,x])=>`<div class="rm-seat"><b>${esc(n)}</b><small>${esc(t)}</small><span class="st">${esc(x)}</span></div>`).join("");

/* Guest invites & keys, in Hidden Admin. Every tap goes through Alicia's sign-in; the backend refuses anyone else. */
const inv=(()=>{
  let box=null, L=[], t=null, sureId="", working=false;
  const q=(p,b)=>BrainAPI.request("/rooms/guest"+p,b,b===undefined?"GET":"POST");
  const say=(x)=>{ const e=$id("ivNote"); if(e) e.textContent=x||""; };
  const EMPTY="<p><small>Each invitation you make puts its new key here.</small></p>";
  const shown=()=>box&&!box.hidden&&BrainAPI.pass&&$id("admin").classList.contains("open");
  const forget=()=>{ const k=$id("ivKey"); if(k) k.innerHTML=EMPTY; };
  function list(){ const e=$id("ivList"); if(!e) return;
    const h=L.map(s=>`<div class="rm-seat ${s.open?"":"out"}"><b>${esc(s.name)}</b><small>${s.guest?(s.role?"guest/"+esc(s.role):"Needs a role for the name tag"):s.id==="caelia"?"Guest Room only":"tutor"}</small><span class="st ${/Failed|Not/.test(s.status)?"bad":""}">${esc(s.status)}${s.guest?" · "+(s.standing?"key stays on until you turn it off · ":"")+(!s.lastSeen?(s.open?"key not used yet":"never came in"):s.open?ago(s.lastSeen):"last seen "+when(s.lastSeen)):""}</span><button type="button" data-ivdoor="${esc(s.id)}" data-open="${s.open?"":"1"}">${s.open?"Send out":"Let in"}</button>${s.guest?` <button type="button" data-ivrole="${esc(s.id)}">${s.role?"Change role":"Add role"}</button> <button type="button" data-ivstand="${esc(s.id)}" data-on="${s.standing?"":"1"}">${s.standing?"Make key close after a quiet day":"Keep this key working"}</button> <button type="button" data-ivgone="${esc(s.id)}">${sureId===s.id?"Tap again: key stops for good":"Turn key off for good"}</button>`:""}</div>`).join("");
    if(e.dataset.h!==h){ e.dataset.h=h; e.innerHTML=h; } }
  async function load(){ clearTimeout(t); if(!shown()) return; const pass=BrainAPI.pass, r=await q(""); if(BrainAPI.pass!==pass||!shown()) return;
    if(r.ok){ L=r.seats; list(); } else if(/UNAUTHORIZED/i.test(r.note||"")){ BrainAPI.logout(); return toast("Please sign in again"); } else say(err(r)); t=setTimeout(load,10000); }
  async function go(path,body,done){ if(working) return null; working=true; const r=await q(path,body); working=false; say(r.ok?done||"":err(r)); if(r.ok) await load(); return r.ok?r:null; }
  async function make(){ const name=$id("ivName").value.trim(), kind=$id("ivKind").value, role=$id("ivRole").value.trim();
    if(!name) return say("Give the guest a name."); if(!role) return say("Give the guest a role, like Chief of Staff. It goes on their name tag.");
    const pass=BrainAPI.pass, d=await go("/invite",{name,kind,role,standing:$id("ivStand").checked}); if(!d||BrainAPI.pass!==pass||!$id("ivKey")) return;
    $id("ivName").value=""; $id("ivRole").value=""; $id("ivStand").checked=false; const ai=kind==="AI", link=BrainAPI.endpoint.replace(/\/api\/?$/,"")+"/guest#"+d.key;
    const row=(id,label,v)=>`<label style="display:block;margin-top:8px"><b>${label}</b><input class="tinput" id="${id}" readonly value="${esc(v)}" style="width:100%;box-sizing:border-box;margin-top:4px"></label><button class="btn sm" type="button" data-ivcopy="${id}" style="margin-top:6px">Copy ${label.toLowerCase()}</button>`;
    $id("ivKey").innerHTML=`<p><b>For ${esc(d.name)} — guest/${esc(role)}</b></p>`+row("ivGive","Key",d.key)+(ai?"":row("ivLink","Link",link)+`<p><small>The link already has the key in it. It is the easy way in for a person.</small></p>`)+`<p>Copy it now. It is shown only this once, and it is gone when you close Hidden Admin. Anyone holding it comes in as ${esc(d.name)}.</p><button class="btn ghost" id="ivDone" type="button">I saved it</button>`;
    $id("ivDone").onclick=forget;
    $id("ivKey").scrollIntoView({block:"nearest"}); }
  return { open(el){ box=el; box.hidden=false; if(!$id("ivList")){ L=[];
      box.innerHTML=`<h4>Guest invites &amp; keys</h4><div class="rm"><p><small>One key for each bot or guest. A key opens only the Guest Room.</small></p><div style="display:grid;gap:8px"><input class="tinput" id="ivName" maxlength="40" placeholder="Name" aria-label="Guest name"><select class="tinput" id="ivKind" aria-label="Kind of guest"><option value="person">Person</option><option value="company">Company</option><option value="AI">AI</option></select><input class="tinput" id="ivRole" maxlength="80" placeholder="Role for the name tag, like Chief of Staff" aria-label="Guest's role"><label style="display:flex;gap:9px;align-items:center;min-height:40px;font-size:14px"><input type="checkbox" id="ivStand" style="width:20px;height:20px"> Keep this key working until I turn it off</label><button class="btn" id="ivMake" type="button">Make invitation</button></div><p id="ivNote" role="status"></p><div class="card rm-sub"><h4>🔑 Key box</h4><div id="ivKey">${EMPTY}</div></div><h4 style="margin:0">Every seat</h4><div id="ivList" class="rm-seats"></div></div>`;
      $id("ivMake").onclick=make;
      $id("ivKey").onclick=async e=>{ const b=e.target.closest("[data-ivcopy]"); if(!b) return; const f=$id(b.dataset.ivcopy); try{ await navigator.clipboard.writeText(f.value); b.textContent="Copied"; }catch(x){ f.select(); say("Press and hold it to copy."); } };
      $id("ivList").onclick=async e=>{ const b=e.target.closest("button"); if(!b) return; const d=b.dataset, s=L.find(x=>x.id===(d.ivdoor||d.ivrole||d.ivgone||d.ivstand)); if(!s) return;
        if(d.ivdoor) return void go("/door",{seat:s.id,open:!!d.open},s.name+(d.open?" can come in.":" is out of the room."));
        if(d.ivstand) return void go("/introduce",{seat:s.id,standing:!!d.on},d.on?s.name+"'s key keeps working until you turn it off.":s.name+"'s key closes after a quiet day.");
        if(d.ivrole){ const v=prompt("What is "+s.name+"'s role? Everyone in the room will see it.",s.role||""); if(v===null) return; if(!v.trim()) return say("A guest needs a role for their name tag."); return void go("/introduce",{seat:s.id,role:v.trim()},"Name tag changed."); }
        if(sureId!==s.id){ sureId=s.id; list(); setTimeout(()=>{ if(sureId===s.id){ sureId=""; list(); } },5000); return; }
        sureId=""; await go("/uninvite",{seat:s.id},s.name+" is removed and that key no longer works."); }; }
      load(); },
    close(){ clearTimeout(t); forget(); }, forget(){ clearTimeout(t); L=[]; sureId=""; if(box){ box.innerHTML=""; box.hidden=true; } } };
})();
window.openInvites=inv.open;
new MutationObserver(()=>{ if(!$id("admin").classList.contains("open")) inv.close(); }).observe($id("admin"),{attributes:true,attributeFilter:["class"]}); // a key never stays on the page

/* The mic: keeps listening through pauses and never sends by itself. Same behaviour as Caelia's avatar page. */
const mic=(()=>{
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition, android=/Android/i.test(navigator.userAgent);
  let rec=null,want=false,kept="",before=null,again=null,tries=0,started=0,quiet=null,settled=null;
  const box=()=>$id("rmText"), say=(t)=>{ const e=$id("rmMicNote"); if(e) e.textContent=t||""; };
  const join=(a,b)=>a&&b?a.trimEnd()+" "+b.trimStart():a||b;
  const put=(t)=>{ const e=box(); if(!e) return; e.value=t.slice(0,4000); draft[room]=e.value; e.style.height="auto"; e.style.height=e.scrollHeight+2+"px"; e.scrollTop=e.scrollHeight; };
  function paint(){ const m=$id("rmMic"), c=$id("rmCancel"); if(!m) return; m.classList.toggle("on",want); m.setAttribute("aria-pressed",want); m.textContent=want?"🎤 Pause":"🎤 Speak"; c.hidden=before===null; }
  function words(rs){ const p=[]; for(let i=0;i<rs.length;i++){ const t=rs[i][0].transcript.trim(); if(!t) continue; const l=p[p.length-1]; if(android&&l&&t.toLowerCase().startsWith(l.toLowerCase())) p[p.length-1]=t; else p.push(t); } return p.join(" "); }
  function still(){ clearTimeout(quiet); quiet=setTimeout(()=>pause("I haven't heard anything for a while, so I paused. Your words are safe."),90000); }
  function listen(){
    if(!want) return; const me=new SR(); rec=me; let heard="";
    me.lang=/^en/i.test(navigator.language||"")?navigator.language:"en-US"; me.interimResults=true; me.continuous=!android;
    me.onresult=ev=>{ if(rec!==me) return; tries=0; heard=words(ev.results); const all=join(kept,heard); put(all); if(want) still(); if(all.length>=4000) pause("That's as much as fits. Press Send, then keep going."); };
    me.onerror=ev=>{ if(rec!==me) return; if(/not-allowed/.test(ev.error)) pause("The microphone is blocked. Allow it in your browser's site settings."); else if(ev.error==="audio-capture") pause("No microphone was found, or another app is using it."); };
    me.onend=()=>{ if(rec!==me) return; rec=null; kept=join(kept,heard); if(settled){ const f=settled; settled=null; f(); } if(!want) return;
      tries=Date.now()-started<700&&!heard?tries+1:0; if(tries>=6) return pause("Voice typing keeps stopping. Your words are safe. Check your internet and try again."); again=setTimeout(listen,tries?300*tries:60); };
    started=Date.now(); try{ me.start(); }catch(e){ rec=null; if(++tries>=6) return pause("Couldn't start listening. Try again."); again=setTimeout(listen,400); }
  }
  function pause(msg){
    if(!want&&!rec) return Promise.resolve(); want=false; clearTimeout(again); clearTimeout(quiet); paint(); if(msg) say(msg); if(!rec) return Promise.resolve();
    return new Promise(ok=>{ const mine=rec, t=setTimeout(()=>{ if(rec===mine){ rec=null; try{ mine.abort(); }catch(e){} } settled=null; ok(); },1500), was=settled; settled=()=>{ clearTimeout(t); if(was) was(); ok(); }; try{ mine.stop(); }catch(e){} });
  }
  document.addEventListener("visibilitychange",()=>{ if(document.hidden) pause("Paused because you left the page. Your words are safe."); });
  return { paint, pause, finish:()=>pause(), off(){ want=false; clearTimeout(again); clearTimeout(quiet); const r=rec; rec=null; before=null; if(r) try{ r.abort(); }catch(e){} },
    done(){ before=null; kept=""; say(""); paint(); const e=box(); if(e) e.style.height="auto"; },
    async tap(){ if(!SR) return say("Voice typing isn't supported here. The mic on your phone's keyboard works too."); if(want) return pause("Paused. Tap Speak to keep going, or press Send."); if(rec) await pause();
      if(before===null) before=box().value; kept=box().value.trim(); want=true; tries=0; paint(); still(); say("Listening… take your time. Press Send when you're done."); listen(); },
    cancel(){ const b=before; const r=rec; rec=null; if(r) try{ r.abort(); }catch(e){} want=false; clearTimeout(again); clearTimeout(quiet); put(b||""); before=null; kept=""; paint(); say("Cancelled. Nothing was sent."); } };
})();
window.openRoom=open_; window.vGuest=(B)=>open_(B,"guest");
// Signing out leaves nothing from any room behind on the page.
window.forgetRooms=()=>{ leaveRoom(); inv.forget(); room=null; S=null; draft={}; sig={}; bookText=""; note=""; bookOpen=false; pick=[]; opened.clear(); put.clear(); };
window.leaveRoom=()=>{ clearTimeout(timer); mic.off(); $id("drawer").classList.remove("wide"); };
})();
