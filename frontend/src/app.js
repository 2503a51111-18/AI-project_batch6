/* Wanderly — app logic: routing, catalogue, maps, planner, demo payments, receipts, trip analytics */
(() => {
  'use strict';

  const D = window.DESTINATIONS;
  const MEDIA = window.MEDIA || { dest: {}, hotels: {} };
  const BYID = Object.fromEntries(D.map((d) => [d.id, d]));
  const CATS = [...new Set(D.map((d) => d.category))].sort();
  const CONTS = [...new Set(D.map((d) => d.continent))].sort();
  const GST = 0.12;
  const SERVICE_FEE = 199;
  const KEY = 'wanderly.v3';
  const RCPT = 'WL';
  const CAT_ICON = { Mountains: '⛰️', Beaches: '🏖️', Heritage: '🏛️', City: '🏙️', Nature: '🌿', Islands: '🏝️', Wildlife: '🦁', Adventure: '🧗', Snow: '❄️', Desert: '🏜️', Spiritual: '🛕', Hills: '🍃' };
  const PIE = ['#ff7a59', '#5eead4', '#ffb547', '#a78bfa', '#34d399', '#f472b6', '#38bdf8', '#facc15', '#fb7185', '#a3e635', '#60a5fa', '#e879f9'];
  const PERIODS = [['7', 'Last 7 days', 7], ['30', 'Last 30 days', 30], ['180', 'Last 6 months', 180], ['365', 'Last year', 365], ['all', 'All time', null]];
  const PAY_LABEL = { wallet: 'Wallet', card: 'Card', upi: 'UPI', netbanking: 'Net banking' };
  const LOGO_SVG = `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18.5" class="lg-ring"/><path d="M20 7 L24.5 20 L20 33 L15.5 20 Z" class="lg-needle"/><path d="M20 7 L24.5 20 L15.5 20 Z" class="lg-north"/><circle cx="20" cy="20" r="2.4" class="lg-dot"/></svg>`;

  /* ---------- utilities ---------- */
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const parseDay = (s) => new Date(s + 'T00:00:00');
  const fmtDate = (s) => parseDay(s).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const fmtDateTime = (iso) => new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const uid = (p) => p + '-' + Math.random().toString(36).slice(2, 8).toUpperCase();
  const todayISO = () => isoDate(new Date());
  const shortLicense = (l) => (l || '').replace('Creative Commons ', 'CC ').slice(0, 26);

  function hash(str) { let h = 2166136261; for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let a = seed || 1; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ---------- generated scenes (fallback when a photo is missing) ---------- */
  function artSVG(d, type, key) {
    const k = hash(key || d.id);
    const u = k.toString(36);
    const r = rng(k);
    const [c1, c2, c3] = d.palette;
    const W = 400, H = 260;
    const t = type || d.art;
    const sky = `<defs><linearGradient id="sk${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient><linearGradient id="sea${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c2}"/><stop offset="1" stop-color="${c1}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#sk${u})"/>`;
    const sun = (x, y, rad) => `<circle cx="${x}" cy="${y}" r="${rad * 2.4}" fill="${c3}" opacity=".15"/><circle cx="${x}" cy="${y}" r="${rad}" fill="${c3}" opacity=".95"/>`;
    const ridge = (base, amp, col, op, snow) => {
      const pts = []; let x = 0;
      while (x <= W + 40) { pts.push([x, base - r() * amp]); x += 36 + r() * 40; }
      let d2 = `M0 ${H} L${pts[0][0]} ${pts[0][1]}`;
      pts.forEach(([px, py]) => { d2 += ` L${px} ${py}`; });
      d2 += ` L${W} ${H} Z`;
      let s = `<path d="${d2}" fill="${col}" opacity="${op}"/>`;
      if (snow) pts.forEach(([px, py]) => { if (py < base - amp * 0.55) s += `<polygon points="${px - 16},${py + 16} ${px},${py} ${px + 16},${py + 16}" fill="#ffffff" opacity=".85"/>`; });
      return s;
    };
    const palm = (px, base, h) => {
      let s = `<path d="M${px} ${base} Q${px + 14} ${base - h * 0.5} ${px + 4} ${base - h}" stroke="#2b1a0e" stroke-width="6" fill="none" stroke-linecap="round"/>`;
      [-70, -30, 0, 30, 70, 110].forEach((a) => { s += `<ellipse rx="34" ry="7" transform="translate(${px + 4} ${base - h}) rotate(${a})" cx="16" fill="#064e3b"/>`; });
      return s;
    };
    let body = '';
    switch (t) {
      case 'mountain': body = sun(60 + r() * 280, 70 + r() * 25, 20) + ridge(175, 110, c2, 0.55, true) + ridge(205, 80, c1, 0.85, true) + ridge(240, 50, '#0b1220', 0.95, false); break;
      case 'snow': body = sun(300, 70, 18) + ridge(190, 120, c2, 0.9, true) + ridge(215, 70, '#e2e8f0', 0.9, true) + `<rect y="208" width="${W}" height="${H - 208}" fill="${c3}"/>`; break;
      case 'beach': body = sun(90 + r() * 220, 60 + r() * 20, 22) + `<rect y="150" width="${W}" height="62" fill="url(#sea${u})"/>` + `<path d="M0 200 Q200 178 400 205 L400 260 L0 260Z" fill="${c3}"/>` + palm(60 + r() * 40, 215, 110) + palm(300 + r() * 40, 222, 80); break;
      case 'island': body = `<rect y="120" width="${W}" height="140" fill="url(#sea${u})"/>` + sun(320, 60, 20) + `<ellipse cx="200" cy="165" rx="130" ry="26" fill="${c3}"/>` + palm(190, 160, 85); break;
      case 'city': {
        let x = 0; let back = ''; let front = '';
        while (x < W) { const w = 22 + r() * 34, h = 60 + r() * 120; back += `<rect x="${x}" y="${H - h - 40}" width="${w}" height="${h + 40}" fill="${c1}" opacity=".7"/>`; x += w + 2; }
        x = 0;
        while (x < W) { const w = 30 + r() * 40, h = 40 + r() * 80; front += `<rect x="${x}" y="${H - h}" width="${w}" height="${h}" fill="#0b1220" opacity=".92"/>`; x += w + 4; }
        body = sun(330, 55, 16) + back + front; break;
      }
      case 'desert': body = sun(290, 80, 30) + `<path d="M0 165 C100 125 200 200 400 140 L400 260 L0 260Z" fill="${c2}" opacity=".7"/><path d="M0 205 C140 165 260 230 400 190 L400 260 L0 260Z" fill="${c3}"/>`; break;
      case 'temple': {
        let tiers = '';
        for (let i = 0; i < 3; i++) { const y = 178 - i * 34; tiers += `<rect x="${176 + i * 6}" y="${y - 22}" width="${48 - i * 12}" height="22" fill="${c3}"/><polygon points="${160 + i * 6},${y - 22} ${240 - i * 6},${y - 22} ${232 - i * 4},${y - 34} ${168 + i * 4},${y - 34}" fill="#0b1220"/>`; }
        body = sun(90 + r() * 240, 70, 20) + `<rect y="190" width="${W}" height="70" fill="${c1}" opacity=".8"/>` + tiers; break;
      }
      case 'lake': body = sun(300, 60, 18) + ridge(150, 90, c1, 0.7, true) + `<rect y="150" width="${W}" height="${H - 150}" fill="url(#sea${u})"/>` + `<g transform="translate(0 300) scale(1 -1)" opacity=".28">${ridge(150, 90, c1, 1, false)}</g>`; break;
      case 'forest': {
        body = sun(330, 50, 16);
        for (let row = 0; row < 4; row++) { const base = 150 + row * 30, col = row % 2 ? c1 : c2; for (let x = -10; x < W + 20; x += 22) { const h = 50 + r() * 40 + row * 6; body += `<polygon points="${x},${base - h} ${x - 14},${base} ${x + 14},${base}" fill="${col}" opacity="${0.5 + row * 0.12}"/>`; } }
        body += `<rect y="235" width="${W}" height="25" fill="${c3}" opacity=".6"/>`; break;
      }
      case 'savanna': body = sun(300, 90, 40) + `<path d="M0 200 Q200 180 400 200 L400 260 L0 260Z" fill="${c1}"/>` + `<rect x="118" y="150" width="6" height="60" fill="#2b1a0e"/><ellipse cx="121" cy="146" rx="46" ry="10" fill="#1f2d12"/>`; break;
      default: body = sun(300, 70, 20) + ridge(190, 90, c2, 0.8, false) + `<rect y="200" width="${W}" height="60" fill="${c1}"/>`;
    }
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${sky}${body}</svg>`;
  }

  /* ---------- media ---------- */
  function mediaHTML(d, extra = '') {
    const p = MEDIA.dest[d.id];
    return `<div class="media ${extra}"><div class="media-art">${artSVG(d)}</div>${p ? `<img src="${p.src}" alt="${esc(d.name)}" loading="lazy" onerror="this.remove()">` : ''}</div>`;
  }
  function hotelMedia(d, h) {
    const pics = MEDIA.hotels[h.id] || [];
    return `<div class="hotel-media">${artSVG(d, d.category === 'Islands' || d.category === 'Beaches' ? 'beach' : 'city', h.id)}${pics[0] ? `<img src="${pics[0].src}" alt="${esc(h.name)}" loading="lazy" onerror="this.remove()">` : ''}</div>`;
  }

  /* ---------- state ---------- */
  function seedState() {
    const s = { wallet: 500000, seq: 1000, txns: [], bookings: [], plans: [], profile: { name: 'Traveler' } };
    s.txns.push({ id: uid('TX'), type: 'topup', label: 'Welcome credit', amount: 500000, at: new Date(Date.now() - 200 * 864e5).toISOString(), balanceAfter: 500000 });
    return s;
  }
  let S;
  try { S = JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { S = null; }
  if (!S || S.sampleLoaded) { S = seedState(); localStorage.removeItem(KEY); }
  let saveQueue=Promise.resolve();
  async function backend(url,body,method='POST'){const response=await fetch(url,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const data=await response.json();if(!response.ok)throw Error(data.error||'Could not save changes');return data;}
  function save() { localStorage.setItem(KEY, JSON.stringify(S)); renderHeader();const body={plans:S.plans,profile:S.profile};saveQueue=saveQueue.catch(()=>{}).then(()=>backend('/api/state/preferences',body,'PUT')).catch(()=>toast('Database save failed. Keep this tab open and try again.')); }

  function quote(hotel, nights, rooms) {
    const subtotal = hotel.pricePerNight * nights * rooms;
    const tax = Math.round(subtotal * GST);
    return { rate: hotel.pricePerNight, nights, rooms, subtotal, tax, fee: SERVICE_FEE, total: subtotal + tax + SERVICE_FEE };
  }

  function commitBooking(b) {
    if(b.serverState){S=b.serverState;localStorage.setItem(KEY,JSON.stringify(S));renderHeader();const rec=S.bookings.find(x=>x.id===b.bookingId);if(!rec)throw Error('Booking confirmation missing');return rec;}
    const q = quote(b.hotel, b.nights, b.rooms);
    S.seq += 1;
    const year = new Date(b.at).getFullYear();
    const rec = {
      id: uid('BK'),
      receiptNo: `${RCPT}-${year}-${String(S.seq).padStart(5, '0')}`,
      destId: b.dest.id, destName: b.dest.name, category: b.dest.category, continent: b.dest.continent,
      hotelId: b.hotel.id, hotelName: b.hotel.name, tier: b.hotel.tier, stars: b.hotel.stars,
      checkIn: b.checkIn, checkOut: isoDate(addDays(parseDay(b.checkIn), b.nights)),
      guests: b.guests, guestName: b.guestName, method: b.method, txnId: b.txnId || uid('PAY'),
      planId: b.planId || null, stopId: b.stopId || null, createdAt: b.at, status: 'Paid', isSample: !!b.isSample,
      ...q,
    };
    if (b.method === 'wallet') S.wallet -= rec.total;
    S.txns.push({ id: uid('TX'), type: 'debit', label: `Hotel · ${rec.hotelName}`, amount: rec.total, at: b.at, ref: rec.receiptNo, balanceAfter: S.wallet });
    S.bookings.unshift(rec);
    if (b.planId && b.stopId) {
      const plan = S.plans.find((p) => p.id === b.planId);
      const stop = plan && plan.stops.find((s) => s.id === b.stopId);
      if (stop) stop.bookingId = rec.id;
    }
    save();
    return rec;
  }

  /* sample data removed — app starts clean */

  /* ---------- trip helpers ---------- */
  const bookingsOf = (destId) => S.bookings.filter((b) => b.destId === destId);
  const roomsFor = (plan) => Math.max(1, Math.ceil(plan.travelers / 2));
  function hotelOf(stop) { return BYID[stop.destId].hotels.find((h) => h.id === stop.hotelId) || BYID[stop.destId].hotels[1]; }
  function stopDates(plan) {
    let cursor = parseDay(plan.startDate);
    return plan.stops.map((s) => { const ci = isoDate(cursor); cursor = addDays(cursor, s.nights); return { checkIn: ci, checkOut: isoDate(cursor) }; });
  }
  function planEstimate(plan) { return plan.stops.reduce((sum, s) => sum + quote(hotelOf(s), s.nights, roomsFor(plan)).total, 0); }
  const tripStatus = (b) => (b.checkOut >= todayISO() ? 'Upcoming' : 'Completed');
  let period = 'all';
  const inPeriod = (b) => {
    const p = PERIODS.find((x) => x[0] === period);
    if (!p || !p[2]) return true;
    return Date.now() - new Date(b.createdAt).getTime() <= p[2] * 864e5;
  };
  const periodBookings = () => S.bookings.filter(inPeriod);

  /* ---------- header ---------- */
  function renderHeader() {
    const w = $('#wallet-amt'); if (w) w.textContent = inr(S.wallet);
    const c = $('#trip-count'); if (c) c.textContent = S.bookings.length;
  }

  /* ---------- toast & modal ---------- */
  function toast(msg) {
    let t = $('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = msg;
    requestAnimationFrame(() => t.classList.add('show'));
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove('show'), 2600);
  }
  function closeModal() { $$('.modal-backdrop').forEach((n) => n.remove()); }
  function openModal(title, html, opts = {}) {
    closeModal();
    const bd = document.createElement('div');
    bd.className = 'modal-backdrop';
    bd.innerHTML = `<div class="modal ${opts.wide ? 'wide' : ''}" role="dialog" aria-modal="true"><button class="modal-x" aria-label="Close">✕</button>${title ? `<h2 class="modal-title">${title}</h2>` : ''}<div class="modal-body">${html}</div></div>`;
    document.body.appendChild(bd);
    requestAnimationFrame(() => bd.classList.add('show'));
    bd.addEventListener('click', (e) => { if (e.target === bd || e.target.classList.contains('modal-x')) closeModal(); });
    if (opts.onMount) opts.onMount(bd.querySelector('.modal-body'));
    return bd;
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

  /* ---------- maps (Leaflet, dark tiles) ---------- */
  let liveMaps = [];
  function destroyMaps() { liveMaps.forEach((m) => { try { m.remove(); } catch (e) { /* noop */ } }); liveMaps = []; }
  const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
  const ESRI_ATTR = 'Tiles &copy; Esri &mdash; Esri, HERE, Garmin, USGS, NGA';
  function baseLayers() {
    return {
      'Dark': L.layerGroup([
        L.tileLayer(ESRI + 'Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', { maxZoom: 16, attribution: ESRI_ATTR }),
        L.tileLayer(ESRI + 'Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}', { maxZoom: 16 }),
      ]),
      'Street': L.tileLayer(ESRI + 'World_Street_Map/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19, attribution: ESRI_ATTR }),
      'Satellite': L.tileLayer(ESRI + 'World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 17, attribution: ESRI_ATTR }),
    };
  }
  function newMap(el, center, zoom) {
    const m = L.map(el, { scrollWheelZoom: false, attributionControl: true }).setView(center, zoom);
    const layers = baseLayers();
    layers['Dark'].addTo(m);
    L.control.layers(layers, null, { position: 'topright', collapsed: true }).addTo(m);
    liveMaps.push(m);
    if(window.WanderlyMaps) window.WanderlyMaps.enhance(m);
    return m;
  }
  const numPin = (label, color) => L.divIcon({ className: 'npin', html: `<span style="--c:${color}">${label}</span>`, iconSize: [32, 32], iconAnchor: [16, 16] });

  /* ---------- receipts ---------- */
  function receiptHTML(b) {
    return `
    <div class="receipt-paper" id="receipt-print">
      <div class="rp-head"><div class="rp-brand"><span class="rp-logo">${LOGO_SVG}</span>Wanderly</div><div class="rp-tag">RECEIPT</div></div>
      <div class="rp-meta">
        <div><span>Receipt no.</span><b>${esc(b.receiptNo)}</b></div>
        <div><span>Issued</span><b>${fmtDateTime(b.createdAt)}</b></div>
        <div><span>Transaction</span><b>${esc(b.txnId)}</b></div>
      </div>
      <div class="rp-grid">
        <div><span>Guest</span><b>${esc(b.guestName)}</b></div>
        <div><span>Destination</span><b>${esc(b.destName)}</b></div>
        <div><span>Hotel</span><b>${esc(b.hotelName)}</b></div>
        <div><span>Category</span><b>${'★'.repeat(b.stars)} · ${esc(b.tier)}</b></div>
        <div><span>Check-in</span><b>${fmtDate(b.checkIn)}</b></div>
        <div><span>Check-out</span><b>${fmtDate(b.checkOut)}</b></div>
        <div><span>Nights · Rooms · Guests</span><b>${b.nights} · ${b.rooms} · ${b.guests}</b></div>
        <div><span>Payment</span><b>${PAY_LABEL[b.method] || b.method}</b></div>
      </div>
      <table class="rp-table">
        <tr><td>Room charges (${inr(b.rate)} × ${b.nights} night${b.nights > 1 ? 's' : ''} × ${b.rooms} room${b.rooms > 1 ? 's' : ''})</td><td>${inr(b.subtotal)}</td></tr>
        <tr><td>GST on room charges (12%)</td><td>${inr(b.tax)}</td></tr>
        <tr><td>Platform service fee</td><td>${inr(b.fee)}</td></tr>
      </table>
      <div class="rp-total"><span>Amount paid</span><b>${inr(b.total)}</b></div>
      <div class="rp-stamp">PAID</div>
      <p class="rp-foot">Payments on this site are simulated, so no real charge was made. Thank you for travelling with Wanderly.</p>
    </div>`;
  }
  function openReceipt(id) {
    const b = S.bookings.find((x) => x.id === id);
    if (!b) return;
    openModal('', `${receiptHTML(b)}
      <div class="rp-actions">
        <button class="btn ghost" data-act="txt">Download .txt</button>
        <button class="btn primary" data-act="print">Print / Save PDF</button>
      </div>`, {
      wide: true,
      onMount: (body) => {
        body.querySelector('[data-act="print"]').onclick = () => window.print();
        body.querySelector('[data-act="txt"]').onclick = () => {
          const lines = [
            'WANDERLY — RECEIPT', '', `Receipt no : ${b.receiptNo}`, `Issued     : ${fmtDateTime(b.createdAt)}`, `Transaction: ${b.txnId}`, '',
            `Guest      : ${b.guestName}`, `Destination: ${b.destName}`, `Hotel      : ${b.hotelName} (${b.tier}, ${b.stars}★)`,
            `Check-in   : ${fmtDate(b.checkIn)}`, `Check-out  : ${fmtDate(b.checkOut)}`, `Nights/Rooms/Guests: ${b.nights}/${b.rooms}/${b.guests}`, '',
            `Room charges : ${inr(b.subtotal)}`, `GST (12%)     : ${inr(b.tax)}`, `Service fee    : ${inr(b.fee)}`, `TOTAL PAID     : ${inr(b.total)}`, '',
            'Payments are simulated — no real charge was made.',
          ].join('\n');
          downloadFile(`${b.receiptNo}.txt`, lines, 'text/plain');
        };
      },
    });
  }
  function downloadFile(name, content, type) {
    const blob = new Blob([content], { type: type + ';charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* ---------- hotel gallery ---------- */
  function openHotel(d, h) {
    const pics = MEDIA.hotels[h.id] || [];
    const artKey = d.category === 'Islands' || d.category === 'Beaches' ? 'beach' : 'city';
    const thumbs = pics.map((p, i) => `<button class="g-thumb" data-i="${i}"><img src="${p.src}" alt="" onerror="this.parentNode.remove()"></button>`).join('');
    const html = `
      <div class="hm">
        <div class="gallery">
          <div class="g-main">
            <div class="g-art">${artSVG(d, artKey, h.id)}</div>
            <div class="g-img"></div>
            ${pics.length > 1 ? '<button class="g-nav prev" aria-label="Previous photo">‹</button><button class="g-nav next" aria-label="Next photo">›</button>' : ''}
            <span class="g-count"></span>
          </div>
          <div class="g-caption"></div>
          ${pics.length > 1 ? `<div class="g-thumbs">${thumbs}</div>` : ''}
        </div>
        <div class="hm-info">
          <span class="tier tier-${h.tier.toLowerCase()}">${h.tier}</span>
          <h3>${esc(h.name)}</h3>
          <p class="stars">${'★'.repeat(h.stars)}<span class="muted"> · ${h.rating} guest rating · ${esc(d.name)}</span></p>
          <ul class="amen big">${h.amenities.map((a) => `<li>✓ ${esc(a)}</li>`).join('')}</ul>
          <div class="hm-foot">
            <div class="price"><b>${inr(h.pricePerNight)}</b><small>/ night / room</small></div>
            <button class="btn primary" id="hm-book">Book now</button>
          </div>
          <p class="muted small">Photos show the ${esc(d.name)} hotel style. Hotel names and details are sample placeholders.</p>
        </div>
      </div>`;
    openModal('', html, {
      wide: true,
      onMount: (body) => {
        let i = 0;
        const show = (n) => {
          if (!pics.length) { $('.g-caption', body).textContent = 'Illustrated preview — no photos for this hotel yet.'; return; }
          i = (n + pics.length) % pics.length;
          $('.g-img', body).innerHTML = `<img src="${pics[i].src}" alt="${esc(h.name)} photo ${i + 1}" onerror="this.remove()">`;
          $('.g-count', body).textContent = `${i + 1} / ${pics.length}`;
          $('.g-caption', body).innerHTML = `Photo: ${esc(pics[i].artist)} · ${esc(shortLicense(pics[i].license))} · <a class="link" href="${esc(pics[i].page)}" target="_blank" rel="noopener">source</a>`;
          $$('.g-thumb', body).forEach((t, j) => t.classList.toggle('on', j === i));
        };
        show(0);
        const prev = $('.g-nav.prev', body), next = $('.g-nav.next', body);
        if (prev) prev.onclick = () => show(i - 1);
        if (next) next.onclick = () => show(i + 1);
        $$('.g-thumb', body).forEach((t) => t.addEventListener('click', () => show(+t.dataset.i)));
        $('#hm-book', body).onclick = () => openCheckout({ dest: d, hotel: h });
      },
    });
  }

  /* ---------- checkout (Wanderly Pay Gateway) ---------- */
  function openCheckout(opts) {
    const { dest, hotel } = opts;
    const minDate = todayISO();
    const checkIn = opts.checkIn && opts.checkIn >= minDate ? opts.checkIn : isoDate(addDays(new Date(), 14));
    const nights0 = opts.nights || 2, rooms0 = opts.rooms || 1, guests0 = opts.guests || 2;

    /* ── Step 1: Booking details form ── */
    const detailsHTML = `
      <div class="checkout">
        <div class="co-left">
          <div class="co-hotel">${hotelMedia(dest, hotel)}<div><h3>${esc(hotel.name)}</h3><p>${esc(dest.name)} · ${'★'.repeat(hotel.stars)} · ${esc(hotel.tier)}</p><p class="muted">${inr(hotel.pricePerNight)} / night / room</p></div></div>
          <form id="co-form" class="co-form" autocomplete="off">
            <label>Check-in<input type="date" name="checkIn" value="${checkIn}" min="${minDate}"></label>
            <label>Nights<input type="number" name="nights" min="1" max="30" value="${nights0}"></label>
            <label>Rooms<input type="number" name="rooms" min="1" max="6" value="${rooms0}"></label>
            <label>Guests<input type="number" name="guests" min="1" max="12" value="${guests0}"></label>
            <label class="full">Guest name<input name="guestName" value="${esc(S.profile.name)}" placeholder="Name as on ID"></label>
          </form>
        </div>
        <aside class="co-summary" id="co-summary"></aside>
      </div>
      <div class="co-foot">
        <span class="demo-note">🔒 Secure checkout — no real charge is made.</span>
        <div class="co-err" id="co-err"></div>
        <button class="btn primary" id="co-proceed">Proceed to Pay</button>
      </div>`;

    openModal('Confirm your stay', detailsHTML, {
      wide: true,
      onMount: (body) => {
        const form = $('#co-form', body);
        const read = () => {
          const f = new FormData(form);
          const nights = Math.min(30, Math.max(1, parseInt(f.get('nights'), 10) || 1));
          const rooms  = Math.min(6,  Math.max(1, parseInt(f.get('rooms'),  10) || 1));
          return { checkIn: f.get('checkIn') || minDate, nights, rooms, guests: parseInt(f.get('guests'), 10) || 1, guestName: f.get('guestName') };
        };
        const update = () => {
          const v = read();
          const q = quote(hotel, v.nights, v.rooms);
          $('#co-summary', body).innerHTML = `
            <h4>Price summary</h4>
            <div class="row"><span>Check-in</span><b>${fmtDate(v.checkIn)}</b></div>
            <div class="row"><span>Check-out</span><b>${fmtDate(isoDate(addDays(parseDay(v.checkIn), v.nights)))}</b></div>
            <div class="row"><span>${inr(hotel.pricePerNight)} × ${v.nights} night(s) × ${v.rooms} room(s)</span><b>${inr(q.subtotal)}</b></div>
            <div class="row"><span>GST (12%)</span><b>${inr(q.tax)}</b></div>
            <div class="row"><span>Service fee</span><b>${inr(q.fee)}</b></div>
            <div class="row total"><span>Total</span><b>${inr(q.total)}</b></div>`;
          $('#co-proceed', body).textContent = `Proceed to Pay ${inr(q.total)}`;
          return { v, q };
        };
        form.addEventListener('input', update);
        form.addEventListener('change', update);
        update();

        $('#co-proceed', body).onclick = () => {
          const { v, q } = update();
          const err = $('#co-err', body);
          err.textContent = '';
          if (!v.guestName || v.guestName.trim().length < 2) { err.textContent = 'Please enter the guest name.'; return; }
          if (!v.checkIn || v.checkIn < minDate) { err.textContent = 'Check-in must be today or later.'; return; }
          /* Open the real payment gateway */
          openPayGateway({ dest, hotel, v, q, opts });
        };
      },
    });
  }

  /* ── Payment gateway modal (Wanderly Pay) ── */
  function openPayGateway({ dest, hotel, v, q, opts }) {
    if (!window.WanderlyPay) {
      console.error('WanderlyPay not loaded');
      return;
    }

    /* Create a demo order first */
    fetch('/api/pay/order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: q.total * 100, receipt: uid('RCP'), booking: {destId:dest.id,hotelId:hotel.id,checkIn:v.checkIn,nights:v.nights,rooms:v.rooms,guests:v.guests,guestName:v.guestName.trim(),planId:opts.planId,stopId:opts.stopId} }),
    })
    .then(async r => { const d = await r.json(); if (!r.ok) throw new Error(d.error || 'Order failed'); return d; })
    .then(order => {
      const { html, onMount } = window.WanderlyPay.buildPaySheet({
        amount: q.total,
        hotel,
        dest,
        orderId: order.id,
      });

      /* Fill order summary rows */
      const orderRowsHTML = `
        <div class="wpay-order-row"><span>Check-in</span><b>${fmtDate(v.checkIn)}</b></div>
        <div class="wpay-order-row"><span>Check-out</span><b>${fmtDate(isoDate(addDays(parseDay(v.checkIn), v.nights)))}</b></div>
        <div class="wpay-order-row"><span>${v.nights} night(s) × ${v.rooms} room(s)</span><b>${inr(q.subtotal)}</b></div>
        <div class="wpay-order-row"><span>GST (12%)</span><b>${inr(q.tax)}</b></div>
        <div class="wpay-order-row"><span>Service fee</span><b>${inr(q.fee)}</b></div>`;

      closeModal();

      const bd = openModal('', html, {
        wide: true,
        onMount: (body) => {
          /* Inject order rows */
          const orderRowsEl = body.querySelector('#wpay-order-rows');
          if (orderRowsEl) orderRowsEl.innerHTML = orderRowsHTML;

          /* Wire the payment sheet interactivity */
          onMount(body, {
            amount: q.total,
            hotel,
            dest,
            orderId: order.id,
            walletBalance: S.wallet,
            onSuccess: (payData) => {
              /* Payment captured — now commit the booking */
              const method = payData?.method || 'card';
              const rec = commitBooking({
                dest, hotel,
                checkIn: v.checkIn, nights: v.nights, rooms: v.rooms,
                guests: v.guests, guestName: v.guestName.trim(),
                serverState: payData.state, bookingId: payData.booking_id, method, txnId: payData.payment_id, at: new Date().toISOString(),
                planId: opts.planId, stopId: opts.stopId,
              });

              /* Show success in the modal body after a brief delay */
              setTimeout(() => {
                const modalBody = document.querySelector('.modal-backdrop .modal-body');
                if (!modalBody) return;
                modalBody.innerHTML = `
                  <div class="success" style="text-align:center;padding:40px 20px">
                    <div class="tick"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M14 27 l8 8 l16 -18"/></svg></div>
                    <h3>Booking confirmed!</h3>
                    <p>${esc(hotel.name)} · ${fmtDate(rec.checkIn)} – ${fmtDate(rec.checkOut)}</p>
                    <div class="stamp big-stamp">${esc(dest.name)}<small>Booked · ${esc(rec.receiptNo)}</small></div>
                    <div class="success-amt">${inr(rec.total)} <small>paid via ${PAY_LABEL[method] || method}</small></div>
                    <div style="color:#9aa3b8;font-size:.8rem;margin-bottom:16px">Payment ID: <code style="color:#5eead4">${esc(payData?.payment_id || 'PAY-DEMO')}</code></div>
                    <div class="rp-actions">
                      <button class="btn ghost" id="ok-analytics">See my trips</button>
                      <button class="btn primary" id="ok-receipt">View receipt</button>
                    </div>
                  </div>`;
                document.getElementById('ok-receipt')?.addEventListener('click', () => openReceipt(rec.id));
                document.getElementById('ok-analytics')?.addEventListener('click', () => { closeModal(); location.hash = '#/analytics/trips'; });
                toast('Booking confirmed · receipt saved');
                renderHeader();
                if (opts.onDone) opts.onDone(rec);
              }, 600);
            },
          });
        },
      });
    })
    .catch(() => {
      /* Fallback if server not available — just show simple confirmation */
      toast('Payment server unavailable. Run npm start in the project root.');
    });
  }

  function openTopup(onDone) {
    const html = `
      <p class="muted">Add money to your wallet to pay for bookings. Payments on this site are simulated.</p>
      <div class="topup-grid">
        ${[50000, 100000, 250000, 500000].map((a) => `<button class="topup-opt" data-amt="${a}">${inr(a)}</button>`).join('')}
      </div>
      <label class="stack">Custom amount (₹)<input id="tu-custom" type="number" min="1000" step="1000" placeholder="e.g. 75000"></label>
      <div class="co-foot"><span class="demo-note">Current balance: <b>${inr(S.wallet)}</b></span><button class="btn primary" id="tu-go">Add money</button></div>`;
    openModal('Top up wallet', html, {
      onMount: (body) => {
        let amt = 100000;
        $$('.topup-opt', body).forEach((b) => {
          b.onclick = () => { amt = +b.dataset.amt; $$('.topup-opt', body).forEach((x) => x.classList.toggle('on', x === b)); $('#tu-custom', body).value = ''; };
        });
        $$('.topup-opt', body)[1].classList.add('on');
        $('#tu-go', body).onclick = async () => {
          const custom = parseInt($('#tu-custom', body).value, 10);
          const value = custom && custom > 0 ? custom : amt;
          const button=$('#tu-go',body);button.disabled=true;try{S=await backend('/api/wallet/topup',{amount:value,requestId:crypto.randomUUID()});localStorage.setItem(KEY,JSON.stringify(S));renderHeader();}catch(error){toast(error.message);button.disabled=false;return;}
          toast(`${inr(value)} added to your wallet`);
          closeModal();
          if (onDone) onDone(); else route();
        };
      },
    });
  }

  function openCredits() {
    const rows = D.map((d) => {
      const p = MEDIA.dest[d.id];
      const hp = D.length ? d.hotels.map((h) => (MEDIA.hotels[h.id] || [])).flat() : [];
      return `<tr><td>${esc(d.name)}</td><td>${p ? `${esc(p.artist)}` : '<span class="muted">illustration</span>'}</td><td>${p ? esc(shortLicense(p.license)) : '—'}</td><td>${p ? `<a class="link" href="${esc(p.page)}" target="_blank" rel="noopener">source</a>` : ''}</td><td class="num">${hp.length}</td></tr>`;
    }).join('');
    openModal('Photo credits', `<p class="muted">Destination and hotel photos come from Wikimedia Commons and Wikipedia. Each photo keeps its photographer's licence. Hotel photos show the style of hotels in each place, not a specific property.</p>
      <div class="table-wrap credits"><table class="table"><thead><tr><th>Destination</th><th>Photographer</th><th>Licence</th><th></th><th class="num">Hotel photos</th></tr></thead><tbody>${rows}</tbody></table></div>`, { wide: true });
  }

  /* ---------- planner actions ---------- */
  function createPlanFrom(p) {
    const stops = p.stops.map((s) => {
      const dest = BYID[s.destId];
      const hotel = dest.hotels.find((h) => h.tier === p.tier) || dest.hotels[1];
      return { id: uid('ST'), destId: s.destId, nights: s.nights, hotelId: hotel.id, bookingId: null };
    });
    const plan = { id: uid('PL'), name: p.name, startDate: p.startDate, travelers: p.travelers, budget: p.budget, tier: p.tier, stops, createdAt: new Date().toISOString() };
    S.plans.unshift(plan);
    save();
    return plan;
  }

  /* ---------- rendering ---------- */
  const app = () => $('#app');
  let cleanup = null;
  let explore = { q: '', cat: 'All', cont: 'All', sort: 'rating', booked: false };
  let plannerPick = { q: '', selected: new Set() };

  function setNav(page) { $$('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === page)); }

  function renderHome() {
    const top = [...D].sort((a, b) => b.rating - a.rating || a.price - b.price).slice(0, 6);
    const counts = Object.fromEntries(CATS.map((c) => [c, D.filter((d) => d.category === c).length]));
    const names = D.map((d) => d.name);
    const recent = S.bookings.slice(0, 3);
    app().innerHTML = `
      <section class="hero">
        <div class="hero-copy">
          <span class="eyebrow">Wanderly · ${D.length} tours · ${D.length * 3} hotels</span>
          <h1>Wander <em>further.</em><br>Pay with <span class="scribble">money</span>,<br>keep every stamp.</h1>
          <p>Curated tours with real photographs, a live map for every trip, hotel galleries, a trip planner and a receipt for every booking, all tracked in your analytics.</p>
          <div class="cta">
            <a class="btn primary" href="#/explore">Explore ${D.length} tours</a>
            <a class="btn ghost" href="#/planner">Plan a multi-stop trip</a>
          </div>
          <div class="stats">
            <div><b>${D.length}</b><span>destinations</span></div>
            <div><b>${D.length * 3}</b><span>hotels</span></div>
            <div><b>${CONTS.length}</b><span>regions</span></div>
            <div><b>${S.bookings.length}</b><span>trips booked</span></div>
          </div>
        </div>
        <div class="hero-globe">
          <div class="globe-glow"></div>
          <div id="globe" class="globe"></div>
          <div class="globe-hint">Drag to spin · click a pin to open a tour</div>
        </div>
      </section>

      <div class="marquee" aria-hidden="true"><div class="marquee-track">${[...names, ...names].map((n) => `<span>${esc(n)}</span><i>✦</i>`).join('')}</div></div>

      <section class="section passport-sec">
        <div class="passport-card">
          <div class="pp-left">
            <span class="eyebrow">Your passport</span>
            <h2><b class="pp-count">${S.bookings.length}</b> trip${S.bookings.length === 1 ? '' : 's'} booked</h2>
            <p class="muted">${S.bookings.length ? 'Every booking adds a stamp. See upcoming and completed trips in Analytics.' : 'Book your first hotel and it stamps here.'}</p>
            <a class="btn ghost small" href="#/analytics/trips">Open my trips →</a>
          </div>
          <div class="pp-stamps">
            ${recent.length ? recent.map((b, i) => `<div class="stamp s${i}">${esc(b.destName)}<small>${fmtDate(b.checkIn)}</small></div>`).join('') : '<div class="stamp ghost">Your first stamp awaits</div>'}
          </div>
        </div>
      </section>

      <section class="section">
        <div class="section-head"><div><span class="eyebrow">Top rated</span><h2>Trending tours</h2></div><a class="link" href="#/explore">See all →</a></div>
        <div class="grid">${top.map(cardHTML).join('')}</div>
      </section>

      <section class="section">
        <div class="section-head"><div><span class="eyebrow">Browse by mood</span><h2>Pick your kind of trip</h2></div></div>
        <div class="cat-grid">
          ${CATS.map((c) => `<a class="cat-tile tilt" href="#/explore" data-cat="${c}"><span class="cat-ico">${CAT_ICON[c] || '✈️'}</span><b>${c}</b><small>${counts[c]} tour${counts[c] > 1 ? 's' : ''}</small></a>`).join('')}
        </div>
      </section>

      <section class="section how">
        <div class="section-head"><div><span class="eyebrow">How it works</span><h2>From dream to receipt in four steps</h2></div></div>
        <div class="steps">
          <div class="step"><span>01</span><h4>Pick a tour</h4><p>Filter by mood, region or budget, then open any destination on the map.</p></div>
          <div class="step"><span>02</span><h4>Choose a hotel</h4><p>Three tiers per tour, each with photos you can browse.</p></div>
          <div class="step"><span>03</span><h4>Pay with money</h4><p>Wallet, card or UPI. Payments are simulated on this site.</p></div>
          <div class="step"><span>04</span><h4>Track your trips</h4><p>Receipts, upcoming and completed trips, spend charts and a world map.</p></div>
        </div>
      </section>`;

    $$('.cat-tile', app()).forEach((a) => a.addEventListener('click', () => { explore.cat = a.dataset.cat; explore.q = ''; explore.booked = false; }));
    const g = initGlobe($('#globe'), D, (id) => { location.hash = '#/trip/' + id; });
    cleanup = () => g.dispose();
  }

  function cardHTML(d) {
    const minHotel = Math.min(...d.hotels.map((h) => h.pricePerNight));
    const bk = bookingsOf(d.id).length;
    return `
      <a class="card tilt" href="#/trip/${d.id}">
        <div class="card-media">
          ${mediaHTML(d)}
          <span class="badge cat">${CAT_ICON[d.category] || ''} ${esc(d.category)}</span>
          <span class="badge rating">★ ${d.rating}</span>
          ${bk ? `<span class="stamp mini">Booked ×${bk}</span>` : ''}
        </div>
        <div class="card-body">
          <h3>${esc(d.name)}</h3>
          <p class="region">📍 ${esc(d.region)}</p>
          <p class="tagline">${esc(d.tagline)}</p>
          <div class="card-foot">
            <div class="price"><small>from</small><b>${inr(minHotel)}</b><small>/ night</small></div>
            <span class="days">${d.days} days</span>
          </div>
        </div>
      </a>`;
  }

  function renderExplore() {
    const bookedCount = new Set(S.bookings.map((b) => b.destId)).size;
    app().innerHTML = `
      <section class="page-head">
        <span class="eyebrow">Every tour, one click away</span>
        <h1>Explore <em>${D.length}</em> destinations</h1>
        <div class="filters">
          <input id="f-q" type="search" placeholder="Search destinations, regions, moods…" value="${esc(explore.q)}">
          <select id="f-sort">
            <option value="rating">Top rated</option><option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option><option value="days">Shortest trip</option><option value="name">A–Z</option>
          </select>
        </div>
        <div class="chips" id="f-view">
          <button class="chip ${explore.booked ? '' : 'on'}" data-view="all">✦ All tours</button>
          <button class="chip ${explore.booked ? 'on' : ''}" data-view="booked">🛂 Booked by me (${bookedCount})</button>
        </div>
        <div class="chips" id="f-cat">${['All', ...CATS].map((c) => `<button class="chip ${explore.cat === c ? 'on' : ''}" data-v="${c}">${c === 'All' ? 'Any mood' : (CAT_ICON[c] || '') + ' ' + c}</button>`).join('')}</div>
        <div class="chips" id="f-cont">${['All', ...CONTS].map((c) => `<button class="chip small ${explore.cont === c ? 'on' : ''}" data-v="${c}">${c === 'All' ? 'Any region' : c}</button>`).join('')}</div>
        <p class="count" id="f-count"></p>
      </section>
      <section class="grid" id="grid"></section>`;
    $('#f-sort').value = explore.sort;
    $('#f-q').addEventListener('input', (e) => { explore.q = e.target.value; drawGrid(); });
    $('#f-sort').addEventListener('change', (e) => { explore.sort = e.target.value; drawGrid(); });
    $('#f-view').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; explore.booked = b.dataset.view === 'booked'; renderExplore(); });
    $('#f-cat').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; explore.cat = b.dataset.v; $$('#f-cat .chip').forEach((x) => x.classList.toggle('on', x === b)); drawGrid(); });
    $('#f-cont').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; explore.cont = b.dataset.v; $$('#f-cont .chip').forEach((x) => x.classList.toggle('on', x === b)); drawGrid(); });
    drawGrid();
  }
  function drawGrid() {
    const q = explore.q.trim().toLowerCase();
    const bookedIds = new Set(S.bookings.map((b) => b.destId));
    let list = D.filter((d) =>
      (explore.cat === 'All' || d.category === explore.cat) &&
      (explore.cont === 'All' || d.continent === explore.cont) &&
      (!explore.booked || bookedIds.has(d.id)) &&
      (!q || [d.name, d.region, d.category, d.tagline, d.continent, ...d.highlights].join(' ').toLowerCase().includes(q)));
    const minP = (d) => Math.min(...d.hotels.map((h) => h.pricePerNight));
    const sorters = {
      rating: (a, b) => b.rating - a.rating, 'price-asc': (a, b) => minP(a) - minP(b),
      'price-desc': (a, b) => minP(b) - minP(a), days: (a, b) => a.days - b.days, name: (a, b) => a.name.localeCompare(b.name),
    };
    list = list.sort(sorters[explore.sort]);
    $('#grid').innerHTML = list.length ? list.map(cardHTML).join('') : `<div class="empty big"><h3>${explore.booked ? 'No booked trips yet' : 'No tours match that search'}</h3><p>${explore.booked ? 'Book a hotel and it will appear here.' : 'Try another keyword or clear the filters.'}</p></div>`;
    $('#f-count').textContent = `Showing ${list.length} of ${D.length} tours`;
  }

  /* ---------- directions, routes & scenes ---------- */
  const ORIGIN = { name: 'Hyderabad, India', lat: 17.385, lon: 78.4867 };
  const ROUTES = window.ROUTES || {};
  const toRad = (x) => x * Math.PI / 180;
  const toDeg = (x) => x * 180 / Math.PI;
  const COMPASS = ['North', 'North-east', 'East', 'South-east', 'South', 'South-west', 'West', 'North-west'];
  function haversineKm(lat1, lon1, lat2, lon2) {
    const R = 6371, dLat = toRad(lat2 - lat1), dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(a));
  }
  function bearingDeg(lat1, lon1, lat2, lon2) {
    const y = Math.sin(toRad(lon2 - lon1)) * Math.cos(toRad(lat2));
    const x = Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) - Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(toRad(lon2 - lon1));
    return (toDeg(Math.atan2(y, x)) + 360) % 360;
  }
  function greatCircle(lat1, lon1, lat2, lon2, n = 80) {
    const p1 = toRad(lat1), l1 = toRad(lon1), p2 = toRad(lat2), l2 = toRad(lon2);
    const dd = 2 * Math.asin(Math.sqrt(Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin((l2 - l1) / 2) ** 2));
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const f = i / n;
      const A = Math.sin((1 - f) * dd) / Math.sin(dd), B = Math.sin(f * dd) / Math.sin(dd);
      const x = A * Math.cos(p1) * Math.cos(l1) + B * Math.cos(p2) * Math.cos(l2);
      const y = A * Math.cos(p1) * Math.sin(l1) + B * Math.cos(p2) * Math.sin(l2);
      const z = A * Math.sin(p1) + B * Math.sin(p2);
      pts.push([toDeg(Math.atan2(z, Math.sqrt(x * x + y * y))), toDeg(Math.atan2(y, x))]);
    }
    return pts;
  }
  function travelInfo(d) {
    const r = ROUTES[d.id];
    const road = !!(r && r.mode === 'road');
    const straight = haversineKm(ORIGIN.lat, ORIGIN.lon, d.lat, d.lon);
    const brg = bearingDeg(ORIGIN.lat, ORIGIN.lon, d.lat, d.lon);
    return {
      mode: road ? 'road' : 'air',
      km: road ? r.km : Math.round(straight),
      hours: road ? r.hours : straight / 750 + 1.5,
      coords: road ? r.coords : greatCircle(ORIGIN.lat, ORIGIN.lon, d.lat, d.lon),
      bearing: brg,
      heading: COMPASS[Math.round(brg / 45) % 8],
    };
  }
  const fmtHours = (h) => `${Math.floor(h)} h ${String(Math.round((h % 1) * 60)).padStart(2, '0')} min`;
  const mapsLink = (d, info) => info.mode === 'road'
    ? `https://www.google.com/maps/dir/?api=1&origin=${ORIGIN.lat},${ORIGIN.lon}&destination=${d.lat},${d.lon}&travelmode=driving`
    : `https://www.google.com/maps/search/?api=1&query=${d.lat},${d.lon}`;
  const youPin = () => L.divIcon({ className: 'you-pin', html: '<span>You · Hyderabad</span>', iconSize: [130, 30], iconAnchor: [65, 15] });
  function renderDirections(d, info) {
    const el = $('#dir-card');
    if (!el) return;
    el.innerHTML = `
      <div class="loc-head"><h4>Getting there from ${ORIGIN.name}</h4></div>
      <div class="dir-grid">
        <div class="compass" aria-label="Heading ${info.heading}">
          <svg viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="56" class="cp-ring"/>
            <text x="60" y="16" class="cp-n">N</text><text x="60" y="112" class="cp-s">S</text>
            <text x="108" y="65" class="cp-e">E</text><text x="12" y="65" class="cp-w">W</text>
            <path class="cp-needle" style="transform: rotate(${info.bearing.toFixed(1)}deg)" d="M60 22 L70 60 L60 54 L50 60 Z"/>
            <circle cx="60" cy="60" r="4" class="cp-dot"/>
          </svg>
        </div>
        <div class="dir-facts">
          <span class="pill ${info.mode === 'road' ? 'ok' : ''}">${info.mode === 'road' ? '🚗 By road' : '✈️ By flight (approx.)'}</span>
          <p><b>${info.km.toLocaleString('en-IN')} km</b><br><span class="muted">about ${fmtHours(info.hours)}</span></p>
          <p>Head <b>${info.heading}</b><br><span class="muted">bearing ${Math.round(info.bearing)}°</span></p>
        </div>
      </div>
      <a class="btn primary full" href="${mapsLink(d, info)}" target="_blank" rel="noopener">Open directions in Google Maps →</a>
      <p class="muted small">${info.mode === 'road' ? 'Road route from OpenStreetMap routing. Times are estimates; traffic is not included.' : 'No road route connects these places, so the dotted line shows the straight flight path. Times are estimates.'}</p>`;
  }
  const scenePhotos = (d) => [MEDIA.dest[d.id], ...(MEDIA.gallery[d.id] || [])].filter(Boolean);
  const SCENE_TILT = [-3, 2.5, -1.5, 3.5];
  function scenesHTML(d) {
    const ph = scenePhotos(d);
    if (!ph.length) return '';
    return `
      <section class="section scenes">
        <div class="section-head"><div><span class="eyebrow">See it first</span><h2>Scenes from ${esc(d.name)}</h2></div><p class="muted">Tap any photo to view it full size.</p></div>
        <div class="polaroids">
          ${ph.map((p, i) => `
            <figure class="polaroid" data-i="${i}" style="--tilt:${SCENE_TILT[i % 4]}deg">
              <span class="tape"></span>
              <div class="pol-img"><img src="${p.src}" alt="${esc(d.name)} photo ${i + 1}" loading="lazy" onerror="this.closest('figure').remove()"></div>
              <figcaption><b>${i === 0 ? 'Highlight' : 'Scene ' + (i + 1)}</b><small>${esc(p.artist).slice(0, 34)}</small></figcaption>
            </figure>`).join('')}
        </div>
      </section>`;
  }
  function openScenes(d, start) {
    const ph = scenePhotos(d);
    let i = start;
    openModal('', `
      <div class="scene-view">
        <div class="g-main big"><div class="g-img"></div><button class="g-nav prev" aria-label="Previous">‹</button><button class="g-nav next" aria-label="Next">›</button><span class="g-count"></span></div>
        <div class="g-caption"></div>
      </div>`, {
      wide: true,
      onMount: (body) => {
        const show = (n) => {
          i = (n + ph.length) % ph.length;
          $('.g-img', body).innerHTML = `<img src="${ph[i].src}" alt="${esc(d.name)} photo ${i + 1}" onerror="this.remove()">`;
          $('.g-count', body).textContent = `${i + 1} / ${ph.length} · ${esc(d.name)}`;
          $('.g-caption', body).innerHTML = `Photo: ${esc(ph[i].artist)} · ${esc(shortLicense(ph[i].license))} · <a class="link" href="${esc(ph[i].page)}" target="_blank" rel="noopener">source</a>`;
        };
        show(i);
        $('.g-nav.prev', body).onclick = () => show(i - 1);
        $('.g-nav.next', body).onclick = () => show(i + 1);
      },
    });
  }

  function renderTrip(id) {
    const d = BYID[id];
    if (!d) { app().innerHTML = `<div class="empty big"><h3>Tour not found</h3><a class="btn primary" href="#/explore">Back to explore</a></div>`; return; }
    const minHotel = Math.min(...d.hotels.map((h) => h.pricePerNight));
    const related = D.filter((x) => x.id !== d.id && (x.category === d.category || x.continent === d.continent)).slice(0, 3);
    const mine = bookingsOf(d.id);
    const photo = MEDIA.dest[d.id];
    const days = Array.from({ length: d.days }, (_, i) => {
      let title, desc;
      if (i === 0) { title = 'Arrival & settle in'; desc = `Check in to your hotel, take a relaxed evening walk and get a feel for ${esc(d.name)}.`; }
      else if (i === d.days - 1) { title = 'Final memories & departure'; desc = 'Last-minute shopping, a favourite meal and an easy transfer to the airport.'; }
      else { const h = d.highlights[(i - 1) % d.highlights.length]; title = h; desc = 'Guided visit with local experts, followed by free time to explore at your own pace.'; }
      return `<li><span class="day-no">Day ${i + 1}</span><div><b>${esc(title)}</b><p>${desc}</p></div></li>`;
    }).join('');
    app().innerHTML = `
      <section class="trip-hero">
        ${mediaHTML(d, 'hero-media')}
        <div class="trip-hero-shade"></div>
        ${photo ? `<div class="photo-credit">Photo · ${esc(photo.artist)} · ${esc(shortLicense(photo.license))}</div>` : ''}
        <div class="trip-hero-copy">
          <a href="#/explore" class="link light">← All tours</a>
          <span class="eyebrow">${CAT_ICON[d.category] || ''} ${esc(d.category)} · ${esc(d.continent)}</span>
          <h1>${esc(d.name)}</h1>
          <p class="lead">${esc(d.tagline)}</p>
          <div class="trip-meta"><span>📍 ${esc(d.region)}</span><span>★ ${d.rating}</span><span>🗓 ${d.days} days</span><span>From ${inr(minHotel)}/night</span>${mine.length ? `<span class="booked-pill">🛂 Booked ×${mine.length}</span>` : ''}</div>
          <div class="cta">
            <button class="btn primary" id="go-hotels">Choose a hotel</button>
            <button class="btn ghost" id="plan-this">+ Add to a trip plan</button>
          </div>
        </div>
      </section>

      ${scenesHTML(d)}
      <section class="section" id="hotels">
        <div class="section-head"><div><span class="eyebrow">Stay</span><h2>Hotels in ${esc(d.name)}</h2></div><p class="muted">Tap a hotel to see its photos. Prices are per night, per room, before GST and fees.</p></div>
        <div class="hotels">
          ${d.hotels.map((h) => `
            <article class="hotel tilt" data-hotel="${h.id}" tabindex="0">
              ${hotelMedia(d, h)}
              <span class="photo-count">${(MEDIA.hotels[h.id] || []).length || 0} photos</span>
              <div class="hotel-body">
                <span class="tier tier-${h.tier.toLowerCase()}">${h.tier}</span>
                <h3>${esc(h.name)}</h3>
                <p class="stars">${'★'.repeat(h.stars)}<span class="muted"> · ${h.rating} guest rating</span></p>
                <ul class="amen">${h.amenities.map((a) => `<li>✓ ${esc(a)}</li>`).join('')}</ul>
                <div class="hotel-foot">
                  <div class="price"><b>${inr(h.pricePerNight)}</b><small>/ night</small></div>
                  <button class="btn primary small" data-book="${h.id}">Book now</button>
                </div>
              </div>
            </article>`).join('')}
        </div>
      </section>

      <section class="section split">
        <div>
          <span class="eyebrow">About this tour</span>
          <h2>${esc(d.name)} in ${d.days} days</h2>
          <p class="prose">${esc(d.description)}</p>
          <h4 class="sub">Highlights</h4>
          <ul class="highlights">${d.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>
          <h4 class="sub">Day-by-day itinerary</h4>
          <ol class="itinerary">${days}</ol>
        </div>
        <aside class="side-col">
          <div class="loc-card dir-card" id="dir-card"></div>
          <div class="loc-card">
            <div class="loc-head"><h4>On the map</h4><span class="muted small">${d.lat.toFixed(2)}°, ${d.lon.toFixed(2)}°</span></div>
            <div id="trip-map" class="trip-map"></div>
            <p class="muted small">${esc(d.region)} · tap the map to zoom, drag to move.</p>
          </div>
          <div class="loc-card globe-card">
            <h4>Around the globe</h4>
            <div id="trip-globe" class="trip-globe"></div>
          </div>
        </aside>
      </section>

      <section class="section">
        <div class="section-head"><div><span class="eyebrow">Keep exploring</span><h2>You may also like</h2></div></div>
        <div class="grid">${related.map(cardHTML).join('')}</div>
      </section>`;

    $('#go-hotels').addEventListener('click', () => $('#hotels').scrollIntoView({ behavior: 'smooth', block: 'start' }));
    $$('[data-book]', app()).forEach((btn) => btn.addEventListener('click', (e) => {
      e.stopPropagation();
      openCheckout({ dest: d, hotel: d.hotels.find((h) => h.id === btn.dataset.book) });
    }));
    $$('[data-hotel]', app()).forEach((card) => {
      const open = () => openHotel(d, d.hotels.find((h) => h.id === card.dataset.hotel));
      card.addEventListener('click', open);
      card.addEventListener('keydown', (e) => { if (e.key === 'Enter') open(); });
    });
    $('#plan-this').addEventListener('click', () => {
      const plan = createPlanFrom({ name: `${d.name} escape`, startDate: isoDate(addDays(new Date(), 14)), travelers: 2, budget: Math.round(minHotel * d.days * 1.5 / 1000) * 1000, tier: 'Premium', stops: [{ destId: d.id, nights: Math.max(2, d.days - 1) }] });
      toast(`Added “${plan.name}” to your planner`);
      location.hash = '#/planner';
    });

    const info = travelInfo(d);
    const m = newMap($('#trip-map'), [d.lat, d.lon], 5);
    const line = L.polyline(info.coords, { color: info.mode === 'road' ? '#5eead4' : '#ffb547', weight: 4, opacity: 0.95, interactive: false }).addTo(m);
    const pathEl = line.getElement && line.getElement();
    if (pathEl) { pathEl.setAttribute('pathLength', '1'); pathEl.classList.add(info.mode === 'road' ? 'route-road' : 'route-air'); }
    L.circle([d.lat, d.lon], { radius: 60000, color: '#ffb547', weight: 1, fillColor: '#ffb547', fillOpacity: 0.08 }).addTo(m);
    L.marker([ORIGIN.lat, ORIGIN.lon], { icon: youPin() }).addTo(m).bindPopup(`<b>You are here (${ORIGIN.name})</b>`);
    L.marker([d.lat, d.lon], { icon: numPin('★', '#ff7a59') }).addTo(m).bindPopup(`<b>${esc(d.name)}</b><br>${esc(d.region)}`);
    m.fitBounds(L.latLngBounds(info.coords), { padding: [40, 40], maxZoom: 7 });
    setTimeout(() => m.invalidateSize(), 150);
    renderDirections(d, info);
    $$('.polaroid', app()).forEach((p) => p.addEventListener('click', () => openScenes(d, +p.dataset.i)));

    const g = initGlobe($('#trip-globe'), D, null);
    g.focus(d.id);
    cleanup = () => { g.dispose(); destroyMaps(); };
  }

  function renderPlanner() {
    app().innerHTML = `
      <section class="page-head"><span class="eyebrow">Plan & book</span><h1>Your <em>trip planner</em></h1>
        <p class="muted">Build a multi-stop trip, see it on a map, compare the estimate with your budget, then book each hotel stop.</p></section>
      <section class="planner">
        <form class="card-panel form-panel" id="pl-form" autocomplete="off">
          <h3>Create a new plan</h3>
          <div class="form-grid">
            <label class="full">Plan name<input name="name" value="My dream trip"></label>
            <label>Start date<input type="date" name="startDate" min="${todayISO()}" value="${isoDate(addDays(new Date(), 21))}"></label>
            <label>Travellers<input type="number" name="travelers" min="1" max="12" value="2"></label>
            <label>Budget (₹)<input type="number" name="budget" min="1000" step="1000" value="150000"></label>
            <label>Hotel tier<select name="tier"><option>Luxury</option><option selected>Premium</option><option>Comfort</option></select></label>
          </div>
          <div class="pick-head"><b>Destinations</b><span id="pick-count" class="muted"></span></div>
          <input id="pick-q" type="search" placeholder="Search destinations…" class="pick-search">
          <div class="pick-grid" id="pick-grid"></div>
          <button class="btn primary full" type="submit">Create plan</button>
        </form>
        <div class="plans" id="plans"></div>
      </section>`;
    drawPicks();
    drawPlans();
    $('#pick-q').addEventListener('input', (e) => { plannerPick.q = e.target.value; drawPicks(); });
    $('#pick-grid').addEventListener('click', (e) => {
      const el = e.target.closest('[data-pick]');
      if (!el) return;
      const id = el.dataset.pick;
      if (plannerPick.selected.has(id)) plannerPick.selected.delete(id); else plannerPick.selected.add(id);
      drawPicks();
    });
    $('#pl-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      const picks = [...plannerPick.selected];
      if (!picks.length) { toast('Pick at least one destination'); return; }
      const stops = picks.map((id) => ({ destId: id, nights: Math.max(2, BYID[id].days - 1) }));
      const plan = createPlanFrom({
        name: (f.get('name') || 'My trip').toString().slice(0, 60),
        startDate: f.get('startDate') || todayISO(),
        travelers: Math.min(12, Math.max(1, parseInt(f.get('travelers'), 10) || 1)),
        budget: Math.max(1000, parseInt(f.get('budget'), 10) || 100000),
        tier: f.get('tier'), stops,
      });
      plannerPick.selected = new Set();
      drawPicks();
      drawPlans();
      toast(`Plan “${plan.name}” created with ${stops.length} stop(s)`);
    });
  }
  function drawPicks() {
    const q = plannerPick.q.trim().toLowerCase();
    const list = D.filter((d) => !q || (d.name + ' ' + d.region + ' ' + d.category).toLowerCase().includes(q));
    $('#pick-grid').innerHTML = list.map((d) => `
      <button type="button" class="pick ${plannerPick.selected.has(d.id) ? 'on' : ''}" data-pick="${d.id}">
        <span class="pick-ico">${CAT_ICON[d.category] || '✈️'}</span>
        <span><b>${esc(d.name)}</b><small>${d.days} days · ${esc(d.category)}</small></span>
      </button>`).join('') || '<p class="muted">No destinations match.</p>';
    $('#pick-count').textContent = `${plannerPick.selected.size} selected`;
  }
  function drawPlans() {
    destroyMaps();
    const el = $('#plans');
    if (!S.plans.length) { el.innerHTML = `<div class="empty"><h3>No plans yet</h3><p>Pick a few destinations and create your first plan.</p></div>`; return; }
    el.innerHTML = S.plans.map((p) => {
      const dates = stopDates(p);
      const est = planEstimate(p);
      const booked = p.stops.filter((s) => s.bookingId).length;
      const pct = Math.min(100, Math.round((est / p.budget) * 100));
      const over = est > p.budget;
      const end = dates.length ? dates[dates.length - 1].checkOut : p.startDate;
      return `
        <article class="plan ticket" data-plan="${p.id}">
          <div class="plan-head">
            <div><h3>${esc(p.name)}${p.isSample ? ' <span class="pill">sample</span>' : ''}</h3>
              <p class="muted">${fmtDate(p.startDate)} → ${fmtDate(end)} · ${p.travelers} traveller(s) · ${esc(p.tier)} tier</p></div>
            <button class="btn ghost small" data-del="${p.id}">Delete</button>
          </div>
          <div id="pm-${p.id}" class="plan-map"></div>
          <div class="budget">
            <div class="budget-bar"><span style="width:${pct}%" class="${over ? 'over' : ''}"></span></div>
            <div class="budget-txt"><span>Estimated <b>${inr(est)}</b></span><span class="${over ? 'bad' : ''}">${over ? 'Over budget by ' + inr(est - p.budget) : 'Budget ' + inr(p.budget) + ' · ' + inr(p.budget - est) + ' left'}</span></div>
            <div class="budget-txt small"><span>${booked} of ${p.stops.length} stops booked</span></div>
          </div>
          <ol class="stops">
            ${p.stops.map((s, i) => {
              const dest = BYID[s.destId];
              const hotel = hotelOf(s);
              const q = quote(hotel, s.nights, roomsFor(p));
              const booking = S.bookings.find((b) => b.id === s.bookingId);
              return `
              <li class="stop ${booking ? 'done' : ''}">
                <div class="stop-no">${i + 1}</div>
                <div class="stop-main">
                  <div class="stop-title"><b>${esc(dest.name)}</b> <span class="muted">${fmtDate(dates[i].checkIn)} → ${fmtDate(dates[i].checkOut)}</span></div>
                  <div class="stop-edit">
                    <select data-hotel="${p.id}|${s.id}" ${booking ? 'disabled' : ''}>
                      ${dest.hotels.map((h) => `<option value="${h.id}" ${h.id === s.hotelId ? 'selected' : ''}>${esc(h.name)} · ${h.tier} · ${inr(h.pricePerNight)}</option>`).join('')}
                    </select>
                    <label class="inline">Nights <input type="number" min="1" max="30" value="${s.nights}" data-nights="${p.id}|${s.id}" ${booking ? 'disabled' : ''}></label>
                  </div>
                  <div class="stop-cost muted">Estimate ${inr(q.total)} incl. GST & fee${booking ? ` · paid ${inr(booking.total)} · <a class="link" href="#" data-receipt="${booking.id}">receipt ${esc(booking.receiptNo)}</a>` : ''}</div>
                </div>
                <div class="stop-act">
                  ${booking ? '<span class="pill ok">Booked</span>' : `<button class="btn primary small" data-stopbook="${p.id}|${s.id}">Book hotel</button>`}
                </div>
              </li>`;
            }).join('')}
          </ol>
        </article>`;
    }).join('');

    S.plans.forEach((p) => {
      const pts = p.stops.map((s) => [BYID[s.destId].lat, BYID[s.destId].lon]);
      const m = newMap($(`#pm-${p.id}`), pts[0], 4);
      p.stops.forEach((s, i) => {
        const d = BYID[s.destId];
        L.marker([d.lat, d.lon], { icon: numPin(i + 1, PIE[i % PIE.length]) }).addTo(m).bindPopup(`<b>${esc(d.name)}</b><br>${s.nights} night(s)`);
      });
      if (pts.length > 1) L.polyline(pts, { color: '#ffb547', weight: 2.5, dashArray: '6 8', opacity: 0.9 }).addTo(m);
      const bounds = L.latLngBounds(pts);
      setTimeout(() => { m.invalidateSize(); m.fitBounds(bounds, { padding: [30, 30], maxZoom: 6 }); }, 120);
    });

    $$('[data-del]', el).forEach((b) => b.addEventListener('click', () => {
      if (!confirm('Delete this plan? Paid bookings and receipts stay in Analytics.')) return;
      S.plans = S.plans.filter((p) => p.id !== b.dataset.del); save(); drawPlans();
    }));
    $$('[data-hotel]', el).forEach((sel) => sel.addEventListener('change', () => {
      const [pid, sid] = sel.dataset.hotel.split('|');
      const stop = S.plans.find((p) => p.id === pid).stops.find((s) => s.id === sid);
      stop.hotelId = sel.value; save(); drawPlans();
    }));
    $$('[data-nights]', el).forEach((inp) => inp.addEventListener('change', () => {
      const [pid, sid] = inp.dataset.nights.split('|');
      const stop = S.plans.find((p) => p.id === pid).stops.find((s) => s.id === sid);
      stop.nights = Math.min(30, Math.max(1, parseInt(inp.value, 10) || 1)); save(); drawPlans();
    }));
    $$('[data-stopbook]', el).forEach((b) => b.addEventListener('click', () => {
      const [pid, sid] = b.dataset.stopbook.split('|');
      const plan = S.plans.find((p) => p.id === pid);
      const stop = plan.stops.find((s) => s.id === sid);
      const dates = stopDates(plan)[plan.stops.indexOf(stop)];
      openCheckout({
        dest: BYID[stop.destId], hotel: hotelOf(stop), checkIn: dates.checkIn, nights: stop.nights,
        rooms: roomsFor(plan), guests: plan.travelers, planId: plan.id, stopId: stop.id,
        onDone: () => drawPlans(),
      });
    }));
    $$('[data-receipt]', el).forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); openReceipt(a.dataset.receipt); }));
  }

  /* ---------- analytics ---------- */
  let analyticsTab = 'overview';
  function renderAnalytics(tab) {
    if (tab) analyticsTab = tab;
    destroyMaps();
    app().innerHTML = `
      <section class="page-head">
        <span class="eyebrow">Your travel money & trips</span>
        <h1>Trip <em>analytics</em></h1>
        <div class="tabs" id="tabs">
          ${[['overview', 'Overview'], ['trips', 'My trips'], ['receipts', 'Receipts'], ['wallet', 'Wallet'], ['plans', 'Plans']].map(([k, l]) => `<button class="tab ${analyticsTab === k ? 'on' : ''}" data-tab="${k}">${l}</button>`).join('')}
        </div>
        <div class="period" id="period">
          <span class="muted small">Period</span>
          ${PERIODS.map(([k, l]) => `<button class="chip small ${period === k ? 'on' : ''}" data-period="${k}">${l}</button>`).join('')}
        </div>
      </section>
      <section id="an-body"></section>`;
    $('#tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (!b) return; location.hash = '#/analytics/' + b.dataset.tab; });
    $('#period').addEventListener('click', (e) => { const b = e.target.closest('[data-period]'); if (!b) return; period = b.dataset.period; renderAnalytics(); });
    const body = $('#an-body');
    if (analyticsTab === 'overview') body.innerHTML = overviewHTML();
    if (analyticsTab === 'trips') body.innerHTML = tripsHTML();
    if (analyticsTab === 'receipts') body.innerHTML = receiptsHTML();
    if (analyticsTab === 'wallet') body.innerHTML = walletHTML();
    if (analyticsTab === 'plans') body.innerHTML = plansSummaryHTML();
    wireAnalytics(body);
    if (analyticsTab === 'trips') drawWorldMap();
  }

  function stats(list) {
    const total = list.reduce((s, b) => s + b.total, 0);
    const nights = list.reduce((s, b) => s + b.nights, 0);
    const byCat = {}, byDest = {}, byTier = {}, byMethod = {};
    list.forEach((b) => {
      byCat[b.category] = (byCat[b.category] || 0) + b.total;
      byDest[b.destName] = (byDest[b.destName] || 0) + b.total;
      byTier[b.tier] = (byTier[b.tier] || 0) + 1;
      byMethod[b.method] = (byMethod[b.method] || 0) + b.total;
    });
    const now = new Date();
    const months = Array.from({ length: 6 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1); return { key: `${d.getFullYear()}-${d.getMonth()}`, label: d.toLocaleDateString('en-IN', { month: 'short' }), value: 0, count: 0 }; });
    S.bookings.forEach((b) => { const d = new Date(b.createdAt); const m = months.find((x) => x.key === `${d.getFullYear()}-${d.getMonth()}`); if (m) { m.value += b.total; m.count += 1; } });
    const upcoming = list.filter((b) => tripStatus(b) === 'Upcoming').length;
    const completed = list.length - upcoming;
    const topups = S.txns.filter((t) => t.type === 'topup').reduce((s, t) => s + t.amount, 0);
    return { total, nights, byCat, byDest, byTier, byMethod, months, count: list.length, upcoming, completed, avg: list.length ? total / list.length : 0, topups, uniqueDest: new Set(list.map((b) => b.destId)).size };
  }

  function donutSVG(entries) {
    const sum = entries.reduce((s, [, v]) => s + v, 0) || 1;
    const C = 2 * Math.PI * 60;
    let off = 0;
    const arcs = entries.map(([k, v], i) => {
      const len = (v / sum) * C;
      const seg = `<circle r="60" cx="90" cy="90" fill="none" stroke="${PIE[i % PIE.length]}" stroke-width="26" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-off}" transform="rotate(-90 90 90)"><title>${esc(k)}: ${inr(v)}</title></circle>`;
      off += len; return seg;
    }).join('');
    return `<svg viewBox="0 0 180 180" class="donut"><circle r="60" cx="90" cy="90" fill="none" stroke="#1e293b" stroke-width="26"/>${arcs}<text x="90" y="86" text-anchor="middle" class="donut-t">${inr(sum > 1 ? sum : 0)}</text><text x="90" y="104" text-anchor="middle" class="donut-s">total</text></svg>`;
  }

  function overviewHTML() {
    const list = periodBookings();
    const s = stats(list);
    const monthMax = Math.max(1, ...s.months.map((m) => m.value));
    const bars = s.months.map((m, i) => {
      const h = Math.round((m.value / monthMax) * 150);
      return `<g><rect x="${20 + i * 62}" y="${170 - h}" width="40" height="${Math.max(h, 2)}" rx="10" fill="url(#bar)"/><text x="${40 + i * 62}" y="192" text-anchor="middle" class="ax">${m.label}</text><text x="${40 + i * 62}" y="${160 - h}" text-anchor="middle" class="ax val">${m.value ? inr(m.value) : ''}</text></g>`;
    }).join('');
    const cats = Object.entries(s.byCat).sort((a, b) => b[1] - a[1]);
    const dests = Object.entries(s.byDest).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const dMax = Math.max(1, ...dests.map(([, v]) => v));
    const tiers = ['Luxury', 'Premium', 'Comfort'];
    const tMax = Math.max(1, ...tiers.map((t) => s.byTier[t] || 0));
    const pLabel = PERIODS.find((x) => x[0] === period)[1].toLowerCase();
    return `
      <div class="kpis">
        <div class="kpi hero-kpi"><span>Trips booked</span><b>${s.count}</b><small>${s.uniqueDest} destination(s) · ${pLabel}</small></div>
        <div class="kpi"><span>Upcoming</span><b>${s.upcoming}</b><small>check-in still ahead</small></div>
        <div class="kpi"><span>Completed</span><b>${s.completed}</b><small>stays already finished</small></div>
        <div class="kpi"><span>Total spent</span><b>${inr(s.total)}</b><small>incl. GST & fees</small></div>
        <div class="kpi"><span>Nights booked</span><b>${s.nights}</b><small>${s.count ? 'avg ' + (s.nights / s.count).toFixed(1) + ' per trip' : 'no stays yet'}</small></div>
        <div class="kpi gold"><span>Wallet balance</span><b>${inr(S.wallet)}</b><small>+${inr(s.topups)} topped up</small></div>
      </div>
      ${!s.count ? `<div class="empty big"><h3>No trips booked in this period</h3><p>Pick another period above, or book a hotel to see your stats here.</p><a class="btn primary" href="#/explore">Find a tour</a></div>` : `
      <div class="charts">
        <div class="card-panel">
          <h3>Spend, last 6 months <span class="muted small">all bookings</span></h3>
          <svg viewBox="0 0 400 200" class="bars"><defs><linearGradient id="bar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb547"/><stop offset="1" stop-color="#ff7a59" stop-opacity=".55"/></linearGradient></defs><line x1="10" y1="170" x2="390" y2="170" stroke="#334155"/>${bars}</svg>
        </div>
        <div class="card-panel">
          <h3>Spend by category</h3>
          <div class="donut-wrap">${donutSVG(cats)}
            <ul class="legend">${cats.map(([k, v], i) => `<li><i style="background:${PIE[i % PIE.length]}"></i>${esc(k)}<b>${inr(v)}</b></li>`).join('')}</ul>
          </div>
        </div>
        <div class="card-panel">
          <h3>Top destinations</h3>
          ${dests.map(([k, v]) => `<div class="hbar"><span>${esc(k)}</span><div><i style="width:${(v / dMax) * 100}%"></i></div><b>${inr(v)}</b></div>`).join('')}
        </div>
        <div class="card-panel">
          <h3>Hotel tier mix</h3>
          ${tiers.map((t) => `<div class="hbar"><span>${t}</span><div><i class="t-${t.toLowerCase()}" style="width:${((s.byTier[t] || 0) / tMax) * 100}%"></i></div><b>${s.byTier[t] || 0}</b></div>`).join('')}
          <h4 class="sub">Payment methods</h4>
          ${Object.entries(s.byMethod).map(([m, v]) => `<div class="row"><span>${PAY_LABEL[m] || m}</span><b>${inr(v)}</b></div>`).join('')}
        </div>
      </div>`}
      <div class="clear-row"><button class="btn ghost small" id="reset-demo">Reset all data</button></div>`;
  }

  function tripsHTML() {
    const list = periodBookings();
    const byDest = {};
    list.forEach((b) => { (byDest[b.destId] = byDest[b.destId] || []).push(b); });
    const groups = Object.entries(byDest).sort((a, b) => b[1].length - a[1].length);
    const s = stats(list);
    return `
      <div class="trip-summary">
        <div class="ts-count"><b>${s.count}</b><span>trip${s.count === 1 ? '' : 's'} booked</span></div>
        <div class="ts-split">
          <div><b>${s.upcoming}</b><span>upcoming</span></div>
          <div><b>${s.completed}</b><span>completed</span></div>
          <div><b>${s.uniqueDest}</b><span>destinations</span></div>
        </div>
        <div class="ts-filter" id="trip-filter">
          <button class="chip small on" data-f="all">All</button>
          <button class="chip small" data-f="Upcoming">Upcoming</button>
          <button class="chip small" data-f="Completed">Completed</button>
        </div>
      </div>
      ${!list.length ? `<div class="empty big"><h3>No trips booked in this period</h3><p>Book a hotel from any tour and it appears here.</p><a class="btn primary" href="#/explore">Find a tour</a></div>` : `
      <div class="map-card card-panel">
        <div class="loc-head"><h3>Where you've booked</h3><span class="muted small">bubble size = number of trips</span></div>
        <div id="world-map" class="world-map"></div>
      </div>
      <div class="trip-cards" id="trip-cards">
        ${groups.map(([destId, items]) => {
          const d = BYID[destId];
          return `
          <article class="trip-ticket" data-status="${items.map((b) => tripStatus(b)).join(',')}">
            <div class="tt-media">${mediaHTML(d)}<div class="stamp big-stamp rot">${items.length}× booked</div></div>
            <div class="tt-body">
              <h3>${esc(d.name)}</h3>
              <p class="muted small">${esc(d.region)}</p>
              <ul class="tt-list">
                ${items.map((b) => `<li data-status="${tripStatus(b)}"><span class="pill ${tripStatus(b) === 'Upcoming' ? 'ok' : ''}">${tripStatus(b)}</span> <b>${esc(b.hotelName)}</b><br><span class="muted small">${fmtDate(b.checkIn)} → ${fmtDate(b.checkOut)} · ${b.nights} night(s) · ${inr(b.total)}</span> <a class="link small" href="#" data-view="${b.id}">receipt</a></li>`).join('')}
              </ul>
              <a class="link small" href="#/trip/${d.id}">Open tour →</a>
            </div>
          </article>`;
        }).join('')}
      </div>`}`;
  }

  function drawWorldMap() {
    const el = $('#world-map');
    if (!el) return;
    const list = periodBookings();
    const counts = {};
    list.forEach((b) => { counts[b.destId] = (counts[b.destId] || 0) + 1; });
    const m = newMap(el, [18, 20], 2);
    const pts = [];
    Object.entries(counts).forEach(([id, n]) => {
      const d = BYID[id];
      pts.push([d.lat, d.lon]);
      L.circleMarker([d.lat, d.lon], { radius: 6 + n * 4, color: '#ffb547', weight: 2, fillColor: '#ff7a59', fillOpacity: 0.6 })
        .addTo(m).bindPopup(`<b>${esc(d.name)}</b><br>${n} trip(s) booked`);
    });
    if (pts.length) setTimeout(() => { m.invalidateSize(); m.fitBounds(L.latLngBounds(pts), { padding: [40, 40], maxZoom: 4 }); }, 120);
  }

  function receiptsHTML() {
    const list = periodBookings();
    if (!list.length) return `<div class="empty big"><h3>No receipts in this period</h3><p>Every paid booking creates a receipt here.</p><a class="btn primary" href="#/explore">Book a tour</a></div>`;
    return `
      <div class="toolbar">
        <input id="rc-q" type="search" placeholder="Search receipts, hotels, destinations…">
        <button class="btn primary small" id="rc-csv">Export CSV</button>
      </div>
      <div class="table-wrap"><table class="table" id="rc-table">
        <thead><tr><th>Receipt</th><th>Issued</th><th>Destination</th><th>Hotel</th><th>Stay</th><th>Method</th><th class="num">Total</th><th></th></tr></thead>
        <tbody>${list.map((b) => `
          <tr data-search="${esc((b.receiptNo + b.destName + b.hotelName + b.method).toLowerCase())}">
            <td><b>${esc(b.receiptNo)}</b>${b.isSample ? ' <span class="pill">sample</span>' : ''}</td>
            <td>${fmtDate(isoDate(new Date(b.createdAt)))}</td>
            <td>${esc(b.destName)}</td>
            <td>${esc(b.hotelName)}<small class="muted block">${esc(b.tier)} · ${b.stars}★</small></td>
            <td>${fmtDate(b.checkIn)}<small class="muted block">${b.nights} night(s) · ${tripStatus(b)}</small></td>
            <td>${PAY_LABEL[b.method]}</td>
            <td class="num"><b>${inr(b.total)}</b></td>
            <td class="act"><button class="btn ghost small" data-view="${b.id}">View</button> <button class="btn ghost small" data-print="${b.id}">Print</button></td>
          </tr>`).join('')}
        </tbody>
        <tfoot><tr><td colspan="6">Total · ${list.length} receipt(s)</td><td class="num"><b>${inr(list.reduce((s, b) => s + b.total, 0))}</b></td><td></td></tr></tfoot>
      </table></div>`;
  }

  function walletHTML() {
    return `
      <div class="wallet-hero">
        <div><span>Wallet balance</span><b>${inr(S.wallet)}</b></div>
        <button class="btn primary" id="wl-topup">+ Top up money</button>
      </div>
      <div class="table-wrap"><table class="table">
        <thead><tr><th>Date</th><th>Description</th><th>Reference</th><th class="num">Amount</th><th class="num">Balance</th></tr></thead>
        <tbody>${[...S.txns].reverse().map((t) => `
          <tr>
            <td>${fmtDateTime(t.at)}</td>
            <td>${esc(t.label)}</td>
            <td class="muted">${esc(t.ref || t.id)}</td>
            <td class="num ${t.type === 'topup' ? 'good' : 'bad'}">${t.type === 'topup' ? '+' : '−'}${inr(t.amount)}</td>
            <td class="num">${inr(t.balanceAfter)}</td>
          </tr>`).join('')}
        </tbody>
      </table></div>`;
  }

  function plansSummaryHTML() {
    if (!S.plans.length) return `<div class="empty big"><h3>No plans yet</h3><p>Create a plan in the Trip Planner.</p><a class="btn primary" href="#/planner">Open planner</a></div>`;
    return `<div class="table-wrap"><table class="table">
      <thead><tr><th>Plan</th><th>Starts</th><th>Stops</th><th>Booked</th><th class="num">Estimated</th><th class="num">Budget</th><th>Status</th></tr></thead>
      <tbody>${S.plans.map((p) => {
        const est = planEstimate(p);
        const booked = p.stops.filter((s) => s.bookingId).length;
        const status = booked === p.stops.length ? 'Fully booked' : booked ? 'In progress' : 'Planned';
        return `<tr><td><b>${esc(p.name)}</b></td><td>${fmtDate(p.startDate)}</td><td>${p.stops.map((s) => esc(BYID[s.destId].name)).join(', ')}</td><td>${booked}/${p.stops.length}</td><td class="num">${inr(est)}</td><td class="num">${inr(p.budget)}</td><td><span class="pill ${est > p.budget ? 'warn' : 'ok'}">${est > p.budget ? 'Over budget' : status}</span></td></tr>`;
      }).join('')}</tbody></table></div>`;
  }

  function wireAnalytics(body) {
    const rs = $('#rc-q', body);
    if (rs) rs.addEventListener('input', () => {
      const q = rs.value.trim().toLowerCase();
      $$('#rc-table tbody tr', body).forEach((tr) => { tr.hidden = !!q && !tr.dataset.search.includes(q); });
    });
    const csv = $('#rc-csv', body);
    if (csv) csv.onclick = () => {
      const head = ['Receipt', 'Issued', 'Destination', 'Hotel', 'Tier', 'Check-in', 'Check-out', 'Status', 'Nights', 'Rooms', 'Guests', 'Rate', 'Subtotal', 'GST', 'Fee', 'Total', 'Method', 'Transaction'];
      const rows = periodBookings().map((b) => [b.receiptNo, b.createdAt, b.destName, b.hotelName, b.tier, b.checkIn, b.checkOut, tripStatus(b), b.nights, b.rooms, b.guests, b.rate, b.subtotal, b.tax, b.fee, b.total, b.method, b.txnId]);
      downloadFile('wanderly-receipts.csv', [head, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n'), 'text/csv');
    };
    $$('[data-view]', body).forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); openReceipt(b.dataset.view); }));
    $$('[data-print]', body).forEach((b) => b.addEventListener('click', () => { openReceipt(b.dataset.print); setTimeout(() => window.print(), 300); }));
    $$('#trip-filter [data-f]', body).forEach((btn) => btn.addEventListener('click', () => {
      const f = btn.dataset.f;
      $$('#trip-filter [data-f]', body).forEach((x) => x.classList.toggle('on', x === btn));
      $$('.tt-list li', body).forEach((li) => { li.hidden = f !== 'all' && li.dataset.status !== f; });
    }));
    const wt = $('#wl-topup', body);
    if (wt) wt.onclick = () => openTopup();
    const rd = $('#reset-demo', body);
    if (rd) rd.onclick = () => {
      if (!confirm('Reset wallet, bookings, receipts and plans back to the starting state?')) return;
      toast('Database records are preserved. A database reset is not available from this screen.');
    };
  }

  /* ---------- global wiring ---------- */
  $('#topup-btn').addEventListener('click', () => openTopup());
  $('#credits-btn').addEventListener('click', openCredits);
  window.addEventListener('hashchange', route);

  // 3D tilt for cards / hotels / tiles
  document.addEventListener('pointermove', (e) => {
    const el = e.target.closest && e.target.closest('.tilt, .hotel');
    if (!el || e.pointerType === 'touch') return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.transform = `perspective(900px) rotateX(${(0.5 - y) * 9}deg) rotateY(${(x - 0.5) * 11}deg) translateZ(6px)`;
    el.style.setProperty('--mx', (x * 100) + '%');
    el.style.setProperty('--my', (y * 100) + '%');
  });
  document.addEventListener('pointerout', (e) => {
    const el = e.target.closest && e.target.closest('.tilt, .hotel');
    if (el && !el.contains(e.relatedTarget)) el.style.transform = '';
  });
  // cursor glow
  const glow = $('#cursor-glow');
  document.addEventListener('pointermove', (e) => { glow.style.transform = `translate(${e.clientX - 260}px, ${e.clientY - 260}px)`; }, { passive: true });

  function route() {
    const parts = (location.hash || '#/').replace(/^#\/?/, '').split('/');
    const page = parts[0] || 'home';
    if (cleanup) { try { cleanup(); } catch (e) { /* noop */ } cleanup = null; }
    destroyMaps();
    closeModal();
    setNav(page === 'trip' ? 'explore' : page);
    window.scrollTo(0, 0);
    if (page === 'home' || page === '') renderHome();
    else if (page === 'explore') renderExplore();
    else if (page === 'trip') renderTrip(parts[1]);
    else if (page === 'planner') renderPlanner();
    else if (page === 'analytics') renderAnalytics(parts[1] || 'overview');
    else renderHome();
    renderHeader();
  }

  app().innerHTML='<div style="padding:80px;text-align:center">Opening your travel journal…</div>';
  fetch('/api/state').then(r=>{if(!r.ok)throw Error('Database unavailable');return r.json();}).then(async data=>{S=data||await backend('/api/state/initialize',S);localStorage.setItem(KEY,JSON.stringify(S));route();}).catch(()=>{app().innerHTML='<div style="padding:80px;text-align:center">Cannot reach the local database. Start the server and refresh this page.</div>';});
})();
