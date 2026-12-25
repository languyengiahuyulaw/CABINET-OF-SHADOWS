/*
 * NỘI CÁC BÓNG ĐÊM — V6.2 PATCH
 * Preserves the original NPC appearance and drawing functions from the base game.
 * Loaded by index.html after the core game's inline scripts.
 * Does not replace game state, voting, appointments, scandal, save, or week systems.
 */
(function () {
  'use strict';

  const S = window.state;
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas && canvas.getContext('2d');
  if (!S || !canvas || !ctx) {
    console.error('[NCB V6.2] Patch not loaded: core state or Canvas is missing.');
    return;
  }

  const W0 = 960, H0 = 540;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const FACTION = {
    economy: { color: '#e6b84f', tie: '#f0d16b' },
    conserv: { color: '#bd4a50', tie: '#ef7676' },
    populist: { color: '#39a99a', tie: '#75d4c4' },
    tech: { color: '#629bd0', tie: '#9bc5ed' }
  };
  const SEATS = [
    { nx:185/960, ny:205/540 }, { nx:300/960, ny:205/540 }, { nx:415/960, ny:205/540 },
    { nx:545/960, ny:205/540 }, { nx:660/960, ny:205/540 }, { nx:775/960, ny:205/540 },
    { nx:135/960, ny:270/540 }, { nx:135/960, ny:345/540 }, { nx:135/960, ny:420/540 }, { nx:135/960, ny:492/540 },
    { nx:825/960, ny:270/540 }, { nx:825/960, ny:345/540 }, { nx:825/960, ny:420/540 }, { nx:825/960, ny:492/540 }
  ];
  const WINDOWS = [ {x:34,y:52,w:190,h:150}, {x:736,y:52,w:190,h:150} ];

  function pixel(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }
  function polygon(points, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i=1;i<points.length;i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.closePath(); ctx.fill();
  }

  /* New room background: purple paneled wall, red curtains, night windows, central emblem,
     wooden floor and U-shaped conference table. Entire room is drawn in 960x540 space. */
  function drawRoomV62(W, H) {
    const sx = W / W0, sy = H / H0;
    ctx.save();
    ctx.setTransform(sx, 0, 0, sy, 0, 0);
    ctx.imageSmoothingEnabled = false;

    // Ceiling and wall.
    pixel(0,0,960,540,'#24192a');
    pixel(0,0,960,30,'#120e16');
    pixel(0,30,960,248,'#49344f');
    pixel(0,278,960,8,'#c49a55');
    pixel(0,286,960,254,'#775034');
    // Wall panels, beveled trim.
    for (let x=22; x<960; x+=132) {
      pixel(x,42,5,224,'#5a4160');
      pixel(x+5,42,2,224,'#38273d');
      pixel(x+8,42,112,5,'#b88b50');
      pixel(x+8,261,112,4,'#2b202f');
    }
    pixel(0,278,960,5,'#d2a65e');
    pixel(0,283,960,4,'#332319');

    // Night sky and distant city in each window.
    function drawWindow(w) {
      const {x,y,w:ww,h} = w;
      pixel(x-6,y-7,ww+12,h+14,'#9f794b');
      pixel(x,y,ww,h,'#101a35');
      pixel(x+5,y+5,ww-10,h-10,'#0d1830');
      // stars
      [[18,18],[55,37],[91,20],[145,50],[162,16],[38,82],[126,95]].forEach(([dx,dy],i)=>pixel(x+dx,y+dy,3,3,i%2?'#e3c77b':'#b6c7dc'));
      // skyline silhouettes
      pixel(x+8,y+104,ww-16,34,'#080f20');
      [[15,78,18,28],[39,88,21,18],[68,67,22,39],[100,83,18,23],[127,73,26,33],[158,91,17,15]].forEach(([dx,dy,bw,bh],i)=>{
        pixel(x+dx,y+dy,bw,bh,'#111b31');
        if(i%2===0) { pixel(x+dx+5,y+dy+7,3,4,'#b18b50'); pixel(x+dx+12,y+dy+18,3,4,'#b18b50'); }
      });
      // mullions
      pixel(x+ww/2-3,y,6,h,'#b98c4d');
      pixel(x,y+h*.64,ww,5,'#b98c4d');
      // red curtains, square-fold pixel style
      pixel(x-23,y-8,28,h+28,'#8e2634'); pixel(x-17,y-8,10,h+28,'#a93440');
      pixel(x+ww-5,y-8,28,h+28,'#8e2634'); pixel(x+ww+10,y-8,10,h+28,'#a93440');
      pixel(x-26,y-12,ww+52,9,'#b68a4c');
      pixel(x-23,y+h+17,ww+46,7,'#5b2932');
    }
    WINDOWS.forEach(drawWindow);

    // Central government emblem: red plaque with gold cross-like geometric seal.
    pixel(421,66,118,116,'#b98b4a');
    pixel(429,74,102,100,'#d2a45b');
    pixel(438,83,84,82,'#8c2735');
    pixel(472,99,16,58,'#f3ce5c');
    pixel(451,120,58,16,'#f3ce5c');
    pixel(465,113,30,30,'#f3ce5c');
    pixel(446,171,68,4,'#5d2530');

    // Wood floor and long horizontal plank seams.
    for (let y=290; y<540; y+=42) {
      pixel(0,y,960,3,'#4f3425');
      pixel(0,y+4,960,2,'#9b6b42');
      pixel(40,y+18,180,2,'rgba(42,25,17,.35)');
      pixel(430,y+24,210,2,'rgba(42,25,17,.3)');
    }
    pixel(0,536,960,4,'#2a1b15');

    // U-shaped conference table, wooden pixel-art top and front fascia.
    pixel(176,218,608,70,'#3a2419');
    pixel(184,213,592,66,'#9b6439');
    pixel(191,218,578,7,'#c18a50');
    pixel(191,272,578,5,'#6b4027');
    pixel(184,280,104,222,'#3a2419'); pixel(672,280,104,222,'#3a2419');
    pixel(190,277,92,213,'#956039'); pixel(678,277,92,213,'#956039');
    pixel(190,277,92,7,'#c08a50'); pixel(678,277,92,7,'#c08a50');
    pixel(190,483,92,7,'#5d3925'); pixel(678,483,92,7,'#5d3925');
    // Lower front counter edge.
    pixel(278,485,404,22,'#4c2c20');
    pixel(286,485,388,8,'#a06b3e');
    // Meeting papers and microphones.
    [240,340,440,540,640,740].forEach((x,i)=>{
      pixel(x-13,236,25,18,'#eee5d3'); pixel(x-9,241,17,2,'#a9a39a'); pixel(x-9,246,13,2,'#a9a39a');
      pixel(x+17,244,4,8,'#25252b'); pixel(x+13,251,12,3,'#25252b');
    });
    [318,390,462].forEach(y=>{
      pixel(211,y,23,17,'#eee5d3'); pixel(216,y+5,13,2,'#a9a39a');
      pixel(726,y,23,17,'#eee5d3'); pixel(731,y+5,13,2,'#a9a39a');
    });

    // Fourteen wooden chairs placed using exactly the normalized cabinet seat coordinates.
    SEATS.forEach((seat,i)=>{
      const x=seat.nx*W0, y=seat.ny*H0;
      const side = i>=6 && i<=9 ? -1 : (i>=10 ? 1 : 0);
      if (side===0) {
        pixel(x-23,y+17,46,8,'#382318'); pixel(x-20,y+13,40,7,'#684126');
        pixel(x-21,y+20,5,13,'#2a1b14'); pixel(x+16,y+20,5,13,'#2a1b14');
      } else {
        pixel(x-18,y+18,36,7,'#382318'); pixel(x-16,y+14,32,7,'#684126');
        pixel(x-14,y+21,4,11,'#2a1b14'); pixel(x+10,y+21,4,11,'#2a1b14');
      }
      pixel(x-20,y+12,40,3,'#b17b48');
    });

    // Actual overhead fixtures and warm beams; beams are behind ministers, not floating above heads.
    const lights=[
      {x:90,tx:135,ty:315},{x:220,tx:185,ty:205},{x:350,tx:415,ty:205},
      {x:480,tx:545,ty:205},{x:610,tx:660,ty:205},{x:740,tx:825,ty:345},{x:870,tx:825,ty:492}
    ];
    ctx.save(); ctx.globalCompositeOperation='screen';
    lights.forEach((L,i)=>{
      const reach=Math.max(0.08,Math.min(1,(L.ty-18)/500));
      const spread=42+reach*24;
      polygon([[L.x-5,19],[L.x+5,19],[L.tx+spread,L.ty],[L.tx-spread,L.ty]],'rgba(255,218,145,0.075)');
      polygon([[L.x-2,19],[L.x+2,19],[L.tx+12,L.ty],[L.tx-12,L.ty]],'rgba(255,224,160,0.055)');
    });
    ctx.restore();
    // Compact square ceiling light housings, no bulbs above individual heads.
    lights.forEach(L=>{
      pixel(L.x-12,8,24,7,'#5d4a3c'); pixel(L.x-9,10,18,3,'#f0d18b');
      pixel(L.x-15,7,30,2,'#aa8852');
    });
    // Overall warm nighttime ambience and dark corners.
    pixel(0,0,960,6,'#100c13');
    ctx.restore();
  }

  // Protest/press visuals are clipped to the window glass and use the same 960x540 coordinates.
  function drawWindowCrowd(win, kind, t) {
    const {x,y,w,h}=win;
    ctx.save(); ctx.beginPath(); ctx.rect(x,y,w,h); ctx.clip();
    pixel(x,y,w,h,kind==='protest'?'rgba(12,12,23,.38)':'rgba(8,8,14,.35)');
    const count=kind==='protest'?7:5;
    for(let i=0;i<count;i++) {
      const px=x+10+((i*25+Math.floor(t*5))%(w-25));
      const py=y+h-8-(i%3)*3;
      pixel(px,py-18,7,13,'#080b13'); pixel(px+1,py-24,5,6,'#11121b');
      if(kind==='protest' && i%2===0) { pixel(px+8,py-24,3,12,'#28202a'); pixel(px+7,py-27,12,5,'#c5a45a'); }
      if(kind==='press') { pixel(px+6,py-16,8,4,'#c1c6cf'); pixel(px+12,py-17,3,3,'#e7d8a7'); }
    }
    if(kind==='protest') {
      const red=Math.sin(t*4)>0;
      pixel(x,y+h-5,w,5,red?'rgba(195,48,54,.72)':'rgba(54,104,174,.72)');
    } else {
      const flash=!reducedMotion && (Math.floor(t*4)%7===0);
      if(flash) pixel(x+10,y+10,w-20,h-20,'rgba(255,255,255,.18)');
    }
    ctx.restore();
  }

  const oldDrawParticles = window.drawParticles;
  window.drawParticles = function (W,H) {
    W=Number(W)||canvas.width; H=Number(H)||canvas.height;
    if (S.ncb2ProtestActive || S.ncb2PressActive) {
      ctx.save(); ctx.setTransform(W/W0,0,0,H/H0,0,0);
      const t=reducedMotion?0:(Number(S.time)||0);
      WINDOWS.forEach(win=>{
        if(S.ncb2ProtestActive) drawWindowCrowd(win,'protest',t);
        if(S.ncb2PressActive) drawWindowCrowd(win,'press',t);
      });
      ctx.restore();
    }
    if (typeof oldDrawParticles==='function') return oldDrawParticles.apply(this,arguments);
  };

  // Replace only the room background. Keep the original drawMinister implementation untouched.
  window.drawRoom = drawRoomV62;

  // Weekly protest and press state. Money costs use the game's inflation helper.
  S.ncb2LowWeeks = Number(S.ncb2LowWeeks)||0;
  S.ncb2PressUntil = Number(S.ncb2PressUntil)||0;
  S.ncb2ProtestActive = !!S.ncb2ProtestActive;
  S.ncb2PressActive = !!S.ncb2PressActive;
  const PROTEST_THRESHOLD=28, PROTEST_WEEKS=2;
  function moneyCost(base) {
    if (window.NCBV6 && typeof window.NCBV6.moneyCost==='function') return window.NCBV6.moneyCost(base);
    const inflation=Math.max(0,Number(S.inflation)||0);
    return Math.ceil(Number(base)*(1+inflation/100));
  }
  function log(message, color) {
    if (typeof window.addLog==='function') window.addLog(message,color);
    else if (typeof window.showToast==='function') window.showToast(String(message).replace(/<[^>]*>/g,''));
  }
  function refreshUI() { if(typeof window.updateUI==='function') window.updateUI(); }

  function checkProtest() {
    const low=Number(S.publicSupport)<PROTEST_THRESHOLD;
    S.ncb2LowWeeks=low?S.ncb2LowWeeks+1:0;
    const shouldProtest=S.ncb2LowWeeks>=PROTEST_WEEKS;
    if(shouldProtest&&!S.ncb2ProtestActive) {
      S.ncb2ProtestActive=true;
      log(`📢 <strong>BIỂU TÌNH:</strong> Dư luận dưới ${PROTEST_THRESHOLD}% trong ${PROTEST_WEEKS} tuần liên tiếp. Người dân tập trung bên ngoài trụ sở.`,'text-rose-300 font-bold');
      if(typeof window.pushToast==='function') window.pushToast('📢 Biểu tình xuất hiện bên ngoài trụ sở.',true);
    } else if(!shouldProtest&&S.ncb2ProtestActive&&Number(S.publicSupport)>=PROTEST_THRESHOLD+12) {
      S.ncb2ProtestActive=false;
      log('🕊️ Đám đông bên ngoài đã giải tán. Trật tự được vãn hồi.','text-emerald-300');
    }
    if(S.ncb2ProtestActive) {
      S.tension=Math.min(100,(Number(S.tension)||0)+3);
      const cost=moneyCost(8);
      S.budget=Math.max(0,(Number(S.budget)||0)-cost);
      if((Number(S.budget)||0)===0 && cost>0) {
        if(typeof window.pushToast==='function') window.pushToast('⚠️ Ngân sách cạn do chi phí xử lý biểu tình.',true);
      }
    }
    checkPressSiege();
  }
  function checkPressSiege() {
    const active=Number(S.ncb2PressUntil)>=(Number(S.round)||0);
    if(!active && S.ncb2PressActive) log('📷 Phóng viên đã rút khỏi cổng trụ sở.','text-sky-300');
    S.ncb2PressActive=active;
  }

  const oldAddLog=window.addLog;
  if(typeof oldAddLog==='function' && !oldAddLog.__ncbV621PressHook) {
    const wrapped=function(message,...args) {
      const result=oldAddLog.apply(this,[message,...args]);
      const plain=String(message).replace(/<[^>]*>/g,' ');
      if(/phanh phui|bị bắt|áp giải|scandal bị phát hiện|thi hành lệnh bắt/i.test(plain)) {
        S.ncb2PressUntil=Math.max(Number(S.ncb2PressUntil)||0,(Number(S.round)||1)+2);
        S.ncb2PressActive=true;
      }
      return result;
    };
    wrapped.__ncbV621PressHook=true;
    window.addLog=wrapped;
  }

  const oldStartRound=window.startRound;
  if(typeof oldStartRound==='function' && !oldStartRound.__ncbV621ProtestHook) {
    const wrapped=function() {
      const result=oldStartRound.apply(this,arguments);
      checkProtest();
      refreshUI(); // refresh after protest flags/costs change, not before.
      return result;
    };
    wrapped.__ncbV621ProtestHook=true;
    window.startRound=wrapped;
  }

  function mountProtestButton() {
    const bar=document.getElementById('actionBarMobile');
    if(!bar || document.getElementById('btnCalmProtest')) return;
    const b=document.createElement('button');
    b.id='btnCalmProtest';
    b.type='button';
    b.className='rpg-btn rpg-btn-cool px-3 py-2 rounded font-pixel text-lg sm:text-xl tracking-wide flex items-center justify-center gap-1.5';
    b.textContent='🕊️ ĐỐI THOẠI VỚI NGƯỜI BIỂU TÌNH';
    b.hidden=true;
    b.addEventListener('click',function(){
      if(S.phase!=='lobby' || !S.ncb2ProtestActive) return;
      const cost=12;
      if(Number(S.power)<cost) {
        if(typeof window.pushToast==='function') window.pushToast('⚠️ Không đủ 12 quyền lực để đối thoại.',true);
        return;
      }
      S.power-=cost;
      S.ncb2LowWeeks=0;
      if(Math.random()<.6) {
        S.publicSupport=Math.min(100,(Number(S.publicSupport)||0)+10);
        S.tension=Math.max(0,(Number(S.tension)||0)-6);
        if(S.publicSupport>=PROTEST_THRESHOLD+12) S.ncb2ProtestActive=false;
        log('🕊️ Đối thoại thành công: dư luận +10 điểm, căng thẳng -6 điểm.','text-emerald-300 font-bold');
        if(typeof window.pushToast==='function') window.pushToast('🕊️ Đối thoại thành công với người biểu tình.');
      } else {
        S.tension=Math.min(100,(Number(S.tension)||0)+8);
        log('🕊️ Đối thoại thất bại: căng thẳng +8 điểm.','text-rose-300 font-bold');
        if(typeof window.pushToast==='function') window.pushToast('⚠️ Đối thoại chưa đạt kết quả.',true);
      }
      refreshUI();
      b.hidden=!S.ncb2ProtestActive;
    });
    bar.appendChild(b);
  }

  const oldUpdateUI=window.updateUI;
  if(typeof oldUpdateUI==='function' && !oldUpdateUI.__ncbV621UIHook) {
    const wrapped=function() {
      const result=oldUpdateUI.apply(this,arguments);
      mountProtestButton();
      const b=document.getElementById('btnCalmProtest');
      if(b) b.hidden=!S.ncb2ProtestActive;
      return result;
    };
    wrapped.__ncbV621UIHook=true;
    window.updateUI=wrapped;
  }

  // Initial mount after the DOM has been parsed.
  mountProtestButton();
  if(window.NCBV6) window.NCBV6.version='6.2.1';
  window.NCBV62Patch={version:'6.2.1',status:'loaded',checkProtest,checkPressSiege,refreshUI};
  console.info('[NCB V6.2.1] New room, original NPCs, lighting and protest/press fixes loaded.');
})();
