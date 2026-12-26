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
