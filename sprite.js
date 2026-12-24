/* 도트 캐릭터: 32x46 칸에 부위별로 그리고 외곽선과 명암을 넣는다. 원화 없이 코드로만 만든 그림이다. */
const Sprite=(()=>{
const SW=32,SH=46,Y0=6;
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
const css=c=>`rgb(${c})`;
const ramps={};
const ramp=h=>ramps[h]??=(()=>{const b=hex(h),l=(b[0]*.3+b[1]*.59+b[2]*.11)/255;return[css(mix(b,[255,244,214],l>.85?.5:.26)),css(b),css(mix(b,[52,36,92],l>.8?.2:.3)),css(mix(b,[26,18,44],l>.8?.62:.74))]})();
const SKIN=['#ffd9b8','#f7c79c','#e0a878','#b87c52'];
const HC=['#2c2430','#5a3825','#8a5530','#c98a45','#8b8794','#a8403a','#3b4a7a'];
const COL=['#d8432f','#2f5fd0','#2f9560','#f0a92a','#7d55b8','#1797a6','#e8759a','#47546c'];
/* 머리 모양: f 앞, s 옆(오른쪽 보기), b 뒤. 각 숫자는 그 세로줄의 머리카락이 끝나는 높이 */
const H={
 part:{f:[15,15,13,11,9,8,8,7,7,8,8,9,9,10,10,10,10,9,9,11,13,15],s:[15,16,16,16,16,15,14,12,11,11,11,12,12,10,9,9,10,10,11,11,10,8],b:16},
 crop:{f:[13,13,11,9,8,8,9,8,8,9,8,8,9,8,8,9,8,8,8,11,13,13],s:[13,15,15,15,15,14,12,11,10,10,11,12,10,9,8,8,9,8,8,9,8,7],b:15},
 bang:{f:[17,17,15,10,9,9,10,10,9,9,10,10,10,9,9,10,10,9,10,15,17,17],s:[17,18,18,18,18,18,18,18,17,16,14,12,11,11,11,11,11,11,11,11,11,9],b:18},
 long:{f:[24,25,24,13,11,10,10,9,9,8,8,9,9,10,10,11,11,12,13,24,25,24],s:[25,26,27,27,27,27,26,25,24,18,14,12,11,10,10,9,9,10,10,11,10,8],b:28,back:1},
 pony:{f:[14,14,13,11,10,9,9,8,8,8,8,9,9,10,10,10,10,10,11,13,14,14],s:[13,14,15,15,15,14,13,12,11,11,12,13,11,10,9,9,9,9,10,10,9,8],b:15,tail:1},
 bun:{f:[13,13,11,10,9,8,8,7,7,7,7,7,7,7,7,8,8,9,10,11,13,13],s:[12,14,14,14,14,13,12,11,11,11,12,12,10,9,8,8,8,8,8,8,8,7],b:14,bun:1},
 twin:{f:[14,14,13,12,11,11,10,10,10,11,8,8,11,10,10,10,11,11,12,13,14,14],s:[13,15,15,15,15,14,14,13,12,12,13,13,12,11,11,11,10,10,10,10,10,8],b:15,twin:1},
 curl:{f:[18,19,17,12,10,9,10,9,8,9,8,8,9,8,9,10,9,10,12,17,19,18],s:[18,19,20,20,20,20,19,19,18,16,14,13,12,11,11,12,11,11,12,11,11,9],b:19,puff:1},
 spike:{f:[13,13,11,10,9,10,8,9,7,8,9,7,8,9,7,9,8,10,9,11,13,13],s:[13,15,15,15,14,14,12,11,10,11,12,12,10,9,8,9,7,9,8,9,8,7],b:15,spk:1},
 bob:{f:[19,20,20,14,11,10,9,9,9,10,10,11,11,11,11,11,11,12,14,20,20,19],s:[19,20,21,21,21,21,21,20,19,17,14,12,11,10,10,10,11,11,11,11,10,8],b:21},
 bald:{f:[0,14,13,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,13,14,0],s:[0,14,16,16,16,15,14,13,0,0,0,0,0,0,0,0,0,0,0,0,0,0],b:0}
};
/* 캐릭터 목록: 이름, 피부, 머리 모양, 머리색, 옷, 옷색, 바지색, 그 밖 */
const LIST=[
 ['담임',0,'part',0,'shirt',1,'#39455c',{glass:1,lan:'#f0a92a'}],
 ['니트',0,'bob',1,'knit',6,'#5b6b86',{}],
 ['체육',1,'crop',0,'track',0,'track',{cap:'top',whis:1}],
 ['과학',0,'curl',2,'lab',5,'#47546c',{gog:1}],
 ['미술',0,'long',5,'apron',4,'#39455c',{beret:'#c23b4e'}],
 ['음악',1,'pony',0,'suit',7,'#2f3648',{phones:1}],
 ['사서',0,'bun',4,'cardi',2,'skirt',{glass:1,book:1}],
 ['정장',0,'part',4,'suit',1,'#28324a',{beard:'#8b8794'}],
 ['후드',1,'spike',1,'hood',3,'#47546c',{}],
 ['멜빵',0,'twin',1,'over',0,'over',{ribbon:1}],
 ['패딩',0,'bang',0,'coat',5,'#39455c',{scarf:'#e8d7b8',beanie:1}],
 ['배낭',2,'crop',1,'tee',2,'#a07a4c',{pack:'#c9642e',straw:1}],
 ['원피스',0,'long',0,'dress',6,'dress',{}],
 ['한복 치마',0,'bun',0,'hanW',0,'#2f5fd0',{pin:1}],
 ['한복 두루마기',0,'part',0,'hanM',1,'#f2ead8',{gat:1}],
 ['우비',0,'bang',1,'rain',3,'#4b7bbd',{hoodie:'rain'}],
 ['곰 후드',1,'bang',1,'hood',7,'#6d4a33',{hoodie:'bear'}],
 ['토끼 후드',0,'twin',3,'hood',6,'#e9dfe6',{hoodie:'rab'}],
 ['개구리 후드',0,'crop',0,'hood',2,'#3b6d4c',{hoodie:'frog'}],
 ['감자',1,'crop',2,'hood',7,'#6b7f4a',{hoodie:'pot'}],
 ['졸업',0,'long',1,'gown',7,'#2b3040',{grad:1}],
 ['요리',2,'crop',0,'chef',0,'#39455c',{chef:1}],
 ['선글라스',3,'crop',0,'tee',3,'#e9e2d2',{sun:1}],
 ['은발',0,'curl',4,'cardi',4,'#5b6b86',{glass:1}],
 ['민머리',1,'bald',0,'shirt',2,'#47546c',{beard:'#2c2430',tieR:1}],
 ['파란 머리',0,'spike',6,'coat',0,'#2b3040',{}],
 ['야간 자습',0,'pony',3,'track',4,'track',{glass:1}],
 ['가디건',3,'curl',0,'cardi',3,'#39455c',{lan:'#2f5fd0'}]
];
const cache=new Map();
function make(k,c,hc,dir,f){
 const L=LIST[k%LIST.length],sk=SKIN[L[1]],hs=H[L[2]],hcol=HC[hc==null?L[3]:hc],fit=L[4],top=fit==='hood'&&L[7].hoodie==='bear'&&c==null?'#8a5f3f':fit==='hood'&&L[7].hoodie==='pot'&&c==null?'#c79a5b':COL[c==null?L[5]:c],o=L[7];
 const cv=document.createElement('canvas');cv.width=SW;cv.height=SH;const g=cv.getContext('2d');
 const M=['',];const mid={};const m=(h,flat)=>{const q=h+(flat?'!':'');return mid[q]??=(M.push([h,flat]),M.length-1)};
 const G=()=>new Uint8Array(SW*SH),px=(a,x,y,v)=>{y+=Y0;if(x>=0&&x<SW&&y>=0&&y<SH)a[y*SW+x]=v},rc=(a,x,y,w,h,v)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)px(a,x+i,y+j,v)},rows=(a,y,hw,v,cx=16)=>hw.forEach((w,i)=>{if(w)rc(a,cx-w,y+i,w*2,1,v)});
 const put=(a,noOut)=>{const at=(x,y)=>x<0||y<0||x>=SW||y>=SH?0:a[y*SW+x];
  for(let y=0;y<SH;y++)for(let x=0;x<SW;x++){const v=at(x,y);if(!v){if(noOut)continue;const n=at(x-1,y)||at(x+1,y)||at(x,y-1)||at(x,y+1);if(n){g.fillStyle=ramp(M[n][0])[3];g.fillRect(x,y,1,1)}}
   else{const[h,flat]=M[v],r=ramp(h);g.fillStyle=flat?h:(!at(x,y+1)||!at(x+1,y)||!at(x+1,y+1))?r[2]:(!at(x,y-1)||!at(x-1,y))?r[0]:r[1];g.fillRect(x,y,1,1)}}};
 const S=m(sk),HR=m(hcol),T=m(top),W=m('#f4f1ea'),INK='#2a2136',K=m(INK,1);
 const st=f===1||f===3,B=st?-1:0,up=dir==='up',sd=dir==='side';
 const pants=L[6]==='track'||L[6]==='over'?top:L[6]==='skirt'?'#6d5a7a':L[6]==='dress'?sk:L[6],PT=m(pants),SH1=m(fit==='hanW'||fit==='hanM'?'#f4f1ea':fit==='rain'?'#3f7d5a':fit==='suit'||fit==='gown'?'#3a2d2a':'#e9e6df');
 const long=['dress','hanW','gown'].includes(fit)||L[6]==='skirt',sleeve=fit==='lab'||fit==='chef'?W:fit==='apron'||fit==='over'?W:fit==='gown'?T:T,shortS=fit==='tee';
 const dk=h=>{const r=mix(hex(h),[52,36,92],.32);return'#'+r.map(v=>v.toString(16).padStart(2,'0')).join('')},lt=h=>{const r=mix(hex(h),[255,250,235],.45);return'#'+r.map(v=>v.toString(16).padStart(2,'0')).join('')};
 // 머리 뒤쪽
 const back=G(),puff=hs.puff&&!o.hoodie;
 if(!o.hoodie){
  if(hs.back&&!up){sd?rc(back,5,10+B,9,17,HR):rc(back,5,10+B,22,16,HR)}
  if(hs.tail&&!up){if(sd){rows(back,5+B,[2,3,3,3,3,3,3,2,2,1],HR,4);}else{rc(back,24,6+B,5,10,HR);rc(back,25,16+B,3,3,HR)}}
  if(hs.twin){if(sd){rc(back,2,11+B,5,9,HR);rc(back,3,20+B,3,3,HR)}else for(const x of[1,26]){rc(back,x,10+B,5,10,HR);rc(back,x+1,20+B,3,3,HR)}}
  if(hs.bun&&!o.gat)rows(back,-2+B,[3,4,5,5,4],HR,sd?12:16)}
 if(o.pack&&!up)sd?rc(back,6,20+B,7,11,m(o.pack)):0;
 if(!up)put(back);
 // 다리
 const leg=G();
 if(sd){const a=f===1?[4,-4]:f===3?[-3,4]:[0,0];for(const[i,d]of[[1,a[1]],[0,a[0]]]){const l=G();const y=30,lift=d<0?1:0;for(let j=0;j<6;j++)rc(l,14+Math.round(d*j/6),y+j-lift,4,1,long&&fit!=='gown'?(fit==='hanW'?PT:S):i?m(dk(pants)):PT);rc(l,14+d,36-lift,d>0||!d?6:5,2,SH1);put(l)}}
 else for(const[x,n]of[[11,1],[17,3]]){const l=G(),u=f===n?2:0;rc(l,x,30,4,6-u,long&&fit!=='gown'?S:PT);if(fit==='track'&&!up)rc(l,x===11?11:20,30,1,6-u,W);rc(l,x-(x===11?1:0),36-u,5,2,SH1);put(l)}
 // 뒤쪽 팔(옆모습)
 const arm=(x,dx,dy,front)=>{const a=G();for(let j=0;j<7;j++)rc(a,x+Math.round(dx*j/7),22+B+j+dy*(j>4?1:0),3+(fit==='coat'||fit.startsWith('han')?1:0),1,shortS&&j>2?S:sleeve);rc(a,x+dx,29+B+dy,3,2,S);if(fit==='track')rc(a,x+(front?1:0),22+B,1,6,W);put(a)};
 const sw=f===1?3:f===3?-3:0;
 if(sd)arm(14,-sw,0,0);
 // 몸통
 const b=G(),y=21+B;
 if(sd){rows(b,y,[4,5,5,5,5,5,5,5,5,5],T);
  if(fit==='lab'||fit==='chef'){rows(b,y,[4,5,5,5,5,5,5,5,5,5],W);if(fit==='lab')rows(b,y+10,[5,6,6,5],W)}
  if(fit==='knit')for(const j of[3,6])rc(b,11,y+j,10,1,W);
  if(fit==='coat')for(const j of[3,6,9])rc(b,11,y+j,10,1,m(dk(top)));if(fit==='coat')rows(b,y+10,[6,5],T);
  if(fit==='cardi'||fit==='suit'||fit==='shirt')rc(b,19,y,2,10,W);
  if(fit==='apron'||fit==='over'){rows(b,y,[4,5,5,5],W);rc(b,fit==='over'?11:15,y+4,fit==='over'?10:6,6,T)}
  if(fit==='rain')rows(b,y+10,[6,7],T);
  if(fit==='hanM')rows(b,y+10,[6,6,7,6],T);
  if(L[6]==='skirt')rows(b,y+9,[5,6,6,6],m('#6d5a7a'));
  if(fit==='dress')rows(b,y+7,[5,6,7,7,8,8],T);
  if(fit==='gown')rows(b,y+8,[5,6,6,7,7,7],T);
  if(fit==='hanW'){rows(b,y,[4,5,5,5],m('#f6e7c1'));rows(b,y+4,[5,6,7,7,8,8,9,9,9,8],T)}
 }else{rows(b,y,[5,6,7,7,7,7,7,7,7,7],T);const D=m(dk(top)),LT=m(lt(top));
  const F=!up;
  if(fit==='shirt'){rows(b,y,[5,6,7,7,7,7,7,7,7,7],T);if(F){rc(b,13,y,2,2,W);rc(b,17,y,2,2,W);const t=m(o.tieR?'#d8432f':'#28324a');rc(b,15,y+1,2,7,t);rc(b,14,y,4,1,t)}rc(b,9,y+9,14,1,m('#5a3825'))}
  if(fit==='knit'){for(const j of[2,5,8])rc(b,9,y+j,14,1,W);if(F)rc(b,12,y,8,1,W)}
  if(fit==='track'){rc(b,11,y,10,1,D);if(F)rc(b,15,y,2,10,W)}
  if(fit==='lab'){rows(b,y,[5,6,7,7,7,7,7,7,7,7,7,8,8,7],W);if(F){rc(b,14,y,4,10,T);px(b,13,y+2,m('#c9c4ba'));px(b,18,y+2,m('#c9c4ba'));rc(b,19,y+6,3,1,m('#c9c4ba'));rc(b,20,y+3,2,1,m('#d8432f'))}}
  if(fit==='apron'){rows(b,y,[5,6,7,7,7,7,7,7,7,7],W);if(F){rc(b,11,y+2,10,8,T);rows(b,y+10,[6,6],T);rc(b,12,y,1,2,T);rc(b,19,y,1,2,T);px(b,13,y+5,m('#f0a92a',1));px(b,17,y+7,m('#6fd0c0',1));px(b,18,y+4,m('#f4f1ea',1))}else{rc(b,9,y+6,14,1,T);rc(b,14,y+7,4,2,T)}}
  if(fit==='suit'){if(F){rc(b,14,y,4,4,W);rc(b,15,y+4,2,2,W);rc(b,15,y+1,2,5,m('#d8432f'));px(b,13,y+3,D);px(b,18,y+3,D);px(b,15,y+8,m('#f0c860',1))}else rc(b,15,y+6,2,4,D)}
  if(fit==='cardi'){if(F){rc(b,13,y,6,10,W);px(b,12,y+4,m('#f4f1ea',1));px(b,12,y+7,m('#f4f1ea',1))}}
  if(fit==='hood'){if(F){rc(b,12,y,8,1,D);px(b,14,y+2,W);px(b,14,y+3,W);px(b,17,y+2,W);px(b,17,y+3,W);rows(b,y+6,[4,4,4],D);rows(b,y+7,[3,3],LT)}else rows(b,y,[5,4,3],D)}
  if(fit==='over'){rows(b,y,[5,6,7,7,7,7,7,7,7,7],W);for(const j of[1,3])rc(b,9,y+j,14,1,m('#e58a86'));rc(b,11,y+4,10,6,T);rc(b,9,y+7,14,3,T);rc(b,11,y,2,4,T);rc(b,19,y,2,4,T);if(F){px(b,11,y+4,m('#f0c860',1));px(b,20,y+4,m('#f0c860',1));rc(b,14,y+6,4,2,D)}}
  if(fit==='coat'){rows(b,y,[6,7,8,8,8,8,8,8,8,8,8,7],T);for(const j of[3,6,9])rc(b,8,y+j,16,1,D);if(F)rc(b,15,y,1,12,LT)}
  if(fit==='dress'){rows(b,y+6,[6,7,8,9,9,10,10],T);rc(b,10,y+6,12,1,W);if(F){rc(b,12,y,3,2,W);rc(b,17,y,3,2,W);px(b,15,y+3,W);px(b,15,y+5,W)}}
  if(fit==='hanW'){rows(b,y,[5,6,7,7],m('#f6e7c1'));rows(b,y+4,[7,8,9,9,10,10,11,11,11,10],T);if(F){rc(b,14,y,1,3,W);rc(b,16,y+1,2,1,m('#d8432f'));rc(b,16,y+2,1,6,m('#d8432f'))}for(const x of[10,14,18,22])rc(b,x,y+7,1,6,D)}
  if(fit==='hanM'){rows(b,y,[5,6,7,7,7,7,7,8,8,8,9,9,9,8],T);if(F){rc(b,13,y,2,3,W);rc(b,15,y+2,2,2,W);rc(b,16,y+4,2,5,W)}rc(b,9,y+5,14,1,W)}
  if(fit==='rain'){rows(b,y+9,[8,8,8],T);if(F){rc(b,15,y,1,12,D);for(const j of[2,5,8])px(b,17,y+j,W)}}
  if(fit==='chef'){rows(b,y,[5,6,7,7,7,7,7,7,7,7,7],W);if(F){for(const j of[2,5,8]){px(b,13,y+j,K);px(b,18,y+j,K)}rows(b,y-1,[0,4],m('#d8432f'))}}
  if(fit==='gown'){rows(b,y+7,[8,8,8,9,9,9,8],T);if(F){rc(b,13,y,2,12,m('#f0a92a'));rc(b,17,y,2,12,m('#f0a92a'))}}
  if(L[6]==='skirt')rows(b,y+8,[7,8,8,9,9],m('#6d5a7a'));
  if(fit==='tee'&&F){rc(b,13,y,6,1,S);rows(b,y+4,[2,3,2],W)}
  if(o.lan&&F){const l=m(o.lan,1);px(b,12,y+1,l);px(b,13,y+2,l);px(b,13,y+3,l);px(b,14,y+4,l);px(b,19,y+1,l);px(b,18,y+2,l);px(b,18,y+3,l);px(b,17,y+4,l);rc(b,14,y+5,4,3,W);rc(b,15,y+6,2,1,m('#5b7fa6',1))}
  if(o.whis&&F){px(b,13,y+1,K);px(b,18,y+1,K);px(b,14,y+3,K);px(b,17,y+3,K);rc(b,15,y+4,2,2,m('#f0c860'))}
 }
 put(b);
 if(o.pack&&up){const p=G();rows(p,20+B,[5,6,6,6,6,6,6,6,6,6,5],m(o.pack));rc(p,12,26+B,8,1,m(dk(o.pack)));rc(p,15,22+B,2,2,m('#f0c860'));put(p)}
 else if(o.pack&&!sd){const p=G();rc(p,10,21+B,2,8,m(o.pack));rc(p,20,21+B,2,8,m(o.pack));put(p,1)}
 if(sd)arm(14,sw,0,1);else{const a=f===1?-1:f===3?1:0;arm(6-(fit==='coat'?1:0),0,a,0);arm(23,0,-a,1)}
 if(o.book&&!up){const p=G();sd?rc(p,17+sw,25+B,5,6,m('#c23b4e')):(rc(p,20,24+B,6,7,m('#c23b4e')),rc(p,21,25+B,4,1,m('#f0c860')));put(p);const h=G();sd?rc(h,17+sw,28+B,3,2,S):rc(h,23,28+B,3,2,S);put(h)}
 if(up)put(back);
 // 얼굴
 const h=G(),hy=6+B,HW=[6,8,9,10,10,10,10,10,10,10,10,9,8,6];
 if(!o.hoodie&&!hs.back&&L[2]!=='bob'&&L[2]!=='bang'&&L[2]!=='curl'){if(sd);else{rc(h,4,13+B,2,3,S);rc(h,26,13+B,2,3,S)}}
 rows(h,hy,HW,S);if(sd)px(h,26,14+B,S);
 if(!up){const E=(x)=>{const c2=o.sun?K:K;rc(h,x,12+B,2,3,c2);px(h,x,12+B,m('#ffffff',1))},pk=m(L[1]>2?'#a8603f':'#f39a92',1);
  if(f===9){for(const x of sd?[21]:[10,20])rc(h,x,14+B,2,1,K)}else if(sd)E(21);else{E(10);E(20)}
  if(sd){rc(h,19,16+B,2,1,pk);rc(h,23,17+B,2,1,m('#a8483f',1))}else{rc(h,8,16+B,2,1,pk);rc(h,22,16+B,2,1,pk);rc(h,15,17+B,2,1,m('#a8483f',1));if(k%3===0){px(h,14,16+B,m('#a8483f',1));px(h,17,16+B,m('#a8483f',1))}else if(k%3===1)rc(h,15,18+B,2,1,m('#e8857a',1))}
  if(o.beard){const bd=m(o.beard);if(sd){rc(h,18,18+B,7,2,bd);rc(h,16,15+B,2,4,bd)}else{rows(h,18+B,[8,6],bd);rc(h,6,15+B,2,3,bd);rc(h,24,15+B,2,3,bd);rc(h,13,16+B,6,1,bd)}}}
 put(h);
 // 앞머리
 const dome=x=>{const d=Math.abs(x-15.5);return d<6?3:d<8?4:d<10?5:7};
 const hr=G(),fr=up?null:sd?hs.s:hs.f;
 if(up){if(hs.b)for(let x=5;x<27;x++){const e=x<7||x>24?hs.b-2:hs.b;for(let yy=dome(x);yy<=e;yy++)px(hr,x,yy+B,HR)}else for(const x of[6,7,24,25])rc(hr,x,11+B,1,4,HR),0}
 else for(let i=0;i<22;i++){const x=5+i;if(fr[i])for(let yy=hs===H.bald?11:dome(x);yy<=fr[i];yy++)px(hr,x,yy+B,HR)}
 if(hs.spk)for(const[x,n]of[[7,2],[10,3],[14,3],[18,4],[22,2]])rows(hr,3+B-n,Array.from({length:n+1},(_,i)=>Math.min(1+(i>>1),2)),HR,x+1);
 if(puff)for(const[x,yy]of[[4,8],[4,12],[27,8],[27,12],[8,2],[13,1],[18,1],[23,3]])rows(hr,yy+B,[1,2,2,1],HR,x+(x>20?0:1));
 if(hs!==H.bald&&!up){const hl=m(lt(hcol),1);for(const x of sd?[9,10,11,13]:[9,10,11,12,14])px(hr,x,6+B-(x>10?1:0),hl)}
 if(!(o.hoodie&&up))put(hr);
 if(hs.tail&&up){const p=G();rows(p,8+B,[2,3,3,3,3,3,3,3,2,2,1],HR);rc(p,14,8+B,4,1,m('#e8759a'));put(p)}
 if(hs.tail&&sd){const p=G();rc(p,5,7+B,2,3,m('#e8759a'));put(p,1)}
 // 안경
 if(!up&&(o.glass||o.sun||o.gog)){const p=G(),fr2=m(o.gog?'#3d6f8f':'#3a2f45',1),gl=m(o.gog?'#9fe0ea':o.sun?'#2a2136':'#ffffff',1);const box=(x,w)=>{rc(p,x,11+B,w,1,fr2);rc(p,x,15+B,w,1,fr2);rc(p,x,12+B,1,3,fr2);rc(p,x+w-1,12+B,1,3,fr2);if(o.sun||o.gog)rc(p,x+1,12+B,w-2,3,gl)};
  if(o.gog){if(sd){rc(p,6,6+B,19,1,fr2);rc(p,18,5+B,7,4,fr2);rc(p,19,6+B,5,2,gl)}else{rc(p,6,6+B,20,1,fr2);rc(p,8,5+B,7,4,fr2);rc(p,17,5+B,7,4,fr2);rc(p,9,6+B,5,2,gl);rc(p,18,6+B,5,2,gl)}}
  else if(sd){box(19,6);rc(p,12,12+B,7,1,fr2)}else{box(8,6);box(18,6);rc(p,14,12+B,4,1,fr2)}put(p,1)}
 // 목도리, 머리 장식, 모자
 if(o.scarf){const p=G(),s=m(o.scarf);rows(p,19+B,[7,8,7],s);if(!up)rc(p,sd?17:18,21+B,3,6,s);if(!up)rc(p,sd?17:18,24+B,3,1,m('#d8432f'));put(p)}
 const hat=G();
 if(o.cap){const c1=m(dk(top));for(let x=5;x<27;x++)for(let yy=dome(x)-1;yy<=7;yy++)px(hat,x,yy+B,T);if(!up)sd?rc(hat,20,8+B,11,2,c1):rows(hat,8+B,[11,10],c1);if(!up&&!sd)rows(hat,4+B,[2,2],W)}
 if(o.beret){const v=m(o.beret);rows(hat,0+B,[5,9,11,12,12,11],v,sd?14:14);rc(hat,14,-2+B,2,2,v)}
 if(o.beanie){const v=m('#e8d7b8'),q=m('#d8432f');for(let x=5;x<27;x++)for(let yy=dome(x)-1;yy<=6;yy++)px(hat,x,yy+B,q);rows(hat,6+B,[11,11,11],v);rows(hat,-3+B,[2,3,3,2],v)}
 if(o.straw){const v=m('#e2b866');rows(hat,1+B,[6,8,8,8],v);rows(hat,5+B,[8],m('#a8403a'));rows(hat,6+B,[14,15,13],v)}
 if(o.gat){const v=m('#2b2733');rows(hat,-3+B,[5,6,6,6,6],v);rows(hat,2+B,[6],m('#6b6478'));rows(hat,3+B,[14,15,13],v);if(!up){px(hat,sd?20:7,17+B,K)}}
 if(o.chef){rows(hat,-5+B,[5,8,9,9,8,8],W);rows(hat,1+B,[8,8,9,9],W)}
 if(o.grad){const v=m('#2f3648');rows(hat,3+B,[9,10,10],v);rows(hat,-1+B,[4,9,14,9],v);if(!up){rc(hat,sd?22:25,1+B,1,6,m('#f0c860'));rc(hat,sd?21:24,7+B,3,2,m('#f0c860'))}}
 if(o.hoodie){const a=o.hoodie,v=T;
  if(up)for(let x=4;x<28;x++)rc(hat,x,Math.max(2,dome(Math.min(26,Math.max(5,x)))-2)+B,1,19-(x<6||x>25?4:0),v);
  else{const D=dome;for(let x=4;x<28;x++){const t0=D(Math.min(26,Math.max(5,x)))-2,inX=sd?(x>=13&&x<=27):(x>=7&&x<=24);rc(hat,x,t0+B,1,inX?6-t0+(Math.abs(x-(sd?20:15.5))>7?1:0):18-t0+(x<6||x>25?-2:0),v)}}
  if(a==='bear')for(const x of sd?[10]:[7,24]){rows(hat,-3+B,[2,3,3,3],v,x);if(!up)rows(hat,-2+B,[1,1],m('#e8c49a'),x)}
  if(a==='rab')for(const x of sd?[12]:[10,22]){rows(hat,-6+B,[1,2,2,2,2,2,2,2],v,x);if(!up)rows(hat,-4+B,[1,1,1,1],m('#fff0f4'),x)}
  if(a==='frog')for(const x of sd?[18]:[9,23]){rows(hat,-3+B,[2,3,3,3,3],v,x);if(!up){rows(hat,-2+B,[2,2,2],m('#ffffff',1),x);rc(hat,x-1,-1+B,2,2,K)}}
  if(a==='pot'){const l=m('#4fa35c');rc(hat,15,-3+B,2,4,m('#3f7d4a'));rows(hat,-5+B,[2,3,2],l,12);rows(hat,-6+B,[2,3,2],l,20);for(const[x,yy]of[[9,4],[22,5],[13,2]])rc(hat,x,yy+B,2,1,m('#8a6236',1))}
  if(a==='rain'&&!up)rc(hat,sd?14:8,6+B,sd?12:16,1,m(dk(top)))}
 put(hat);
 const dec=G();
 if(o.ribbon){const q=m('#f0a92a');const cx=sd?12:16;rc(dec,cx-4,0+B,3,4,q);rc(dec,cx+1,0+B,3,4,q);rc(dec,cx-1,1+B,2,2,m('#d8842a'))}
 if(o.pin&&!up){rc(dec,sd?6:9,0+B,sd?12:14,1,m('#f0c860'));rc(dec,sd?18:22,-1+B,2,3,m('#2f9560'))}
 if(o.phones){const q=m('#e8432f');if(sd){rc(dec,12,2+B,3,10,m('#39455c'));rows(dec,11+B,[2,3,3,3,2],q,14)}else{rows(dec,1+B,[8],m('#39455c'));rc(dec,5,2+B,3,1,m('#39455c'));rc(dec,24,2+B,3,1,m('#39455c'));rc(dec,4,3+B,1,8,m('#39455c'));rc(dec,27,3+B,1,8,m('#39455c'));rc(dec,3,11+B,3,5,q);rc(dec,26,11+B,3,5,q)}}
 put(dec);
 return cv}
function get(k,c,h,dir,f){const q=[k,c,h,dir,f].join();let v=cache.get(q);if(!v){v=make(k,c,h,dir==='left'||dir==='right'?'side':dir,f);if(dir==='left'){const t=document.createElement('canvas');t.width=SW;t.height=SH;const g=t.getContext('2d');g.scale(-1,1);g.drawImage(v,-SW,0);v=t}cache.set(q,v)}return v}
return{get,LIST,HC,COL,SW,SH,foot:44}})();
