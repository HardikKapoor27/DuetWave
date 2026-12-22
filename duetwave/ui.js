/* Layout: player on one side, everything else in four tabs. The video element is never moved. */
(()=>{
const [left,right]=document.querySelector('main').children;
const find=t=>[...document.querySelectorAll('main section')].find(s=>s.querySelector('h2')?.textContent===t);
const controls=$('seek').closest('section');
const groups={'🎵 Queue':['Queue','Favourites'],'💬 Chat':['Chat'],'🎤 Fun':['Karaoke','Guess the song'],'✨ Us':['Together','Your account']};
const picked=Object.values(groups).map(g=>g.map(find).filter(Boolean));
const nav=el('nav');nav.setAttribute('role','tablist');right.append(nav);
let unread=0,active=0;const tabs=[],buttons=[];
const open=i=>{active=i;tabs.forEach((t,n)=>t.hidden=n!==i);buttons.forEach((b,n)=>b.setAttribute('aria-selected',n===i));if(i===1){unread=0;buttons[1].textContent='💬 Chat';$('log').scrollTop=1e9}};
Object.keys(groups).forEach((name,i)=>{const b=el('button',name),t=el('div','','tab');b.setAttribute('role','tab');b.onclick=()=>open(i);t.append(...picked[i]);nav.append(b);buttons.push(b);tabs.push(t);right.append(t)});
const now=el('div','','now'),disc=el('div','','disc'),name=el('b','Add your first song');now.append(disc,name);controls.prepend(now);
open(0);
const line=addLine;addLine=m=>{line(m);if(active!==1&&!m.sys)buttons[1].textContent='💬 Chat ('+(++unread)+')'};
setInterval(()=>{const c=current();name.textContent=c?c.title:'Add your first song';disc.style.backgroundImage=c?`url(https://i.ytimg.com/vi/${encodeURIComponent(c.v)}/mqdefault.jpg)`:'';document.body.classList.toggle('playing',!!c&&S.playing)},500);
$('title').textContent='Your room';
})();
