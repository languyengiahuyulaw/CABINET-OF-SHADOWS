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
      ncbV9MinisterPolicyHistory:[],ncbV9DismissalQueue:[],
      ncbV9LastProcessedWeek:0,ncbV9LastOpinionAppliedWeek:0,ncbV9TensionIncreaseWeek:0,
      ncbV9TensionIncreaseThisWeek:0,ncbV9Crisis:null,ncbV9MPSeedVersion:1,ncbV9MPLeaderFaction:null
    };
    Object.keys(defaults).forEach(k=>{if(reset||S[k]===undefined||S[k]===null)S[k]=defaults[k]});
    S.ncbV9Version=9;
    S.ncbV9MPs=Array.isArray(S.ncbV9MPs)?S.ncbV9MPs:[];
    S.ncbV9MinisterPolicyHistory=Array.isArray(S.ncbV9MinisterPolicyHistory)?S.ncbV9MinisterPolicyHistory:[];
    S.ncbV9DismissalQueue=Array.isArray(S.ncbV9DismissalQueue)?S.ncbV9DismissalQueue:[];
    if(S.ncbV9DismissalRequest&&S.ncbV9DismissalRequest.status!=='accepted'&&!S.ncbV9DismissalQueue.some(x=>Number(x.ministerId)===Number(S.ncbV9DismissalRequest.ministerId)))S.ncbV9DismissalQueue.unshift(S.ncbV9DismissalRequest);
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
  // A. Phòng Quốc hội 2D Pixel Art dựng hoàn toàn bằng Canvas; không dùng ảnh nền raster.
  //    Kiến trúc, bàn ghế, bảng điện tử và NPC đều là các lớp vẽ độc lập.
  // -----------------------------------------------------------------------
  const ROOM_W=960, ROOM_H=580;
  let roomRAF=0, roomOpen=false, selectedMP=null;
  let mpPositions=[];
  function getPositions(){
    // Ba tầng bàn cong hình bán nguyệt; vị trí được dùng chung cho vẽ và bắt sự kiện chuột.
    const rows=[
      {n:8,left:274,right:686,baseY:282,curve:13},
      {n:10,left:166,right:794,baseY:364,curve:17},
      {n:12,left:64,right:896,baseY:446,curve:20}
    ];
    const out=[];let id=0;
    rows.forEach((row,ri)=>{
      for(let i=0;i<row.n;i++){
        const t=row.n===1?.5:i/(row.n-1),x=row.left+(row.right-row.left)*t;
        const nx=(t-.5)*2;
        const y=row.baseY+nx*nx*row.curve;
        out.push({id:id++,x,y,row:ri,t});
      }
    });
    return out;
  }
  mpPositions=getPositions();

  const roomCSS=document.createElement('style');
  roomCSS.textContent=`
    #ncbV9ParliamentModal{position:fixed;inset:0;z-index:16020;display:none;align-items:stretch;justify-content:stretch;padding:0;background:#f4e5bf;font-family:Arial,sans-serif;color:#352713}
    #ncbV9ParliamentModal.open{display:flex}
    #ncbV9ParliamentModal .ncb9-shell{width:100vw;height:100dvh;overflow:hidden;background:#f4e5bf;border:0;box-shadow:none;padding:0;display:flex;flex-direction:column;gap:0}
    #ncbV9ParliamentModal .ncb9-head{position:absolute;z-index:4;left:12px;right:12px;top:8px;display:flex;align-items:center;justify-content:space-between;gap:8px;border:0;padding:2px 4px 8px;pointer-events:none}
    #ncbV9ParliamentModal .ncb9-head>*{pointer-events:auto}
    #ncbV9ParliamentModal .ncb9-title{background:#fff8e6dd;padding:4px 10px;border:2px solid #b98c3e}
    #ncbV9ParliamentModal .ncb9-sub{background:#fff8e6dd;padding:3px 8px}
    #ncbV9ParliamentModal .ncb9-title{font:30px 'VT323',monospace;letter-spacing:.06em;color:#684410}
    #ncbV9ParliamentModal .ncb9-sub{font:12px Arial;color:#72552c}
    #ncbV9ParliamentModal .ncb9-close,#ncbV9ParliamentModal .ncb9-btn{border:2px solid #8d6424;background:linear-gradient(#fff0bd,#e4c47f);color:#4d3513;padding:8px 11px;font:20px 'VT323',monospace;cursor:pointer;min-height:38px}
    #ncbV9ParliamentModal .ncb9-main{display:block;position:relative;flex:1;min-height:0;overflow:hidden}
    #ncbV9ParliamentModal .ncb9-scene-wrap{position:absolute;inset:0;background:#f9edca;border:0;padding:0;box-shadow:none}
    #ncbV9ParliamentCanvas{display:block;width:100%;height:auto;aspect-ratio:960/580;image-rendering:pixelated;background:#ead8ae;touch-action:manipulation}
    #ncbV9ParliamentModal .ncb9-side{position:absolute;right:12px;top:12px;bottom:12px;width:min(330px,34vw);display:flex;flex-direction:column;gap:8px;min-width:0;overflow:auto;pointer-events:auto;background:#fff8e7dd;border:2px solid #c49b53;padding:8px;box-shadow:0 4px 18px #5438}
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
    const mood=mp.mood||'neutral',s=scale,px=Math.round(x),py=Math.round(y);
    const suits=['#26364e','#374151','#334155','#4b3b59','#3d4c43','#533c35'];
    const hairs=['#30251e','#4a3022','#5b4636','#202a35','#6b4b32'];
    const skins=['#e7b995','#f0c8a4','#d9a47e','#f2d0b2','#c98e6b'];
    const suit=suits[(mp.id*5+2)%suits.length],hair=hairs[(mp.id*3+1)%hairs.length],skin=skins[(mp.id*7+3)%skins.length];
    const selected=mp.id===selectedMP;
    c.save();c.translate(px,py);c.scale(s,s);

    // Vòng sáng quanh NPC giống vòng nhận diện của Bộ trưởng.
    c.globalAlpha=selected?1:.62;
    c.strokeStyle=selected?'#facc15':f.color;c.lineWidth=selected?3:2;
    c.beginPath();c.arc(0,-1,27,0,Math.PI*2);c.stroke();
    c.globalAlpha=1;

    // Thân người và vest – giữ kích thước, nét mặt, cà vạt dạng pixel như NPC Bộ trưởng.
    c.fillStyle='#161f2d';c.fillRect(-15,6,30,19);
    c.fillStyle=suit;c.fillRect(-13,7,26,16);
    c.fillStyle='#f8fafc';c.fillRect(-5,7,10,15);
    c.fillStyle=f.color;c.fillRect(-2,8,4,12);
    c.fillStyle=f.dark;c.fillRect(-13,8,3,10);c.fillRect(10,8,3,10);
    c.fillStyle='#e7c16d';c.fillRect(9,10,4,4);

    // Khuôn mặt, tóc, mắt và phụ kiện.
    c.fillStyle=skin;c.fillRect(-11,-16,22,22);
    c.fillStyle=hair;c.fillRect(-12,-20,24,7);c.fillRect(-12,-16,3,8);c.fillRect(9,-16,3,8);
    c.fillStyle='#0f172a';c.fillRect(-6,-8,3,3);c.fillRect(3,-8,3,3);
    if(mp.id%7===2){c.strokeStyle='#d9e2ec';c.lineWidth=1;c.strokeRect(-8,-10,7,6);c.strokeRect(1,-10,7,6);c.fillRect(-1,-8,2,1);}

    if(mood==='happy'){
      c.fillStyle='#166534';c.fillRect(-4,-1,8,2);
      c.fillStyle='#fff1c7';c.fillRect(-3,1,6,1);
    }else if(mood==='angry'){
      c.fillStyle='#7f1d1d';c.fillRect(-7,-12,6,2);c.fillRect(2,-12,6,2);c.fillRect(-4,1,8,2);
      c.fillRect(-2,-1,4,1);
    }else if(mood==='fear'){
      c.fillStyle='#38bdf8';c.fillRect(-10,-9,3,5);c.fillRect(8,-9,3,5);
      c.fillStyle='#7f1d1d';c.fillRect(-3,0,6,4);
    }else{
      c.fillStyle='#78350f';c.fillRect(-4,0,8,2);
    }

// Huy hiệu phe ở vai và đèn trạng thái biểu quyết ở cạnh đầu.
    c.fillStyle=f.dark;c.fillRect(-14,9,5,6);c.fillStyle=f.color;c.fillRect(-13,10,3,4);
    const voteColor=mp.vote==='yes'?'#dc4444':mp.vote==='no'?'#25a66b':mp.vote==='abstain'?'#94a3b8':'#e8c66d';
    c.fillStyle='#3c2c1a';c.fillRect(13,-23,11,12);c.fillStyle=voteColor;c.fillRect(15,-21,7,8);
    if(mp.vote==='yes'||mp.vote==='no'||mp.vote==='abstain'){
      const mark=mp.vote==='yes'?'T':mp.vote==='no'?'C':'-';
      c.fillStyle='#fff';c.font='bold 7px monospace';c.textAlign='center';c.fillText(mark,18.5,-15);
    }else{c.fillStyle='#6c5322';c.fillRect(17,-18,3,2);}

    // Biểu tượng cảm xúc nhỏ, tương tự hiệu ứng cảm xúc của NPC Bộ trưởng.
    if(mood==='angry'){
      c.fillStyle='#b91c1c';c.fillRect(-20,-27,9,11);c.fillStyle='#fff';c.font='bold 10px monospace';c.textAlign='center';c.fillText('!',-15.5,-18);
    }else if(mood==='fear'){
      c.fillStyle='#60a5fa';c.fillRect(12,-5,3,6);c.fillRect(16,-1,2,4);
    }else if(mood==='happy'){
      c.fillStyle='#facc15';c.fillRect(-19,-25,4,4);c.fillRect(-15,-29,4,4);
    }

    if(selected){c.strokeStyle='#fff0a6';c.lineWidth=1;c.strokeRect(-19,-25,38,54);}
    c.restore();
  }

function voteTotals(){
    const mps=Array.isArray(S.ncbV9MPs)?S.ncbV9MPs:[];
    const totals={yes:0,no:0,abstain:0,pending:0,all:mps.length,factions:{}};
    FACTION_KEYS.forEach(k=>totals.factions[k]={all:0,yes:0,no:0,abstain:0,pending:0,government:0,opposition:0});
    mps.forEach(mp=>{
      const f=totals.factions[mp.faction]||totals.factions.economy;f.all++;
      if(mp.stance==='government')f.government++;else f.opposition++;
      if(mp.vote==='yes'){totals.yes++;f.yes++;}
      else if(mp.vote==='no'){totals.no++;f.no++;}
      else if(mp.vote==='abstain'){totals.abstain++;f.abstain++;}
      else{totals.pending++;f.pending++;}
    });
    return totals;
  }
  function updateBoardHTML(){
    const box=$('ncbV9BoardHTML');if(!box)return;
    const t=voteTotals(),h=S.ncbV9PMHearing,active=h&&h.status==='active';
    const cast=t.yes+t.no+t.abstain,valid=t.yes+t.no;
    const pctValid=n=>valid?Math.round(n/valid*100):0;
    const resultLabel=active?(h.stage==='voting'?'ĐANG TIẾN HÀNH BỎ PHIẾU':`ĐANG GIẢI TRÌNH · CÂU ${h.index+1}/5`):h?.status==='survived'?'THỦ TƯỚNG VƯỢT QUA BỎ PHIẾU':h?.status==='failed'?'NGHỊ QUYẾT BẤT TÍN NHIỆM ĐƯỢC THÔNG QUA':'CHƯA CÓ CUỘC BỎ PHIẾU';
    const factionRows=FACTION_KEYS.map(k=>{
      const f=t.factions[k],color=FACTIONS[k].color;
      return `<div class="ncb9-faction-row"><b><span style="display:inline-block;width:9px;height:9px;background:${color};margin-right:5px"></span>${FACTIONS[k].name}</b><span>${f.all} nghị sĩ</span><div class="ncb9-track"><span style="width:${f.all?f.yes/f.all*100:0}%;background:#cf4545"></span><span style="width:${f.all?f.no/f.all*100:0}%;background:#2aa669"></span><span style="width:${f.all?f.abstain/f.all*100:0}%;background:#94a3b8"></span><span style="flex:1;background:#3a3228"></span></div><span style="grid-column:1/-1;color:#a89b82">T:${f.yes} · C:${f.no} · Trắng:${f.abstain} · Chưa:${f.pending}</span></div>`;
    }).join('');
    box.innerHTML=`<h3>BẢNG ĐIỆN TỬ BIỂU QUYẾT</h3><p><b>${resultLabel}</b></p>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px;text-align:center;margin:6px 0">
        <div style="background:#3d1a1a;padding:5px 2px;border:1px solid #8a3636"><b style="font-size:17px;color:#f5a3a3">${t.yes}</b><br><small style="font-size:10px">THUẬN</small></div>
        <div style="background:#163828;padding:5px 2px;border:1px solid #2e6e4e"><b style="font-size:17px;color:#9ee6be">${t.no}</b><br><small style="font-size:10px">CHỐNG</small></div>
        <div style="background:#262f3a;padding:5px 2px;border:1px solid #64748b"><b style="font-size:17px;color:#cbd5e1">${t.abstain}</b><br><small style="font-size:10px">TRẮNG</small></div>
        <div style="background:#26211b;padding:5px 2px;border:1px solid #524638"><b style="font-size:17px;color:#d6cbb8">${t.pending}</b><br><small style="font-size:10px">CHƯA</small></div>
      </div>
      <p>Đã bỏ: <b>${cast}/${t.all}</b> · Phiếu hợp lệ (T/C): <b>${valid}</b> (T ${pctValid(t.yes)}% / C ${pctValid(t.no)}%)</p>
      <p style="font-size:11px;color:#9e9078">Thuận = đồng ý bất tín nhiệm; Chống = phản đối; Trắng = không tính vào tỷ lệ quá bán.</p>
      <div style="height:10px;display:flex;border:1px solid #4a3f30;background:#26211b;margin:6px 0">
        <span style="width:${t.all?t.yes/t.all*100:0}%;background:#cf4545"></span>
        <span style="width:${t.all?t.no/t.all*100:0}%;background:#2aa669"></span>
        <span style="width:${t.all?t.abstain/t.all*100:0}%;background:#94a3b8"></span>
      </div>
      <h3>TƯƠNG QUAN TỪNG PHE</h3>${factionRows}`;
  }

function drawParliamentScene(){
    const c=$('ncbV9ParliamentCanvas')?.getContext('2d');if(!c)return;
    const W=ROOM_W,H=ROOM_H,time=Date.now()/1000;
    c.save();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H);c.imageSmoothingEnabled=false;
    const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
    const L=(x1,y1,x2,y2,col,width=1)=>{c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();};
    const T=(txt,x,y,size=10,col='#e7dcc6',align='center')=>{c.fillStyle=col;c.font=`bold ${size}px monospace`;c.textAlign=align;c.fillText(txt,x,y);};
    const P=(pts,col,stroke=null)=>{c.fillStyle=col;c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke();}};
    const hearingActive=!!(S.ncbV9PMHearing&&S.ncbV9PMHearing.status==='active');
    const votingActive=hearingActive&&S.ncbV9PMHearing.stage==='voting';

    // 1. TƯỜNG ĐẠI SẢNH: tông đá xám ấm tối giản, dịu mắt
    R(0,0,W,H,'#221e19');R(0,0,W,225,'#2f2a24');R(0,0,W,10,'#3b342c');R(0,10,W,4,'#7a633d');
    for(let x=14;x<W;x+=48){R(x,18,2,205,'rgba(0,0,0,.18)');R(x+3,18,1,205,'rgba(255,245,220,.04)');}
    R(0,213,W,12,'#6e5633');R(0,225,W,5,'#3c352c');R(0,230,W,8,'#544024');
    // Chân tường ốp gỗ trầm
    R(0,238,W,112,'#28221c');
    for(let x=16;x<W;x+=96){R(x,248,72,82,'#322b23');R(x+5,253,62,72,'#251f19');R(x+9,257,54,64,'#2d261f');}
    R(0,344,W,7,'#5c482c');

    // 2. CỬA SỔ VÒM: ánh sáng chiều dịu (slate blue), không chói
    function archedWindow(x,y,w,h){
      c.save();
      R(x-7,y+15,w+14,h-8,'#4a3826');
      c.fillStyle='#4a3826';c.beginPath();c.arc(x+w/2,y+16,w/2+7,Math.PI,0);c.lineTo(x+w+7,y+h);c.lineTo(x-7,y+h);c.closePath();c.fill();
      c.beginPath();c.arc(x+w/2,y+16,w/2,Math.PI,0);c.lineTo(x+w,y+h-2);c.lineTo(x,y+h-2);c.closePath();c.clip();
      R(x,y,w,h,'#223040');R(x,y+8,w,35,'#2d3f52');R(x+14,y+25,26,5,'#485c70');R(x+66,y+44,32,4,'#485c70');
      R(x,y+h-38,w,38,'#26382f');
      for(let tx=x-5;tx<x+w+5;tx+=18){R(tx,y+h-48,16,22,'#1e3328');R(tx+3,y+h-54,10,12,'#264032');}
      R(x+16,y+h-69,20,30,'#32424d');R(x+44,y+h-82,23,43,'#2a3842');R(x+76,y+h-62,17,23,'#354550');
      c.restore();
      R(x+w/2-3,y+3,6,h-3,'#523d28');R(x,y+63,w,5,'#523d28');
      R(x-2,y+13,4,h-13,'#6b5134');R(x+w-2,y+13,4,h-13,'#6b5134');
      c.strokeStyle='#6b5134';c.lineWidth=4;c.beginPath();c.arc(x+w/2,y+16,w/2+2,Math.PI,0);c.stroke();
      R(x-8,y+h,w+16,8,'#3f2f20');R(x-4,y+h+8,w+8,4,'#695033');
    }
    archedWindow(42,43,126,145);archedWindow(792,43,126,145);

    // 3. CỘT ĐÁ TRẦM & ĐÈN TƯỜNG ẤM DỊU
    function column(x){
      R(x,18,28,218,'#3b342b');R(x+5,24,18,205,'#4a4136');R(x+2,20,24,8,'#574c3f');
      R(x-4,15,36,10,'#6e5633');R(x-7,8,42,8,'#85683d');R(x-3,3,34,6,'#997948');
      R(x-4,232,36,9,'#634d2d');R(x-8,241,44,6,'#4d3c23');
      for(let yy=42;yy<222;yy+=22)R(x+7,yy,3,7,'rgba(0,0,0,.22)');
    }
    [8,222,710,924].forEach(column);
    function wallSconce(x,y){
      R(x-7,y+6,14,14,'#4f3b26');R(x-4,y,8,7,'#7d6139');R(x-5,y-5,10,7,'#d9be7a');
      R(x-3,y+2,6,9,'#e5cb8a');R(x-12,y+12,4,5,'#695031');R(x+8,y+12,4,5,'#695031');
      R(x-10,y+24,20,2,'rgba(229,203,138,.18)');
    }
    wallSconce(195,108);wallSconce(765,108);

    // 4. CỜ QUỐC HỘI: đỏ đô trầm
    function banner(x){
      R(x,42,5,8,'#8c703e');R(x-2,50,9,106,'#541f1c');R(x+7,52,56,102,'#6b2723');
      P([[x+7,152],[x+63,152],[x+35,178]],'#6b2723','#8f723f');
      R(x+14,61,42,2,'#9c7e47');R(x+14,65,42,2,'#9c7e47');
      R(x+24,91,24,5,'#b89756');R(x+28,83,16,8,'#b89756');R(x+25,79,22,3,'#ccb070');
      for(let k=0;k<4;k++)R(x+27+k*5,96,3,13,'#b89756');R(x+22,109,28,4,'#b89756');
    }
    banner(244);banner(704);
    R(365,17,230,7,'#6e5633');R(382,8,196,9,'#8c6f41');R(414,18,132,5,'#4a3e30');
    R(459,16,42,4,'#634d2c');R(465,6,30,12,'#85683d');R(470,3,20,5,'#9e7e4b');

    // 5. BẢNG ĐIỆN TỬ
    R(300,34,360,150,'#453520');R(294,29,372,9,'#755c37');R(294,179,372,9,'#544025');
    R(307,43,346,131,'#695232');R(313,49,334,119,'#111924');R(319,55,322,107,'#15202e');
    R(319,55,322,5,'#233245');R(319,157,322,5,'#0b1118');
    T('QUỐC HỘI',480,73,17,'#e0c277');
    R(438,80,84,2,'#5e4c2e');
    const boardRows=[8,10,12];let bidx=0;
    boardRows.forEach((n,ri)=>{
      const y=91+ri*14,span=ri===0?112:ri===1?142:170;
      for(let i=0;i<n;i++){
        const x=480-span/2+span*(i/(n-1));
        const mp=S.ncbV9MPs?.[bidx++];
        let color='#53606e';
        if(votingActive&&mp?.vote==='yes')color='#cf4545';
        else if(votingActive&&mp?.vote==='no')color='#2aa669';
        else if(votingActive&&mp?.vote==='abstain')color='#94a3b8';
        else if(hearingActive&&mp)color=(FACTIONS[mp.faction]||FACTIONS.economy).color;
        R(x-3,y-3,7,7,'#0b1118');R(x-2,y-2,5,5,color);
      }
    });
    const totals=voteTotals(),cast=totals.yes+totals.no;
    R(365,145,230,7,'#0b1118');
    if(votingActive&&cast){R(365,145,230*totals.yes/cast,7,'#cf4545');R(365+230*totals.yes/cast,145,230*totals.no/cast,7,'#2aa669');}
    else{R(365,145,230,7,'#3d4957');}
    T(votingActive?`THUẬN ${totals.yes}  ·  CHỐNG ${totals.no}`:hearingActive?'PHIÊN ĐIỀU TRẦN ĐANG DIỄN RA':'PHÒNG HỌP CHỜ PHIÊN',480,164,8,'#d4c7ad');
    R(330,185,300,5,'#6b5432');R(345,190,270,5,'#473720');

    // 6. BỤC CHỦ TỌA
    R(375,204,210,8,'#574328');R(390,212,180,8,'#755b36');R(405,220,150,14,'#5e482b');
    R(426,231,108,52,'#4a3520');R(432,237,96,39,'#5c4228');R(438,241,84,3,'#8a6d40');
    R(457,244,46,21,'#3b2a19');R(464,249,32,12,'#cfc1a3');
    R(474,234,12,12,'#36281a');R(478,226,4,11,'#222933');R(475,224,10,3,'#1a2028');
    R(393,284,174,8,'#6b5432');R(380,292,200,8,'#544026');

    // 7. SÀN ĐÁ TRẦM & THẢM ĐỎ ĐÔ
    R(0,301,W,279,'#26211b');R(0,301,W,7,'#59462a');
    for(let y=315;y<580;y+=36){R(0,y,W,2,'rgba(0,0,0,.22)');}
    for(let x=0;x<W;x+=64){R(x,309,2,271,'rgba(255,245,220,.04)');}
    P([[408,292],[552,292],[682,580],[278,580]],'#592020','#8a6e3d');
    P([[420,302],[540,302],[650,580],[310,580]],'#6b2827','#9e814b');
    P([[431,311],[529,311],[620,580],[340,580]],'#5c2121');
    for(let yy=330;yy<570;yy+=24){L(395-(yy-330)*.18,yy,565+(yy-330)*.18,yy,'rgba(196,163,98,.16)',2);}
    c.fillStyle='#786036';c.beginPath();c.ellipse(480,420,78,26,0,0,Math.PI*2);c.fill();
    c.fillStyle='#302921';c.beginPath();c.ellipse(480,420,66,20,0,0,Math.PI*2);c.fill();
    P([[480,400],[489,420],[480,440],[471,420]],'#8f723f');P([[451,420],[480,412],[509,420],[480,428]],'#a6874e');

    // 8. BÀN NGHỊ SĨ 3 TẦNG: gỗ tối giản, tựa ghế trầm
    const benchRows=[
      {n:8,left:274,right:686,top:282,width:50},
      {n:10,left:166,right:794,top:364,width:58},
      {n:12,left:64,right:896,top:446,width:66}
    ];
    let mpIndex=0;
    benchRows.forEach((row,ri)=>{
      for(let i=0;i<row.n;i++){
        const p=mpPositions[mpIndex];if(!p){mpIndex++;continue;}
        const x=p.x,y=p.y,w=row.width,mp=S.ncbV9MPs?.[mpIndex];
        R(x-w*.25,y-32,w*.5,28,'#423120');R(x-w*.25+3,y-29,w*.5-6,21,'#362c22');
        R(x-w*.25+5,y-27,w*.5-10,2,'#524333');R(x-w*.25+5,y-11,w*.5-10,2,'#261e17');
        R(x-10,y-4,20,5,'#4f3b26');
        if(hearingActive&&mp){
          const bob=mp.mood==='fear'?Math.sin(time*10+mpIndex)*1.15:mp.mood==='angry'?Math.sin(time*7+mpIndex)*.65:0;
          drawPixelPerson(c,x,y-5+bob,mp,ri===0?1.02:ri===1?.94:.86,mpIndex);
        }
        R(x-w/2+2,y+17,w-4,18,'#3d2c1d');R(x-w/2,y+13,w,7,'#6e5232');R(x-w/2+2,y+20,w-4,3,'#8a6840');
        R(x-w/2+5,y+25,w-10,8,'#4d3824');R(x-w/2+8,y+27,w-16,4,'#5e462d');
        if(hearingActive&&mp){
          const shortName=String(mp.name||'NGHỊ SĨ').split(' ').slice(-2).join(' ');
          const faction=FACTIONS[mp.faction]||FACTIONS.economy;
          R(x-22,y+27,44,7,'#17130f');R(x-21,y+28,42,5,faction.dark);
          T(shortName,x,y+33,5,'#f0e6d2');
        }
        R(x-4,y+10,2,5,'#1d242c');R(x-5,y+9,5,2,'#2c3642');R(x-15,y+9,7,4,'#bfb39b');R(x-14,y+10,5,1,'#7d735f');
        mpIndex++;
      }
    });

    // 9. BÀN THỦ TƯỚNG
    R(226,552,508,28,'#302216');R(210,540,540,18,'#4a3521');R(218,538,524,6,'#7a5e39');
    R(280,545,400,5,'#664e2e');R(440,545,80,3,'#9e824e');
    R(440,538,80,4,'#2b2219');R(476,517,8,22,'#222a33');R(468,514,24,5,'#1a2028');
    R(330,547,40,6,'#261d14');R(590,547,40,6,'#261d14');
    T('BÀN THỦ TƯỚNG',480,573,8,'#c9b896');

    // 10. VIỀN MẢNH TỐI GIẢN
    R(0,0,W,3,'#614e30');R(0,0,3,H,'#614e30');R(W-3,0,3,H,'#473822');R(0,H-3,W,3,'#473822');
    c.restore();
  }

  function renderMPInfo(mp){
    const box=$('ncbV9MPInfo');if(!box)return;
    if(!mp){box.innerHTML='<h3>THÔNG TIN NGHỊ SĨ</h3><p>Chọn một nghị sĩ trong phòng họp để xem hồ sơ, phe phái, tính cách và lập trường.</p>';return;}
    const f=FACTIONS[mp.faction]||FACTIONS.economy;
    const stance=mp.stance==='government'?'ỦNG HỘ THỦ TƯỚNG':'ĐỐI LẬP THỦ TƯỚNG';
    const mood=({happy:'Đồng tình / vui vẻ',neutral:'Bình thường / cân nhắc',angry:'Bất mãn / phản đối',fear:'Lo lắng'})[mp.mood]||'Bình thường';
   const vote=mp.vote==='yes'?'Thuận – đồng ý bất tín nhiệm':mp.vote==='no'?'Chống – phản đối bất tín nhiệm':mp.vote==='abstain'?'Phiếu trắng – bỏ phiếu trắng':'Chưa bỏ phiếu';
    box.innerHTML=`<h3>HỒ SƠ NGHỊ SĨ</h3><p style="font-size:17px"><b>${esc(mp.name)}</b></p><p><span class="ncb9-pill" style="background:${f.color};color:#fff;border-color:${f.dark}">${f.name.toUpperCase()}</span></p><p><b>Tính cách:</b> ${esc(mp.personality)}<br><b>Chuyên môn:</b> ${esc(mp.expertise)}<br><b>Lập trường:</b> ${stance}<br><b>Mức ủng hộ Chính phủ:</b> ${Math.round(mp.support)}%<br><b>Cảm xúc:</b> ${mood}<br><b>Biểu quyết:</b> ${vote}</p>`;
  }
  function onRoomCanvasClick(e){
    const c=$('ncbV9ParliamentCanvas'),r=c.getBoundingClientRect();
    const x=(e.clientX-r.left)*ROOM_W/r.width,y=(e.clientY-r.top)*ROOM_H/r.height;
    let best=null,dist=Infinity;
    if(S.ncbV9PMHearing?.status==='active')mpPositions.forEach((p,i)=>{const d=Math.hypot(x-p.x,y-p.y);if(d<dist){dist=d;best=i;}});
    if(best!==null&&dist<42){selectedMP=best;(S.ncbV9MPs||[]).forEach(m=>m.selected=m.id===best);renderMPInfo(S.ncbV9MPs[best]);drawParliamentScene();}
  }

  function questionBank(reason){
    const r = String(reason||'').toLowerCase();
    const contextual = [];

    if(/dư luận|xã hội|biểu tình|bất ổn|ủng hộ/.test(r)){
      contextual.push(
        {prompt:`Trước làn sóng bất bình liên quan đến "${reason}", nghị sĩ đối lập cáo buộc Chính phủ xa rời đời sống người dân. Thủ tướng phản hồi thế nào?`,options:[
          {label:'Công khai kế hoạch đối thoại trực tiếp, tiếp thu kiến nghị và công bố điều chỉnh trong 1 tuần.',score:2},
          {label:'Thừa nhận thiếu sót truyền thông, giao các Bộ tổng hợp phản ánh của cử tri.',score:1},
          {label:'Cho rằng đây chỉ là phản ứng nhất thời của một bộ phận nhỏ.',score:-1},
          {label:'Khẳng định Chính phủ không có nghĩa vụ điều chỉnh theo sức ép đường phố.',score:-2}]},
        {prompt:'Một đại biểu dẫn khảo sát cho thấy niềm tin xã hội sụt giảm mạnh. Giải pháp ưu tiên ngay lúc này là gì?',options:[
          {label:'Cắt giảm chi tiêu hình thức, dồn nguồn lực hỗ trợ trực tiếp nhóm dễ tổn thương và công bố minh bạch.',score:2},
          {label:'Tổ chức họp báo giải thích định hướng dài hạn của Chính phủ.',score:1},
          {label:'Đề nghị chờ số liệu thống kê quý sau rồi mới bàn giải pháp.',score:0},
          {label:'Đặt nghi vấn về độ tin cậy của khảo sát và bác bỏ lo ngại của cử tri.',score:-2}]}
      );
    }
    if(/lạm phát|kinh tế|giá cả/.test(r)){
      contextual.push(
        {prompt:`Giá cả sinh hoạt leo thang do "${reason}". Nghị sĩ hỏi: Chính phủ kiểm soát lạm phát bằng công cụ nào mà không bóp nghẹt tăng trưởng?`,options:[
          {label:'Phối hợp chính sách tài khóa chặt chẽ, bình ổn mặt hàng thiết yếu và cắt bỏ thủ tục gây đội chi phí.',score:2},
          {label:'Tạm giãn một số khoản chi đầu tư công chưa cấp bách để giảm áp lực tiền tệ.',score:1},
          {label:'Khuyến nghị người dân tiết kiệm chi tiêu trong giai đoạn khó khăn.',score:-1},
          {label:'In thêm tiền hoặc mở rộng nợ công ồ ạt để bù đắp trực tiếp cho mọi doanh nghiệp.',score:-2}]},
        {prompt:'Một doanh nghiệp vừa và nhỏ phá sản hàng loạt vì chi phí đầu vào tăng. Trách nhiệm điều tiết thuộc về ai?',options:[
          {label:'Chính phủ nhận trách nhiệm điều tiết vĩ mô, công bố gói giảm gánh nặng thuế phí có mục tiêu.',score:2},
          {label:'Giao Bộ Kinh tế và Ngân hàng rà soát cơ chế tiếp cận vốn trong thời gian tới.',score:1},
          {label:'Cho rằng đây là hệ quả tất yếu của biến động thị trường thế giới.',score:0},
          {label:'Từ chối can thiệp vì cho rằng doanh nghiệp yếu kém phải tự đào thải.',score:-2}]}
      );
    }
    if(/ngân sách|nợ|đóng cửa|tài chính/.test(r)){
      contextual.push(
        {prompt:`Trước tình trạng "${reason}", Quốc hội lo ngại nguy cơ gián đoạn dịch vụ công thiết yếu. Phương án dự phòng của Thủ tướng là gì?`,options:[
          {label:'Công bố thứ tự ưu tiên bảo vệ y tế, an ninh, an sinh và đệ trình kế hoạch tái cơ cấu ngân sách minh bạch.',score:2},
          {label:'Đề nghị Quốc hội thông qua khoản tạm ứng khẩn cấp kèm báo cáo chi tiêu hàng tuần.',score:1},
          {label:'Tạm hoãn giải ngân toàn bộ và chờ nguồn thu tự phục hồi.',score:-1},
          {label:'Yêu cầu Quốc hội cấp quyền chi không giới hạn mà không cần giải trình chi tiết.',score:-2}]},
        {prompt:'Đại biểu phe Bảo thủ chất vấn: vì sao Chính phủ để thâm hụt kéo dài mà không siết kỷ luật chi tiêu từ sớm?',options:[
          {label:'Công khai các khoản đội vốn, xử lý trách nhiệm người phê duyệt và áp trần chi tiêu hành chính.',score:2},
          {label:'Giải trình rằng một phần chi vượt dự toán đến từ các tình huống khẩn cấp khách quan.',score:1},
          {label:'Khẳng định các nước khác cũng chịu áp lực ngân sách tương tự.',score:0},
          {label:'Quy trách nhiệm cho Quốc hội vì đã không phê duyệt đủ nguồn thu theo đề xuất cũ.',score:-2}]}
      );
    }
    if(/căng thẳng|chính sách|điều hành|bộ trưởng|bất tín nhiệm/.test(r)){
      contextual.push(
        {prompt:`Liên quan đến "${reason}", nhiều nghị sĩ cho rằng Nội các đang thiếu sự thống nhất nội bộ. Thủ tướng bảo đảm kỷ luật điều hành ra sao?`,options:[
          {label:'Thiết lập lại quy chế phối hợp, công khai trách nhiệm từng Bộ trưởng và sẵn sàng thay thế người yếu kém.',score:2},
          {label:'Tổ chức kiểm điểm nội bộ và báo cáo kết quả chỉnh đốn cho Quốc hội.',score:1},
          {label:'Cho rằng tranh luận gay gắt giữa các Bộ là dấu hiệu dân chủ bình thường.',score:0},
          {label:'Đổ lỗi hoàn toàn cho các Bộ trưởng đối lập và phủ nhận vai trò điều phối của mình.',score:-2}]}
      );
    }

    const general = [
      {prompt:'Một tài liệu rò rỉ trên báo chí cho thấy cảnh báo rủi ro đã được gửi lên bàn Thủ tướng từ trước nhưng không được xử lý kịp. Thủ tướng giải thích sao?',options:[
        {label:'Thừa nhận chậm trễ, công bố toàn bộ diễn biến xử lý và cam kết sửa quy trình tiếp nhận cảnh báo.',score:2},
        {label:'Nói rằng cảnh báo ban đầu chưa đủ dữ liệu kết luận nên cần thêm thời gian xác minh.',score:1},
        {label:'Đề nghị cơ quan điều tra tập trung tìm người rò rỉ tài liệu trước khi bàn nội dung.',score:-1},
        {label:'Phủ nhận hoàn toàn sự tồn tại của tài liệu dù báo chí đã đăng bản trích lục.',score:-2}]},
      {prompt:'Đại biểu phe Kỹ trị yêu cầu công bố các chỉ tiêu định lượng để Quốc hội giám sát trong 30 ngày tới. Thủ tướng có đồng ý không?',options:[
        {label:'Đồng ý và đề xuất 3 mốc chỉ số cụ thể kèm báo cáo công khai định kỳ mỗi tuần.',score:2},
        {label:'Chấp thuận nguyên tắc và sẽ gửi bộ chỉ tiêu sau khi thống nhất với các Bộ liên quan.',score:1},
        {label:'Chỉ cam kết định hướng chung vì tình hình thay đổi liên tục khó chốt số liệu.',score:0},
        {label:'Từ chối bị ràng buộc bởi chỉ tiêu của Quốc hội trong điều hành hành pháp.',score:-2}]},
      {prompt:'Một đại biểu đặt câu hỏi trực diện: "Nếu các cam kết hôm nay tiếp tục thất bại, Thủ tướng có sẵn sàng từ chức không?"',options:[
        {label:'Khẳng định chịu trách nhiệm chính trị cao nhất, sẵn sàng đặt tín nhiệm của mình trước Quốc hội.',score:2},
        {label:'Cam kết ưu tiên khắc phục hậu quả và tôn trọng mọi quyết định giám sát của Quốc hội.',score:1},
        {label:'Cho rằng câu hỏi mang tính giả định, hiện chưa cần thiết phải bàn tới chuyện từ chức.',score:0},
        {label:'Tuyên bố không ai có quyền ép mình rời chức khi nhiệm kỳ chưa kết thúc.',score:-2}]},
      {prompt:'Trước nghi vấn có lợi ích nhóm tác động vào quá trình ra quyết định, Thủ tướng cam kết minh bạch ở mức nào?',options:[
        {label:'Cho kiểm toán độc lập toàn bộ hồ sơ, công khai danh sách bên tham vấn và đình chỉ cá nhân vi phạm.',score:2},
        {label:'Giao thanh tra nội bộ rà soát lại quy trình và báo cáo kết luận sơ bộ.',score:1},
        {label:'Đề nghị đại biểu cung cấp bằng chứng cụ thể trước khi Chính phủ xem xét.',score:0},
        {label:'Cho rằng mọi nghi vấn chỉ là chiêu trò công kích chính trị của phe đối lập.',score:-2}]},
      {prompt:'Phe Dân túy đặt vấn đề: khi Chính phủ phải cắt giảm để ổn định, nhóm nào sẽ gánh chịu phần thiệt thòi trước?',options:[
        {label:'Ưu tiên cắt chi phí vận hành bộ máy hành chính và ưu đãi đặc quyền, bảo vệ người thu nhập thấp.',score:2},
        {label:'Phân bổ mức cắt giảm đồng đều giữa các ngành để đảm bảo công bằng.',score:1},
        {label:'Chưa công bố đối tượng cắt giảm cụ thể để tránh gây tâm lý lo lắng.',score:0},
        {label:'Cắt giảm các khoản phúc lợi cơ bản trước vì đây là nhóm chiếm tỷ trọng chi lớn nhất.',score:-2}]},
      {prompt:'Một nghị sĩ trẻ chất vấn về tầm nhìn dài hạn: Chính phủ đang "chữa cháy" từng tuần hay thực sự có chiến lược thoát khủng hoảng?',options:[
        {label:'Trình bày lộ trình 3 giai đoạn: ổn định trước mắt, cải cách thể chế và phục hồi bền vững.',score:2},
        {label:'Thừa nhận hiện phải ưu tiên xử lý tình huống cấp bách trước khi quay lại chiến lược dài hạn.',score:1},
        {label:'Nhắc lại các thành tựu cũ của Chính phủ để trấn an nghị trường.',score:0},
        {label:'Cho rằng việc lập kế hoạch dài hạn là vô ích khi Quốc hội liên tục gây áp lực.',score:-2}]}
    ];

    const picked = [
      ...shuffle(contextual).slice(0, 2),
      ...shuffle(general)
    ].slice(0, 5);

    // Đảo thứ tự 4 đáp án ở mỗi câu để người chơi phải đọc kỹ tình huống
    return picked.map(q => ({ prompt: q.prompt, options: shuffle(q.options) }));
  }
  function presentHearingPanel(){
    const panel=$('ncbV9HearingPanel');if(!panel)return;
    const h=S.ncbV9PMHearing;
    if(!h){panel.innerHTML='<h3>HOẠT ĐỘNG QUỐC HỘI</h3><p>Hiện chưa diễn ra phiên họp hoặc điều trần cần Thủ tướng tham dự. Phòng họp đang để trống; 30 nghị sĩ chỉ xuất hiện khi phiên điều trần Thủ tướng chính thức bắt đầu.</p>';return;}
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
    const m=$('ncbV9ParliamentModal');m.classList.add('open');roomOpen=true;selectedMP=null;
    $('ncbV9RoomSub').textContent=S.ncbV9PMHearing?.status==='active'?`TUẦN ${week()} · PHIÊN ĐIỀU TRẦN THỦ TƯỚNG · 30 NGHỊ SĨ`:`TUẦN ${week()} · PHÒNG HỌP QUỐC HỘI · CHƯA CÓ PHIÊN`; 
    drawParliamentScene();if(S.ncbV9PMHearing?.status!=='active')selectedMP=null;renderMPInfo(selectedMP!==null?S.ncbV9MPs[selectedMP]:null);presentHearingPanel();
    cancelAnimationFrame(roomRAF);
    const loop=()=>{if(!roomOpen)return;drawParliamentScene();roomRAF=requestAnimationFrame(loop)};
    roomRAF=requestAnimationFrame(loop);
  }
  function closeParliamentRoom(){roomOpen=false;cancelAnimationFrame(roomRAF);$('ncbV9ParliamentModal')?.classList.remove('open');}

  // -----------------------------------------------------------------------
  // B. Điều trần Bộ trưởng: chỉ vắng mặt, không có tương tác điều trần của người chơi.
  // -----------------------------------------------------------------------
  function isMinisterAway(m){const h=S.ncbV9ActiveMinisterHearing;if(!h||h.status!=='active'||Number(h.week)!==week()||!m)return false;const ids=Array.isArray(h.ministerIds)?h.ministerIds:(h.ministerId!==undefined?[h.ministerId]:[]);return ids.some(id=>Number(id)===Number(m.id));}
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
    const raw=Array.isArray(p.ministers)?p.ministers:[p];
    const entries=[];const seen=new Set();
    for(const item of raw){
      const id=Number(item?.ministerId??item?.id);
      if(!Number.isFinite(id)||seen.has(id))continue;
      const m=(S.ministers||[]).find(x=>x&&Number(x.id)===id);
      if(!m||m.vacant||m.dismissed||m.arrested||m.sealed)continue;
      entries.push({ministerId:m.id,policy:item.policy||p.policy||null});seen.add(id);
      if(entries.length===2)break;
    }
    S.ncbV9PendingMinisterHearing=null;
    if(!entries.length){persist();return;}
    S.ncbV9ActiveMinisterHearing={ministerId:entries[0].ministerId,ministerIds:entries.map(x=>x.ministerId),ministers:entries,week:week(),status:'active',summonedAtWeek:Number(p.createdWeek)||week()-1};
    S.ncbV9LastMinisterHearingWeek=week();
    entries.forEach(entry=>{
      const m=(S.ministers||[]).find(x=>x&&Number(x.id)===Number(entry.ministerId));
      if(!m)return;
      addV8Absence(m.role);
      log(`🏛️ <strong>QUỐC HỘI TRIỆU TẬP ĐIỀU TRẦN:</strong> Bộ trưởng ${m.name} – Bộ ${m.role} vắng mặt tại phiên họp Nội các tuần này để tham dự điều trần.`,'text-amber-300 font-bold');
      toast(`Quốc hội triệu tập Bộ trưởng ${m.name} tham dự phiên điều trần.`,true);
    });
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
  function currentDismissalRequest(){
    S.ncbV9DismissalQueue=Array.isArray(S.ncbV9DismissalQueue)?S.ncbV9DismissalQueue:[];
    if(S.ncbV9DismissalRequest&&S.ncbV9DismissalRequest.status!=='accepted'&&!S.ncbV9DismissalQueue.some(x=>Number(x.ministerId)===Number(S.ncbV9DismissalRequest.ministerId)))S.ncbV9DismissalQueue.unshift(S.ncbV9DismissalRequest);
    S.ncbV9DismissalRequest=S.ncbV9DismissalQueue[0]||null;
    return S.ncbV9DismissalRequest;
  }
  function hasDismissalRequest(){return !!currentDismissalRequest();}
  function queueDismissalRequest(req){
    if(!req)return;
    const q=S.ncbV9DismissalQueue=Array.isArray(S.ncbV9DismissalQueue)?S.ncbV9DismissalQueue:[];
    if(q.some(x=>Number(x.ministerId)===Number(req.ministerId)))return;
    q.push(req);S.ncbV9DismissalRequest=q[0]||null;
  }
  function advanceDismissalQueue(){
    const q=S.ncbV9DismissalQueue=Array.isArray(S.ncbV9DismissalQueue)?S.ncbV9DismissalQueue:[];
    if(q.length&&Number(q[0]?.ministerId)===Number(S.ncbV9DismissalRequest?.ministerId))q.shift();
    S.ncbV9DismissalRequest=q[0]||null;
  }
  function showDismissalRequest(){
    const req=currentDismissalRequest();if(!req||req.status==='accepted'||Number(req.lastRefusedWeek)===week())return;
    const m=(S.ministers||[]).find(x=>x&&Number(x.id)===Number(req.ministerId));
    if(!m){advanceDismissalQueue();persist();return;}
    createDecisionDOM();req.lastPromptWeek=week();
    const remaining=S.ncbV9DismissalQueue.length>1?`<p><b>Các yêu cầu miễn nhiệm đang chờ xử lý:</b> ${S.ncbV9DismissalQueue.length} Bộ trưởng.</p>`:'';
    $('ncbV9DecisionContent').innerHTML=`<div style="text-align:center;font-weight:bold;letter-spacing:.08em">QUỐC HỘI</div><h2 style="text-align:center">YÊU CẦU XEM XÉT MIỄN NHIỆM BỘ TRƯỞNG</h2><hr style="border:0;border-top:1px solid #b78a43;margin:10px 0"><p>Quốc hội thông báo phần giải trình của <b>${esc(m.name)}</b>, Bộ trưởng Bộ ${esc(m.role)}, không đạt yêu cầu. Quốc hội tiếp tục đề nghị Thủ tướng xem xét miễn nhiệm Bộ trưởng do không còn đủ tín nhiệm.</p><p>Đây là yêu cầu được nhắc lại trong tuần ${week()}. Thủ tướng có toàn quyền chấp thuận hoặc không chấp thuận.</p>${remaining}<p><b>Căng thẳng Quốc hội hiện tại:</b> ${Math.round(S.tension)}%<br><b>Mức giảm ngân sách nếu không chấp thuận:</b> ${budgetReductionRate()}% ngân sách hiện có trong tuần này.</p>`;
    $('ncbV9DecisionActions').innerHTML='<button type="button" id="ncbV9RejectDismissal">KHÔNG CHẤP THUẬN</button><button type="button" class="primary" id="ncbV9AcceptDismissal">CHẤP THUẬN MIỄN NHIỆM</button>';
    $('ncbV9RejectDismissal').onclick=rejectDismissal;
    $('ncbV9AcceptDismissal').onclick=acceptDismissal;
    $('ncbV9DecisionModal').classList.add('open');
  }
  function rejectDismissal(){
    const req=currentDismissalRequest();if(!req)return;
    if(Number(S.ncbV9TensionIncreaseWeek)!==week()){S.ncbV9TensionIncreaseWeek=week();S.ncbV9TensionIncreaseThisWeek=0;}
    const room=Math.max(0,19-(Number(S.ncbV9TensionIncreaseThisWeek)||0));
    const delta=room>0?randInt(1,room):0;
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
    const req=currentDismissalRequest();if(!req)return;
    const m=(S.ministers||[]).find(x=>x&&Number(x.id)===Number(req.ministerId));
    $('ncbV9DecisionModal')?.classList.remove('open');
    req.status='accepted';advanceDismissalQueue();
    if(m&&!m.vacant&&!m.dismissed&&!m.arrested){
      window.finishDismissal?.(m);
      log(`🏛️ <strong>CHẤP THUẬN YÊU CẦU QUỐC HỘI:</strong> Bộ trưởng ${m.name} – Bộ ${m.role} được miễn nhiệm sau khi giải trình không đạt yêu cầu.`,'text-emerald-300 font-bold');
    }
    window.updateUI?.();persist();
    if(currentDismissalRequest())setTimeout(showDismissalRequest,700);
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
    h.stage='voting';h.voteIndex=0;h.yesVotes=0;h.noVotes=0;h.abstainVotes=0;
    (S.ncbV9MPs||[]).forEach(mp=>mp.vote=null);
    presentHearingPanel();drawParliamentScene();
    const step=()=>{
      const mps=S.ncbV9MPs||[];
      if(h.voteIndex>=mps.length){finishMPVote();return;}
      const mp=mps[h.voteIndex];
      const sup=Number(mp.support)||50;
      const baseBias=PERSONALITY_BIAS[mp.personality]||0;
      const bias=mp.stance==='opposition'?Math.abs(baseBias):-Math.abs(baseBias);

      // Nghị sĩ trung lập (mức ủng hộ quanh 38–62) có xác suất bỏ phiếu trắng
      let abstainChance=0;
      const dist=Math.abs(sup-50);
      if(dist<=16){
        abstainChance=Math.max(8,36-dist*1.6);
        if(mp.personality==='Ôn hòa'||mp.personality==='Thực dụng')abstainChance+=10;
        if(mp.personality==='Cơ hội')abstainChance+=6;
        if(mp.personality==='Cứng rắn')abstainChance=Math.max(2,abstainChance-14);
      } else {
        abstainChance=mp.personality==='Cơ hội'?5:2;
      }

      if(Math.random()*100<abstainChance){
        mp.vote='abstain';h.abstainVotes++;
      }else{
        const yesChance=clamp(100-sup+bias,3,97);
        mp.vote=Math.random()*100<yesChance?'yes':'no';
        if(mp.vote==='yes')h.yesVotes++;else h.noVotes++;
      }
      h.voteIndex++;
      updateBoardHTML();if(roomOpen)drawParliamentScene();presentHearingPanel();
      setTimeout(step,110);
    };
    setTimeout(step,200);
  }
  function applyPMConsequences(h,survived){
    const valid=h.yesVotes+h.noVotes;
    const abstainTxt=h.abstainVotes?` (${h.abstainVotes} phiếu trắng)`:'';
    if(survived){
      const p=randInt(1,5),t=randInt(2,6),power=randInt(2,5);
      S.publicSupport=clamp(S.publicSupport+p);S.tension=clamp(S.tension-t);S.power=Math.max(0,Number(S.power||0)+power);
      const rep=clamp(Number(S.ncbGovernmentReputation??S.ncbV51Reputation??100)+randInt(2,5));S.ncbGovernmentReputation=rep;S.ncbV51Reputation=rep;
      h.resultText=`Nghị quyết bất tín nhiệm không đạt quá bán (${h.yesVotes} Thuận / ${h.noVotes} Chống${abstainTxt}). Dư luận +${p}, căng thẳng -${t}, quyền lực +${power}.`;
      return;
    }
    const supportRate=valid?h.noVotes/valid:0;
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
    h.resultText=`Quốc hội thông qua nghị quyết bất tín nhiệm (${h.yesVotes} Thuận / ${h.noVotes} Chống${abstainTxt}). Mức khủng hoảng ${severity==='mild'?'nhẹ':severity==='medium'?'trung bình':'nghiêm trọng'}: ngân sách -${b}% (${budgetLoss.toFixed(1)}), quyền lực -${p}, căng thẳng +${t}, dư luận -${u}, uy tín -${r}.`;
  }
  function finishMPVote(){
    const h=S.ncbV9PMHearing;if(!h||h.status!=='active')return;
    const valid=h.yesVotes+h.noVotes;
    // Chỉ tính trên số phiếu hợp lệ (Thuận/Chống). Phiếu trắng không tính vào mẫu số quá bán.
    const passed=valid>0 && h.yesVotes>h.noVotes;
    const survived=!passed;
    h.status=survived?'survived':'failed';h.stage='result';applyPMConsequences(h,survived);
    log(survived?`🏛️ <strong>THỦ TƯỚNG VƯỢT QUA BỎ PHIẾU TÍN NHIỆM:</strong> ${h.noVotes} Chống, ${h.yesVotes} Thuận, ${h.abstainVotes||0} phiếu trắng.`:`🚨 <strong>QUỐC HỘI THÔNG QUA NGHỊ QUYẾT BẤT TÍN NHIỆM:</strong> ${h.yesVotes} Thuận, ${h.noVotes} Chống, ${h.abstainVotes||0} phiếu trắng.`,survived?'text-emerald-300 font-bold':'text-rose-300 font-bold');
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
    const nextPMHearingWeek=week()+1,lastPMHearingWeek=Number(S.ncbV9LastPMHearingWeek)||0;
    if(lastPMHearingWeek>0&&nextPMHearingWeek-lastPMHearingWeek<3)return; // Tối đa một lần trong mỗi khoảng 3 tuần; lần đầu không bị khóa giả tạo.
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
    const vote=report?.vote;
    if(!policy||Number(policy.week)!==week()||Number(policy.sponsorId)===-1||!vote||vote.isNoConfidence||!vote.passed)return;
    const targetWeek=week()+1;
    const sponsor=(S.ministers||[]).find(x=>x&&Number(x.id)===Number(policy.sponsorId));
    if(!sponsor||sponsor.vacant||sponsor.dismissed||sponsor.arrested||sponsor.sealed)return;
    S.ncbV9MinisterPolicyHistory=Array.isArray(S.ncbV9MinisterPolicyHistory)?S.ncbV9MinisterPolicyHistory:[];
    // Lưu mọi chính sách đã được thông qua, kể cả trong tuần bị khóa tần suất, để có thể xét nhiều Bộ trưởng ở đợt kế tiếp.
    if(!S.ncbV9MinisterPolicyHistory.some(x=>Number(x.week)===week()&&Number(x.ministerId)===Number(sponsor.id)&&String(x.title)===String(policy.proposal||S.proposal||''))){
      S.ncbV9MinisterPolicyHistory.push({ministerId:sponsor.id,week:week(),title:String(policy.proposal||S.proposal||''),topic:policy.topic||S.topic||'',outcome:vote.outcome,used:false});
    }
    S.ncbV9MinisterPolicyHistory=S.ncbV9MinisterPolicyHistory.filter(x=>week()-Number(x.week||0)<=8);
    if(S.ncbV9PendingMinisterHearing||S.ncbV9ActiveMinisterHearing||hasDismissalRequest())return;
    // Quốc hội chỉ mở một đợt điều trần Bộ trưởng tối đa mỗi 2 tuần; mỗi đợt có 1 hoặc 2 người.
    const lastMinisterHearingWeek=Number(S.ncbV9LastMinisterHearingWeek)||0;
    if(lastMinisterHearingWeek>0&&targetWeek-lastMinisterHearingWeek<2)return;
    const latestByMinister=new Map();
    S.ncbV9MinisterPolicyHistory.filter(x=>!x.used&&week()-Number(x.week||0)<=6).forEach(x=>{
      const old=latestByMinister.get(Number(x.ministerId));if(!old||Number(x.week)>Number(old.week))latestByMinister.set(Number(x.ministerId),x);
    });
    const candidates=[];
    for(const [id,caseFile] of latestByMinister){
      const m=(S.ministers||[]).find(x=>x&&Number(x.id)===id);
      if(!m||m.vacant||m.dismissed||m.arrested||m.sealed)continue;
      const chance=ministerHearingChance(m,{title:caseFile.title,topic:caseFile.topic,outcome:caseFile.outcome});
      if(Math.random()*100<chance)candidates.push({ministerId:m.id,policy:{title:caseFile.title,topic:caseFile.topic,outcome:caseFile.outcome,probability:chance},caseFile});
    }
    if(!candidates.length)return;
    // Tối đa 2 Bộ trưởng. Nếu có nhiều hồ sơ đủ điều kiện, chọn ngẫu nhiên một hoặc hai.
    const ordered=shuffle(candidates);
    const count=ordered.length>1?randInt(1,2):1;
    const selected=ordered.slice(0,count);
    selected.forEach(x=>{
      S.ncbV9MinisterPolicyHistory.forEach(entry=>{if(Number(entry.ministerId)===Number(x.ministerId))entry.used=true;});
      x.caseFile.scheduledWeek=targetWeek;
    });
    S.ncbV9PendingMinisterHearing={ministers:selected.map(x=>({ministerId:x.ministerId,policy:x.policy})),week:targetWeek,createdWeek:week()};
    const names=selected.map(x=>(S.ministers||[]).find(m=>Number(m.id)===Number(x.ministerId))?.name||'Bộ trưởng').join(' và ');
    log(`📨 <strong>ĐỀ NGHỊ TRIỆU TẬP ĐIỀU TRẦN:</strong> Quốc hội dự kiến triệu tập ${selected.length} Bộ trưởng (${names}) trong tuần ${targetWeek}.`,'text-amber-300');
    toast(`Quốc hội dự kiến triệu tập ${selected.length} Bộ trưởng trong tuần tới.`,true);persist();
  }
  function resolveMinisterHearing(){
    const h=S.ncbV9ActiveMinisterHearing;if(!h||h.status!=='active'||Number(h.week)!==week())return;
    const entries=Array.isArray(h.ministers)?h.ministers:(h.ministerId!==undefined?[{ministerId:h.ministerId,policy:h.policy||null}]:[]);
    const results=[];
    entries.slice(0,2).forEach(entry=>{
      const m=(S.ministers||[]).find(x=>x&&Number(x.id)===Number(entry.ministerId));
      if(!m)return;
      let success=62+(Number(m.support||50)-50)*.22-(clamp(S.tension)-50)*.16-(50-clamp(S.publicSupport))*.12;
      if(m.scandal)success-=18;if(m.legalViolation)success-=10;
      success=clamp(success,18,86);
      const passed=Math.random()*100<success;
      results.push({m,passed,success,policy:entry.policy||null});
      if(passed){
        log(`🏛️ <strong>KẾT QUẢ ĐIỀU TRẦN BỘ TRƯỞNG:</strong> Quốc hội chấp nhận phần giải trình của Bộ trưởng ${m.name}. Bộ trưởng trở lại làm việc từ tuần tiếp theo.`,'text-emerald-300 font-bold');
        toast(`Quốc hội chấp nhận giải trình của Bộ trưởng ${m.name}.`);
      }else{
        queueDismissalRequest({ministerId:m.id,createdWeek:week(),status:'pending',lastPromptWeek:0,lastRefusedWeek:0,policy:entry.policy||null});
        log(`⚠️ <strong>GIẢI TRÌNH KHÔNG ĐẠT YÊU CẦU:</strong> Quốc hội đề nghị Thủ tướng xem xét miễn nhiệm Bộ trưởng ${m.name} – Bộ ${m.role}.`,'text-rose-300 font-bold');
        toast(`Quốc hội yêu cầu xem xét miễn nhiệm Bộ trưởng ${m.name}.`,true);
      }
    });
    h.status='completed';h.results=results.map(x=>({ministerId:x.m.id,passed:x.passed,successChance:x.success}));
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
    if(hasDismissalRequest()&&Number(currentDismissalRequest()?.lastRefusedWeek)!==week())setTimeout(showDismissalRequest,950);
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
    const wrap=function(data){const out=oldLoad.apply(this,arguments);if(out){ensureState(false);syncMPFactionAlignment(true);setTimeout(()=>{restoreHearingAttendance();mountParliamentButton();refreshParliamentButton();if(S.ncbV9PMHearing?.status==='active'){openParliamentRoom();if(S.ncbV9PMHearing.stage==='voting')startMPVote()}if(hasDismissalRequest()&&Number(currentDismissalRequest()?.lastRefusedWeek)!==week())showDismissalRequest()},100)}return out};wrap.__ncbV9Load=true;window.loadGameFromObject=wrap;
  }
  function restoreHearingAttendance(){const h=S.ncbV9ActiveMinisterHearing;if(!h||h.status!=='active'||Number(h.week)!==week())return;const ids=Array.isArray(h.ministerIds)?h.ministerIds:(h.ministerId!==undefined?[h.ministerId]:[]);ids.forEach(id=>addV8Absence(roleOfMinister(id)));}

  function mountParliamentButton(){
    const nav=$('ncbV6Nav');if(!nav)return;
    let b=$('ncbV9ParliamentBtn');
    if(!b){b=document.createElement('button');b.id='ncbV9ParliamentBtn';b.type='button';b.textContent='🏛️ PHÒNG QUỐC HỘI';b.addEventListener('click',openParliamentRoom);nav.appendChild(b);}
    refreshParliamentButton();
  }
  function refreshParliamentButton(){
    const b=$('ncbV9ParliamentBtn');if(!b)return;
    const urgent=!!S.ncbV9PendingPMHearing||S.ncbV9PMHearing?.status==='active'||hasDismissalRequest();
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
    version:'9.2',status:'loaded',openParliamentRoom,closeParliamentRoom,
    getMPs:()=>S.ncbV9MPs,showAbsenceLetter,processFinalizedWeek,
    getMinisterHearing:()=>S.ncbV9ActiveMinisterHearing,
    getMinisterHearings:()=>S.ncbV9ActiveMinisterHearing?(S.ncbV9ActiveMinisterHearing.ministers||[{ministerId:S.ncbV9ActiveMinisterHearing.ministerId,policy:S.ncbV9ActiveMinisterHearing.policy||null}]):[],
    getPMHearing:()=>S.ncbV9PMHearing
  };
  if(window.NCBV6)window.NCBV6.version='9.2';
  if(window.NCBV8Patch)window.NCBV8Patch.version='9.2';
  console.info('[NCB V9.2] Phòng Quốc hội Pixel Art đã được dựng trực tiếp bằng Canvas; không phụ thuộc ảnh nền.');
})();

/* NỘI CÁC BÓNG ĐÊM — V9.4 PARLIAMENT MINIMAL DARK & FULL-SCALE
 * Thay thế hoàn toàn khối V9.3 ở cuối file upgrade.js.
 */
(function () {
  'use strict';
  const S = window.state;
  const $ = id => document.getElementById(id);
  if (!S || !window.NCBV9Patch) return;

  document.getElementById('ncbV93CompactCSS')?.remove();
  const compactCSS = document.createElement('style');
  compactCSS.id = 'ncbV94MinimalCSS';
  compactCSS.textContent = `
    #ncbV9ParliamentModal {
      position: fixed;
      inset: 0;
      z-index: 16020;
      display: none;
      background: #120f0c;
      padding: 6px;
      box-sizing: border-box;
      font-family: Arial, sans-serif;
      color: #e6dcc8;
    }
    #ncbV9ParliamentModal.open { display: flex; }

    #ncbV9ParliamentModal .ncb9-shell {
      width: 100%;
      height: 100%;
      max-height: calc(100dvh - 12px);
      display: grid;
      grid-template-rows: 42px minmax(0, 1fr);
      gap: 6px;
      background: #1a1612;
      border: 2px solid #59472c;
      padding: 6px;
      box-sizing: border-box;
      overflow: hidden;
    }

    #ncbV9ParliamentModal .ncb9-head {
      position: static !important;
      display: flex !important;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 0 8px !important;
      background: #14110e;
      border: 1px solid #3f3425;
      color: #e6dcc8;
      pointer-events: auto !important;
    }
    #ncbV9ParliamentModal .ncb9-head-left {
      display: flex;
      align-items: baseline;
      gap: 10px;
      min-width: 0;
    }
    #ncbV9ParliamentModal .ncb9-title {
      background: none !important;
      border: 0 !important;
      padding: 0 !important;
      font: 25px/1 'VT323', monospace !important;
      color: #d9b86c !important;
      white-space: nowrap;
    }
    #ncbV9ParliamentModal .ncb9-sub {
      background: none !important;
      padding: 0 !important;
      font: 12px/1 Arial, sans-serif !important;
      color: #9e9078 !important;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    #ncbV9ParliamentModal .ncb9-top-score {
      display: flex;
      align-items: center;
      gap: 6px;
      font: 17px/1 'VT323', monospace;
      white-space: nowrap;
    }
    #ncbV9ParliamentModal .ncb9-badge-yes {
      background: #4f1c1c; color: #f5c2c2; padding: 3px 8px; border: 1px solid #8a3636;
    }
    #ncbV9ParliamentModal .ncb9-badge-no {
      background: #173d2b; color: #bce6cf; padding: 3px 8px; border: 1px solid #2e6e4e;
    }
    #ncbV9ParliamentModal .ncb9-badge-pend {
      background: #2b251e; color: #cfc3ab; padding: 3px 8px; border: 1px solid #4d4234;
    }
    #ncbV9ParliamentModal .ncb9-close {
      background: #29221a !important;
      border: 1px solid #634f34 !important;
      color: #e6dcc8 !important;
      padding: 4px 12px !important;
      min-height: 28px !important;
      font: 17px/1 'VT323', monospace !important;
      cursor: pointer;
    }
    #ncbV9ParliamentModal .ncb9-close:hover { background: #3b3024 !important; }

    #ncbV9ParliamentModal .ncb9-main {
      display: grid !important;
      grid-template-columns: minmax(0, 1fr) 290px;
      gap: 6px;
      min-height: 0;
      height: 100%;
      overflow: hidden !important;
    }

    /* Fix phóng to canvas tối đa theo màn hình laptop mà vẫn giữ tỷ lệ 960:580 */
    #ncbV9ParliamentModal .ncb9-scene-wrap {
      position: relative !important;
      inset: auto !important;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      background: #171410 !important;
      border: 1px solid #3f3425 !important;
      padding: 6px !important;
      min-width: 0;
      min-height: 0;
      overflow: hidden;
    }
    #ncbV9ParliamentCanvas {
      width: 100% !important;
      height: calc(100% - 22px) !important;
      max-width: 100% !important;
      max-height: calc(100% - 22px) !important;
      object-fit: contain !important;
      image-rendering: pixelated;
      background: transparent !important;
      display: block;
    }
    #ncbV9ParliamentModal .ncb9-legend {
      height: 20px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 14px;
      font-size: 11px;
      color: #a89b82 !important;
      white-space: nowrap;
    }

    /* Cột phải tối giản tối màu, chữ tương phản cao */
    #ncbV9ParliamentModal .ncb9-side {
      position: static !important;
      width: auto !important;
      height: 100%;
      min-height: 0;
      display: flex !important;
      flex-direction: column !important;
      gap: 6px !important;
      background: #14110e !important;
      border: 1px solid #3f3425 !important;
      padding: 6px !important;
      box-shadow: none !important;
      overflow: hidden !important;
      box-sizing: border-box;
    }
    #ncbV9Tabs {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 4px;
      flex: 0 0 auto;
    }
    #ncbV9Tabs button {
      border: 1px solid #3f3425;
      background: #221d17;
      color: #b5a78e;
      font: 17px/1 'VT323', monospace;
      padding: 6px 4px;
      cursor: pointer;
    }
    #ncbV9Tabs button:hover {
      background: #2e261e;
      color: #e6dcc8;
    }
    #ncbV9Tabs button.active {
      background: #382e22;
      color: #e0be70;
      border-color: #9e7e46;
    }
    #ncbV9ParliamentModal .ncb9-tab-pane {
      display: none;
      flex: 1 1 auto;
      min-height: 0;
      overflow-y: auto;
    }
    #ncbV9ParliamentModal .ncb9-tab-pane.active { display: block; }
    #ncbV9ParliamentModal .ncb9-card {
      margin: 0 !important;
      padding: 10px !important;
      background: #1c1814 !important;
      border: 1px solid #382e22 !important;
      color: #ddd2bc !important;
      box-shadow: none !important;
    }
    #ncbV9ParliamentModal .ncb9-card h3 {
      font: 20px/1.1 'VT323', monospace !important;
      color: #d9b86c !important;
      margin: 0 0 8px !important;
      border-bottom: 1px solid #382e22;
      padding-bottom: 4px;
    }
    #ncbV9ParliamentModal .ncb9-card p {
      color: #cfc3ab !important;
      font-size: 12.5px !important;
      line-height: 1.45 !important;
    }
    #ncbV9ParliamentModal .ncb9-faction-row {
      color: #ddd2bc !important;
    }
    #ncbV9ParliamentModal .ncb9-track {
      background: #2b251e !important;
      border-color: #4a3f30 !important;
    }
    #ncbV9ParliamentModal .ncb9-answer {
      background: #262018 !important;
      border: 1px solid #4d3f2c !important;
      color: #e8dec8 !important;
      padding: 7px 8px !important;
      margin: 5px 0 !important;
      font-size: 12px !important;
      line-height: 1.35 !important;
    }
    #ncbV9ParliamentModal .ncb9-answer:hover {
      background: #362c20 !important;
      border-color: #9e7e46 !important;
    }

    @media (max-width: 820px) {
      #ncbV9ParliamentModal .ncb9-main {
        grid-template-columns: 1fr !important;
        grid-template-rows: minmax(0, 56%) minmax(0, 44%);
      }
      #ncbV9ParliamentModal .ncb9-sub { display: none; }
      #ncbV9ParliamentModal .ncb9-top-score { font-size: 15px; gap: 4px; }
    }
  `;
  document.head.appendChild(compactCSS);

  function upgradeParliamentLayout() {
    const m = $('ncbV9ParliamentModal');
    if (!m || m.dataset.ncbV94 === '1') return;
    m.dataset.ncbV94 = '1';

    const head = m.querySelector('.ncb9-head');
    if (head) {
      const title = m.querySelector('.ncb9-title');
      const sub = $('ncbV9RoomSub');
      const closeBtn = $('ncbV9RoomClose');

      const left = document.createElement('div');
      left.className = 'ncb9-head-left';
      if (title) left.appendChild(title);
      if (sub) left.appendChild(sub);

      const score = document.createElement('div');
      score.className = 'ncb9-top-score';
      score.id = 'ncbV9TopScore';
     score.innerHTML =
        '<span class="ncb9-badge-yes">T: <b id="v93Yes">0</b></span>' +
        '<span class="ncb9-badge-no">C: <b id="v93No">0</b></span>' +
        '<span style="background:#262f3a;color:#cbd5e1;padding:3px 7px;border:1px solid #64748b">Trắng: <b id="v93Abs">0</b></span>' +
        '<span class="ncb9-badge-pend">Chưa: <b id="v93Pend">30</b></span>';

      head.innerHTML = '';
      head.appendChild(left);
      head.appendChild(score);
      if (closeBtn) {
        closeBtn.textContent = 'ĐÓNG ✕';
        head.appendChild(closeBtn);
      }
    }

    const side = m.querySelector('.ncb9-side');
    const board = $('ncbV9BoardHTML');
    const mpInfo = $('ncbV9MPInfo');
    const hearing = $('ncbV9HearingPanel');

    if (side && board && mpInfo && hearing) {
      const tabs = document.createElement('div');
      tabs.id = 'ncbV9Tabs';
      tabs.innerHTML =
        '<button type="button" data-tab="hearing" class="active">ĐIỀU TRẦN</button>' +
        '<button type="button" data-tab="mp">HỒ SƠ</button>' +
        '<button type="button" data-tab="board">PHE PHÁI</button>';

      hearing.classList.add('ncb9-tab-pane', 'active');
      mpInfo.classList.add('ncb9-tab-pane');
      board.classList.add('ncb9-tab-pane');

      side.innerHTML = '';
      side.appendChild(tabs);
      side.appendChild(hearing);
      side.appendChild(mpInfo);
      side.appendChild(board);

      tabs.addEventListener('click', e => {
        const btn = e.target.closest('button[data-tab]');
        if (!btn) return;
        const t = btn.dataset.tab;
        tabs.querySelectorAll('button').forEach(b => b.classList.toggle('active', b === btn));
        hearing.classList.toggle('active', t === 'hearing');
        mpInfo.classList.toggle('active', t === 'mp');
        board.classList.toggle('active', t === 'board');
      });

      $('ncbV9ParliamentCanvas')?.addEventListener('click', () => {
        if (S.ncbV9PMHearing?.status !== 'active') return;
        setTimeout(() => {
          const mpBtn = tabs.querySelector('button[data-tab="mp"]');
          if (mpBtn) mpBtn.click();
        }, 0);
      });
    }
  }

function syncTopScore() {
    const mps = Array.isArray(S.ncbV9MPs) ? S.ncbV9MPs : [];
    let y = 0, n = 0, a = 0, p = 0;
    mps.forEach(mp => {
      if (mp.vote === 'yes') y++;
      else if (mp.vote === 'no') n++;
      else if (mp.vote === 'abstain') a++;
      else p++;
    });
    if ($('v93Yes')) $('v93Yes').textContent = y;
    if ($('v93No')) $('v93No').textContent = n;
    if ($('v93Abs')) $('v93Abs').textContent = a;
    if ($('v93Pend')) $('v93Pend').textContent = p;
  }

  const origOpen = window.NCBV9Patch.openParliamentRoom;
  if (typeof origOpen === 'function') {
    window.NCBV9Patch.openParliamentRoom = function () {
      const r = origOpen.apply(this, arguments);
      upgradeParliamentLayout();
      syncTopScore();
      return r;
    };
  }

  setInterval(() => {
    if ($('ncbV9ParliamentModal')?.classList.contains('open')) {
      upgradeParliamentLayout();
      syncTopScore();
    }
  }, 200);

  document.addEventListener('click', e => {
    if (e.target.closest('#ncbV9ParliamentBtn')) {
      setTimeout(() => { upgradeParliamentLayout(); syncTopScore(); }, 0);
    }
  }, true);

  console.info('[NCB V9.4] Minimal Dark & Full-Scale Parliament UI loaded.');
})();
/* NỘI CÁC BÓNG ĐÊM — V9.5 FIX CABINET ROOM FIT LAPTOP
 * Tự thu gọn nhẹ thanh trên và ép khung phòng họp vừa khít 1 màn hình laptop,
 * đảm bảo luôn nhìn thấy trọn vẹn 14 Bộ trưởng và thanh nút bấm phía dưới.
 */
(function () {
  'use strict';
  document.getElementById('ncbV95CabinetFitCSS')?.remove();
  const css = document.createElement('style');
  css.id = 'ncbV95CabinetFitCSS';
  css.textContent = `
    /* Cho phép cuộn dọc dự phòng nếu màn hình quá thấp, không bao giờ cắt mất nút */
    html, body {
      overflow-y: auto !important;
      overflow-x: hidden !important;
      min-height: 100dvh;
    }

    /* Thu gọn nhẹ thanh menu 5 nút để nhường chỗ cho phòng họp */
    #ncbV6Nav {
      gap: 4px !important;
      margin-top: 4px !important;
      margin-bottom: 4px !important;
      padding: 4px 6px !important;
    }
    #ncbV6Nav button {
      padding: 5px 6px !important;
      min-height: 32px !important;
      font-size: 16px !important;
    }

    /* Ép khung phòng họp và canvas co giãn theo chiều cao màn hình laptop */
    #canvasWrapper {
      max-height: calc(100dvh - 215px) !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      overflow: hidden !important;
    }
    #gameCanvas {
      width: auto !important;
      height: auto !important;
      max-width: 100% !important;
      max-height: calc(100dvh - 215px) !important;
      object-fit: contain !important;
    }

    /* Đảm bảo thanh nút bấm phía dưới luôn nổi rõ, gọn gàng, không bị che */
    #actionBarMobile {
      position: relative !important;
      z-index: 30 !important;
      padding: 6px !important;
      margin-top: 4px !important;
      gap: 6px !important;
      flex-wrap: wrap !important;
      background: #14110e !important;
      border-top: 1px solid #3f3425 !important;
    }
    #actionBarMobile button {
      padding: 6px 10px !important;
      min-height: 36px !important;
      font-size: 16px !important;
    }

    /* Thu gọn hộp biểu quyết để không đè quá sát mép dưới phòng họp */
    #canvasWrapper #votingBanner {
      top: 52% !important;
    }
    #canvasWrapper #playerVoteBox {
      bottom: 8px !important;
      top: auto !important;
      padding: 8px 10px !important;
    }

    /* Màn hình laptop rất thấp (ví dụ 1366x768) */
    @media (max-height: 760px) and (min-width: 900px) {
      #canvasWrapper,
      #gameCanvas {
        max-height: calc(100dvh - 195px) !important;
      }
      #ncbV6Nav button {
        padding: 4px 6px !important;
        min-height: 28px !important;
        font-size: 15px !important;
      }
      #actionBarMobile button {
        padding: 4px 8px !important;
        min-height: 32px !important;
        font-size: 15px !important;
      }
    }
  `;
  document.head.appendChild(css);
  console.info('[NCB V9.5] Cabinet Room Laptop Fit loaded.');
})();
/* NỘI CÁC BÓNG ĐÊM — V10.2 PRESS BRIEFING ROOM (TOP-DOWN 16 REPORTERS · 5 TURNS)
 * Thay thế toàn bộ khối V10.1 ở cuối file upgrade.js. Không đụng vào index.html.
 */
(function () {
  'use strict';
  const S = window.state;
  const $ = id => document.getElementById(id);
  if (!S || !Array.isArray(S.ministers)) return;

  // Gỡ bản cũ nếu có
  document.getElementById('ncbV10PressCSS')?.remove();
  document.getElementById('ncbV10PressModal')?.remove();

  const MAX_TURNS = 5;
  const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, Number(v) || 0));
  const randInt = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
  const shuffle = a => { const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plain = v => String(v ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const week = () => Number(S.round) || 1;
  const log = (msg, color = 'text-sky-300') => window.addLog?.(msg, color);
  const toast = (msg, urgent = false) => window.pushToast?.(msg, urgent);
  const persist = () => { try { window.saveGameToStorage?.(); } catch (_) {} };

  function ensurePressState() {
    if (S.ncbV10PressGoodwill === undefined || S.ncbV10PressGoodwill === null) S.ncbV10PressGoodwill = 50;
    if (S.ncbV10PressLastWeek === undefined) S.ncbV10PressLastWeek = 0;
    if (S.ncbV10PressAvoidStreak === undefined) S.ncbV10PressAvoidStreak = 0;
    if (!S.ncbV10PressSession) S.ncbV10PressSession = null;
    S.ncbV10PressGoodwill = clamp(S.ncbV10PressGoodwill);
  }
  ensurePressState();

  // -----------------------------------------------------------------------
  // 1. Nhóm phóng viên & 16 ghế (4 hàng x 2 bên, hành lang đỏ ở giữa)
  // -----------------------------------------------------------------------
  const REPORTER_TYPES = {
    neutral: { name: 'Báo Trung lập', color: '#60a5fa', dark: '#1e3a5f', tag: 'TRUNG LẬP' },
    invest:  { name: 'Báo Điều tra',  color: '#ef4444', dark: '#5c1d1d', tag: 'ĐIỀU TRA' },
    econ:    { name: 'Báo Kinh tế',   color: '#eab308', dark: '#59420d', tag: 'KINH TẾ' },
    civil:   { name: 'Báo Dân sinh',  color: '#2dd4bf', dark: '#134e4a', tag: 'DÂN SINH' }
  };
  const REPORTER_NAMES = [
    'Minh Anh', 'Quốc Huy', 'Thảo Vy', 'Đức Mạnh', 'Hải Đăng', 'Ngọc Trâm',
    'Tuấn Vũ', 'Phương Linh', 'Anh Khoa', 'Khánh Hà', 'Gia Bảo', 'Thu Hà',
    'Hoàng Nam', 'Lan Chi', 'Trọng Nhân', 'Bảo Ngọc'
  ];

  const SEATS = [];
  const rowsY = [278, 344, 412, 478];
  const leftCols = [150, 290];
  const rightCols = [670, 810];
  let seatId = 0;
  rowsY.forEach((y, ri) => {
    const scale = 0.88 + ri * 0.06;
    leftCols.forEach(x => SEATS.push({ id: seatId++, x, y, scale, side: 'left', row: ri }));
    rightCols.forEach(x => SEATS.push({ id: seatId++, x, y, scale, side: 'right', row: ri }));
  });

  const REAR_CAMERAS = [
    { x: 105, y: 552 }, { x: 350, y: 556 },
    { x: 610, y: 556 }, { x: 855, y: 552 }
  ];

  function generateReporters() {
    const basePool = ['invest', 'invest', 'invest', 'invest', 'econ', 'econ', 'econ', 'econ', 'civil', 'civil', 'civil', 'civil', 'neutral', 'neutral', 'neutral', 'neutral'];
    const typePool = shuffle(basePool);
    const names = shuffle(REPORTER_NAMES);
    const skins = ['#f0c8a4', '#e7b995', '#d9a47e', '#f2d0b2', '#c98e6b'];
    const hairs = ['#1e1a18', '#3b2618', '#4a3a2c', '#1a202c', '#5c4028'];
    const coats = ['#2b3544', '#37302c', '#2c3e3a', '#3d2c36', '#282c34', '#402c22', '#263847'];
    return SEATS.map((_, i) => ({
      id: i,
      name: names[i] || `Phóng viên ${i + 1}`,
      type: typePool[i],
      skin: skins[(i * 3 + 1) % skins.length],
      hair: hairs[(i * 5 + 2) % hairs.length],
      coat: coats[(i * 2 + 3) % coats.length],
      raisingHand: false,
      asked: false
    }));
  }

  function assignRaisedHands(session) {
    const available = session.reporters.filter(r => !r.asked);
    if (!available.length) return;
    available.forEach(r => r.raisingHand = false);
    const count = Math.min(available.length, randInt(4, 6));
    const chosen = [];
    if (hasUrgentPressTrigger()) {
      const inv = available.find(r => r.type === 'invest');
      if (inv) chosen.push(inv);
    }
    shuffle(available.filter(r => !chosen.includes(r))).slice(0, count - chosen.length).forEach(r => chosen.push(r));
    chosen.forEach(r => r.raisingHand = true);
  }

  function hasUrgentPressTrigger() {
    const hasScandal = (S.ministers || []).some(m => m && !m.vacant && !m.dismissed && !m.arrested && m.scandal);
    return !!(hasScandal || Number(S.inflation) >= 12 || Number(S.publicSupport) < 35 || Number(S.ncbV8SituationStage) >= 3 || S.ncb2PressActive);
  }

  // -----------------------------------------------------------------------
  // 2. Ngân hàng câu hỏi đa dạng
  // -----------------------------------------------------------------------
  function buildQuestion(type, session) {
    const scandalM = (S.ministers || []).find(m => m && !m.vacant && !m.dismissed && !m.arrested && m.scandal);
    const inf = Number(S.inflation || 0).toFixed(1);
    const bud = Math.round(Number(S.budget || 0));
    const pub = Math.round(Number(S.publicSupport || 0));

    if (session.trapPending) {
      session.trapPending = false;
      const prevTopic = session.trapTopic || 'phát ngôn trước đó';
      return {
        isFollowUp: true,
        topic: 'truy vấn ngược',
        prompt: `[TRUY VẤN NGƯỢC] Ngay tại phòng họp báo, chúng tôi nhận được tài liệu nội bộ mâu thuẫn với câu trả lời vừa rồi về "${prevTopic}". Ngài có muốn đính chính không?`,
        options: shuffle([
          { label: 'Thừa nhận thông tin chưa đầy đủ, xin lỗi công chúng và công bố bản giải trình chính xác.', style: 'Minh bạch', pub: 10, ten: -5, pow: -4, gw: 12, trap: false },
          { label: 'Giải thích tài liệu rò rỉ là bản dự thảo cũ, cam kết công khai bản cuối trong tuần này.', style: 'Kỹ trị', pub: 3, ten: -1, pow: -1, gw: 4, trap: false },
          { label: 'Tạm dừng trả lời về tài liệu này cho đến khi pháp chế xác minh nguồn gốc.', style: 'Ngoại giao', pub: -4, ten: 3, pow: 0, gw: -6, trap: false },
          { label: 'Bác bỏ tài liệu là cắt ghép và cảnh báo sẽ xử lý người tung tin.', style: 'Cứng rắn', pub: -12, ten: 10, pow: 2, gw: -14, trap: false }
        ])
      };
    }

    const bank = {
      invest: [
        {
          topic: scandalM ? `scandal Bộ ${scandalM.role}` : 'tài liệu rò rỉ',
          prompt: scandalM
            ? `Dư luận xôn xao trước nghi vấn sai phạm liên quan đến Bộ trưởng ${scandalM.name} (Bộ ${scandalM.role}). Chính phủ sẽ bao che hay xử lý dứt điểm?`
            : 'Một tập hồ sơ nội bộ bị rò rỉ cho thấy cảnh báo rủi ro bị gác lại nhiều tuần. Ai phải chịu trách nhiệm?',
          options: [
            { label: 'Công khai toàn bộ diễn biến, kiểm tra độc lập và không có vùng cấm.', style: 'Minh bạch', pub: 9, ten: -4, pow: -3, gw: 10, trap: false },
            { label: 'Khẳng định thanh tra nội bộ đã vào cuộc và sẽ công bố kết luận đúng quy trình.', style: 'Kỹ trị', pub: 4, ten: -1, pow: 0, gw: 3, trap: false },
            { label: 'Từ chối bình luận chi tiết khi vụ việc đang trong giai đoạn rà soát.', style: 'Ngoại giao', pub: -3, ten: 3, pow: 0, gw: -5, trap: false },
            { label: 'Phủ nhận hoàn toàn cáo buộc và cho rằng đây là chiến dịch bôi nhọ.', style: 'Cứng rắn', pub: -7, ten: 7, pow: 3, gw: -10, trap: true }
          ]
        },
        {
          topic: 'lợi ích nhóm',
          prompt: 'Có nguồn tin cho rằng một số quyết định gần đây chịu tác động từ nhóm lợi ích thân hữu trong Nội các. Phản hồi của Chính phủ là gì?',
          options: [
            { label: 'Sẵn sàng công khai danh sách đơn vị tham vấn và quy trình bỏ phiếu để báo chí giám sát.', style: 'Minh bạch', pub: 8, ten: -4, pow: -3, gw: 9, trap: false },
            { label: 'Dẫn quy chế minh bạch hiện hành và nhấn mạnh mọi đề án đều qua thẩm định nhiều vòng.', style: 'Kỹ trị', pub: 3, ten: 0, pow: 0, gw: 2, trap: false },
            { label: 'Đề nghị báo chí cung cấp tài liệu cụ thể gửi về văn phòng Chính phủ.', style: 'Ngoại giao', pub: -2, ten: 2, pow: 0, gw: -4, trap: false },
            { label: 'Khẳng định không tồn tại lợi ích nhóm và yêu cầu ngừng lan truyền tin đồn thất thiệt.', style: 'Cứng rắn', pub: -6, ten: 6, pow: 2, gw: -8, trap: true }
          ]
        }
      ],
      econ: [
        {
          topic: 'lạm phát cao',
          prompt: `Lạm phát đang ở mức ${inf}%. Giá sinh hoạt tăng mạnh, Chính phủ có biện pháp gì ngay trong tuần tới?`,
          options: [
            { label: 'Thừa nhận áp lực giá cả, công bố gói bình ổn thiết yếu và siết chi tiêu hành chính.', style: 'Minh bạch', pub: 8, ten: -4, pow: -2, gw: 7, trap: false },
            { label: 'Đưa số liệu kiểm soát cung tiền và lộ trình hạ nhiệt lạm phát theo từng quý.', style: 'Kỹ trị', pub: 4, ten: -2, pow: 0, gw: 4, trap: false },
            { label: 'Khuyến nghị người dân và doanh nghiệp chủ động cân đối chi tiêu.', style: 'Ngoại giao', pub: -3, ten: 3, pow: 0, gw: -4, trap: false },
            { label: 'Khẳng định sức mua vẫn ổn định, tăng giá chỉ do tâm lý thị trường.', style: 'Cứng rắn', pub: -7, ten: 6, pow: 2, gw: -8, trap: true }
          ]
        },
        {
          topic: 'ngân sách nhà nước',
          prompt: `Quỹ ngân sách còn khoảng ${bud}. Các chuyên gia cảnh báo nguy cơ thiếu hụt chi thường xuyên. Quan điểm của Chính phủ?`,
          options: [
            { label: 'Công khai ưu tiên chi cho y tế, an sinh, an ninh và cắt giảm chi hình thức.', style: 'Minh bạch', pub: 7, ten: -3, pow: -2, gw: 8, trap: false },
            { label: 'Giải thích cơ cấu thu–chi và đề xuất giãn các hạng mục chưa cấp bách.', style: 'Kỹ trị', pub: 4, ten: -1, pow: 0, gw: 3, trap: false },
            { label: 'Chờ báo cáo cân đối tài khóa cuối kỳ rồi mới công bố phương án.', style: 'Ngoại giao', pub: -2, ten: 2, pow: 0, gw: -3, trap: false },
            { label: 'Gạt bỏ lo ngại cạn ngân sách, khẳng định vẫn dư sức chi mọi mục tiêu.', style: 'Cứng rắn', pub: -6, ten: 6, pow: 2, gw: -9, trap: true }
          ]
        }
      ],
      civil: [
        {
          topic: 'đời sống & dư luận',
          prompt: `Tỷ lệ ủng hộ Chính phủ đang ở mức ${pub}%. Liệu Nội các có đang mất kết nối với bức xúc thực tế của người dân?`,
          options: [
            { label: 'Nhận lỗi phản ứng chậm, mở kênh đối thoại trực tiếp và báo cáo hàng tuần.', style: 'Minh bạch', pub: 9, ten: -5, pow: -2, gw: 8, trap: false },
            { label: 'Cam kết đo lường lại mức hài lòng với từng nhóm dịch vụ công.', style: 'Kỹ trị', pub: 4, ten: -2, pow: 0, gw: 4, trap: false },
            { label: 'Chính phủ luôn lắng nghe nhưng cần thêm thời gian để chính sách ngấm.', style: 'Ngoại giao', pub: -1, ten: 1, pow: 0, gw: -2, trap: false },
            { label: 'Cho rằng dư luận giảm chủ yếu do truyền thông khuếch đại sự cố.', style: 'Cứng rắn', pub: -7, ten: 7, pow: 1, gw: -10, trap: true }
          ]
        },
        {
          topic: 'biểu tình & trật tự',
          prompt: 'Nếu tình trạng tụ tập phản đối tiếp tục kéo dài, Chính phủ ưu tiên đối thoại nhượng bộ hay dùng biện pháp cứng rắn giữ trật tự?',
          options: [
            { label: 'Ưu tiên đối thoại công khai, tôn trọng kiến nghị chính đáng của người dân.', style: 'Minh bạch', pub: 8, ten: -5, pow: -2, gw: 7, trap: false },
            { label: 'Phân loại rõ yêu sách hợp pháp để xử lý, đồng thời giữ trật tự theo pháp luật.', style: 'Kỹ trị', pub: 4, ten: -2, pow: 0, gw: 3, trap: false },
            { label: 'Sẽ cân nhắc tùy diễn biến thực tế và chưa chốt phương án cụ thể.', style: 'Ngoại giao', pub: -2, ten: 2, pow: 0, gw: -3, trap: false },
            { label: 'Cảnh báo sẵn sàng huy động lực lượng trấn áp ngay nếu còn gây sức ép.', style: 'Cứng rắn', pub: -8, ten: 9, pow: 3, gw: -9, trap: false }
          ]
        }
      ],
      neutral: [
        {
          topic: 'tiến độ điều hành',
          prompt: 'Có nhiều ý kiến trái chiều về hiệu quả điều hành của Nội các. Ngài đánh giá điểm mạnh và điểm yếu lớn nhất hiện nay là gì?',
          options: [
            { label: 'Nêu rõ các mục tiêu còn chậm và gắn trách nhiệm trực tiếp từng đầu mối.', style: 'Minh bạch', pub: 6, ten: -3, pow: -1, gw: 7, trap: false },
            { label: 'Tổng hợp các chỉ số đạt được cùng hạng mục đang tái phân bổ nguồn lực.', style: 'Kỹ trị', pub: 4, ten: -1, pow: 0, gw: 4, trap: false },
            { label: 'Tình hình còn nhiều biến số, sẽ tổng kết đầy đủ vào kỳ họp tới.', style: 'Ngoại giao', pub: 0, ten: 1, pow: 0, gw: -2, trap: false },
            { label: 'Khẳng định mọi quyết sách đều đúng, khó khăn chỉ do yếu tố bên ngoài.', style: 'Cứng rắn', pub: -4, ten: 4, pow: 2, gw: -6, trap: true }
          ]
        },
        {
          topic: 'mâu thuẫn nội bộ',
          prompt: 'Các nhà quan sát nhận thấy sự chia rẽ giữa các phe trong Nội các ngày càng lộ rõ. Điều này có làm tê liệt việc thông qua chính sách không?',
          options: [
            { label: 'Thừa nhận có khác biệt nhưng cam kết công khai quy chế thống nhất và giữ kỷ luật chung.', style: 'Minh bạch', pub: 6, ten: -3, pow: -2, gw: 6, trap: false },
            { label: 'Giải thích tranh luận giúp hoàn thiện đề án trước khi trình biểu quyết cuối.', style: 'Kỹ trị', pub: 4, ten: -1, pow: 0, gw: 3, trap: false },
            { label: 'Từ chối bình luận về các thảo luận nội bộ chưa được công bố chính thức.', style: 'Ngoại giao', pub: -1, ten: 2, pow: 0, gw: -3, trap: false },
            { label: 'Bác bỏ thông tin chia rẽ và chỉ trích báo chí tự suy diễn từ tin đồn.', style: 'Cứng rắn', pub: -5, ten: 5, pow: 2, gw: -8, trap: true }
          ]
        }
      ]
    };
    const list = bank[type] || bank.neutral;
    const picked = list[randInt(0, list.length - 1)];
    return { isFollowUp: false, topic: picked.topic, prompt: picked.prompt, options: shuffle(picked.options) };
  }

  // Tính điểm năng lực thực tế của Bộ trưởng (có thưởng đúng chuyên môn)
  function calcMinisterCompetence(m) {
    let score = 52;
    const sup = Number(m?.support);
    const loy = Number(m?.loyalty);
    if (!Number.isNaN(sup)) score += (sup - 50) * 0.45;
    if (!Number.isNaN(loy)) score += (loy - 50) * 0.25;
    if (m?.scandal) score -= 24;
    if (m?.role) {
      if (/tài chính|kinh tế|công thương/i.test(m.role) && Number(S.inflation) >= 12) score += 8;
      if (/y tế|lao động|giáo dục|văn hóa/i.test(m.role) && Number(S.publicSupport) < 35) score += 8;
      if (/an ninh|quốc phòng|nội vụ/i.test(m.role) && Number(S.ncbV8SituationStage) >= 3) score += 8;
    }
    return clamp(Math.round(score), 15, 92);
  }

  // -----------------------------------------------------------------------
  // 3. CSS & DOM
  // -----------------------------------------------------------------------
  const css = document.createElement('style');
  css.id = 'ncbV10PressCSS';
  css.textContent = `
    #ncbV10PressModal {
      position: fixed; inset: 0; z-index: 16030; display: none;
      background: #100e0b; padding: 6px; box-sizing: border-box;
      font-family: Arial, sans-serif; color: #e6dcc8;
    }
    #ncbV10PressModal.open { display: flex; }
    #ncbV10PressModal .p10-shell {
      width: 100%; height: 100%; max-height: calc(100dvh - 12px);
      display: grid; grid-template-rows: 42px minmax(0, 1fr); gap: 6px;
      background: #181410; border: 2px solid #7a623c; padding: 6px;
      box-sizing: border-box; overflow: hidden;
    }
    #ncbV10PressModal .p10-head {
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      padding: 0 8px; background: #14171c; border: 1px solid #3c4d63;
    }
    #ncbV10PressModal .p10-title { font: 24px/1 'VT323', monospace; color: #93c5fd; white-space: nowrap; }
    #ncbV10PressModal .p10-sub { font: 12px/1 Arial, sans-serif; color: #94a3b8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    #ncbV10PressModal .p10-metrics { display: flex; align-items: center; gap: 6px; font: 16px/1 'VT323', monospace; white-space: nowrap; }
    #ncbV10PressModal .p10-pill { padding: 3px 7px; border: 1px solid #3b4b5e; background: #1e293b; color: #e2e8f0; }
    #ncbV10PressModal .p10-close {
      background: #29221a; border: 1px solid #7a623c; color: #f1e5cd;
      padding: 4px 12px; font: 17px/1 'VT323', monospace; cursor: pointer;
    }
    #ncbV10PressModal .p10-close:hover { background: #3b3024; }
    #ncbV10PressModal .p10-main {
      display: grid; grid-template-columns: minmax(0, 1fr) 310px; gap: 6px;
      min-height: 0; height: 100%; overflow: hidden;
    }
    #ncbV10PressModal .p10-scene-wrap {
      position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center;
      background: #12151a; border: 1px solid #3c4d63; padding: 6px; min-width: 0; min-height: 0; overflow: hidden;
    }
    #ncbV10PressCanvas {
      width: 100%; height: calc(100% - 22px); max-width: 100%; max-height: calc(100% - 22px);
      object-fit: contain; image-rendering: pixelated; cursor: pointer; display: block;
    }
    #ncbV10PressModal .p10-legend {
      height: 20px; display: flex; align-items: center; justify-content: center; gap: 12px;
      font-size: 11px; color: #cbd5e1; white-space: nowrap;
    }
    #ncbV10PressModal .p10-dot { display: inline-block; width: 9px; height: 9px; margin-right: 4px; vertical-align: middle; }
    #ncbV10PressModal .p10-side {
      display: flex; flex-direction: column; gap: 6px; min-height: 0;
      background: #14171c; border: 1px solid #3c4d63; padding: 6px; overflow: hidden; box-sizing: border-box;
    }
    #p10Tabs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; flex: 0 0 auto; }
    #p10Tabs button {
      border: 1px solid #3c4d63; background: #1e242e; color: #94a3b8;
      font: 17px/1 'VT323', monospace; padding: 6px 4px; cursor: pointer;
    }
    #p10Tabs button.active { background: #263f63; color: #dbeafe; border-color: #60a5fa; }
    #ncbV10PressModal .p10-pane { display: none; flex: 1 1 auto; min-height: 0; overflow-y: auto; }
    #ncbV10PressModal .p10-pane.active { display: block; }
    #ncbV10PressModal .p10-card {
      padding: 10px; background: #181e27; border: 1px solid #334357; color: #dbe4ee;
    }
    #ncbV10PressModal .p10-card h3 {
      font: 20px/1.1 'VT323', monospace; color: #93c5fd; margin: 0 0 8px;
      border-bottom: 1px solid #334357; padding-bottom: 4px;
    }
    #ncbV10PressModal .p10-card p { font-size: 12.5px; line-height: 1.45; margin: 5px 0; color: #cbd5e1; }
    #ncbV10PressModal .p10-btn {
      display: block; width: 100%; text-align: left; padding: 8px 9px; margin: 5px 0;
      background: #1f2a38; border: 1px solid #3d526b; color: #e2e8f0;
      font-size: 12px; line-height: 1.35; cursor: pointer;
    }
    #ncbV10PressModal .p10-btn:hover { background: #2a3a4f; border-color: #60a5fa; }
    #ncbV10PressModal .p10-primary {
      text-align: center; background: #1d4ed8; border-color: #93c5fd; color: #fff;
      font: 19px/1 'VT323', monospace; padding: 9px;
    }
    #ncbV10PressModal .p10-danger {
      text-align: center; background: #5c1d1d; border-color: #f87171; color: #fee2e2;
      font: 17px/1 'VT323', monospace; padding: 7px; margin-top: 8px;
    }
    #ncbV10PressModal .p10-danger:hover { background: #7f1d1d; }
    #ncbV10PressModal .p10-gw-track { height: 10px; background: #0f172a; border: 1px solid #334155; margin: 6px 0; overflow: hidden; }
    #ncbV10PressModal .p10-gw-fill { height: 100%; transition: width .25s ease; }
    #ncbV10PressModal .p10-news-item {
      border-left: 3px solid #60a5fa; background: #1e2632; padding: 6px 8px; margin: 6px 0; font-size: 12px; line-height: 1.4;
    }
    #ncbV10PressModal .p10-slip { border-left-color: #ef4444 !important; background: #2b1818 !important; color: #fecaca !important; }
    #ncbV10PressBtn.p10-alert {
      background: linear-gradient(#2563eb, #1e3a8a) !important; color: #fff !important;
      border-color: #93c5fd !important; animation: p10Pulse 1.3s ease-in-out infinite;
    }
    @keyframes p10Pulse { 50% { filter: brightness(1.3); } }
    @media (max-width: 820px) {
      #ncbV10PressModal .p10-main { grid-template-columns: 1fr; grid-template-rows: minmax(0, 54%) minmax(0, 46%); }
      #ncbV10PressModal .p10-sub { display: none; }
    }
  `;
  document.head.appendChild(css);

  let modalOpen = false, rafId = 0, autoTimer = null, finishTimeout = null;
  let flashEvent = { active: false, camIdx: 0, start: 0, duration: 220 };

  function createDOM() {
    if ($('ncbV10PressModal')) return;
    const m = document.createElement('div');
    m.id = 'ncbV10PressModal';
    m.innerHTML = `
      <div class="p10-shell" role="dialog" aria-modal="true" aria-label="Phòng họp báo Chính phủ">
        <div class="p10-head">
          <div style="display:flex;align-items:baseline;gap:10px;min-width:0">
            <div class="p10-title">PHÒNG HỌP BÁO CHÍNH PHỦ</div>
            <div class="p10-sub" id="p10Sub">16 PHÓNG VIÊN · TỐI ĐA ${MAX_TURNS} CÂU HỎI</div>
          </div>
          <div class="p10-metrics">
            <span class="p10-pill">Dư luận: <b id="p10Pub">0%</b></span>
            <span class="p10-pill">Thiện cảm BC: <b id="p10Gw">50%</b></span>
            <span class="p10-pill">Lượt: <b id="p10Turn">0/${MAX_TURNS}</b></span>
          </div>
          <button type="button" class="p10-close" id="p10Close">ĐÓNG ✕</button>
        </div>
        <div class="p10-main">
          <div class="p10-scene-wrap">
            <canvas id="ncbV10PressCanvas" width="960" height="580"></canvas>
            <div class="p10-legend">
              <span><i class="p10-dot" style="background:#ef4444"></i>Điều tra</span>
              <span><i class="p10-dot" style="background:#eab308"></i>Kinh tế</span>
              <span><i class="p10-dot" style="background:#2dd4bf"></i>Dân sinh</span>
              <span><i class="p10-dot" style="background:#60a5fa"></i>Trung lập</span>
            </div>
          </div>
          <div class="p10-side">
            <div id="p10Tabs">
              <button type="button" data-p10tab="qa" class="active">CHẤT VẤN</button>
              <button type="button" data-p10tab="news">TIN TUẦN</button>
              <button type="button" data-p10tab="press">BÁO CHÍ</button>
            </div>
            <div id="p10PaneQA" class="p10-pane active"></div>
            <div id="p10PaneNews" class="p10-pane"></div>
            <div id="p10PanePress" class="p10-pane"></div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(m);
    $('p10Close').onclick = closePressRoom;
    m.addEventListener('click', e => { if (e.target === m) closePressRoom(); });
    $('ncbV10PressCanvas').addEventListener('click', onCanvasClick);

    $('p10Tabs').addEventListener('click', e => {
      const btn = e.target.closest('button[data-p10tab]');
      if (!btn) return;
      const t = btn.dataset.p10tab;
      $('p10Tabs').querySelectorAll('button').forEach(b => b.classList.toggle('active', b === btn));
      $('p10PaneQA').classList.toggle('active', t === 'qa');
      $('p10PaneNews').classList.toggle('active', t === 'news');
      $('p10PanePress').classList.toggle('active', t === 'press');
    });
  }

  // -----------------------------------------------------------------------
  // 4. Vẽ NPC kiểu Bộ trưởng (pixel-art)
  // -----------------------------------------------------------------------
  function drawMinisterStyleNPC(c, x, y, scale, opt) {
    c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(scale, scale);
    const R = (rx, ry, rw, rh, col) => { c.fillStyle = col; c.fillRect(rx, ry, rw, rh); };
    c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(-13, 18, 26, 5);
    R(-12, 0, 24, 18, opt.coat || '#2b3544');
    R(-4, 0, 8, 9, '#f8fafc');
    if (opt.tie) R(-1, 2, 2, 7, opt.tie);
    R(-9, -18, 18, 18, opt.skin || '#ecc4a0');
    R(-10, -21, 20, 7, opt.hair || '#261e19');
    R(-10, -16, 3, 7, opt.hair || '#261e19');
    R(7, -16, 3, 7, opt.hair || '#261e19');
    if (opt.showFace) {
      R(-5, -10, 2, 3, '#1e293b'); R(3, -10, 2, 3, '#1e293b');
      R(-3, -4, 6, 2, opt.mouth || '#9f5249');
    }
    c.restore();
  }

  // -----------------------------------------------------------------------
  // 5. Vẽ Canvas 2D — Màu sắc & bố cục theo ảnh mẫu (Xanh lam / Kem vàng / Thảm đỏ)
  // -----------------------------------------------------------------------
  function drawScene() {
    const c = $('ncbV10PressCanvas')?.getContext('2d');
    if (!c) return;
    const W = 960, H = 580, now = Date.now(), t = now / 1000;
    const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    const T = (txt, x, y, size = 10, col = '#ffffff', align = 'center') => { c.fillStyle = col; c.font = `bold ${size}px monospace`; c.textAlign = align; c.fillText(txt, x, y); };
    const P = (pts, col, stroke = null) => { c.fillStyle = col; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; c.stroke(); } };

    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.imageSmoothingEnabled = false;

    // 1. Tường kem vàng + phông xanh lam giữa (không cờ)
    R(0, 0, W, 212, '#efe3bc'); R(0, 0, W, 12, '#d8c48d'); R(0, 204, W, 8, '#c5ab6f');
    R(205, 0, 550, 212, '#3d72d9'); R(205, 0, 550, 10, '#2e5ab5');
    for (let gx = 240; gx < 720; gx += 12) {
      for (let gy = 26; gy < 168; gy += 12) {
        if ((Math.sin(gx * 0.04) + Math.cos(gy * 0.06)) > 0.25) R(gx, gy, 5, 3, 'rgba(255,255,255,0.18)');
      }
    }
    T('PHÒNG HỌP BÁO CHÍNH PHỦ', 480, 44, 21, '#ffffff');
    c.fillStyle = '#d4af37'; c.beginPath(); c.ellipse(480, 86, 86, 26, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#1e429f'; c.beginPath(); c.ellipse(480, 86, 81, 22, 0, 0, Math.PI * 2); c.fill();
    R(448, 86, 64, 10, '#e8d089'); R(456, 75, 48, 11, '#f3dfa1');
    for (let px = 460; px <= 496; px += 9) R(px, 78, 4, 8, '#8a6b2e');
    R(474, 71, 12, 4, '#f3dfa1');

    function drawCurtain(x, w) {
      R(x, 0, w, 212, '#e6d59e');
      for (let fx = x + 6; fx < x + w; fx += 14) { R(fx, 0, 6, 212, '#d5be7b'); R(fx + 6, 0, 3, 212, '#f5eccd'); }
      R(x - 2, 130, w + 4, 8, '#c2a65f');
    }
    drawCurtain(148, 62); drawCurtain(750, 62);

    [72, 888].forEach(sx => {
      R(sx - 6, 62, 12, 22, '#cbb070'); R(sx - 10, 48, 20, 14, '#fff7dc'); R(sx - 14, 84, 28, 4, '#b89a56');
      c.fillStyle = 'rgba(255,245,200,0.16)'; c.beginPath(); c.arc(sx, 58, 30, 0, Math.PI * 2); c.fill();
    });

    // 2. Bục phát biểu & người đứng bục
    const session = S.ncbV10PressSession;
    R(360, 198, 240, 18, '#6e492e'); R(366, 196, 228, 5, '#8c603e'); R(355, 212, 250, 16, '#8f2222');
    if (session) {
      drawMinisterStyleNPC(c, 480, 162, 1.38, {
        coat: session.isPM ? '#1e293b' : '#2f5e8f', tie: '#b91c1c',
        skin: session.speakerSkin || '#ecc4a0', hair: session.speakerHair || '#241c17',
        showFace: true,
        mouth: session.stage === 'auto' ? (Math.sin(t * 14) > 0 ? '#6b2723' : '#9f5249') : '#8c4c43'
      });
    }
    P([[432, 174], [528, 174], [520, 226], [440, 226]], '#3c68a8', '#70492c');
    R(430, 169, 100, 7, '#754c2e'); R(448, 185, 64, 16, '#5c91db');
    T('HỌP BÁO', 480, 196, 7, '#ffffff');
    R(452, 157, 2, 14, '#1e293b'); R(449, 155, 6, 4, '#0f172a');
    R(506, 157, 2, 14, '#1e293b'); R(503, 155, 6, 4, '#0f172a');

    // 3. Sàn khán phòng & thảm đỏ giữa
    R(0, 226, W, 354, '#d9cdb2');
    for (let y = 232; y < 580; y += 28) R(0, y, W, 1, 'rgba(110,92,60,0.16)');
    for (let x = 0; x < W; x += 56) R(x, 226, 1, 354, 'rgba(110,92,60,0.12)');
    R(398, 226, 164, 354, '#8f2222'); R(408, 226, 144, 354, '#a62929');
    R(413, 226, 3, 354, '#d9b85b'); R(544, 226, 3, 354, '#d9b85b');
    for (let dy = 248; dy < 570; dy += 34) {
      [444, 480, 516].forEach(dx => {
        P([[dx, dy - 7], [dx + 8, dy], [dx, dy + 7], [dx - 8, dy]], '#d9b85b');
        P([[dx, dy - 3], [dx + 4, dy], [dx, dy + 3], [dx - 4, dy]], '#a62929');
      });
    }

    // 4. 16 phóng viên ngồi 2 bên hành lang
    const reporters = session?.reporters || [];
    const activeRepId = session?.selectedReporterId;
    SEATS.forEach((seat, i) => {
      const rep = reporters[i];
      const s = seat.scale, x = seat.x, y = seat.y;
      const info = rep ? REPORTER_TYPES[rep.type] : REPORTER_TYPES.neutral;

      c.save(); c.translate(x, y); c.scale(s, s);
      R(-30, -28, 60, 14, '#7d5634'); R(-28, -26, 56, 4, '#9c6e44'); R(-18, -25, 14, 8, '#f8fafc');
      R(-21, -2, 42, 30, '#6e4326'); R(-17, 2, 34, 22, '#e3cfa1'); R(-17, 2, 34, 4, '#c7b079');
      c.restore();

      if (rep) {
        drawMinisterStyleNPC(c, x, y + 2, s, { coat: rep.coat, skin: rep.skin, hair: rep.hair, showFace: false });
        R(x - 16 * s, y + 18 * s, 32 * s, 7 * s, info.dark);
        R(x - 15 * s, y + 19 * s, 30 * s, 5 * s, info.color);

        if (session?.stage === 'pick' && rep.raisingHand) {
          const bob = Math.sin(t * 5.2 + i) * 3;
          c.strokeStyle = info.color; c.lineWidth = 2;
          c.beginPath(); c.arc(x + 18 * s, y - 24 * s + bob, 11 * s, 0, Math.PI * 2); c.stroke();
          R(x + 14 * s, y - 30 * s + bob, 8 * s, 14 * s, rep.skin);
          R(x - 28 * s, y - 42 * s + bob, 56 * s, 12 * s, info.dark);
          T(info.tag, x, y - 33 * s + bob, 7, '#fff');
        }
        if (activeRepId === rep.id) {
          c.strokeStyle = '#60a5fa'; c.lineWidth = 2.5;
          c.strokeRect(x - 26 * s, y - 28 * s, 52 * s, 54 * s);
        }
      }
    });

    // 5. Dãy máy ảnh phía sau & đèn flash chiếu từ sau lên sân khấu
    if (!flashEvent.active && Math.random() < (hasUrgentPressTrigger() ? 0.055 : 0.018)) {
      flashEvent = { active: true, camIdx: randInt(0, REAR_CAMERAS.length - 1), start: now, duration: 220 };
    }
    REAR_CAMERAS.forEach((cam, ci) => {
      R(cam.x - 12, cam.y + 8, 24, 5, '#1e293b'); R(cam.x - 3, cam.y - 4, 6, 14, '#0f172a');
      R(cam.x - 14, cam.y - 16, 28, 15, '#1f2937'); R(cam.x - 5, cam.y - 20, 10, 6, '#64748b');

      if (flashEvent.active && flashEvent.camIdx === ci) {
        const p = (now - flashEvent.start) / flashEvent.duration;
        if (p >= 1) flashEvent.active = false;
        else {
          const alpha = Math.sin(p * Math.PI);
          c.save();
          c.globalAlpha = 0.22 * alpha; c.fillStyle = '#ffffff';
          c.beginPath(); c.moveTo(cam.x, cam.y - 20); c.lineTo(360, 120); c.lineTo(600, 120); c.closePath(); c.fill();
          c.globalAlpha = 0.9 * alpha; c.beginPath(); c.arc(cam.x, cam.y - 20, 16, 0, Math.PI * 2); c.fill();
          c.globalAlpha = 0.14 * alpha; R(310, 20, 340, 195, '#e0f2fe');
          c.restore();
        }
      }
    });

    // 6. Thanh tiến trình khi Bộ trưởng tự họp báo
    if (session?.stage === 'auto') {
      const pct = clamp(((now - session.autoStart) / session.autoDuration) * 100);
      R(160, 12, 640, 32, 'rgba(15,23,42,0.88)');
      c.strokeStyle = session.lastWasSlip ? '#ef4444' : '#60a5fa'; c.lineWidth = 1.5; c.strokeRect(160, 12, 640, 32);
      T(session.autoCaption || `${session.speakerName} đang trả lời chất vấn báo chí...`, 480, 30, 10.5, session.lastWasSlip ? '#fecaca' : '#e0f2fe');
      R(170, 36, 620, 4, '#1e293b');
      R(170, 36, 6.2 * pct, 4, session.lastWasSlip ? '#ef4444' : '#60a5fa');
    }

    c.restore();
  }

  function onCanvasClick(e) {
    const s = S.ncbV10PressSession;
    if (!s || s.stage !== 'pick' || s.autoMode) return;
    const c = $('ncbV10PressCanvas'), r = c.getBoundingClientRect();
    const x = (e.clientX - r.left) * 960 / r.width;
    const y = (e.clientY - r.top) * 580 / r.height;

    let hit = null, best = Infinity;
    SEATS.forEach((seat, i) => {
      const rep = s.reporters[i];
      if (!rep || !rep.raisingHand) return;
      const d = Math.hypot(x - seat.x, y - (seat.y - 10 * seat.scale));
      if (d < 44 * seat.scale && d < best) { best = d; hit = rep; }
    });
    if (!hit) return;

    const hadInvest = s.reporters.some(rep => rep.raisingHand && rep.type === 'invest');
    if (hadInvest && hit.type !== 'invest') {
      S.ncbV10PressAvoidStreak = (Number(S.ncbV10PressAvoidStreak) || 0) + 1;
      if (S.ncbV10PressAvoidStreak >= 2) {
        S.ncbV10PressGoodwill = clamp(S.ncbV10PressGoodwill - 4);
        toast('Báo chí phàn nàn vì né câu hỏi điều tra (-4 thiện cảm).', true);
      }
    } else if (hit.type === 'invest') {
      S.ncbV10PressAvoidStreak = 0;
    }

    hit.raisingHand = false; hit.asked = true;
    s.selectedReporterId = hit.id;
    s.currentQuestion = buildQuestion(hit.type, s);
    s.stage = 'answer';
    renderSidePanels(); drawScene();
  }

  // -----------------------------------------------------------------------
  // 6. Render 3 tab bên phải
  // -----------------------------------------------------------------------
  function renderSidePanels() {
    ensurePressState();
    const s = S.ncbV10PressSession;
    if ($('p10Pub')) $('p10Pub').textContent = `${Math.round(S.publicSupport)}%`;
    if ($('p10Gw')) $('p10Gw').textContent = `${Math.round(S.ncbV10PressGoodwill)}%`;
    if ($('p10Turn')) $('p10Turn').textContent = s ? `${s.answered}/${s.maxTurns}` : `0/${MAX_TURNS}`;

    const qa = $('p10PaneQA');
    if (qa) {
      if (!s) {
        const already = Number(S.ncbV10PressLastWeek) === week();
        const urgent = hasUrgentPressTrigger();
        const ministers = (S.ministers || []).filter(m => m && !m.vacant && !m.dismissed && !m.arrested && !m.sealed);
        qa.innerHTML = `
          <div class="p10-card">
            <h3>CHỌN NGƯỜI PHÁT NGÔN</h3>
            ${already
              ? '<p>Chính phủ đã tổ chức họp báo trong tuần này. Bạn vẫn có thể xem <b>TIN TUẦN</b> và <b>BÁO CHÍ</b>.</p>'
              : `<p>${urgent ? '⚠️ <b>Báo chí đang gây sức ép!</b> Họp báo khẩn miễn phí quyền lực.' : 'Chủ động họp báo (tốn <b>6 quyền lực</b>).'}</p>
                 <p style="font-size:11.5px;color:#94a3b8">• <b>Thủ tướng:</b> Tự chọn phóng viên & trả lời tối đa ${MAX_TURNS} câu (×1.5 tác động).<br>• <b>Bộ trưởng:</b> Tự động trả lời ${MAX_TURNS} câu (~15s), vẫn chạy ngầm nếu đóng bảng.</p>
                 <button type="button" class="p10-btn p10-primary" data-p10-start="pm">THỦ TƯỚNG ĐĂNG ĐÀN</button>
                 <div style="max-height:230px;overflow-y:auto;margin-top:6px">
                   ${ministers.map(m => {
                     const comp = calcMinisterCompetence(m);
                     return `<button type="button" class="p10-btn" data-p10-start="${m.id}">Bộ trưởng <b>${esc(m.name)}</b> (${esc(m.role)})<br><span style="color:#94a3b8;font-size:11px">Năng lực ứng biến: <b>${comp}%</b></span>${m.scandal ? ' <span style="color:#f87171">[SCANDAL · Dễ lỡ lời]</span>' : ''}</button>`;
                   }).join('')}
                 </div>`
            }
          </div>`;
      } else if (s.stage === 'auto') {
        const remain = Math.max(0, Math.ceil((s.autoDuration - (Date.now() - s.autoStart)) / 1000));
        qa.innerHTML = `
          <div class="p10-card">
            <h3>BỘ TRƯỞNG ĐANG CHỦ TRÌ</h3>
            <p><b>${esc(s.speakerName)}</b> đang tự đối đáp (${s.answered}/${s.maxTurns} câu). Đóng cửa sổ vẫn sẽ chạy ngầm và báo kết quả.</p>
            <p>Năng lực: <b>${s.competence}%</b> · Còn lại: <b style="color:#93c5fd">${remain}s</b></p>
            <div style="margin-top:6px">
              ${(s.autoLogs || []).map(item => `<div class="p10-news-item ${item.slip ? 'p10-slip' : ''}">${esc(item.text)}</div>`).join('')}
            </div>
            <button type="button" class="p10-btn p10-danger" id="p10CutShortBtn">⏹ NGẮT HỌP BÁO SỚM (-6 Thiện cảm BC)</button>
          </div>`;
      } else if (s.stage === 'pick') {
        qa.innerHTML = `
          <div class="p10-card">
            <h3>CHỌN PHÓNG VIÊN</h3>
            <p>Người phát ngôn: <b>${esc(s.speakerName)}</b> (×1.5 tác động).</p>
            <p>Lượt <b>${s.answered + 1}/${s.maxTurns}</b>: Hãy <b>nhấn vào phóng viên đang giơ tay</b> trên màn hình.</p>
            ${s.trapPending ? '<p style="color:#fca5a5">⚠️ Có thể bị hỏi truy vấn ngược về phát ngôn trước!</p>' : ''}
            ${s.lastFeedback ? `<div class="p10-news-item">${esc(s.lastFeedback)}</div>` : ''}
            <button type="button" class="p10-btn p10-danger" id="p10CutShortBtn">⏹ NGẮT HỌP BÁO SỚM (-6 Thiện cảm BC)</button>
          </div>`;
      } else if (s.stage === 'answer' && s.currentQuestion) {
        const rep = s.reporters.find(r => r.id === s.selectedReporterId);
        const info = rep ? REPORTER_TYPES[rep.type] : REPORTER_TYPES.neutral;
        const q = s.currentQuestion;
        qa.innerHTML = `
          <div class="p10-card">
            <h3>${q.isFollowUp ? 'TRUY VẤN NGƯỢC' : `CÂU HỎI ${s.answered + 1}/${s.maxTurns}`}</h3>
            <p><b style="color:${info.color}">${info.name}</b> (${esc(rep?.name || '')}):</p>
            <p style="color:#f8fafc">${esc(q.prompt)}</p>
            <div style="margin-top:8px">
              ${q.options.map((o, idx) => `<button type="button" class="p10-btn" data-p10-ans="${idx}"><b>[${o.style}]</b> ${esc(o.label)}</button>`).join('')}
            </div>
            <button type="button" class="p10-btn p10-danger" id="p10CutShortBtn">⏹ NGẮT HỌP BÁO SỚM (-6 Thiện cảm BC)</button>
          </div>`;
      } else if (s.stage === 'done') {
        qa.innerHTML = `
          <div class="p10-card">
            <h3>${s.endedEarly ? 'ĐÃ NGẮT HỌP BÁO SỚM' : 'KẾT THÚC HỌP BÁO'}</h3>
            <p>Tổng kết tuần <b>${week()}</b> (${esc(s.speakerName)}, ${s.answered}/${s.maxTurns} câu):</p>
            <p>Dư luận: <b>${s.totalPub >= 0 ? '+' : ''}${s.totalPub}</b><br>
               Căng thẳng: <b>${s.totalTen >= 0 ? '+' : ''}${s.totalTen}</b><br>
               Thiện cảm báo chí: <b>${s.totalGw >= 0 ? '+' : ''}${s.totalGw}</b></p>
            ${(s.autoLogs || []).length ? `<div style="margin:6px 0">${s.autoLogs.map(item => `<div class="p10-news-item ${item.slip ? 'p10-slip' : ''}">${esc(item.text)}</div>`).join('')}</div>` : ''}
            <button type="button" class="p10-btn p10-primary" id="p10FinishBtn">HOÀN TẤT & ĐÓNG</button>
          </div>`;
      }
    }

    const news = $('p10PaneNews');
    if (news) {
      const reports = Array.isArray(S.ncbV6WeekReports) ? S.ncbV6WeekReports.slice(-3).reverse() : [];
      const events = Array.isArray(S.ncbV6Events) ? S.ncbV6Events.slice(-5).reverse() : [];
      const reportHTML = reports.map(r => `<div class="p10-news-item"><b>Tuần ${r.week}:</b> ${esc(r.press?.summary || 'Không có biến động báo chí lớn.')}</div>`).join('');
      const eventHTML = events.map(e => `<div class="p10-news-item" style="border-color:#eab308"><b>${esc(plain(e.title || 'Tin nóng'))}:</b> ${esc(plain(e.body || '').slice(0, 140))}</div>`).join('');
      news.innerHTML = `<div class="p10-card"><h3>TIN BÁO CHÍ TRONG TUẦN</h3>${reportHTML || eventHTML ? reportHTML + eventHTML : '<p>Chưa có bản tin báo chí nổi bật nào trong tuần.</p>'}</div>`;
    }

    const press = $('p10PanePress');
    if (press) {
      const gw = Math.round(S.ncbV10PressGoodwill);
      const gwColor = gw >= 65 ? '#22c55e' : gw >= 40 ? '#eab308' : '#ef4444';
      const gwLabel = gw >= 65 ? 'Hợp tác tích cực' : gw >= 40 ? 'Thận trọng' : 'Thù địch / Nghi kỵ';
      press.innerHTML = `
        <div class="p10-card">
          <h3>THIỆN CẢM BÁO CHÍ</h3>
          <p style="font-size:16px"><b style="color:${gwColor}">${gw}%</b> — ${gwLabel}</p>
          <div class="p10-gw-track"><div class="p10-gw-fill" style="width:${gw}%;background:${gwColor}"></div></div>
          <p>Thiện cảm cao giúp giảm áp lực phóng viên vây cổng và hạn chế tin tiêu cực bị thổi phồng.</p>
          <p>Trạng thái: ${S.ncb2PressActive ? '<b style="color:#f87171">Phóng viên đang vây cổng trụ sở</b>' : '<b style="color:#86efac">Bình thường</b>'}</p>
        </div>`;
    }

    qa?.querySelectorAll('[data-p10-start]').forEach(btn => btn.onclick = () => startPressSession(btn.dataset.p10Start));
    qa?.querySelectorAll('[data-p10-ans]').forEach(btn => btn.onclick = () => answerQuestion(Number(btn.dataset.p10Ans)));
    if ($('p10CutShortBtn')) $('p10CutShortBtn').onclick = cutPressShort;
    if ($('p10FinishBtn')) $('p10FinishBtn').onclick = () => { S.ncbV10PressSession = null; closePressRoom(); };
  }

  // -----------------------------------------------------------------------
  // 7. Khởi động, Tự động chạy ngầm & Ngắt họp báo sớm
  // -----------------------------------------------------------------------
  function startPressSession(speakerVal) {
    ensurePressState();
    if (Number(S.ncbV10PressLastWeek) === week()) return;
    if (!hasUrgentPressTrigger()) {
      if (Number(S.power) < 6) { toast('Cần 6 quyền lực để chủ động họp báo.', true); return; }
      S.power -= 6;
    }

    const isPM = speakerVal === 'pm';
    let speakerName = 'Thủ tướng', speakerScandal = false, competence = 70;
    let speakerSkin = '#ecc4a0', speakerHair = '#241c17';
    if (!isPM) {
      const m = (S.ministers || []).find(x => x && String(x.id) === String(speakerVal));
      if (!m) return;
      speakerName = `${m.name} (${m.role})`;
      speakerScandal = !!m.scandal;
      competence = calcMinisterCompetence(m);
      if (m.skin) speakerSkin = m.skin;
      if (m.hair) speakerHair = m.hair;
    }

    const session = {
      week: week(), isPM, autoMode: !isPM, speakerName, speakerScandal, competence,
      speakerSkin, speakerHair,
      reporters: generateReporters(),
      selectedReporterId: null, currentQuestion: null,
      answered: 0, maxTurns: MAX_TURNS, stage: isPM ? 'pick' : 'auto',
      trapPending: false, trapTopic: '', endedEarly: false, lastWasSlip: false,
      lastFeedback: '', autoLogs: [], autoCaption: '',
      autoStart: Date.now(), autoDuration: 15000, // ~15s cho 5 câu hỏi
      totalPub: 0, totalTen: 0, totalGw: 0
    };

    S.ncbV10PressSession = session;
    S.ncbV10PressLastWeek = week();

    if (isPM) {
      assignRaisedHands(session);
      renderSidePanels(); drawScene();
    } else {
      runAutoMinisterBriefing(session);
    }
    window.updateUI?.(); persist();
  }

  function runAutoMinisterBriefing(session) {
    clearInterval(autoTimer);
    clearTimeout(finishTimeout);
    const stepMs = Math.round(session.autoDuration / session.maxTurns);
    let stepIndex = 0;

    const doAutoTurn = () => {
      if (!S.ncbV10PressSession || S.ncbV10PressSession !== session || session.stage !== 'auto') {
        clearInterval(autoTimer); return;
      }
      const candidates = session.reporters.filter(r => !r.asked);
      const rep = candidates[randInt(0, candidates.length - 1)];
      if (rep) { rep.asked = true; session.selectedReporterId = rep.id; }
      const qType = rep?.type || 'neutral';
      const qInfo = REPORTER_TYPES[qType];

      // 18% xác suất "lỡ lời" nếu Bộ trưởng đang dính scandal
      const slipped = session.speakerScandal && Math.random() < 0.18;
      session.lastWasSlip = slipped;

      let dPub = 0, dTen = 0, dGw = 0, text = '', outcome = '';
      if (slipped) {
        outcome = 'LỠ LỜI!'; dPub = -4; dTen = 4; dGw = -5;
        text = `Lượt ${session.answered + 1} (${qInfo.tag}): LỠ LỜI tiết lộ thêm chi tiết bất lợi về scandal (-4 DL, +4 căng thẳng, -5 thiện cảm)!`;
        log(`⚠️ <strong>HỌP BÁO SỰ CỐ:</strong> ${session.speakerName} lỡ lời trước ${qInfo.name.toLowerCase()}, làm tăng áp lực scandal.`, 'text-rose-300');
      } else {
        const roll = Math.random() * 100;
        const comp = session.competence;
        if (roll < comp * 0.65) {
          outcome = 'Tốt'; dPub = randInt(2, 5); dTen = -randInt(1, 2); dGw = randInt(2, 4);
          text = `Lượt ${session.answered + 1} (${qInfo.tag}): Trả lời sắc bén câu hỏi ${qInfo.name.toLowerCase()} (+${dPub} DL).`;
        } else if (roll < comp + 16) {
          outcome = 'An toàn'; dPub = randInt(0, 1); dTen = randInt(-1, 1); dGw = randInt(0, 1);
          text = `Lượt ${session.answered + 1} (${qInfo.tag}): Đối đáp chừng mực với ${qInfo.name.toLowerCase()} (+${dPub} DL).`;
        } else {
          outcome = 'Lúng túng'; dPub = -randInt(2, 5); dTen = randInt(2, 4); dGw = -randInt(2, 4);
          text = `Lượt ${session.answered + 1} (${qInfo.tag}): Bị ${qInfo.name.toLowerCase()} xoáy sâu, trả lời ấp úng (${dPub} DL).`;
        }
      }

      session.answered++;
      session.totalPub += dPub; session.totalTen += dTen; session.totalGw += dGw;
      session.autoCaption = `Lượt ${session.answered}/${session.maxTurns} · ${qInfo.name} → ${outcome}`;
      session.autoLogs.push({ text, slip: slipped });

      if (modalOpen) renderSidePanels();
      stepIndex++;
      if (stepIndex >= session.maxTurns) {
        clearInterval(autoTimer);
        finishTimeout = setTimeout(() => {
          if (session.stage === 'auto') finalizeSession(session, false);
        }, Math.max(700, session.autoDuration - (Date.now() - session.autoStart)));
      }
    };

    session.autoCaption = `${session.speakerName} bước lên bục, phóng viên bắt đầu chất vấn...`;
    renderSidePanels(); drawScene();
    setTimeout(doAutoTurn, 1000);
    autoTimer = setInterval(doAutoTurn, stepMs);
  }

  function cutPressShort() {
    const s = S.ncbV10PressSession;
    if (!s || (s.stage !== 'auto' && s.stage !== 'pick' && s.stage !== 'answer')) return;
    clearInterval(autoTimer);
    clearTimeout(finishTimeout);

    // Trừ 6 điểm thiện cảm báo chí vì ngắt họp báo sớm
    const penaltyGw = -6;
    S.ncbV10PressGoodwill = clamp(S.ncbV10PressGoodwill + penaltyGw);
    s.totalGw += penaltyGw;
    s.endedEarly = true;

    log(`⏹ <strong>NGẮT HỌP BÁO SỚM (${s.speakerName}):</strong> Phiên dừng ở câu ${s.answered}/${s.maxTurns} (Thiện cảm báo chí -6).`, 'text-amber-300');
    toast(`Đã ngắt họp báo sớm (${s.answered}/${s.maxTurns} câu).`, true);
    finalizeSession(s, s.isPM);
  }

  function answerQuestion(optIndex) {
    const s = S.ncbV10PressSession;
    if (!s || s.stage !== 'answer' || !s.currentQuestion) return;
    const opt = s.currentQuestion.options[optIndex];
    if (!opt) return;

    const dPub = Math.round(opt.pub * 1.5);
    const dTen = Math.round(opt.ten * 1.5);
    const dPow = opt.pow;
    const dGw = opt.gw;

    S.publicSupport = clamp(S.publicSupport + dPub);
    S.tension = clamp(S.tension + dTen);
    S.power = Math.max(0, Number(S.power || 0) + dPow);
    S.ncbV10PressGoodwill = clamp(S.ncbV10PressGoodwill + dGw);
    s.totalPub += dPub; s.totalTen += dTen; s.totalGw += dGw;
    s.answered++;
    s.lastFeedback = `Vừa trả lời [${opt.style}]: Dư luận ${dPub >= 0 ? '+' : ''}${dPub}, Căng thẳng ${dTen >= 0 ? '+' : ''}${dTen}, Thiện cảm ${dGw >= 0 ? '+' : ''}${dGw}.`;

    if (opt.trap && s.answered < s.maxTurns && Math.random() < 0.4) {
      s.trapPending = true; s.trapTopic = s.currentQuestion.topic;
    }

    s.selectedReporterId = null; s.currentQuestion = null;
    if (s.answered >= s.maxTurns) {
      finalizeSession(s, true);
    } else {
      assignRaisedHands(s); s.stage = 'pick';
      renderSidePanels(); drawScene(); window.updateUI?.(); persist();
    }
  }

  function finalizeSession(s, alreadyApplied = false) {
    clearInterval(autoTimer);
    clearTimeout(finishTimeout);
    if (!alreadyApplied) {
      S.publicSupport = clamp(S.publicSupport + s.totalPub);
      S.tension = clamp(S.tension + s.totalTen);
      S.ncbV10PressGoodwill = clamp(S.ncbV10PressGoodwill + s.totalGw);
    }
    s.stage = 'done'; s.selectedReporterId = null;
    if (s.totalGw > 0 && S.ncb2PressUntil > week()) {
      S.ncb2PressUntil = Math.max(week(), Number(S.ncb2PressUntil) - 1);
    }
    if (!s.endedEarly) {
      log(`📰 <strong>HỌP BÁO CHÍNH PHỦ (${s.speakerName}):</strong> Dư luận ${s.totalPub >= 0 ? '+' : ''}${s.totalPub}, căng thẳng ${s.totalTen >= 0 ? '+' : ''}${s.totalTen}, thiện cảm báo chí ${s.totalGw >= 0 ? '+' : ''}${s.totalGw}.`, s.totalPub >= 0 ? 'text-emerald-300' : 'text-rose-300');
      toast(`Kết thúc họp báo (${s.speakerName}): Dư luận ${s.totalPub >= 0 ? '+' : ''}${s.totalPub}.`, s.totalPub < 0);
    }
    if (modalOpen) { renderSidePanels(); drawScene(); }
    window.updateUI?.(); persist();
  }

  function openPressRoom() {
    createDOM(); ensurePressState();
    $('ncbV10PressModal').classList.add('open');
    modalOpen = true;
    renderSidePanels(); drawScene();
    cancelAnimationFrame(rafId);
    let lastUiTick = 0;
    const loop = () => {
      if (!modalOpen) return;
      drawScene();
      if (S.ncbV10PressSession?.stage === 'auto' && Date.now() - lastUiTick > 400) {
        lastUiTick = Date.now();
        renderSidePanels();
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
  }
  function closePressRoom() {
    modalOpen = false;
    cancelAnimationFrame(rafId);
    // Không xóa autoTimer để phiên Bộ trưởng vẫn tiếp tục chạy ngầm nếu đang diễn ra
    $('ncbV10PressModal')?.classList.remove('open');
    refreshNavButton();
  }

  function mountNavButton() {
    const nav = $('ncbV6Nav');
    if (!nav || $('ncbV10PressBtn')) return;
    nav.style.gridTemplateColumns = 'repeat(6, minmax(0, 1fr))';
    const b = document.createElement('button');
    b.id = 'ncbV10PressBtn'; b.type = 'button'; b.textContent = '📰 HỌP BÁO';
    b.addEventListener('click', openPressRoom);
    nav.appendChild(b);
    refreshNavButton();
  }
  function refreshNavButton() {
    const b = $('ncbV10PressBtn'); if (!b) return;
    const urgent = hasUrgentPressTrigger() && Number(S.ncbV10PressLastWeek) !== week();
    const bgRunning = S.ncbV10PressSession?.stage === 'auto';
    b.textContent = bgRunning ? `📰 HỌP BÁO (${S.ncbV10PressSession.answered}/${MAX_TURNS})` : '📰 HỌP BÁO';
    b.classList.toggle('p10-alert', urgent || bgRunning);
  }

  const oldUpdate = window.updateUI;
  if (typeof oldUpdate === 'function' && !oldUpdate.__ncbV102Press) {
    const wrap = function () {
      const r = oldUpdate.apply(this, arguments);
      mountNavButton(); refreshNavButton();
      return r;
    };
    wrap.__ncbV102Press = true;
    window.updateUI = wrap;
  }

  mountNavButton();
  window.addEventListener('load', () => { mountNavButton(); refreshNavButton(); }, { once: true });
  window.NCBV10Press = { version: '10.2', status: 'loaded', openPressRoom, closePressRoom };
  console.info('[NCB V10.2] Press Briefing Room (5 turns + Early Cut + Slip + Background Run) loaded.');
})();
/* NỘI CÁC BÓNG ĐÊM — V10.3 ANTI-EXPLOIT & STATUS BADGES
 * 1. Trừ 4 Ủng hộ & Trung thành nếu Thủ tướng mở biểu quyết lúc Bộ trưởng đang đi họp báo.
 * 2. Hiển thị nhãn trực quan [HỌP BÁO] (xanh) / [ĐIỀU TRẦN] (đỏ) ngay trong khung phòng họp Nội các.
 */
