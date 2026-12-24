{
const $=s=>document.querySelector(s),W=1600,H=900;let host=/(^|[?#&])host/.test(location.search+location.hash);
const el=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e};
const store={get(k){try{return localStorage.getItem('sotong.'+k)}catch(e){return null}},set(k,v){try{localStorage.setItem('sotong.'+k,v)}catch(e){}}};
const say=t=>{const m=$('#msg');m.textContent=t;m.hidden=false;clearTimeout(say.t);say.t=setTimeout(()=>m.hidden=true,2600)};
const copy=async t=>{let ok=false;try{await navigator.clipboard.writeText(t);ok=true}catch(e){const a=el('textarea',t);document.body.append(a);a.select();try{ok=document.execCommand('copy')}catch(_){}a.remove()}say(ok?'복사했습니다':'복사하지 못했습니다. 문장을 직접 선택해 주세요')};
const rid=()=>Math.random().toString(36).slice(2,10)+Date.now().toString(36);
/* ---------- 연결 ---------- */
let net,me=null,room='',S={i:0},players={},notes={};
const setIn=(o,p,v)=>{const a=p.split('/');const l=a.pop();for(const k of a)o=o[k]??={};if(v===null)delete o[l];else o[l]=v};
async function firebaseNet(){
 const load=s=>new Promise((r,j)=>{const e=el('script');e.src='https://www.gstatic.com/firebasejs/10.12.5/firebase-'+s+'-compat.js';e.onload=r;e.onerror=()=>j(Error('연결 파일을 불러오지 못했습니다'));document.head.append(e)});
 await load('app');await load('auth');await load('database');
 firebase.initializeApp(FIREBASE);if(FIREBASE.emulator){firebase.database().useEmulator('127.0.0.1',9000)}
 let id;if(FIREBASE.emulator)id=store.get('eid')||(store.set('eid',rid()),store.get('eid'));else{await firebase.auth().signInAnonymously();id=firebase.auth().currentUser.uid}
 const db=firebase.database();let base;
 return{id,live:true,async open(r){base=db.ref('rooms/'+r);const h=await base.child('host').get();
   if(host){if(!h.exists())await base.child('host').set(id);else if(h.val()!==id)throw Error('다른 발표자가 쓰는 방 번호입니다. 번호를 바꿔 주세요.')}
   else if(!h.exists())throw Error('아직 열리지 않은 방입니다. 번호를 확인해 주세요.');
   base.child('state').on('value',s=>onState(s.val()||{i:0}));
   for(const c of['players','notes']){const f=s=>onChild(c,s.key,s.val());base.child(c).on('child_added',f);base.child(c).on('child_changed',f);base.child(c).on('child_removed',s=>onChild(c,s.key,null))}
   db.ref('.info/connected').on('value',s=>{if(s.val()&&me){base.child('players/'+id).onDisconnect().remove();base.child('players/'+id).set(me)}$('#meta').dataset.off=s.val()?'':'1'})},
  set:(p,v)=>base.child(p).set(v).catch(()=>say('저장하지 못했습니다. 인터넷 연결을 확인해 주세요')),wipe:()=>base.remove()}}
function demoNet(){
 const id=rid(),T={state:{i:0},players:{},notes:{}};let ch;try{ch=new BroadcastChannel('sotong')}catch(e){}
 const ap=(p,v)=>{const a=p.split('/');if(a[0]==='state'&&a.length===1){T.state=v;onState(v)}else{setIn(T,p,v);onChild(a[0],a[1],T[a[0]][a[1]]??null)}};
 const n={id,live:false,async open(){let got=false;if(ch){ch.onmessage=e=>{const d=e.data;if(d.hi)ch.postMessage({all:T});else if(d.all){if(!got){got=true;for(const c of['players','notes'])for(const k in d.all[c])ap(c+'/'+k,d.all[c][k]);ap('state',d.all.state)}}else ap(d.p,d.v)};ch.postMessage({hi:1})}
   await new Promise(r=>setTimeout(r,250));if(!got)bots(n);onState(T.state)},
  set(p,v){v=v===null?null:JSON.parse(JSON.stringify(v));ap(p,v);ch?.postMessage({p,v})},wipe(){for(const c of['players','notes'])for(const k in T[c])n.set(c+'/'+k,null)}};
 addEventListener('pagehide',()=>me&&n.set('players/'+id,null));return n}
/* 연습 모드의 예시 참가자 */
function bots(n){
 const N=['봄내','감자','바람','오늘도칼퇴','물안개','시월','도토리','산책','우유','느티','호수','연필'],B=N.map((x,i)=>({id:'bot'+i,n:x,k:[16,0,13,18,3,19,4,14,17,6,2,10][i],c:null,h:null,x:250+i*95,y:480+(i*137)%300,s:'',t:0}));
 const A=[['생활기록부 누가기록 정리','체험학습 계획서와 견적 비교','교과서 선정 자료 모으기','학급 시간표 다시 짜기'],['2월 업무 인수인계서 쓰기','가정통신문 회신 확인하기','평가계획 점검'],['요청을 짧게 했더니 엉뚱한 표가 나왔어요','날짜는 잘 찾았는데 안내문이 너무 길었어요'],['진도표 만들기','동의서 안 낸 학생 확인하기']];
 let asked={};
 setInterval(()=>{const p=P[S.i]||P[0];
  for(const b of B){if(Math.random()<.35){let x=120+Math.random()*1360,y=440+Math.random()*400;
    if(p.k==='zone'){b.z??={};const z=b.z[S.i]??=Math.floor(Math.random()*4);x=110+z*374+Math.random()*250;y=640+Math.random()*130}
    if(p.k==='ox'){b.z??={};const o=b.z[S.i]??=(Math.random()<.8?p.a:p.a==='O'?'X':'O');x=(o==='O'?130:900)+Math.random()*560}
    b.x=Math.round(x);b.y=Math.round(y)}
   b.s=p.k==='do'?(b.s||(Math.random()<.12?'done':Math.random()<.02?'help':'')):'';
   const{z,...v}=b;delete v.id;n.set('players/'+b.id,v)}
  if(p.k==='ask'){const q=P.slice(0,S.i).filter(x=>x.k==='ask').length,L=A[q]||[];asked[S.i]??=0;if(asked[S.i]<L.length&&Math.random()<.6){const b=B[(asked[S.i]*5+S.i)%12];n.set('notes/'+rid(),{u:b.id,n:b.n,i:S.i,x:L[asked[S.i]++],t:Date.now()})}}
 },1500)}
function onChild(c,k,v){
 if(c==='players'){if(v===null)delete players[k];else{const o=players[k];players[k]=Object.assign(o||{px:v.x,py:v.y},{sy:'',s:'',...v});if(v.sy&&(!o||o.lt!==v.t)){players[k].lt=v.t;players[k].su=performance.now()+6000}}}
 else{if(v===null)delete notes[k];else notes[k]=v;drawNotes()}
 if(c==='players')statusLine()}
let last=-1;
function onState(s){S=s;const p=P[S.i]||P[0];$('#q').textContent=p.q;$('#ans').hidden=!(p.k==='ox'&&S.rev);if(p.k==='ox')$('#ans').textContent=p.a+'입니다. '+p.w;
 const f=S.f&&notes[S.f];$('#big').hidden=!f;if(f){$('#big p').textContent=f.x;$('#big span').textContent=f.n}$('#big button').hidden=!host;
 if(last!==S.i){last=S.i;if(me&&me.s){me.s='';push()}drawTask();$('#write').hidden=p.k==='do'||p.k==='ox'||p.k==='zone';$('#txt').value=''}
 $('#qr').hidden=!(host&&p.k==='lobby');if(host){const g=$('#prog');if(g)g.value=S.i;const r=$('#rv');if(r)r.hidden=p.k!=='ox';const t=$('#tm');if(t)t.hidden=p.k!=='do'}
 drawNotes();statusLine()}
/* ---------- 오른쪽 칸 ---------- */
function drawTask(){const p=P[S.i],t=$('#task');t.replaceChildren();t.hidden=p.k!=='do';$('#list').hidden=p.k==='do';
 if(p.k!=='do'){$('#st').textContent=p.k==='ask'?'게시판':p.k==='lobby'?'움직이는 방법':'지금까지 나온 의견';return}
 $('#st').textContent='그대로 붙여 넣을 문장';
 p.r.forEach((r,i)=>{t.append(el('p',r,'req'));const b=el('button',i?'이어서 쓸 문장 복사':'문장 복사','p');b.type='button';b.onclick=()=>copy(!i&&p.cal?r+'\n\n'+CAL:r);t.append(b)});
 if(p.cal)t.append(el('p','첫 문장을 복사하면 연습용 학사일정도 함께 복사됩니다.'));
 if(p.sh&&SHEET.startsWith('https://')){const a=el('a','사례 기록 시트 사본 만들기');a.href=SHEET;a.target='_blank';a.rel='noopener';const q=el('p');q.append(a);t.append(q)}
 t.append(el('h3','확인하기'));const u=el('ul');p.c.forEach(c=>u.append(el('li',c)));t.append(u,el('h3','바꿔 보기'),el('p',p.b));
 if(!host){const a=el('div',null,'acts');for(const[k,l]of[['done','다 했어요'],['help','도와주세요']]){const b=el('button',l);b.type='button';b.setAttribute('aria-pressed',false);b.onclick=()=>{me.s=me.s===k?'':k;push();a.querySelectorAll('button').forEach((x,i)=>x.setAttribute('aria-pressed',me.s===['done','help'][i]))};a.append(b)}t.append(el('h3','내 상태'),a)}}
let nd=0;
function drawNotes(){if(nd)return;nd=requestAnimationFrame(()=>{nd=0;const p=P[S.i],L=$('#list');
 if(p.k==='lobby'){L.replaceChildren(el('p','방향키를 누르거나 가고 싶은 곳을 누르면 캐릭터가 움직입니다.'),el('p','아래 칸에 글을 쓰면 말풍선이 뜹니다.'));$('#write').hidden=true;return}
 let a=Object.entries(notes);if(p.k==='ask')a=a.filter(([,n])=>n.i===S.i);
 a.sort((x,y)=>Object.keys(y[1].l||{}).length-Object.keys(x[1].l||{}).length||y[1].t-x[1].t);
 L.replaceChildren(...a.map(([k,n])=>{const d=el('div',null,'note');d.append(el('p',n.x));const r=el('div');r.append(el('span',n.n));const c=Object.keys(n.l||{}).length;
  if(host){if(c)r.append(el('b','공감 '+c));const b=el('button','크게 보기');b.onclick=()=>net.set('state',{...S,f:k});const x=el('button','지우기');x.onclick=()=>net.set('notes/'+k,null);r.append(b,x)}
  else{const b=el('button',c?'공감 '+c:'공감');b.setAttribute('aria-pressed',!!n.l?.[net.id]);b.onclick=()=>net.set('notes/'+k+'/l/'+net.id,n.l?.[net.id]?null:true);r.append(b);if(n.u===net.id){const x=el('button','지우기');x.onclick=()=>net.set('notes/'+k,null);r.append(x)}}
  d.append(r);return d}));if(!a.length)L.append(el('p',p.k==='ask'?'아직 의견이 없습니다. 먼저 적어 주세요.':'게시판에 붙인 의견이 여기에 모입니다.'))})}
$('#write').onsubmit=e=>{e.preventDefault();const x=$('#txt').value.trim();if(!x)return;net.set('notes/'+rid(),{u:net.id,n:me?me.n:'발표자',i:S.i,x,t:Date.now()});$('#txt').value=''};
$('#big button').onclick=()=>net.set('state',{...S,f:null});
function statusLine(){const a=Object.values(players),p=P[S.i];let t=a.length+'명 참여';if(p.k==='do'){const h=a.filter(x=>x.s==='help').map(x=>x.n);t+=', '+a.filter(x=>x.s==='done').length+'명 완료';if(host&&h.length)t+=' / 도움 요청: '+h.join(', ')}$('#meta').textContent=(net&&!net.live?'연습 모드, 예시 참가자 / ':'방 '+room+' / ')+t}
/* ---------- 움직임 ---------- */
const keys=new Set;let target=null,lastPush=0;
const DIR={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
const typing=()=>/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||'');
addEventListener('keydown',e=>{if(DIR[e.key]&&!typing()){keys.add(e.key);target=null;e.preventDefault()}});
addEventListener('keyup',e=>keys.delete(e.key));addEventListener('blur',()=>keys.clear());
function push(){if(me)net.set('players/'+net.id,{...me,x:Math.round(me.x),y:Math.round(me.y)})}
const cv=$('#cv'),g=cv.getContext('2d'),U=2.5;let K=2,LW=640,LH=360,LX=0,LY=0,ds=1,sc=1,ox=0,oy=0,bg=null,bgk='';
/* 낮은 해상도로 그린 뒤 정수 배로 키워 도트가 또렷하게 보이도록 한다 */
const fit=()=>{const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2),w=r.width*d,h=r.height*d;if(!w||!h)return;const u=Math.max(Math.min(w/640,h/360),.4);K=Math.max(1,Math.ceil(u-.15));LW=Math.ceil(w/u);LH=Math.ceil(h/u);cv.width=LW*K;cv.height=LH*K;ds=cv.width/r.width;LX=Math.round((LW-640)/2);LY=Math.round((LH-360)/2);sc=K/U;ox=LX*K;oy=LY*K;bg=null};
new ResizeObserver(fit).observe(cv);
cv.addEventListener('pointerdown',e=>{if(!me)return;const r=cv.getBoundingClientRect();target=[((e.clientX-r.left)*ds-ox)/sc,((e.clientY-r.top)*ds-oy)/sc];document.activeElement?.blur()});
/* ---------- 그리기 ---------- */
const rnd=(x,y)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263);n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296};
function ground(){const p=P[S.i],k=S.i+'|'+LW+'|'+LH;if(bg&&bgk===k)return;bgk=k;bg=document.createElement('canvas');bg.width=LW;bg.height=LH;const c=bg.getContext('2d');
 const R=(x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(Math.round(x)+LX,Math.round(y)+LY,Math.round(w),Math.round(h))},L=-LX,E=LW-LX,TP=-LY,BT=LH-LY,Q=(x,y,f)=>R(x,y,1,1,f);
 const blob=(cx,cy,rx,ry,f)=>{for(let y=-ry;y<=ry;y++){const w=Math.round(rx*Math.sqrt(1-(y*y)/(ry*ry+.01)));if(w>0)R(cx-w,cy+y,w*2,1,f)}};
 // 하늘: 색 단계 사이를 점으로 섞는다
 const SKY=['#5fa8dc','#76b7e4','#90c8ec','#abd8f2','#c6e7f7'];for(let y=TP;y<166;y++){const v=Math.max(0,y+10)/36,n=Math.min(4,Math.floor(v)),q=v-n;R(L,y,E-L,1,SKY[n]);if(n<4&&q>.55)for(let x=L+(y&1)*2;x<E;x+=q>.8?2:4)Q(x,y,SKY[n+1])}
 for(const[x,y,s]of[[70,18,1],[250,34,.7],[430,14,1.1],[575,40,.8],[-90,30,1],[720,24,1]]){for(const[dx,dy,rx,ry]of[[0,0,26,6],[-12,-5,11,7],[6,-8,14,9],[20,-2,10,5]])blob(x+dx*s,y+dy*s,Math.round(rx*s),Math.round(ry*s),'#ffffff');R(x-24*s,y+4*s,46*s,2,'#d3e8f5')}
 // 산
 const ridge=(b,a,w,o,f,hi)=>{for(let x=L;x<E;x++){const h=Math.round(b-a*(Math.sin((x+o)/w)*.55+Math.sin((x+o)/w*2.3)*.28+Math.sin((x+o)/w*5.1)*.1));R(x,h,1,172-h,f);if((x+h)%3)R(x,h,1,2,hi);if(rnd(x,h)>.6)R(x,h+3+rnd(x,1)*20,2,1,hi)}};
 ridge(112,34,58,120,'#7fa9c4','#9dc0d6');ridge(134,20,40,30,'#5c8f8e','#77a8a0');ridge(150,10,26,80,'#4b8a5d','#66a56f');
 // 운동장 바닥
 R(L,164,E-L,BT-164,'#e6bf88');R(L,162,E-L,4,'#7a9a4e');R(L,166,E-L,2,'#c89a62');
 for(let y=168;y<BT;y++)for(let x=L;x<E;x++){const n=rnd(x,y);if(n>.985)R(x,y,2,1,'#d6a96f');else if(n<.012)Q(x,y,'#f3d6a6')}
 // 학교
 const bx=156,by=66,bw=328;R(bx,by,bw,98,'#efe3cd');R(bx+bw-6,by,6,98,'#d3c1a2');for(let y=by+6;y<158;y+=6)for(let x=bx+(y%12?0:6);x<bx+bw;x+=22)if(rnd(x,y)>.72)R(x,y,8,1,'#dfcfb2');R(bx,150,bw,14,'#b9a88c');for(let x=bx;x<bx+bw;x+=14)R(x,150,1,14,'#a39274');
 R(bx-5,by-8,bw+10,8,'#c0503c');R(bx-5,by-8,bw+10,2,'#dc7358');R(bx-5,by-1,bw+10,1,'#823226');
 for(let i=0;i<34;i++){R(320-1.35*i-3,30+i,2.7*i+6,1,i<4||0?'#c0503c':'#efe3cd');R(320-1.35*i-5,30+i,6,1,'#c0503c');R(320+1.35*i-1,30+i,6,1,'#a13f2f')}
 blob(320,50,10,10,'#39455c');blob(320,50,8,8,'#ffffff');R(319,44,2,7,'#39455c');R(320,50,5,2,'#d8432f');
 const win=(x,y)=>{R(x-2,y-2,30,24,'#ffffff');R(x-2,y+21,30,2,'#cbb997');R(x,y,26,20,'#4f7fae');R(x,y,26,3,'#3c6490');R(x+3,y+5,5,1,'#a9d3ee');R(x+2,y+7,4,1,'#a9d3ee');R(x+16,y+5,6,1,'#86bade');R(x+15,y+7,5,1,'#86bade');R(x+12,y,2,20,'#ffffff');R(x,y+9,26,1,'#dfe9f2')};
 for(let r=0;r<2;r++)for(let i=0;i<8;i++)if(!r||(i!==3&&i!==4))win(168+i*39+(i>3?4:0),78+r*36);
 R(292,112,56,52,'#39455c');R(290,108,60,5,'#c0503c');R(296,116,23,48,'#7db2da');R(321,116,23,48,'#7db2da');for(const x of[299,324]){R(x,120,4,12,'#b8dcf2');R(x+5,120,2,8,'#b8dcf2')}R(316,138,2,8,'#f0c860');R(322,138,2,8,'#f0c860');R(284,164,72,3,'#cfc3ae');R(280,167,80,3,'#b5a88f');
 // 게양대, 화단, 나무
 R(520,40,2,126,'#e8edf2');R(522,40,1,126,'#98a3b3');blob(521,38,2,2,'#f0c860');R(523,44,30,18,'#2f5fd0');R(523,44,30,2,'#5583e6');R(523,60,30,2,'#22459c');blob(538,53,6,6,'#ffffff');R(534,51,4,5,'#f0c860');R(539,51,4,5,'#f0c860');R(538,51,1,6,'#22459c');
 for(const[a,b]of[[158,284],[356,484]])for(let x=a;x<b;x+=9){blob(x+5,161,6,5,'#3d7d4d');R(x+2,157,3,1,'#6fb66c');if(rnd(x,9)>.35)R(x+4,158,2,2,['#e8759a','#f0c860','#ffffff'][Math.floor(rnd(x,3)*3)])}
 const tree=(x,y,s)=>{for(let i=-20;i<22;i++)if(Math.abs(i)<18*s)R(x+i+3,y,1,2,'#c39a62');R(x-3*s,y-20*s,6*s,20*s,'#7a4e30');R(x-3*s,y-20*s,2,20*s,'#9c6a42');const B=[[0,-38,19],[-11,-28,13],[12,-28,13]];for(const[dx,dy,r]of B)blob(x+dx*s,y+dy*s+1,Math.round(r*s)+1,Math.round(r*s*.86)+1,'#1f5138');for(const[dx,dy,r]of B)blob(x+dx*s,y+dy*s,Math.round(r*s),Math.round(r*s*.86),'#357a4a');for(const[dx,dy,r]of B)blob(x+(dx-4)*s,y+(dy-4)*s,Math.round(r*s*.62),Math.round(r*s*.5),'#53a05a');for(let i=0;i<34;i++){const a=rnd(i,x)*6.3,d=rnd(x,i)*17*s,X=x+Math.cos(a)*d,Y=y-34*s+Math.sin(a)*d*.8;R(X,Y,3,1,i%3?'#7cc272':'#28633f')}};
 for(const[x,s]of[[122,1.05],[78,.85],[34,1],[566,1],[604,.85],[640,1.05],[-10,.9],[-56,1],[-100,.9],[686,.9],[732,1],[776,.9]])if(x>L-20&&x<E+20)tree(x,168,s);
 // 놀이 기구와 의자
 for(const x of[60,560]){R(x,172,26,2,'#b9824c');R(x,176,26,2,'#8d5f35');R(x+2,178,2,5,'#4a4f60');R(x+22,178,2,5,'#4a4f60')}
 // 석회선
 const chalk=(x,y,w,h)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(rnd(x+i,y+j)>.07)Q(x+i,y+j,'#fffdf4')};
 if(p.k==='zone'){const F=['#d8432f','#2f5fd0','#2f9560','#7d55b8'];p.o.forEach((o,i)=>{const x=22+i*150;c.globalAlpha=.26;R(x,178,146,174,F[i]);c.globalAlpha=1;for(let y=180;y<352;y+=4)for(let q=x+(y%8?2:0);q<x+146;q+=8)if(rnd(q,y)>.55){c.globalAlpha=.3;Q(q,y,F[i]);c.globalAlpha=1}chalk(x,178,146,3);chalk(x,349,146,3);chalk(x,178,3,174);chalk(x+143,178,3,174)})}
 else if(p.k==='ox'){chalk(318,176,4,178);for(let y=-66;y<=66;y++)for(let x=-66;x<=66;x++){const d=Math.hypot(x,y);if(d<66&&d>54&&rnd(x+70,y+70)>.06)Q(168+x,266+y,'#fffdf4');}for(let i=-58;i<=58;i++)for(const s of[1,-1])chalk(472+i*s-6,266+i,13,1)}
 else{const oval=(x,y,w,h,r,f)=>{for(let j=0;j<h;j++){const d=j<r?r-j-.5:j>=h-r?j-(h-r)+.5:0,q=d?r-Math.sqrt(Math.max(0,r*r-d*d)):0;R(x+q,y+j,w-q*2,1,f)}};oval(44,184,552,160,80,'#fffdf4');oval(46,186,548,156,78,'#cf8450');for(const[d,f]of[[14,'#fffdf4'],[15,'#cf8450'],[29,'#fffdf4'],[30,'#cf8450'],[44,'#fffdf4'],[46,'#e6bf88']])oval(44+d,184+d*.86,552-2*d,160-1.72*d,Math.round(80-d*.86),f);
  for(let y=230;y<298;y++)for(let x=100;x<540;x++){const n=rnd(x,y);if(n>.985)R(x,y,2,1,'#d6a96f')}for(let y=186;y<342;y++)for(let x=46;x<594;x++)if(rnd(y,x)>.988){const v=c.getImageData?0:0;}
  chalk(312,186,2,38);for(let i=0;i<3;i++)chalk(318,190+i*12,5,5);chalk(220,263,200,2);for(let a=0;a<6.28;a+=.03)Q(320+Math.cos(a)*24,264+Math.sin(a)*18,'#fffdf4')}
}
function guy(c,p,x,y,s,w,t,dir){const f=w?Math.floor(t/130)%4:(t+(p.sd||0))%3600<130?9:0,im=Sprite.get(p.k||0,p.c??null,p.h??null,dir||'down',f);c.imageSmoothingEnabled=false;c.drawImage(im,Math.round(x-Sprite.SW*s/2),Math.round(y-Sprite.foot*s),Sprite.SW*s,Sprite.SH*s)}
const FT='"Galmuri11",Pretendard,"Malgun Gothic",sans-serif';
function label(t,x,y,f,b,n,maxw){const z=n===1?(K===2?18:12*Math.max(1,Math.round(K*.7))):Math.round(12*n)*K,pad=Math.round(z*.5);g.font=(n>1.2?'bold ':'')+z+'px '+FT;let L=[''];for(const w of t.split(' ')){const q=(L.at(-1)+' '+w).trim();if(g.measureText(q).width>(maxw||130)*K&&L.at(-1))L.push(w);else L[L.length-1]=q}
 const w=Math.ceil(Math.max(...L.map(q=>g.measureText(q).width)))+pad*2,lh=Math.round(z*1.25),h=L.length*lh+Math.round(pad*.7),X=Math.round(Math.min(Math.max(ox+x*sc,w/2+4),cv.width-w/2-4)-w/2),Y=Math.round(oy+y*sc-h);g.fillStyle='#1d1a2b';g.fillRect(X-K,Y,w+2*K,h);g.fillRect(X,Y-K,w,h+2*K);g.fillStyle=b;g.fillRect(X,Y,w,h);g.fillStyle=f;g.textAlign='center';g.textBaseline='middle';L.forEach((q,i)=>g.fillText(q,Math.round(X+w/2),Math.round(Y+pad*.35+lh*(i+.54))))}
