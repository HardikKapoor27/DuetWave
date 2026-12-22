(()=>{
const btn=(t,f,c)=>{const b=el('button',t,c);b.onclick=f;return b};
const flash=(b,t)=>{const old=b.textContent;b.textContent=t;setTimeout(()=>b.textContent=old,1500)};
const copy=async(b,t)=>{try{await navigator.clipboard.writeText(t);flash(b,'Copied')}catch{b.textContent=t}};
const code=btn('',()=>copy(code,room));$('invite').before(code);

/* Paste: a button, plus Ctrl+V anywhere outside a text box */
const paste=btn('📋 Paste',async()=>{try{$('url').value=(await navigator.clipboard.readText()).trim();$('add').click()}catch{$('url').focus();flash(paste,'Press Ctrl+V in the box')}});
$('url').after(paste);
addEventListener('paste',e=>{if(e.target.matches('input,textarea')||!$('gate').hidden)return;const t=e.clipboardData.getData('text').trim();if(t.startsWith('http')){$('url').value=t;$('add').click()}});

/* Video or song view. The YouTube player stays visible, as YouTube requires. */
const mode=btn('🎧 Song view',()=>{const on=document.body.classList.toggle('song');mode.textContent=on?'🎬 Video view':'🎧 Song view'});
$('mode').before(mode);
const tap=btn('▶ Tap to start sound',()=>player.playVideo(),'go');tap.id='tap';tap.hidden=true;$('stage').append(tap);
$('seek').before($('viz'));
setInterval(()=>{code.textContent='Code: '+room;const c=current();
  $('stage').style.backgroundImage=c?`url(https://i.ytimg.com/vi/${encodeURIComponent(c.v)}/hqdefault.jpg)`:'';
  tap.hidden=!(ready&&c&&S.playing&&[-1,2,5].includes(player.getPlayerState()))},1000);

/* Optional sign-in on the welcome screen */
const auth=$('auth'),who=$('who'),home=auth.parentNode,box=el('details'),join=$('join').onclick;
box.append(el('summary','Sign in to save history (optional)'),auth,who);$('join').after(box);
$('join').onclick=async e=>{await join(e);home.querySelector('h2').after(auth,who);box.remove()};

/* Emoji song challenge: five timed rounds, everyone taps an answer */
const DECK=[['☂️💜','Purple Rain'],['👁️🐯','Eye of the Tiger'],['🚀👨','Rocket Man'],['💃👑','Dancing Queen'],['🌊🌊🌊','Waves'],['⭐⭐👀','Yellow'],['🔥🏠','Burning Down the House'],['🌧️👨👨','It’s Raining Men'],['🎯❤️','Bulls Eye Heart'],['🌞🚶','Walking on Sunshine'],['💎☁️','Diamonds'],['🕺🌙','Moondance'],['☕🌙','Chaiyya Chaiyya'],['👀💘','Tum Hi Ho'],['🌧️💃','Tip Tip Barsa Paani']].filter(x=>!['Bulls Eye Heart','Waves','Yellow','Chaiyya Chaiyya'].includes(x[1]));
let game=null;const mix=a=>[...a].sort(()=>Math.random()-.5);
function next(){
  if(!game)return;
  if(game.n===5){send({t:'chat',text:'🏁 Final scores: '+(Object.entries(game.score).map(([n,p])=>n+' '+p).join(', ')||'no points')});game=null;return}
  const [e,a]=game.deck[game.n++];game.a=a;game.done=new Set();
  send({t:'chat',text:'Round '+game.n+' of 5',quiz:{e,opts:mix([a,...mix(DECK.filter(x=>x[1]!==a)).slice(0,3).map(x=>x[1])])}});
  setTimeout(()=>{if(!game)return;send({t:'chat',text:'Answer: '+a});setTimeout(next,2000)},15000);
}
const line=addLine;addLine=m=>{line(m);if(!m.quiz?.opts)return;const d=el('div','','opts'),p=$('log').lastChild;
  p.append(el('span',String(m.quiz.e),'emoji'),d);m.quiz.opts.slice(0,4).forEach(o=>d.append(btn(String(o),()=>{d.querySelectorAll('button').forEach(b=>b.disabled=true);send({t:'chat',text:'picked '+o,pick:o})})));
  document.querySelectorAll('nav button')[1].click()};
const recv=receive;receive=m=>{recv(m);if(game&&m.pick&&!game.done.has(m.name)){game.done.add(m.name);if(m.pick===game.a)game.score[m.name]=(game.score[m.name]||0)+10}};
const s=el('section');s.append(el('h2','Emoji song challenge'),el('p','Five rounds, 15 seconds each. Everyone taps an answer in chat.'),
  btn('Start challenge',()=>{if(game)return;game={n:0,score:{},deck:mix(DECK)};next()},'go'));
const v=el('section'),row=el('div','','row');v.append(el('h2','Video challenges'),el('p','Pick one on YouTube, copy its link, then paste it in Queue to play it together.'),row);
['Guess the song by emoji','Finish the lyrics','Bollywood music quiz','Guess the song in 1 second'].forEach(q=>row.append(btn(q,()=>open('https://www.youtube.com/results?search_query='+encodeURIComponent(q+' challenge'),'_blank','noopener'))));
$('quiz').closest('section').before(s,v);
})();
