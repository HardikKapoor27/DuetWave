document.head.append(el('style',`
body{background:radial-gradient(circle at 20% 0,#ffffff22,transparent 50%),var(--bg);min-height:100vh}
#amb{position:fixed;inset:-60px;z-index:-1;background:center/cover;filter:blur(50px) brightness(.45);transition:background-image 1s}
section{background:color-mix(in srgb,var(--panel) 82%,transparent);backdrop-filter:blur(14px)}
#karaoke{max-height:230px;overflow:auto;text-align:center;scroll-behavior:smooth}#karaoke p{opacity:.4;font-size:20px;padding:4px}#karaoke p.on{opacity:1;color:var(--hot);font-size:28px;font-weight:800}
textarea{width:100%;background:transparent;color:inherit;border:1px solid #5465bd;border-radius:8px;padding:8px}
#story{position:fixed;inset:0;z-index:20;display:grid;place-content:center;justify-items:center;gap:16px;padding:24px;background:linear-gradient(150deg,#ff4f9a,#4b2bbf 55%,#0d8f8a);text-align:center}
#story h2{font-size:clamp(34px,8vw,72px);line-height:1.1;overflow-wrap:anywhere}.talk{outline:3px solid #5dff9b}`));
const amb=el('div');amb.id='amb';document.body.append(amb);
const box=(title,html)=>{const s=el('section');s.innerHTML='<h2>'+title+'</h2>'+html;$('stage').parentNode.append(s);return s};

/* Karaoke: users paste their own timed (LRC) or plain lyrics; shared with the room */
box('Karaoke','<div id="karaoke"><p>Paste lyrics for the current song.</p></div><textarea id="lrc" rows="3" placeholder="[00:12.50] line one (timed LRC highlights in sync)"></textarea><div class="row"><button id="share">Share with room</button><button id="party">Full screen</button></div>');
const sheets={};let shown='',lines=[];
$('share').onclick=()=>{const c=current(),t=$('lrc').value.trim().slice(0,8000);if(!c||!t)return;send({t:'chat',text:'added karaoke lyrics for '+c.title,lrc:t,v:c.v});$('lrc').value=''};
$('party').onclick=()=>$('karaoke').parentNode.requestFullscreen?.();
const line0=addLine;addLine=m=>{if(typeof m.lrc==='string'){sheets[m.v]=m.lrc;shown=''}line0(m)};
setInterval(()=>{
  const c=current();if(!c)return;
  amb.style.backgroundImage=`url(https://i.ytimg.com/vi/${encodeURIComponent(c.v)}/hqdefault.jpg)`;
  if(shown!==c.v){shown=c.v;lines=(sheets[c.v]||'No lyrics yet for this song.').split('\n').map(l=>{const m=l.match(/^\[(\d+):(\d+(?:\.\d+)?)\](.*)/);return m?{at:+m[1]*60+ +m[2],text:m[3]}:{text:l}});$('karaoke').replaceChildren(...lines.map(l=>el('p',l.text||'♪')))}
  let i=-1;lines.forEach((l,n)=>{if(l.at<=now())i=n});
  const p=$('karaoke').children[i];
  if(p&&!p.classList.contains('on')){$('karaoke').querySelector('.on')?.classList.remove('on');p.classList.add('on');$('karaoke').scrollTop=p.offsetTop-$('karaoke').offsetTop-90}
},300);

/* Game: timed rounds, hints, speed points and a leaderboard (run by the person who starts it) */
let round=null;const scores={};
const say=text=>send({t:'chat',text});
const finish=(winner)=>{if(!round)return;const r=round;round=null;clearTimeout(r.hint);clearTimeout(r.end);
  if(winner){const pts=Math.max(10,100-Math.floor((Date.now()-r.start)/600));scores[winner]=(scores[winner]||0)+pts;say('🎉 '+winner+' got "'+r.a+'" for '+pts+' points')}else say('⏱ Time is up. It was "'+r.a+'"');
  say('🏆 '+(Object.entries(scores).sort((a,b)=>b[1]-a[1]).map(([n,p],i)=>(i+1)+'. '+n+' '+p).join(' | ')||'No points yet'))};