let tp=performance.now();
function frame(t){const dt=Math.min((t-tp)/1000,.05);tp=t;
 if(me){let dx=0,dy=0;for(const k of keys){dx+=DIR[k][0];dy+=DIR[k][1]}if(target){dx=target[0]-me.x;dy=target[1]-me.y;if(Math.hypot(dx,dy)<6){target=null;dx=dy=0}}
  const m=Math.hypot(dx,dy);if(m){me.x=Math.min(1560,Math.max(40,me.x+dx/m*330*dt));me.y=Math.min(880,Math.max(470,me.y+dy/m*330*dt));me.mv=1;if(t-lastPush>140){lastPush=t;push()}}else if(me.mv){delete me.mv;push()}}
 if(cv.width){ground();g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=false;g.drawImage(bg,0,0,LW*K,LH*K);const p=P[S.i],A=Object.entries(players);
  for(const[k,q]of A){const T=me&&k===net.id?me:q,d=Math.hypot(T.x-q.px,T.y-q.py),z=me&&k===net.id?1:Math.min(1,dt*(d>500?2.4:5));q.px+=(T.x-q.px)*z;q.py+=(T.y-q.py)*z;q.w=d>5||(me&&k===net.id&&me.mv);if(q.w){const vx=T.x-(q.lx??T.x-1),vy=T.y-(q.ly??T.y),dx=z===1?vx:T.x-q.px,dy=z===1?vy:T.y-q.py;if(Math.abs(dx)+Math.abs(dy)>.5)q.dir=Math.abs(dx)>Math.abs(dy)*.8?(dx<0?'left':'right'):dy<0?'up':'down'}else if(!q.w&&q.st0!==0)q.idle=(q.idle||0)+dt;if(q.w)q.idle=0;if(q.idle>1.2)q.dir='down';q.lx=T.x;q.ly=T.y;q.sd??=Math.random()*3600}
  A.sort((a,b)=>a[1].py-b[1].py);for(const[k,q]of A){{g.fillStyle='rgba(74,44,20,.28)';const X=Math.round(ox+q.px*sc),Y=Math.round(oy+q.py*sc);g.fillRect(X-9*K,Y-2*K,18*K,4*K);g.fillRect(X-11*K,Y-K,22*K,2*K);guy(g,q,X,Y,K,q.w,t,q.dir)}}
  for(const[k,q]of A){label(q.n,q.px,q.py+34,k===net?.id?'#fff':'#1d2433',k===net?.id?'#1f4fd8':'#fffdf6',1);
   if(q.s)label(q.s==='done'?'다 했어요':'도와주세요',q.px,q.py-116,'#fff',q.s==='done'?'#2f9560':'#d8432f',1.001);else if(q.sy&&t<q.su)label(q.sy,q.px,q.py-116,'#1d2433','#fff',1,130)}
  if(p.k==='zone')p.o.forEach((o,i)=>{const n=A.filter(([,q])=>q.x>=56+i*374&&q.x<430+i*374).length;label(o,237+i*375,492,'#fff',['#d8432f','#2f5fd0','#2f9560','#7d55b8'][i],1.001,140);label(n+'명',237+i*375,868,'#1d2433','#fffdf6',2)});
  if(p.k==='ox'){const n=A.filter(([,q])=>q.x<800).length;label('O '+n+'명',420,492,'#fff','#2f5fd0',2);label('X '+(A.length-n)+'명',1180,492,'#fff','#d8432f',2)}}
 const e=$('#timer');if(S.end&&P[S.i].k==='do'){const r=Math.max(0,Math.ceil((S.end-Date.now())/1000));e.hidden=false;const x=Math.floor(r/60)+':'+String(r%60).padStart(2,'0');if(e.textContent!==x)e.textContent=x}else e.hidden=true;
 requestAnimationFrame(frame)}
