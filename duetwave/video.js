/* Synced playback for direct .mp4/.webm links you have the right to share, plus full-screen video */
const vid=el('video');vid.playsInline=true;vid.style.cssText='width:100%;height:100%;display:none';$('stage').append(vid);
const isFile=u=>{try{const x=new URL(u);return x.protocol==='https:'&&/\.(mp4|webm)$/i.test(x.pathname)}catch{return false}};

const hook=setInterval(()=>{
  if(!ready)return;clearInterval(hook);
  const yt=player;let file=false;
  const show=f=>{file=f;vid.style.display=f?'block':'none';yt.getIframe().style.display=f?'none':'';if(f)yt.stopVideo();else{vid.pause();vid.removeAttribute('src')}};
  const open=(o,play)=>{if(!isFile(o.videoId)){show(false);return yt[play?'loadVideoById':'cueVideoById'](o)}
    show(true);vid.src=o.videoId;vid.currentTime=o.startSeconds||0;if(play)vid.play().catch(()=>{vid.controls=true})};
  player={
    loadVideoById:o=>open(o,true),cueVideoById:o=>open(o,false),
    getCurrentTime:()=>file?vid.currentTime:yt.getCurrentTime(),
    getDuration:()=>file?vid.duration||0:yt.getDuration(),
    getPlayerState:()=>file?(vid.ended?0:vid.paused?2:1):yt.getPlayerState(),
    seekTo:t=>file?vid.currentTime=t:yt.seekTo(t,true),
    playVideo:()=>file?vid.play().catch(()=>{vid.controls=true}):yt.playVideo(),
    pauseVideo:()=>file?vid.pause():yt.pauseVideo(),
    stopVideo:()=>file?show(false):yt.stopVideo(),
    setVolume:v=>{vid.volume=v/100;yt.setVolume(v)},
    mute:()=>{vid.muted=true;yt.mute()},unMute:()=>{vid.muted=false;yt.unMute()}
  };
  player.setVolume($('vol').value);
},200);
vid.onended=()=>{if(isHost)act('next')};
vid.onerror=()=>{if(vid.getAttribute('src')){sys('That video file could not be played');if(isHost)act('next')}};

const addLink=()=>{const u=$('url').value.trim();if(!isFile(u))return add();
  $('url').value='';const name=decodeURIComponent(new URL(u).pathname.split('/').pop());
  act('add',{song:{id:'f'+Date.now(),v:u,title:name,by:me,note:$('note').value.trim(),votes:[]}});$('note').value=''};
$('add').onclick=addLink;$('url').onkeydown=e=>e.key==='Enter'&&addLink();

const full=el('button','Full screen video');full.onclick=()=>$('stage').requestFullscreen?.();$('mode').before(full);
