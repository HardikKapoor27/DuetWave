const db=CONFIG.url&&CONFIG.key?supabase.createClient(CONFIG.url,CONFIG.key):null;
let user=null,lastPlay='';
const note=t=>$('who').textContent=t;
async function save(kind,body,by=me){if(db&&user&&$("gate").hidden){const {error}=await db.rpc('dw_save',{p_room:room+roomKey,p_kind:kind,p_name:by,p_body:body});if(error)note('Not saved: '+error.message)}}

/* Accounts */
if(db){
  db.auth.onAuthStateChange((_,s)=>{user=s?.user||null;note(user?'Signed in as '+user.email:'Sign in to save history and stats.');$('signin').textContent=user?'Sign out':'Sign in'});
  const creds=()=>({email:$('email').value,password:$('pass').value});
  $('signin').onclick=async()=>{const {error}=user?await db.auth.signOut():await db.auth.signInWithPassword(creds());if(error)note(error.message)};
  $('signup').onclick=async()=>{const {error}=await db.auth.signUp(creds());note(error?error.message:'Account created. Confirm by email if asked, then sign in.')};
}

/* Room password: it changes the connection ID, so a wrong one lands in a different room */
const join=$('join').onclick;
$('join').onclick=async()=>{
  const code=$('code').value.trim().toUpperCase().replace(/[^A-Z0-9-]/g,'')||room,pw=$('pw').value;
  if(pw){const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(code+':'+pw));roomKey='-'+[...new Uint8Array(h)].slice(0,16).map(b=>b.toString(16).padStart(2,'0')).join('')}
  join();
};

/* Saving, voice messages, game, voice chat: extend the existing handlers */
const baseSend=send,baseReceive=receive,baseLine=addLine;
let answer='';
send=m=>{baseSend(m);if(m.t==='chat')save('chat',m.audio||m.text)};
addLine=m=>{baseLine(m);if(m.audio?.startsWith('data:audio/')){const a=el('audio');a.controls=true;a.src=m.audio;$('log').lastChild.append(a)}};
receive=m=>{
  baseReceive(m);
  if(m.t==='chat'&&!m.sys&&answer&&m.name!==me&&m.text.toLowerCase().includes(answer)){const won=answer;answer='';send({t:'chat',text:'🎉 '+m.name+' guessed it: '+won})}
  if(m.t==='voice'&&mic&&m.pid!==peer.id)hear(peer.call(m.pid,mic));
  if(m.t==='state'&&isHost){const c=current();if(c&&S.playing&&c.id!==lastPlay){lastPlay=c.id;save('play',c.title,c.by)}}
};
setInterval(()=>{if(isHost&&S.playing)save('minute','')},60000);
$('quiz').onclick=()=>{const a=$('answer').value.trim().toLowerCase(),c=$('clue').value.trim();if(!a||!c)return;answer=a;$('answer').value='';send({t:'chat',text:'🎵 Guess the song: '+c})};

let rec;
$('rec').onclick=async()=>{
  if(rec?.state==='recording')return rec.stop();
  try{
    const stream=await navigator.mediaDevices.getUserMedia({audio:true}),parts=[];
    rec=new MediaRecorder(stream,{audioBitsPerSecond:32000});
    rec.ondataavailable=e=>parts.push(e.data);
    rec.onstop=()=>{stream.getTracks().forEach(t=>t.stop());$('rec').textContent='Record voice message';const f=new FileReader();f.onload=()=>send({t:'chat',text:'Voice message ',audio:f.result});f.readAsDataURL(new Blob(parts,{type:rec.mimeType}))};
    rec.start();$('rec').textContent='Stop and send';setTimeout(()=>rec.state==='recording'&&rec.stop(),30000);
  }catch{$('rec').textContent='Microphone unavailable'}
};

let mic=null,calls=[],listening;
function hear(call){calls.push(call);const a=el('audio');a.autoplay=true;$('audios').append(a);call.on('stream',s=>a.srcObject=s);call.on('close',()=>a.remove())}
function leaveVoice(){mic?.getTracks().forEach(t=>t.stop());mic=null;calls.forEach(c=>c.close());calls=[];$('audios').replaceChildren();$('mute').hidden=true;$('voice').textContent='Join voice chat'}
$('voice').onclick=async()=>{
  if(mic)return leaveVoice();
  try{mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})}catch{return $('voice').textContent='Microphone unavailable'}
  if(listening!==peer){listening=peer;peer.on('call',c=>{if(!mic)return c.close();c.answer(mic);hear(c)})}
  $('voice').textContent='Leave voice chat';$('mute').hidden=false;send({t:'voice',pid:peer.id});
};
$('mute').onclick=()=>{const t=mic.getAudioTracks()[0];t.enabled=!t.enabled;$('mute').textContent=t.enabled?'Mute':'Unmute'};

/* History, Wrapped, lyrics */
async function load(){
  if(!user){note('Sign in first.');return null}
  const {data,error}=await db.rpc('dw_load',{p_room:room+roomKey});
  if(error){note(error.message);return null}return data;
}
$('hist').onclick=async()=>{const d=await load();if(!d)return;$('saved').replaceChildren(...d.filter(x=>x.kind==='chat').slice(0,100).reverse().map(x=>{const p=el('p',new Date(x.at).toLocaleString()+', '+x.name+': ');if(x.body.startsWith('data:audio/')){const a=el('audio');a.controls=true;a.src=x.body;p.append(a)}else p.append(x.body);return p}))};
$('wrapped').onclick=async()=>{
  const d=await load();if(!d)return;
  const of=k=>d.filter(x=>x.kind===k),top=list=>Object.entries(list.reduce((o,v)=>(o[v]=(o[v]||0)+1,o),{})).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([v,n])=>v+' ('+n+')').join(', ')||'none yet';
  $('saved').replaceChildren(...['Minutes together: '+of('minute').length,'Songs played: '+of('play').length,'Top songs: '+top(of('play').map(x=>x.body)),'Top picker: '+top(of('play').map(x=>x.name)),'Messages: '+of('chat').length,'Most active days: '+top(d.map(x=>new Date(x.at).toDateString()))].map(t=>el('p',t)));
};
$('lyrics').onclick=()=>{const c=current();if(c)open('https://genius.com/search?q='+encodeURIComponent(c.title),'_blank','noopener')};
