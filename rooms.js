"use strict";
/* Caelia's Classroom, the Strategy Room and the Guest Room, on the Motherboard.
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
.rm-log{max-height:46vh;overflow-y:auto;display:flex;flex-direction:column}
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
let room=null, S=null, timer=null, pick=[], draft={}, note="", bookOpen=false, bookText="", opened=new Set(), sig={}, sure="", busy=false;
const live=()=>room&&drawerView===room&&$id("drawer").classList.contains("open");
const api=(p,b)=>BrainAPI.request("/rooms/"+room+p,b,b===undefined?"GET":"POST");
const err=(r)=>/UNAUTHORIZED|Owner/i.test(r.note||"")?"Please sign in again.":r.note&&!/^(HTTP|Failed to fetch)/.test(r.note)?r.note:"Couldn't reach the room. Check your internet and try again.";
const set=(id,html)=>{ if(sig[id]!==html){ sig[id]=html; const e=$id(id); if(e) e.innerHTML=html; } }; // redraw only what changed, so typing is never disturbed
const who=(id)=>id==="alicia"?"You":(S.seats.find(s=>s.id===id)||{name:"A guest who was removed"}).name;
const when=(ts)=>new Date(ts).toLocaleString([], {month:"short",day:"numeric",hour:"numeric",minute:"2-digit"});

function signIn(B){
  clearTimeout(timer);
  B.innerHTML=`<div class="rm"><div class="card"><h4>Sign in</h4><p style="margin-bottom:8px">This room is for you. Use your Motherboard password.</p>
    <input class="tinput" id="rmPw" type="password" autocomplete="current-password" aria-label="Password"><button class="btn" id="rmIn" style="margin-top:8px">Sign in</button><p id="rmErr" role="status" style="margin-top:8px"></p></div></div>`;
  const go=async()=>{ const r=await BrainAPI.login($id("rmPw").value); if(r.ok) return open_(B,room); $id("rmErr").textContent=r.status===401?"That password didn't work.":"Couldn't sign in. Try again."; };
  $id("rmIn").onclick=go; $id("rmPw").onkeydown=e=>{ if(e.key==="Enter") go(); };
}
function open_(B,r){
  if(room!==r){ mic.off(); pick=[]; note=""; bookOpen=false; opened.clear(); }
  room=r; S=null; sig={}; $id("drawer").classList.add("wide");
  if(!BrainAPI.pass) return signIn(B);
  B.innerHTML=`<div class="rm"><p id="rmNote" role="status"></p><div id="rmSeats" class="rm-seats"></div><div id="rmGuest"></div><div id="rmWait"></div>
    <div class="card"><h4>Talk</h4><div id="rmLog" class="rm-log" aria-live="polite"></div><div id="rmTo" class="rm-to"></div>
      <div class="rm-say"><textarea class="tinput" id="rmText" rows="2" maxlength="4000" placeholder="Say it once. Everyone hears you." aria-label="Message"></textarea>
      <button class="btn ghost mic" id="rmMic" type="button">🎤 Speak</button><button class="btn ghost" id="rmCancel" type="button" hidden>Cancel</button><button class="btn" id="rmSend" type="button">Send</button></div>
      <p id="rmMicNote" role="status" style="margin-top:6px"></p></div>
    <div class="card"><h4>New card</h4><input class="tinput" id="rmCard" maxlength="200" placeholder="Jot it down" aria-label="New card">
      <textarea class="tinput" id="rmDetail" rows="2" maxlength="4000" placeholder="Details (optional)" aria-label="Card details" style="margin-top:8px"></textarea>
      <div class="rowflex" style="margin-top:8px;flex-wrap:wrap"><select class="tinput" id="rmCol" aria-label="Column" style="flex:1 1 180px;width:auto"></select><button class="btn" id="rmAdd" type="button">Add card</button></div></div>
    <div id="rmBoard" class="rm-board"></div><div id="rmFoot"></div><div class="card"><div id="rmBook"></div></div></div>`;
  $id("rmText").value=draft[r]||"";
  $id("rmText").oninput=()=>{ draft[room]=$id("rmText").value; };
  $id("rmText").onfocus=()=>mic.pause("Paused so you can fix it. Tap Speak to keep going.");
  $id("rmSend").onclick=send; $id("rmMic").onclick=()=>mic.tap(); $id("rmCancel").onclick=()=>mic.cancel();
  $id("rmAdd").onclick=async()=>{ const t=$id("rmCard").value.trim(); if(!t) return tell("Write something on the card first.");
    if(await post("/cards",{title:t,detail:$id("rmDetail").value.trim(),col:$id("rmCol").value})){ $id("rmCard").value=""; $id("rmDetail").value=""; tell("Card added."); } };
  if(r==="guest") $id("rmGuest").innerHTML=`<div class="card"><h4>Invite a guest</h4><p style="margin-bottom:8px"><small>They only ever see what is said to them in this room. Not your board, workbook or any other room. Caelia comes in here without her memory, core or tools.</small></p>
    <div class="rowflex" style="flex-wrap:wrap"><input class="tinput" id="rmGName" maxlength="40" placeholder="Name" aria-label="Guest name" style="flex:1 1 160px;width:auto"><select class="tinput" id="rmGKind" aria-label="Kind of guest" style="width:auto"><option value="person">Person</option><option value="company">Company</option><option value="AI">AI</option></select><button class="btn" id="rmInvite" type="button">Make invitation</button></div><div id="rmKey"></div></div>`;
  if(r==="guest") $id("rmInvite").onclick=async()=>{ const name=$id("rmGName").value.trim(), kind=$id("rmGKind").value; if(!name) return tell("Give the guest a name."); const d=await post("/invite",{name,kind}); if(!d) return;
    $id("rmGName").value=""; const link=BrainAPI.endpoint.replace(/\/api\/?$/,"")+"/guest#"+d.key, give=kind==="AI"?d.key:link;
    $id("rmKey").innerHTML=`<p style="margin-top:10px"><b>${esc(d.name)}'s ${kind==="AI"?"key":"link"}</b>, shown only this once. Send it to them yourself. Anyone who has it can come in as ${esc(d.name)}.</p><input class="tinput" id="rmGive" readonly aria-label="Invitation"><button class="btn sm ghost" id="rmCopy" type="button" style="margin-top:8px">Copy</button>`;
    $id("rmGive").value=give; $id("rmCopy").onclick=async()=>{ try{ await navigator.clipboard.writeText(give); $id("rmCopy").textContent="Copied"; }catch(e){ $id("rmGive").select(); } }; };
  mic.paint(); setTimeout(load,0); // the panel is marked open just after this runs
}
function tell(t){ note=t||""; const e=$id("rmNote"); if(e) e.textContent=note; }
async function load(){
  clearTimeout(timer); if(!live()) return mic.pause();
  const asked=room; const r=await api(""); if(!live()||room!==asked) return;
  if(!r.ok){ if(/UNAUTHORIZED/i.test(r.note||"")){ BrainAPI.logout(); return signIn($id("drawerBody")); } tell(err(r)); timer=setTimeout(load,8000); return; }
  if(note.startsWith("Couldn't reach")) tell("");
  const first=!S; S=r; paint(first);
  const moving=S.talk.some(m=>m.waitingOn&&m.waitingOn.length)||S.cards.some(c=>c.busy);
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
    const r=await post("/say",{text:t,to:pick}); if(r){ $id("rmText").value=""; draft[room]=""; mic.done(); const l=$id("rmLog"); if(l) l.scrollTop=l.scrollHeight; }
  }finally{ const b=$id("rmSend"); if(b) b.disabled=false; }
}
const btn=(act,id,label,cls)=>`<button class="btn sm ${cls===undefined?"ghost":cls}" type="button" data-a="${act}" data-id="${esc(id)}">${label}</button>`;
function cardHTML(c){
  const wait=c.claim, k=c.id;
  const body=(c.detail?`<p>${esc(c.detail)}</p>`:"")+(c.gap?`<p><small>Still unclear:</small> ${esc(c.gap)}</p>`:"")+
    (c.working&&c.working.length?`<p><small>What's working</small>\n${c.working.map(x=>"• "+esc(x)).join("\n")}</p>`:"")+(c.notWorking&&c.notWorking.length?`<p><small>What's not working</small>\n${c.notWorking.map(x=>"• "+esc(x)).join("\n")}</p>`:"")+
    c.log.map(l=>`<p><small>${esc(l.who)}, ${when(l.ts)}</small>\n${esc(l.text)}</p>`).join("");
  const study=room==="classroom"?btn("work:claude",k,"Study with Claude")+btn("work:gpt",k,"Study with GPT")+btn("work:self",k,"Study by herself"):btn("work:any",k,"Work on this together");
  const acts=c.busy?"<small>Working on it now…</small>":wait?"":(c.col==="anything"||room==="guest"?"":study)+btn("yes",k,"Close: Yes")+btn("no",k,"Close: No");
  const move=c.busy?"":`<select class="tinput" data-move="${esc(k)}" aria-label="Move card" style="width:auto;font-size:13.5px"><option value="">Move to…</option>${S.columns.filter(x=>x.id!==c.col&&!(room==="classroom"&&x.id==="learned")).map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join("")}</select>`+btn("delete",k,sure===k?"Tap again to delete for good":"Delete");
  return `<details class="rm-card" data-card="${esc(k)}" ${opened.has(k)?"open":""}><summary><b>#${c.n}</b> ${esc(c.title)}${wait?"<br><small>Waiting for you, at the top</small>":""}${c.problem?`<br><small style="color:var(--warn)">Stopped: ${esc(c.problem)}</small>`:""}${c.busy?"<br><small>Working on it now…</small>":""}</summary>${body}<div class="acts">${acts}${move}</div></details>`;
}
function paint(first){
  set("rmSeats",S.seats.map(s=>`<div class="rm-seat ${s.open?"":"out"}"><b>${esc(s.name)}</b>${s.guest?`<small>Guest, ${esc(s.guest)}</small>`:""}<span class="st ${/Failed|Not/.test(s.status)?"bad":""}">${esc(s.status)}${s.why?": "+esc(s.why):""}</span><button type="button" data-door="${esc(s.id)}" data-open="${s.open?"":"1"}">${s.open?"Send out":"Let in"}</button>${s.guest?` <button type="button" data-gone="${esc(s.id)}">${sure===s.id?"Tap again: key stops for good":"Remove"}</button>`:""}</div>`).join("")+`<div class="rm-seat"><b>Alicia</b><span class="st">You hold the doors</span></div>`);
  set("rmWait",(S.cards.some(c=>c.claim)||S.secretary.length)?`<div class="card" style="border-color:var(--pink)"><h4>Waiting for you</h4>`+
    S.cards.filter(c=>c.claim).map(c=>`<div class="rm-card"><b>#${c.n} ${esc(c.title)}</b><p>${room==="classroom"?"She says she learned: ":"Suggested solution: "}${esc(c.claim.solution||c.claim.bullet)}</p><small>Checked by: ${esc(c.claim.checkedBy)}. AI can be wrong.</small>
      <div class="acts">${btn("yes",c.id,room==="classroom"?"Yes, she learned it":"Yes, solved","")}${btn("no",c.id,"No")}${btn("notyet",c.id,"Not yet, keep working")}</div></div>`).join("")+
    S.secretary.map(c=>`<div class="rm-card"><b>Secretary:</b> #${c.n} ${esc(c.title)} is closed. Keep the details, or just the one-line answer?<div class="acts">${btn("keep",c.id,"Keep the details","")}${btn("shrink",c.id,sure===c.id?"Tap again: details are deleted for good":"Just the one line")}</div></div>`).join("")+`</div>`:"");
  const log=$id("rmLog"), end=first||log.scrollHeight-log.scrollTop-log.clientHeight<60;
  set("rmLog",S.talk.map(m=>`<div class="msg ${m.from==="alicia"?"u":"c"}"><i>${esc(who(m.from))}${m.private?" · private with "+esc(m.heard.map(who).join(" and ")):""} · ${when(m.ts)}</i>${esc(m.text)}</div>`+
    (m.waitingOn&&m.waitingOn.length?`<p style="margin-bottom:8px"><small>Waiting on ${esc(m.waitingOn.map(who).join(", "))}…</small></p>`:"")+
    Object.entries(m.failed||{}).map(([s,w])=>`<p style="margin-bottom:8px"><small style="color:var(--warn)">${esc(who(s))} ${esc(w)}.</small> <button class="btn sm ghost" type="button" data-retry="${esc(m.id)}" data-seat="${esc(s)}">Try again</button></p>`).join("")).join("")||`<p><small>Nothing said yet. Say something and everyone in the room hears it.</small></p>`);
  if(end) log.scrollTop=log.scrollHeight;
  pick=pick.filter(p=>S.seats.some(s=>s.id===p&&s.open));
  set("rmTo",`<button type="button" data-to="" class="${pick.length?"":"on"}" aria-pressed="${!pick.length}">Everyone</button>`+S.seats.filter(s=>s.open).map(s=>`<button type="button" data-to="${s.id}" class="${pick.includes(s.id)?"on":""}" aria-pressed="${pick.includes(s.id)}">Only ${esc(s.name.replace(/ \(.*/,""))}</button>`).join("")+(pick.length?`<small style="align-self:center">Private: the others won't see this.</small>`:""));
  set("rmCol",S.columns.filter(c=>!(room==="classroom"&&c.id==="learned")).map(c=>`<option value="${c.id}">${esc(c.name)}</option>`).join(""));
  set("rmBoard",S.columns.map(c=>{ const l=S.cards.filter(x=>x.col===c.id); return `<div class="rm-col"><h4>${esc(c.name)} (${l.length})</h4>${l.map(cardHTML).join("")||"<small>Empty</small>"}</div>`; }).join(""));
  set("rmFoot",`<div class="card"><div class="rm-line"><span>Answers used today</span><b>${S.used} of ${S.max}</b></div>
    ${room==="guest"?"<small>When a guest speaks, Caelia answers once. Claude and GPT speak here only when you ask them.</small>":`<div class="rm-line" style="margin-top:10px"><span>Let them work on cards while I'm away<br><small>Up to ${S.awayMax} cards a day (${S.awayUsed} today). Uses your AI credit.</small></span><button class="btn ${S.away?"":"ghost"}" type="button" data-away="${S.away?"":"1"}" aria-pressed="${S.away}">${S.away?"On":"Off"}</button></div>`}</div>`);
  paintBook();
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
  if(d.door!==undefined) return void post("/door",{seat:d.door,open:!!d.open});
  if(d.gone){ if(sure!==d.gone){ sure=d.gone; paint(); setTimeout(()=>{ if(sure===d.gone){ sure=""; if(live()&&S) paint(); } },5000); return; } sure=""; return void post("/uninvite",{seat:d.gone}); }
  if(d.away!==undefined) return void post("/away",{on:!!d.away});
  if(d.retry) return void post("/retry",{id:d.retry,seat:d.seat});
  if(d.to!==undefined){ pick=!d.to?[]:pick.includes(d.to)?pick.filter(x=>x!==d.to):pick.concat(d.to); return paint(); }
  if(d.book){ if(d.book==="see"&&bookOpen){ bookOpen=false; return paintBook(); } const r=await api("/workbook"); if(!r.ok) return tell(err(r)); bookText=r.text;
    if(d.book==="see"){ bookOpen=true; paintBook(); } else { const a=document.createElement("a"); a.href=URL.createObjectURL(new Blob([r.text],{type:"text/plain"})); a.download=S.book.replace(/ /g,"-")+".txt"; a.click(); } }
});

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
window.vClassroom=(B)=>open_(B,"classroom"); window.vStrategy=(B)=>open_(B,"strategy"); window.vGuest=(B)=>open_(B,"guest");
window.leaveRoom=()=>{ clearTimeout(timer); mic.off(); $id("drawer").classList.remove("wide"); };
})();
