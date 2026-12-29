/* Caelia Motherboard: sidebar banner, the door (Chat Room + Guest Room), Caelia's own movement, and the speech box.
   © 2026 Alicia Spears / Caelia Systems */
(function(){
  "use strict";
  var $=function(q){return document.querySelector(q);};
  var reduce=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  function say(t){ try{ toast(t); }catch(e){} }

  /* ---- 0. Her action buttons live in the sidebar (behind the banner), not under her ---- */
  (function(){
    var cb=$("#caeliaBtns"), side=$("#sidebar"); if(!cb||!side) return;
    var ic=function(p){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>'; };
    var ICONS={ savemem:ic('<path d="M6 3h12v18l-6-4-6 4z"/>'), newtask:ic('<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>'),
      presence:ic('<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>'),
      private:ic('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>') };
    cb.querySelectorAll(".cbtn").forEach(function(b){ var t=b.textContent.trim(); b.title=t; b.classList.add("sidecmd","navitem"); b.innerHTML=(ICONS[b.dataset.cfn]||"")+'<span class="lbl">'+t+'</span>'; });
    side.appendChild(cb);
  })();

  /* ---- 1. Banner: the sidebar stays covered until it is tapped ---- */
  var KEY="caelia_side_open";
  function openSide(){ document.body.classList.add("side-open"); try{ sessionStorage.setItem(KEY,"1"); }catch(e){} }
  try{ if(sessionStorage.getItem(KEY)==="1") document.body.classList.add("side-open"); }catch(e){}
  $("#sideBanner").addEventListener("click",openSide);

  /* ---- 2. The door ---- */
  var panel=$("#doorPanel"), doorBtn=$("#doorBtn"), inside=$("#doorInside");
  function openDoor(){ panel.classList.add("open"); doorBtn.setAttribute("aria-expanded","true"); inside.hidden=false; }
  function closeDoor(){ panel.classList.remove("open"); doorBtn.setAttribute("aria-expanded","false"); inside.hidden=true; }
  doorBtn.addEventListener("click",function(){ panel.classList.contains("open")?closeDoor():openDoor(); });
  $("#doorClose").addEventListener("click",closeDoor);
  $("#goChat").addEventListener("click",function(){ openView("chat"); });
  $("#goGuest").addEventListener("click",function(){ openView("guest"); });
  /* the Chat count tile and any leftover link to these two rooms points at the door instead */
  function nudgeDoor(){ panel.scrollIntoView({behavior:reduce?"auto":"smooth",block:"center"}); openDoor(); }
  window.openRoomsDoor=nudgeDoor;

  /* ---- 2b. Hidden mini-brain: created only while signed in, inside the admin panel, unmarked ---- */
  var PRIVATE_DOOR="https://caeliasystems-brain-production.up.railway.app/private-door";
  function dropMini(){ var m=document.getElementById("miniBrain"); if(m) m.remove(); }
  function addMini(){
    dropMini();
    if(typeof BrainAPI==="undefined"||!BrainAPI.pass) return;
    var card=document.getElementById("brainStatus"); card=card&&card.parentNode; if(!card) return;
    var b=document.createElement("button"); b.id="miniBrain"; b.type="button"; b.setAttribute("aria-label","\u00b7");
    b.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4a3 3 0 0 1 3 3c2.5 0 4 2 4 4.5S17 20 12 20s-7-3.5-7-8.5S7 7 9.5 7A3 3 0 0 1 12 4z"/><path d="M12 4v16"/></svg>';
    b.addEventListener("click",function(){ window.open(PRIVATE_DOOR,"_blank","noopener,noreferrer"); });
    card.appendChild(b);
  }
  if(typeof openAdmin==="function"){ var _oa=openAdmin; window.openAdmin=function(){ var r=_oa.apply(this,arguments); addMini(); return r; }; }
  document.addEventListener("click",function(e){ if(e.target.id==="adminLock"||e.target.id==="adminClose") dropMini(); },true);

  /* ---- 3. Visitors see nothing private ---- */
  function paintOwnerOnly(){
    var me=!!(typeof BrainAPI!=="undefined"&&BrainAPI.pass);
    document.querySelectorAll('#caeliaBtns .cbtn[data-cfn="private"]').forEach(function(b){ b.hidden=!me; b.style.display=me?"":"none"; });
  }
  paintOwnerOnly(); addEventListener("caelia-signed-in",paintOwnerOnly); addEventListener("caelia-signed-out",paintOwnerOnly);

  /* ---- 4. Caelia moves on her own ---- */
  var core=$("#sunCore");
  if(core&&!reduce){
    core.style.transition="translate 4.2s ease-in-out, rotate 4.2s ease-in-out";
    var rnd=function(a,b){ return a+Math.random()*(b-a); };
    var wander=function(){
      var away=core.classList.contains("away");
      if(!document.hidden&&!away){
        var r=30;
        core.style.translate=rnd(-r,r).toFixed(1)+"px "+rnd(-r*.8,r*.8).toFixed(1)+"px";
        core.style.rotate=rnd(-3,3).toFixed(1)+"deg";
      } else { core.style.translate="0px 0px"; core.style.rotate="0deg"; }
      setTimeout(wander,rnd(3600,6200));
    };
    setTimeout(wander,900);
  }

  /* ---- 5. Speech box at the bottom ---- */
  /* the talk box never covers the end of a page: everything that scrolls leaves room for it, whatever its height */
  var dock=$("#speechDock"), room=function(){ document.documentElement.style.setProperty("--dock",dock.offsetHeight+"px"); };
  room(); if(window.ResizeObserver) new ResizeObserver(room).observe(dock);
  var reply=$("#dockReply"), inp=$("#dockInput"), sendBtn=$("#dockSend");
  function grow(){ inp.style.height="auto"; inp.style.height=Math.min(inp.scrollHeight,90)+"px"; }
  inp.addEventListener("input",grow);
  function showReply(t,busy){ reply.textContent=t; reply.classList.toggle("busy",!!busy); reply.scrollTop=0; }
  async function send(text){
    var t=(text!==undefined?text:inp.value).trim(); if(!t) return;
    inp.value=""; grow(); sendBtn.disabled=true; showReply("…",true);
    try{
      if(!BrainAPI.pass){ showReply("Caelia answers her owner and invited guests. The Guest Room is through the door."); sendBtn.disabled=false; return; }
      state.chat.push({who:"u",text:t}); save();
      var r=await BrainAPI.chat(t), out;
      if(r.ok) out=r.reply||r.answer||r.note||"Caelia received the message.";
      else out=r.note||"Caelia could not be reached just now. Your message is saved here.";
      state.chat.push({who:"sys",text:out}); save(); showReply(out);
      try{ logActivity("💬","Chat with Caelia: "+t.slice(0,34)); }catch(e){}
      try{ BrainAPI.speak(out); }catch(e){}
    }catch(e){ showReply("Caelia could not be reached just now."); }
    sendBtn.disabled=false;
  }
  sendBtn.addEventListener("click",function(){ send(); });
  inp.addEventListener("keydown",function(e){ if(e.key==="Enter"&&!e.shiftKey){ e.preventDefault(); send(); } });

  async function copyText(t){
    if(!t) return false;
    try{ await navigator.clipboard.writeText(t); return true; }catch(e){}
    try{ var ta=document.createElement("textarea"); ta.value=t; ta.style.position="fixed"; ta.style.opacity="0"; document.body.appendChild(ta); ta.select();
      var ok=document.execCommand("copy"); document.body.removeChild(ta); return ok; }catch(e){ return false; }
  }
  $("#dockCopy").addEventListener("click",async function(){
    var sel=(window.getSelection&&String(getSelection()))||"";
    var t=sel.trim()||reply.textContent;
    say(await copyText(t)?(sel.trim()?"Copied the part you selected.":"Copied."):"Could not copy. Select the words and use your phone's copy.");
  });
  $("#dockPaste").addEventListener("click",async function(){
    try{ var t=await navigator.clipboard.readText();
      if(t){ var s=inp.selectionStart||inp.value.length; inp.value=inp.value.slice(0,s)+t+inp.value.slice(inp.selectionEnd||s); grow(); inp.focus(); return; }
    }catch(e){}
    inp.focus(); say("Press and hold in the box, then choose Paste.");
  });

  /* the search bar in the header talks through the same box */
  var ask=$("#askInput"), go=$("#askGo");
  function askViaDock(){ var q=ask.value.trim(); if(!q) return; ask.value=""; send(q); }
  go.onclick=askViaDock; ask.onkeydown=function(e){ if(e.key==="Enter") askViaDock(); };
  /* any other link to these two rooms leads to the door; the Chat circle around Caelia opens her chat */
  document.addEventListener("click",function(e){
    var el=e.target.closest&&e.target.closest('[data-view="chat"],[data-view="guest"]');
    if(el&&!el.closest("#doorPanel")&&!el.closest("#drawer")&&!el.closest("#sunStage")){ e.stopPropagation(); e.preventDefault(); nudgeDoor(); }
  },true);
})();
