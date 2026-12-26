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
})();/* NỘI CÁC BÓNG ĐÊM — V8 ADDITIVE PATCH
 * Append-only for supplied V6.2.6 upgrade.js + current index.html.
 * No index.html/sw.js changes; original NPC and room drawing functions are preserved.
 */
(function () {
  'use strict';
  const S = window.state, $ = id => document.getElementById(id);
  if (!S || !Array.isArray(S.ministers) || !$('gameCanvas')) { console.error('[NCB V8] Missing core game state.'); return; }
  if (window.NCBV8Patch?.status === 'loaded') return;
  const clamp = (v, lo=0, hi=100) => Math.max(lo, Math.min(hi, Number(v)||0));
  const plain = v => String(v ?? '').replace(/<[^>]*>/g,' ').replace(/&nbsp;/gi,' ').replace(/&amp;/gi,'&').replace(/\s+/g,' ').trim();
  const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const week = () => Number(S.round)||1;

  // V8 state is additive; existing save fields are not reset during migration.
  function ensureState() {
    const defaults = {
      ncbV8Version:8,ncbV8LastEvaluatedRound:0,ncbV8Tier:0,ncbV8TierWeeks:0,
      ncbV8Low45Weeks:0,ncbV8Low30Weeks:0,ncbV8Low28Weeks:0,ncbV8Low20Weeks:0,ncbV8Low15Weeks:0,
      ncbV8SmallRiotWeeks:0,ncbV8LargeRiotWeeks:0,ncbV8StableWeeks:0,ncbV8SituationStage:0,
      ncbV8UnrestEpisode:0,ncbV8ResolvedEpisode:0,ncbV8InterventionsThisEpisode:0,
      ncbV8AbsentRole:null,ncbV8AbsentRoles:[],ncbV8AbsentWeek:0,ncbV8SfxVolume:0.65
    };
    Object.keys(defaults).forEach(k=>{if(S[k]===undefined||S[k]===null)S[k]=defaults[k]});
    S.ncbV8Version=8;
    ['ncbV8LastEvaluatedRound','ncbV8Tier','ncbV8TierWeeks','ncbV8Low45Weeks','ncbV8Low30Weeks','ncbV8Low28Weeks','ncbV8Low20Weeks','ncbV8Low15Weeks','ncbV8SmallRiotWeeks','ncbV8LargeRiotWeeks','ncbV8StableWeeks','ncbV8SituationStage','ncbV8UnrestEpisode','ncbV8ResolvedEpisode','ncbV8InterventionsThisEpisode','ncbV8AbsentWeek'].forEach(k=>S[k]=Math.max(0,Number(S[k])||0));
    S.ncbV8AbsentRoles=Array.isArray(S.ncbV8AbsentRoles)?S.ncbV8AbsentRoles.slice():[];if(S.ncbV8AbsentRole&&!S.ncbV8AbsentRoles.includes(S.ncbV8AbsentRole))S.ncbV8AbsentRoles.push(S.ncbV8AbsentRole);
    S.ncbV8SfxVolume=clamp(Number(S.ncbV8SfxVolume)*100)/100;
  }
  ensureState();

  // 1–2. Six social-opinion tiers, 28% marker, anti-bounce counters and delayed de-escalation.
  const TIERS=[
    {min:80,label:'Đồng thuận cao',color:'#22c55e'},
    {min:60,label:'Ủng hộ',color:'#38bdf8'},
    {min:45,label:'Chia rẽ',color:'#eab308'},
    {min:30,label:'Bất mãn',color:'#f59e0b'},
    {min:20,label:'Nguy cơ biểu tình',color:'#f97316'},
    {min:0,label:'Khủng hoảng xã hội',color:'#ef4444'}
  ];
  const tierFor=p=>TIERS.find(t=>clamp(p)>=t.min)||TIERS[5];
  function stableTierFor(p, previousMin){
    const buffers={80:[78,100],60:[58,82],45:[43,62],30:[28,47],20:[18,32],0:[0,22]};
    const range=buffers[Number(previousMin)];
    if(range&&p>=range[0]&&p<=range[1])return TIERS.find(t=>t.min===Number(previousMin))||tierFor(p);
    return tierFor(p);
  }
  function counter(key,p,enter,reset){const n=Number(S[key])||0;if(p<enter)S[key]=n+1;else if(p>=reset)S[key]=0;else S[key]=n;return S[key]}
  function clearSituation(reason){
    const existed=Number(S.ncbV8SituationStage)>=3||!!S.ncb2ProtestActive;
    ['ncbV8Low45Weeks','ncbV8Low30Weeks','ncbV8Low28Weeks','ncbV8Low20Weeks','ncbV8Low15Weeks','ncbV8SmallRiotWeeks','ncbV8LargeRiotWeeks','ncbV8StableWeeks','ncbV8TierWeeks','ncbV8InterventionsThisEpisode'].forEach(k=>S[k]=0);
    S.ncbV8SituationStage=0;S.ncbV8Tier=tierFor(S.publicSupport).min;S.ncbV8ResolvedEpisode=Number(S.ncbV8UnrestEpisode)||0;
    S.ncb2ProtestActive=false;S.ncb2LowWeeks=0;
    if(existed&&reason){window.addLog?.(`🕊️ <strong>TÌNH HÌNH XÃ HỘI ĐÃ ỔN ĐỊNH:</strong> ${reason}`,'text-emerald-300 font-bold');window.pushToast?.(`Tình hình xã hội đã ổn định. ${reason}`)}
  }
  function syncSocialUI(){
    const bar=$('uiPublicBar'),txt=$('uiPublicText');if(!bar||!txt)return;
    const p=clamp(S.publicSupport),parent=bar.parentElement;
    if(!Number(S.ncbV8LastEvaluatedRound)&&!Number(S.ncbV8TierWeeks))S.ncbV8Tier=tierFor(p).min;
    if(parent){parent.style.position='relative';let marker=$('ncbV8PublicThreshold');if(!marker){marker=document.createElement('span');marker.id='ncbV8PublicThreshold';marker.title='Ngưỡng nguy cơ biểu tình 28%';marker.style.cssText='position:absolute;left:28%;top:-2px;bottom:-2px;width:2px;background:#fff;border-left:1px solid #991b1b;z-index:4;pointer-events:none;box-shadow:0 0 2px #000';parent.appendChild(marker)}parent.title=`Dư luận ${Math.round(p)}%; vạch trắng là ngưỡng 28%.`}
    let label=$('ncbV8PublicLevel');if(!label&&txt.parentElement){label=document.createElement('span');label.id='ncbV8PublicLevel';label.style.cssText='font:11px "VT323",monospace;white-space:nowrap;margin-left:3px';txt.insertAdjacentElement('afterend',label)}
    if(label){const t=TIERS.find(x=>x.min===Number(S.ncbV8Tier))||tierFor(p),duration=Number(S.ncbV8TierWeeks)||0;label.textContent=`${t.label} · ${duration} tuần`;label.style.color=t.color;label.title=`${t.label}; duy trì mức hiện tại ${duration} tuần họp.`}
    bar.style.width=`${p}%`;
  }
  function evaluateSituation(){
    const w=week();if(Number(S.ncbV8LastEvaluatedRound)===w)return;S.ncbV8LastEvaluatedRound=w;
    const p=clamp(S.publicSupport),t=clamp(S.tension),priorTier=Number(S.ncbV8Tier)||0,tier=stableTierFor(p,priorTier);
    S.ncbV8TierWeeks=priorTier===tier.min?(Number(S.ncbV8TierWeeks)||0)+1:1;S.ncbV8Tier=tier.min;
    const w45=counter('ncbV8Low45Weeks',p,45,48);
    const w30=counter('ncbV8Low30Weeks',p,30,33);
    const w28=counter('ncbV8Low28Weeks',p,28,32);
    const w20=counter('ncbV8Low20Weeks',p,20,24);
    const w15=counter('ncbV8Low15Weeks',p,15,19);
    if(p<25&&t>=60)S.ncbV8SmallRiotWeeks=(Number(S.ncbV8SmallRiotWeeks)||0)+1;else if(p>=27||t<55)S.ncbV8SmallRiotWeeks=0;
    if(p<15&&t>=80)S.ncbV8LargeRiotWeeks=(Number(S.ncbV8LargeRiotWeeks)||0)+1;else if(p>=18||t<75)S.ncbV8LargeRiotWeeks=0;
    S.ncbV8StableWeeks=p>=40&&t<45?(Number(S.ncbV8StableWeeks)||0)+1:0;
    if(S.ncbV8SituationStage>=3&&S.ncbV8StableWeeks>=2){clearSituation('Dư luận phục hồi và căng thẳng duy trì ở mức an toàn trong 2 tuần họp liên tiếp.');syncSocialUI();syncSituationButton();return}
    // Escalation timing is tied to the six social tiers. The ±2-point dead bands
    // above prevent small fluctuations around a boundary from resetting duration.
    let next=0;
    if(tier.min===45&&S.ncbV8TierWeeks>=2)next=1;
    if((tier.min===45&&S.ncbV8TierWeeks>=4)||(tier.min===30&&S.ncbV8TierWeeks>=2))next=Math.max(next,2);
    if((tier.min===30&&S.ncbV8TierWeeks>=3)||((tier.min===20||tier.min===0)&&S.ncbV8TierWeeks>=2))next=Math.max(next,3);
    if(Number(S.ncbV8SmallRiotWeeks)>=2)next=Math.max(next,4);
    if(tier.min===0&&S.ncbV8TierWeeks>=3&&w15>=2&&Number(S.ncbV8LargeRiotWeeks)>=2)next=Math.max(next,5);
    const old=Number(S.ncbV8SituationStage)||0;
    if(next>old&&next>=3&&old<3){S.ncbV8UnrestEpisode=(Number(S.ncbV8UnrestEpisode)||0)+1;S.ncbV8InterventionsThisEpisode=0}
    S.ncbV8SituationStage=Math.max(old,next);S.ncb2ProtestActive=S.ncbV8SituationStage>=3;
    if(S.ncb2ProtestActive)S.ncb2LowWeeks=Math.max(2,Number(S.ncb2LowWeeks)||0);
    syncSocialUI();syncSituationButton();
    if(next>old){const labels={1:'Dư luận chia rẽ kéo dài',2:'Các nhóm tụ tập bắt đầu hình thành',3:'Biểu tình chính thức bùng phát',4:'Bạo loạn nhỏ: cần Công an can thiệp',5:'Bạo loạn lớn: cần cân nhắc Quân đội can thiệp'};window.addLog?.(`📢 <strong>${labels[next]}.</strong> Dư luận ${Math.round(p)}%, căng thẳng ${Math.round(t)}%.`,next>=4?'text-rose-300 font-bold':'text-amber-300');window.pushToast?.(`${labels[next]}. Dư luận ${Math.round(p)}%.`,next>=4)}
  }
  const oldStartRound=window.startRound;
  if(typeof oldStartRound==='function')window.startRound=function(){
    // Neutralize only the legacy V6.2.6 protest counter/cost hook while it runs.
    // V8 owns escalation now; leaving the old counter active would double-charge
    // the weekly protest cost and could clear the protest state prematurely.
    S.ncb2LowWeeks=0;S.ncb2ProtestActive=false;
    let r;
    try{r=oldStartRound.apply(this,arguments)}
    finally{S.ncb2LowWeeks=0;S.ncb2ProtestActive=false;}
    if(Number(S.ncbV8AbsentWeek)<week()){S.ncbV8AbsentWeek=0;S.ncbV8AbsentRole=null;S.ncbV8AbsentRoles=[]}
    evaluateSituation();S.ncb2ProtestActive=Number(S.ncbV8SituationStage)>=3;syncSocialUI();syncSituationButton();return r
  };
  const oldInitGame=window.initGame;
  if(typeof oldInitGame==='function')window.initGame=function(){
    delete S.ncbV8NoConfidenceResult;
    ['ncbV8LastEvaluatedRound','ncbV8Tier','ncbV8TierWeeks','ncbV8Low45Weeks','ncbV8Low30Weeks','ncbV8Low28Weeks','ncbV8Low20Weeks','ncbV8Low15Weeks','ncbV8SmallRiotWeeks','ncbV8LargeRiotWeeks','ncbV8StableWeeks','ncbV8SituationStage','ncbV8UnrestEpisode','ncbV8ResolvedEpisode','ncbV8InterventionsThisEpisode','ncbV8AbsentWeek'].forEach(k=>S[k]=0);S.ncbV8AbsentRole=null;S.ncbV8AbsentRoles=[];S.ncb2LowWeeks=0;S.ncb2ProtestActive=false;
    const r=oldInitGame.apply(this,arguments);syncSocialUI();syncSituationButton();return r;
  };
  const oldAddLog=window.addLog;
  if(typeof oldAddLog==='function')window.addLog=function(msg){if(/Đám đông bên ngoài đã giải tán/i.test(plain(msg)))return;return oldAddLog.apply(this,arguments)};

  // 3–5. Single situation button and the three choices inside one modal.
  const COST={negotiate:{power:12,base:60},police:{budget:15,power:5,base:75},army:{budget:35,power:12,base:60}};
  const style=document.createElement('style');style.textContent=`
    #ncbV8SituationModal{position:fixed;inset:0;z-index:16000;background:#000e;display:flex;align-items:center;justify-content:center;padding:12px}#ncbV8SituationModal.hidden{display:none}
    #ncbV8SituationModal .v8box{width:min(650px,96vw);max-height:90vh;overflow:auto;background:linear-gradient(180deg,#24180f,#100b08);border:3px solid #b58b4e;box-shadow:0 0 0 3px #050302,0 12px 40px #000;color:#f8e6bd;padding:15px}
    #ncbV8SituationModal h2{font:27px 'VT323',monospace;color:#facc15;margin:0 0 8px}#ncbV8SituationModal .v8card{border:1px solid #795a36;background:#1a120c;padding:10px;border-radius:4px;margin:7px 0;font:14px/1.4 Arial,sans-serif}
    #ncbV8SituationModal .v8action{display:block;width:100%;text-align:left;border:1px solid #bd914c;background:#392716;color:#ffe7ae;padding:11px;margin:7px 0;font:20px 'VT323',monospace;min-height:48px;cursor:pointer}
    #ncbV8SituationModal .v8close{display:block;margin:10px 0 0 auto;border:1px solid #9c7a4c;padding:8px 14px;background:#24180f;color:#f8e6bd;font:19px 'VT323',monospace}
    #btnCalmProtest.ncb-v8-alert{animation:ncbV8Pulse 2.4s ease-in-out infinite;background:linear-gradient(180deg,#b91c1c,#7f1d1d)!important;border-color:#fecaca!important;color:#fff!important;box-shadow:0 0 0 2px #450a0a,0 0 12px #ef444477!important}
    @keyframes ncbV8Pulse{0%,100%{filter:brightness(.88)}50%{filter:brightness(1.18);box-shadow:0 0 0 2px #450a0a,0 0 17px #ef4444dd}}
    @media(prefers-reduced-motion:reduce){#btnCalmProtest.ncb-v8-alert{animation:none;filter:none}}@media(max-width:600px){#ncbV8SituationModal .v8box{padding:10px;max-height:94vh}}
  `;document.head.appendChild(style);
  function ensureSituationModal(){let m=$('ncbV8SituationModal');if(m)return m;m=document.createElement('div');m.id='ncbV8SituationModal';m.className='hidden';m.innerHTML='<div class="v8box" role="dialog" aria-modal="true"><h2>PHÒNG XỬ LÝ TÌNH HUỐNG</h2><div id="ncbV8SituationBody"></div><button id="ncbV8SituationClose" class="v8close">ĐÓNG</button></div>';document.body.appendChild(m);m.addEventListener('click',e=>{if(e.target===m)m.classList.add('hidden')});$('ncbV8SituationClose').onclick=()=>m.classList.add('hidden');return m}
  function syncSituationButton(){
    const bar=$('actionBarMobile');if(!bar)return;let b=$('btnCalmProtest');
    if(!b){b=document.createElement('button');b.id='btnCalmProtest';b.type='button';b.className='rpg-btn rpg-btn-cool px-3 py-2 rounded font-pixel text-lg sm:text-xl tracking-wide flex items-center justify-center gap-1.5';bar.appendChild(b)}
    else if(!b.dataset.ncbV8Button){const n=b.cloneNode(false);n.id=b.id;n.type='button';n.className=b.className;b.replaceWith(n);b=n}
    b.dataset.ncbV8Button='1';b.textContent='⚖️ PHÒNG XỬ LÝ TÌNH HUỐNG';b.setAttribute('aria-label','Mở phòng xử lý tình huống');const st=Number(S.ncbV8SituationStage)||0;b.hidden=st<3;b.classList.toggle('ncb-v8-alert',st>=4);b.onclick=openSituationRoom;
  }
  function chanceFor(action){const cfg=COST[action],active=S.ministers.filter(m=>m&&!m.vacant&&!m.dismissed&&!m.arrested&&!m.sealed);const avg=active.length?active.reduce((n,m)=>n+clamp(m.support),0)/active.length:30;const rep=Number(S.ncbGovernmentReputation??S.ncbV51Reputation??50);const stability=clamp(clamp(S.publicSupport)*.35+(100-clamp(S.tension))*.35+clamp(rep)*.15+avg*.15);return Math.round(clamp(cfg.base+(stability-50)*.22-(Number(S.ncbV8InterventionsThisEpisode)||0)*4,10,90))}
  function openSituationRoom(){
    const st=Number(S.ncbV8SituationStage)||0;if(st<3)return;const m=ensureSituationModal();const p=Math.round(clamp(S.publicSupport)),t=Math.round(clamp(S.tension));
    const current=st>=5?'Bạo loạn lớn':st>=4?'Bạo loạn nhỏ':'Biểu tình chính thức';const recommend=st>=5?'Quân đội can thiệp':st>=4?'Công an giải tán đám đông':'Đàm phán với người biểu tình';
    const opts=[`<button class="v8action" data-v8-action="negotiate">🕊️ ĐÀM PHÁN VỚI NGƯỜI BIỂU TÌNH <small style="display:block;font:12px Arial;color:#d6c19d">12 quyền lực · tỷ lệ cơ sở 60%</small></button>`];
    if(st>=4)opts.push(`<button class="v8action" data-v8-action="police">🚔 CÔNG AN GIẢI TÁN ĐÁM ĐÔNG <small style="display:block;font:12px Arial;color:#d6c19d">15 ngân sách (điều chỉnh lạm phát) + 5 quyền lực · tỷ lệ cơ sở 75%</small></button>`);
    if(st>=5)opts.push(`<button class="v8action" data-v8-action="army">🪖 QUÂN ĐỘI CAN THIỆP <small style="display:block;font:12px Arial;color:#d6c19d">35 ngân sách (điều chỉnh lạm phát) + 12 quyền lực · tỷ lệ cơ sở 60%</small></button>`);
    $('ncbV8SituationBody').innerHTML=`<div class="v8card"><b>TÌNH HÌNH HIỆN TẠI</b><p>Mức độ: <b>${current}</b><br>Dư luận: <b>${p}%</b> · Căng thẳng: <b>${t}%</b><br>Thời gian duy trì cấp hiện tại: <b>${Number(S.ncbV8TierWeeks)||0} tuần</b></p></div><div class="v8card"><b>KHUYẾN NGHỊ</b><p>Phương án phù hợp nhất: <b>${recommend}</b>. Đây chỉ là gợi ý; người chơi vẫn tự lựa chọn.</p></div>${opts.join('')}<p style="font:12px Arial;color:#bfae92">Tỷ lệ thay đổi theo dư luận, căng thẳng, uy tín và số lần can thiệp. Kết quả không được bảo đảm.</p>`;
    m.classList.remove('hidden');$('ncbV8SituationBody').querySelectorAll('[data-v8-action]').forEach(b=>b.addEventListener('click',()=>runIntervention(b.dataset.v8Action)));
  }
  function runIntervention(action){
    if(S.phase!=='lobby'){window.pushToast?.('Chỉ có thể xử lý tình huống trước khi bắt đầu kiểm phiếu.',true);return}
    const st=Number(S.ncbV8SituationStage)||0;if((action==='negotiate'&&st<3)||(action==='police'&&st<4)||(action==='army'&&st<5))return;
    const cfg=COST[action];if(!cfg)return;const money=cfg.budget?Math.ceil(cfg.budget*(1+Math.max(0,Number(S.inflation)||0)/100)):0;
    if(Number(S.power)<cfg.power||Number(S.budget)<money){window.pushToast?.('Không đủ ngân sách hoặc quyền lực để thực hiện phương án này.',true);return}
    S.power=Math.max(0,Number(S.power)-cfg.power);if(money)S.budget=Math.max(0,Number(S.budget)-money);
    if(action==='police'||action==='army'){const role=action==='police'?'An ninh':'Quốc phòng';S.ncbV8AbsentRole=role;S.ncbV8AbsentWeek=week();S.ncbV8AbsentRoles=Array.isArray(S.ncbV8AbsentRoles)?S.ncbV8AbsentRoles:[];if(!S.ncbV8AbsentRoles.includes(role))S.ncbV8AbsentRoles.push(role)}
    const ch=chanceFor(action),r=Math.random()*100,full=ch*.62,partial=ch,fail=ch+(100-ch)*.70;
    const result=r<full?'success':r<partial?'partial':r<fail?'failure':'severe';S.ncbV8InterventionsThisEpisode=(Number(S.ncbV8InterventionsThisEpisode)||0)+1;
    const names={negotiate:'Đàm phán với người biểu tình',police:'Công an giải tán đám đông',army:'Quân đội can thiệp'};let detail='';
    if(action==='negotiate'){
      if(result==='success'){S.publicSupport=clamp(S.publicSupport+10);S.tension=clamp(S.tension-6);detail='Đàm phán thành công; dư luận +10, căng thẳng -6.'}
      else if(result==='partial'){S.publicSupport=clamp(S.publicSupport+4);S.tension=clamp(S.tension-2);detail='Đàm phán đạt kết quả một phần; dư luận +4, căng thẳng -2.'}
      else if(result==='failure'){S.tension=clamp(S.tension+8);detail='Đàm phán thất bại; căng thẳng +8.'}
      else{S.publicSupport=clamp(S.publicSupport-5);S.tension=clamp(S.tension+14);detail='Đàm phán thất bại nghiêm trọng; dư luận -5, căng thẳng +14.'}
    }else if(action==='police'){
      if(result==='success'){S.tension=clamp(S.tension-12);S.publicSupport=clamp(S.publicSupport+2);detail='Công an kiểm soát được đám đông; căng thẳng -12, dư luận +2.'}
      else if(result==='partial'){S.tension=clamp(S.tension-5);detail='Công an kiểm soát được một phần tình hình; căng thẳng -5.'}
      else if(result==='failure'){S.tension=clamp(S.tension+12);S.publicSupport=clamp(S.publicSupport-5);detail='Can thiệp không đạt mục tiêu; căng thẳng +12, dư luận -5.'}
      else{S.tension=clamp(S.tension+18);S.publicSupport=clamp(S.publicSupport-8);detail='Can thiệp thất bại nghiêm trọng; căng thẳng +18, dư luận -8.'}
    }else{
      if(result==='success'){S.tension=clamp(S.tension-20);S.publicSupport=clamp(S.publicSupport-4);detail='Quân đội kiểm soát được bạo loạn; căng thẳng -20, dư luận -4 do hệ quả chính trị.'}
      else if(result==='partial'){S.tension=clamp(S.tension-8);S.publicSupport=clamp(S.publicSupport-6);detail='Quân đội kiểm soát được một phần; căng thẳng -8, dư luận -6.'}
      else if(result==='failure'){S.tension=clamp(S.tension+20);S.publicSupport=clamp(S.publicSupport-10);detail='Can thiệp không đạt mục tiêu; căng thẳng +20, dư luận -10.'}
      else{S.tension=clamp(S.tension+25);S.publicSupport=clamp(S.publicSupport-15);S.power=clamp(S.power-15);detail='Can thiệp thất bại nghiêm trọng; căng thẳng +25, dư luận -15, quyền lực -15.'}
    }
    $('ncbV8SituationModal')?.classList.add('hidden');
    if(result==='success')clearSituation(`${names[action]} đã giải quyết được tình huống.`);else{S.ncb2ProtestActive=true;S.ncbV8SituationStage=Math.max(3,Number(S.ncbV8SituationStage)||0)}
    const label=result==='success'?'THÀNH CÔNG':result==='partial'?'THÀNH CÔNG MỘT PHẦN':result==='failure'?'THẤT BẠI':'THẤT BẠI NGHIÊM TRỌNG';
    const absent=action==='police'?' Bộ trưởng An ninh vắng mặt trong biểu quyết tuần này.':action==='army'?' Bộ trưởng Quốc phòng vắng mặt trong biểu quyết tuần này.':'';
    window.addLog?.(`⚖️ <strong>${names[action].toUpperCase()} – ${label}.</strong> ${detail}${absent}`,result==='success'?'text-emerald-300 font-bold':'text-rose-300 font-bold');
    window.pushToast?.(`${names[action]}: ${label}. ${detail}`,result==='failure'||result==='severe');window.updateUI?.();syncSocialUI();syncSituationButton();
  }
  syncSituationButton();

  // 5 + 15. Temporary absence and reversed Thuận/Chống meaning in no-confidence ballots.
  function isAbsent(m){const roles=Array.isArray(S.ncbV8AbsentRoles)&&S.ncbV8AbsentRoles.length?S.ncbV8AbsentRoles:(S.ncbV8AbsentRole?[S.ncbV8AbsentRole]:[]);return !!(m&&Number(S.ncbV8AbsentWeek)===week()&&roles.some(r=>String(m.role||'').toLowerCase()===String(r).toLowerCase()))}
  const oldStartVoting=window.startVoting;
  if(typeof oldStartVoting==='function')window.startVoting=function(){
    const hasAbsent=S.ministers.some(isAbsent);
    if(!S.isNoConfidence&&!hasAbsent){if($('btnVoteYes')){$('btnVoteYes').textContent='✓ THUẬN';$('btnVoteYes').setAttribute('title','Bỏ phiếu thuận')}if($('btnVoteNo')){$('btnVoteNo').textContent='✕ CHỐNG';$('btnVoteNo').setAttribute('title','Bỏ phiếu chống')}return oldStartVoting.apply(this,arguments)}
    if(S.phase!=='lobby')return;
    S.phase='voting';S.voteIndex=0;S.voteYes=0;S.voteNo=0;
    S.voteEligibleIds=S.ministers.filter(m=>!m.vacant&&!m.sealed&&!m.dismissed&&!m.arrested&&!isAbsent(m)).map(m=>m.id);
    S.voteEligibleTotal=S.voteEligibleIds.length+1;S.voteThreshold=Math.floor(S.voteEligibleTotal/2)+1;
    window.selectMinister?.(null);$('dmPopup')?.classList.add('hidden');$('btnCallVote')?.classList.add('hidden');$('btnCoolDown')?.classList.add('hidden');$('votingBanner')?.classList.remove('hidden');
    $('votingBannerTitle').textContent=S.isNoConfidence?'BIỂU QUYẾT BẤT TÍN NHIỆM – THUẬN: ĐỒNG Ý / CHỐNG: PHẢN ĐỐI':`BIỂU QUYẾT NỘI CÁC (${S.voteEligibleIds.length}+1 PHIẾU)`;
    $('voteYesCount').textContent='0';$('voteNoCount').textContent='0';
    $('voteProgressText').textContent=`Có ${S.voteEligibleIds.length} bộ trưởng đủ điều kiện${hasAbsent?`; vắng mặt: ${(S.ncbV8AbsentRoles||[S.ncbV8AbsentRole]).filter(Boolean).join(', ')}`:''} và 1 phiếu của Thủ tướng; cần ${S.voteThreshold}/${S.voteEligibleTotal} phiếu thuận.`;
    $('btnVoteYes')?.setAttribute('title',S.isNoConfidence?'Đồng ý thông qua nghị quyết bất tín nhiệm':'Bỏ phiếu thuận');
    $('btnVoteNo')?.setAttribute('title',S.isNoConfidence?'Phản đối nghị quyết bất tín nhiệm':'Bỏ phiếu chống');
    if($('btnVoteYes'))$('btnVoteYes').textContent=S.isNoConfidence?'✓ THUẬN – ĐỒNG Ý':'✓ THUẬN';
    if($('btnVoteNo'))$('btnVoteNo').textContent=S.isNoConfidence?'✕ CHỐNG – PHẢN ĐỐI':'✕ CHỐNG';
    if(typeof sfx!=='undefined')sfx.playGavel?.();window.triggerShake?.();
    const step=()=>{
      if(S.voteIndex>=S.voteEligibleIds.length){S.phase='playerVote';$('playerVoteSummary').textContent=`Tạm tính: ${S.voteYes} THUẬN - ${S.voteNo} CHỐNG. Còn phiếu cuối cùng của bạn; ngưỡng ${S.voteThreshold}/${S.voteEligibleTotal}.${S.isNoConfidence?' Thuận = đồng ý bất tín nhiệm; Chống = phản đối bất tín nhiệm.':''}`;const show=S.isNoConfidence&&S.publicSupport>=S.publicThreshold;$('btnUseSeal')?.classList.toggle('hidden',!show);$('playerVoteBox')?.classList.remove('hidden');return}
      const id=S.voteEligibleIds[S.voteIndex],m=S.ministers.find(x=>x&&x.id===id);if(!m){S.voteIndex++;setTimeout(step,0);return}
      const normal=m.support>=65?true:(m.support<40?false:(Math.random()*100<(m.support-S.tension*.14)));
      const isYes=S.isNoConfidence?!normal:normal;m.voteResult=isYes;
      if(isYes){S.voteYes++;window.spawnParticle?.(m.nx,m.ny,'THUẬN ✓','#4ade80')}else{S.voteNo++;window.spawnParticle?.(m.nx,m.ny,'CHỐNG ✕','#f87171')}
      if(typeof sfx!=='undefined')sfx.playVoteCard?.(isYes);
      $('voteYesCount').textContent=S.voteYes;$('voteNoCount').textContent=S.voteNo;$('voteProgressText').textContent=`Đã kiểm ${S.voteIndex+1}/${S.voteEligibleIds.length} bộ trưởng đủ điều kiện...`;
      S.voteIndex++;setTimeout(step,340);
    };
    setTimeout(step,480);
  };
  // The base file bound startVoting by function reference before this patch loads.
  // Capture the click and route it through the V8 wrapper without touching other handlers.
  const callVoteButton=$('btnCallVote');
  if(callVoteButton&&!callVoteButton.dataset.ncbV8Route){callVoteButton.dataset.ncbV8Route='1';callVoteButton.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();window.startVoting?.()},true)}
  // Vote buttons use arrow callbacks in the base file; explicitly route no-confidence choices through V8.
  [['btnVoteYes',true],['btnVoteNo',false]].forEach(([id,value])=>{const b=$(id);if(b&&!b.dataset.ncbV8VoteRoute){b.dataset.ncbV8VoteRoute='1';b.addEventListener('click',e=>{if(!S.isNoConfidence)return;e.preventDefault();e.stopImmediatePropagation();window.castPlayerVote?.(value)},true)}});
  function scheduleCombinedSummary(){if($('btnNextRound'))$('btnNextRound').disabled=true;setTimeout(()=>renderCombinedSummary(0),1980)}
  const oldCast=window.castPlayerVote;
  if(typeof oldCast==='function')window.castPlayerVote=function(playerYes){
    const nc=!!S.isNoConfidence;
    if(S.phase!=='playerVote')return oldCast.apply(this,arguments);
    if(!nc){const out=oldCast.apply(this,arguments);scheduleCombinedSummary();return out}
    const actual=!!playerYes;
    // Swap the current minister counts into the core's legacy interpretation.
    const actualYesBefore=Number(S.voteYes)||0, actualNoBefore=Number(S.voteNo)||0;
    S.voteYes=actualNoBefore; S.voteNo=actualYesBefore;
    (S.voteEligibleIds||[]).forEach(id=>{const m=S.ministers.find(x=>x&&x.id===id);if(m&&typeof m.voteResult==='boolean')m.voteResult=!m.voteResult});
    $('voteYesCount').textContent=S.voteYes;$('voteNoCount').textContent=S.voteNo;
    const voteSound=engine?.playVoteCard;
    if(engine&&typeof voteSound==='function')engine.playVoteCard=function(){};
    let out;try{out=oldCast.call(this,!actual)}finally{if(engine&&typeof voteSound==='function')engine.playVoteCard=voteSound}
    if(engine&&typeof voteSound==='function')engine.playVoteCard.call(engine,actual);
    setTimeout(()=>{
      const coreYes=Number(S.voteYes)||0,coreNo=Number(S.voteNo)||0;S.voteYes=coreNo;S.voteNo=coreYes;
      (S.voteEligibleIds||[]).forEach(id=>{const m=S.ministers.find(x=>x&&x.id===id);if(m&&typeof m.voteResult==='boolean')m.voteResult=!m.voteResult});
      S.playerVote=actual;$('voteYesCount').textContent=S.voteYes;$('voteNoCount').textContent=S.voteNo;$('endYes').textContent=S.voteYes;$('endNo').textContent=S.voteNo;
      $('endNote').textContent=`Phiếu của bạn: ${actual?'THUẬN ✓ (đồng ý bất tín nhiệm)':'CHỐNG ✕ (phản đối bất tín nhiệm)'} | Dư luận XH: ${Math.round(Number(S.publicSupport)||0)}% | Ngưỡng: ${S.voteThreshold}/${S.voteEligibleTotal}`;
      $('btnCallPublicEnd')?.classList.add('hidden');
      const tied=S.voteYes===S.voteNo,passed=!tied&&S.voteYes>=S.voteThreshold;
      $('endIcon').textContent=tied?'⚖️':passed?'💔':'🏛️';$('endTitle').textContent=tied?'HÒA PHIẾU!':passed?'BẤT TÍN NHIỆM ĐƯỢC THÔNG QUA!':'CHÍNH PHỦ GIỮ ĐƯỢC TÍN NHIỆM!';
      $('endTitle').className=`font-pixel text-4xl ${tied?'text-amber-300':passed?'text-rose-400':'text-emerald-400'}`;
      $('endDesc').textContent=tied?`Kết quả ${S.voteYes} THUẬN - ${S.voteNo} CHỐNG. Hòa phiếu; tiếp tục biểu quyết theo quy tắc hiện hành.`:passed?`Có ${S.voteYes}/${S.voteEligibleTotal} phiếu thuận, đạt ngưỡng ${S.voteThreshold}. Nghị quyết bất tín nhiệm được thông qua; Chính phủ mất tín nhiệm.`:`Có ${S.voteYes}/${S.voteEligibleTotal} phiếu thuận, chưa đạt ngưỡng ${S.voteThreshold}. Nghị quyết bất tín nhiệm không được thông qua; Chính phủ tiếp tục điều hành.`;
      $('btnNextRound').classList.toggle('hidden',passed&&!tied);S.ncbV8NoConfidenceResult={week:week(),yes:S.voteYes,no:S.voteNo,passed,tied};window.updateUI?.();if(passed&&!tied)manager?.stop?.();else manager?.sync?.();
    },650);
    scheduleCombinedSummary();return out;
  };

  // 6–8. Realtime severity queue, one highest-priority notice per event, red/yellow/blue UI.
  const noticeCSS=document.createElement('style');noticeCSS.textContent=`
    #ncbLiveToast{display:flex!important;align-items:flex-start!important;gap:10px!important;text-align:left!important;color:#fff!important;line-height:1.25!important;white-space:normal!important;overflow-wrap:anywhere!important;max-height:24vh!important;overflow:hidden!important;box-sizing:border-box!important;padding:10px 14px!important;border-radius:4px!important;transition:transform .16s ease-out,opacity .16s ease-out!important}
    #ncbLiveToast .ncb-v8-icon{flex:0 0 auto;font-size:1.25em;line-height:1}#ncbLiveToast .ncb-v8-text{min-width:0;color:#fff}
    #ncbNoticeDock .ncb-notice{display:none!important}
  `;document.head.appendChild(noticeCSS);
  const PALETTE={1:{bg:'#1769AA',border:'#0B3D70',icon:'ℹ️'},2:{bg:'#B7791F',border:'#75450D',icon:'⚠️'},3:{bg:'#B4232D',border:'#74151D',icon:'🚨'}};
  function levelOf(t,urgent){const x=plain(t).toLowerCase();if(/bạo loạn lớn|chính phủ mất kiểm soát|chính phủ tạm đóng cửa|quân đội can thiệp|bộ trưởng.{0,35}(bị bắt|bắt giữ)|bị bắt giữ|áp giải|bất tín nhiệm.{0,35}(được thông qua|thành công)|chính phủ.{0,30}(sụp đổ|bị phế truất)|nội các bị giải tán|khủng hoảng kinh tế nghiêm trọng|scandal pháp luật nghiêm trọng/.test(x))return 3;if(/bạo loạn nhỏ|công an.{0,35}(can thiệp|giải tán)|biểu tình|scandal|phanh phui|từ chức|miễn nhiệm|điều trần|bác bỏ|mất đa số|lạm phát.{0,30}(nguy hiểm|tăng cao|vượt)|khủng hoảng ngân sách|nguy cơ biểu tình|dư luận.{0,30}(suy giảm|khủng hoảng)/.test(x))return 2;return urgent?2:1}
  function iconOf(level,t){const x=plain(t).toLowerCase();if(/bắt giữ|bị bắt|áp giải/.test(x))return '🚔';if(/quân đội|bạo loạn lớn/.test(x))return '🪖';if(/công an|biểu tình|đám đông|bạo loạn/.test(x))return '📢';if(/bất tín nhiệm|biểu quyết|phiếu|đề án|chính sách/.test(x))return '🗳️';if(/bổ nhiệm|bộ trưởng|từ chức|miễn nhiệm/.test(x))return '🏛️';if(/ngân sách|tài chính|trái phiếu/.test(x))return '💰';if(/lạm phát|kinh tế|giá cả/.test(x))return '📈';if(/báo chí|truyền thông/.test(x))return '📰';return PALETTE[level].icon}
  function blueCase(t){const letters=t.replace(/[^\p{L}]/gu,'');if(letters&&letters===letters.toLocaleUpperCase('vi')){const l=t.toLocaleLowerCase('vi');return l.charAt(0).toLocaleUpperCase('vi')+l.slice(1)}return t.charAt(0).toLocaleUpperCase('vi')+t.slice(1)}
  function noticeKey(t){const x=plain(t).toLowerCase(),m=x.match(/(?:bộ trưởng|tướng)\s+([^,.!;]{2,48})/i);if(m&&/bắt|giữ|phanh phui|scandal|vi phạm|từ chức|miễn nhiệm|điều trần|cách chức|sa thải/.test(x))return `${week()}:minister-case:${m[1].trim()}`;if(/biểu tình|bạo loạn|đám đông|công an giải tán|quân đội can thiệp/.test(x))return `${week()}:unrest:${Number(S.ncbV8UnrestEpisode)||0}`;return `${week()}:event:${x.replace(/\d+/g,'#').replace(/[^\p{L}\p{N}]+/gu,' ').replace(/\s+/g,' ').slice(0,72)}`}
  let q=[],active=null,timer=null,seen=new Map();
  function renderNotice(item){const box=$('ncbLiveToast')||$('toast');if(!box)return;active=item;const p=PALETTE[item.level],text=item.level===1?blueCase(item.text):item.text.toLocaleUpperCase('vi');box.innerHTML=`<span class="ncb-v8-icon">${iconOf(item.level,item.text)}</span><span class="ncb-v8-text">${esc(text)}</span>`;box.style.background=p.bg;box.style.border=`2px solid ${p.border}`;box.style.color='#fff';box.style.boxShadow=`0 5px 20px #000b,inset 0 0 12px #0004,0 0 0 1px ${p.border}`;box.classList.remove('urgent');box.classList.add('show');box.style.opacity='1';if(timer)clearTimeout(timer);timer=setTimeout(()=>{box.classList.remove('show');box.style.opacity='0';active=null;timer=setTimeout(showNext,160)},item.level===3?4200:item.level===2?3400:2600);$('ncbNoticeDock')?.querySelectorAll('.ncb-notice').forEach(n=>n.remove());}
  function showNext(){if(active||!q.length)return;q=q.filter(x=>x.week===week());if(!q.length)return;q.sort((a,b)=>b.level-a.level||a.at-b.at);renderNotice(q.shift())}
  function pushToastV8(message,urgent=false){if(/biểu tình xuất hiện bên ngoài trụ sở/i.test(plain(message)))return;if(active&&active.week!==week()){if(timer)clearTimeout(timer);active=null;const box=$('ncbLiveToast')||$('toast');box?.classList.remove('show');if(box)box.style.opacity='0'}let text=plain(message).replace(/^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u,'').trim();if(!text)return;if(text.length>112)text=text.slice(0,109).replace(/[\s,;:.!?-]+$/,'')+'…';const level=levelOf(text,urgent),key=noticeKey(text),old=seen.get(key);if(old){if(level<=old.level)return;old.level=level;old.text=text;const queued=q.find(x=>x.key===key);if(queued){queued.level=level;queued.text=text}else if(active?.key===key)renderNotice(old);else{q.unshift(old);showNext()}return}const item={key,text,level,at:Date.now(),week:week()};seen.set(key,item);if(seen.size>400)seen=new Map(Array.from(seen.entries()).slice(-200));if(active&&level>active.level){if(timer)clearTimeout(timer);q.unshift(active);active=null;if(q.length>12)q.sort((a,b)=>b.level-a.level||a.at-b.at).pop();q.unshift(item);showNext()}else{if(q.length>=12){q.sort((a,b)=>b.level-a.level||a.at-b.at);q.pop()}q.push(item);showNext()}}
  window.pushToast=pushToastV8;

  // 9. Merge V6 weekly report into the existing voting result modal (single visible screen).
  function renderCombinedSummary(attempt){
    const reports=S.ncbV6WeekReports,report=Array.isArray(reports)?reports[reports.length-1]:null,end=$('endModal'),modal=$('ncbV6Modal'),next=$('btnNextRound');
    if(!report||!end||end.classList.contains('hidden')||Number(report.week)!==week()){if((attempt||0)<8)setTimeout(()=>renderCombinedSummary((attempt||0)+1),70);else{if(next)next.disabled=false;document.body.classList.remove('ncb-v8-combining-week')}return}
    const box=end.querySelector('.rpg-box'),actions=next&&next.parentElement;if(!box||!actions)return;
    let panel=$('ncbV8WeekSummary');if(!panel){panel=document.createElement('div');panel.id='ncbV8WeekSummary';actions.insertAdjacentElement('beforebegin',panel)}
    const gov=report.government?.summary||'Không có dữ liệu tổng hợp chính phủ.',inf=report.inflation||{},pub=report.publicOpinion||{},press=report.press?.summary||'Không có tin báo chí nổi bật.',fin=report.financial||{},vote=report.vote||{};
    const fmt=n=>`${Number(n)>=0?'+':''}${Number(n||0).toFixed(1)}`;
    const yesLabel=vote.isNoConfidence?'Thuận (đồng ý bất tín nhiệm)':'Thuận',noLabel=vote.isNoConfidence?'Chống (phản đối bất tín nhiệm)':'Chống';
    panel.innerHTML=`<div style="border:1px solid #8c6d46;background:#17100c;border-radius:5px;padding:9px;text-align:left;margin-top:4px;max-height:34vh;overflow:auto"><div style="font:21px 'VT323',monospace;color:#facc15;margin-bottom:6px">TÌNH HÌNH CUỐI TUẦN · TUẦN ${esc(report.week)}</div><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px"><div style="background:#24190f;border:1px solid #6b5336;padding:7px;border-radius:4px"><b style="color:#f6d58b;font:18px 'VT323',monospace">CHÍNH PHỦ</b><div style="font:12px/1.35 Arial;color:#f3e8d2;margin-top:4px">${esc(gov)}</div></div><div style="background:#24190f;border:1px solid #6b5336;padding:7px;border-radius:4px"><b style="color:#f6d58b;font:18px 'VT323',monospace">LẠM PHÁT</b><div style="font:12px/1.35 Arial;color:#f3e8d2;margin-top:4px">${Number(inf.start||0).toFixed(1)}% → ${Number(inf.end||0).toFixed(1)}% (${fmt(inf.delta)} điểm)</div></div><div style="background:#24190f;border:1px solid #6b5336;padding:7px;border-radius:4px"><b style="color:#f6d58b;font:18px 'VT323',monospace">DƯ LUẬN</b><div style="font:12px/1.35 Arial;color:#f3e8d2;margin-top:4px">${Math.round(pub.start||0)}% → ${Math.round(pub.end||0)}% (${Number(pub.delta||0)>=0?'+':''}${Math.round(pub.delta||0)} điểm)</div></div><div style="background:#24190f;border:1px solid #6b5336;padding:7px;border-radius:4px"><b style="color:#f6d58b;font:18px 'VT323',monospace">NGÂN SÁCH</b><div style="font:12px/1.35 Arial;color:#f3e8d2;margin-top:4px">${Math.round(fin.endingBudget||S.budget||0)} · Thu ${Math.round(fin.revenue||0)} · Chi ${Math.round(fin.operatingPaid||0)}</div></div></div><details style="margin-top:7px;border-top:1px solid #6b5336;padding-top:5px;color:#f3e8d2"><summary style="cursor:pointer;font:18px 'VT323',monospace;color:#f6d58b">DIỄN BIẾN VÀ DANH SÁCH PHIẾU</summary><p style="font:12px/1.35 Arial;margin:6px 0">${esc(press)}</p><p style="font:12px/1.35 Arial;margin:6px 0">${esc(yesLabel)}: ${esc((vote.yes||[]).join('; ')||'Không có')}<br>${esc(noLabel)}: ${esc((vote.no||[]).join('; ')||'Không có')}<br>Vắng mặt: ${esc((vote.absent||[]).join('; ')||'Không có')}</p><p style="font:12px/1.35 Arial;margin:6px 0">${esc((report.log||[]).slice(-5).join(' · '))}</p></details></div>`;
    modal?.classList.add('hidden');next.disabled=false;box.style.maxHeight='92vh';box.style.overflowY='auto';
  }
  function scheduleSummary(){if($('btnNextRound'))$('btnNextRound').disabled=true;setTimeout(()=>renderCombinedSummary(0),1980)}

  // 10. Restore selected background music after loading a saved game; autoplay fallback on first gesture.
  const AUDIO_KEY='ncb_v8_audio_enabled';
  function audioEnabled(){try{const v=localStorage.getItem(AUDIO_KEY);return v===null?true:v==='1'}catch(_){return true}}
  function saveAudio(enabled){try{localStorage.setItem(AUDIO_KEY,enabled?'1':'0')}catch(_){}}
  const manager=window.CabinetMusicManager;
  if(manager){const set=manager.setEnabled;if(typeof set==='function'&&!manager.__v8Set){manager.setEnabled=function(v){saveAudio(!!v);return set.apply(this,arguments)};manager.__v8Set=true}const act=manager.activate;if(typeof act==='function'&&!manager.__v8Act){manager.activate=function(){if(audioEnabled())return act.apply(this,arguments);return manager.setEnabled(false)};manager.__v8Act=true}}
  const engine=(typeof sfx!=='undefined'&&sfx)?sfx:window.sfx;
  if(engine){const init=engine.init;if(typeof init==='function'&&!engine.__v8Init){engine.init=function(){const r=init.apply(this,arguments);saveAudio(true);return r};engine.__v8Init=true}const toggle=engine.toggle;if(typeof toggle==='function'&&!engine.__v8Toggle){engine.toggle=function(){const r=toggle.apply(this,arguments);saveAudio(!!r);manager?.setEnabled?.(!!r);return r};engine.__v8Toggle=true}const tone=engine.playTone;if(typeof tone==='function'&&!engine.__v8Tone){engine.playTone=function(type,f1,f2,dur,vol){const master=clamp(Number(S.ncbV8SfxVolume)*100)/100;if(!master)return;tone.call(this,type,f1,f2,dur,(Number(vol)||.06)*master)};engine.__v8Tone=true}}
  let gestureBound=false;
  function resumeMusic(){if(!manager||S.phase==='start')return;const ncResult=S.ncbV8NoConfidenceResult;if(S.phase==='ended'&&ncResult&&Number(ncResult.week)===week()&&ncResult.passed&&!ncResult.tied){manager.stop?.();return}const v=Number.isFinite(Number(S.ncbV6MusicVolume))?Number(S.ncbV6MusicVolume):.34;manager.setVolume?.(v);$('audioIcon')&&($('audioIcon').textContent=audioEnabled()?'🔊':'🔇');if(!audioEnabled()){manager.setEnabled(false);return}manager.activate?.();if(gestureBound)return;gestureBound=true;const retry=()=>{if(audioEnabled()){try{engine?.init?.();manager.setEnabled(true);manager.activate?.();manager.sync?.()}catch(_){}}document.removeEventListener('pointerdown',retry,true);document.removeEventListener('keydown',retry,true);gestureBound=false};document.addEventListener('pointerdown',retry,true);document.addEventListener('keydown',retry,true)}
  const oldLoad=window.loadGameFromObject;if(typeof oldLoad==='function')window.loadGameFromObject=function(data){const r=oldLoad.apply(this,arguments);if(r){if(!data||Number(data.ncbV8Version)!==8){const legacyProtest=!!data?.ncb2ProtestActive;S.ncbV8LastEvaluatedRound=week();S.ncbV8Tier=tierFor(S.publicSupport).min;S.ncbV8TierWeeks=0;S.ncbV8Low45Weeks=0;S.ncbV8Low30Weeks=0;S.ncbV8Low28Weeks=Number(data?.ncb2LowWeeks)||0;S.ncbV8Low20Weeks=0;S.ncbV8Low15Weeks=0;S.ncbV8SmallRiotWeeks=0;S.ncbV8LargeRiotWeeks=0;S.ncbV8StableWeeks=0;S.ncbV8SituationStage=legacyProtest?3:0;S.ncbV8UnrestEpisode=legacyProtest?1:0;S.ncbV8InterventionsThisEpisode=0;S.ncb2ProtestActive=legacyProtest;delete S.ncbV8NoConfidenceResult}setTimeout(()=>{ensureState();resumeMusic();syncSocialUI();syncSituationButton()},80)}return r};
  window.addEventListener('load',()=>{if(S.phase!=='start')setTimeout(resumeMusic,120)},{once:true});

  // 11–12. Pixel UI click beeps and a second sound-volume slider matching the music slider.
  function mountSfxSlider(){const music=$('ncbV6MusicVolume'),card=music?.closest('.v6card');if(!music||!card||$('ncbV8SfxVolume'))return;const wrap=document.createElement('div');wrap.style.cssText='margin-top:8px;padding-top:8px;border-top:1px solid #795a36';wrap.innerHTML=`<label for="ncbV8SfxVolume" style="display:flex;justify-content:space-between;gap:8px;color:#f3e8d2">Âm lượng thao tác game <span id="ncbV8SfxPct">${Math.round(S.ncbV8SfxVolume*100)}%</span></label><input id="ncbV8SfxVolume" type="range" min="0" max="100" value="${Math.round(S.ncbV8SfxVolume*100)}" style="width:100%;accent-color:#eab308">`;music.insertAdjacentElement('afterend',wrap);$('ncbV8SfxVolume').addEventListener('input',e=>{S.ncbV8SfxVolume=clamp(e.target.value)/100;$('ncbV8SfxPct').textContent=`${Math.round(S.ncbV8SfxVolume*100)}%`;if(engine){if(S.ncbV8SfxVolume<=0){if(engine.heartbeatTimer)clearTimeout(engine.heartbeatTimer);engine.heartbeatTimer=null}else if(engine.enabled)engine.startAmbience?.()}try{localStorage.setItem('ncb_v8_sfx_volume',String(S.ncbV8SfxVolume))}catch(_){}})}
  try{const saved=localStorage.getItem('ncb_v8_sfx_volume');if(saved!==null)S.ncbV8SfxVolume=clamp(Number(saved)*100)/100}catch(_){}
  mountSfxSlider();
  $('btnGameMenu')?.addEventListener('click',()=>setTimeout(mountSfxSlider,0));
  if(engine&&typeof engine.startAmbience==='function'&&!engine.__ncbV8Ambience){const ambience=engine.startAmbience;engine.startAmbience=function(){if(!S.ncbV8SfxVolume){if(this.heartbeatTimer)clearTimeout(this.heartbeatTimer);this.heartbeatTimer=null;return}return ambience.apply(this,arguments)};engine.__ncbV8Ambience=true}
  if(engine&&typeof engine.playPaper==='function'&&!engine.__ncbV8SelectTone){engine.playPaper=function(){if(this.enabled&&this.ctx&&S.ncbV8SfxVolume)this.playTone('square',880,880,.045,.025)};engine.__ncbV8SelectTone=true}
  function beep(target){if(!engine||!engine.enabled||!engine.ctx||!S.ncbV8SfxVolume)return;const id=target.id||'',label=plain(target.textContent||target.getAttribute('aria-label')).toLowerCase();if(id==='btnAudio'||id==='ncbV8SfxVolume'||id==='ncbV6MusicVolume'||target.matches('input,textarea,select,input[type="range"]')||id==='btnVoteYes'||id==='btnVoteNo')return;try{if(/xác nhận|bổ nhiệm|thực hiện|đồng ý|chấp nhận|bắt đầu|thuận|thông qua/.test(label))engine.playTone('square',1046,1318,.055,.035);else if(/hủy|đóng|quay lại|từ chối|chống/.test(label))engine.playTone('square',540,420,.05,.028);else engine.playTone('square',880,660,.045,.025)}catch(_){}}
  document.addEventListener('click',e=>{const el=e.target?.closest?.('button,.diff-card,[role="button"],.v6click,.v6btn');if(!el||el.disabled||el.getAttribute('aria-disabled')==='true')return;setTimeout(()=>beep(el),0)},true);

  // 13. Close the V6 appointment modal after the final pick or skip in this week's round.
  document.addEventListener('click',e=>{const target=e.target?.closest?.('[data-v601-pick],#ncbV601Skip');if(!target)return;setTimeout(()=>{if(Number(S.ncbV6AppointmentCompletedWeek)===week()&&S.ncbV6AppointmentDraft==null){$('ncbV6Modal')?.classList.add('hidden');$('appointModal')?.classList.add('hidden');if(S.phase==='appoint')S.phase='lobby';window.updateUI?.()}},0)},false);

  // 14. Reposition the existing vote-count banner into the room's central open area only.
  const voteStyle=document.createElement('style');voteStyle.textContent=`body.ncb-v8-combining-week #ncbV6Modal{display:none!important}#canvasWrapper #votingBanner{top:62%!important;left:50%!important;transform:translate(-50%,-50%)!important;width:min(60%,580px)!important;min-width:0!important;max-width:60%!important;z-index:24!important;pointer-events:none!important;white-space:normal!important}@media(max-width:600px){#canvasWrapper #votingBanner{top:62%!important;width:64%!important;max-width:64%!important;min-width:0!important;padding:6px 7px!important}#canvasWrapper #votingBannerTitle{font-size:14px!important;line-height:1.15!important}#canvasWrapper #voteYesCount,#canvasWrapper #voteNoCount{font-size:21px!important}#canvasWrapper #votingBanner .text-3xl{font-size:20px!important}}`;document.head.appendChild(voteStyle);

  // Add the V8 UI synchronizer after legacy updateUI wrappers; original drawing code is untouched.
  const oldUpdate=window.updateUI;if(typeof oldUpdate==='function')window.updateUI=function(){const r=oldUpdate.apply(this,arguments);syncSocialUI();syncSituationButton();mountSfxSlider();return r};
  syncSocialUI();syncSituationButton();mountSfxSlider();if(S.phase!=='start')setTimeout(resumeMusic,0);
  window.NCBV8Patch={version:'8.0',status:'loaded',evaluateSituation,syncSocialUI,syncSituationButton,openSituationRoom,runIntervention,getSituationStage:()=>Number(S.ncbV8SituationStage)||0};
  if(window.NCBV6)window.NCBV6.version='8.0';
  console.info('[NCB V8] Additive patch loaded; index.html, sw.js and original NPC renderer remain unchanged.');
})();
/* NỘI CÁC BÓNG ĐÊM — V9.0 ADDITIVE MODULE
 * Chỉ mở rộng upgrade.js; không sửa index.html hoặc sw.js.
 * Kế thừa state/game loop hiện hữu, bổ sung Quốc hội, điều trần và xử lý yêu cầu miễn nhiệm.
 */