const clean=t=>t.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu,'');
$('quiz').onclick=()=>{const a=$('answer').value.trim(),c=$('clue').value.trim();if(!clean(a)||!c||round)return;$('answer').value=$('clue').value='';
  round={a,start:Date.now(),hint:setTimeout(()=>say('💡 Hint: '+a.replace(/(?<=\S)\S/g,'_')),25000),end:setTimeout(()=>finish(),60000)};say('🎵 60 seconds. Guess the song: '+c)};
const recv0=receive;receive=m=>{recv0(m);if(round&&m.t==='chat'&&!m.sys&&m.name!==me&&clean(m.text).includes(clean(round.a)))finish(m.name)};

/* Voice: speaking glow, per-friend volume, music ducking, hold T to talk */
let ac,n=0;const meters=new Set();
$('voice').addEventListener('click',()=>{ac??=new AudioContext();ac.resume()});
const hear0=hear;hear=call=>{hear0(call);const audio=$('audios').lastChild,row=el('div','Friend '+(++n)+' ','row'),v=el('input');v.type='range';v.max=100;v.value=100;v.oninput=()=>audio.volume=v.value/100;row.append(v);$('audios').append(row);
  call.on('stream',s=>{if(!ac)return;const an=ac.createAnalyser();an.fftSize=256;ac.createMediaStreamSource(s).connect(an);meters.add({an,row})});call.on('close',()=>row.remove())};
let ducked=false;
setInterval(()=>{let talking=false;meters.forEach(x=>{if(!x.row.isConnected)return meters.delete(x);const d=new Uint8Array(128);x.an.getByteFrequencyData(d);const on=d.reduce((a,b)=>a+b,0)/128>18;x.row.classList.toggle('talk',on);talking||=on});
  if(ready&&talking!==ducked){ducked=talking;player.setVolume($('vol').value*(talking?.3:1))}},150);
const ptt=(e,on)=>{if(e.key.toLowerCase()==='t'&&mic&&!e.target.matches('input,textarea')&&$('mute').textContent==='Unmute')mic.getAudioTracks()[0].enabled=on};
addEventListener('keydown',e=>{ptt(e,true);if(e.code==='Space'&&!e.target.matches('input,textarea,button,select')&&$('gate').hidden){e.preventDefault();act('toggle')}});
addEventListener('keyup',e=>ptt(e,false));

/* Wrapped as an animated story with a downloadable share card */
$('wrapped').onclick=async()=>{
  const d=await load();if(!d)return;
  const of=k=>d.filter(x=>x.kind===k),best=a=>{const c={};a.forEach(v=>c[v]=(c[v]||0)+1);return Object.entries(c).sort((x,y)=>y[1]-x[1])[0]?.[0]||'Not enough data'};
  const days=new Set(d.map(x=>new Date(x.at).toDateString()));let streak=0;for(const t=new Date();days.has(t.toDateString());t.setDate(t.getDate()-1))streak++;
  const cards=[['Minutes together',of('minute').length],['Your song',best(of('play').map(x=>x.body))],['Top DJ',best(of('play').map(x=>x.name))],['Messages sent',of('chat').length],['Day streak',streak]];
  let i=0;const s=el('div');s.id='story';document.body.append(s);
  const show=()=>{const [k,v]=cards[i],next=el('button',i<cards.length-1?'Next':'Close'),dl=el('button','Save card');
    next.onclick=()=>++i<cards.length?show():s.remove();
    dl.onclick=()=>{const c=el('canvas');c.width=c.height=1080;const g=c.getContext('2d');g.fillStyle='#4b2bbf';g.fillRect(0,0,1080,1080);g.fillStyle='#fff';g.textAlign='center';g.font='48px sans-serif';g.fillText('Duetwave: our Wrapped',540,100);
      cards.forEach(([a,b],n)=>{g.font='36px sans-serif';g.fillText(a,540,220+n*170);g.font='bold 54px sans-serif';g.fillText(String(b),540,285+n*170,960)});
      const a=el('a');a.href=c.toDataURL();a.download='duetwave-wrapped.png';a.click()};
    s.replaceChildren(el('p',k),el('h2',v),next,dl);s.animate([{opacity:0,transform:'scale(1.06)'},{opacity:1,transform:'none'}],400)};
  show();
};
