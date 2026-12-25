/*
 * NỘI CÁC BÓNG ĐÊM — V6.2.6 PATCH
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
    console.error('[NCB V6.2.6] Patch not loaded: core state or Canvas is missing.');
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

  // V6.2.3: Do not override drawRoom. Keep the original V6.0 meeting-room renderer.
  // NPC renderer and all non-room patch systems remain unchanged.




  // V6.2.6 — Rebuild BOTH windows from a clean wall surface.
  // Coordinates are the exact 960x540 room coordinates from the uploaded index.html.
  // We deliberately use the canvas backing dimensions and reset the transform to identity
  // after the original drawRoom/applyNightLighting chain has completed.
  function drawRebuiltWindows(protestOn, pressOn) {
    const sx = canvas.width / W0;
    const sy = canvas.height / H0;
    const time = Number(S.time) || 0;

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;

    const specs = [
      { x: 112, y: 48, w: 88, h: 102, side: 0 },
      { x: 760, y: 48, w: 88, h: 102, side: 1 }
    ];

    function pathForWindow(x, y, w, h, radiusOffset = 0) {
      const r = w / 2 + radiusOffset;
      ctx.beginPath();
      ctx.arc((x + w / 2) * sx, (y + w / 2) * sy, r * sx, Math.PI, 0);
      ctx.lineTo((x + w + radiusOffset) * sx, (y + h + radiusOffset) * sy);
      ctx.lineTo((x - radiusOffset) * sx, (y + h + radiusOffset) * sy);
      ctx.closePath();
    }

    function drawOne(spec) {
      const {x,y,w,h,side} = spec;
      const X=x*sx, Y=y*sy, WW=w*sx, HH=h*sy;

      // 1) Erase every old pane/frame/rectangular night overlay in this exact window zone.
      // Restore the darkened wall tone and its subtle vertical wall seams.
      const wall = ctx.createLinearGradient(0, Y-8*sy, 0, Y+(h+10)*sy);
      wall.addColorStop(0, '#3b382f');
      wall.addColorStop(1, '#353128');
      ctx.fillStyle = wall;
      ctx.fillRect((x-10)*sx, (y-10)*sy, (w+20)*sx, (h+20)*sy);
      ctx.fillStyle = 'rgba(12,10,8,.10)';
      for (let px = x-8; px < x+w+8; px += 24) {
        ctx.fillRect(px*sx, (y-8)*sy, 1.5*sx, (h+16)*sy);
      }

      // 2) New wooden outer arch and inner opening. No rectangular pane is left behind.
      ctx.save();
      ctx.fillStyle = '#49301c';
      pathForWindow(x,y,w,h,8);
      ctx.fill();

      ctx.fillStyle = '#a67444';
      pathForWindow(x,y,w,h,4);
      ctx.fill();

      ctx.save();
      pathForWindow(x,y,w,h,0);
      ctx.clip();

      // 3) Night sky fills only the arched glass aperture.
      const sky = ctx.createLinearGradient(0, Y, 0, Y+HH);
      sky.addColorStop(0, '#07152b');
      sky.addColorStop(.58, '#132943');
      sky.addColorStop(1, '#25364a');
      ctx.fillStyle = sky;
      ctx.fillRect(X,Y,WW,HH);

      // Moon and stars.
      const moonX = X + WW*.76;
      const moonY = Y + HH*.25;
      ctx.fillStyle = '#f7e7a5';
      ctx.beginPath(); ctx.arc(moonX, moonY, 7*sx, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#10213a';
      ctx.beginPath(); ctx.arc(moonX+4*sx, moonY-3*sy, 6.5*sx, 0, Math.PI*2); ctx.fill();

      const stars = [[.16,.20],[.35,.13],[.54,.25],[.86,.34],[.28,.39],[.62,.12]];
      stars.forEach((p,i) => {
        ctx.globalAlpha = reducedMotion ? .8 : .48 + .42*Math.abs(Math.sin(time*1.7+i+side));
        ctx.fillStyle = '#e8f0ff';
        ctx.fillRect(Math.round(X+p[0]*WW), Math.round(Y+p[1]*HH), Math.max(1,2*sx), Math.max(1,2*sy));
      });
      ctx.globalAlpha = 1;

      // Distant skyline, kept in the lower third of the window.
      const buildings = [
        [.00,.73,.14,.27],[.13,.65,.14,.35],[.27,.75,.13,.25],
        [.40,.68,.16,.32],[.57,.74,.12,.26],[.70,.64,.15,.36],[.86,.72,.14,.28]
      ];
      buildings.forEach((b,i) => {
        ctx.fillStyle = '#0b1a2a';
        ctx.fillRect(X+b[0]*WW,Y+b[1]*HH,b[2]*WW,b[3]*HH);
        if (i%2===0) {
          ctx.fillStyle = 'rgba(242,190,95,.38)';
          ctx.fillRect(X+(b[0]+.04)*WW,Y+(b[1]+.07)*HH,Math.max(1,2*sx),Math.max(1,3*sy));
        }
      });

      function person(px, baseY, scale, phase, raise, color) {
        const bob = reducedMotion ? 0 : Math.sin(time*4.1+phase+side*.8)*1.5*sy;
        const headY = baseY-12*scale*sy+bob;
        ctx.fillStyle = color;
        ctx.fillRect(px-3*scale*sx,headY,6*scale*sx,6*scale*sy);
        ctx.fillRect(px-4*scale*sx,headY+6*scale*sy,8*scale*sx,10*scale*sy);
        ctx.fillRect(px-4*scale*sx,headY+15*scale*sy,3*scale*sx,7*scale*sy);
        ctx.fillRect(px+1*scale*sx,headY+15*scale*sy,3*scale*sx,7*scale*sy);
        if (raise) {
          ctx.fillRect(px-7*scale*sx,headY+5*scale*sy,3*scale*sx,8*scale*sy);
          ctx.fillRect(px-8*scale*sx,headY-1*scale*sy,3*scale*sx,5*scale*sy);
        } else {
          ctx.fillRect(px+4*scale*sx,headY+6*scale*sy,3*scale*sx,8*scale*sy);
        }
      }

      if (protestOn) {
        [.12,.27,.42,.57,.72,.87].forEach((p,i) =>
          person(X+p*WW,Y+HH*.94,.68+(i%2)*.08,i*1.4,i%2===0,'#050a12')
        );
        [.30,.64].forEach((p,i) => {
          const lift = reducedMotion ? 0 : Math.sin(time*3.4+i+side)*1.4*sy;
          ctx.fillStyle = '#17202b';
          ctx.fillRect(X+p*WW,Y+HH*.68+lift,11*sx,7*sy);
          ctx.fillRect(X+(p+.03)*WW,Y+HH*.75+lift,2*sx,7*sy);
        });
        const pulse = reducedMotion ? .45 : (Math.sin(time*5+side*1.2)+1)/2;
        ctx.globalAlpha = .10 + pulse*.16;
        ctx.fillStyle = pulse>.5 ? '#ef3340' : '#2878ff';
        ctx.fillRect(X,Y+HH*.82,WW,HH*.18);
        ctx.globalAlpha = 1;
        ctx.fillStyle = pulse>.5 ? '#ff4050' : '#438bff';
        ctx.fillRect(X+WW*(side===0?.10:.78),Y+HH*.84,7*sx,3*sy);
      }

      if (pressOn) {
        [.20,.43,.67,.84].forEach((p,i) => {
          person(X+p*WW,Y+HH*.94,.72,i*1.8+2,false,'#080d16');
          const bob = reducedMotion ? 0 : Math.sin(time*3.7+i+side)*1.1*sy;
          ctx.fillStyle = '#0b111c';
          ctx.fillRect(X+p*WW+1*sx,Y+HH*.77+bob,8*sx,5*sy);
          ctx.fillRect(X+p*WW+7*sx,Y+HH*.78+bob,3*sx,3*sy);
        });
        [.20,.43,.67,.84].forEach((p,i) => {
          const phase = (time*1.1+i*.31+side*.17)%1;
          const flash = reducedMotion ? 0 : (phase<.05 ? 1-phase/.05 : 0);
          if (flash>0) {
            ctx.globalAlpha = flash*.9;
            ctx.fillStyle = '#fff';
            ctx.fillRect(X+p*WW+7*sx,Y+HH*.73,4*sx,3*sy);
            ctx.globalAlpha = flash*.13;
            ctx.fillRect(X+p*WW-5*sx,Y+HH*.62,20*sx,20*sy);
            ctx.globalAlpha = 1;
          }
        });
      }

      ctx.restore(); // clip glass

      // 4) Rebuild the wooden muntins and sill on top of the glass.
      ctx.strokeStyle = '#a67444';
      ctx.lineWidth = Math.max(2,4*sx);
      ctx.beginPath();
      ctx.moveTo((x+w/2)*sx,Y);
      ctx.lineTo((x+w/2)*sx,(y+h)*sy);
      ctx.moveTo(X,(y+h*.55)*sy);
      ctx.lineTo((x+w)*sx,(y+h*.55)*sy);
      ctx.stroke();

      ctx.fillStyle = '#49301c';
      ctx.fillRect((x-4)*sx,(y+h-2)*sy,(w+8)*sx,5*sy);
      ctx.restore();
    }

    specs.forEach(drawOne);
    ctx.restore();
  }

  const priorDrawRoom = window.drawRoom;
  if (typeof priorDrawRoom === 'function' && !priorDrawRoom.__ncbV626WindowRebuild) {
    const rebuiltDrawRoom = function(W,H) {
      const result = priorDrawRoom.apply(this, arguments);
      // Use actual backing-store dimensions, not assumptions about CSS size or caller transforms.
      drawRebuiltWindows(!!S.ncb2ProtestActive, !!S.ncb2PressActive);
      return result;
    };
    rebuiltDrawRoom.__ncbV626WindowRebuild = true;
    window.drawRoom = rebuiltDrawRoom;
  } else if (typeof priorDrawRoom !== 'function') {
    console.error('[NCB V6.2.6] Original drawRoom is missing; windows were not rebuilt.');
  }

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
  if(window.NCBV6) window.NCBV6.version='6.2.6';
  window.NCBV62Patch={version:'6.2.6',status:'loaded',checkProtest,checkPressSiege,refreshUI};
  console.info('[NCB V6.2.6] New room, original NPCs, lighting and protest/press fixes loaded.');
})();