requestAnimationFrame(frame);
/* ---------- 아래 칸 ---------- */
function bar(){const b=$('#bar');b.replaceChildren();const B=(l,f,c,id)=>{const e=el('button',l,c);e.type='button';if(id)e.id=id;e.onclick=f;b.append(e);return e};
 if(!host){const f=el('form'),i=el('input');i.maxLength=40;i.placeholder='말풍선으로 말하기';i.setAttribute('aria-label','말풍선');f.append(i,el('button','말하기','p'));f.onsubmit=e=>{e.preventDefault();const x=i.value.trim();if(!x)return;me.sy=x;me.t=Date.now();push();i.value='';i.blur()};b.append(f);return}
 const go=i=>net.set('state',{i:Math.max(0,Math.min(P.length-1,i))});B('이전',()=>go(S.i-1));B('다음 순서',()=>go(S.i+1),'p');
 const s=el('select');s.id='prog';s.setAttribute('aria-label','연수 순서');P.forEach((p,i)=>{const o=el('option',p.t);o.value=i;s.append(o)});s.onchange=()=>go(+s.value);b.append(s);
 B('정답 보기',()=>net.set('state',{...S,rev:!S.rev}),'','rv');B('시간 재기',()=>net.set('state',{...S,end:Date.now()+P[S.i].m*60000}),'','tm');
 const list=()=>Object.values(notes).sort((a,b)=>a.i-b.i||a.t-b.t);
 B('의견 모두 복사',()=>copy('아래는 연수 참석자들이 적은 의견이야. 비슷한 것끼리 묶어서 가장 많이 나온 업무부터 정리해 줘. 의견에 없는 내용은 더하지 마.\n\n'+list().map(n=>P[n.i].q+'\t'+n.x).join('\n')));
 B('엑셀로 저장',()=>{const q=x=>'"'+(/^[=+\-@]/.test(x)?"'":'')+String(x).replace(/"/g,'""')+'"',c='\ufeff'+[['질문','별명','의견','공감'],...list().map(n=>[P[n.i].q,n.n,n.x,Object.keys(n.l||{}).length])].map(r=>r.map(q).join(',')).join('\r\n'),a=el('a');a.href=URL.createObjectURL(new Blob([c],{type:'text/csv'}));a.download='연수 의견.csv';a.click()});
 let w=0;B('방 비우기',e=>{if(!w){w=1;e.target.textContent='한 번 더 누르면 모두 지워집니다';setTimeout(()=>{w=0;e.target.textContent='방 비우기'},4000)}else{net.wipe();say('방을 비웠습니다');if(net.live)setTimeout(()=>location.reload(),900)}})}
/* ---------- 입장 ---------- */
const v={k:Math.floor(Math.random()*Sprite.LIST.length),c:null,h:null,sd:0};const pv=()=>{const c=$('#pv').getContext('2d'),t=performance.now(),d=['down','right','up','left'][Math.floor(t/1100)%4];c.clearRect(0,0,192,276);guy(c,v,96,264,6,true,t,d);if(!$('#join').hidden)requestAnimationFrame(pv)};
const pick=k=>{v.k=k;v.c=v.h=null;document.querySelectorAll('#cast button').forEach((b,i)=>b.setAttribute('aria-pressed',i===k))};
Sprite.LIST.forEach((l,i)=>{const b=el('button');b.type='button';b.title=l[0];b.setAttribute('aria-label',l[0]);const c=el('canvas');c.width=32;c.height=46;c.getContext('2d').drawImage(Sprite.get(i,null,null,'down',0),0,0);b.append(c);b.onclick=()=>pick(i);$('#cast').append(b)});pick(v.k);requestAnimationFrame(pv);
$('#bc').onclick=()=>{v.c=((v.c??-1)+1)%Sprite.COL.length};$('#bh').onclick=()=>{v.h=((v.h??-1)+1)%Sprite.HC.length};$('#br').onclick=()=>{pick(Math.floor(Math.random()*Sprite.LIST.length));v.c=Math.floor(Math.random()*Sprite.COL.length);v.h=Math.floor(Math.random()*Sprite.HC.length)};
const m=location.search.match(/[?&]r=(\w+)/);if(m)$('#code').value=m[1];if(!FIREBASE){$('#code').value='1234';$('#nick').value=host?'':'선생님'}
const hostForm=()=>{$('#gh').hidden=true;$('#jp').textContent='발표자 화면입니다. 방 번호를 정하면 참석자가 그 번호로 들어옵니다.';$('#nl').hidden=true;$('#nick').required=false;$('#face').hidden=$('#cast').hidden=true;$('#go').textContent='방 열기';if(!$('#code').value)$('#code').value=store.get('room')||String(1000+Math.floor(Math.random()*9000))};
if(host)hostForm();else if(!FIREBASE){$('#gh').hidden=false;$('#gh').onclick=()=>{host=true;hostForm();$('#join form').requestSubmit()}}
$('#join form').onsubmit=async e=>{e.preventDefault();const b=$('#go');b.disabled=true;try{room=$('#code').value.replace(/\W/g,'');if(!room)throw Error('방 번호를 적어 주세요');net??=FIREBASE?await firebaseNet():demoNet();
  if(!host)me={n:$('#nick').value.trim().slice(0,8),k:v.k,c:v.c,h:v.h,x:500+Math.random()*600,y:560+Math.random()*250,s:''};
  bar();await net.open(room);if(host)store.set('room',room);else push();$('#join').hidden=true;
  if(host){const u=location.href.split(/[?#]/)[0]+'?r='+room,q=$('#qr');try{const c=qrcode(0,'M');c.addData(u);c.make();q.innerHTML=c.createSvgTag({scalable:true,margin:0})}catch(_){}q.append(el('div',net.live?u.replace(/^https?:\/\//,''):'연습 모드에서는 접속할 수 없습니다'),el('div','방 번호 '+room))}
  onState(S)}catch(x){me=null;say(x.message||'연결하지 못했습니다')}b.disabled=false};
}
