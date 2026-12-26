/* NỘI CÁC BÓNG ĐÊM — V9.3 PARLIAMENT COMPACT UI (NO-SCROLL)
 * Dán ở cuối file upgrade.js (sau module V9.2) để ghi đè giao diện Phòng Quốc hội.
 */
(function () {
  'use strict';
  const S = window.state;
  const $ = id => document.getElementById(id);
  if (!S || !window.NCBV9Patch) return;

  // 1. CSS mới: 100dvh cố định, không cuộn, canvas không bị che
  const compactCSS = document.createElement('style');
  compactCSS.id = 'ncbV93CompactCSS';
  compactCSS.textContent = `
    #ncbV9ParliamentModal {
      position: fixed;
      inset: 0;
      z-index: 16020;
      display: none;
      background: #231910;
      padding: 6px;
      box-sizing: border-box;
      font-family: Arial, sans-serif;
      color: #352713;
    }
    #ncbV9ParliamentModal.open { display: flex; }

    #ncbV9ParliamentModal .ncb9-shell {
      width: 100%;
      height: 100%;
      max-height: calc(100dvh - 12px);
      display: grid;
      grid-template-rows: 44px minmax(0, 1fr);
      gap: 6px;
      background: #efe0b9;
      border: 3px solid #b98c3e;
      box-shadow: 0 0 0 2px #120c07, 0 12px 30px rgba(0,0,0,.6);
      padding: 6px;
      box-sizing: border-box;
      overflow: hidden;
    }

    /* Header gọn 1 dòng, tích hợp luôn bộ đếm phiếu */
    #ncbV9ParliamentModal .ncb9-head {
      position: static !important;
      display: flex !important;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 0 6px !important;
      background: #332314;
      border: 2px solid #8f6829;
      color: #f8e6bd;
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
      font: 26px/1 'VT323', monospace !important;
      color: #facc15 !important;
      white-space: nowrap;
    }
    #ncbV9ParliamentModal .ncb9-sub {
      background: none !important;
      padding: 0 !important;
      font: 12px/1 Arial, sans-serif !important;
      color: #e5cfa2 !important;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    #ncbV9ParliamentModal .ncb9-top-score {
      display: flex;
      align-items: center;
      gap: 6px;
      font: 18px/1 'VT323', monospace;
      white-space: nowrap;
    }
    #ncbV9ParliamentModal .ncb9-badge-yes {
      background: #a52828; color: #fff; padding: 3px 7px; border: 1px solid #fca5a5;
    }
    #ncbV9ParliamentModal .ncb9-badge-no {
      background: #17633c; color: #fff; padding: 3px 7px; border: 1px solid #86efac;
    }
    #ncbV9ParliamentModal .ncb9-badge-pend {
      background: #5c4b33; color: #f6e7c3; padding: 3px 7px; border: 1px solid #bfa065;
    }
    #ncbV9ParliamentModal .ncb9-close {
      padding: 4px 10px !important;
      min-height: 30px !important;
      font: 18px/1 'VT323', monospace !important;
      white-space: nowrap;
    }

    /* Thân chính: 2 cột cố định, không đè nhau */
    #ncbV9ParliamentModal .ncb9-main {
      display: grid !important;
      grid-template-columns: minmax(0, 1fr) 300px;
      gap: 6px;
      min-height: 0;
      height: 100%;
      overflow: hidden !important;
    }

    /* Cột trái: Canvas phòng họp chiếm trọn không gian, tự co giãn giữ tỷ lệ */
    #ncbV9ParliamentModal .ncb9-scene-wrap {
      position: relative !important;
      inset: auto !important;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      background: #2b1f14 !important;
      border: 2px solid #8f6829 !important;
      padding: 4px !important;
      min-height: 0;
      overflow: hidden;
    }
    #ncbV9ParliamentCanvas {
      width: auto !important;
      height: auto !important;
      max-width: 100% !important;
      max-height: calc(100% - 22px) !important;
      aspect-ratio: 960 / 580 !important;
      object-fit: contain;
      image-rendering: pixelated;
      display: block;
    }
    #ncbV9ParliamentModal .ncb9-legend {
      height: 20px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 12px;
      font-size: 11px;
      color: #f3e2bb !important;
      white-space: nowrap;
    }

    /* Cột phải: Bảng điều khiển dạng Tab — không bao giờ phải cuộn cả trang */
    #ncbV9ParliamentModal .ncb9-side {
      position: static !important;
      width: auto !important;
      height: 100%;
      min-height: 0;
      display: flex !important;
      flex-direction: column !important;
      gap: 6px !important;
      background: #f6e9c8 !important;
      border: 2px solid #9d7434 !important;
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
      border: 2px solid #9a7030;
      background: #e2cca0;
      color: #463115;
      font: 17px/1 'VT323', monospace;
      padding: 5px 4px;
      cursor: pointer;
    }
    #ncbV9Tabs button.active {
      background: #332314;
      color: #facc15;
      border-color: #facc15;
    }
    #ncbV9ParliamentModal .ncb9-tab-pane {
      display: none;
      flex: 1 1 auto;
      min-height: 0;
      overflow-y: auto;
    }
    #ncbV9ParliamentModal .ncb9-tab-pane.active {
      display: block;
    }
    #ncbV9ParliamentModal .ncb9-card {
      margin: 0 !important;
      padding: 8px !important;
      background: #fff9ec !important;
      border: 2px solid #c49b53 !important;
    }
    #ncbV9ParliamentModal .ncb9-card h3 {
      font: 21px/1.1 'VT323', monospace !important;
      margin: 0 0 6px !important;
      border-bottom: 1px solid #d6bc84;
      padding-bottom: 3px;
    }
    #ncbV9ParliamentModal .ncb9-answer {
      padding: 6px 8px !important;
      margin: 5px 0 !important;
      font-size: 12px !important;
      line-height: 1.3 !important;
    }

    /* Màn hình hẹp / điện thoại ngang & dọc */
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

  // 2. Xây dựng lại DOM gọn khi modal mở
  function upgradeParliamentLayout() {
    const m = $('ncbV9ParliamentModal');
    if (!m || m.dataset.ncbV93 === '1') return;
    m.dataset.ncbV93 = '1';

    const head = m.querySelector('.ncb9-head');
    if (head) {
      const title = $('ncbV9ParliamentModal').querySelector('.ncb9-title');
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

      // Tự chuyển sang tab "HỒ SƠ" khi người chơi click vào 1 nghị sĩ trên Canvas
      $('ncbV9ParliamentCanvas')?.addEventListener('click', () => {
        if (S.ncbV9PMHearing?.status !== 'active') return;
        setTimeout(() => {
          const mpBtn = tabs.querySelector('button[data-tab="mp"]');
          if (mpBtn) mpBtn.click();
        }, 0);
      });
    }
  }

  // 3. Đồng bộ bộ đếm Thuận/Chống/Chưa lên Header
  function syncTopScore() {
    const mps = Array.isArray(S.ncbV9MPs) ? S.ncbV9MPs : [];
    let y = 0, n = 0, p = 0;
    mps.forEach(mp => {
      if (mp.vote === 'yes') y++;
      else if (mp.vote === 'no') n++;
      else p++;
    });
    if ($('v93Yes')) $('v93Yes').textContent = y;
    if ($('v93No')) $('v93No').textContent = n;
    if ($('v93Pend')) $('v93Pend').textContent = p;
  }

  // Gắn hook vào openParliamentRoom và chu kỳ vẽ
  const origOpen = window.NCBV9Patch.openParliamentRoom;
  if (typeof origOpen === 'function') {
    window.NCBV9Patch.openParliamentRoom = function () {
      const r = origOpen.apply(this, arguments);
      upgradeParliamentLayout();
      syncTopScore();
      return r;
    };
  }

  // Cập nhật liên tục khi bỏ phiếu đang diễn ra
  setInterval(() => {
    if ($('ncbV9ParliamentModal')?.classList.contains('open')) {
      upgradeParliamentLayout();
      syncTopScore();
    }
  }, 200);

  // Ghi đè nút mở phòng Quốc hội nếu đã được gắn
  document.addEventListener('click', e => {
    if (e.target.closest('#ncbV9ParliamentBtn')) {
      setTimeout(() => { upgradeParliamentLayout(); syncTopScore(); }, 0);
    }
  }, true);

  console.info('[NCB V9.3] Compact No-Scroll Parliament UI loaded.');
})();
