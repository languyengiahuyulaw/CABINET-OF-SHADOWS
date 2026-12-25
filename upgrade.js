/* V6.2 — Phong cách Chibi 16-bit + bàn ghế + cảnh bắt giữ + biểu tình/vây báo chí.
   Nạp SAU upgrade.js, ngay trước </body>. Phụ thuộc các hàm/biến gốc của game. */
(function(){
'use strict';
const S=state, calm=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Toạ độ 14 ghế, giống hệt trong createCabinet() của game gốc (để vẽ ghế đúng chỗ). */
const SEATS=[
 {nx:185/960,ny:205/540},{nx:300/960,ny:205/540},{nx:415/960,ny:205/540},
 {nx:545/960,ny:205/540},{nx:660/960,ny:205/540},{nx:775/960,ny:205/540},
 {nx:135/960,ny:270/540},{nx:135/960,ny:345/540},{nx:135/960,ny:420/540},{nx:135/960,ny:492/540},
 {nx:825/960,ny:270/540},{nx:825/960,ny:345/540},{nx:825/960,ny:420/540},{nx:825/960,ny:492/540}
];
/* Hai khung cửa sổ trên nền phòng họp mà upgrade.js đã vẽ (240x135 phóng 4x). */
const WINDOWS=[{x:104,y:32,w:96,h:120},{x:760,y:32,w:96,h:120}];

/* ===== BÀN GHẾ: vẽ 1 lần lên ảnh phòng họp đã có, ngay sau khi upgrade.js vẽ xong ===== */
const drawRoomV61=window.drawRoom;
window.drawRoom=function(){
  drawRoomV61.apply(this,arguments);
  const g=ctx, P=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  SEATS.forEach(s=>{
    const x=s.nx*960, y=s.ny*540;
    P(x-16,y+2,32,6,'#3a2414');           // lưng ghế
    P(x-14,y+6,4,10,'#2a1a10'); P(x+10,y+6,4,10,'#2a1a10'); // chân ghế
    P(x-16,y+1,32,2,'#55341d');
  });
};

/* ===== CHIBI 16-BIT: đầu to, dễ đọc trên điện thoại ===== */
const FEMALE=/Thảo|Hương|Mai|Lan|Linh|Yến|Trang|Uyên|Diệp|Hân|Trâm|Bích|Trúc|Ánh|^Bà /;
window.drawMinister=function(m){
  let x=m.nx*960,y=m.ny*540;
  const a=S.arrestSequence&&S.arrestSequence.ministerId===m.id?S.arrestSequence:null;
  if(a&&a.elapsed>=6.4){let k=Math.min(1,(a.elapsed-6.4)/(a.duration-6.4));k=k*k*(3-2*k);x+=(480-x)*k;y+=(65-y)*k;}
  if(m.shakeTimer>0){x+=(Math.random()-.5)*8;m.shakeTimer-=.016;}
  else if(m.fearReaction)x+=Math.sin(S.time*31+m.id)*2;
  ctx.save();ctx.translate(Math.round(x),Math.round(y));
  const P=(px,py,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(px*3,py*3,w*3,h*3);};
  const text=(s,px,py,c,sz)=>{ctx.font=`${sz}px VT323`;ctx.textAlign='center';ctx.fillStyle=c;ctx.fillText(s,px,py);};
  if(m.vacant){
    ctx.strokeStyle='rgba(255,255,255,.3)';ctx.setLineDash([3,3]);ctx.strokeRect(-18,-12,36,30);ctx.setLineDash([]);
    text(m.vacancyReason==='inventory'?'ĐÃ BỊ BẮT':'GHẾ TRỐNG',0,10,'#fca5a5',16);ctx.restore();return;
  }
  const F=FACTIONS[m.faction],mood=getMood(m.support),fem=FEMALE.test(m.name);
  if(S.selectedId===m.id||S.hoveredId===m.id){ctx.strokeStyle='#fde047';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,-6,26,0,7);ctx.stroke();}
  /* THÂN — nhỏ, chỉ nhô lên khỏi bàn */
  P(-7,2,14,9,fem?(m.faction==='populist'?'#8d4179':'#6b2d5c'):'#2b3a67');
  P(-7,2,14,2,F.color);
  if(!fem){P(-2,2,4,7,'#f8fafc');P(-1,3,2,6,F.tie);}
  else if(m.faction==='populist'){P(-7,4,14,7,'#8d4179');} // kiểu đầm xoè nhẹ
  P(6,3,2,2,F.color);
  /* ĐẦU — to, kiểu chibi (16x14) */
  const hx=-8,hy=-16,hw=16,hh=14;
  P(hx+1,hy,hw-2,hh,'#f1c29b');
  P(hx+1,hy+hh-2,hw-2,3,'#f1c29b');
  P(hx+hw-3,hy+4,2,hh-5,'#cf9470'); // bóng má
  const hair=fem?'#2a1810':'#1f1510';
  P(hx,hy-2,hw,5,hair);
  if(fem){P(hx-1,hy,3,hh+6,hair);P(hx+hw-2,hy,3,hh+6,hair);} // tóc dài
  else {P(hx+hw-3,hy,3,4,hair);}
  const blink=(S.time+m.id*.6)%4<.12;
  P(-4,-11,3,blink?1:3,'#140d12');P(1,-11,3,blink?1:3,'#140d12');
  if(m.faction==='tech'){ctx.strokeStyle='#cbd5e1';ctx.lineWidth=2;ctx.strokeRect(-15,-39,12,10);ctx.strokeRect(-1,-39,12,10);}
  if(mood==='oppose'){P(-4,-8,3,1,'#9a3a34');P(1,-8,3,1,'#9a3a34');P(-3,-3,6,1,'#9a3a34');}
  else if(mood==='support'){P(-3,-3,6,1,'#a8564a');}
  else P(-2,-3,4,1,'#8a5a35');
  if(fem){P(-6,-6,1,1,'#e8928a');P(5,-6,1,1,'#e8928a');}
  if(m.sweating||m.fearReaction)P(7,-14+((S.time*8)%4|0),2,3,'#38bdf8');
  /* phù hiệu trạng thái trên đầu */
  if(m.voteResult!==null){P(7,-20,6,6,m.voteResult?'#16a34a':'#dc2626');text(m.voteResult?'✓':'✕',30,-18,'#fff',16);}
  else P(-3,-22,6,3,mood==='support'?'#22c55e':mood==='undecided'?'#facc15':'#ef4444');
  if(m.scandal){P(-13,-20,5,6,'#dc2626');text('!',-33,-18,'#fff',18);}
  /* nhãn tên */
  ctx.fillStyle='#0c0806';ctx.fillRect(-36,32,72,15);ctx.fillStyle=F.color;ctx.fillRect(-36,47,72,2);
  text(m.role,0,43,'#fef3c7',15);
  ctx.restore();
};

/* ===== CẢNH BẮT GIỮ — công an chibi áp giải ra khỏi phòng ===== */
window.drawArrestSequence=function(){
  const a=S.arrestSequence; if(!a)return;
  const m=S.ministers[a.ministerId]; if(!m)return;
  const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
  const startX=480,startY=66,tx=m.nx*960,ty=m.ny*540;
  const k1=ease(a.elapsed/3.8), k2=ease((a.elapsed-6.4)/(a.duration-6.4));
  const mx=a.elapsed>=6.4?tx+(startX-tx)*k2:tx, my=a.elapsed>=6.4?ty+(startY-ty)*k2:ty;
  const lx=a.elapsed<3.8?startX-20+((tx-30)-(startX-20))*k1:mx-30;
  const ly=a.elapsed<3.8?startY+((ty+4)-startY)*k1:my+4;
  const rx=a.elapsed<3.8?startX+20+((tx+30)-(startX+20))*k1:mx+30;
  const ry=a.elapsed<3.8?startY+8+((ty+4)-(startY+8))*k1:my+4;
  const walk=(a.stage==='approach'||a.stage==='escort')&&!calm?Math.sin(a.elapsed*9)*2:0;
  const officer=(x,y,withPaper,bob)=>{
    ctx.save();ctx.translate(Math.round(x),Math.round(y+bob));
    const P=(px,py,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(px*3,py*3,w*3,h*3);};
    P(-7,2,14,9,'#1d3d2e');P(-7,2,14,2,'#0f7a6c');
    P(-8,-16,16,14,'#f1c29b');P(-8,-18,16,5,'#102118');
    P(-8,-13,16,3,'#102118');P(-9,-13,2,2,'#0c1a13');
    P(-4,-11,3,2,'#140d12');P(1,-11,3,2,'#140d12');
    P(5,3,3,3,'#f4d35e');
    if(withPaper){P(9,-8,9,11,'#fff7ed');ctx.strokeStyle='#d6b66a';ctx.lineWidth=1;ctx.strokeRect(27,-24,27,33);}
    else{ctx.strokeStyle='#d1d5db';ctx.lineWidth=2;ctx.beginPath();ctx.arc(15,8,3,0,7);ctx.arc(22,8,3,0,7);ctx.stroke();}
    ctx.restore();
  };
  officer(lx,ly,true,walk); officer(rx,ry,false,-walk);
  if(a.stage==='read-order'){
    ctx.save();ctx.fillStyle='rgba(0,0,0,.92)';ctx.strokeStyle='#facc15';ctx.lineWidth=2;
    const bx=Math.max(8,Math.min(816,lx-80)),by=Math.max(8,ly-78);
    ctx.fillRect(bx,by,160,30);ctx.strokeRect(bx,by,160,30);
    ctx.fillStyle='#fef3c7';ctx.font='bold 16px VT323';ctx.textAlign='center';
    ctx.fillText('ĐỌC LỆNH BẮT',bx+80,by+20);ctx.restore();
  }
  if(a.stage==='cuff'){
    ctx.save();ctx.strokeStyle='#e5e7eb';ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(tx-7,ty+13,4,0,7);ctx.arc(tx+7,ty+13,4,0,7);ctx.stroke();ctx.restore();
  }
};

/* ===== BÓNG NGOÀI CỬA SỔ: biểu tình & vây báo chí ===== */
S.ncb2LowWeeks=S.ncb2LowWeeks||0;
S.ncb2ProtestLevel=S.ncb2ProtestLevel||0;   // 0..1, tăng/giảm dần cho mượt
S.ncb2PressUntil=S.ncb2PressUntil||0;       // số tuần còn "vây báo chí"
const PROTEST_THRESHOLD=28, PROTEST_WEEKS=2;

function checkProtest(){
  const low=Number(S.publicSupport)<PROTEST_THRESHOLD;
  S.ncb2LowWeeks=low?S.ncb2LowWeeks+1:0;
  const shouldProtest=S.ncb2LowWeeks>=PROTEST_WEEKS;
  if(shouldProtest&&!S.ncb2ProtestActive){
    S.ncb2ProtestActive=true;
    addLog(`📢 <strong>BIỂU TÌNH:</strong> Dư luận dưới ${PROTEST_THRESHOLD}% suốt ${PROTEST_WEEKS} tuần liền. Người dân tụ tập bên ngoài trụ sở, cảnh sát phải dàn hàng giữ trật tự.`,'text-rose-300 font-bold');
    if(typeof pushToast==='function')pushToast('📢 Người dân biểu tình bên ngoài! Căng thẳng và chi phí an ninh tăng.',true);
  } else if(!shouldProtest&&S.ncb2ProtestActive&&Number(S.publicSupport)>=PROTEST_THRESHOLD+12){
    S.ncb2ProtestActive=false;
    addLog('🕊️ Đám đông bên ngoài đã giải tán. Tình hình trật tự được vãn hồi.','text-emerald-300');
  }
  if(S.ncb2ProtestActive){
    S.tension=Math.min(100,S.tension+3);
    S.budget=Math.max(0,S.budget-8); // chi phí an ninh/dọn dẹp
  }
}
function checkPressSiege(){
  if(S.ncb2PressUntil>Number(S.round)) S.ncb2PressActive=true;
  else { if(S.ncb2PressActive) addLog('📷 Phóng viên đã rút khỏi cổng trụ sở.','text-sky-300'); S.ncb2PressActive=false; }
}
/* Mỗi khi có tin "phanh phui/bê bối/bắt giữ" nghiêm trọng -> vây báo chí 2 tuần */
const hookLog=window.addLog;
window.addLog=function(msg,...a){
  const plain=String(msg).replace(/<[^>]*>/g,' ');
  if(/phanh phui|bị bắt|áp giải|scandal bị phát hiện|THI HÀNH LỆNH BẮT/i.test(plain)){
    S.ncb2PressUntil=Math.max(S.ncb2PressUntil,Number(S.round)+2);
  }
  return hookLog.apply(this,[msg,...a]);
};
const round0=window.startRound;
window.startRound=function(){ const r=round0.apply(this,arguments); checkProtest(); checkPressSiege(); return r; };

function drawWindowScene(x,y,w,h,kind){
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
  const t=calm?0:S.time;
  if(kind==='protest'){
    const lvl=.55+Math.sin(t*1.3)*.1;
    ctx.fillStyle=`rgba(10,10,18,${lvl})`;ctx.fillRect(x,y+h*.35,w,h*.65);
    for(let i=0;i<6;i++){
      const px=x+((i*17+t*6)%w|0), py=y+h-10-((i*13)%14);
      ctx.fillStyle='#0b0b14';ctx.fillRect(px,py-12,5,12); // thân
      ctx.fillRect(px+1,py-16,3,4); // đầu
      if(i%2===0){ctx.fillRect(px-1,py-20,2,8);} // tay giơ cao (biểu ngữ)
    }
    const police=Math.sin(t*6)>0;
    ctx.fillStyle=police?'rgba(239,68,68,.55)':'rgba(59,130,246,.55)';
    ctx.fillRect(x,y+h-6,w,6);
  } else if(kind==='press'){
    ctx.fillStyle='rgba(6,6,10,.5)';ctx.fillRect(x,y+h*.4,w,h*.6);
    for(let i=0;i<5;i++){
      const px=x+((i*21+10)%w|0), py=y+h-10-((i*11)%10);
      ctx.fillStyle='#0b0b14';ctx.fillRect(px,py-11,5,11);ctx.fillRect(px+1,py-14,3,3);
      ctx.fillRect(px+4,py-13,3,2); // máy ảnh giơ lên
    }
    if(!calm&&Math.random()<.035){ctx.fillStyle='rgba(255,255,255,.9)';ctx.fillRect(x,y,w,h);}
  }
  ctx.restore();
}
const drawParticles0=window.drawParticles;
window.drawParticles=function(){
  if(S.ncb2ProtestActive) WINDOWS.forEach(win=>drawWindowScene(win.x,win.y,win.w,win.h,'protest'));
  if(S.ncb2PressActive) WINDOWS.forEach(win=>drawWindowScene(win.x,win.y,win.w,win.h,'press'));
  return drawParticles0.apply(this,arguments);
};

/* ===== Nút "ĐỐI THOẠI VỚI NGƯỜI BIỂU TÌNH" — hạ nhiệt biểu tình bằng quyền lực ===== */
function mountProtestButton(){
  const bar=document.getElementById('actionBarMobile'); if(!bar||document.getElementById('btnCalmProtest'))return;
  const b=document.createElement('button');
  b.id='btnCalmProtest'; b.className='rpg-btn rpg-btn-cool px-3 py-2 rounded font-pixel text-lg sm:text-xl tracking-wide flex items-center justify-center gap-1.5';
  b.innerHTML='<span>🕊️</span> ĐỐI THOẠI VỚI NGƯỜI BIỂU TÌNH';
  b.addEventListener('click',()=>{
    if(S.phase!=='lobby')return;
    if(S.power<12)return showToast('Không đủ 12⚡ quyền lực!');
    S.power-=12; S.ncb2LowWeeks=0;
    if(Math.random()<.6){S.publicSupport=Math.min(100,S.publicSupport+10);S.tension=Math.max(0,S.tension-6);
      addLog('🕊️ Đối thoại với đại diện người biểu tình thành công: dư luận +10%, căng thẳng -6%.','text-emerald-300 font-bold');}
    else{S.tension=Math.min(100,S.tension+8);
      addLog('🕊️ Đối thoại thất bại, người biểu tình không hài lòng với câu trả lời (+8%🔥).','text-rose-300 font-bold');}
    updateUI();
  });
  bar.appendChild(b);
}
const update0=window.updateUI;
window.updateUI=function(){
  const r=update0.apply(this,arguments);
  mountProtestButton();
  const b=document.getElementById('btnCalmProtest');
  if(b) b.style.display=S.ncb2ProtestActive?'':'none';
  return r;
};
})();
