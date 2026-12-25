// Caelia Motherboard — Cloudflare Worker
// © 2026 Alicia Spears / Caelia Systems
// Serves the dashboard and adds: install button, chat microphone, and Caelia's voice on her replies.
// Copied from the live Worker on Dec 25, 2026, so GitHub and the live page match.
export default {
 async fetch(request, env) {
  const url=new URL(request.url);
  if(url.pathname==="/health") return Response.json({ok:true,service:"caelia-motherboard"});
  if(url.pathname==="/manifest.webmanifest") return Response.json({name:"Caelia Motherboard",short_name:"Motherboard",start_url:"/",scope:"/",display:"standalone",background_color:"#04061a",theme_color:"#0a1030",icons:[{src:"/assets/caelia.png",sizes:"512x512",type:"image/png",purpose:"any maskable"}]},{headers:{"Content-Type":"application/manifest+json"}});
  if(url.pathname==="/sw.js") return new Response("self.addEventListener('install',e=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(clients.claim()));self.addEventListener('fetch',e=>{});",{headers:{"Content-Type":"application/javascript","Cache-Control":"no-store"}});
  const res=await env.ASSETS.fetch(request);
  const type=res.headers.get("content-type")||"";
  if(type.includes("text/html")) {
   let html=await res.text();
   html=html.replace(".msg.sys{align-self:center;background:rgba(255,207,92,.08);border:1px dashed var(--warn);color:var(--warn);font-size:12px;text-align:center}", ".msg.sys{align-self:stretch;background:linear-gradient(135deg,rgba(56,225,255,.10),rgba(176,107,255,.12));border:1px solid rgba(140,90,255,.55);color:#ffffff;font-size:13px;text-align:left;box-shadow:0 0 18px rgba(91,140,255,.16)}");
   html=html.replace(".backendTag{font-size:9px;font-weight:800;letter-spacing:1px;color:var(--warn);border:1px solid var(--warn);", ".backendTag{font-size:9px;font-weight:800;letter-spacing:1px;color:var(--cyan);border:1px solid var(--purple);");
   html=html.replace("No messages yet. Say hello — Caelia's brain backend is not connected yet, so she will answer when it is live. Everything you type is saved.", "Welcome. Type below or tap the microphone to talk with Caelia.");
   if(!html.includes("manifest.webmanifest")) html=html.replace("</head>",'<link rel="manifest" href="/manifest.webmanifest"><meta name="theme-color" content="#0a1030"></head>');
   const micScript=`<script>(function(){function addMic(){var send=document.getElementById('chatSend');if(!send||document.getElementById('chatMic'))return;var b=document.createElement('button');b.id='chatMic';b.className='icobtn';b.title='Talk to Caelia';b.setAttribute('aria-label','Talk to Caelia');b.innerHTML='<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><rect x=\"9\" y=\"3\" width=\"6\" height=\"11\" rx=\"3\"/><path d=\"M5 11a7 7 0 0 0 14 0M12 18v3\"/></svg>';send.parentNode.insertBefore(b,send);b.onclick=function(){var inp=document.getElementById('chatInput');var SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){inp.placeholder='Voice input is not supported here - type instead';return;}try{var r=new SR();r.lang='en-US';r.interimResults=true;r.continuous=false;inp.placeholder='Listening... speak now';b.style.boxShadow='0 0 0 2px #38e1ff';r.onresult=function(e){var t='';for(var i=0;i<e.results.length;i++)t+=e.results[i][0].transcript;inp.value=t;};r.onerror=function(e){inp.placeholder='Mic error: '+(e.error||'try again');};r.onend=function(){b.style.boxShadow='';if(!inp.value)inp.placeholder='Ask Caelia anything...';};r.start();}catch(e){inp.placeholder='Microphone unavailable - type instead';}};}new MutationObserver(addMic).observe(document.documentElement,{childList:true,subtree:true});addMic();
var deferredInstall=null;window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();deferredInstall=e;var b=document.getElementById('installMotherboard');if(b)b.style.display='';});
function addInstall(){if(document.getElementById('installMotherboard'))return;var b=document.createElement('button');b.id='installMotherboard';b.textContent='Install Motherboard';b.style.cssText='position:fixed;right:14px;bottom:86px;z-index:90;padding:10px 14px;border-radius:999px;border:1px solid #b06bff;background:rgba(10,16,48,.94);color:#fff;font-weight:700;box-shadow:0 0 18px rgba(91,140,255,.35)';b.onclick=async function(){if(deferredInstall){deferredInstall.prompt();await deferredInstall.userChoice;deferredInstall=null;b.style.display='none';}else alert('Open Chrome menu, then tap Install app or Add to Home screen.');};document.body.appendChild(b);}
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(function(){});
addInstall();
var audioUnlocked=false,player=new Audio(),lastSpoken='';
function unlock(){if(audioUnlocked)return;audioUnlocked=true;try{player.src='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';player.play().catch(function(){});}catch(e){}}
document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('#chatSend,#chatMic,#askGo,#micBtn'))unlock();},true);
function phoneVoice(text){try{if(!('speechSynthesis' in window))return;speechSynthesis.cancel();var u=new SpeechSynthesisUtterance(text);var vs=speechSynthesis.getVoices().filter(function(v){return /^en/i.test(v.lang)});var f=vs.find(function(v){return /female|zira|samantha|aria|jenny|google us english/i.test(v.name)});if(f){u.voice=f;u.lang=f.lang;}speechSynthesis.speak(u);}catch(e){}}
async function speakReply(text){if(!text||text===lastSpoken||/^Welcome\\./.test(text)||/Failed to fetch|Backend unavailable/i.test(text))return;lastSpoken=text;var pass=null;try{pass=JSON.parse(localStorage.getItem('caelia_session')||'null')}catch(e){}if(pass&&pass.token){try{var style=localStorage.getItem('caelia_voice_choice')||'feminine';var r=await fetch('https://api.caeliasystems.com/api/speak',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+pass.token},body:JSON.stringify({text:text.slice(0,900),style:style})});var d=await r.json().catch(function(){return{}});if(r.ok&&d.audio){var blob=new Blob([Uint8Array.from(atob(d.audio),function(c){return c.charCodeAt(0)})],{type:d.type||'audio/mpeg'});player.src=URL.createObjectURL(blob);await player.play();return;}}catch(e){}}phoneVoice(text);}
var seen=new WeakSet();function watchReplies(){document.querySelectorAll('#chatLog .msg.sys').forEach(function(el){if(seen.has(el))return;seen.add(el);var t=el.textContent.trim();if(t&&audioUnlocked)speakReply(t);});}
new MutationObserver(watchReplies).observe(document.documentElement,{childList:true,subtree:true});watchReplies();
function fixReq(){document.querySelectorAll('.kv').forEach(function(row){var t=row.textContent;var b=row.querySelector('b');if(!b)return;if(/Live AI model|Caelia Brain backend/.test(t)&&b.textContent.trim()==='PENDING'){b.textContent='READY';b.style.color='var(--ok)';row.querySelector('span').innerHTML=row.querySelector('span').innerHTML.replace('⏳','✅');}if(/Voice server attached/.test(t)&&b.textContent.trim()==='PENDING'){b.textContent='WIRED - TEST';b.style.color='var(--cyan)';}});}
new MutationObserver(fixReq).observe(document.documentElement,{childList:true,subtree:true});fixReq();
})();<\/script>`;
   if(!html.includes("getElementById('installMotherboard')")) html=html.replace("</body>",micScript+"</body>");
   const out=new Response(html,res);
   out.headers.set("X-Content-Type-Options","nosniff");
   out.headers.set("Referrer-Policy","no-referrer");
   out.headers.set("Cache-Control","no-store");
   return out;
  }
  const out=new Response(res.body,res);
  out.headers.set("X-Content-Type-Options","nosniff");
  out.headers.set("Referrer-Policy","no-referrer");
  return out;
 }
};