(function () {
  'use strict';
  const S = window.state;
  const $ = id => document.getElementById(id);
  if (!S || !Array.isArray(S.ministers)) return;

  const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, Number(v) || 0));
  const log = (msg, col = 'text-amber-300') => window.addLog?.(msg, col);
  const toast = (msg, urgent = false) => window.pushToast?.(msg, urgent);

  // 1. CSS cho nhãn trạng thái trực quan góc trên phòng họp Nội các
  document.getElementById('ncbV103CSS')?.remove();
  const css = document.createElement('style');
  css.id = 'ncbV103CSS';
  css.textContent = `
    #ncbV103AbsentBar {
      position: absolute;
      top: 8px;
      right: 8px;
      z-index: 25;
      display: flex;
      flex-direction: column;
      gap: 4px;
      max-width: 240px;
      pointer-events: none;
    }
    .ncb103-chip {
      display: flex;
      align-items: center;
      gap: 5px;
      padding: 3px 7px;
      font: 12px/1.2 Arial, sans-serif;
      border-radius: 3px;
      box-shadow: 0 2px 6px rgba(0,0,0,.5);
      border: 1px solid rgba(255,255,255,.22);
      white-space: nowrap;
    }
    .ncb103-press { background: rgba(29, 78, 216, 0.92); color: #eff6ff; border-color: #93c5fd; }
    .ncb103-hearing { background: rgba(153, 27, 27, 0.92); color: #fef2f2; border-color: #fca5a5; }
    .ncb103-tag {
      font: bold 10px/1 monospace;
      padding: 2px 4px;
      background: rgba(0,0,0,.35);
      border-radius: 2px;
    }
  `;
  document.head.appendChild(css);

  // 2. Xác định lý do vắng mặt của từng Bộ trưởng
  function getAbsentReason(m) {
    if (!m || m.vacant || m.dismissed || m.arrested) return null;
    if (m.inPressBriefing) return 'press';
    const act = S.ncbV9ActiveMinisterHearing;
    if (act && (
      String(act.ministerId) === String(m.id) ||
      String(act.id) === String(m.id) ||
      (act.name && act.name === m.name)
    )) return 'hearing';
    if (m.sealed && !m.inPressBriefing) return 'hearing';
    return null;
  }

  // 3. Cập nhật nhãn trực quan trên khung #canvasWrapper
  function renderAbsentBadges() {
    const wrap = $('canvasWrapper');
    if (!wrap) return;
    if (getComputedStyle(wrap).position === 'static') wrap.style.position = 'relative';

    let bar = $('ncbV103AbsentBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'ncbV103AbsentBar';
      wrap.appendChild(bar);
    }

    const absents = (S.ministers || [])
      .map(m => ({ m, reason: getAbsentReason(m) }))
      .filter(x => x.reason);

    if (!absents.length) {
      bar.innerHTML = '';
      return;
    }

    bar.innerHTML = absents.map(({ m, reason }) => {
      const cls = reason === 'press' ? 'ncb103-press' : 'ncb103-hearing';
      const label = reason === 'press' ? 'HỌP BÁO' : 'ĐIỀU TRẦN';
      const name = String(m.role || m.name || 'Bộ trưởng');
      return `<div class="ncb103-chip ${cls}"><span class="ncb103-tag">${label}</span><span>${name}</span></div>`;
    }).join('');
  }

  // 4. Đánh dấu "bị qua mặt" nếu mở biểu quyết khi Bộ trưởng đang đi họp báo
  function flagBypassedMinisters() {
    (S.ministers || []).forEach(m => {
      if (m && m.inPressBriefing && !m.bypassedDuringPress) {
        m.bypassedDuringPress = true;
      }
    });
  }

  // 5. Khi Bộ trưởng kết thúc họp báo (inPressBriefing chuyển từ true -> false), áp phạt -4
  function checkReturnedMinisters() {
    (S.ministers || []).forEach(m => {
      if (m && !m.inPressBriefing && m.bypassedDuringPress) {
        m.bypassedDuringPress = false;
        if (m.support !== undefined) m.support = clamp(Number(m.support) - 4);
        if (m.loyalty !== undefined) m.loyalty = clamp(Number(m.loyalty) - 4);
        log(`⚠️ <strong>${m.name} (${m.role})</strong> bất mãn vì bị gạt ra khỏi phiên biểu quyết trong lúc đi họp báo (Ủng hộ -4, Trung thành -4).`, 'text-amber-300');
        toast(`${m.name} mất 4 điểm Ủng hộ/Trung thành vì bị qua mặt khi đi họp báo.`, true);
        window.updateUI?.();
      }
    });
  }

  // Hook vào hàm bắt đầu biểu quyết Nội các nếu tồn tại
  ['startVoting', 'openVoting'].forEach(fnName => {
    const orig = window[fnName];
    if (typeof orig === 'function' && !orig.__ncbV103) {
      const wrapped = function () {
        flagBypassedMinisters();
        return orig.apply(this, arguments);
      };
      wrapped.__ncbV103 = true;
      window[fnName] = wrapped;
    }
  });

  // Dự phòng: bắt sự kiện click trực tiếp vào nút biểu quyết trên giao diện
  document.addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const txt = (btn.textContent || '').toLowerCase();
    if (/biểu quyết|bỏ phiếu/.test(txt) && !btn.closest('#ncbV9ParliamentModal') && !btn.closest('#ncbV10PressModal')) {
      flagBypassedMinisters();
    }
  }, true);

  setInterval(() => {
    renderAbsentBadges();
    checkReturnedMinisters();
  }, 450);

  console.info('[NCB V10.3] Anti-exploit & Absent Status Badges loaded.');
})();
/* NỘI CÁC BÓNG ĐÊM — V11.0 COURTROOM, HOSPITAL, CRISIS & REALISTIC PRESS PACK
 * Dán ở cuối cùng file upgrade.js (sau V10.3). Không cần sửa index.html.
 */
