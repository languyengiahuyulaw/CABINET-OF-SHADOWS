/* V6.1: vá lỗi + đồ họa pixel. Nạp CUỐI CÙNG, ngay trước </body>. */
(function(){
'use strict';
const S=state, $=id=>document.getElementById(id), KEY='noi_cac_bong_dem_save_v1';
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
window.sfx=sfx; // bật lại âm thanh khi bắt đầu game

/* ===== 1. VÁ LỖI ===== */
const rawSet=Storage.prototype.setItem;
Storage.prototype.setItem=function(k,v){
  if(k===KEY&&(S.phase!=='lobby'||S.ministers.length!==14))return;
  return rawSet.call(this,k,v);
};
const load0=window.loadGameFromObject;
window.loadGameFromObject=d=>(d&&d.phase==='lobby')?load0(d):false;

S.ncbV51Reputation=S.ncbV51Reputation??100;
Object.defineProperty(S,'ncbGovernmentReputation',{enumerable:true,configurable:true,
  get:()=>S.ncbV51Reputation,set:v=>{S.ncbV51Reputation=v;}});

const init0=window.initGame;
window.initGame=function(){
  Object.assign(S,{pendingAppointments:[],dismissedCandidates:[],deferredAppointments:[],
    ncbV601ResourceActionWeek:0,ncbV6NoConfidenceRisk:false,ncbV51NoConfidenceRisk:false,
    ncbV6WeekPolicyCost:0,arrestSequence:null});
  return init0.apply(this,arguments);
};
const round0=window.startRound;
window.startRound=function(t,topic,sp,noConf){
  if(!noConf&&(S.ncbV6NoConfidenceRisk||S.ncbV51NoConfidenceRisk)&&S.noConfCooldown===0){
    S.ncbV6NoConfidenceRisk=S.ncbV51NoConfidenceRisk=false;
    return round0('BỎ PHIẾU TÍN NHIỆM CHỦ TỌA','law',-1,true);
  }
  return round0.apply(this,arguments);
};
['votingBannerTitle','uiSponsorBadge','proposalTitle'].forEach(id=>{
  const el=$(id); if(!el)return;
  new MutationObserver(()=>{if(/BẤT TÍN NHIỆM/.test(el.textContent))
    el.textContent=el.textContent.replace(/BẤT TÍN NHIỆM/g,'TÍN NHIỆM');
  }).observe(el,{childList:true});
});
document.addEventListener('click',e=>{
  if(S.phase==='appoint'&&['ncbV6Close','ncbV6Modal'].includes(e.target.id))S.phase='lobby';
},true);
const appoint0=window.openAppointModal;
window.openAppointModal=function(){
  if(!S.ministers.some(m=>m.vacant&&(m.ncbV6VacantAtWeek||m.vacantSinceRound||0)<S.round))
    return showToast('Ghế vừa trống, tuần sau mới bổ nhiệm được.');
  return appoint0.apply(this,arguments);
};

/* ===== 2. MÁY TÍNH + ĐIỆN THOẠI ===== */
document.head.insertAdjacentHTML('beforeend',`<style>
html,body{height:auto!important;min-height:100dvh;overflow-y:auto!important}
main{height:auto!important;overflow:visible!important}
#canvasWrapper{aspect-ratio:16/9!important;height:auto!important;min-height:0!important;max-height:none!important;flex:none!important}
canvas#gameCanvas{width:100%!important;height:100%!important;image-rendering:pixelated}
.rpg-box{border-radius:0;box-shadow:0 0 0 3px #080503,inset 0 0 0 2px #4a3622}
.rpg-btn{border-radius:0;position:relative;touch-action:manipulation}
.rpg-btn:focus-visible{outline:3px solid #fde047;outline-offset:2px}
.px-fx{position:fixed;width:6px;height:6px;pointer-events:none;z-index:20000}
</style>`);
const size=()=>{canvas.width=960;canvas.height=540;};
window.resizeCanvas=size; addEventListener('resize',size); size();
window.findMinisterAt=(cx,cy)=>{
  const r=canvas.getBoundingClientRect(),x=(cx-r.left)*960/r.width,y=(cy-r.top)*540/r.height;
  const i=S.ministers.findIndex(m=>!m.vacant&&((x-m.nx*960)/40)**2+((y-m.ny*540)/38)**2<=1);
  return i<0?null:i;
};

/* ===== 3. PHÒNG HỌP PIXEL (vẽ 1 lần ở 240x135, phóng 4x) ===== */
const room=document.createElement('canvas'); room.width=240; room.height=135;
(function(){
  const g=room.getContext('2d');
  const R=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  R(0,0,240,49,'#3b2a33'); for(let x=0;x<240;x+=8)R(x,0,1,44,'#49343d');
  R(0,44,240,5,'#5a3b24'); R(0,44,240,1,'#a8763f');
  for(let y=49;y<135;y+=6){R(0,y,240,6,(y/6|0)%2?'#6d482c':'#744e30');
    for(let x=(y*7)%31;x<240;x+=31)R(x,y,1,6,'#4f321e');}
  [26,190].forEach(x=>{ // cửa sổ đêm
    R(x,8,24,30,'#a8763f');R(x+2,10,20,26,'#141c3a');
    R(x+15,13,4,4,'#f5eec2');[[5,14],[9,22],[17,24]].forEach(p=>R(x+p[0],p[1],1,1,'#fff'));
    for(let i=0;i<5;i++){const h=5+(i*7)%9;R(x+2+i*4,36-h,4,h,'#0b0f22');R(x+3+i*4,38-h,1,1,'#f7c948');}
    R(x+11,10,2,26,'#a8763f');R(x-3,7,4,33,'#8f2d35');R(x+23,7,4,33,'#8f2d35');});
  R(101,8,38,36,'#3a2314');R(103,10,16,34,'#7a4a26');R(121,10,16,34,'#7a4a26');
  [106,124].forEach(x=>{R(x,14,10,10,'#62391c');R(x,28,10,12,'#62391c');});
  R(116,28,2,4,'#f7c948');R(122,28,2,4,'#f7c948');
  R(108,1,24,6,'#8f2d35');R(118,2,4,4,'#f7c948');
  [66,160].forEach(x=>{R(x,14,14,18,'#c59a52');R(x+2,16,10,14,'#efe2bd');R(x+4,19,6,4,'#7c8a6a');});
  [8,224].forEach(x=>{R(x+1,44,7,8,'#9a4f2b');R(x-1,34,11,9,'#2f6b3c');R(x+2,29,6,6,'#3f8a4b');});
  R(41,66,158,66,'#7e2832');R(43,68,154,62,'#8f2d35');
  for(let x=46;x<196;x+=6){R(x,70,2,2,'#c59a52');R(x,126,2,2,'#c59a52');}
  const table=(x,y,w,h)=>{R(x+2,y+3,w,h,'#00000055');R(x,y,w,h,'#a0662f');R(x,y,w,2,'#c98a47');R(x,y+h-3,w,3,'#5e3a1b');};
  table(48,56,144,16); table(48,72,22,50); table(170,72,22,50);
  for(let x=60;x<185;x+=28){R(x,61,7,5,'#f4ecd8');R(x+9,60,1,5,'#222');R(x+8,59,3,2,'#555');}
  for(let y=78;y<116;y+=18){R(61,y,6,5,'#f4ecd8');R(173,y,6,5,'#f4ecd8');}
  R(114,61,12,6,'#c59a52');
})();
window.drawRoom=function(){
  ctx.imageSmoothingEnabled=false; ctx.drawImage(room,0,0,960,540);
  const t=calm?0:S.time;
  ctx.fillStyle='rgba(8,8,24,.22)';ctx.fillRect(0,0,960,540);
  [240,480,720].forEach(x=>{ // đèn treo
    ctx.fillStyle='rgba(255,214,130,.09)';
    for(let i=0;i<5;i++)ctx.fillRect(x-30-i*18,20+i*36,60+i*36,36);
    ctx.fillStyle='#17120d';ctx.fillRect(x-2,0,4,12);ctx.fillRect(x-20,12,40,8);
    ctx.fillStyle='#ffe7a0';ctx.fillRect(x-12,20,24,4);
  });
  ctx.fillStyle='rgba(255,235,180,.5)';
  for(let i=0;i<22;i++)ctx.fillRect((i*137+t*(4+i%5))%960&~3,(i*89+t*6)%520&~3,4,4);
};

/* ===== 4. NHÂN VẬT PIXEL ===== */
const female=/Thảo|Hương|Mai|Lan|Linh|Yến|Trang|Uyên|Diệp|Hân|Trâm|Bích|Trúc|Ánh|^Bà /;
window.drawMinister=function(m){
  let x=m.nx*960,y=m.ny*540;
  const a=S.arrestSequence&&S.arrestSequence.ministerId===m.id?S.arrestSequence:null;
  if(a&&a.elapsed>=6.4){let k=Math.min(1,(a.elapsed-6.4)/(a.duration-6.4));k=k*k*(3-2*k);x+=(480-x)*k;y+=(65-y)*k;}
  if(m.shakeTimer>0){x+=(Math.random()-.5)*8;m.shakeTimer-=.016;}
  else if(m.fearReaction)x+=Math.sin(S.time*31+m.id)*2;
  ctx.save();ctx.translate(Math.round(x),Math.round(y));
  const P=(px,py,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(px*3,py*3,w*3,h*3);};
  const text=(s,px,py,c,sz)=>{ctx.font=`${sz}px VT323`;ctx.textAlign='center';ctx.fillStyle=c;ctx.fillText(s,px,py);};
  P(-7,-5,14,14,'#4a2418');P(-6,-4,12,12,'#6e3526'); // ghế
  if(m.vacant){P(-7,1,14,4,'#140d09');text(m.vacancyReason==='inventory'?'ĐÃ BỊ BẮT':'GHẾ TRỐNG',0,14,'#fca5a5',16);ctx.restore();return;}
  const F=FACTIONS[m.faction],mood=getMood(m.support),fem=female.test(m.name);
  const b=calm?0:(Math.sin(S.time*2+m.id)>.6?1:0);
  if(S.selectedId===m.id||S.hoveredId===m.id){P(-9,9,18,2,'#fde047');P(-1,-15+(S.time*4&1),2,2,'#fde047');}
  P(-7,2,14,8,'#17120d');
  P(-6,3,12,7,a&&a.elapsed>=5.2?'#eee':m.suit);
  if(a&&a.elapsed>=5.2)for(let i=-6;i<6;i+=3)P(i,3,1,7,'#111');
  else{P(-2,3,4,4,'#f8fafc');P(-1,3,2,6,F.tie);P(3,4,2,2,F.color);
    if(m.faction==='conserv'){P(-6,3,3,1,'#f7c948');P(3,3,3,1,'#f7c948');}
    if(m.faction==='populist')P(-3,3,6,1,F.color);}
  ctx.translate(0,b*3);
  P(-6,-9,12,12,'#17120d');P(-5,-8,10,10,m.skin);
  P(-5,-9,10,3,m.hair);P(-5,-7,1,3,m.hair);P(4,-7,1,3,m.hair);
  if(fem){P(-6,-8,2,11,m.hair);P(4,-8,2,11,m.hair);}
  else if(m.faction==='economy')P(-2,-10,7,2,m.hair);
  const blink=(S.time+m.id*.7)%4<.12;
  P(-3,-4,2,blink?1:2,'#111');P(1,-4,2,blink?1:2,'#111');
  if(m.faction==='tech'||m.hasGlasses){ctx.strokeStyle='#cbd5e1';ctx.lineWidth=2;ctx.strokeRect(-11,-15,10,10);ctx.strokeRect(1,-15,10,10);}
  if(mood==='oppose'){P(-3,-5,2,1,'#7f1d1d');P(1,-5,2,1,'#7f1d1d');P(-2,0,4,1,'#7f1d1d');}
  else if(mood==='support'){P(-2,0,4,1,'#8a3b2a');P(-3,-1,1,1,'#8a3b2a');P(2,-1,1,1,'#8a3b2a');}
  else P(-1,0,2,1,'#78350f');
  if(m.sweating||m.fearReaction)P(5,-6+(S.time*6&3),1,2,'#38bdf8');
  ctx.translate(0,-b*3);
  if(m.voteResult!==null){P(5,-12,6,6,m.voteResult?'#16a34a':'#dc2626');text(m.voteResult?'✓':'✕',24,-20,'#fff',20);}
  else{P(-3,-14,6,3,'#17120d');P(-2,-13,4,1,mood==='support'?'#22c55e':mood==='undecided'?'#facc15':'#ef4444');}
  if(m.scandal){P(-9,-12,4,5,'#dc2626');text('!',-21,-22,'#fff',18);}
  ctx.fillStyle='#0c0806';ctx.fillRect(-36,30,72,15);ctx.fillStyle=F.color;ctx.fillRect(-36,45,72,2);
  text(m.role,0,42,'#fef3c7',15);ctx.restore();
};

/* ===== 5. HIỆU ỨNG + ÂM THANH ===== */
function burst(x,y,colors,n){
  if(calm)return;
  for(let i=0;i<n;i++){const d=document.createElement('i');d.className='px-fx';
    d.style.cssText=`left:${x}px;top:${y}px;background:${colors[i%colors.length]}`;document.body.appendChild(d);
    const dx=(Math.random()-.5)*(n>20?600:80),dy=(Math.random()-.7)*(n>20?400:70);
    d.animate([{transform:'none',opacity:1},{transform:`translate(${dx}px,${dy}px)`,opacity:0}],
      {duration:n>20?1400:450,easing:'steps(9)'}).onfinish=()=>d.remove();}
}
document.addEventListener('pointerdown',e=>{
  const b=e.target.closest('button');
  if(b&&!b.disabled){sfx.playTone('square',520,780,.06,.035);burst(e.clientX,e.clientY,['#fde047','#fef3c7'],8);}
  else if(e.target===canvas&&findMinisterAt(e.clientX,e.clientY)!==null){sfx.playTone('square',330,660,.09,.04);burst(e.clientX,e.clientY,['#7dd3fc','#fff'],10);}
},true);
let last=null;
document.addEventListener('pointerover',e=>{
  const b=e.target.closest('button');
  if(e.pointerType==='mouse'&&b&&b!==last&&!b.disabled)sfx.playTone('square',260,260,.03,.015);
  last=b;
});
const end=$('endModal');
new MutationObserver(()=>{
  if(end.classList.contains('hidden'))return;
  const ok=/THÔNG QUA|GIỮ VỮNG/.test($('endTitle').textContent);
  burst(innerWidth/2,innerHeight/3,ok?['#fde047','#22c55e','#38bdf8']:['#ef4444','#7f1d1d'],60);
}).observe(end,{attributes:true,attributeFilter:['class']});
})();