(function () {
  'use strict';
  const S = window.state;
  const $ = id => document.getElementById(id);
  const canvas = $('gameCanvas');
  if (!S || !Array.isArray(S.ministers) || !canvas) {
    console.error('[NCB V9] Không thể khởi tạo: thiếu state, danh sách Bộ trưởng hoặc gameCanvas.');
    return;
  }
  if (window.NCBV9Patch?.status === 'loaded') return;

  const clamp = (v, lo=0, hi=100) => Math.max(lo, Math.min(hi, Number(v) || 0));
  const randInt = (a,b) => Math.floor(Math.random() * (b-a+1)) + a;
  const pick = a => a[Math.floor(Math.random()*a.length)];
  const shuffle = a => { const x=a.slice(); for(let i=x.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[x[i],x[j]]=[x[j],x[i]];} return x; };
  const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const plain = v => String(v ?? '').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
  const week = () => Number(S.round) || 1;
  const FACTIONS = {
    economy:{name:'Kinh tế',color:'#d9a441',dark:'#8a5b19'},
    conserv:{name:'Bảo thủ',color:'#c65b55',dark:'#87312e'},
    populist:{name:'Dân túy',color:'#45a99a',dark:'#216c62'},
    tech:{name:'Kỹ trị',color:'#669bd0',dark:'#315c89'}
  };
  const FACTION_KEYS = Object.keys(FACTIONS);
  const MP_NAMES = [
    'Nguyễn Minh Quân','Trần Quốc Bảo','Lê Hoàng Nam','Phạm Đức Anh','Võ Thành Đạt','Đặng Tuấn Kiệt',
    'Bùi Khánh Linh','Đỗ Ngọc Mai','Nguyễn Thanh Tùng','Trần Hải Yến','Phan Minh Châu','Lý Quốc Hưng',
    'Hoàng Gia Bảo','Vũ Thu Hà','Đinh Quang Vinh','Nguyễn Bảo Ngọc','Trương Thành Công','Cao Minh Đức',
    'Lâm Phương Anh','Đào Hữu Phước','Tạ Thị Lan','Mai Quốc Việt','Hồ Thanh Bình','Nguyễn Đức Thịnh',
    'Phạm Thùy Dương','Võ Minh Khang','Trần Anh Thư','Dương Quốc Khánh','Lê Nhật Minh','Đặng Ngọc Hân'
  ];
  const PERSONALITIES = ['Cứng rắn','Thực dụng','Ôn hòa','Nguyên tắc','Cơ hội'];
  const PERSONALITY_BIAS = {'Cứng rắn':-8,'Thực dụng':5,'Ôn hòa':8,'Nguyên tắc':-3,'Cơ hội':2};

  function pmFaction(){
    return S.ncbPmAlignedFaction || S.ncbPmOriginalFaction || S.pmFaction || (()=>{
      const counts={economy:0,conserv:0,populist:0,tech:0};
      (S.ministers||[]).forEach(m=>{if(m&&!m.vacant&&!m.sealed&&!m.dismissed&&!m.arrested&&counts[m.faction]!==undefined)counts[m.faction]++;});
      return FACTION_KEYS.sort((a,b)=>counts[b]-counts[a])[0] || 'economy';
    })();
  }
  function createMPs(){
    const counts={economy:3,conserv:3,populist:3,tech:3};
    for(let i=0;i<18;i++) counts[pick(FACTION_KEYS)]++;
    const pool=[]; FACTION_KEYS.forEach(f=>{for(let i=0;i<counts[f];i++)pool.push(f);});
    const factions=shuffle(pool), leader=pmFaction();
    S.ncbV9MPs=MP_NAMES.map((name,i)=>{
      const faction=factions[i];
      const government=faction===leader;
      const score=government?randInt(68,91):randInt(14,39);
      return {
        id:i,name,faction,personality:pick(PERSONALITIES),support:score,
        mood:score>=70?'happy':score>=45?'neutral':'angry',
        stance:score>=50?'government':'opposition',
        vote:null,selected:false,lastShift:0,expertise:pick(['Kinh tế','Ngân sách','Pháp luật','An sinh','Quốc phòng','Cải cách'])
      };
    });
    S.ncbV9MPLeaderFaction=leader;
    S.ncbV9LastMinisterHearingWeek=Number(S.ncbV9LastMinisterHearingWeek)||0;
    S.ncbV9LastPMHearingWeek=Number(S.ncbV9LastPMHearingWeek)||0;
  }
  function ensureState(reset=false){
    const defaults={
      ncbV9Version:9,ncbV9MPs:[],ncbV9LastMinisterHearingWeek:0,ncbV9PendingMinisterHearing:null,
      ncbV9ActiveMinisterHearing:null,ncbV9DismissalRequest:null,ncbV9LastPMHearingWeek:0,
      ncbV9PendingPMHearing:null,ncbV9PMHearing:null,ncbV9CurrentPolicy:null,
      ncbV9LastProcessedWeek:0,ncbV9LastOpinionAppliedWeek:0,ncbV9TensionIncreaseWeek:0,
      ncbV9TensionIncreaseThisWeek:0,ncbV9Crisis:null,ncbV9MPSeedVersion:1,ncbV9MPLeaderFaction:null
    };
    Object.keys(defaults).forEach(k=>{if(reset||S[k]===undefined||S[k]===null)S[k]=defaults[k]});
    S.ncbV9Version=9;
    S.ncbV9MPs=Array.isArray(S.ncbV9MPs)?S.ncbV9MPs:[];
    if(reset||S.ncbV9MPs.length!==30)createMPs();
    S.ncbV9LastMinisterHearingWeek=Math.max(0,Number(S.ncbV9LastMinisterHearingWeek)||0);
    S.ncbV9LastPMHearingWeek=Math.max(0,Number(S.ncbV9LastPMHearingWeek)||0);
    S.ncbV9LastProcessedWeek=Math.max(0,Number(S.ncbV9LastProcessedWeek)||0);
    S.ncbV9LastOpinionAppliedWeek=Math.max(0,Number(S.ncbV9LastOpinionAppliedWeek)||0);
  }
  ensureState(false);
  function syncMPFactionAlignment(rebuildIfMissing=false){
    const leader=pmFaction();
    if(!leader)return;
    if(rebuildIfMissing&&(!S.ncbV9MPLeaderFaction||S.ncbV9MPLeaderFaction!==leader)){createMPs();return;}
    if(S.ncbV9MPLeaderFaction===leader)return;
    S.ncbV9MPLeaderFaction=leader;
    (S.ncbV9MPs||[]).forEach(mp=>{
      const wasGovernment=mp.stance==='government';
      if(mp.faction===leader){mp.support=Math.max(58,Math.min(92,Number(mp.support)||50));mp.stance='government';if(!wasGovernment)mp.mood='happy';}
      else{mp.support=Math.min(42,Math.max(8,Number(mp.support)||50));mp.stance='opposition';if(wasGovernment)mp.mood='angry';}
      mp.vote=null;
    });
  }
  const persist=()=>{try{window.saveGameToStorage?.()}catch(e){console.warn('[NCB V9] Save skipped',e)}};
  const log=(msg,color='text-amber-200')=>window.addLog?.(msg,color);
  const toast=(msg,urgent=false)=>window.pushToast?.(msg,urgent);

  // -----------------------------------------------------------------------
  // A. Phòng Quốc hội 2D Pixel Art: phòng vàng sáng, khán phòng vòng cung,
  //    30 NPC có huy hiệu phe, biểu cảm, tương tác hồ sơ và bảng điện tử.
  // -----------------------------------------------------------------------
  const ROOM_W=960, ROOM_H=580;
  let roomRAF=0, roomOpen=false, selectedMP=null;
  let mpPositions=[];
  function getPositions(){
    const rows=[{n:8,r:190,start:18,end:162},{n:10,r:285,start:12,end:168},{n:12,r:380,start:9,end:171}];
    const out=[];let id=0;
    rows.forEach((row,ri)=>{
      for(let i=0;i<row.n;i++){
        const a=(row.start+(row.end-row.start)*(i/(row.n-1)))*Math.PI/180;
        out.push({id:id++,x:480+Math.cos(a)*row.r,y:160+Math.sin(a)*row.r*.52+ri*6,row:ri});
      }
    });
    return out;
  }
  mpPositions=getPositions();

  const roomCSS=document.createElement('style');
  roomCSS.textContent=`
    #ncbV9ParliamentModal{position:fixed;inset:0;z-index:16020;display:none;align-items:center;justify-content:center;padding:12px;background:rgba(20,15,8,.78);font-family:Arial,sans-serif;color:#352713}
    #ncbV9ParliamentModal.open{display:flex}
    #ncbV9ParliamentModal .ncb9-shell{width:min(1500px,98vw);height:min(96dvh,980px);overflow:auto;background:linear-gradient(180deg,#fff7df,#ead49c);border:4px solid #a97829;box-shadow:0 0 0 3px #5e431c,0 18px 55px #000b;padding:10px;display:flex;flex-direction:column;gap:8px}
    #ncbV9ParliamentModal .ncb9-head{display:flex;align-items:center;justify-content:space-between;gap:8px;border-bottom:2px solid #bb913f;padding:2px 4px 8px}
    #ncbV9ParliamentModal .ncb9-title{font:30px 'VT323',monospace;letter-spacing:.06em;color:#684410}
    #ncbV9ParliamentModal .ncb9-sub{font:12px Arial;color:#72552c}
    #ncbV9ParliamentModal .ncb9-close,#ncbV9ParliamentModal .ncb9-btn{border:2px solid #8d6424;background:linear-gradient(#fff0bd,#e4c47f);color:#4d3513;padding:8px 11px;font:20px 'VT323',monospace;cursor:pointer;min-height:38px}
    #ncbV9ParliamentModal .ncb9-main{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(270px,.8fr);gap:10px;align-items:start}
    #ncbV9ParliamentModal .ncb9-scene-wrap{background:#f9edca;border:2px solid #b78a3d;padding:5px;box-shadow:inset 0 0 0 2px #fff9e9}
    #ncbV9ParliamentCanvas{display:block;width:100%;height:auto;image-rendering:pixelated;background:#f8e8bf;touch-action:manipulation}
    #ncbV9ParliamentModal .ncb9-side{display:flex;flex-direction:column;gap:8px;min-width:0}
    #ncbV9ParliamentModal .ncb9-card{background:#fff8e7;border:2px solid #c49b53;box-shadow:inset 0 0 0 1px #fff;padding:9px;color:#4e391b}
    #ncbV9ParliamentModal .ncb9-card h3{font:23px 'VT323',monospace;color:#80571c;margin:0 0 5px}
    #ncbV9ParliamentModal .ncb9-card p{font-size:13px;line-height:1.4;margin:4px 0}
    #ncbV9ParliamentModal .ncb9-faction-row{display:grid;grid-template-columns:1fr auto;gap:4px;font-size:12px;margin:6px 0}
    #ncbV9ParliamentModal .ncb9-track{grid-column:1/-1;height:9px;display:flex;background:#ded4bb;overflow:hidden;border:1px solid #9d8458}
    #ncbV9ParliamentModal .ncb9-track span{height:100%}
    #ncbV9ParliamentModal .ncb9-answer{display:block;width:100%;text-align:left;border:1px solid #b68a40;background:#fff1c8;color:#463316;padding:8px;margin:6px 0;cursor:pointer;font-size:13px;line-height:1.35}
    #ncbV9ParliamentModal .ncb9-answer:hover{background:#f7dfa2}
    #ncbV9ParliamentModal .ncb9-answer:disabled{opacity:.45;cursor:not-allowed}
    #ncbV9ParliamentModal .ncb9-pill{display:inline-block;padding:3px 6px;border:1px solid #ad853e;background:#f8e7b8;font-size:11px;margin:2px}
    #ncbV9ParliamentModal .ncb9-legend{display:flex;gap:10px;flex-wrap:wrap;font-size:11px;color:#6e5126}
    #ncbV9ParliamentModal .ncb9-dot{display:inline-block;width:10px;height:10px;margin-right:3px;vertical-align:middle;border:1px solid #543}
    #ncbV9DecisionModal{position:fixed;inset:0;z-index:16040;display:none;align-items:center;justify-content:center;padding:12px;background:rgba(0,0,0,.76)}
    #ncbV9DecisionModal.open{display:flex}
    #ncbV9DecisionModal .ncb9-decision{width:min(600px,96vw);background:#fff5d7;border:4px solid #b98935;box-shadow:0 0 0 3px #4b3414;padding:16px;color:#402d13}
    #ncbV9DecisionModal h2{font:28px 'VT323',monospace;color:#855718;margin:0 0 8px}
    #ncbV9DecisionModal p{font:14px/1.5 Arial;margin:8px 0}
    #ncbV9DecisionModal .ncb9-actions{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:12px}
    #ncbV9DecisionModal button{border:2px solid #8d6424;background:#f4dfaa;color:#4d3513;padding:9px 12px;font:20px 'VT323',monospace;cursor:pointer}
    #ncbV9DecisionModal button.primary{background:#d9b25d}
    #ncbV6Nav{grid-template-columns:repeat(5,minmax(0,1fr))!important}
    #ncbV9ParliamentBtn.ncb9-alert{background:linear-gradient(#b91c1c,#7f1d1d)!important;color:#fff!important;border-color:#fecaca!important;animation:ncb9Pulse 1.1s steps(2,end) infinite}
    @keyframes ncb9Pulse{50%{filter:brightness(1.35);box-shadow:0 0 14px #ef4444}}
    @media(max-width:900px){#ncbV9ParliamentModal .ncb9-main{grid-template-columns:1fr}#ncbV9ParliamentModal .ncb9-shell{height:98dvh;padding:6px}#ncbV9ParliamentModal .ncb9-title{font-size:25px}}
    @media(max-width:600px){#ncbV6Nav{grid-template-columns:repeat(2,minmax(0,1fr))!important}#ncbV9ParliamentModal{padding:3px}#ncbV9ParliamentModal .ncb9-shell{width:100%;height:100dvh;border-width:2px;padding:5px}#ncbV9ParliamentModal .ncb9-head{align-items:flex-start}#ncbV9ParliamentModal .ncb9-sub{max-width:48vw}#ncbV9ParliamentModal .ncb9-close{padding:6px 8px}}
    @media(prefers-reduced-motion:reduce){#ncbV9ParliamentBtn.ncb9-alert{animation:none}}
  `;
  document.head.appendChild(roomCSS);

  function createRoomDOM(){
    if($('ncbV9ParliamentModal'))return;
    const m=document.createElement('div');m.id='ncbV9ParliamentModal';
    m.innerHTML=`<div class="ncb9-shell" role="dialog" aria-modal="true" aria-label="Phòng Quốc hội">
      <div class="ncb9-head"><div><div class="ncb9-title">QUỐC HỘI</div><div class="ncb9-sub" id="ncbV9RoomSub">30 NGHỊ SĨ · PHÒNG HỌP TOÀN THỂ</div></div><button class="ncb9-close" id="ncbV9RoomClose" type="button">ĐÓNG PHÒNG HỌP ✕</button></div>
      <div class="ncb9-main"><div class="ncb9-scene-wrap"><canvas id="ncbV9ParliamentCanvas" width="960" height="580"></canvas><div class="ncb9-legend"><span><i class="ncb9-dot" style="background:#d84a4a"></i>Thuận: đồng ý bất tín nhiệm</span><span><i class="ncb9-dot" style="background:#259b68"></i>Chống: phản đối bất tín nhiệm</span><span><i class="ncb9-dot" style="background:#c9b98f"></i>Chưa bỏ phiếu</span></div></div>
        <div class="ncb9-side"><section class="ncb9-card" id="ncbV9BoardHTML"></section><section class="ncb9-card" id="ncbV9MPInfo"><h3>THÔNG TIN NGHỊ SĨ</h3><p>Chọn một nghị sĩ trong phòng họp để xem hồ sơ, phe phái, tính cách và lập trường.</p></section><section class="ncb9-card" id="ncbV9HearingPanel"></section></div></div>
    </div>`;
    document.body.appendChild(m);
    m.addEventListener('click',e=>{if(e.target===m)closeParliamentRoom()});
    $('ncbV9RoomClose').addEventListener('click',closeParliamentRoom);
    $('ncbV9ParliamentCanvas').addEventListener('click',onRoomCanvasClick);
    $('ncbV9HearingPanel').addEventListener('click',e=>{
      const b=e.target.closest('[data-ncb9-answer]');if(b){answerPMQuestion(Number(b.dataset.ncb9Answer));return;}
      const close=e.target.closest('[data-ncb9-finish]');if(close){closeParliamentRoom();return;}
      const again=e.target.closest('[data-ncb9-reopen]');if(again){presentHearingPanel();return;}
    });
  }

  function drawPixelPerson(c,x,y,mp,scale=1,seatIndex=0){
    const f=FACTIONS[mp.faction]||FACTIONS.economy;
    const mood=mp.mood||'neutral';
    const px=Math.round(x),py=Math.round(y),s=scale;
    // Ghế/bàn gỗ theo phối cảnh.
    c.fillStyle='#8a5a26';c.fillRect(px-17*s,py+13*s,34*s,8*s);
    c.fillStyle='#c18a3c';c.fillRect(px-18*s,py+11*s,36*s,4*s);
    c.fillStyle='#6a451e';c.fillRect(px-14*s,py+20*s,4*s,9*s);c.fillRect(px+10*s,py+20*s,4*s,9*s);
    // Thân và vai.
    c.fillStyle=f.dark;c.fillRect(px-10*s,py+2*s,20*s,15*s);
    c.fillStyle=f.color;c.fillRect(px-8*s,py+1*s,16*s,11*s);
    c.fillStyle='#f7e6bb';c.fillRect(px-2*s,py+2*s,4*s,7*s);
    c.fillStyle='#8b2f2f';c.fillRect(px-1*s,py+5*s,2*s,7*s);
    // Đầu, tóc và tai.
    c.fillStyle='#eac49a';c.fillRect(px-6*s,py-12*s,12*s,14*s);
    c.fillStyle='#4b3020';c.fillRect(px-7*s,py-14*s,14*s,5*s);c.fillRect(px-7*s,py-10*s,2*s,5*s);
    c.fillStyle='#4b3020';c.fillRect(px-4*s,py-7*s,2*s,1*s);c.fillRect(px+2*s,py-7*s,2*s,1*s);
    c.fillStyle='#2b2117';
    if(mood==='happy') {c.fillRect(px-3*s,py-3*s,2*s,1*s);c.fillRect(px+1*s,py-3*s,2*s,1*s);c.fillRect(px-2*s,py-1*s,4*s,1*s);}
    else if(mood==='angry') {c.fillRect(px-4*s,py-8*s,4*s,2*s);c.fillRect(px+1*s,py-6*s,4*s,2*s);c.fillRect(px-2*s,py+0*s,4*s,1*s);}
    else if(mood==='fear') {c.fillRect(px-3*s,py-7*s,2*s,2*s);c.fillRect(px+1*s,py-7*s,2*s,2*s);c.fillStyle='#60a5fa';c.fillRect(px+6*s,py-4*s,2*s,4*s);}
    else {c.fillRect(px-3*s,py-6*s,2*s,2*s);c.fillRect(px+1*s,py-6*s,2*s,2*s);c.fillRect(px-1*s,py+0*s,2*s,1*s);}
    // Huy hiệu phe hiển thị bên ngoài ghế.
    c.fillStyle=f.dark;c.fillRect(px-23*s,py-13*s,6*s,6*s);c.fillStyle=f.color;c.fillRect(px-22*s,py-12*s,4*s,4*s);
    // Đèn biểu quyết: đỏ = thuận, xanh = chống.
    c.fillStyle=mp.vote==='yes'?'#dc4444':mp.vote==='no'?'#25a66b':'#c9b98f';
    c.fillRect(px+17*s,py-14*s,6*s,6*s);c.fillStyle='#fff';c.fillRect(px+19*s,py-12*s,2*s,2*s);
    if(mp.selected){c.strokeStyle='#ffe16b';c.lineWidth=2;c.strokeRect(px-22*s,py-17*s,46*s,49*s);}
  }

  function voteTotals(){
    const mps=Array.isArray(S.ncbV9MPs)?S.ncbV9MPs:[];
    const totals={yes:0,no:0,pending:0,all:mps.length,factions:{}};
    FACTION_KEYS.forEach(k=>totals.factions[k]={all:0,yes:0,no:0,pending:0,government:0,opposition:0});
    mps.forEach(mp=>{
      const f=totals.factions[mp.faction]||totals.factions.economy;f.all++;
      if(mp.stance==='government')f.government++;else f.opposition++;
      if(mp.vote==='yes'){totals.yes++;f.yes++;}else if(mp.vote==='no'){totals.no++;f.no++;}else{totals.pending++;f.pending++;}
    });
    return totals;
  }
  function updateBoardHTML(){
    const box=$('ncbV9BoardHTML');if(!box)return;
    const t=voteTotals(),h=S.ncbV9PMHearing,active=h&&h.status==='active';
    const cast=t.yes+t.no,percent=n=>cast?Math.round(n/cast*100):0;
    const resultLabel=active?(h.stage==='voting'?'ĐANG TIẾN HÀNH BỎ PHIẾU':`ĐANG GIẢI TRÌNH · CÂU ${h.index+1}/5`):h?.status==='survived'?'THỦ TƯỚNG VƯỢT QUA BỎ PHIẾU':h?.status==='failed'?'NGHỊ QUYẾT BẤT TÍN NHIỆM ĐƯỢC THÔNG QUA':'CHƯA CÓ CUỘC BỎ PHIẾU';
    const factionRows=FACTION_KEYS.map(k=>{
      const f=t.factions[k],color=FACTIONS[k].color;
      return `<div class="ncb9-faction-row"><b><span style="display:inline-block;width:9px;height:9px;background:${color};margin-right:5px"></span>${FACTIONS[k].name}</b><span>${f.all} nghị sĩ</span><div class="ncb9-track"><span style="width:${f.all?f.yes/f.all*100:0}%;background:#d84a4a"></span><span style="width:${f.all?f.no/f.all*100:0}%;background:#259b68"></span><span style="flex:1;background:#d8c8a2"></span></div><span style="grid-column:1/-1;color:#73572e">Thuận ${f.yes} · Chống ${f.no} · Chưa bỏ ${f.pending} · Ủng hộ Chính phủ ${f.government}</span></div>`;
    }).join('');
    box.innerHTML=`<h3>BẢNG ĐIỆN TỬ BIỂU QUYẾT</h3><p><b>${resultLabel}</b></p><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:5px;text-align:center"><div style="background:#f5d5d1;padding:7px;border:1px solid #d16b65"><b style="font-size:20px;color:#a52828">${t.yes}</b><br><small>THUẬN ${percent(t.yes)}%</small></div><div style="background:#d7efdf;padding:7px;border:1px solid #4a9e6b"><b style="font-size:20px;color:#17633c">${t.no}</b><br><small>CHỐNG ${percent(t.no)}%</small></div><div style="background:#eee5cf;padding:7px;border:1px solid #bba67b"><b style="font-size:20px">${t.pending}</b><br><small>CHƯA BỎ</small></div></div><p>Toàn thể: <b>${t.all} nghị sĩ</b> · Đã bỏ ${cast}/${t.all}. Tỷ lệ Thuận/Chống tính trên số phiếu đã bỏ; thanh theo phe thể hiện tỷ lệ trên tổng số ghế của phe.</p><p>Thuận = đồng ý bất tín nhiệm; Chống = phản đối.</p><div style="height:12px;display:flex;border:1px solid #8f7141;background:#ded4bb;margin:7px 0"><span style="width:${percent(t.yes)}%;background:#d84a4a"></span><span style="width:${percent(t.no)}%;background:#259b68"></span></div><h3>TƯƠNG QUAN TỪNG PHE</h3>${factionRows}`;
  }

  function drawParliamentScene(){
    const c=$('ncbV9ParliamentCanvas')?.getContext('2d');if(!c)return;
    const W=ROOM_W,H=ROOM_H,time=Date.now()/1000;
    c.clearRect(0,0,W,H);c.imageSmoothingEnabled=false;
    const wall=c.createLinearGradient(0,0,0,220);wall.addColorStop(0,'#fff7df');wall.addColorStop(1,'#ead39b');c.fillStyle=wall;c.fillRect(0,0,W,230);
    c.fillStyle='rgba(181,137,53,.10)';for(let x=20;x<W;x+=38)c.fillRect(x,0,3,225);
    // Cửa sổ ban ngày và cột vàng sáng.
    [[35,45,105,120],[820,45,105,120]].forEach(([x,y,w,h])=>{c.fillStyle='#b37d31';c.fillRect(x-5,y-5,w+10,h+10);c.fillStyle='#b9e4ed';c.fillRect(x,y,w,h);c.fillStyle='#e7f8ff';c.fillRect(x+10,y+14,w-20,13);c.fillStyle='#9bd6a2';c.fillRect(x,y+h-23,w,23);c.fillStyle='#fff';c.fillRect(x+25,y+28,23,5);c.fillRect(x+58,y+58,26,5);});
    c.fillStyle='#bd8c3c';c.fillRect(0,215,W,9);c.fillStyle='#f9e8be';c.fillRect(0,224,W,12);
    // Bảng điện tử chính giữa.
    c.fillStyle='#8d6428';c.fillRect(300,24,360,116);c.fillStyle='#d5ad60';c.fillRect(306,30,348,104);c.fillStyle='#1a2a2c';c.fillRect(314,38,332,88);
    c.fillStyle='#f7dc91';c.font='bold 23px monospace';c.textAlign='center';c.fillText('QUỐC HỘI',480,65);
    const t=voteTotals(),cast=t.yes+t.no,yp=cast?Math.round(t.yes/cast*100):0,np=cast?Math.round(t.no/cast*100):0;c.fillStyle='#ff7777';c.font='bold 19px monospace';c.fillText(`THUẬN ${t.yes} · ${yp}%`,405,101);c.fillStyle='#69e6a4';c.fillText(`CHỐNG ${t.no} · ${np}%`,555,101);
    c.fillStyle='#f5e6bd';c.font='12px monospace';c.fillText(`30 NGHỊ SĨ · CHƯA BỎ ${t.pending}`,480,119);
    // Sàn và các bậc vòng cung phân tầng.
    c.fillStyle='#e8d19b';c.fillRect(0,235,W,345);
    const arcs=[{r:210,y:215,h:48},{r:310,y:290,h:50},{r:410,y:375,h:58}];
    arcs.forEach((a,i)=>{c.fillStyle=i%2?'#d7b66f':'#e0c27f';c.beginPath();c.ellipse(480,a.y+35,a.r+45,a.h,0,0,Math.PI*2);c.fill();c.strokeStyle='#a77a30';c.lineWidth=3;c.stroke();});
    c.fillStyle='#b78a43';c.fillRect(0,535,W,45);c.fillStyle='#eddaa9';c.fillRect(0,535,W,7);
    // Bàn/bục Thủ tướng ở tiền cảnh.
    c.fillStyle='#8d5a25';c.fillRect(345,494,270,49);c.fillStyle='#c79345';c.fillRect(337,486,286,14);c.fillStyle='#f7e8c3';c.fillRect(448,493,64,8);c.fillStyle='#70471e';c.fillRect(470,502,20,28);
    c.fillStyle='#6c461d';c.font='bold 13px monospace';c.textAlign='center';c.fillText('VỊ TRÍ THỦ TƯỚNG',480,570);

    const mps=S.ncbV9MPs||[];
    mps.forEach((mp,i)=>{
      const p=mpPositions[i];if(!p)return;
      const scale=p.row===0?1.12:p.row===1?1.0:.9;
      const bob=mp.mood==='fear'?Math.sin(time*11+i)*1.4:mp.mood==='angry'?Math.sin(time*7+i)*.7:0;
      const activeMp=Object.assign({},mp,{selected:mp.id===selectedMP});
      // bàn cá nhân theo màu gỗ, rồi vẽ NPC.
      c.fillStyle='#8f632c';c.fillRect(p.x-23,p.y+28+bob,46,12);c.fillStyle='#d5a85d';c.fillRect(p.x-24,p.y+25+bob,48,5);c.fillStyle='#6f4a22';c.fillRect(p.x-18,p.y+39,5,9);c.fillRect(p.x+13,p.y+39,5,9);
      drawPixelPerson(c,p.x,p.y+bob,activeMp,scale,i);
      if(mp.id===selectedMP){c.strokeStyle='#f8d44e';c.lineWidth=3;c.strokeRect(p.x-26,p.y-19,52,64);}
    });
    c.fillStyle='#6d4a1b';c.font='11px monospace';c.textAlign='left';c.fillText('PHE PHÁI ĐƯỢC NHẬN DIỆN QUA HUY HIỆU MÀU BÊN CẠNH TỪNG NGHỊ SĨ',18,18);
  }

  function renderMPInfo(mp){
    const box=$('ncbV9MPInfo');if(!box)return;
    if(!mp){box.innerHTML='<h3>THÔNG TIN NGHỊ SĨ</h3><p>Chọn một nghị sĩ trong phòng họp để xem hồ sơ, phe phái, tính cách và lập trường.</p>';return;}
    const f=FACTIONS[mp.faction]||FACTIONS.economy;
    const stance=mp.stance==='government'?'ỦNG HỘ THỦ TƯỚNG':'ĐỐI LẬP THỦ TƯỚNG';
    const mood=({happy:'Đồng tình / vui vẻ',neutral:'Bình thường / cân nhắc',angry:'Bất mãn / phản đối',fear:'Lo lắng'})[mp.mood]||'Bình thường';
    const vote=mp.vote==='yes'?'Thuận – đồng ý bất tín nhiệm':mp.vote==='no'?'Chống – phản đối bất tín nhiệm':'Chưa bỏ phiếu';
    box.innerHTML=`<h3>HỒ SƠ NGHỊ SĨ</h3><p style="font-size:17px"><b>${esc(mp.name)}</b></p><p><span class="ncb9-pill" style="background:${f.color};color:#fff;border-color:${f.dark}">${f.name.toUpperCase()}</span></p><p><b>Tính cách:</b> ${esc(mp.personality)}<br><b>Chuyên môn:</b> ${esc(mp.expertise)}<br><b>Lập trường:</b> ${stance}<br><b>Mức ủng hộ Chính phủ:</b> ${Math.round(mp.support)}%<br><b>Cảm xúc:</b> ${mood}<br><b>Biểu quyết:</b> ${vote}</p>`;
  }
  function onRoomCanvasClick(e){
    const c=$('ncbV9ParliamentCanvas'),r=c.getBoundingClientRect();
    const x=(e.clientX-r.left)*ROOM_W/r.width,y=(e.clientY-r.top)*ROOM_H/r.height;
    let best=null,dist=Infinity;
    mpPositions.forEach((p,i)=>{const d=Math.hypot(x-p.x,y-p.y);if(d<dist){dist=d;best=i;}});
    if(best!==null&&dist<42){selectedMP=best;(S.ncbV9MPs||[]).forEach(m=>m.selected=m.id===best);renderMPInfo(S.ncbV9MPs[best]);drawParliamentScene();}
  }

  function questionBank(reason){
    const intro=`Trước Quốc hội, Thủ tướng được yêu cầu giải trình về: ${reason}.`;
    return [
      {prompt:intro+' Thủ tướng xác định trách nhiệm của Chính phủ như thế nào?',options:[
        {label:'Nhận trách nhiệm, công bố số liệu và làm rõ phần trách nhiệm của Chính phủ.',score:2},
        {label:'Thừa nhận hạn chế, đề nghị Quốc hội giám sát kế hoạch khắc phục.',score:1},
        {label:'Chờ kết luận của cơ quan chuyên môn rồi mới đưa ra đánh giá.',score:0},
        {label:'Cho rằng vấn đề chủ yếu do cấp dưới và không thuộc trách nhiệm của mình.',score:-2}]},
      {prompt:'Căn cứ nào chứng minh quyết định điều hành của Chính phủ là có cơ sở?',options:[
        {label:'Công khai hồ sơ, số liệu và căn cứ đã sử dụng khi ra quyết định.',score:2},
        {label:'Cung cấp một phần tài liệu và cam kết bổ sung trong thời hạn cụ thể.',score:1},
        {label:'Đề nghị Quốc hội tin tưởng vào đánh giá tổng thể của Chính phủ.',score:0},
        {label:'Từ chối cung cấp tài liệu với lý do không cần thiết phải giải trình.',score:-2}]},
      {prompt:'Trước những tác động bất lợi đến người dân, Chính phủ sẽ xử lý ra sao?',options:[
        {label:'Đưa ra biện pháp khắc phục, thời hạn và đầu mối chịu trách nhiệm rõ ràng.',score:2},
        {label:'Điều chỉnh một phần chính sách và đánh giá lại sau một kỳ.',score:1},
        {label:'Tiếp tục theo dõi, chưa cam kết thời điểm xử lý.',score:0},
        {label:'Giữ nguyên quyết định, không xem xét các ý kiến phản đối.',score:-2}]},
      {prompt:'Quốc hội yêu cầu Thủ tướng chịu trách nhiệm về tiến độ và nguồn lực thực hiện. Cách trả lời nào được lựa chọn?',options:[
        {label:'Công bố mốc tiến độ, nguồn lực và cơ chế báo cáo định kỳ.',score:2},
        {label:'Cam kết rà soát và trình phương án điều chỉnh trong thời hạn xác định.',score:1},
        {label:'Giao các Bộ tự xử lý, Chính phủ sẽ tổng hợp sau.',score:0},
        {label:'Không đưa ra cam kết vì cho rằng tình hình còn nhiều biến động.',score:-2}]},
      {prompt:'Thủ tướng sẽ chịu trách nhiệm thế nào nếu các cam kết trước Quốc hội không được thực hiện?',options:[
        {label:'Chấp nhận cơ chế giám sát, báo cáo kết quả và chịu trách nhiệm cá nhân.',score:2},
        {label:'Đề nghị đánh giá kết quả theo từng giai đoạn và điều chỉnh khi cần.',score:1},
        {label:'Chỉ cam kết về định hướng, không cam kết kết quả cụ thể.',score:0},
        {label:'Không chấp nhận việc Quốc hội tiếp tục giám sát cam kết của Chính phủ.',score:-2}]}
    ];
  }
  function presentHearingPanel(){
    const panel=$('ncbV9HearingPanel');if(!panel)return;
    const h=S.ncbV9PMHearing;
    if(!h){panel.innerHTML='<h3>HOẠT ĐỘNG QUỐC HỘI</h3><p>Hiện không có phiên điều trần Thủ tướng. Người chơi có thể xem hồ sơ và lập trường của 30 nghị sĩ tại phòng họp.</p>';return;}
    if(h.status==='active'&&h.stage==='questions'){
      const q=h.questions[h.index];
      panel.innerHTML=`<h3>PHIÊN ĐIỀU TRẦN THỦ TƯỚNG</h3><p><b>Vấn đề:</b> ${esc(h.reason)}</p><p><b>Câu ${h.index+1}/5.</b> ${esc(q.prompt)}</p><p>Chọn cách giải trình. Câu trả lời có thể làm tối đa 3 nghị sĩ thay đổi lập trường.</p>${q.options.map((o,i)=>`<button class="ncb9-answer" type="button" data-ncb9-answer="${i}">${i+1}. ${esc(o.label)}</button>`).join('')}`;
    }else if(h.status==='active'&&h.stage==='voting'){
      const t=voteTotals();panel.innerHTML=`<h3>QUỐC HỘI ĐANG BỎ PHIẾU</h3><p>Phiên giải trình đã kết thúc. 30 nghị sĩ đang biểu quyết bất tín nhiệm Thủ tướng.</p><p>Đã bỏ phiếu: <b>${t.yes+t.no}/30</b> · Thuận: <b>${t.yes}</b> · Chống: <b>${t.no}</b>.</p><p>Thuận = đồng ý bất tín nhiệm. Chống = phản đối bất tín nhiệm.</p>`;
    }else{
      const result=h.status==='survived'?'Thủ tướng giữ được tín nhiệm của Quốc hội.':'Nghị quyết bất tín nhiệm được thông qua.';
      panel.innerHTML=`<h3>KẾT QUẢ PHIÊN ĐIỀU TRẦN</h3><p><b>${result}</b></p><p>${esc(h.resultText||'')}</p><p>Thuận ${h.yesVotes||0}/30 · Chống ${h.noVotes||0}/30.</p><button class="ncb9-btn" type="button" data-ncb9-finish>ĐÓNG PHIÊN</button>`;
    }
    updateBoardHTML();
  }
  function openParliamentRoom(){
    createRoomDOM();
    const m=$('ncbV9ParliamentModal');m.classList.add('open');roomOpen=true;
    $('ncbV9RoomSub').textContent=`TUẦN ${week()} · 30 NGHỊ SĨ · PHÒNG HỌP TOÀN THỂ`;
    drawParliamentScene();renderMPInfo(selectedMP!==null?S.ncbV9MPs[selectedMP]:null);presentHearingPanel();
    cancelAnimationFrame(roomRAF);
    const loop=()=>{if(!roomOpen)return;drawParliamentScene();roomRAF=requestAnimationFrame(loop)};
    roomRAF=requestAnimationFrame(loop);
  }
  function closeParliamentRoom(){roomOpen=false;cancelAnimationFrame(roomRAF);$('ncbV9ParliamentModal')?.classList.remove('open');}

  // -----------------------------------------------------------------------
  // B. Điều trần Bộ trưởng: chỉ vắng mặt, không có tương tác điều trần của người chơi.
  // -----------------------------------------------------------------------
  function isMinisterAway(m){const h=S.ncbV9ActiveMinisterHearing;return !!(h&&h.status==='active'&&Number(h.week)===week()&&m&&Number(m.id)===Number(h.ministerId));}
  function drawEmptySeat(m,W,H){
    const c=canvas.getContext('2d');const x=m.nx*W,y=m.ny*H,scale=Math.max(.8,Math.min(1.2,Math.min(W/760,H/460)));
    c.save();c.translate(x,y);c.scale(scale,scale);
    c.fillStyle='rgba(0,0,0,.22)';c.fillRect(-17,10,34,6);c.fillStyle='#8b5a2b';c.fillRect(-15,1,30,15);c.fillStyle='#bd8742';c.fillRect(-13,-2,26,4);c.fillStyle='#6c421d';c.fillRect(-12,15,4,12);c.fillRect(8,15,4,12);
    c.fillStyle='#fff8df';c.strokeStyle='#9a702d';c.lineWidth=1.5;c.fillRect(-15,-25,30,18);c.strokeRect(-15,-25,30,18);c.fillStyle='#9b2c2c';c.font='bold 6px Arial';c.textAlign='center';c.fillText('ĐIỀU TRẦN',0,-17);c.fillStyle='#785a2a';c.fillRect(-9,-12,18,1);c.fillRect(-7,-9,14,1);
    c.restore();
  }
  const oldDrawMinister=window.drawMinister;
  if(typeof oldDrawMinister==='function'&&!oldDrawMinister.__ncbV9Away){
    const wrap=function(m,W,H){if(isMinisterAway(m)){drawEmptySeat(m,W,H);return;}return oldDrawMinister.apply(this,arguments)};
    wrap.__ncbV9Away=true;window.drawMinister=wrap;
  }
  function showAbsenceLetter(m){
    createDecisionDOM();
    const modal=$('ncbV9DecisionModal');
    $('ncbV9DecisionContent').innerHTML=`<div style="text-align:center;font-weight:bold;letter-spacing:.08em">BỘ ${esc(String(m.role||'').toLocaleUpperCase('vi'))}</div><h2 style="text-align:center;margin-top:8px">GIẤY ĐỀ NGHỊ VẮNG MẶT</h2><hr style="border:0;border-top:1px solid #b78a43;margin:10px 0"><p><b>Kính gửi: Thủ tướng Chính phủ</b></p><p>Bộ ${esc(m.role)} kính báo cáo và đề nghị Thủ tướng cho phép đồng chí <b>${esc(m.name)}</b>, Bộ trưởng Bộ ${esc(m.role)}, được vắng mặt tại phiên họp Nội các tuần này để tham dự phiên điều trần theo yêu cầu triệu tập của Quốc hội.</p><p>Bộ ${esc(m.role)} kính đề nghị Thủ tướng xem xét, chấp thuận.</p><p style="text-align:right;margin-top:24px"><b>BỘ TRƯỞNG BỘ ${esc(String(m.role||'').toLocaleUpperCase('vi'))}</b></p>`;
    $('ncbV9DecisionActions').innerHTML='<button type="button" class="primary" id="ncbV9LetterClose">ĐÃ RÕ</button>';
    $('ncbV9LetterClose').onclick=()=>modal.classList.remove('open');
    modal.classList.add('open');
  }
  function ministerAwayClick(e){
    const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*(canvas.width/r.width),y=(e.clientY-r.top)*(canvas.height/r.height);
    for(const m of (S.ministers||[]))if(isMinisterAway(m)&&Math.hypot(x-m.nx*canvas.width,y-m.ny*canvas.height)<38){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();showAbsenceLetter(m);return;}
  }
  canvas.addEventListener('click',ministerAwayClick,true);
  canvas.addEventListener('touchstart',e=>{const t=e.touches?.[0];if(t)ministerAwayClick({clientX:t.clientX,clientY:t.clientY,preventDefault:()=>e.preventDefault(),stopPropagation:()=>e.stopPropagation(),stopImmediatePropagation:()=>e.stopImmediatePropagation()})},{capture:true,passive:false});

  function roleOfMinister(id){const m=(S.ministers||[]).find(x=>x&&Number(x.id)===Number(id));return m?.role||'';}
  function addV8Absence(role){
    if(!role)return;
    if(Number(S.ncbV8AbsentWeek)!==week()){S.ncbV8AbsentRoles=[];S.ncbV8AbsentRole=null;}
    S.ncbV8AbsentWeek=week();S.ncbV8AbsentRoles=Array.isArray(S.ncbV8AbsentRoles)?S.ncbV8AbsentRoles:[];
    if(!S.ncbV8AbsentRoles.includes(role))S.ncbV8AbsentRoles.push(role);
    if(!S.ncbV8AbsentRole)S.ncbV8AbsentRole=role;
  }
  function activatePendingMinisterHearing(){
    const p=S.ncbV9PendingMinisterHearing;
    if(!p||Number(p.week)>week())return;
    const m=(S.ministers||[]).find(x=>x&&Number(x.id)===Number(p.ministerId));
    S.ncbV9PendingMinisterHearing=null;
    if(!m||m.vacant||m.dismissed||m.arrested||m.sealed)return;
    S.ncbV9ActiveMinisterHearing={ministerId:m.id,week:week(),policy:p.policy,status:'active',summonedAtWeek:Number(p.createdWeek)||week()-1};
    S.ncbV9LastMinisterHearingWeek=week();addV8Absence(m.role);
    log(`🏛️ <strong>QUỐC HỘI TRIỆU TẬP ĐIỀU TRẦN:</strong> Bộ trưởng ${m.name} – Bộ ${m.role} vắng mặt tại phiên họp Nội các tuần này để tham dự điều trần.`,'text-amber-300 font-bold');
    toast(`Quốc hội triệu tập Bộ trưởng ${m.name} tham dự phiên điều trần.`,true);
    persist();
  }

  // -----------------------------------------------------------------------
  // C. Yêu cầu miễn nhiệm Bộ trưởng sau khi giải trình thất bại.
  // -----------------------------------------------------------------------
  function createDecisionDOM(){
    if($('ncbV9DecisionModal'))return;
    const d=document.createElement('div');d.id='ncbV9DecisionModal';d.innerHTML='<div class="ncb9-decision" role="dialog" aria-modal="true"><div id="ncbV9DecisionContent"></div><div class="ncb9-actions" id="ncbV9DecisionActions"></div></div>';
    document.body.appendChild(d);
    d.addEventListener('click',e=>{if(e.target===d)d.classList.remove('open')});
  }
  function budgetReductionRate(){const t=clamp(S.tension);return t>=80?12:t>=60?8:t>=40?5:t>=20?3:0;}
  function showDismissalRequest(){
    const req=S.ncbV9DismissalRequest;if(!req||req.status==='accepted'||Number(req.lastRefusedWeek)===week())return;
    const m=(S.ministers||[]).find(x=>x&&Number(x.id)===Number(req.ministerId));if(!m){S.ncbV9DismissalRequest=null;return;}
    createDecisionDOM();req.lastPromptWeek=week();
    $('ncbV9DecisionContent').innerHTML=`<div style="text-align:center;font-weight:bold;letter-spacing:.08em">QUỐC HỘI</div><h2 style="text-align:center">YÊU CẦU XEM XÉT MIỄN NHIỆM BỘ TRƯỞNG</h2><hr style="border:0;border-top:1px solid #b78a43;margin:10px 0"><p>Quốc hội thông báo phần giải trình của <b>${esc(m.name)}</b>, Bộ trưởng Bộ ${esc(m.role)}, không đạt yêu cầu. Quốc hội tiếp tục đề nghị Thủ tướng xem xét miễn nhiệm Bộ trưởng do không còn đủ tín nhiệm.</p><p>Đây là yêu cầu được nhắc lại trong tuần ${week()}. Thủ tướng có toàn quyền chấp thuận hoặc không chấp thuận.</p><p><b>Căng thẳng Quốc hội hiện tại:</b> ${Math.round(S.tension)}%<br><b>Mức giảm ngân sách nếu không chấp thuận:</b> ${budgetReductionRate()}% ngân sách hiện có trong tuần này.</p>`;
    $('ncbV9DecisionActions').innerHTML='<button type="button" id="ncbV9RejectDismissal">KHÔNG CHẤP THUẬN</button><button type="button" class="primary" id="ncbV9AcceptDismissal">CHẤP THUẬN MIỄN NHIỆM</button>';
    $('ncbV9RejectDismissal').onclick=rejectDismissal;
    $('ncbV9AcceptDismissal').onclick=acceptDismissal;
    $('ncbV9DecisionModal').classList.add('open');
  }
  function rejectDismissal(){
    const req=S.ncbV9DismissalRequest;if(!req)return;
    const delta=Math.min(randInt(1,19),Math.max(0,19-(Number(S.ncbV9TensionIncreaseWeek)===week()?Number(S.ncbV9TensionIncreaseThisWeek)||0:0)));
    if(Number(S.ncbV9TensionIncreaseWeek)!==week()){S.ncbV9TensionIncreaseWeek=week();S.ncbV9TensionIncreaseThisWeek=0;}
    S.ncbV9TensionIncreaseThisWeek=(Number(S.ncbV9TensionIncreaseThisWeek)||0)+delta;
    S.tension=clamp(Number(S.tension)+delta);
    const rate=budgetReductionRate(),before=Math.max(0,Number(S.budget)||0),lost=before*rate/100;
    S.budget=Math.max(0,Math.round((before-lost)*100)/100);
    req.lastRefusedWeek=week();$('ncbV9DecisionModal')?.classList.remove('open');
    log(`⚠️ <strong>THỦ TƯỚNG KHÔNG CHẤP THUẬN MIỄN NHIỆM:</strong> Căng thẳng Quốc hội tăng ${delta} điểm; ngân sách giảm ${rate}% (${lost.toFixed(2)} đơn vị). Yêu cầu miễn nhiệm tiếp tục được duy trì.`,'text-rose-300 font-bold');
    toast(`Quốc hội gia tăng sức ép. Căng thẳng +${delta}; ngân sách -${rate}%.`,true);
    window.updateUI?.();persist();
  }
  function acceptDismissal(){
    const req=S.ncbV9DismissalRequest;if(!req)return;
    const m=(S.ministers||[]).find(x=>x&&Number(x.id)===Number(req.ministerId));
    $('ncbV9DecisionModal')?.classList.remove('open');
    S.ncbV9DismissalRequest=null;
    if(m&&!m.vacant&&!m.dismissed&&!m.arrested){
      // Dùng quy trình ghế trống/bổ nhiệm sẵn có; không áp dụng phạt ngân sách, quyền lực hay dư luận.
      window.finishDismissal?.(m);
      log(`🏛️ <strong>CHẤP THUẬN YÊU CẦU QUỐC HỘI:</strong> Bộ trưởng ${m.name} – Bộ ${m.role} được miễn nhiệm sau khi giải trình không đạt yêu cầu.`,'text-emerald-300 font-bold');
    }
    window.updateUI?.();persist();
  }

  // -----------------------------------------------------------------------
  // D. Điều trần Thủ tướng và bỏ phiếu bất tín nhiệm riêng của 30 nghị sĩ.
  // -----------------------------------------------------------------------
  function applyAnswerToMPs(score){
    const mps=S.ncbV9MPs||[];
    if(!score){
      const n=randInt(0,2),targets=shuffle(mps).slice(0,n);
      targets.forEach(mp=>{const d=randInt(-7,7);mp.support=clamp(mp.support+d);mp.lastShift=d;mp.stance=mp.support>=50?'government':'opposition';mp.mood=d>1?'happy':d< -1?'angry':'neutral';});
      return targets;
    }
    const pool=mps.filter(mp=>score>0?mp.stance==='opposition':mp.stance==='government');
    const targets=shuffle(pool).slice(0,Math.min(pool.length,randInt(0,3)));
    targets.forEach(mp=>{
      const amount=randInt(9,24)+(Math.abs(score)===2?randInt(2,6):0);
      const before=mp.support;
      mp.support=score>0?Math.max(51,Math.min(91,50+amount)):Math.min(49,Math.max(9,50-amount));
      mp.lastShift=mp.support-before;
      mp.stance=mp.support>=50?'government':'opposition';
      mp.mood=score>0?'happy':'angry';
    });
    return targets;
  }
  function answerPMQuestion(optionIndex){
    const h=S.ncbV9PMHearing;if(!h||h.status!=='active'||h.stage!=='questions')return;
    const q=h.questions[h.index],option=q?.options?.[optionIndex];if(!option)return;
    const changed=applyAnswerToMPs(Number(option.score)||0);
    h.score=(Number(h.score)||0)+(Number(option.score)||0);
    h.answers.push({question:q.prompt,answer:option.label,score:option.score,changed:changed.map(m=>m.id)});
    const names=changed.map(m=>m.name).join(', ');
    if(changed.length)log(`🏛️ <strong>PHẢN ỨNG NGHỊ SĨ:</strong> ${option.score>0?'Câu trả lời được đánh giá tích cực':option.score<0?'Câu trả lời làm suy giảm tín nhiệm':'Một số nghị sĩ cân nhắc lại lập trường'}. Biến động: ${names}.`,'text-sky-300');
    h.index++;
    if(h.index>=h.questions.length){h.stage='voting';startMPVote();}
    else {presentHearingPanel();drawParliamentScene();renderMPInfo(selectedMP!==null?S.ncbV9MPs[selectedMP]:null);persist();}
  }
  function startMPVote(){
    const h=S.ncbV9PMHearing;if(!h||h.status!=='active')return;
    h.stage='voting';h.voteIndex=0;h.yesVotes=0;h.noVotes=0;
    (S.ncbV9MPs||[]).forEach(mp=>mp.vote=null);
    presentHearingPanel();drawParliamentScene();
    const step=()=>{
      const mps=S.ncbV9MPs||[];
      if(!roomOpen){/* Bỏ phiếu vẫn chạy; bảng cập nhật khi người chơi mở lại phòng họp. */}
      if(h.voteIndex>=mps.length){finishMPVote();return;}
      const mp=mps[h.voteIndex];
      const baseBias=PERSONALITY_BIAS[mp.personality]||0;
      const bias=mp.stance==='opposition'?Math.abs(baseBias):-Math.abs(baseBias);
      const yesChance=clamp(100-Number(mp.support)+bias,3,97);
      mp.vote=Math.random()*100<yesChance?'yes':'no';
      if(mp.vote==='yes')h.yesVotes++;else h.noVotes++;
      h.voteIndex++;
      updateBoardHTML();if(roomOpen)drawParliamentScene();presentHearingPanel();
      setTimeout(step,110);
    };
    setTimeout(step,200);
  }
  function applyPMConsequences(h,survived){
    if(survived){
      const p=randInt(1,5),t=randInt(2,6),power=randInt(2,5);
      S.publicSupport=clamp(S.publicSupport+p);S.tension=clamp(S.tension-t);S.power=Math.max(0,Number(S.power||0)+power);
      const rep=clamp(Number(S.ncbGovernmentReputation??S.ncbV51Reputation??100)+randInt(2,5));S.ncbGovernmentReputation=rep;S.ncbV51Reputation=rep;
      h.resultText=`Thủ tướng nhận được ${h.noVotes}/30 phiếu chống bất tín nhiệm, đạt ít nhất 50%. Dư luận +${p}, căng thẳng -${t}, quyền lực +${power}.`;
      return;
    }
    const supportRate=h.noVotes/30;
    const severity=supportRate>=.34?'mild':supportRate>=.20?'medium':'severe';
    const ranges=severity==='mild'?{budget:[4,8],power:[4,8],tension:[5,10],public:[2,6],rep:[4,8]}
      :severity==='medium'?{budget:[8,14],power:[9,16],tension:[10,17],public:[5,11],rep:[9,15]}
      :{budget:[14,22],power:[17,25],tension:[17,25],public:[10,18],rep:[16,24]};
    const b=randInt(...ranges.budget),p=randInt(...ranges.power),t=randInt(...ranges.tension),u=randInt(...ranges.public),r=randInt(...ranges.rep);
    const budgetLoss=(Number(S.budget)||0)*b/100;
    S.budget=Math.max(0,Math.round((Number(S.budget||0)-budgetLoss)*100)/100);
    S.power=Math.max(0,Number(S.power||0)-p);S.tension=clamp(S.tension+t);S.publicSupport=clamp(S.publicSupport-u);
    const rep=clamp(Number(S.ncbGovernmentReputation??S.ncbV51Reputation??100)-r);S.ncbGovernmentReputation=rep;S.ncbV51Reputation=rep;
    S.ncbV9Crisis={week:week(),severity,source:'pm-hearing',active:true};
    h.resultText=`Quốc hội thông qua nghị quyết bất tín nhiệm. Mức khủng hoảng ${severity==='mild'?'nhẹ':severity==='medium'?'trung bình':'nghiêm trọng'}: ngân sách -${b}% (${budgetLoss.toFixed(1)}), quyền lực -${p}, căng thẳng +${t}, dư luận -${u}, uy tín Chính phủ -${r}.`;
  }
  function finishMPVote(){
    const h=S.ncbV9PMHearing;if(!h||h.status!=='active')return;
    // Thủ tướng cần ít nhất 50% phiếu CHỐNG bất tín nhiệm để giữ tín nhiệm.
    const survived=h.noVotes>=15;
    h.status=survived?'survived':'failed';h.stage='result';applyPMConsequences(h,survived);
    log(survived?`🏛️ <strong>THỦ TƯỚNG VƯỢT QUA BỎ PHIẾU TÍN NHIỆM:</strong> ${h.noVotes}/30 nghị sĩ bỏ phiếu Chống bất tín nhiệm.`:`🚨 <strong>QUỐC HỘI THÔNG QUA NGHỊ QUYẾT BẤT TÍN NHIỆM:</strong> ${h.yesVotes}/30 nghị sĩ bỏ phiếu Thuận; Chính phủ rơi vào khủng hoảng chính trị.`,survived?'text-emerald-300 font-bold':'text-rose-300 font-bold');
    toast(survived?'Thủ tướng giữ được tín nhiệm của Quốc hội.':'Quốc hội đã thông qua nghị quyết bất tín nhiệm Thủ tướng.',!survived);
    presentHearingPanel();drawParliamentScene();window.updateUI?.();persist();
  }
  function schedulePMHearing(reason,score){
    if(S.ncbV9PendingPMHearing||S.ncbV9PMHearing?.status==='active'||S.ncbV9DismissalRequest)return;
    S.ncbV9PendingPMHearing={week:week()+1,reason,score,createdWeek:week()};
    log(`🏛️ <strong>QUỐC HỘI TRIỆU TẬP THỦ TƯỚNG:</strong> Thủ tướng được yêu cầu trực tiếp tham dự phiên điều trần trong tuần ${week()+1}.`,'text-rose-300 font-bold');
    toast('Quốc hội đã gửi giấy triệu tập điều trần đối với Thủ tướng.',true);persist();
  }
  function activatePendingPMHearing(){
    const p=S.ncbV9PendingPMHearing;if(!p||Number(p.week)>week())return;
    S.ncbV9PendingPMHearing=null;S.ncbV9LastPMHearingWeek=week();
    S.ncbV9PMHearing={week:week(),reason:p.reason,score:p.score,status:'active',stage:'questions',index:0,score:0,answers:[],questions:questionBank(p.reason),yesVotes:0,noVotes:0,voteIndex:0};
    log('🏛️ <strong>PHIÊN ĐIỀU TRẦN THỦ TƯỚNG BẮT ĐẦU:</strong> Thủ tướng trực tiếp giải trình trước Quốc hội.','text-amber-300 font-bold');
    setTimeout(()=>openParliamentRoom(),650);persist();
  }
  function evaluatePMTrigger(){
    if(S.ncbV9DismissalRequest||S.ncbV9PendingMinisterHearing||S.ncbV9ActiveMinisterHearing||S.ncbV9PendingPMHearing||S.ncbV9PMHearing?.status==='active')return;
    if(week()-Number(S.ncbV9LastPMHearingWeek||0)<6)return;
    let score=0,reasons=[];
    const pub=clamp(S.publicSupport),ten=clamp(S.tension),bud=Math.max(0,Number(S.budget)||0),inf=Math.max(0,Number(S.inflation)||0);
    if(pub<15){score+=27;reasons.push('dư luận xã hội rơi vào khủng hoảng');}else if(pub<25){score+=20;reasons.push('dư luận xã hội suy giảm nghiêm trọng');}else if(pub<40){score+=10;reasons.push('mức ủng hộ Chính phủ thấp');}
    if(ten>=90){score+=23;reasons.push('căng thẳng điều hành ở mức rất cao');}else if(ten>=75){score+=15;reasons.push('căng thẳng Chính phủ gia tăng');}
    if(bud<15){score+=15;reasons.push('ngân sách Chính phủ gần cạn');}else if(bud<45){score+=7;reasons.push('áp lực ngân sách');}
    if(inf>=20){score+=14;reasons.push('lạm phát ở mức nghiêm trọng');}else if(inf>=12){score+=7;reasons.push('lạm phát tăng cao');}
    if(S.governmentShutdown){score+=22;reasons.push('Chính phủ đang trong tình trạng tạm đóng cửa');}
    if(Number(S.ncbV6RejectStreak)>=2){score+=10;reasons.push('nhiều chính sách liên tiếp không được thông qua');}
    if(Number(S.ncbV8SituationStage)>=4){score+=10;reasons.push('biểu tình hoặc bất ổn xã hội leo thang');}
    const unresolved=(S.ncbV6Events||[]).filter(x=>/điều trần|miễn nhiệm|bất tín nhiệm/i.test(plain(x.title+' '+x.body))).length;
    if(unresolved>=2){score+=8;reasons.push('nhiều vấn đề trách nhiệm Bộ trưởng chưa được giải quyết');}
    if(score<20)return;
    const chance=Math.min(72,score+randInt(0,12));
    if(Math.random()*100<chance)schedulePMHearing(reasons[0]||'trách nhiệm điều hành Chính phủ',score);
  }

  // -----------------------------------------------------------------------
  // E. Điều kiện triệu tập Bộ trưởng và kết quả điều trần tự động.
  // -----------------------------------------------------------------------
  function ministerHearingChance(m,policy){
    let p=10;
    const pub=clamp(S.publicSupport),ten=clamp(S.tension),inf=Math.max(0,Number(S.inflation)||0);
    if(pub<20)p+=22;else if(pub<35)p+=15;else if(pub<50)p+=7;else if(pub>75)p-=5;
    if(ten>=80)p+=17;else if(ten>=65)p+=11;else if(ten>=50)p+=5;
    if(inf>=18)p+=10;else if(inf>=12)p+=6;
    if(m.scandal)p+=18;
    if(policy&&/quốc phòng|an ninh|đất đai|đấu thầu|ngân sách|thuế|cải cách|y tế|giáo dục/i.test(policy.title||''))p+=7;
    if(policy&&/thông qua/i.test(policy.outcome||''))p+=5;
    p+=randInt(0,12);
    return clamp(p,5,75);
  }
  function considerMinisterHearing(report){
    const policy=S.ncbV9CurrentPolicy;
    if(!policy||Number(policy.week)!==week()||policy.sponsorId===-1)return;
    const vote=report?.vote;if(!vote||vote.isNoConfidence||!vote.passed)return;
    if(S.ncbV9PendingMinisterHearing||S.ncbV9ActiveMinisterHearing||S.ncbV9DismissalRequest)return;
    // Giữa hai lần triệu tập toàn Quốc hội có ít nhất 4 tuần; không triệu tập liên tiếp.
    if(week()+1-Number(S.ncbV9LastMinisterHearingWeek||0)<4)return;
    const m=(S.ministers||[]).find(x=>x&&Number(x.id)===Number(policy.sponsorId));
    if(!m||m.vacant||m.dismissed||m.arrested||m.sealed)return;
    const chance=ministerHearingChance(m,policy);
    if(Math.random()*100<chance){
      S.ncbV9PendingMinisterHearing={ministerId:m.id,week:week()+1,createdWeek:week(),policy:{title:policy.title,topic:policy.topic,outcome:vote.outcome,probability:chance}};
      log(`📨 <strong>ĐỀ NGHỊ TRIỆU TẬP ĐIỀU TRẦN:</strong> Quốc hội xem xét trách nhiệm của Bộ trưởng ${m.name} sau khi chính sách “${esc(policy.title)}” được thông qua (xác suất sự kiện ${Math.round(chance)}%).`,'text-amber-300');
      toast(`Quốc hội dự kiến triệu tập Bộ trưởng ${m.name} trong tuần tới.`,true);persist();
    }
  }
  function resolveMinisterHearing(){
    const h=S.ncbV9ActiveMinisterHearing;if(!h||h.status!=='active'||Number(h.week)!==week())return;
    const m=(S.ministers||[]).find(x=>x&&Number(x.id)===Number(h.ministerId));
    if(!m){S.ncbV9ActiveMinisterHearing=null;return;}
    let success=62+(Number(m.support||50)-50)*.22-(clamp(S.tension)-50)*.16-(50-clamp(S.publicSupport))*.12;
    if(m.scandal)success-=18;if(m.legalViolation)success-=10;
    success=clamp(success,18,86);
    const passed=Math.random()*100<success;
    h.status=passed?'accepted':'failed';h.successChance=success;h.resultWeek=week();
    if(passed){
      log(`🏛️ <strong>KẾT QUẢ ĐIỀU TRẦN BỘ TRƯỞNG:</strong> Quốc hội chấp nhận phần giải trình của Bộ trưởng ${m.name}. Bộ trưởng trở lại làm việc từ tuần tiếp theo.`,'text-emerald-300 font-bold');
      toast(`Quốc hội chấp nhận giải trình của Bộ trưởng ${m.name}.`);
    }else{
      S.ncbV9DismissalRequest={ministerId:m.id,createdWeek:week(),status:'pending',lastPromptWeek:0,lastRefusedWeek:0,policy:h.policy||null};
      log(`⚠️ <strong>GIẢI TRÌNH KHÔNG ĐẠT YÊU CẦU:</strong> Quốc hội đề nghị Thủ tướng xem xét miễn nhiệm Bộ trưởng ${m.name} – Bộ ${m.role}.`,'text-rose-300 font-bold');
      toast(`Quốc hội yêu cầu xem xét miễn nhiệm Bộ trưởng ${m.name}.`,true);
    }
    S.ncbV9ActiveMinisterHearing=null;persist();
  }

  // -----------------------------------------------------------------------
  // F. Nhịp tuần, lưu/tải và tích hợp bảo toàn với game cũ.
  // -----------------------------------------------------------------------
  function processFinalizedWeek(w,attempt=0){
    if(Number(S.ncbV9LastProcessedWeek)>=w)return;
    const reports=Array.isArray(S.ncbV6WeekReports)?S.ncbV6WeekReports:[];
    const report=reports.find(r=>Number(r.week)===w);
    if(Number(S.ncbV6LastFinalizedWeek)!==w||!report){if(attempt<18){setTimeout(()=>processFinalizedWeek(w,attempt+1),120);return;}return;}
    S.ncbV9LastProcessedWeek=w;
    resolveMinisterHearing();
    considerMinisterHearing(report);
    evaluatePMTrigger();
    persist();
  }
  function handleWeekStart(){
    syncMPFactionAlignment(false);
    if(Number(S.ncbV8AbsentWeek)!==week()){S.ncbV8AbsentRoles=[];S.ncbV8AbsentRole=null;}
    activatePendingMinisterHearing();
    activatePendingPMHearing();
    if(S.ncbV9DismissalRequest&&Number(S.ncbV9DismissalRequest.lastRefusedWeek)!==week())setTimeout(showDismissalRequest,950);
    refreshParliamentButton();
    setTimeout(()=>{window.updateUI?.();},20);
  }
  const oldStartRound=window.startRound;
  if(typeof oldStartRound==='function'&&!oldStartRound.__ncbV9Start){
    const wrap=function(proposal,topic,sponsorId,isNoConfidence){
      const out=oldStartRound.apply(this,arguments);
      S.ncbV9CurrentPolicy={week:week(),proposal:String(S.proposal||proposal||''),topic:S.topic||topic||'',sponsorId:Number.isFinite(Number(S.sponsorId))?Number(S.sponsorId):Number(sponsorId??-1),isNoConfidence:!!S.isNoConfidence};
      handleWeekStart();
      return out;
    };
    wrap.__ncbV9Start=true;window.startRound=wrap;
  }
  const oldCast=window.castPlayerVote;
  if(typeof oldCast==='function'&&!oldCast.__ncbV9Cast){
    const wrap=function(playerVote){
      const w=week(),isNC=!!S.isNoConfidence,before=Number(S.publicSupport)||0;
      const out=oldCast.apply(this,arguments);
      if(!isNC){
        // Đã chốt: chính sách thông qua +20 điểm dư luận; bị bác bỏ -20 điểm; hòa phiếu không đổi.
        setTimeout(()=>{
          if(Number(S.ncbV9LastOpinionAppliedWeek)===w)return;
          const tied=Number(S.voteYes)===Number(S.voteNo),passed=!tied&&Number(S.voteYes)>=Number(S.voteThreshold||8);
          if(!tied){S.publicSupport=clamp(before+(passed?20:-20));S.ncbV9LastOpinionAppliedWeek=w;window.updateUI?.();}
        },560);
      }
      setTimeout(()=>processFinalizedWeek(w),1750);
      return out;
    };
    wrap.__ncbV9Cast=true;window.castPlayerVote=wrap;
  }
  const oldUpdate=window.updateUI;
  if(typeof oldUpdate==='function'&&!oldUpdate.__ncbV9Update){
    const wrap=function(){const out=oldUpdate.apply(this,arguments);refreshParliamentButton();return out};wrap.__ncbV9Update=true;window.updateUI=wrap;
  }
  const oldInit=window.initGame;
  if(typeof oldInit==='function'&&!oldInit.__ncbV9Init){
    const wrap=function(){const out=oldInit.apply(this,arguments);ensureState(true);syncMPFactionAlignment(false);S.ncbV9CurrentPolicy={week:week(),proposal:String(S.proposal||''),topic:S.topic||'economy',sponsorId:Number(S.sponsorId??-1),isNoConfidence:false};mountParliamentButton();persist();return out};wrap.__ncbV9Init=true;window.initGame=wrap;
  }
  const oldLoad=window.loadGameFromObject;
  if(typeof oldLoad==='function'&&!oldLoad.__ncbV9Load){
    const wrap=function(data){const out=oldLoad.apply(this,arguments);if(out){ensureState(false);syncMPFactionAlignment(true);setTimeout(()=>{restoreHearingAttendance();mountParliamentButton();refreshParliamentButton();if(S.ncbV9PMHearing?.status==='active'){openParliamentRoom();if(S.ncbV9PMHearing.stage==='voting')startMPVote()}if(S.ncbV9DismissalRequest&&Number(S.ncbV9DismissalRequest.lastRefusedWeek)!==week())showDismissalRequest()},100)}return out};wrap.__ncbV9Load=true;window.loadGameFromObject=wrap;
  }
  function restoreHearingAttendance(){const h=S.ncbV9ActiveMinisterHearing;if(h&&h.status==='active'&&Number(h.week)===week())addV8Absence(roleOfMinister(h.ministerId));}

  function mountParliamentButton(){
    const nav=$('ncbV6Nav');if(!nav)return;
    let b=$('ncbV9ParliamentBtn');
    if(!b){b=document.createElement('button');b.id='ncbV9ParliamentBtn';b.type='button';b.textContent='🏛️ PHÒNG QUỐC HỘI';b.addEventListener('click',openParliamentRoom);nav.appendChild(b);}
    refreshParliamentButton();
  }
  function refreshParliamentButton(){
    const b=$('ncbV9ParliamentBtn');if(!b)return;
    const urgent=!!S.ncbV9PendingPMHearing||S.ncbV9PMHearing?.status==='active'||!!S.ncbV9DismissalRequest;
    b.classList.toggle('ncb9-alert',urgent);
    b.title=urgent?'Quốc hội đang yêu cầu Thủ tướng giải trình hoặc xem xét miễn nhiệm Bộ trưởng':'Mở phòng họp Quốc hội';
  }
  mountParliamentButton();
  window.addEventListener('load',()=>{mountParliamentButton();restoreHearingAttendance();},{once:true});

  // -----------------------------------------------------------------------
  // G. Hoàn thiện các điểm đã chốt bổ sung sau V8.
  // -----------------------------------------------------------------------
  // Phòng xử lý tình huống luôn mở được; ba lựa chọn không đủ điều kiện vẫn hiển thị và bị khóa.
  function mountSituationRoomAlways(){
    const b=$('btnCalmProtest');if(!b)return;
    b.hidden=false;b.textContent='⚖️ PHÒNG XỬ LÝ TÌNH HUỐNG';
    b.onclick=()=>{
      const st=Number(S.ncbV8SituationStage)||0;
      const stageName=st>=5?'Bạo loạn lớn':st===4?'Bạo loạn nhỏ':st===3?'Biểu tình':st===2?'Nguy cơ biểu tình':st===1?'Bất mãn':'Ổn định';
      let m=$('ncbV9SituationOverview');if(!m){m=document.createElement('div');m.id='ncbV9SituationOverview';m.style.cssText='position:fixed;inset:0;z-index:15020;background:#000b;display:none;align-items:center;justify-content:center;padding:12px';m.innerHTML='<div style="width:min(650px,96vw);max-height:90vh;overflow:auto;background:#21170e;border:3px solid #bd914c;padding:14px;color:#f8e6bd"><h2 style="font:28px VT323,monospace;color:#facc15">PHÒNG XỬ LÝ TÌNH HUỐNG</h2><div id="ncbV9SituationOverviewBody"></div><button id="ncbV9SituationOverviewClose" style="margin-top:10px;padding:8px 12px;background:#3a2a18;border:1px solid #bd914c;color:#ffe7ae;font:20px VT323,monospace">ĐÓNG</button></div>';document.body.appendChild(m);$('ncbV9SituationOverviewClose').onclick=()=>m.style.display='none';}
      const eligible={negotiate:st>=3,police:st>=4,army:st>=5};
      const recommendation=st>=5?'Quân đội can thiệp':st>=4?'Công an giải tán đám đông':st>=3?'Đàm phán với người biểu tình':'Chưa có phương án can thiệp đủ điều kiện';
      $('ncbV9SituationOverviewBody').innerHTML=`<p><b>Tình trạng:</b> ${stageName}</p><p>Dư luận xã hội: ${Math.round(S.publicSupport)}% · Căng thẳng: ${Math.round(S.tension)}%</p><p>Thời gian duy trì tình trạng: ${Number(S.ncbV8TierWeeks)||0} tuần.</p><p><b>Phương án khuyến nghị:</b> ${recommendation}</p><div style="display:grid;gap:7px"><button data-situation-act="negotiate" ${!eligible.negotiate?'disabled':''}>ĐÀM PHÁN VỚI NGƯỜI BIỂU TÌNH ${!eligible.negotiate?'(CHƯA ĐỦ ĐIỀU KIỆN)':''}</button><button data-situation-act="police" ${!eligible.police?'disabled':''}>CÔNG AN GIẢI TÁN ĐÁM ĐÔNG ${!eligible.police?'(CHƯA ĐỦ ĐIỀU KIỆN)':''}</button><button data-situation-act="army" ${!eligible.army?'disabled':''}>QUÂN ĐỘI CAN THIỆP ${!eligible.army?'(CHƯA ĐỦ ĐIỀU KIỆN)':''}</button></div>`;
      $('ncbV9SituationOverviewBody').querySelectorAll('[data-situation-act]').forEach(x=>{x.style.cssText='padding:10px;background:#30251a;border:1px solid #8c6d46;color:#ffe7ae;font:18px VT323,monospace;opacity:'+(x.disabled?'.42':'1')+';cursor:'+(x.disabled?'not-allowed':'pointer');x.onclick=()=>{if(x.disabled)return;m.style.display='none';window.NCBV8Patch?.runIntervention?.(x.dataset.situationAct)}});
      m.style.display='flex';
    };
  }
  const v9ExtraCSS=document.createElement('style');
  v9ExtraCSS.textContent=`#endModal{transition:none!important;animation:none!important}#endModal .rpg-box{animation:none!important;transition:none!important}#canvasWrapper #votingBanner{backface-visibility:hidden;transform:translate3d(-50%,-50%,0)!important}`;
  document.head.appendChild(v9ExtraCSS);
  function unlockAfterAppointment(){
    const done=Number(S.ncbV6AppointmentCompletedWeek)===week()&&S.ncbV6AppointmentDraft==null;
    if(!done)return;
    const app=$('appointModal'),v6=$('ncbV6Modal');
    if(app?.classList.contains('hidden')&&v6?.classList.contains('hidden')){
      canvas.style.pointerEvents='auto';$('canvasWrapper')?.style.setProperty('pointer-events','auto');
      if(S.phase==='appoint')S.phase='lobby';window.updateUI?.();
    }
  }
  document.addEventListener('click',e=>{if(e.target.closest('[data-v601-pick],#ncbV601Skip'))setTimeout(unlockAfterAppointment,120)},true);
  if(window.NCBV8Patch){
    const originalRunIntervention=window.NCBV8Patch.runIntervention;
    if(typeof originalRunIntervention==='function')window.NCBV8Patch.runIntervention=function(action){const r=originalRunIntervention(action);setTimeout(mountSituationRoomAlways,0);return r};
  }

  // Weekly initialization when a game is resumed mid-week.
  restoreHearingAttendance();
  setTimeout(()=>{mountParliamentButton();mountSituationRoomAlways();refreshParliamentButton();},0);
  const oldUpdateV9=window.updateUI;
  if(typeof oldUpdateV9==='function'&&!oldUpdateV9.__ncbV9Final){
    const wrap=function(){const r=oldUpdateV9.apply(this,arguments);mountParliamentButton();mountSituationRoomAlways();refreshParliamentButton();return r};wrap.__ncbV9Final=true;window.updateUI=wrap;
  }

  window.NCBV9Patch={
    version:'9.0',status:'loaded',openParliamentRoom,closeParliamentRoom,
    getMPs:()=>S.ncbV9MPs,showAbsenceLetter,processFinalizedWeek,
    getMinisterHearing:()=>S.ncbV9ActiveMinisterHearing,
    getPMHearing:()=>S.ncbV9PMHearing
  };
  if(window.NCBV6)window.NCBV6.version='9.0';
  if(window.NCBV8Patch)window.NCBV8Patch.version='9.0';
  console.info('[NCB V9] Quốc hội, 30 nghị sĩ, điều trần Bộ trưởng và Thủ tướng đã được nạp.');
})();
