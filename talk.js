/* Caelia's voice and the microphones on the Motherboard.
   © 2026 Alicia Spears / Caelia Systems
   - The mic keeps listening through pauses until Alicia taps it again or presses Send. It never sends by itself.
   - Each answer is spoken once. Opening a chat never reads old messages again.
   - Stars and other typing marks are shown as bold words and lists, and are never read aloud.
   - The speaker button really turns her voice off, and stops her at once. */
(function(){
  "use strict";
  const $t=(id)=>document.getElementById(id);
  /* ---- words ---- */
  const plain=(t)=>String(t||"").replace(/```[\s\S]*?```/g," ").replace(/\[([^\]]+)\]\((?:https?:)?[^)]*\)/g,"$1").replace(/^\s*(?:#{1,6}|>|[-*•])\s+/gm,"").replace(/^\s*[-*_]{3,}\s*$/gm,"").replace(/\*+|`+|(^|\s)_+|_+(?=\s|[.,!?]|$)/g,"$1").replace(/\s*\|\s*/g,", ").replace(/https?:\/\/(?:www\.)?([^\s/]+)\S*/g,"$1").replace(/[ \t]+/g," ").replace(/\n{2,}/g,"\n").trim();
  const pretty=(t)=>esc(String(t||"")).replace(/^\s*#{1,6}\s+(.+)$/gm,"<b>$1</b>").replace(/^\s*[-*•]\s+/gm,"• ").replace(/\*\*([^*\n]+)\*\*/g,"<b>$1</b>").replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,!?]|$)/g,"$1$2").replace(/`([^`\n]+)`/g,"$1").replace(/\n/g,"<br>");
  window.sayPlain=plain; window.showPretty=pretty;
  /* ---- her voice ---- */
  if(!state.voiceSet){ state.voiceSet=true; state.voiceOut=true; save(); } // she could already be heard; now the button shows it and can stop it
  const player=new Audio(); let turn=0, woken=false, url="";
  const wake=()=>{ if(woken) return; woken=true; player.src="data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA="; player.play().catch(()=>{ woken=false; }); };
  document.addEventListener("click",wake,true);
  const talking=()=>!player.paused&&!!url||("speechSynthesis" in window&&speechSynthesis.speaking);
  function hush(){ turn++; try{ player.pause(); }catch(e){} if(url){ URL.revokeObjectURL(url); url=""; } if("speechSynthesis" in window) speechSynthesis.cancel(); }
  function parts(t){ const out=[]; let rest=t; while(rest.length>600){ let at=-1; for(const m of rest.slice(0,600).matchAll(/[.!?…]\s/g)) at=m.index+1; if(at<80) at=rest.lastIndexOf(" ",600); if(at<80) at=600; out.push(rest.slice(0,at).trim()); rest=rest.slice(at).trim(); } if(rest) out.push(rest); return out.slice(0,6); }
  const phone=(t)=>new Promise(ok=>{ if(!("speechSynthesis" in window)) return ok(); const u=new SpeechSynthesisUtterance(t), v=speechSynthesis.getVoices().filter(x=>/^en/i.test(x.lang)).find(x=>/female|zira|samantha|aria|jenny|google us english/i.test(x.name)); if(v){ u.voice=v; u.lang=v.lang; } u.onend=u.onerror=ok; speechSynthesis.speak(u); });
  const own=(t)=>BrainAPI.pass?BrainAPI.request("/speak",{text:t,style:localStorage.getItem("caelia_voice_choice")||"feminine"}).then(r=>r.ok&&r.audio?new Blob([Uint8Array.from(atob(r.audio),c=>c.charCodeAt(0))],{type:r.type||"audio/mpeg"}):null).catch(()=>null):Promise.resolve(null);
  async function say(text){
    hush(); const mine=turn, list=parts(plain(text)); if(!state.voiceOut||!list.length) return {ok:false};
    let next=own(list[0]);
    for(let i=0;i<list.length;i++){ const blob=await next; if(mine!==turn) return {ok:true}; next=list[i+1]?own(list[i+1]):null; // the next part is made while this one plays
      if(!blob) await phone(list[i]); else { url=URL.createObjectURL(blob); player.src=url; const ended=new Promise(ok=>{ player.onended=player.onerror=player.onpause=ok; }); try{ await player.play(); await ended; }catch(e){ if(mine===turn) await phone(list[i]); } if(mine===turn&&url){ URL.revokeObjectURL(url); url=""; } }
      if(mine!==turn) return {ok:true}; }
    return {ok:true};
  }
  BrainAPI.speak=say; window.hushCaelia=hush;
  const paintSpeaker=()=>{ const b=$t("speakToggle"); if(!b) return; b.style.boxShadow=state.voiceOut?"var(--glow-c)":""; b.style.opacity=state.voiceOut?"":".5"; b.setAttribute("aria-pressed",!!state.voiceOut); b.title=state.voiceOut?"Her voice is on. Tap to turn it off.":"Her voice is off. Tap to turn it on."; b.setAttribute("aria-label",b.title); };
  window.setVoice=(on)=>{ state.voiceOut=!!on; save(); if(!on) hush(); paintSpeaker(); toast(on?"Her voice is on.":"Her voice is off."); };
  $t("speakToggle").onclick=()=>{ if(talking()){ hush(); return toast("Stopped. Tap again to turn her voice off."); } setVoice(!state.voiceOut); };
  paintSpeaker();
  /* ---- the microphone: one at a time, listens through pauses ---- */
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition, android=/Android/i.test(navigator.userAgent), ICON='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
  let rec=null, want=null, kept="", again=null, quiet=null, tries=0, began=0;
  const join=(a,b)=>a&&b?a.trimEnd()+" "+b.trimStart():a||b;
  const words=(rs)=>{ const p=[]; for(let i=0;i<rs.length;i++){ const t=rs[i][0].transcript.trim(); if(!t) continue; const l=p[p.length-1]; if(android&&l&&t.toLowerCase().startsWith(l.toLowerCase())) p[p.length-1]=t; else p.push(t); } return p.join(" "); };
  const light=(b,on)=>{ if(!b) return; b.setAttribute("aria-pressed",!!on); b.style.boxShadow=on?"0 0 0 2px #38e1ff, 0 0 16px #38e1ff":""; b.style.color=on?"#38e1ff":""; };
  function stop(msg){ const w=want; want=null; clearTimeout(again); clearTimeout(quiet); if(w) light(w.btn,false); const r=rec; rec=null; if(r) try{ r.onresult=r.onend=r.onerror=null; r.abort(); }catch(e){} if(msg) toast(msg); }
  const still=()=>{ clearTimeout(quiet); quiet=setTimeout(()=>stop("I paused the mic because it was quiet. Your words are safe."),90000); };
  function listen(){
    if(!want) return; const me=new SR(), w=want; rec=me; let heard=""; me.lang=/^en/i.test(navigator.language||"")?navigator.language:"en-US"; me.interimResults=true; me.continuous=!android;
    me.onresult=(e)=>{ if(rec!==me) return; tries=0; heard=words(e.results); const b=w.box(); if(!b) return stop(); b.value=join(kept,heard).slice(0,4000); b.dispatchEvent(new Event("input")); b.scrollTop=b.scrollHeight; still(); };
    me.onerror=(e)=>{ if(rec!==me) return; if(/not-allowed|service-not/.test(e.error)) stop("The microphone is blocked. Allow it in your browser's site settings."); else if(e.error==="audio-capture") stop("No microphone was found, or another app is using it."); };
    me.onend=()=>{ if(rec!==me) return; rec=null; kept=join(kept,heard); if(want!==w) return; const b=w.box(); if(!b||!b.isConnected) return stop(); tries=Date.now()-began<700&&!heard?tries+1:0; if(tries>=6) return stop("Voice typing keeps stopping. Your words are safe. Check your signal and tap the mic again."); again=setTimeout(listen,tries?300*tries:60); };
    began=Date.now(); try{ me.start(); }catch(e){ rec=null; if(++tries>=6) return stop("The mic couldn't start. Try again."); again=setTimeout(listen,400); }
  }
  function tap(btn,box){ if(!SR) return toast("Voice typing isn't supported here. The mic on your phone's keyboard works too."); if(want&&want.btn===btn) return stop("Mic off. Your words are in the box."); stop(); hush(); const b=box(); kept=b?b.value.trim():""; want={btn,box}; tries=0; light(btn,true); still(); toast("Listening. Take your time, then press Send."); listen(); }
  window.micStop=()=>stop();
  document.addEventListener("visibilitychange",()=>{ if(document.hidden&&want) stop("Mic paused because you left the page. Your words are safe."); });
  $t("micBtn").onclick=function(){ tap(this,()=>$t("askInput")); };
  const dock=$t("dockInput"); if(dock&&!$t("dockMic")){ const b=document.createElement("button"); b.type="button"; b.id="dockMic"; b.className="dockbtn"; b.title="Talk to Caelia"; b.setAttribute("aria-label","Talk to Caelia"); b.innerHTML=ICON; dock.after(b); b.onclick=()=>tap(b,()=>$t("dockInput")); }
  window.chatMicHTML=`<button class="icobtn" type="button" id="chatMic" title="Talk to Caelia" aria-label="Talk to Caelia">${ICON}</button>`;
  document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("#chatMic"); if(b) tap(b,()=>$t("chatInput")); });
})();