(function () {
  'use strict';
  const S = window.state;
  const $ = id => document.getElementById(id);
  if (!S || !Array.isArray(S.ministers)) return;

  ['ncbV11CSS', 'ncbV11CourtModal', 'ncbV11HospitalModal'].forEach(id => $(id)?.remove());

  const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, Number(v) || 0));
  const randInt = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
  const pick = arr => arr[randInt(0, arr.length - 1)];
  const shuffle = a => { const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const week = () => Number(S.round) || 1;
  const log = (msg, col = 'text-amber-300') => window.addLog?.(msg, col);
  const toast = (msg, urgent = false) => window.pushToast?.(msg, urgent);
  const persist = () => { try { window.saveGameToStorage?.(); } catch (_) {} };

  function ensureV11State() {
    if (!S.ncbV11PMHospitalUntil) S.ncbV11PMHospitalUntil = 0;
    if (!S.ncbV11RoomClosedUntil) S.ncbV11RoomClosedUntil = 0;
    if (!S.ncbV11RoomClosedReason) S.ncbV11RoomClosedReason = '';
    if (!S.ncbV11LastCrisisWeek) S.ncbV11LastCrisisWeek = 0;
    if (!S.ncbV11LastAttackWeek) S.ncbV11LastAttackWeek = 0;
    if (!Array.isArray(S.ncbV11CourtQueue)) S.ncbV11CourtQueue = [];
    if (!S.ncbV11ActiveCourt) S.ncbV11ActiveCourt = null;
    if (!Array.isArray(S.ncbV11ReleasedPool)) S.ncbV11ReleasedPool = [];
    if (!Array.isArray(S.ncbV11CourtHistory)) S.ncbV11CourtHistory = [];
  }
  ensureV11State();

  // -----------------------------------------------------------------------
  // 1. TÊN TỜ BÁO THỰC TẾ & LÝ DO ĐIỀU TRẦN BỘ TRƯỞNG CỤ THỂ
  // -----------------------------------------------------------------------
  const PRESS_OUTLETS = {
    invest:  ['Nhật báo Sự Thật', 'Tạp chí Hồ Sơ Mở', 'Báo Phản Biện 24h'],
    econ:    ['Thời báo Thị Trường', 'Diễn đàn Tài Chính', 'Nhật báo Kinh Doanh'],
    civil:   ['Báo Đời Sống & Công Dân', 'Tiếng Nói Khu Phố', 'Tin Nhanh Xã Hội'],
    neutral: ['Thông Tấn Trung Ương', 'Đài Thời Sự Quốc Gia', 'Nhật báo Thủ Đô']
  };
  const getOutlet = type => pick(PRESS_OUTLETS[type] || PRESS_OUTLETS.neutral);

  function buildHearingReason(m) {
    const reasons = [];
    if (m?.scandal) reasons.push(`nghi vấn scandal cá nhân liên quan đến Bộ ${m.role}`);
    if (Number(S.inflation) >= 12) reasons.push(`trách nhiệm để lạm phát leo thang lên ${Number(S.inflation).toFixed(1)}%`);
    if (Number(S.budget) < 40) reasons.push(`tình trạng ngân sách suy kiệt (${Math.round(Number(S.budget) || 0)})`);
    if (Number(S.ncbV8SituationStage) >= 3) reasons.push('làn sóng biểu tình và bức xúc xã hội gia tăng');
    if (Number(S.publicSupport) < 35) reasons.push(`niềm tin dư luận xuống thấp (${Math.round(Number(S.publicSupport) || 0)}%)`);
    return reasons.length ? reasons.slice(0, 2).join(' và ') : `trách nhiệm điều hành chuyên môn tại Bộ ${m?.role || 'chuyên trách'}`;
  }

  // Bổ sung lý do điều trần cụ thể cho các giấy triệu tập/xin phép đang chờ
  function enrichPendingHearings() {
    const pend = S.ncbV9PendingMinisterHearing;
    if (pend && (!pend.detailReason || /trách nhiệm điều hành/i.test(pend.detailReason))) {
      const m = (S.ministers || []).find(x => x && (String(x.id) === String(pend.ministerId) || x.name === pend.name));
      pend.detailReason = buildHearingReason(m);
      pend.reason = pend.detailReason;
    }
    const act = S.ncbV9ActiveMinisterHearing;
    if (act && !act.detailReason) {
      const m = (S.ministers || []).find(x => x && (String(x.id) === String(act.ministerId) || x.name === act.name));
      act.detailReason = buildHearingReason(m);
    }
  }

  // -----------------------------------------------------------------------
  // 2. NPC PIXEL KIỂU BỘ TRƯỞNG DÙNG CHUNG CHO TÒA ÁN & BỆNH VIỆN
  // -----------------------------------------------------------------------
  function drawMinisterNPC(c, x, y, scale, opt = {}) {
    c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(scale, scale);
    const R = (rx, ry, rw, rh, col) => { c.fillStyle = col; c.fillRect(rx, ry, rw, rh); };
    c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(-13, 18, 26, 4);
    // Thân áo / áo choàng thẩm phán
    R(-12, 0, 24, 18, opt.coat || '#2b3544');
    if (opt.robeAccent) {
      R(-11, 0, 4, 18, opt.robeAccent);
      R(7, 0, 4, 18, opt.robeAccent);
    }
    R(-4, 0, 8, 9, opt.shirt || '#f8fafc');
    if (opt.tie) R(-1, 2, 2, 7, opt.tie);
    // Đầu & tóc
    R(-9, -18, 18, 18, opt.skin || '#ecc4a0');
    R(-10, -21, 20, 7, opt.hair || '#261e19');
    R(-10, -16, 3, 7, opt.hair || '#261e19');
    R(7, -16, 3, 7, opt.hair || '#261e19');
    if (opt.glasses) {
      R(-7, -11, 5, 4, '#334155'); R(2, -11, 5, 4, '#334155'); R(-2, -10, 4, 1, '#334155');
    }
    if (opt.showFace) {
      R(-5, -10, 2, 3, '#1e293b'); R(3, -10, 2, 3, '#1e293b');
      R(-3, -4, 6, 2, opt.mouth || '#8c4c43');
    }
    c.restore();
  }

  // -----------------------------------------------------------------------
  // 3. CSS CHO TÒA ÁN, BỆNH VIỆN & NHÃN TRẠNG THÁI MỞ RỘNG
  // -----------------------------------------------------------------------
  const css = document.createElement('style');
  css.id = 'ncbV11CSS';
  css.textContent = `
    .ncb11-modal {
      position: fixed; inset: 0; z-index: 16040; display: none;
      background: #120d09; padding: 6px; box-sizing: border-box;
      font-family: Arial, sans-serif; color: #f3e8d2;
    }
    .ncb11-modal.open { display: flex; }
    .ncb11-shell {
      width: 100%; height: 100%; max-height: calc(100dvh - 12px);
      display: grid; grid-template-rows: 42px minmax(0, 1fr); gap: 6px;
      background: #1b140e; border: 2px solid #967241; padding: 6px;
      box-sizing: border-box; overflow: hidden;
    }
    .ncb11-head {
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
      padding: 0 8px; background: #140f0a; border: 1px solid #6b502c;
    }
    .ncb11-title { font: 24px/1 'VT323', monospace; color: #f5d07a; white-space: nowrap; }
    .ncb11-sub { font: 12px/1 Arial, sans-serif; color: #cbb896; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .ncb11-close {
      background: #2b2117; border: 1px solid #8a6738; color: #f3e8d2;
      padding: 4px 12px; font: 17px/1 'VT323', monospace; cursor: pointer;
    }
    .ncb11-close:hover { background: #3d2f20; }
    .ncb11-main {
      display: grid; grid-template-columns: minmax(0, 1fr) 310px; gap: 6px;
      min-height: 0; height: 100%; overflow: hidden;
    }
    .ncb11-scene {
      position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center;
      background: #0f0b08; border: 1px solid #6b502c; padding: 6px; min-width: 0; min-height: 0; overflow: hidden;
    }
    .ncb11-scene canvas {
      width: 100%; height: 100%; max-width: 100%; max-height: 100%;
      object-fit: contain; image-rendering: pixelated; display: block;
    }
    .ncb11-side {
      display: flex; flex-direction: column; gap: 6px; min-height: 0;
      background: #140f0a; border: 1px solid #6b502c; padding: 8px; overflow-y: auto; box-sizing: border-box;
    }
    .ncb11-card {
      padding: 10px; background: #1e1710; border: 1px solid #594326; color: #eadec7; margin-bottom: 6px;
    }
    .ncb11-card h3 {
      font: 20px/1.1 'VT323', monospace; color: #f5d07a; margin: 0 0 8px;
      border-bottom: 1px solid #594326; padding-bottom: 4px;
    }
    .ncb11-card p { font-size: 12.5px; line-height: 1.45; margin: 5px 0; color: #d6c6a8; }
    .ncb11-btn {
      display: block; width: 100%; text-align: left; padding: 8px 9px; margin: 5px 0;
      background: #2b2117; border: 1px solid #785a32; color: #f5ead6;
      font-size: 12px; line-height: 1.35; cursor: pointer;
    }
    .ncb11-btn:hover { background: #3b2d1f; border-color: #f5d07a; }
    .ncb11-primary {
      text-align: center; background: #7a2e26; border-color: #f5a39b; color: #fff;
      font: 19px/1 'VT323', monospace; padding: 9px;
    }
    .ncb11-chip-hosp { background: rgba(194, 65, 12, 0.94) !important; color: #fff7ed !important; border-color: #fdba74 !important; }
    .ncb11-chip-fire { background: rgba(127, 29, 29, 0.96) !important; color: #fee2e2 !important; border-color: #f87171 !important; }
    #ncbV11CourtBtn.v11-alert, #ncbV11HospBtn.v11-alert {
      background: linear-gradient(#991b1b, #7f1d1d) !important; color: #fef2f2 !important;
      border-color: #fca5a5 !important; animation: v11Pulse 1.3s ease-in-out infinite;
    }
    @keyframes v11Pulse { 50% { filter: brightness(1.3); } }
    @media (max-width: 820px) {
      .ncb11-main { grid-template-columns: 1fr; grid-template-rows: minmax(0, 52%) minmax(0, 48%); }
      .ncb11-sub { display: none; }
    }
  `;
  document.head.appendChild(css);

  // -----------------------------------------------------------------------
  // 4. HỆ THỐNG KHỦNG HOẢNG: TẤN CÔNG HỌP BÁO, NHẬP VIỆN, CHÁY PHÒNG HỌP
  // -----------------------------------------------------------------------
  function triggerAttackInPress(targetMinister = null) {
    ensureV11State();
    if (Number(S.ncbV11LastAttackWeek) === week()) return false;
    S.ncbV11LastAttackWeek = week();

    const isKnife = Math.random() < 0.42;
    const weeks = isKnife ? randInt(3, 4) : 2;
    const atkName = isKnife ? 'bị kẻ quá khích lao lên đâm dao' : 'bị kẻ quá khích ném đá trúng người';
    const dTen = isKnife ? 14 : 8;
    const dPub = isKnife ? 5 : 2; // dư luận có phần đồng cảm nạn nhân
    S.tension = clamp(S.tension + dTen);
    S.publicSupport = clamp(S.publicSupport + dPub);

    if (targetMinister) {
      targetMinister.inHospitalUntil = week() + weeks;
      targetMinister.inPressBriefing = false;
      targetMinister.sealed = true;
      log(`🚨 <strong>KHẨN CẤP TẠI HỌP BÁO:</strong> Bộ trưởng <strong>${targetMinister.name} (${targetMinister.role})</strong> ${atkName}! Nhập viện điều trị <strong>${weeks} tuần</strong> (tạm vắng mặt tại phòng họp Nội các).`, 'text-rose-400 font-bold');
      toast(`Khẩn cấp: ${targetMinister.name} ${atkName}, nhập viện ${weeks} tuần!`, true);
    } else {
      S.ncbV11PMHospitalUntil = week() + weeks;
      log(`🚨 <strong>THỦ TƯỚNG BỊ TẤN CÔNG:</strong> Ngay trong buổi họp báo, Thủ tướng ${atkName}! Phải nhập viện điều trị <strong>${weeks} tuần</strong> và điều hành từ giường bệnh.`, 'text-rose-400 font-bold');
      toast(`Khẩn cấp: Thủ tướng ${atkName}, nhập viện ${weeks} tuần!`, true);
      setTimeout(() => openHospitalRoom(), 700);
    }
    window.updateUI?.(); persist();
    return true;
  }

  function maybeTriggerWeeklyCrisis() {
    ensureV11State();
    const curW = week();
    // Mở lại các Bộ trưởng đã ra viện
    (S.ministers || []).forEach(m => {
      if (m && m.inHospitalUntil && curW >= m.inHospitalUntil) {
        m.inHospitalUntil = 0;
        const inHearing = S.ncbV9ActiveMinisterHearing && String(S.ncbV9ActiveMinisterHearing.ministerId) === String(m.id);
        if (!inHearing && !m.inPressBriefing) m.sealed = false;
        log(`🏥 <strong>${m.name} (${m.role})</strong> đã xuất viện và quay lại phòng họp Nội các.`, 'text-emerald-300');
      }
    });
    if (S.ncbV11PMHospitalUntil && curW >= S.ncbV11PMHospitalUntil) {
      S.ncbV11PMHospitalUntil = 0;
      log('🏥 <strong>Thủ tướng</strong> đã xuất viện và trở lại điều hành trực tiếp tại trụ sở Chính phủ.', 'text-emerald-300');
    }
    if (S.ncbV11RoomClosedUntil && curW >= S.ncbV11RoomClosedUntil) {
      S.ncbV11RoomClosedUntil = 0;
      S.ncbV11RoomClosedReason = '';
      log('🏛️ Phòng họp Nội các đã hoàn tất sửa chữa / bảo đảm an ninh và mở cửa trở lại.', 'text-emerald-300');
    }

    // Kiểm tra lịch triệu tập Tòa án đến hạn
    if (!S.ncbV11ActiveCourt && S.ncbV11CourtQueue.length) {
      const dueIdx = S.ncbV11CourtQueue.findIndex(item => Number(item.week) <= curW);
      if (dueIdx >= 0) {
        const due = S.ncbV11CourtQueue.splice(dueIdx, 1)[0];
        startCourtCase(due);
      }
    }

    // Sự kiện cháy / bị người biểu tình tấn công phòng họp (xác suất thấp, tối đa 1 lần / 4 tuần)
    if (curW > 2 && curW - Number(S.ncbV11LastCrisisWeek || 0) >= 4 && !S.ncbV11RoomClosedUntil) {
      const highRisk = Number(S.tension) >= 72 || Number(S.ncbV8SituationStage) >= 4;
      const chance = highRisk ? 0.14 : 0.03;
      if (Math.random() < chance) {
        S.ncbV11LastCrisisWeek = curW;
        const isFire = Math.random() < 0.45;
        const dur = randInt(1, 2);
        const repairCost = randInt(8, 16);
        S.ncbV11RoomClosedUntil = curW + dur;
        S.ncbV11RoomClosedReason = isFire ? 'cháy phòng họp Nội các' : 'bị người biểu tình tấn công trụ sở';
        S.budget = Math.max(0, Math.round((Number(S.budget || 0) - repairCost) * 100) / 100);
        S.tension = clamp(S.tension + 10);
        log(`🔥 <strong>ĐÌNH CHỈ PHÒNG HỌP (${dur} TUẦN):</strong> Phòng họp Nội các bị ${S.ncbV11RoomClosedReason}! Hoạt động biểu quyết tạm hoãn đến tuần ${curW + dur}. Chi phí khắc phục: -${repairCost} ngân sách.`, 'text-rose-400 font-bold');
        toast(`Phòng họp bị ${S.ncbV11RoomClosedReason}, đình chỉ bỏ phiếu ${dur} tuần!`, true);
        persist();
      }
    }
  }

  // -----------------------------------------------------------------------
  // 5. GIAO DIỆN BỆNH VIỆN 2D PIXEL (THỦ TƯỚNG NẰM GIƯỜNG, BỘ TRƯỞNG QUÂY QUẦN)
  // -----------------------------------------------------------------------
  let hospOpen = false, hospRaf = 0;
  function createHospitalDOM() {
    if ($('ncbV11HospitalModal')) return;
    const m = document.createElement('div');
    m.id = 'ncbV11HospitalModal';
    m.className = 'ncb11-modal';
    m.innerHTML = `
      <div class="ncb11-shell" role="dialog" aria-modal="true" aria-label="Bệnh viện Trung ương">
        <div class="ncb11-head">
          <div style="display:flex;align-items:baseline;gap:10px;min-width:0">
            <div class="ncb11-title">🏥 PHÒNG BỆNH ĐẶC BIỆT — ĐIỀU HÀNH TỪ GIƯỜNG BỆNH</div>
            <div class="ncb11-sub" id="v11HospSub">THỦ TƯỚNG ĐANG ĐIỀU TRỊ</div>
          </div>
          <button type="button" class="ncb11-close" id="v11HospClose">ĐÓNG ✕</button>
        </div>
        <div class="ncb11-main">
          <div class="ncb11-scene"><canvas id="ncbV11HospCanvas" width="960" height="580"></canvas></div>
          <div class="ncb11-side" id="v11HospSide"></div>
        </div>
      </div>`;
    document.body.appendChild(m);
    $('v11HospClose').onclick = closeHospitalRoom;
    m.addEventListener('click', e => { if (e.target === m) closeHospitalRoom(); });
  }

  function drawHospitalScene() {
    const c = $('ncbV11HospCanvas')?.getContext('2d'); if (!c) return;
    const W = 960, H = 580, t = Date.now() / 1000;
    const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    const T = (txt, x, y, size = 10, col = '#1e293b', align = 'center') => { c.fillStyle = col; c.font = `bold ${size}px monospace`; c.textAlign = align; c.fillText(txt, x, y); };

    c.save(); c.imageSmoothingEnabled = false;
    // Tường phòng bệnh sáng dịu
    R(0, 0, W, 240, '#dbe7ea'); R(0, 0, W, 14, '#b8cdd2'); R(0, 226, W, 14, '#95b2ba');
    // Cửa sổ lớn rèm xanh nhạt
    R(110, 46, 220, 140, '#7c9aa6'); R(120, 56, 200, 120, '#9fc4d4');
    R(218, 56, 4, 120, '#dbe7ea'); R(120, 114, 200, 4, '#dbe7ea');
    R(98, 42, 22, 148, '#b5d4dc'); R(320, 42, 22, 148, '#b5d4dc');

    // Màn hình theo dõi nhịp tim cạnh giường
    R(650, 88, 120, 86, '#334155'); R(660, 98, 100, 58, '#0f172a');
    c.strokeStyle = '#22c55e'; c.lineWidth = 2; c.beginPath();
    for (let i = 0; i < 90; i++) {
      const px = 665 + i, py = 128 + (i % 30 === 12 ? -14 : i % 30 === 15 ? 8 : Math.sin((i + t * 20) * 0.25) * 2);
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.stroke();
    T('NHỊP TIM ỔN ĐỊNH', 710, 168, 7, '#86efac');

    // Sàn gạch phòng bệnh
    R(0, 240, W, 340, '#cbd5d8');
    for (let y = 260; y < 580; y += 44) R(0, y, W, 1, 'rgba(71,85,105,.18)');
    for (let x = 0; x < W; x += 64) R(x, 240, 1, 340, 'rgba(71,85,105,.15)');

    // Cây truyền nước biển
    R(352, 92, 4, 260, '#64748b'); R(338, 348, 32, 6, '#475569');
    R(338, 108, 22, 34, '#e0f2fe'); R(341, 120, 16, 18, '#7dd3fc');
    c.strokeStyle = '#bae6fd'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(349, 142); c.lineTo(410, 285); c.stroke();

    // Giường bệnh trung tâm
    R(348, 248, 264, 18, '#64748b'); // thành đầu giường
    R(356, 264, 248, 152, '#f8fafc'); // nệm
    R(366, 272, 228, 36, '#e2e8f0'); // gối
    // Thủ tướng nằm trên giường
    R(460, 270, 40, 34, '#ecc4a0'); // đầu
    R(458, 264, 44, 14, '#1e1b18'); // tóc
    R(470, 286, 6, 3, '#334155'); R(484, 286, 6, 3, '#334155');
    R(474, 296, 12, 2, '#9f5249');
    R(430, 304, 100, 96, '#93c5fd'); // chăn bệnh viện
    R(430, 304, 100, 12, '#bfdbfe');
    R(466, 250, 28, 14, '#ef4444'); R(477, 252, 6, 10, '#fff'); R(472, 255, 16, 4, '#fff');
    T('GIƯỜNG BỆNH THỦ TƯỚNG', 480, 434, 10, '#334155');

    // Các Bộ trưởng ngồi xung quanh giường bệnh họp giao ban khẩn
    const seatPts = [
      [255, 295], [235, 365], [265, 435],
      [705, 295], [725, 365], [695, 435],
      [405, 495], [555, 495]
    ];
    const activeMs = (S.ministers || []).filter(m => m && !m.vacant && !m.dismissed && !m.arrested && !m.inHospitalUntil).slice(0, seatPts.length);
    activeMs.forEach((m, i) => {
      const [sx, sy] = seatPts[i];
      R(sx - 20, sy + 4, 40, 18, '#475569');
      drawMinisterNPC(c, sx, sy, 1.05, {
        coat: ['#1e3a5f', '#2f3e46', '#3b2f2f', '#2c3e3a'][i % 4],
        tie: '#b91c1c', skin: m.skin || '#ecc4a0', hair: m.hair || '#261e19', showFace: true
      });
      T(String(m.role || '').slice(0, 10), sx, sy + 32, 8, '#1e293b');
    });
    c.restore();
  }

  function renderHospitalSide() {
    const box = $('v11HospSide'); if (!box) return;
    const rem = Math.max(0, Number(S.ncbV11PMHospitalUntil || 0) - week());
    const hospMs = (S.ministers || []).filter(m => m && Number(m.inHospitalUntil || 0) > week());
    box.innerHTML = `
      <div class="ncb11-card">
        <h3>TÌNH TRẠNG THỦ TƯỚNG</h3>
        <p>${rem > 0 ? `Đang điều trị nội trú. Dự kiến xuất viện sau <b style="color:#fdba74">${rem} tuần</b> (tuần ${S.ncbV11PMHospitalUntil}).` : '<b style="color:#86efac">Thủ tướng đã bình phục hoàn toàn.</b>'}</p>
        <p>Trong thời gian nằm viện, Thủ tướng vẫn chỉ đạo Nội các từ phòng bệnh nhưng tạm hạn chế xuất hiện trực tiếp trước báo chí.</p>
      </div>
      <div class="ncb11-card">
        <h3>BỘ TRƯỞNG ĐANG NẰM VIỆN</h3>
        ${hospMs.length ? hospMs.map(m => `<p>• <b>${esc(m.name)}</b> (${esc(m.role)}) — còn ${m.inHospitalUntil - week()} tuần</p>`).join('') : '<p>Không có Bộ trưởng nào đang nằm viện.</p>'}
      </div>`;
  }

  function openHospitalRoom() {
    createHospitalDOM();
    $('ncbV11HospitalModal').classList.add('open');
    hospOpen = true;
    renderHospitalSide(); drawHospitalScene();
    cancelAnimationFrame(hospRaf);
    const loop = () => { if (!hospOpen) return; drawHospitalScene(); hospRaf = requestAnimationFrame(loop); };
    hospRaf = requestAnimationFrame(loop);
  }
  function closeHospitalRoom() { hospOpen = false; cancelAnimationFrame(hospRaf); $('ncbV11HospitalModal')?.classList.remove('open'); }

  // -----------------------------------------------------------------------
  // 6. TÒA ÁN 2D PIXEL (THEO ẢNH MẪU: ỐP GỖ, 8 THẨM PHÁN ÁO ĐỎ ĐEN)
  // -----------------------------------------------------------------------
  const COURT_QUESTIONS = [
    {
      prompt: 'Viện kiểm sát hỏi: "Thủ tướng biết rõ việc tiếp cận trung gian để tác động đến hồ sơ vụ án của cựu Bộ trưởng là vi phạm nguyên tắc độc lập tư pháp. Ngài giải thích thế nào?"',
      options: [
        { label: 'Thừa nhận sai sót trong chỉ đạo hành chính, mong Hội đồng xét xử xem xét công lao của bị cáo để giảm nhẹ.', score: 2, pow: -3, pub: 4, ten: -2 },
        { label: 'Khẳng định chỉ chuyển thông tin kiến nghị xem xét lại quy trình, không can thiệp phán quyết.', score: 1, pow: -1, pub: 1, ten: 0 },
        { label: 'Phủ nhận toàn bộ sự liên hệ cá nhân, đẩy trách nhiệm sang cấp dưới.', score: -1, pow: 2, pub: -4, ten: 4 },
        { label: 'Cho rằng Tòa án đang hình sự hóa một vấn đề thuần túy chính trị.', score: -2, pow: 1, pub: -6, ten: 7 }
      ]
    },
    {
      prompt: 'Thẩm phán chủ tọa hỏi: "Bị cáo từng giữ trọng trách quan trọng trong Nội các. Theo Thủ tướng, hành vi sai phạm có mang động cơ vụ lợi cá nhân hay áp lực công việc?"',
      options: [
        { label: 'Cung cấp bằng chứng bị cáo từng hoàn thành nhiều nhiệm vụ khó khăn và tự nguyện khắc phục hậu quả.', score: 2, pow: -2, pub: 3, ten: -1 },
        { label: 'Đề nghị Tòa tách bạch rõ lỗi cá nhân và thành tích công vụ trước đó.', score: 1, pow: 0, pub: 1, ten: 0 },
        { label: 'Nói rằng mình không nắm rõ công việc chi tiết của bị cáo lúc đó.', score: 0, pow: 0, pub: -2, ten: 1 },
        { label: 'Bác bỏ toàn bộ cáo trạng và yêu cầu trả tự do vô điều kiện ngay lập tức.', score: -2, pow: 2, pub: -6, ten: 6 }
      ]
    },
    {
      prompt: 'Đại diện công tố đặt câu hỏi về nguồn tiền trong việc "chạy án" bất thành: "Chính phủ có sử dụng ngân sách hay quyền lực công để che chắn cho bị cáo không?"',
      options: [
        { label: 'Cam kết công khai sao kê liên quan, sẵn sàng chịu giám sát tài chính độc lập.', score: 2, pow: -2, pub: 5, ten: -3 },
        { label: 'Khẳng định toàn bộ chi phí phát sinh đều mang tính cá nhân, không dùng ngân sách công.', score: 1, pow: 0, pub: 2, ten: -1 },
        { label: 'Từ chối bình luận chi tiết vì lý do bảo mật thông tin điều hành.', score: -1, pow: 1, pub: -4, ten: 3 },
        { label: 'Phản đối câu hỏi và cho rằng Viện kiểm sát đang cố tình công kích Chính phủ.', score: -2, pow: 1, pub: -7, ten: 7 }
      ]
    },
    {
      prompt: 'Lời sau cùng trước khi nghị án: "Nếu được giảm án và trở về đời sống dân sự, liệu Chính phủ có xem xét khôi phục cơ hội công tác cho bị cáo không?"',
      options: [
        { label: 'Tôn trọng tuyệt đối bản án; nếu bị cáo chấp hành tốt sẽ cân nhắc theo đúng quy định pháp luật.', score: 2, pow: -1, pub: 3, ten: -2 },
        { label: 'Việc bổ nhiệm hay không còn tùy vào sự đồng thuận của Quốc hội và dư luận sau này.', score: 1, pow: 0, pub: 1, ten: 0 },
        { label: 'Tránh trả lời trực tiếp để giảm áp lực chính trị hiện tại.', score: 0, pow: 0, pub: -1, ten: 1 },
        { label: 'Tuyên bố sẽ tái bổ nhiệm ngay khi bị cáo bước ra khỏi cửa tòa.', score: -2, pow: 2, pub: -8, ten: 8 }
      ]
    }
  ];

  let courtOpen = false, courtRaf = 0;
  function createCourtDOM() {
    if ($('ncbV11CourtModal')) return;
    const m = document.createElement('div');
    m.id = 'ncbV11CourtModal';
    m.className = 'ncb11-modal';
    m.innerHTML = `
      <div class="ncb11-shell" role="dialog" aria-modal="true" aria-label="Tòa án Tối cao">
        <div class="ncb11-head">
          <div style="display:flex;align-items:baseline;gap:10px;min-width:0">
            <div class="ncb11-title">⚖️ TÒA ÁN HIẾN PHÁP &amp; TƯ PHÁP</div>
            <div class="ncb11-sub" id="v11CourtSub">XÉT XỬ VỤ VIỆC LIÊN QUAN ĐẾN CHẠY ÁN</div>
          </div>
          <button type="button" class="ncb11-close" id="v11CourtClose">ĐÓNG ✕</button>
        </div>
        <div class="ncb11-main">
          <div class="ncb11-scene"><canvas id="ncbV11CourtCanvas" width="960" height="580"></canvas></div>
          <div class="ncb11-side" id="v11CourtSide"></div>
        </div>
      </div>`;
    document.body.appendChild(m);
    $('v11CourtClose').onclick = closeCourtRoom;
    m.addEventListener('click', e => { if (e.target === m) closeCourtRoom(); });
  }

  function drawCourtScene() {
    const c = $('ncbV11CourtCanvas')?.getContext('2d'); if (!c) return;
    const W = 960, H = 580;
    const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    const T = (txt, x, y, size = 10, col = '#f5d07a', align = 'center') => { c.fillStyle = col; c.font = `bold ${size}px monospace`; c.textAlign = align; c.fillText(txt, x, y); };

    c.save(); c.imageSmoothingEnabled = false;

    // 1. Trần & tường ốp gỗ nâu ấm (theo đúng ảnh mẫu)
    R(0, 0, W, 62, '#693c1e');
    for (let x = 32; x < W; x += 120) {
      R(x, 12, 92, 34, '#87512b');
      R(x + 28, 22, 36, 10, '#fff2c2'); // đèn trần âm
    }
    R(0, 62, W, 200, '#c99763'); // khung gỗ lớn
    // Ba mảng tường kem be phía sau hội đồng thẩm phán
    R(42, 74, 240, 178, '#dfd3be');
    R(312, 74, 336, 178, '#e8dcc8');
    R(678, 74, 240, 178, '#dfd3be');
    // Cột gỗ chia ô tường
    [0, 282, 648, 918].forEach(x => { R(x, 62, 42, 200, '#8f552d'); R(x + 8, 62, 26, 200, '#a66537'); });

    // Huy hiệu hoa vàng trung lập ở chính giữa tường kem (không gắn cờ quốc gia thật)
    c.fillStyle = '#c89b3c';
    for (let a = 0; a < 5; a++) {
      const ang = (a * 2 * Math.PI) / 5 - Math.PI / 2;
      c.beginPath(); c.arc(480 + Math.cos(ang) * 18, 134 + Math.sin(ang) * 18, 16, 0, Math.PI * 2); c.fill();
    }
    c.fillStyle = '#f5dfa0'; c.beginPath(); c.arc(480, 134, 16, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#8a621c'; c.beginPath(); c.arc(480, 134, 10, 0, Math.PI * 2); c.fill();
    T('CÔNG LÝ', 480, 180, 10, '#785024');

    // 2. Hội đồng 8 Thẩm phán mặc áo choàng đỏ đen ngồi sau bục gỗ dài
    const judgeXs = [92, 202, 312, 422, 538, 648, 758, 868];
    judgeXs.forEach((jx, i) => {
      // Ghế da nâu cao
      R(jx - 22, 212, 44, 48, '#7a4b29'); R(jx - 18, 216, 36, 40, '#966139');
      drawMinisterNPC(c, jx, 240, 1.05, {
        coat: '#1e1b18', robeAccent: '#991b1b', shirt: '#f8fafc',
        skin: ['#f0c8a4', '#e6b892', '#f2d0b2'][i % 3],
        hair: i >= 5 ? '#94a3b8' : '#1e1a18',
        glasses: i % 2 === 1, showFace: true
      });
    });

    // Bục gỗ dài của Hội đồng Thẩm phán + màn hình máy tính trước mặt mỗi vị
    R(0, 258, W, 62, '#8b4e24'); R(0, 254, W, 10, '#ad6834'); R(0, 314, W, 10, '#5e3316');
    for (let x = 20; x < W; x += 120) R(x, 268, 96, 42, '#733e1b');
    judgeXs.forEach(jx => { R(jx - 18, 248, 36, 14, '#1e293b'); R(jx - 14, 250, 28, 9, '#334155'); });

    // 3. Khu vực trung tâm: Thư ký áo vest đen + bàn công tố/bào chữa + Thủ tướng & Bị cáo
    R(0, 324, W, 256, '#b89468');
    // Bàn thư ký ở giữa
    R(355, 344, 250, 52, '#6b3b1a'); R(360, 340, 240, 8, '#96582c');
    drawMinisterNPC(c, 420, 356, 0.92, { coat: '#18181b', shirt: '#f8fafc', showFace: true });
    drawMinisterNPC(c, 540, 356, 0.92, { coat: '#18181b', shirt: '#f8fafc', showFace: true });
    // Màn hình máy tính trên bàn thư ký
    R(446, 352, 26, 20, '#1e293b'); R(448, 354, 22, 14, '#dbeafe');
    R(488, 352, 26, 20, '#1e293b'); R(490, 354, 22, 14, '#dbeafe');

    // Bên trái: Bục Thủ tướng / Bên bào chữa
    R(80, 348, 175, 42, '#7d4620');
    drawMinisterNPC(c, 165, 356, 0.98, { coat: '#1e293b', tie: '#b91c1c', showFace: true });
    T('THỦ TƯỚNG', 165, 384, 8, '#fde68a');

    // Bên phải: Bục Bị cáo (cựu Bộ trưởng bị bắt)
    const courtCase = S.ncbV11ActiveCourt;
    R(705, 348, 175, 42, '#7d4620');
    drawMinisterNPC(c, 795, 356, 0.98, { coat: '#334155', shirt: '#e2e8f0', showFace: true });
    T(courtCase ? String(courtCase.ministerName || 'BỊ CÁO').toUpperCase() : 'BỊ CÁO', 795, 384, 8, '#fca5a5');

    // 4. Lan can gỗ & 2 hàng ghế dự thính quay lưng hướng lên bục (giống ảnh mẫu)
    R(0, 412, W, 10, '#8c5328'); R(0, 422, W, 6, '#5c3416');
    const rowYs = [455, 526];
    rowYs.forEach((ry, ri) => {
      R(0, ry - 16, W, 8, '#7d4721');
      for (let gx = 68; gx < W - 40; gx += 78) {
        drawMinisterNPC(c, gx, ry + 6, 0.96 + ri * 0.08, {
          coat: ['#1e293b', '#27272a', '#2c3e3a', '#3f3026', '#1f2a38'][(gx + ri * 3) % 5],
          hair: ['#1c1917', '#3b2618', '#475569'][gx % 3],
          showFace: false
        });
      }
    });

    c.restore();
  }

  function startCourtCase(info) {
    ensureV11State();
    S.ncbV11ActiveCourt = {
      ministerId: info.ministerId || null,
      ministerName: info.ministerName || 'Cựu Bộ trưởng',
      ministerRole: info.ministerRole || 'Bộ chuyên trách',
      reason: info.reason || 'Liên quan đến việc chạy án bất thành',
      questions: shuffle(COURT_QUESTIONS).map(q => ({ prompt: q.prompt, options: shuffle(q.options) })),
      index: 0,
      score: 0,
      status: 'active',
      resultText: ''
    };
    log(`⚖️ <strong>TÒA ÁN TRIỆU TẬP THỦ TƯỚNG:</strong> Phiên xét xử liên quan đến việc chạy án cho <strong>${S.ncbV11ActiveCourt.ministerName}</strong> đã mở!`, 'text-amber-300 font-bold');
    toast('Tòa án đã triệu tập Thủ tướng tham dự phiên xét xử!', true);
    refreshV11Nav();
  }

  function renderCourtSide() {
    const box = $('v11CourtSide'); if (!box) return;
    const c = S.ncbV11ActiveCourt;
    if (!c) {
      box.innerHTML = `
        <div class="ncb11-card">
          <h3>CHƯA CÓ PHIÊN XÉT XỬ</h3>
          <p>Tòa án sẽ tự động triệu tập Thủ tướng sau <b>1–2 tuần</b> kể từ khi việc chạy án cho một Bộ trưởng bị bắt không thành công.</p>
          <button type="button" class="ncb11-btn ncb11-primary" id="v11CourtDemoBtn">XEM THỬ PHIÊN XÉT XỬ</button>
        </div>
        <div class="ncb11-card">
          <h3>ỨNG VIÊN ĐÃ ĐƯỢC GIẢM ÁN</h3>
          ${S.ncbV11ReleasedPool.length ? S.ncbV11ReleasedPool.map(x => `<p>• <b>${esc(x.name)}</b> (cựu ${esc(x.role)})</p>`).join('') : '<p>Chưa có cựu Bộ trưởng nào được thả sớm.</p>'}
        </div>`;
      if ($('v11CourtDemoBtn')) {
        $('v11CourtDemoBtn').onclick = () => {
          const jailed = (S.ministers || []).find(m => m && m.arrested);
          startCourtCase({
            ministerId: jailed?.id || null,
            ministerName: jailed?.name || 'Trần Minh Quân',
            ministerRole: jailed?.role || 'Bộ Tài chính',
            reason: 'Xét xử nghi vấn chạy án bất thành'
          });
          renderCourtSide(); drawCourtScene();
        };
      }
      return;
    }

    if (c.status === 'active') {
      const q = c.questions[c.index];
      box.innerHTML = `
        <div class="ncb11-card">
          <h3>PHIÊN XÉT XỬ · CÂU ${c.index + 1}/${c.questions.length}</h3>
          <p>Bị cáo: <b>${esc(c.ministerName)}</b> (${esc(c.ministerRole)})</p>
          <p style="color:#fef3c7">${esc(q.prompt)}</p>
          <div style="margin-top:8px">
            ${q.options.map((o, i) => `<button type="button" class="ncb11-btn" data-court-opt="${i}">${esc(o.label)}</button>`).join('')}
          </div>
        </div>`;
      box.querySelectorAll('[data-court-opt]').forEach(btn => {
        btn.onclick = () => {
          const opt = q.options[Number(btn.dataset.courtOpt)];
          if (!opt) return;
          c.score += opt.score;
          S.power = Math.max(0, Number(S.power || 0) + opt.pow);
          S.publicSupport = clamp(S.publicSupport + opt.pub);
          S.tension = clamp(S.tension + opt.ten);
          c.index++;
          if (c.index >= c.questions.length) {
            finishCourtCase(c);
          }
          renderCourtSide(); drawCourtScene(); window.updateUI?.(); persist();
        };
      });
    } else {
      box.innerHTML = `
        <div class="ncb11-card">
          <h3>TUYÊN ÁN</h3>
          <p>${esc(c.resultText)}</p>
          <button type="button" class="ncb11-btn ncb11-primary" id="v11CourtEndBtn">RỜI TÒA ÁN</button>
        </div>`;
      if ($('v11CourtEndBtn')) $('v11CourtEndBtn').onclick = () => { S.ncbV11ActiveCourt = null; closeCourtRoom(); };
    }
  }

  function finishCourtCase(c) {
    c.status = 'done';
    const reduced = c.score >= 3;
    if (reduced) {
      c.resultText = `Hội đồng xét xử ghi nhận tình tiết giảm nhẹ. Cựu Bộ trưởng ${c.ministerName} được giảm án, cho phép về sớm và quay lại danh sách ứng viên bổ nhiệm tân Bộ trưởng!`;
      if (c.ministerId !== null) {
        const m = (S.ministers || []).find(x => x && String(x.id) === String(c.ministerId));
        if (m) {
          m.arrested = false; m.dismissed = false; m.vacant = true; m.sealed = false;
        }
      }
      S.ncbV11ReleasedPool.push({ name: c.ministerName, role: c.ministerRole, week: week() });
      log(`⚖️ <strong>PHÁN QUYẾT GIẢM ÁN:</strong> ${c.ministerName} được trả tự do sớm và có thể được bổ nhiệm lại.`, 'text-emerald-300 font-bold');
      toast(`Tòa án tuyên giảm án cho ${c.ministerName}!`);
    } else {
      c.resultText = `Tòa án bác bỏ kiến nghị giảm nhẹ. Cựu Bộ trưởng ${c.ministerName} phải tiếp tục chấp hành án phạt đầy đủ.`;
      log(`⚖️ <strong>PHÁN QUYẾT GIỮ NGUYÊN ÁN:</strong> ${c.ministerName} tiếp tục thi hành án.`, 'text-rose-300 font-bold');
      toast(`Tòa án giữ nguyên án với ${c.ministerName}.`, true);
    }
    S.ncbV11CourtHistory.push({ name: c.ministerName, reduced, week: week() });
    refreshV11Nav();
  }

  function openCourtRoom() {
    createCourtDOM();
    $('ncbV11CourtModal').classList.add('open');
    courtOpen = true;
    renderCourtSide(); drawCourtScene();
    cancelAnimationFrame(courtRaf);
    const loop = () => { if (!courtOpen) return; drawCourtScene(); courtRaf = requestAnimationFrame(loop); };
    courtRaf = requestAnimationFrame(loop);
  }
  function closeCourtRoom() { courtOpen = false; cancelAnimationFrame(courtRaf); $('ncbV11CourtModal')?.classList.remove('open'); }

  // -----------------------------------------------------------------------
  // 7. GẮN NÚT TÒA ÁN & BỆNH VIỆN VÀO THANH MENU + MỞ RỘNG NHÃN PHÒNG HỌP
  // -----------------------------------------------------------------------
  function mountV11Nav() {
    const nav = $('ncbV6Nav');
    if (!nav) return;
    if (!$('ncbV11CourtBtn')) {
      const b = document.createElement('button');
      b.id = 'ncbV11CourtBtn'; b.type = 'button'; b.textContent = '⚖️ TÒA ÁN';
      b.addEventListener('click', openCourtRoom);
      nav.appendChild(b);
    }
    if (!$('ncbV11HospBtn')) {
      const b = document.createElement('button');
      b.id = 'ncbV11HospBtn'; b.type = 'button'; b.textContent = '🏥 BỆNH VIỆN';
      b.addEventListener('click', openHospitalRoom);
      nav.appendChild(b);
    }
    const count = nav.querySelectorAll('button').length;
    nav.style.gridTemplateColumns = `repeat(${count}, minmax(0, 1fr))`;
    refreshV11Nav();
  }

  function refreshV11Nav() {
    const cb = $('ncbV11CourtBtn');
    if (cb) cb.classList.toggle('v11-alert', !!(S.ncbV11ActiveCourt?.status === 'active'));
    const hb = $('ncbV11HospBtn');
    if (hb) hb.classList.toggle('v11-alert', Number(S.ncbV11PMHospitalUntil || 0) > week());
  }

  // Mở rộng nhãn trạng thái góc phòng họp Nội các (NẰM VIỆN / ĐÌNH CHỈ)
  function updateExtraBadges() {
    const bar = $('ncbV103AbsentBar');
    if (!bar) return;
    const curW = week();
    bar.querySelectorAll('.ncb11-extra').forEach(el => el.remove());

    if (Number(S.ncbV11RoomClosedUntil || 0) > curW) {
      const d = document.createElement('div');
      d.className = 'ncb103-chip ncb11-chip-fire ncb11-extra';
      d.innerHTML = `<span class="ncb103-tag">ĐÌNH CHỈ</span><span>Phòng họp đóng (${S.ncbV11RoomClosedUntil - curW} tuần)</span>`;
      bar.appendChild(d);
    }
    (S.ministers || []).forEach(m => {
      if (m && Number(m.inHospitalUntil || 0) > curW) {
        const d = document.createElement('div');
        d.className = 'ncb103-chip ncb11-chip-hosp ncb11-extra';
        d.innerHTML = `<span class="ncb103-tag">NẰM VIỆN</span><span>${esc(m.role || m.name)} (${m.inHospitalUntil - curW}t)</span>`;
        bar.appendChild(d);
      }
    });
  }

  // Chặn biểu quyết khi phòng họp bị cháy / đình chỉ
  ['startVoting', 'openVoting'].forEach(fnName => {
    const orig = window[fnName];
    if (typeof orig === 'function' && !orig.__ncbV11) {
      const wrap = function () {
        if (Number(S.ncbV11RoomClosedUntil || 0) > week()) {
          toast(`Phòng họp đang đóng do ${S.ncbV11RoomClosedReason}, chưa thể biểu quyết!`, true);
          return;
        }
        return orig.apply(this, arguments);
      };
      wrap.__ncbV11 = true;
      window[fnName] = wrap;
    }
  });

  // Lắng nghe sự kiện tuần mới để kích hoạt khủng hoảng / ra viện / lịch Tòa án
  let lastSeenWeek = week();
  setInterval(() => {
    enrichPendingHearings();
    if (week() !== lastSeenWeek) {
      lastSeenWeek = week();
      maybeTriggerWeeklyCrisis();
    }
    updateExtraBadges();
    refreshV11Nav();
  }, 500);

  // Xuất API tiện ích để các nút/hàm khác gọi lịch Tòa án hoặc sự kiện tấn công họp báo
  window.NCBV11 = {
    version: '11.0',
    status: 'loaded',
    getOutlet,
    openCourtRoom,
    openHospitalRoom,
    triggerAttackInPress,
    scheduleCourtForFailedBribe(minister) {
      ensureV11State();
      S.ncbV11CourtQueue.push({
        week: week() + randInt(1, 2),
        ministerId: minister?.id || null,
        ministerName: minister?.name || 'Cựu Bộ trưởng',
        ministerRole: minister?.role || 'Bộ chuyên trách',
        reason: 'Nghi vấn chạy án bất thành'
      });
      log(`⚖️ Tòa án đã thụ lý hồ sơ liên quan đến việc chạy án cho <strong>${minister?.name || 'cựu Bộ trưởng'}</strong>. Dự kiến triệu tập Thủ tướng sau 1–2 tuần.`, 'text-amber-300');
      persist();
    }
  };

  mountV11Nav();
  window.addEventListener('load', mountV11Nav, { once: true });
  console.info('[NCB V11.0] Courtroom, Hospital, Crisis & Realistic Press Pack loaded.');
})();
/* NỘI CÁC BÓNG ĐÊM — V11.1 PRESS ATTACK ANIMATIONS (OVERLAY FX)
 * Dán sau V11.0 ở cuối file upgrade.js. Không đụng vào V10.2.
 */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  if (!window.NCBV11) return;

  const REPORTER_ORIGINS = [
    [150, 278], [290, 278], [670, 278], [810, 278],
    [150, 344], [290, 344], [670, 344], [810, 344],
    [150, 412], [290, 412], [670, 412], [810, 412],
    [150, 478], [290, 478], [670, 478], [810, 478]
  ];

  function ensureOverlayCanvas() {
    const base = $('ncbV10PressCanvas');
    if (!base) return null;
    const wrap = base.parentElement;
    if (!wrap) return null;
    if (getComputedStyle(wrap).position === 'static') wrap.style.position = 'relative';

    let fx = $('ncbV11AttackFX');
    if (!fx) {
      fx = document.createElement('canvas');
      fx.id = 'ncbV11AttackFX';
      fx.width = 960;
      fx.height = 580;
      fx.style.cssText = 'position:absolute;inset:6px 6px 26px 6px;width:calc(100% - 12px);height:calc(100% - 32px);object-fit:contain;pointer-events:none;image-rendering:pixelated;z-index:20;';
      wrap.appendChild(fx);
    }
    return fx;
  }

  function playAttackFX(kind, onDone) {
    const modal = $('ncbV10PressModal');
    if (!modal || !modal.classList.contains('open')) {
      onDone?.();
      return;
    }
    const fx = ensureOverlayCanvas();
    if (!fx) { onDone?.(); return; }
    const c = fx.getContext('2d');
    const W = 960, H = 580;
    const origin = REPORTER_ORIGINS[Math.floor(Math.random() * REPORTER_ORIGINS.length)];
    const duration = kind === 'knife' ? 1900 : 1450;
    const start = performance.now();
    const sparks = Array.from({ length: 18 }, (_, i) => ({
      ang: (i / 18) * Math.PI * 2 + Math.random() * 0.3,
      spd: 2.2 + Math.random() * 4.5,
      size: 3 + Math.random() * 4
    }));

    function drawAttacker(x, y, step) {
      const bob = Math.sin(step * 22) * 3;
      c.save(); c.translate(Math.round(x), Math.round(y + bob));
      c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(-14, 18, 28, 6);
      // Chân chạy
      c.fillStyle = '#0f172a';
      c.fillRect(-9, 12 + Math.sin(step * 22) * 4, 7, 10);
      c.fillRect(2, 12 - Math.sin(step * 22) * 4, 7, 10);
      // Thân áo đen & băng đỏ
      c.fillStyle = '#18181b'; c.fillRect(-13, -4, 26, 18);
      c.fillStyle = '#dc2626'; c.fillRect(-13, 0, 26, 4);
      // Đầu & mặt
      c.fillStyle = '#e5b892'; c.fillRect(-9, -22, 18, 18);
      c.fillStyle = '#111827'; c.fillRect(-10, -25, 20, 8);
      c.fillStyle = '#dc2626'; c.fillRect(-10, -18, 20, 3);
      // Tay cầm dao giơ lên
      c.fillStyle = '#18181b'; c.fillRect(10, -14, 7, 14);
      c.fillStyle = '#e2e8f0'; c.fillRect(11, -30, 5, 16); // lưỡi dao
      c.fillStyle = '#ffffff'; c.fillRect(12, -32, 3, 6);
      c.restore();
    }

    function frame(now) {
      const elapsed = now - start;
      const p = Math.min(1, elapsed / duration);
      c.clearRect(0, 0, W, H);

      let shakeX = 0, shakeY = 0;

      if (kind === 'stone') {
        // 0..0.25: nháy đỏ ở ghế phóng viên; 0.25..0.68: đá bay; 0.68..1: va chạm
        if (p < 0.25) {
          const pulse = Math.abs(Math.sin(p * 30));
          c.strokeStyle = `rgba(239,68,68,${0.5 + pulse * 0.5})`;
          c.lineWidth = 4;
          c.beginPath(); c.arc(origin[0], origin[1] - 12, 26 + pulse * 8, 0, Math.PI * 2); c.stroke();
        } else if (p < 0.68) {
          const fly = (p - 0.25) / 0.43;
          const x = origin[0] + (480 - origin[0]) * fly;
          const y = origin[1] + (152 - origin[1]) * fly - Math.sin(fly * Math.PI) * 150;
          const sz = 10 + (1 - fly) * 6;
          c.fillStyle = 'rgba(0,0,0,0.28)'; c.fillRect(x - sz / 2, y + 18, sz, 4);
          c.fillStyle = '#64748b'; c.fillRect(x - sz / 2, y - sz / 2, sz, sz);
          c.fillStyle = '#cbd5e1'; c.fillRect(x - sz / 3, y - sz / 3, sz / 2, sz / 3);
        } else {
          const hit = (p - 0.68) / 0.32;
          shakeX = (Math.random() - 0.5) * 18 * (1 - hit);
          shakeY = (Math.random() - 0.5) * 14 * (1 - hit);
          c.fillStyle = `rgba(239,68,68,${0.42 * (1 - hit)})`;
          c.fillRect(0, 0, W, H);
          sparks.forEach(s => {
            const d = hit * 90 * s.spd / 4;
            c.fillStyle = hit < 0.4 ? '#fef08a' : '#f87171';
            c.fillRect(480 + Math.cos(s.ang) * d, 152 + Math.sin(s.ang) * d, s.size, s.size);
          });
          c.fillStyle = 'rgba(15,23,42,0.88)'; c.fillRect(240, 260, 480, 48);
          c.strokeStyle = '#ef4444'; c.lineWidth = 2; c.strokeRect(240, 260, 480, 48);
          c.fillStyle = '#fecaca'; c.font = 'bold 20px monospace'; c.textAlign = 'center';
          c.fillText('⚠️ BỊ NÉM ĐÁ TRÊN BỤC PHÁT BIỂU!', 480, 291);
        }
      } else {
        // 0..0.62: kẻ quá khích chạy dọc thảm đỏ lên bục; 0.62..1: chém & chớp đỏ
        if (p < 0.62) {
          const run = p / 0.62;
          const y = 555 - run * 365;
          const x = 480 + Math.sin(run * Math.PI * 3) * 12;
          drawAttacker(x, y, elapsed / 1000);
          c.fillStyle = `rgba(220,38,38,${0.12 + run * 0.14})`;
          c.fillRect(435, 190, 90, 365);
        } else {
          const hit = (p - 0.62) / 0.38;
          shakeX = (Math.random() - 0.5) * 24 * (1 - hit);
          shakeY = (Math.random() - 0.5) * 18 * (1 - hit);
          drawAttacker(480, 190, elapsed / 1000);
          // Vệt dao lóe sáng
          if (hit < 0.45) {
            c.strokeStyle = '#ffffff'; c.lineWidth = 6;
            c.beginPath(); c.moveTo(435, 140); c.lineTo(525, 190); c.stroke();
          }
          c.fillStyle = `rgba(185,28,28,${0.55 * (1 - hit)})`;
          c.fillRect(0, 0, W, H);
          c.fillStyle = 'rgba(15,23,42,0.92)'; c.fillRect(210, 260, 540, 50);
          c.strokeStyle = '#ef4444'; c.lineWidth = 2; c.strokeRect(210, 260, 540, 50);
          c.fillStyle = '#fecaca'; c.font = 'bold 20px monospace'; c.textAlign = 'center';
          c.fillText('🚨 KẺ QUÁ KHÍCH LAO LÊN TẤN CÔNG!', 480, 292);
        }
      }

      const base = $('ncbV10PressCanvas');
      if (base) base.style.transform = `translate(${shakeX}px, ${shakeY}px)`;

      if (p < 1) {
        requestAnimationFrame(frame);
      } else {
        c.clearRect(0, 0, W, H);
        if (base) base.style.transform = '';
        onDone?.();
      }
    }
    requestAnimationFrame(frame);
  }

  // Bọc lại hàm triggerAttackInPress của V11.0 để chạy animation trước khi mở phòng bệnh
  const origTrigger = window.NCBV11.triggerAttackInPress;
  window.NCBV11.triggerAttackInPress = function (targetMinister = null) {
    const isKnife = Math.random() < 0.42;
    playAttackFX(isKnife ? 'knife' : 'stone', () => {
      if (typeof origTrigger === 'function') origTrigger(targetMinister);
    });
    return true;
  };

  // Hàm test nhanh hiệu ứng trong Console (không làm ảnh hưởng chỉ số game)
  window.NCBV11.testAttackFX = function (kind = 'knife') {
    playAttackFX(kind);
  };

  console.info('[NCB V11.1] Press Attack Overlay FX loaded.');
})();
/* =====================================================================
 * V12.0 — NÂNG CẤP CANVAS TÒA ÁN & BỆNH VIỆN (2D PIXEL)
 *         + TINH GỌN THANH MENU PHƯƠNG ÁN B (4 NÚT CỐ ĐỊNH + NÚT ĐỘNG)
 * Đã đồng bộ trực tiếp với #ncbV6Nav, NCBV9Patch, NCBV10Press, NCBV11.
 * Giữ nguyên toàn bộ logic V6.2.6 -> V11.1.
 * ===================================================================== */
