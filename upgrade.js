/*
 * NỘI CÁC BÓNG ĐÊM — V6.2.3 PATCH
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
    console.error('[NCB V6.2.3] Patch not loaded: core state or Canvas is missing.');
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


  // V6.2.3 — Night exterior and context-sensitive silhouettes inside the original arched windows.
  // Wrap the original renderer rather than replacing it; ministers and room layout remain untouched.
  function drawExteriorWindowScene(W, H, time, protestOn, pressOn) {
    const sx = W / W0, sy = H / H0;
    ctx.save();
    ctx.setTransform(sx, 0, 0, sy, 0, 0);
    ctx.imageSmoothingEnabled = false;

    function drawWindow(x, y, w, h, index) {
      ctx.save();

      // Match the exact arched inner opening used by the original V6.0 drawRoom().
      ctx.beginPath();
      ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x, y + h);
      ctx.closePath();
      ctx.clip();

      // Night sky and distant city.
      const sky = ctx.createLinearGradient(0, y, 0, y + h);
      sky.addColorStop(0, '#07152d');
      sky.addColorStop(0.58, '#142b48');
      sky.addColorStop(1, '#263449');
      ctx.fillStyle = sky;
      ctx.fillRect(x - 2, y - 2, w + 4, h + 4);

      // Stars and crescent moon.
      ctx.fillStyle = 'rgba(226,238,255,.9)';
      [[.16,.20],[.35,.13],[.54,.25],[.77,.16],[.86,.34],[.28,.39]].forEach((p,i) => {
        const twinkle = reducedMotion ? 1 : .55 + .45 * Math.abs(Math.sin(time * 1.7 + i + index));
        ctx.globalAlpha = twinkle;
        ctx.fillRect(Math.round(x + p[0]*w), Math.round(y + p[1]*h), 2, 2);
      });
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#f6e7b0';
      ctx.beginPath();
      ctx.arc(x + w*.77, y + h*.24, 8, 0, Math.PI*2);
      ctx.fill();
      ctx.fillStyle = '#10213a';
      ctx.beginPath();
      ctx.arc(x + w*.81, y + h*.20, 7, 0, Math.PI*2);
      ctx.fill();

      // Distant skyline.
      ctx.fillStyle = '#101c2b';
      const buildings = [
        [.00,.72,.16,.28],[.13,.65,.15,.35],[.28,.75,.13,.25],
        [.43,.67,.17,.33],[.62,.73,.12,.27],[.75,.63,.15,.37],[.89,.71,.13,.29]
      ];
      buildings.forEach((b,i) => {
        ctx.fillRect(x+b[0]*w, y+b[1]*h, b[2]*w, b[3]*h);
        if (i%2===0) {
          ctx.fillStyle = 'rgba(242,190,95,.45)';
          ctx.fillRect(x+(b[0]+.04)*w, y+(b[1]+.07)*h, 2, 3);
          ctx.fillStyle = '#101c2b';
        }
      });

      // Moving human silhouettes. Their motion is deterministic and low-amplitude.
      function person(px, baseY, scale, phase, raisedArm, color) {
        const bob = reducedMotion ? 0 : Math.sin(time*4.2 + phase + index*.8) * 2.1;
        const headY = baseY - 12*scale + bob;
        ctx.fillStyle = color;
        ctx.fillRect(px-3*scale, headY, 6*scale, 6*scale);
        ctx.fillRect(px-4*scale, headY+6*scale, 8*scale, 10*scale);
        ctx.fillRect(px-4*scale, headY+15*scale, 3*scale, 7*scale);
        ctx.fillRect(px+1*scale, headY+15*scale, 3*scale, 7*scale);
        if (raisedArm) {
          ctx.fillRect(px-7*scale, headY+5*scale, 3*scale, 8*scale);
          ctx.fillRect(px-8*scale, headY-1*scale, 3*scale, 5*scale);
        } else {
          ctx.fillRect(px+4*scale, headY+6*scale, 3*scale, 8*scale);
        }
      }

      if (protestOn) {
        const crowdColor = '#050b13';
        const crowd = [.12,.27,.42,.57,.72,.87];
        crowd.forEach((p,i) => person(x+p*w, y+h*.91, .78+(i%2)*.12, i*1.4, i%2===0, crowdColor));

        // A few small placards, with no legible text to avoid visual clutter.
        ctx.fillStyle = '#17202b';
        [.30,.64].forEach((p,i) => {
          const lift = reducedMotion ? 0 : Math.sin(time*3.6+i+index)*2;
          ctx.fillRect(x+p*w, y+h*.67+lift, 13, 8);
          ctx.fillRect(x+(p+.035)*w, y+h*.75+lift, 2, 8);
        });

        // Police beacon: alternating red/blue, reflected softly within the window only.
        const pulse = reducedMotion ? .45 : (Math.sin(time*5.5+index*1.3)+1)/2;
        ctx.globalAlpha = .12 + pulse*.20;
        ctx.fillStyle = pulse>.5 ? '#ef3340' : '#2878ff';
        ctx.fillRect(x+w*.02, y+h*.82, w*.96, h*.18);
        ctx.globalAlpha = 1;
        ctx.fillStyle = pulse>.5 ? '#ff334b' : '#3b82f6';
        ctx.fillRect(x+w*(index===0?.12:.78), y+h*.84, 8, 3);
      }

      if (pressOn) {
        const pressColor = '#080d16';
        [.20,.43,.67,.84].forEach((p,i) => {
          person(x+p*w, y+h*.92, .82, i*1.8+2, false, pressColor);
          // Camera silhouette held at face height.
          const bob = reducedMotion ? 0 : Math.sin(time*3.8+i+index)*1.5;
          ctx.fillStyle = '#0b111c';
          ctx.fillRect(x+p*w+2, y+h*.77+bob, 8, 5);
          ctx.fillRect(x+p*w+8, y+h*.78+bob, 3, 3);
        });

        // Intermittent camera flashes; independent phases prevent synchronized flashing.
        [.20,.43,.67,.84].forEach((p,i) => {
          const phase = (time*1.15 + i*.31 + index*.17) % 1;
          const flash = reducedMotion ? 0 : (phase < .055 ? (1-phase/.055) : 0);
          if (flash > 0) {
            ctx.globalAlpha = flash*.9;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(x+p*w+8, y+h*.73, 5, 4);
            ctx.fillRect(x+p*w+5, y+h*.70, 11, 2);
            ctx.globalAlpha = flash*.16;
            ctx.fillRect(x+p*w-8, y+h*.61, 28, 25);
            ctx.globalAlpha = 1;
          }
        });
      }

      // Keep the original window's wooden crossbars visible above the exterior scene.
      ctx.restore();
      ctx.save();
      ctx.strokeStyle = '#a67444';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x+w/2,y);
      ctx.lineTo(x+w/2,y+h);
      ctx.moveTo(x,y+h*.55);
      ctx.lineTo(x+w,y+h*.55);
      ctx.stroke();
      ctx.restore();
      ctx.restore();
    }

    drawWindow(112,48,88,102,0);
    drawWindow(760,48,88,102,1);
    ctx.restore();
  }

  const originalDrawRoom = window.drawRoom;
  if (typeof originalDrawRoom === 'function' && !originalDrawRoom.__ncbV623Exterior) {
    const wrappedDrawRoom = function(W,H) {
      const result = originalDrawRoom.apply(this, arguments);
      drawExteriorWindowScene(
        Number(W)||canvas.width,
        Number(H)||canvas.height,
        Number(S.time)||0,
        !!S.ncb2ProtestActive,
        !!S.ncb2PressActive
      );
      return result;
    };
    wrappedDrawRoom.__ncbV623Exterior = true;
    window.drawRoom = wrappedDrawRoom;
  } else if (typeof originalDrawRoom !== 'function') {
    console.warn('[NCB V6.2.3] Original drawRoom not found; exterior window effects were not attached.');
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
  if(window.NCBV6) window.NCBV6.version='6.2.3';
  window.NCBV62Patch={version:'6.2.3',status:'loaded',checkProtest,checkPressSiege,refreshUI};
  console.info('[NCB V6.2.3] New room, original NPCs, lighting and protest/press fixes loaded.');
})();