(function NCB_V12_UPGRADE() {
  if (window.__NCB_V12_LOADED__) return;
  window.__NCB_V12_LOADED__ = true;

  const S = window.state;
  const $ = (id) => document.getElementById(id);
  const week = () => Number(S?.round) || 1;

  /* -------------------------------------------------------------------
   * 1. CSS TINH GỌN PHƯƠNG ÁN B & NỚI RỘNG CANVAS NỘI CÁC
   * ------------------------------------------------------------------- */
  const style = document.createElement('style');
  style.id = 'ncb-v12-style';
  style.textContent = `
    #ncb-v12-dock {
      display: grid;
      grid-template-columns: repeat(2, minmax(120px, 1fr));
      gap: 6px;
      padding: 6px;
      background: rgba(12, 10, 9, 0.92);
      border: 1px solid #3c2f26;
      border-radius: 6px;
      width: 100%;
      box-sizing: border-box;
    }
    #ncb-v12-dock .v12-btn {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 7px 10px;
      font-family: inherit;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.4px;
      color: #f3e8d2;
      background: linear-gradient(180deg, #2b221c 0%, #1c1612 100%);
      border: 1px solid #594638;
      border-radius: 4px;
      cursor: pointer;
      transition: background 0.15s, border-color 0.15s, transform 0.1s;
    }
    #ncb-v12-dock .v12-btn:hover {
      background: linear-gradient(180deg, #3a2d24 0%, #261d17 100%);
      border-color: #c89d54;
    }
    #ncb-v12-dock .v12-btn:active { transform: translateY(1px); }

    #ncb-v12-alerts {
      display: flex;
      gap: 6px;
      margin-top: 6px;
    }
    #ncb-v12-alerts:empty { display: none; margin-top: 0; }
    .v12-alert-btn {
      flex: 1;
      padding: 7px 10px;
      font-size: 12px;
      font-weight: 800;
      letter-spacing: 0.5px;
      color: #fff5f5;
      background: linear-gradient(180deg, #8b1c1c 0%, #5e1111 100%);
      border: 1px solid #ff6b6b;
      border-radius: 4px;
      cursor: pointer;
      animation: ncbV12Pulse 1.15s infinite ease-in-out;
    }
    @keyframes ncbV12Pulse {
      0%, 100% { box-shadow: 0 0 0 0 rgba(255, 82, 82, 0.7); filter: brightness(1); }
      50% { box-shadow: 0 0 12px 2px rgba(255, 82, 82, 0.55); filter: brightness(1.18); }
    }

    .v12-sub-preview {
      display: flex;
      gap: 6px;
      margin-top: 8px;
      padding-top: 8px;
      border-top: 1px dashed #4a3a2e;
    }
    .v12-sub-btn {
      flex: 1;
      font-size: 11px;
      padding: 6px 8px;
      color: #d6c5a9;
      background: #1a1512;
      border: 1px solid #44362c;
      border-radius: 4px;
      cursor: pointer;
    }
    .v12-sub-btn:hover { border-color: #c89d54; color: #fff; }

    .v12-modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 16050;
      background: rgba(6, 5, 5, 0.84);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 12px;
    }
    .v12-modal-backdrop.open { display: flex; }
    .v12-modal-card {
      width: min(980px, 96vw);
      background: #14100d;
      border: 2px solid #6e5539;
      border-radius: 8px;
      overflow: hidden;
      box-shadow: 0 18px 48px rgba(0, 0, 0, 0.75);
      color: #f3e8d2;
    }
    .v12-modal-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 14px;
      background: #1e1813;
      border-bottom: 1px solid #4e3b2b;
      font-weight: 700;
      font-size: 13px;
      letter-spacing: 0.4px;
    }
    .v12-close-btn {
      background: #2b211a;
      border: 1px solid #5c4636;
      color: #f3e8d2;
      border-radius: 4px;
      padding: 3px 10px;
      cursor: pointer;
      font-weight: 700;
    }
    .v12-close-btn:hover { background: #5a1f1f; border-color: #ff6b6b; }
    .v12-canvas-wrap {
      position: relative;
      width: 100%;
      aspect-ratio: 16 / 9;
      background: #0b0908;
    }
    .v12-canvas-wrap canvas {
      width: 100%;
      height: 100%;
      display: block;
      image-rendering: pixelated;
      image-rendering: crisp-edges;
    }
    .v12-sub-tabs {
      display: flex;
      gap: 6px;
      padding: 10px 14px;
      background: #1a1410;
      border-bottom: 1px solid #3c2f26;
    }
    .v12-tab-btn {
      padding: 6px 12px;
      font-size: 12px;
      font-weight: 700;
      color: #d8c8ad;
      background: #241c16;
      border: 1px solid #4b3a2e;
      border-radius: 4px;
      cursor: pointer;
    }
    .v12-tab-btn.active {
      background: #3d2f22;
      border-color: #d4a656;
      color: #fff3d6;
    }
    .v12-panel-body {
      padding: 12px 14px;
      font-size: 13px;
      line-height: 1.5;
      max-height: 55vh;
      overflow-y: auto;
    }

    /* Giấu các nút cũ bị trùng trên #ncbV6Nav nhưng giữ nguyên DOM để hàm gốc vẫn gọi được */
    #ncbV6Nav.v12-compact {
      display: block !important;
      padding: 0 !important;
      background: transparent !important;
      border: 0 !important;
    }
    #ncbV6Nav.v12-compact > button {
      display: none !important;
    }

    #gameCanvas, #canvasWrapper {
      max-width: none !important;
    }
  `;
  document.head.appendChild(style);

  /* -------------------------------------------------------------------
   * 2. VẼ PIXEL-ART: TÒA ÁN HIẾN PHÁP (16:9, 640x360 pixel nội bộ)
   * ------------------------------------------------------------------- */
  function px(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function drawCourtroom(ctx, W, H, t = 0) {
    px(ctx, 0, 0, W, 62, '#2d1e15');
    for (let cx = 0; cx < W; cx += 80) {
      px(ctx, cx, 0, 8, 62, '#1f140d');
      px(ctx, cx + 8, 6, 64, 48, '#3a271b');
      px(ctx, cx + 12, 10, 56, 40, '#271911');
    }
    px(ctx, 0, 58, W, 6, '#523725');

    px(ctx, 0, 62, W, 148, '#4a3121');
    px(ctx, 0, 62, 220, 74, '#b8a991');
    px(ctx, 420, 62, 220, 74, '#b8a991');
    for (const bx of [18, 105, 455, 542]) {
      px(ctx, bx, 72, 74, 52, '#9f907a');
      px(ctx, bx + 4, 76, 66, 44, '#c4b69e');
    }
    px(ctx, 210, 62, 220, 140, '#3e271a');
    px(ctx, 224, 72, 192, 92, '#4d3222');
    px(ctx, 232, 78, 176, 80, '#3b2518');

    for (const pxX of [88, 196, 424, 532]) {
      px(ctx, pxX, 58, 20, 152, '#c8b9a0');
      px(ctx, pxX + 3, 64, 4, 140, '#e0d3bc');
      px(ctx, pxX + 13, 64, 4, 140, '#9c8c75');
      px(ctx, pxX - 4, 58, 28, 8, '#e3d5bd');
      px(ctx, pxX - 4, 198, 28, 10, '#8d7d66');
    }

    for (const dx of [20, 566]) {
      px(ctx, dx, 134, 54, 78, '#2b1b12');
      px(ctx, dx + 4, 138, 22, 70, '#5a3a26');
      px(ctx, dx + 28, 138, 22, 70, '#5a3a26');
      px(ctx, dx + 22, 172, 3, 5, '#d4a64a');
      px(ctx, dx + 29, 172, 3, 5, '#d4a64a');
    }

    const ex = 320, ey = 114;
    ctx.strokeStyle = '#c89b3c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(ex, ey, 30, 0.35 * Math.PI, 0.65 * Math.PI, true);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ex, ey, 30, 0.35 * Math.PI, 1.65 * Math.PI, false);
    ctx.stroke();
    px(ctx, ex - 2, ey - 22, 4, 42, '#f0c85f');
    px(ctx, ex - 10, ey + 18, 20, 5, '#d4a64a');
    px(ctx, ex - 20, ey - 16, 40, 3, '#f0c85f');
    px(ctx, ex - 20, ey - 14, 1, 14, '#e6bd53');
    px(ctx, ex + 19, ey - 14, 1, 14, '#e6bd53');
    px(ctx, ex - 27, ey, 15, 3, '#f0c85f');
    px(ctx, ex + 12, ey, 15, 3, '#f0c85f');

    const floorY = 204;
    const rows = 9, cols = 20;
    const tileH = (H - floorY) / rows;
    for (let r = 0; r < rows; r++) {
      const y = floorY + r * tileH;
      const spread = 1 + r * 0.08;
      for (let c = 0; c < cols; c++) {
        const w = (W / cols) * spread;
        const x = W / 2 + (c - cols / 2) * w;
        const isDark = (r + c) % 2 === 0;
        px(ctx, x, y, w + 1, tileH + 1, isDark ? '#3a3430' : '#cfc7b9');
      }
    }

    px(ctx, 272, floorY + 26, 96, H - floorY, '#7a1920');
    px(ctx, 276, floorY + 26, 4, H - floorY, '#9e242c');
    px(ctx, 360, floorY + 26, 4, H - floorY, '#9e242c');
    px(ctx, 282, floorY + 26, 76, H - floorY, '#891d25');

    px(ctx, 88, 198, 70, 14, '#6e1920');
    px(ctx, 482, 198, 70, 14, '#6e1920');
    px(ctx, 96, 186, 62, 12, '#7d1e26');
    px(ctx, 482, 186, 62, 12, '#7d1e26');

    const seatXs = [152, 200, 248, 296, 344, 392, 440, 488];
    seatXs.forEach((sx, i) => {
      const archY = Math.abs(i - 3.5) * 3.2;
      px(ctx, sx - 13, 142 + archY, 26, 30, '#362118');
      px(ctx, sx - 10, 145 + archY, 20, 24, '#4c3024');
      px(ctx, sx - 9, 160 + archY, 18, 16, '#18181b');
      px(ctx, sx - 2, 160 + archY, 4, 5, '#e8d9be');
      px(ctx, sx - 5, 149 + archY, 10, 10, i % 2 === 0 ? '#d8b498' : '#c99f80');
      px(ctx, sx - 6, 147 + archY, 12, 4, i % 3 === 0 ? '#cfd3d8' : '#2a201b');
    });

    px(ctx, 132, 174, 376, 46, '#5a3a25');
    px(ctx, 128, 170, 384, 7, '#7d5438');
    px(ctx, 132, 214, 376, 6, '#382214');
    for (let bx = 148; bx < 496; bx += 44) {
      px(ctx, bx, 182, 34, 26, '#482d1c');
      px(ctx, bx + 4, 186, 26, 18, '#613f29');
    }

    for (const lx of [172, 224, 272, 320, 368, 416, 468]) {
      const ly = 162;
      px(ctx, lx - 1, ly + 4, 2, 6, '#b88b35');
      px(ctx, lx - 5, ly, 10, 5, '#ffd773');
      const grad = ctx.createRadialGradient(lx, ly + 2, 1, lx, ly + 2, 22);
      grad.addColorStop(0, 'rgba(255, 220, 120, 0.35)');
      grad.addColorStop(1, 'rgba(255, 200, 90, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(lx - 22, ly - 20, 44, 44);
    }
    for (const mx of [186, 286, 354, 454]) {
      px(ctx, mx - 7, 161, 14, 10, '#1e2024');
      px(ctx, mx - 5, 163, 10, 6, '#313a42');
    }

    px(ctx, 250, 224, 140, 26, '#5c3c27');
    px(ctx, 246, 220, 148, 6, '#7a5236');
    px(ctx, 264, 213, 18, 8, '#e8e0d0');
    px(ctx, 308, 211, 16, 10, '#d8d0c0');
    px(ctx, 360, 212, 8, 9, '#ffd773');

    for (const lx of [154, 444]) {
      px(ctx, lx, 228, 42, 42, '#543522');
      px(ctx, lx - 4, 224, 50, 6, '#7c5236');
      px(ctx, lx + 8, 236, 26, 24, '#3e2618');
      px(ctx, lx + 12, 218, 18, 6, '#e2dacb');
      px(ctx, lx + 20, 212, 2, 10, '#1f2328');
    }

    const railY = 278;
    px(ctx, 0, railY, 270, 6, '#734c32');
    px(ctx, 370, railY, 270, 6, '#734c32');
    px(ctx, 0, railY + 24, 270, 6, '#482d1c');
    px(ctx, 370, railY + 24, 270, 6, '#482d1c');
    for (let rx = 12; rx < 264; rx += 14) {
      px(ctx, rx, railY + 6, 6, 18, '#5a3a25');
      px(ctx, rx + 1, railY + 10, 4, 10, '#7c5236');
    }
    for (let rx = 382; rx < 632; rx += 14) {
      px(ctx, rx, railY + 6, 6, 18, '#5a3a25');
      px(ctx, rx + 1, railY + 10, 4, 10, '#7c5236');
    }
    for (const postX of [0, 128, 260, 368, 498, 624]) {
      px(ctx, postX, railY - 4, 14, 36, '#62402a');
      px(ctx, postX + 2, railY - 2, 10, 4, '#8b5e3f');
    }

    for (const by of [318, 344]) {
      px(ctx, 20, by, 215, 18, '#4a2f1d');
      px(ctx, 20, by - 4, 215, 5, '#6d472e');
      px(ctx, 405, by, 215, 18, '#4a2f1d');
      px(ctx, 405, by - 4, 215, 5, '#6d472e');
    }

    for (const chX of [125, 198, 442, 515]) {
      const sway = Math.sin(t * 0.001 + chX) * 0.6;
      px(ctx, chX + sway - 1, 0, 2, 34, '#9a7432');
      px(ctx, chX + sway - 18, 34, 36, 4, '#c89b3c');
      for (const ox of [-16, -6, 6, 16]) {
        px(ctx, chX + sway + ox - 2, 29, 4, 6, '#fff1b5');
      }
      const g = ctx.createRadialGradient(chX, 32, 4, chX, 32, 74);
      g.addColorStop(0, 'rgba(255, 224, 140, 0.24)');
      g.addColorStop(1, 'rgba(255, 200, 90, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(chX - 74, 0, 148, 120);
    }
  }

  /* -------------------------------------------------------------------
   * 3. VẼ PIXEL-ART: BỆNH VIỆN VIP — GÓC NHÌN THỨ 1 CỦA THỦ TƯỚNG
   * ------------------------------------------------------------------- */
  function drawHospitalPOV(ctx, W, H, t = 0) {
    px(ctx, 0, 0, W, 38, '#544e47');
    px(ctx, 0, 38, W, 148, '#b9b4a8');
    px(ctx, 0, 128, W, 58, '#5c3c27');
    px(ctx, 0, 124, W, 5, '#7c5337');

    ctx.fillStyle = '#9c968a';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(148, 38); ctx.lineTo(148, 186); ctx.lineTo(0, 260); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4f3321';
    ctx.beginPath();
    ctx.moveTo(0, 152); ctx.lineTo(148, 128); ctx.lineTo(148, 186); ctx.lineTo(0, 260); ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#9e978a';
    ctx.beginPath();
    ctx.moveTo(W, 0); ctx.lineTo(492, 38); ctx.lineTo(492, 186); ctx.lineTo(W, 260); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#533522';
    ctx.beginPath();
    ctx.moveTo(W, 152); ctx.lineTo(492, 128); ctx.lineTo(492, 186); ctx.lineTo(W, 260); ctx.closePath();
    ctx.fill();

    for (const wx of [258, 374]) {
      px(ctx, wx, 58, 56, 72, '#1f2b40');
      ctx.fillStyle = '#1f2b40';
      ctx.beginPath(); ctx.arc(wx + 28, 60, 28, Math.PI, 0); ctx.fill();
      for (let i = 0; i < 16; i++) {
        const lx = wx + 4 + ((i * 19 + wx) % 46);
        const ly = 96 + ((i * 13) % 28);
        px(ctx, lx, ly, 2, 2, i % 3 === 0 ? '#ffe599' : '#9cc2ff');
      }
      px(ctx, wx + 26, 32, 4, 98, '#563925');
      px(ctx, wx, 78, 56, 4, '#563925');
      px(ctx, wx, 104, 56, 4, '#563925');
      px(ctx, wx - 6, 48, 12, 92, '#415566');
      px(ctx, wx + 50, 48, 12, 92, '#415566');

      const moon = ctx.createLinearGradient(wx, 60, wx - 40, 210);
      moon.addColorStop(0, 'rgba(170, 205, 255, 0.22)');
      moon.addColorStop(1, 'rgba(170, 205, 255, 0)');
      ctx.fillStyle = moon;
      ctx.beginPath();
      ctx.moveTo(wx, 65); ctx.lineTo(wx + 56, 65); ctx.lineTo(wx - 20, 215); ctx.lineTo(wx - 90, 215); ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = '#5a3a26';
    ctx.beginPath();
    ctx.moveTo(548, 92); ctx.lineTo(618, 84); ctx.lineTo(618, 224); ctx.lineTo(548, 204); ctx.closePath();
    ctx.fill();
    px(ctx, 558, 104, 22, 40, '#c8d6d6');
    px(ctx, 586, 101, 22, 42, '#c8d6d6');
    px(ctx, 576, 158, 4, 10, '#d4a64a');
    px(ctx, 585, 158, 4, 10, '#d4a64a');

    px(ctx, 496, 60, 28, 126, '#d3cec2');
    px(ctx, 502, 60, 4, 126, '#b8b1a3');
    px(ctx, 514, 60, 4, 126, '#b8b1a3');

    px(ctx, 0, 186, W, H - 186, '#9c988e');
    for (let y = 186; y < H; y += 22) px(ctx, 0, y, W, 1, '#7e7a71');
    for (let x = 0; x < W; x += 48) {
      ctx.strokeStyle = 'rgba(80,75,68,0.4)';
      ctx.beginPath(); ctx.moveTo(x, 186); ctx.lineTo(W / 2 + (x - W / 2) * 1.8, H); ctx.stroke();
    }
    px(ctx, 370, 240, 230, 88, '#6e5c4a');
    px(ctx, 378, 246, 214, 76, '#87725c');
    px(ctx, 386, 252, 198, 64, '#5e4e3e');

    px(ctx, 378, 168, 94, 10, '#6a462f');
    px(ctx, 386, 178, 8, 26, '#482d1c');
    px(ctx, 456, 178, 8, 26, '#482d1c');
    px(ctx, 434, 158, 24, 12, '#d8ceb9');
    px(ctx, 412, 158, 14, 10, '#222');

    for (const [cx, cy] of [[336, 184], [430, 192]]) {
      px(ctx, cx, cy, 52, 46, '#2e2926');
      px(ctx, cx + 4, cy + 4, 44, 34, '#433b36');
      px(ctx, cx - 4, cy + 24, 12, 22, '#282320');
      px(ctx, cx + 44, cy + 24, 12, 22, '#282320');
    }

    px(ctx, 84, 108, 4, 210, '#b5bbc2');
    px(ctx, 64, 108, 44, 4, '#b5bbc2');
    px(ctx, 66, 114, 22, 34, '#c7e3ee');
    px(ctx, 70, 120, 14, 24, '#e6f5fa');
    px(ctx, 94, 114, 18, 32, '#c7e3ee');
    px(ctx, 98, 120, 10, 22, '#e6f5fa');
    px(ctx, 128, 152, 54, 42, '#b8bec5');
    px(ctx, 134, 158, 42, 28, '#16241f');
    px(ctx, 150, 194, 10, 62, '#8d959e');
    px(ctx, 132, 246, 46, 8, '#7a828a');

    ctx.strokeStyle = '#47ff85';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x < 40; x++) {
      const phase = ((x + t * 0.035) % 40) / 40;
      let yOff = 0;
      if (phase > 0.42 && phase < 0.47) yOff = -8;
      else if (phase >= 0.47 && phase < 0.51) yOff = 6;
      else if (phase >= 0.51 && phase < 0.56) yOff = -3;
      const gx = 135 + x;
      const gy = 172 + yOff;
      if (x === 0) ctx.moveTo(gx, gy);
      else ctx.lineTo(gx, gy);
    }
    ctx.stroke();

    px(ctx, 0, 268, 72, 92, '#4a301e');
    px(ctx, 16, 232, 34, 28, '#ffe08a');
    px(ctx, 22, 260, 22, 16, '#c89b3c');
    const lampG = ctx.createRadialGradient(32, 244, 6, 32, 244, 110);
    lampG.addColorStop(0, 'rgba(255, 224, 140, 0.32)');
    lampG.addColorStop(1, 'rgba(255, 190, 90, 0)');
    ctx.fillStyle = lampG;
    ctx.fillRect(0, 140, 160, 220);

    px(ctx, 212, 216, 216, 18, '#c9c2b2');
    px(ctx, 222, 222, 196, 8, '#8d877a');

    const breath = Math.sin(t * 0.0022) * 2;
    ctx.fillStyle = '#d9dfe6';
    ctx.beginPath();
    ctx.moveTo(118, H);
    ctx.lineTo(204, 232 + breath);
    ctx.lineTo(436, 232 + breath);
    ctx.lineTo(522, H);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#5c768d';
    ctx.beginPath();
    ctx.moveTo(164, 274 + breath);
    ctx.lineTo(476, 274 + breath);
    ctx.lineTo(492, 294 + breath);
    ctx.lineTo(148, 294 + breath);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#e0b392';
    ctx.beginPath();
    ctx.moveTo(200, H);
    ctx.lineTo(232, 318);
    ctx.lineTo(286, 312);
    ctx.lineTo(300, 326);
    ctx.lineTo(288, 344);
    ctx.lineTo(238, H);
    ctx.closePath();
    ctx.fill();
    px(ctx, 240, 324, 16, 5, '#f2eee4');
    px(ctx, 245, 319, 6, 16, '#f2eee4');

    ctx.strokeStyle = '#cfe8f2';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(240, 328);
    ctx.quadraticCurveTo(132, 340, 78, 152);
    ctx.stroke();
  }

  /* -------------------------------------------------------------------
   * 4. TẠO MODAL XEM THỬ & MENU GỘP (CHÍNH PHỦ / TRUYỀN THÔNG)
   * ------------------------------------------------------------------- */
  function createModal(id, title, bodyHTML) {
    const backdrop = document.createElement('div');
    backdrop.id = id;
    backdrop.className = 'v12-modal-backdrop';
    backdrop.innerHTML = `
      <div class="v12-modal-card">
        <div class="v12-modal-head">
          <span>${title}</span>
          <button type="button" class="v12-close-btn" data-close="${id}">ĐÓNG</button>
        </div>
        ${bodyHTML}
      </div>
    `;
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop || e.target.dataset.close === id) {
        backdrop.classList.remove('open');
      }
    });
    document.body.appendChild(backdrop);
    return backdrop;
  }

  const courtModal = createModal(
    'v12-court-modal',
    '⚖️ TÒA ÁN HIẾN PHÁP & TƯ PHÁP (BẢN VẼ V12)',
    `<div class="v12-canvas-wrap"><canvas id="v12-court-canvas" width="640" height="360"></canvas></div>`
  );
  const hospitalModal = createModal(
    'v12-hospital-modal',
    '🏥 PHÒNG BỆNH VIP — GÓC NHÌN THỦ TƯỚNG (BẢN VẼ V12)',
    `<div class="v12-canvas-wrap"><canvas id="v12-hospital-canvas" width="640" height="360"></canvas></div>`
  );
  const govModal = createModal(
    'v12-gov-modal',
    '🏛️ CHÍNH PHỦ & NGUỒN LỰC',
    `
      <div class="v12-sub-tabs">
        <button class="v12-tab-btn active" data-tab="gov">Chính phủ</button>
        <button class="v12-tab-btn" data-tab="res">Nguồn lực</button>
      </div>
      <div class="v12-panel-body" id="v12-gov-body">
        <p>Quản lý nội các, nhiệm vụ các bộ và theo dõi nguồn lực điều hành tại đây.</p>
        <div class="v12-sub-preview">
          <button class="v12-sub-btn" id="v12-preview-court">⚖️ Xem thử Tòa án (V12)</button>
          <button class="v12-sub-btn" id="v12-preview-hospital">🏥 Xem thử Bệnh viện (V12)</button>
        </div>
      </div>
    `
  );
  const mediaModal = createModal(
    'v12-media-modal',
    '📰 TRUYỀN THÔNG (BÁO CHÍ & HỌP BÁO)',
    `
      <div class="v12-sub-tabs">
        <button class="v12-tab-btn active" data-tab="press">Báo chí</button>
        <button class="v12-tab-btn" data-tab="briefing">Họp báo</button>
      </div>
      <div class="v12-panel-body" id="v12-media-body">
        <p>Chuyển nhanh giữa mục điểm tin <b>Báo chí</b> và điều hành <b>Họp báo</b>.</p>
      </div>
    `
  );

  function renderLoop(ts) {
    if (courtModal.classList.contains('open')) {
      const cv = $('v12-court-canvas');
      if (cv) drawCourtroom(cv.getContext('2d'), cv.width, cv.height, ts);
    }
    if (hospitalModal.classList.contains('open')) {
      const cv = $('v12-hospital-canvas');
      if (cv) drawHospitalPOV(cv.getContext('2d'), cv.width, cv.height, ts);
    }
    requestAnimationFrame(renderLoop);
  }
  requestAnimationFrame(renderLoop);

  /* -------------------------------------------------------------------
   * 5. PHƯƠNG ÁN B: GẮN TRỰC TIẾP VÀO #ncbV6Nav & ĐỒNG BỘ NÚT GỐC
   * ------------------------------------------------------------------- */
  function clickNavButtonByText(regex) {
    const nav = $('ncbV6Nav');
    if (!nav) return false;
    const btns = Array.from(nav.querySelectorAll('button'));
    const target = btns.find((b) => regex.test((b.textContent || '').trim()));
    if (target) {
      target.click();
      return true;
    }
    return false;
  }

  function mountCompactMenu() {
    if ($('ncb-v12-dock-wrap')) return;
    const nav = $('ncbV6Nav');
    const host = nav || document.body;

    if (nav) nav.classList.add('v12-compact');

    const wrap = document.createElement('div');
    wrap.id = 'ncb-v12-dock-wrap';
    if (!nav) {
      wrap.style.cssText = 'position:fixed;bottom:10px;right:10px;z-index:9000;width:300px;';
    }
    wrap.innerHTML = `
      <div id="ncb-v12-dock">
        <button type="button" class="v12-btn" id="v12-btn-gov">🏛️ CHÍNH PHỦ</button>
        <button type="button" class="v12-btn" id="v12-btn-media">📰 TRUYỀN THÔNG</button>
        <button type="button" class="v12-btn" id="v12-btn-parl">🏛️ QUỐC HỘI</button>
        <button type="button" class="v12-btn" id="v12-btn-log">📜 NHẬT KÝ</button>
      </div>
      <div id="ncb-v12-alerts"></div>
    `;
    host.appendChild(wrap);

    // 4 nút cố định gọi thẳng vào các module V6/V9/V10 thật
    $('v12-btn-gov').onclick = () => govModal.classList.add('open');
    $('v12-btn-media').onclick = () => mediaModal.classList.add('open');
    $('v12-btn-parl').onclick = () => {
      if (window.NCBV9Patch?.openParliamentRoom) window.NCBV9Patch.openParliamentRoom();
      else $('ncbV9ParliamentBtn')?.click();
    };
    $('v12-btn-log').onclick = () => {
      clickNavButtonByText(/nhật ký|diễn biến|lịch sử|log/i);
    };

    // 2 nút xem thử đồ họa V12 trong Chính phủ
    $('v12-preview-court').onclick = () => {
      govModal.classList.remove('open');
      courtModal.classList.add('open');
    };
    $('v12-preview-hospital').onclick = () => {
      govModal.classList.remove('open');
      hospitalModal.classList.add('open');
    };

    // Chuyển tab trong Chính phủ & Nguồn lực
    govModal.querySelectorAll('.v12-tab-btn').forEach((btn) => {
      btn.onclick = () => {
        govModal.querySelectorAll('.v12-tab-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        govModal.classList.remove('open');
        if (btn.dataset.tab === 'res') clickNavButtonByText(/nguồn lực|kinh tế|ngân sách|tài chính/i);
        else clickNavButtonByText(/chính phủ|nội các|bộ máy|tổng quan/i);
      };
    });

    // Chuyển tab trong Truyền thông (Báo chí & Họp báo)
    mediaModal.querySelectorAll('.v12-tab-btn').forEach((btn) => {
      btn.onclick = () => {
        mediaModal.querySelectorAll('.v12-tab-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        mediaModal.classList.remove('open');
        if (btn.dataset.tab === 'briefing') {
          if (window.NCBV10Press?.openPressRoom) window.NCBV10Press.openPressRoom();
          else $('ncbV10PressBtn')?.click();
        } else {
          clickNavButtonByText(/báo chí|truyền thông|tin tức/i);
        }
      };
    });
  }

  // Đồng bộ nút đỏ nhấp nháy theo đúng state thật của V11.0
  function syncDynamicAlerts() {
    const alertBox = $('ncb-v12-alerts');
    if (!alertBox) return;

    const courtActive = Boolean(
      S?.ncbV11ActiveCourt?.status === 'active' || window.__NCB_COURT_SUMMONS__
    );
    const hospitalActive = Boolean(
      Number(S?.ncbV11PMHospitalUntil || 0) > week() || window.__NCB_HOSPITAL_ACTIVE__
    );

    let html = '';
    if (courtActive) {
      html += `<button type="button" class="v12-alert-btn" id="v12-alert-court">⚖️ TÒA ÁN</button>`;
    }
    if (hospitalActive) {
      html += `<button type="button" class="v12-alert-btn" id="v12-alert-hospital">🏥 BỆNH VIỆN</button>`;
    }
    alertBox.innerHTML = html;

    const cBtn = $('v12-alert-court');
    if (cBtn) {
      cBtn.onclick = () => {
        if (S?.ncbV11ActiveCourt?.status === 'active' && window.NCBV11?.openCourtRoom) {
          window.NCBV11.openCourtRoom();
        } else {
          courtModal.classList.add('open');
        }
      };
    }
    const hBtn = $('v12-alert-hospital');
    if (hBtn) {
      hBtn.onclick = () => {
        if (Number(S?.ncbV11PMHospitalUntil || 0) > week() && window.NCBV11?.openHospitalRoom) {
          window.NCBV11.openHospitalRoom();
        } else {
          hospitalModal.classList.add('open');
        }
      };
    }
  }

  window.NCBV12 = {
    openCourt: () => courtModal.classList.add('open'),
    openHospital: () => hospitalModal.classList.add('open'),
    setAlerts({ court, hospital } = {}) {
      if (typeof court === 'boolean') window.__NCB_COURT_SUMMONS__ = court;
      if (typeof hospital === 'boolean') window.__NCB_HOSPITAL_ACTIVE__ = hospital;
      syncDynamicAlerts();
    },
    drawCourtroom,
    drawHospitalPOV,
  };

  function boot() {
    mountCompactMenu();
    syncDynamicAlerts();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
  setInterval(() => {
    mountCompactMenu();
    syncDynamicAlerts();
  }, 1200);
})();
<!-- ==================== NCB V12.0 — THREAT HEAT & SECURITY EVENTS ==================== -->
<style>
  /* Nhãn Nguy cơ cạnh thanh menu V12 */
  #ncb-v12-threat-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    margin-left: 8px;
    border: 1px solid #6b5344;
    background: #1b1512;
    color: #e8c99b;
    font-family: monospace;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.4px;
    border-radius: 2px;
    user-select: none;
  }
  #ncb-v12-threat-badge.lvl-mid { border-color: #c78b36; color: #f6c46d; }
  #ncb-v12-threat-badge.lvl-high { border-color: #c9463d; color: #ff7b72; }
  #ncb-v12-threat-badge.lvl-crit {
    border-color: #ff3b30;
    background: #331010;
    color: #ffb4ae;
    animation: ncbV12Pulse 1s infinite alternate;
  }

  /* Overlay & Popup 16:9 */
  #ncb-v12-event-overlay {
    position: fixed;
    inset: 0;
    z-index: 99990;
    background: rgba(8, 6, 5, 0.84);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    font-family: monospace;
  }
  #ncb-v12-event-card {
    width: min(760px, 96vw);
    background: #16110f;
    border: 2px solid #7d5f47;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.85);
    color: #f0e6d8;
    overflow: hidden;
  }
  #ncb-v12-event-card.urgent {
    border-color: #e03e36;
    animation: ncbV12Shake 0.45s ease-in-out, ncbV12RedFlash 0.8s ease-out;
  }
  .ncb-v12-img-wrap {
    position: relative;
    width: 100%;
    aspect-ratio: 16 / 9;
    background: #0b0807;
    overflow: hidden;
    border-bottom: 2px solid #4a382c;
  }
  .ncb-v12-img-wrap img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    image-rendering: pixelated;
    display: block;
  }
  .ncb-v12-caption-bar {
    padding: 12px 16px 8px;
    background: #1e1714;
    border-bottom: 1px solid #3c2e25;
  }
  .ncb-v12-title {
    margin: 0 0 6px;
    font-size: 16px;
    font-weight: 700;
    color: #f2be6b;
    letter-spacing: 0.6px;
  }
  #ncb-v12-event-card.urgent .ncb-v12-title { color: #ff6b61; }
  .ncb-v12-desc {
    margin: 0 0 8px;
    font-size: 13px;
    line-height: 1.5;
    color: #e6dac8;
  }
  .ncb-v12-impact {
    display: inline-block;
    padding: 3px 8px;
    font-size: 11px;
    color: #ffd38c;
    background: #2b2019;
    border: 1px solid #6b4f3a;
  }
  .ncb-v12-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    padding: 12px 16px 14px;
    background: #140f0d;
  }
  .ncb-v12-btn {
    flex: 1 1 200px;
    padding: 10px 12px;
    background: #2a201b;
    border: 1px solid #8a6a50;
    color: #f4e8d6;
    font-family: monospace;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
    text-align: center;
    transition: background 0.15s, border-color 0.15s;
  }
  .ncb-v12-btn:hover { background: #3b2c24; border-color: #d9a15b; }
  .ncb-v12-btn.danger { background: #3a1919; border-color: #c9463d; color: #ffbdb8; }
  .ncb-v12-btn.danger:hover { background: #4f2020; border-color: #ff6b61; }
  .ncb-v12-btn.primary { background: #213022; border-color: #5c9160; color: #c8f0cb; }
  .ncb-v12-btn.primary:hover { background: #2b422d; border-color: #82c987; }

  @keyframes ncbV12Pulse {
    from { box-shadow: 0 0 0 rgba(255, 59, 48, 0.2); }
    to { box-shadow: 0 0 10px rgba(255, 59, 48, 0.75); }
  }
  @keyframes ncbV12Shake {
    0%, 100% { transform: translate(0, 0); }
    15% { transform: translate(-6px, 3px); }
    30% { transform: translate(6px, -4px); }
    45% { transform: translate(-5px, -2px); }
    60% { transform: translate(5px, 3px); }
    75% { transform: translate(-3px, 1px); }
  }
  @keyframes ncbV12RedFlash {
    0% { box-shadow: 0 0 0 6px rgba(255, 45, 32, 0.9), 0 20px 60px rgba(0,0,0,0.85); }
    100% { box-shadow: 0 0 0 0 rgba(255, 45, 32, 0), 0 20px 60px rgba(0,0,0,0.85); }
  }
</style>

<script>
(function () {
  if (window.NCBV12 && window.NCBV12.__threatPatchLoaded) return;

  const IMG_BASE = 'assets/events/';
  const EVENTS = {
    riot_stones: {
      img: 'riot_stones.png',
      title: 'ĐỤNG ĐỘ TRƯỚC TRỤ SỞ',
      desc: 'Đám đông quá khích tụ tập ném đá, chai lọ qua hàng rào nhằm vào {target}. Lực lượng an ninh đã dựng khiên cản phá nhưng hình ảnh chính phủ bị ảnh hưởng.',
      impact: 'Uy tín giảm · Nguy cơ -20 · Cooldown 2 tuần',
      urgent: false,
      heatDrop: 20,
      cooldownKey: 'minor',
      cooldownWeeks: 2
    },
    car_paint: {
      img: 'car_paint.png',
      title: 'PHỤC KÍCH XE CÔNG VỤ',
      desc: 'Xe chở {target} bị đám đông vây chặn và tạt sơn giữa phố đêm. Vệ sĩ đã kịp bảo vệ an toàn, nhưng hoạt động của Bộ sẽ đình trệ nhẹ.',
      impact: 'Hiệu suất Bộ giảm {weeks} tuần · Trung thành giảm nhẹ · Nguy cơ -20',
      urgent: false,
      heatDrop: 20,
      cooldownKey: 'minor',
      cooldownWeeks: 2
    },
    press_attack: {
      img: 'press_attack.png',
      title: 'KHẨN CẤP: TẤN CÔNG CÁ NHÂN',
      desc: 'Một kẻ quá khích lao vào tấn công {target} ngay giữa buổi họp báo. Vệ sĩ đã khống chế thủ phạm và đưa nạn nhân rời hiện trường cấp cứu.',
      impact: '{severity} · Nguy cơ -45 · Cooldown 6 tuần',
      urgent: true,
      heatDrop: 45,
      cooldownKey: 'major',
      cooldownWeeks: 6
    },
    hq_fire: {
      img: 'hq_fire.png',
      title: 'THẢM HỌA: CHÁY TRỤ SỞ',
      desc: 'Đám cháy lớn bùng phát tại {building} trong đêm. Lực lượng cứu hỏa đã được huy động tối đa; toàn bộ chính quyền chuyển sang trạng thái khẩn cấp.',
      impact: 'Uy tín & Ngân sách giảm mạnh · Nguy cơ -55 · Cooldown 6 tuần',
      urgent: true,
      heatDrop: 55,
      cooldownKey: 'major',
      cooldownWeeks: 6
    },
    secret_warning: {
      img: 'secret_warning.png',
      title: 'BÁO CÁO AN NINH MẬT (MỐC {milestone})',
      descByMilestone: {
        30: 'Dư luận bắt đầu kích động, xuất hiện các nhóm tụ tập tự phát quanh khu vực chính phủ.',
        60: 'Tình báo ghi nhận nguy cơ tấn công cá nhân nhằm vào Thủ tướng hoặc Bộ trưởng.',
        85: 'Báo động đặc biệt: Nguy cơ bạo loạn đốt phá và ám sát rất cao trong tuần tới.'
      },
      impact: 'Cảnh báo sớm · Chỉ hiện 1 lần mỗi mốc',
      urgent: false
    }
  };

  function getState() {
    if (typeof window.state === 'object' && window.state) return window.state;
    if (typeof state === 'object' && state) return state;
    window.__ncbFallbackState = window.__ncbFallbackState || {};
    return window.__ncbFallbackState;
  }

  function ensureFields() {
    const s = getState();
    if (typeof s.ncbV12ThreatHeat !== 'number') s.ncbV12ThreatHeat = 0;
    if (!s.ncbV12Cooldowns) s.ncbV12Cooldowns = { minor: 0, major: 0 };
    if (!s.ncbV12WarnedMilestones) s.ncbV12WarnedMilestones = { 30: false, 60: false, 85: false };
    if (!s.ncbV12MinisterStatus) s.ncbV12MinisterStatus = {};
    if (typeof s.ncbV12HospitalAlert !== 'boolean') s.ncbV12HospitalAlert = false;
    return s;
  }

  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, Math.round(n)));
  }

  function getApproval() {
    const s = getState();
    if (typeof s.approval === 'number') return s.approval;
    if (typeof s.trust === 'number') return s.trust;
    if (typeof s.popularity === 'number') return s.popularity;
    return 50;
  }

  function applyStatDelta(delta) {
    const s = getState();
    if (delta.approval) {
      if (typeof s.approval === 'number') s.approval = clamp(s.approval + delta.approval, 0, 100);
      else if (typeof s.trust === 'number') s.trust = clamp(s.trust + delta.approval, 0, 100);
    }
    if (delta.budget && typeof s.budget === 'number') {
      s.budget = Math.max(0, Math.round(s.budget + delta.budget));
    }
    if (delta.loyalty && Array.isArray(s.ministers)) {
      s.ministers.forEach(m => {
        if (typeof m.loyalty === 'number') m.loyalty = clamp(m.loyalty + delta.loyalty, 0, 100);
      });
    }
    if (delta.heat) addThreat(delta.heat);
    if (typeof window.render === 'function') {
      try { window.render(); } catch (_) {}
    }
    updateBadge();
  }

  function pickMinisterTarget(hotspotHint) {
    const s = getState();
    const list = Array.isArray(s.ministers) && s.ministers.length ? s.ministers : [
      { id: 'finance', name: 'Bộ trưởng Tài chính', role: 'Tài chính' },
      { id: 'interior', name: 'Bộ trưởng Nội vụ', role: 'Nội vụ' },
      { id: 'economy', name: 'Bộ trưởng Kinh tế', role: 'Kinh tế' },
      { id: 'justice', name: 'Bộ trưởng Tư pháp', role: 'Tư pháp' }
    ];
    if (hotspotHint) {
      const matched = list.find(m =>
        (m.role || '').toLowerCase().includes(hotspotHint) ||
        (m.name || '').toLowerCase().includes(hotspotHint)
      );
      if (matched) return matched;
    }
    const scandal = list.find(m => m.hasScandal || m.scandal);
    if (scandal && Math.random() < 0.65) return scandal;
    return list[Math.floor(Math.random() * list.length)];
  }

  function addThreat(delta) {
    const s = ensureFields();
    const prev = s.ncbV12ThreatHeat;
    s.ncbV12ThreatHeat = clamp(prev + delta, 0, 100);
    updateBadge();
    return s.ncbV12ThreatHeat;
  }

  function setThreat(n) {
    const s = ensureFields();
    s.ncbV12ThreatHeat = clamp(Number(n) || 0, 0, 100);
    updateBadge();
    return s.ncbV12ThreatHeat;
  }

  function getThreat() {
    return ensureFields().ncbV12ThreatHeat;
  }

  function updateBadge() {
    const s = ensureFields();
    let badge = document.getElementById('ncb-v12-threat-badge');
    if (!badge) {
      const anchor =
        document.querySelector('#ncb-v12-nav, .ncb-v12-toolbar, .ncb-nav, nav, header') ||
        document.body;
      badge = document.createElement('span');
      badge.id = 'ncb-v12-threat-badge';
      anchor.appendChild(badge);
    }
    const h = s.ncbV12ThreatHeat;
    badge.className = '';
    if (h >= 85) badge.classList.add('lvl-crit');
    else if (h >= 60) badge.classList.add('lvl-high');
    else if (h >= 30) badge.classList.add('lvl-mid');
    badge.textContent = `Nguy cơ: ${h}/100`;
  }

  function setNextWeekLocked(locked) {
    const selectors = [
      '#next-week', '#btn-next-week', '.btn-next-week',
      'button[data-action="next-week"]'
    ];
    document.querySelectorAll(selectors.join(',')).forEach(btn => {
      btn.disabled = locked;
      btn.style.opacity = locked ? '0.45' : '';
    });
  }

  function closePopup() {
    const old = document.getElementById('ncb-v12-event-overlay');
    if (old) old.remove();
    setNextWeekLocked(false);
  }

  function showPopup(eventKey, opts) {
    opts = opts || {};
    const s = ensureFields();
    const def = EVENTS[eventKey];
    if (!def) return;

    closePopup();
    setNextWeekLocked(true);

    const isPM = opts.targetType !== 'minister';
    const targetObj = isPM ? { name: 'Thủ tướng' } : (opts.minister || pickMinisterTarget(opts.hotspotHint));
    const targetName = isPM ? 'Thủ tướng' : (targetObj.name || targetObj.role || 'Bộ trưởng');
    const weeks = opts.weeks || (1 + Math.floor(Math.random() * 2));
    const severityText = opts.severity || (isPM ? 'Nhập viện khẩn cấp' : 'Nguy kịch / xem xét từ chức');
    const building = isPM ? 'Phủ Thủ tướng' : `Trụ sở ${targetObj.role || 'Bộ chủ quản'}`;
    const milestone = opts.milestone || 30;

    let title = def.title.replace('{milestone}', milestone);
    let desc = def.descByMilestone
      ? def.descByMilestone[milestone]
      : def.desc
          .replace('{target}', targetName)
          .replace('{building}', building);
    let impact = def.impact
      .replace('{weeks}', weeks)
      .replace('{severity}', severityText);

    const overlay = document.createElement('div');
    overlay.id = 'ncb-v12-event-overlay';

    const card = document.createElement('div');
    card.id = 'ncb-v12-event-card';
    if (def.urgent) card.classList.add('urgent');

    card.innerHTML = `
      <div class="ncb-v12-img-wrap">
        <img src="${IMG_BASE + def.img}" alt="${title}">
      </div>
      <div class="ncb-v12-caption-bar">
        <h3 class="ncb-v12-title">${title}</h3>
        <p class="ncb-v12-desc">${desc}</p>
        <span class="ncb-v12-impact">${impact}</span>
      </div>
      <div class="ncb-v12-actions" id="ncb-v12-action-row"></div>
    `;

    const actionRow = card.querySelector('#ncb-v12-action-row');

    if (eventKey === 'secret_warning') {
      const btnOk = document.createElement('button');
      btnOk.className = 'ncb-v12-btn primary';
      btnOk.textContent = 'Đã nắm tình hình';
      btnOk.onclick = closePopup;
      actionRow.appendChild(btnOk);
    } else {
      // Trừ heat & đặt cooldown khi nổ biến cố thật
      if (def.heatDrop) addThreat(-def.heatDrop);
      if (def.cooldownKey) s.ncbV12Cooldowns[def.cooldownKey] = def.cooldownWeeks;

      if (!isPM && targetObj.id) {
        s.ncbV12MinisterStatus[targetObj.id] = {
          state: eventKey === 'press_attack' ? 'critical' : 'impaired',
          weeksLeft: eventKey === 'press_attack' ? 3 : weeks
        };
      }
      if (eventKey === 'hq_fire') {
        applyStatDelta({ approval: -8, budget: -120 });
      } else if (eventKey === 'riot_stones') {
        applyStatDelta({ approval: -4 });
      } else if (eventKey === 'car_paint') {
        applyStatDelta({ approval: -2, loyalty: -3 });
      }

      // 3 nút xử lý
      const btn1 = document.createElement('button');
      btn1.className = 'ncb-v12-btn primary';
      btn1.textContent = '1. Vào viện thăm & tăng an ninh';
      btn1.onclick = () => {
        applyStatDelta({ budget: -50, loyalty: 6, heat: -10 });
        if (eventKey === 'press_attack' && isPM) enableHospitalAlert();
        closePopup();
      };

      const btn2 = document.createElement('button');
      btn2.className = 'ncb-v12-btn danger';
      btn2.textContent = '2. Họp báo cứng rắn / truy quét';
      btn2.onclick = () => {
        applyStatDelta({ approval: 3, heat: 6 });
        if (eventKey === 'press_attack' && window.NCBV11 && typeof window.NCBV11.triggerAttackInPress === 'function') {
          try { window.NCBV11.triggerAttackInPress(); } catch (_) {}
        }
        if (eventKey === 'press_attack' && isPM) enableHospitalAlert();
        closePopup();
      };

      const btn3 = document.createElement('button');
      btn3.className = 'ncb-v12-btn';
      btn3.textContent = '3. Tạm quyền / chấp nhận từ chức';
      btn3.onclick = () => {
        applyStatDelta({ approval: -3, heat: -6 });
        if (!isPM && targetObj.id) {
          s.ncbV12MinisterStatus[targetObj.id] = { state: 'vacant', weeksLeft: 0 };
        }
        closePopup();
      };

      actionRow.append(btn1, btn2, btn3);
    }

    overlay.appendChild(card);
    document.body.appendChild(overlay);
  }

  function enableHospitalAlert() {
    const s = ensureFields();
    s.ncbV12HospitalAlert = true;
    const hospBtn = document.querySelector('#btn-hospital, [data-tab="hospital"]');
    if (hospBtn) {
      hospBtn.style.borderColor = '#ff3b30';
      hospBtn.style.color = '#ffb4ae';
      if (!hospBtn.textContent.includes('🏥')) hospBtn.textContent = '🏥 BỆNH VIỆN';
    }
  }

  function rollWeeklyEvent(ctx) {
    ctx = ctx || {};
    const s = ensureFields();

    // Giảm cooldown
    if (s.ncbV12Cooldowns.minor > 0) s.ncbV12Cooldowns.minor--;
    if (s.ncbV12Cooldowns.major > 0) s.ncbV12Cooldowns.major--;

    // Cập nhật điểm threatHeat theo tuần
    const approval = getApproval();
    if (approval < 40) addThreat(6 + Math.floor(Math.random() * 5));
    else if (approval >= 60 && !ctx.highTension) addThreat(-8);
    if (ctx.highTension) addThreat(8);

    const h = s.ncbV12ThreatHeat;
    const minorReady = s.ncbV12Cooldowns.minor === 0;
    const majorReady = s.ncbV12Cooldowns.major === 0;
    const pressBonus = ctx.inPressBriefing ? 0.10 : 0;

    let triggeredKey = null;
    let targetType = 'pm';

    const chooseTarget = (ministerChance) => (Math.random() < ministerChance ? 'minister' : 'pm');

    if (h >= 100 && majorReady) {
      triggeredKey = Math.random() < 0.5 ? 'hq_fire' : 'press_attack';
      targetType = chooseTarget(0.35);
    } else if (h >= 85) {
      if (majorReady && Math.random() < 0.25) {
        triggeredKey = 'hq_fire';
        targetType = chooseTarget(0.35);
      } else if (majorReady && Math.random() < 0.20) {
        triggeredKey = 'press_attack';
        targetType = chooseTarget(0.35);
      }
    } else if (h >= 60) {
      if (majorReady && Math.random() < 0.20) {
        triggeredKey = 'press_attack';
        targetType = chooseTarget(0.45);
      } else if (minorReady && Math.random() < 0.35) {
        targetType = chooseTarget(0.45);
        triggeredKey = targetType === 'minister' ? 'car_paint' : 'riot_stones';
      }
    } else if (h >= 30) {
      if (minorReady && Math.random() < (0.25 + pressBonus)) {
        targetType = chooseTarget(0.60);
        triggeredKey = targetType === 'minister' ? 'car_paint' : 'riot_stones';
      }
    }

    // Mỗi tuần tối đa 1 popup: ưu tiên biến cố thật hơn điềm báo
    if (triggeredKey) {
      showPopup(triggeredKey, { targetType, hotspotHint: ctx.hotspotHint });
      return triggeredKey;
    }

    // Kiểm tra điềm báo mốc 85 / 60 / 30 (chỉ hiện 1 lần mỗi mốc)
    for (const m of [85, 60, 30]) {
      if (h >= m && !s.ncbV12WarnedMilestones[m]) {
        s.ncbV12WarnedMilestones[m] = true;
        showPopup('secret_warning', { milestone: m });
        return `warning_${m}`;
      }
    }
    return null;
  }

  // Hook tự động khi hối lộ thất bại nếu hàm gốc tồn tại
  if (typeof window.scheduleCourtForFailedBribe === 'function') {
    const origBribe = window.scheduleCourtForFailedBribe;
    window.scheduleCourtForFailedBribe = function () {
      addThreat(25);
      return origBribe.apply(this, arguments);
    };
  }

  // Xuất API công khai & helper test nhanh qua Console
  window.NCBV12 = Object.assign(window.NCBV12 || {}, {
    __threatPatchLoaded: true,
    getThreat,
    setThreat,
    addThreat,
    rollWeeklyEvent,
    onHarshDecision: () => addThreat(12),
    onConcessionSuccess: () => addThreat(-12),
    onScandalExposed: () => addThreat(25),
    testEvent: (key, targetType = 'minister', milestone = 60) => {
      showPopup(key, { targetType, milestone });
    },
    closePopup
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', updateBadge);
  } else {
    updateBadge();
  }
})();
</script>
<!-- ==================== NCB V12.0 — AUDIO MANAGER (NON-CONFLICTING) ==================== -->
<style>
  #ncb-v12-audio-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 4px 8px;
    margin-left: 6px;
    border: 1px solid #6b5344;
    background: #1b1512;
    color: #e8c99b;
    font-family: monospace;
    font-size: 12px;
    cursor: pointer;
    border-radius: 2px;
    user-select: none;
  }
  #ncb-v12-audio-btn:hover { border-color: #d9a15b; background: #2b211b; }
  #ncb-v12-audio-btn.muted { opacity: 0.55; color: #9c8a7a; }
</style>

<script>
(function () {
  if (window.NCBV12Audio && window.NCBV12Audio.__loaded) return;

  const BASE = 'audio/v12/';
  const TRACKS = {
    queen:     { file: 'queen_of_the_night.mp3', vol: 0.72, loop: false },
    waltz:     { file: 'waltz_no2.mp3',          vol: 0.38, loop: true  },
    cathedral: { file: 'the_cathedral.mp3',      vol: 0.65, loop: true  },
    storm:     { file: 'the_storm.mp3',          vol: 0.50, loop: true  }
  };

  let muted = false;
  let unlocked = false;
  let currentKey = null;
  let currentAudio = null;
  let fadeTimer = null;
  let activeEventLock = false;
  let savedOldBgm = new Map(); // Lưu trạng thái gốc của nhạc nền cũ

  // Tạo sẵn thẻ audio ẩn gắn cờ data-ncb-v12 để tự phân biệt với nhạc cũ của game
  const pool = {};
  Object.entries(TRACKS).forEach(([key, cfg]) => {
    const a = new Audio(BASE + cfg.file);
    a.loop = cfg.loop;
    a.volume = 0;
    a.preload = 'metadata';
    a.dataset.ncbV12 = '1';
    pool[key] = a;
  });

  function isOldGameAudio(el) {
    return el && el.tagName === 'AUDIO' && !el.dataset.ncbV12;
  }

  // Tạm dừng / hạ tiếng nhạc nền cũ sẵn có trong game mà không phá logic cũ
  function suspendOldBgm() {
    document.querySelectorAll('audio').forEach(el => {
      if (!isOldGameAudio(el)) return;
      if (!savedOldBgm.has(el)) {
        savedOldBgm.set(el, {
          volume: el.volume,
          wasPlaying: !el.paused && !el.ended
        });
      }
      if (!el.paused) {
        try { el.pause(); } catch (_) {}
      }
    });
  }

  // Khôi phục lại nhạc nền cũ đúng trạng thái & âm lượng ban đầu
  function restoreOldBgm() {
    savedOldBgm.forEach((info, el) => {
      try {
        el.volume = info.volume;
        if (info.wasPlaying && !muted) {
          el.play().catch(() => {});
        }
      } catch (_) {}
    });
    savedOldBgm.clear();
  }

  function clearFade() {
    if (fadeTimer) {
      clearInterval(fadeTimer);
      fadeTimer = null;
    }
  }

  function fadeVolume(audio, targetVol, ms, onDone) {
    clearFade();
    const steps = 16;
    const interval = Math.max(20, Math.round(ms / steps));
    const startVol = audio.volume;
    const diff = targetVol - startVol;
    let count = 0;

    fadeTimer = setInterval(() => {
      count++;
      const next = startVol + (diff * count) / steps;
      audio.volume = Math.max(0, Math.min(1, next));
      if (count >= steps) {
        clearFade();
        audio.volume = Math.max(0, Math.min(1, targetVol));
        if (typeof onDone === 'function') onDone();
      }
    }, interval);
  }

  function playTrack(key, options) {
    options = options || {};
    const cfg = TRACKS[key];
    const nextAudio = pool[key];
    if (!cfg || !nextAudio) return;

    if (options.isEvent) activeEventLock = true;
    if (currentKey === key && currentAudio && !currentAudio.paused) return;

    if (muted) {
      currentKey = key;
      return;
    }

    suspendOldBgm();

    const startNext = () => {
      currentKey = key;
      currentAudio = nextAudio;
      nextAudio.currentTime = 0;
      nextAudio.volume = 0;
      nextAudio.loop = cfg.loop;
      nextAudio.play().then(() => {
        fadeVolume(nextAudio, cfg.vol, options.fast ? 250 : 700);
      }).catch(() => {});

      // Nếu là bản one-shot (Queen of the Night), phát xong tự trả lại nhạc phù hợp
      if (!cfg.loop) {
        nextAudio.onended = () => {
          if (currentKey === key) {
            currentKey = null;
            currentAudio = null;
            activeEventLock = false;
            syncWithThreatHeat();
          }
        };
      }
    };

    if (currentAudio && currentAudio !== nextAudio && !currentAudio.paused) {
      const prev = currentAudio;
      fadeVolume(prev, 0, options.fast ? 200 : 500, () => {
        prev.pause();
        startNext();
      });
    } else {
      startNext();
    }
  }

  function stopV12(restoreOld = true) {
    activeEventLock = false;
    const prev = currentAudio;
    currentKey = null;
    currentAudio = null;

    if (prev && !prev.paused) {
      fadeVolume(prev, 0, 450, () => {
        prev.pause();
        prev.currentTime = 0;
        if (restoreOld) restoreOldBgm();
      });
    } else if (restoreOld) {
      restoreOldBgm();
    }
  }

  // Chọn nhạc nền tự động theo mốc Nguy cơ (không cướp tiếng nếu đang có popup biến cố)
  function syncWithThreatHeat() {
    if (activeEventLock || muted || !unlocked) return;
    const h = window.NCBV12 && typeof window.NCBV12.getThreat === 'function'
      ? window.NCBV12.getThreat()
      : 0;

    if (h >= 85) {
      playTrack('cathedral');
    } else if (h >= 30) {
      playTrack('storm');
    } else {
      // Ở mức 0–29: chỉ phát Waltz nếu chưa có nhạc nền cũ của game đang chạy
      const oldPlaying = Array.from(document.querySelectorAll('audio'))
        .some(el => isOldGameAudio(el) && !el.paused && !el.ended);
      if (!oldPlaying) playTrack('waltz');
    }
  }

  function toggleMute() {
    muted = !muted;
    const btn = document.getElementById('ncb-v12-audio-btn');
    if (btn) {
      btn.textContent = muted ? '🔇' : '🔊';
      btn.classList.toggle('muted', muted);
      btn.title = muted ? 'Bật nhạc V12' : 'Tắt nhạc V12';
    }
    if (muted) {
      if (currentAudio && !currentAudio.paused) {
        currentAudio.pause();
      }
      restoreOldBgm();
    } else {
      unlocked = true;
      syncWithThreatHeat();
    }
  }

  function mountButton() {
    if (document.getElementById('ncb-v12-audio-btn')) return;
    const badge = document.getElementById('ncb-v12-threat-badge');
    if (!badge || !badge.parentElement) return;
    const btn = document.createElement('button');
    btn.id = 'ncb-v12-audio-btn';
    btn.type = 'button';
    btn.textContent = '🔊';
    btn.title = 'Tắt/bật nhạc V12';
    btn.onclick = toggleMute;
    badge.insertAdjacentElement('afterend', btn);
  }

  // Mở khóa audio ở lần tương tác đầu tiên của người chơi
  const unlockOnce = () => {
    if (unlocked) return;
    unlocked = true;
    document.removeEventListener('click', unlockOnce);
    document.removeEventListener('keydown', unlockOnce);
    mountButton();
  };
  document.addEventListener('click', unlockOnce);
  document.addEventListener('keydown', unlockOnce);

  // Tự động gắn vào các hàm của NCBV12 mà không sửa ruột code cũ
  if (window.NCBV12) {
    const origTest = window.NCBV12.testEvent;
    if (typeof origTest === 'function') {
      window.NCBV12.testEvent = function (key, targetType, milestone) {
        unlocked = true;
        handleEventAudio(key);
        return origTest.apply(this, arguments);
      };
    }

    const origRoll = window.NCBV12.rollWeeklyEvent;
    if (typeof origRoll === 'function') {
      window.NCBV12.rollWeeklyEvent = function () {
        const res = origRoll.apply(this, arguments);
        if (typeof res === 'string' && res.startsWith('warning_')) {
          playTrack('storm', { isEvent: true });
        } else if (res) {
          handleEventAudio(res);
        } else {
          syncWithThreatHeat();
        }
        return res;
      };
    }

    const origClose = window.NCBV12.closePopup;
    if (typeof origClose === 'function') {
      window.NCBV12.closePopup = function () {
        const out = origClose.apply(this, arguments);
        activeEventLock = false;
        // Tắt nhạc biến cố, trả lại nhạc cũ hoặc chuyển về nhạc nền theo mức Nguy cơ
        stopV12(true);
        return out;
      };
    }
  }

  function handleEventAudio(eventKey) {
    if (eventKey === 'press_attack') {
      playTrack('queen', { isEvent: true, fast: true });
    } else if (eventKey === 'hq_fire') {
      playTrack('cathedral', { isEvent: true, fast: true });
    } else if (eventKey === 'secret_warning') {
      playTrack('storm', { isEvent: true });
    } else if (eventKey === 'riot_stones' || eventKey === 'car_paint') {
      playTrack('storm', { isEvent: true });
    }
  }

  // API công khai để test nhanh trên Console
  window.NCBV12Audio = {
    __loaded: true,
    play: (key) => { unlocked = true; playTrack(key, { isEvent: true }); },
    stop: () => stopV12(true),
    sync: syncWithThreatHeat,
    toggleMute
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountButton);
  } else {
    mountButton();
  }
})();
</script>
