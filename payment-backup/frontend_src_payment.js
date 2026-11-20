/**
 * Wanderly Pay — Paytm-style realistic payment gateway
 * Full left-sidebar method list + right content panel layout
 * Card flip · OTP · UPI collect · Wallet · Net Banking
 */

window.WanderlyPay = (() => {
  'use strict';

  const API = '';

  /* ── micro helpers ── */
  const inr  = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
  const esc  = (s) => String(s ?? '').replace(/[&<>"']/g, c =>
    ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  const $    = (s, c = document) => c.querySelector(s);
  const $$   = (s, c = document) => [...c.querySelectorAll(s)];
  const wait = (ms) => new Promise(r => setTimeout(r, ms));

  /* ── card network ── */
  function detectNet(d) {
    const n = d.replace(/\D/g, '');
    if (/^4/.test(n))       return { name:'Visa',       color:'#1a1f71', accent:'#f7a600', logo: logoVisa() };
    if (/^5[1-5]/.test(n))  return { name:'Mastercard', color:'#252525', accent:'#eb001b', logo: logoMC()   };
    if (/^6/.test(n))       return { name:'RuPay',      color:'#004c97', accent:'#f7a600', logo: logoRuPay()};
    if (/^3[47]/.test(n))   return { name:'Amex',       color:'#007bc1', accent:'#ffffff', logo: logoAmex() };
    return { name:'', color:'#1e2a4a', accent:'#ffb547', logo:'' };
  }

  /* ── network SVG logos ── */
  function logoVisa() {
    return `<svg viewBox="0 0 60 20" xmlns="http://www.w3.org/2000/svg"><text x="0" y="16" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="18" fill="#fff" letter-spacing="-1">VISA</text></svg>`;
  }
  function logoMC() {
    return `<svg viewBox="0 0 44 28" xmlns="http://www.w3.org/2000/svg"><circle cx="16" cy="14" r="12" fill="#eb001b"/><circle cx="28" cy="14" r="12" fill="#f79e1b"/><path d="M22 5.4a12 12 0 0 1 0 17.2A12 12 0 0 1 22 5.4z" fill="#ff5f00"/></svg>`;
  }
  function logoRuPay() {
    return `<svg viewBox="0 0 72 24" xmlns="http://www.w3.org/2000/svg"><text x="0" y="18" font-family="Arial,sans-serif" font-weight="900" font-size="17" fill="#fff">Ru</text><text x="24" y="18" font-family="Arial,sans-serif" font-weight="900" font-size="17" fill="#f7a600">Pay</text></svg>`;
  }
  function logoAmex() {
    return `<svg viewBox="0 0 60 20" xmlns="http://www.w3.org/2000/svg"><text x="0" y="15" font-family="Arial,sans-serif" font-weight="900" font-size="13" fill="#fff" letter-spacing="1">AMEX</text></svg>`;
  }

  /* ── Luhn ── */
  function luhn(num) {
    const d = num.replace(/\D/g, '');
    let s = 0, alt = false;
    for (let i = d.length - 1; i >= 0; i--) {
      let n = +d[i];
      if (alt && (n = n * 2 - (n > 4 ? 9 : 0))) {}
      s += n; alt = !alt;
    }
    return d.length >= 13 && s % 10 === 0;
  }

  const fmtCard   = v => v.replace(/\D/g,'').slice(0,16).replace(/(.{4})/g,'$1 ').trim();
  const fmtExpiry = v => { const c = v.replace(/\D/g,'').slice(0,4); return c.length > 2 ? c.slice(0,2)+'/'+c.slice(2) : c; };

  /* ── QR code (decorative) ── */
  function makeQR(sz = 200) {
    const N = 29, cs = Math.floor(sz / N);
    const seed = Date.now();
    let dots = '';
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      /* Finder patterns at corners */
      const inFinder = (r < 7 && c < 7) || (r < 7 && c >= N-7) || (r >= N-7 && c < 7);
      const on = inFinder || ((r * 37 + c * 13 + seed) % 3 !== 0);
      if (on) dots += `<rect x="${c*cs+1}" y="${r*cs+1}" width="${cs-1}" height="${cs-1}" rx="1" fill="#111"/>`;
    }
    return `<svg viewBox="0 0 ${N*cs} ${N*cs}" width="${sz}" height="${sz}" xmlns="http://www.w3.org/2000/svg" style="background:#fff;border-radius:12px;padding:8px;display:block">${dots}
    <rect x="1" y="1" width="${6*cs}" height="${6*cs}" rx="3" fill="none" stroke="#111" stroke-width="3"/>
    <rect x="${cs*(N-7)+1}" y="1" width="${6*cs}" height="${6*cs}" rx="3" fill="none" stroke="#111" stroke-width="3"/>
    <rect x="1" y="${cs*(N-7)+1}" width="${6*cs}" height="${6*cs}" rx="3" fill="none" stroke="#111" stroke-width="3"/>
    </svg>`;
  }

  /* ══════════════════════════════════════════════════
      buildPaySheet — returns { html, onMount }
     ══════════════════════════════════════════════════ */
  function buildPaySheet({ amount, hotel, dest, orderId }) {
    const amtFmt = inr(amount);

    const html = `
<div class="pg-root" id="pg-root">

  <!-- ── HEADER ── -->
  <div class="pg-header">
    <div class="pg-header-left">
      <div class="pg-logo">
        <svg viewBox="0 0 24 24" width="22" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="12" cy="12" r="10.5" stroke="#00baf2" stroke-width="1.5" stroke-dasharray="2.5 2"/>
          <path d="M12 4 L14 12 L12 20 L10 12 Z" fill="#00baf2"/>
          <path d="M12 4 L14 12 L10 12 Z" fill="#0070ba"/>
          <circle cx="12" cy="12" r="1.8" fill="#fff"/>
        </svg>
        <span class="pg-logo-text">Wanderly <b>Pay</b></span>
      </div>
      <div class="pg-merchant">${esc(hotel.name)} · ${esc(dest.name)}</div>
    </div>
    <div class="pg-header-right">
      <div class="pg-amount-label">Amount Payable</div>
      <div class="pg-amount-value">${amtFmt}</div>
    </div>
  </div>

  <!-- ── BODY ── -->
  <div class="pg-body">

    <!-- LEFT SIDEBAR: method list -->
    <nav class="pg-sidebar">
      <div class="pg-sidebar-title">Payment Methods</div>

      <button class="pg-method on" data-method="upi">
        <span class="pg-method-icon">
          <svg viewBox="0 0 48 48" width="28"><rect width="48" height="48" rx="8" fill="#6739b7"/><text x="8" y="34" font-family="Arial,sans-serif" font-weight="900" font-size="22" fill="#fff">UPI</text></svg>
        </span>
        <div class="pg-method-info">
          <div class="pg-method-name">UPI</div>
          <div class="pg-method-desc">PhonePe, GPay, Paytm…</div>
        </div>
        <svg class="pg-method-arrow" viewBox="0 0 24 24" width="16" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M9 18l6-6-6-6"/></svg>
      </button>

      <button class="pg-method" data-method="card">
        <span class="pg-method-icon">
          <svg viewBox="0 0 48 48" width="28"><rect width="48" height="48" rx="8" fill="#1a73e8"/><rect x="6" y="14" width="36" height="24" rx="4" fill="none" stroke="#fff" stroke-width="2.5"/><rect x="6" y="21" width="36" height="7" fill="#fff" opacity=".3"/></svg>
        </span>
        <div class="pg-method-info">
          <div class="pg-method-name">Credit / Debit Card</div>
          <div class="pg-method-desc">Visa, Mastercard, RuPay</div>
        </div>
        <svg class="pg-method-arrow" viewBox="0 0 24 24" width="16" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M9 18l6-6-6-6"/></svg>
      </button>

      <button class="pg-method" data-method="netbanking">
        <span class="pg-method-icon">
          <svg viewBox="0 0 48 48" width="28"><rect width="48" height="48" rx="8" fill="#0d6efd"/><rect x="8" y="20" width="32" height="4" fill="#fff" opacity=".9"/><rect x="8" y="28" width="32" height="10" rx="2" fill="#fff" opacity=".7"/><polygon points="24,8 40,18 8,18" fill="#fff"/></svg>
        </span>
        <div class="pg-method-info">
          <div class="pg-method-name">Net Banking</div>
          <div class="pg-method-desc">All Indian banks</div>
        </div>
        <svg class="pg-method-arrow" viewBox="0 0 24 24" width="16" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M9 18l6-6-6-6"/></svg>
      </button>

      <button class="pg-method" data-method="wallet">
        <span class="pg-method-icon">
          <svg viewBox="0 0 48 48" width="28"><rect width="48" height="48" rx="8" fill="#ff6b35"/><rect x="6" y="14" width="36" height="26" rx="4" fill="none" stroke="#fff" stroke-width="2.5"/><circle cx="34" cy="27" r="5" fill="#fff"/><circle cx="34" cy="27" r="2.5" fill="#ff6b35"/></svg>
        </span>
        <div class="pg-method-info">
          <div class="pg-method-name">Wanderly Wallet</div>
          <div class="pg-method-desc" id="sidebar-wallet-bal">Loading…</div>
        </div>
        <svg class="pg-method-arrow" viewBox="0 0 24 24" width="16" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M9 18l6-6-6-6"/></svg>
      </button>

      <div class="pg-sidebar-secure">
        <svg viewBox="0 0 24 24" width="12" fill="none" stroke="#6b7280" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
        256-bit SSL secured
      </div>
    </nav>

    <!-- RIGHT CONTENT -->
    <div class="pg-content" id="pg-content">

      <!-- ── UPI PANEL ── -->
      <div class="pg-panel" id="panel-upi">
        <div class="pg-panel-title">Pay via UPI</div>
        <div class="pg-upi-tabs">
          <button class="pg-utab active" data-utab="upi-id">UPI ID</button>
          <button class="pg-utab" data-utab="upi-qr">Scan QR</button>
          <button class="pg-utab" data-utab="upi-apps">Apps</button>
        </div>

        <!-- UPI ID -->
        <div class="pg-upanel" id="upi-id">
          <p class="pg-hint-txt">Enter your UPI ID and click Verify</p>
          <div class="pg-upi-input-row">
            <div class="pg-input-wrap pg-upi-input-wrap">
              <input id="f-vpa" class="pg-input" placeholder="mobilenumber@paytm" inputmode="email">
              <div class="pg-vpa-status" id="vpa-status-icon"></div>
            </div>
            <button class="pg-verify-btn" id="vpa-verify-btn">Verify</button>
          </div>
          <div class="pg-vpa-msg" id="vpa-msg"></div>
          <div class="pg-hint-txt" style="margin-top:4px">e.g. 9876543210@paytm · username@okaxis · name@icici</div>
          <div class="pg-err" id="upi-id-err"></div>
          <button class="pg-pay-btn" id="upi-id-pay-btn" disabled>
            <svg viewBox="0 0 24 24" width="18" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
            Pay ${amtFmt} Securely
          </button>
        </div>

        <!-- QR -->
        <div class="pg-upanel hidden" id="upi-qr">
          <div class="pg-qr-box">
            <div class="pg-qr-shine"></div>
            ${makeQR(190)}
            <div class="pg-qr-brand">
              <svg viewBox="0 0 24 24" width="14" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="10.5" stroke="#00baf2" stroke-width="1.5"/><path d="M12 4 L14 12 L12 20 L10 12 Z" fill="#00baf2"/></svg>
              Wanderly Pay
            </div>
          </div>
          <div class="pg-qr-apps-row">
            <span>Scan with</span>
            <span class="pg-qr-app">🟣 PhonePe</span>
            <span class="pg-qr-app">🔵 GPay</span>
            <span class="pg-qr-app">🟡 Paytm</span>
            <span class="pg-qr-app">🔶 BHIM</span>
          </div>
          <p class="pg-qr-amount-label">Amount: <strong>${amtFmt}</strong></p>
          <div class="pg-qr-timer-row">
            <svg viewBox="0 0 24 24" width="14" fill="none" stroke="#6b7280" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
            QR expires in <strong id="qr-secs">300</strong>s
          </div>
          <button class="pg-pay-btn" id="qr-done-btn">I've Paid — Confirm</button>
        </div>

        <!-- Apps -->
        <div class="pg-upanel hidden" id="upi-apps">
          <p class="pg-hint-txt">Select your app. It will open and ask you to approve the payment.</p>
          <div class="pg-app-grid">
            <button class="pg-app-tile" data-app="PhonePe">
              <div class="pg-app-icon" style="background:#5f259f">🟣</div>
              <span>PhonePe</span>
            </button>
            <button class="pg-app-tile" data-app="Google Pay">
              <div class="pg-app-icon" style="background:#fff;border:1px solid #ddd">🔵</div>
              <span>Google Pay</span>
            </button>
            <button class="pg-app-tile" data-app="Paytm">
              <div class="pg-app-icon" style="background:#00b9f1">🟡</div>
              <span>Paytm</span>
            </button>
            <button class="pg-app-tile" data-app="BHIM">
              <div class="pg-app-icon" style="background:#004b87">🔶</div>
              <span>BHIM</span>
            </button>
            <button class="pg-app-tile" data-app="Amazon Pay">
              <div class="pg-app-icon" style="background:#ff9900">💛</div>
              <span>Amazon Pay</span>
            </button>
            <button class="pg-app-tile" data-app="WhatsApp">
              <div class="pg-app-icon" style="background:#25d366">💚</div>
              <span>WhatsApp Pay</span>
            </button>
          </div>
          <div class="pg-err" id="upi-app-err"></div>
        </div>
      </div>

      <!-- ── CARD PANEL ── -->
      <div class="pg-panel hidden" id="panel-card">
        <div class="pg-panel-title">Credit / Debit Card</div>

        <!-- 3D card preview -->
        <div class="pg-card-scene">
          <div class="pg-card-flip" id="pg-card-flip">
            <!-- FRONT -->
            <div class="pg-card pg-card-front">
              <div class="pg-card-bg-pattern"></div>
              <div class="pg-card-top-row">
                <div class="pg-card-chip">
                  <div class="pg-chip-lines"></div>
                </div>
                <div class="pg-card-net" id="pg-card-net"></div>
              </div>
              <div class="pg-card-num" id="pg-card-num">•••• &nbsp; •••• &nbsp; •••• &nbsp; ••••</div>
              <div class="pg-card-bot-row">
                <div>
                  <div class="pg-card-lbl">CARD HOLDER</div>
                  <div class="pg-card-val" id="pg-card-name">YOUR NAME</div>
                </div>
                <div>
                  <div class="pg-card-lbl">EXPIRES</div>
                  <div class="pg-card-val" id="pg-card-exp">MM/YY</div>
                </div>
              </div>
              <div class="pg-card-wave"></div>
            </div>
            <!-- BACK -->
            <div class="pg-card pg-card-back">
              <div class="pg-card-magstripe"></div>
              <div class="pg-card-sig-row">
                <div class="pg-card-sig-strip">
                  <div class="pg-card-sig-lines"></div>
                </div>
                <div class="pg-card-cvv-block">
                  <div class="pg-card-lbl" style="color:#666;font-size:.6rem">CVV</div>
                  <div class="pg-card-cvv-val" id="pg-card-cvv">•••</div>
                </div>
              </div>
              <div class="pg-card-net-back" id="pg-card-net-back"></div>
            </div>
          </div>
        </div>

        <!-- Card form -->
        <form id="pg-card-form" autocomplete="off" novalidate>
          <div class="pg-field-row">
            <div class="pg-field full">
              <label class="pg-label">Card Number</label>
              <div class="pg-input-wrap">
                <input id="f-cno" class="pg-input" inputmode="numeric" maxlength="19"
                  placeholder="0000  0000  0000  0000" autocomplete="cc-number">
                <span class="pg-net-inline" id="pg-net-inline"></span>
              </div>
              <div class="pg-hint-txt">Try: <code>4242 4242 4242 4242</code> (Visa) · fail with last 4 digits: 0002</div>
            </div>
          </div>
          <div class="pg-field-row">
            <div class="pg-field full">
              <label class="pg-label">Name on Card</label>
              <input id="f-cname" class="pg-input" placeholder="As printed on card" autocomplete="cc-name">
            </div>
          </div>
          <div class="pg-field-row">
            <div class="pg-field">
              <label class="pg-label">Expiry Date</label>
              <input id="f-cexp" class="pg-input" inputmode="numeric" maxlength="5"
                placeholder="MM / YY" autocomplete="cc-exp">
            </div>
            <div class="pg-field">
              <label class="pg-label">
                CVV
                <svg class="pg-cvv-help" viewBox="0 0 20 20" width="14" fill="none" stroke="#9ca3af" stroke-width="1.5" title="3 digits on back (4 for Amex)"><circle cx="10" cy="10" r="8"/><text x="8" y="15" font-size="11" fill="#9ca3af">?</text></svg>
              </label>
              <input id="f-ccvv" class="pg-input" inputmode="numeric" maxlength="4"
                placeholder="•••" type="password" autocomplete="cc-csc">
            </div>
          </div>
          <div class="pg-save-row">
            <label class="pg-checkbox-label">
              <input type="checkbox" id="save-card" checked>
              <span class="pg-checkbox-custom"></span>
              Securely save this card for faster checkout
            </label>
          </div>
          <div class="pg-err" id="card-err"></div>
          <button class="pg-pay-btn" type="submit">
            <svg viewBox="0 0 24 24" width="18" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
            Pay ${amtFmt} Securely
          </button>
        </form>
      </div>

      <!-- ── NET BANKING PANEL ── -->
      <div class="pg-panel hidden" id="panel-netbanking">
        <div class="pg-panel-title">Net Banking</div>
        <p class="pg-hint-txt">Select your bank and you will be redirected to your bank's secure login page.</p>
        <div class="pg-bank-grid">
          ${['SBI','HDFC','ICICI','Axis','Kotak','BOB','PNB','Canara','Yes Bank','IndusInd'].map(b =>
            `<button class="pg-bank-tile" data-bank="${b}">
              <div class="pg-bank-icon">${b[0]}</div>
              <span>${b}</span>
            </button>`).join('')}
        </div>
        <label class="pg-label" style="margin-top:14px">Or search your bank</label>
        <input id="f-bank-search" class="pg-input" placeholder="Type bank name…">
        <div class="pg-err" id="nb-err"></div>
      </div>

      <!-- ── WALLET PANEL ── -->
      <div class="pg-panel hidden" id="panel-wallet">
        <div class="pg-panel-title">Wanderly Wallet</div>
        <div class="pg-wallet-card">
          <div class="pg-wallet-shine"></div>
          <div class="pg-wallet-top">
            <div>
              <div class="pg-wallet-label">Available Balance</div>
              <div class="pg-wallet-bal" id="pg-wallet-bal">₹0</div>
            </div>
            <svg viewBox="0 0 24 24" width="38" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="1.5"><path d="M20 7H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z"/><circle cx="17" cy="13" r="2" fill="rgba(255,255,255,.5)" stroke="none"/></svg>
          </div>
          <div class="pg-wallet-after" id="pg-wallet-after"></div>
        </div>
        <div class="pg-wallet-desc">
          <svg viewBox="0 0 24 24" width="14" fill="none" stroke="#34d399" stroke-width="2"><path d="M9 12l2 2 4-4"/><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
          Instant payment · No OTP required · 100% secure
        </div>
        <div class="pg-err" id="wallet-err"></div>
        <button class="pg-pay-btn" id="wallet-pay-btn">
          <svg viewBox="0 0 24 24" width="18" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
          Pay ${amtFmt} from Wallet
        </button>
      </div>

    </div><!-- /pg-content -->
  </div><!-- /pg-body -->

  <!-- FOOTER -->
  <div class="pg-footer">
    <svg viewBox="0 0 24 24" width="12" fill="none" stroke="#9ca3af" stroke-width="1.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
    Payments are 100% secure. This is a demo — no real charge is made.
    <span class="pg-footer-badges">
      <span class="pg-badge">PCI DSS</span>
      <span class="pg-badge">3D Secure</span>
      <span class="pg-badge">SSL</span>
    </span>
  </div>

</div>`;

    /* ══════ onMount wires up all interactivity ══════ */
    function onMount(el, ctx) {
      const { amount, orderId, walletBalance, onSuccess } = ctx;

      /* ── sidebar nav ── */
      const methods  = $$('.pg-method', el);
      const panels   = { upi: $('#panel-upi',el), card: $('#panel-card',el), netbanking: $('#panel-netbanking',el), wallet: $('#panel-wallet',el) };

      function switchMethod(name) {
        methods.forEach(m => m.classList.toggle('on', m.dataset.method === name));
        Object.entries(panels).forEach(([k,p]) => p.classList.toggle('hidden', k !== name));
      }
      methods.forEach(m => m.addEventListener('click', () => switchMethod(m.dataset.method)));

      /* ── UPI sub-tabs ── */
      const utabs   = $$('.pg-utab', el);
      const upanels = { 'upi-id': $('#upi-id',el), 'upi-qr': $('#upi-qr',el), 'upi-apps': $('#upi-apps',el) };
      utabs.forEach(t => t.addEventListener('click', () => {
        utabs.forEach(x => x.classList.remove('active'));
        t.classList.add('active');
        Object.entries(upanels).forEach(([k,p]) => p.classList.toggle('hidden', k !== t.dataset.utab));
      }));

      /* ── Wallet sidebar balance ── */
      const bal = walletBalance || 0;
      const sideWallet = $('#sidebar-wallet-bal', el);
      if (sideWallet) sideWallet.textContent = inr(bal);
      $('#pg-wallet-bal', el).textContent = inr(bal);
      const walletAfterEl = $('#pg-wallet-after', el);
      const shortfall = amount - bal;
      if (shortfall > 0) {
        walletAfterEl.innerHTML = `<span class="pg-wallet-err">Insufficient balance — need ${inr(shortfall)} more</span>`;
        $('#wallet-pay-btn', el).disabled = true;
      } else {
        walletAfterEl.textContent = `Balance after payment: ${inr(bal - amount)}`;
      }

      /* ══ UPI ID VERIFY ══ */
      let verifiedVpa = null, collectRef = null;
      const vpaInput  = $('#f-vpa', el);
      const vpaMsg    = $('#vpa-msg', el);
      const vpaIcon   = $('#vpa-status-icon', el);
      const upiPayBtn = $('#upi-id-pay-btn', el);

      $('#vpa-verify-btn', el).addEventListener('click', async () => {
        const vpa = vpaInput.value.trim();
        vpaMsg.textContent = '';
        vpaIcon.className = 'pg-vpa-status spinning';
        vpaIcon.innerHTML = `<svg class="pg-spin" viewBox="0 0 24 24" width="18" fill="none" stroke="#6b7280" stroke-width="2"><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4"/></svg>`;
        verifiedVpa = null; collectRef = null; upiPayBtn.disabled = true;

        try {
          const r = await fetch('/api/pay/upi-intent', {
            method:'POST', headers:{'Content-Type':'application/json'},
            body: JSON.stringify({ vpa, order_id: orderId }),
          });
          const d = await r.json();
          if (d.status === 'invalid_vpa') {
            vpaIcon.className = 'pg-vpa-status bad';
            vpaIcon.innerHTML = `<svg viewBox="0 0 24 24" width="18" fill="none" stroke="#ef4444" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6M9 9l6 6"/></svg>`;
            vpaMsg.className = 'pg-vpa-msg bad';
            vpaMsg.textContent = d.message;
          } else {
            vpaIcon.className = 'pg-vpa-status ok';
            vpaIcon.innerHTML = `<svg viewBox="0 0 24 24" width="18" fill="none" stroke="#22c55e" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><path d="M8 12l3 3 5-5"/></svg>`;
            vpaMsg.className = 'pg-vpa-msg ok';
            vpaMsg.textContent = `✓ ${vpa} verified`;
            verifiedVpa = vpa; collectRef = d.collect_ref;
            upiPayBtn.disabled = false;
          }
        } catch {
          vpaIcon.className = 'pg-vpa-status bad';
          vpaMsg.className = 'pg-vpa-msg bad';
          vpaMsg.textContent = 'Could not verify. Try again.';
        }
      });

      upiPayBtn.addEventListener('click', async () => {
        if (!collectRef) return;
        showUpiPending(el, verifiedVpa, amtFmt);
        await upiPollLoop(el, collectRef, orderId, onSuccess);
      });

      /* ══ QR timer ══ */
      let qrSecs = 300;
      const qrSecsEl = $('#qr-secs', el);
      const qrTimer = setInterval(() => {
        qrSecs--;
        if (qrSecsEl) qrSecsEl.textContent = qrSecs;
        if (qrSecs <= 0) clearInterval(qrTimer);
      }, 1000);

      $('#qr-done-btn', el).addEventListener('click', async () => {
        clearInterval(qrTimer);
        const ref = 'qr-' + Date.now();
        showPayProcessing(el, 'Verifying payment…');
        const d = await fetchAPI('/api/pay/upi-poll', { collect_ref: ref, force_success: true });
        if (d?.status === 'captured') showSuccess(el, d, onSuccess, amtFmt);
        else { showPayProcessing(el, ''); showError(el, 'Payment not received. Try again.'); }
      });

      /* ══ APP BUTTONS ══ */
      $$('.pg-app-tile', el).forEach(btn => {
        btn.addEventListener('click', async () => {
          const appName = btn.dataset.app;
          showAppRedirect(el, appName, amtFmt);
          await wait(3200);
          const ref = 'app-' + Date.now();
          const d = await fetchAPI('/api/pay/upi-poll', { collect_ref: ref, force_success: true });
          if (d?.status === 'captured') showSuccess(el, d, onSuccess, amtFmt);
          else showError(el, 'Payment not confirmed. Try UPI ID.');
        });
      });

      /* ══ CARD PANEL ══ */
      const flipEl  = $('#pg-card-flip', el);
      const fCno    = $('#f-cno', el);
      const fCname  = $('#f-cname', el);
      const fCexp   = $('#f-cexp', el);
      const fCcvv   = $('#f-ccvv', el);

      fCno.addEventListener('input', () => {
        fCno.value = fmtCard(fCno.value);
        const net  = detectNet(fCno.value);
        const disp = (fCno.value || '').padEnd(19,'•').slice(0,19)
          .replace(/(.{4})/g,(_,g)=>g+' ').trim();
        $('#pg-card-num',  el).innerHTML  = disp.replace(/•/g,'<span class="pg-dot">•</span>');
        $('#pg-card-net',  el).innerHTML  = net.logo;
        $('#pg-card-net-back',el).innerHTML = net.logo;
        $('#pg-net-inline',el).innerHTML  = net.logo;
        const front = el.querySelector('.pg-card-front');
        if (front) front.style.setProperty('--card-color', net.color || '#1e2a4a');
        if (front) front.style.setProperty('--card-accent', net.accent || '#ffb547');
      });
      fCname.addEventListener('input', () => {
        $('#pg-card-name',el).textContent = (fCname.value.trim().toUpperCase() || 'YOUR NAME').slice(0,22);
      });
      fCexp.addEventListener('input', () => {
        fCexp.value = fmtExpiry(fCexp.value);
        const [mm='MM',yy='YY'] = fCexp.value.split('/');
        $('#pg-card-exp',el).textContent = `${mm}/${yy}`;
      });
      fCcvv.addEventListener('focus', () => flipEl.classList.add('flipped'));
      fCcvv.addEventListener('blur',  () => flipEl.classList.remove('flipped'));
      fCcvv.addEventListener('input', () => {
        $('#pg-card-cvv',el).textContent = fCcvv.value ? '•'.repeat(fCcvv.value.length) : '•••';
      });

      $('#pg-card-form', el).addEventListener('submit', async e => {
        e.preventDefault();
        const errEl = $('#card-err', el);
        errEl.textContent = '';
        const no   = fCno.value.replace(/\s/g,'');
        const name = fCname.value.trim();
        const exp  = fCexp.value;
        const cvv  = fCcvv.value;
        if (no.length < 16)                    { errEl.textContent = 'Enter a valid 16-digit card number.'; return; }
        if (!luhn(no))                         { errEl.textContent = 'Invalid card number. Please check and retry.'; return; }
        if (!name)                             { errEl.textContent = 'Enter the name on your card.'; return; }
        if (!exp.match(/^\d{2}\/\d{2}$/))     { errEl.textContent = 'Enter expiry as MM/YY.'; return; }
        if (cvv.length < 3)                    { errEl.textContent = 'Enter CVV (3–4 digits on back of card).'; return; }

        showPayProcessing(el, 'Validating card details…');
        const d = await fetchAPI('/api/pay/verify-card', { card_number:no, expiry:exp, cvv });
        if (!d) return;
        if (d.status === 'declined') { showFailure(el, d.message); return; }
        showOTPScreen(el, d, orderId, onSuccess, amtFmt);
      });

      /* ══ NET BANKING ══ */
      $$('.pg-bank-tile', el).forEach(b => {
        b.addEventListener('click', async () => {
          const bank = b.dataset.bank;
          showBankRedirect(el, bank, amtFmt);
          await wait(3500);
          const ref = 'nb-' + Date.now();
          const d = await fetchAPI('/api/pay/wallet', { amount, order_id: orderId }); // reuse wallet endpoint
          if (d?.status === 'captured') showSuccess(el, { ...d, method:'netbanking' }, onSuccess, amtFmt);
          else showError(el, 'Bank redirect failed. Try again.');
        });
      });

      /* ══ WALLET ══ */
      $('#wallet-pay-btn', el).addEventListener('click', async () => {
        showPayProcessing(el, 'Processing wallet payment…');
        const d = await fetchAPI('/api/pay/wallet', { amount, order_id: orderId });
        if (d?.status === 'captured') showSuccess(el, d, onSuccess, amtFmt);
        else showError(el, 'Wallet payment failed. Try again.');
      });
    }

    return { html, onMount };
  }

  /* ═══════════════════════════════
      Internal UI state renderers
     ═══════════════════════════════ */

  async function fetchAPI(url, body) {
    try {
      const r = await fetch(url, {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify(body),
      });
      return await r.json();
    } catch { return null; }
  }

  /* ── UPI pending — phone animation ── */
  function showUpiPending(el, vpa, amtFmt) {
    const content = $('#pg-content', el);
    content.innerHTML = `
<div class="pg-anim-screen">
  <div class="pg-upi-pending-anim">
    <div class="pg-upi-phone-wrap left">
      <div class="pg-upi-phone-body">
        <div class="pg-upi-screen">📲</div>
      </div>
      <div class="pg-upi-phone-label">Your Phone</div>
    </div>
    <div class="pg-upi-signal-wrap">
      <div class="pg-upi-signal"><span></span><span></span><span></span></div>
      <div class="pg-upi-signal-label">UPI Request</div>
    </div>
    <div class="pg-upi-phone-wrap right">
      <div class="pg-upi-phone-body">
        <div class="pg-upi-screen">🏦</div>
      </div>
      <div class="pg-upi-phone-label">Bank</div>
    </div>
  </div>
  <h3 class="pg-anim-title">Waiting for your approval</h3>
  <p class="pg-anim-sub">A payment request of <strong>${amtFmt}</strong> has been sent to<br><strong>${esc(vpa || 'your UPI app')}</strong>.</p>
  <p class="pg-anim-sub muted">Open your UPI app and approve the request.</p>
  <div class="pg-pulse-dots"><span></span><span></span><span></span></div>
</div>`;
  }

  /* ── App redirect screen ── */
  function showAppRedirect(el, appName, amtFmt) {
    const content = $('#pg-content', el);
    const icons = { 'PhonePe':'🟣','Google Pay':'🔵','Paytm':'🟡','BHIM':'🔶','Amazon Pay':'💛','WhatsApp':'💚' };
    content.innerHTML = `
<div class="pg-anim-screen">
  <div class="pg-app-redirect-anim">
    <div class="pg-app-redirect-icon">${icons[appName]||'📱'}</div>
    <div class="pg-app-redirect-arrow">
      <div class="pg-arr-line"></div>
      <div class="pg-arr-head">›</div>
    </div>
    <div class="pg-app-redirect-icon">✅</div>
  </div>
  <h3 class="pg-anim-title">Redirecting to ${esc(appName)}…</h3>
  <p class="pg-anim-sub">Complete the payment of <strong>${amtFmt}</strong> in the app.<br>This window will update automatically.</p>
  <div class="pg-pulse-dots"><span></span><span></span><span></span></div>
</div>`;
  }

  /* ── Bank redirect screen ── */
  function showBankRedirect(el, bank, amtFmt) {
    const content = $('#pg-content', el);
    content.innerHTML = `
<div class="pg-anim-screen">
  <div class="pg-bank-redirect-anim">
    <div class="pg-bank-redirect-icon">${bank[0]}</div>
    <div class="pg-redirect-progress">
      <div class="pg-redirect-bar"></div>
    </div>
  </div>
  <h3 class="pg-anim-title">Redirecting to ${esc(bank)} Net Banking</h3>
  <p class="pg-anim-sub">You are being securely redirected to <strong>${esc(bank)}</strong> to complete payment of <strong>${amtFmt}</strong>.</p>
  <p class="pg-anim-sub muted">🔒 Do not press Back or Refresh</p>
</div>`;
  }

  /* ── generic processing ── */
  function showPayProcessing(el, msg) {
    const content = $('#pg-content', el);
    if (!msg) return;
    content.innerHTML = `
<div class="pg-anim-screen">
  <div class="pg-processing-ring">
    <svg viewBox="0 0 80 80" width="80">
      <circle cx="40" cy="40" r="34" fill="none" stroke="rgba(0,186,242,.15)" stroke-width="6"/>
      <circle cx="40" cy="40" r="34" fill="none" stroke="#00baf2" stroke-width="6"
        stroke-linecap="round" stroke-dasharray="60 155" class="pg-spin-circle"/>
    </svg>
    <div class="pg-processing-icon">🔐</div>
  </div>
  <h3 class="pg-anim-title">${esc(msg)}</h3>
  <p class="pg-anim-sub muted">Please wait. Do not close this window.</p>
  <div class="pg-linear-progress"><div class="pg-linear-fill"></div></div>
</div>`;
  }

  /* ── OTP screen ── */
  function showOTPScreen(el, cardData, orderId, onSuccess, amtFmt) {
    const content = $('#pg-content', el);
    const net = cardData.network || 'Card';
    const masked = cardData.masked || '****-****-****-****';
    content.innerHTML = `
<div class="pg-otp-screen">
  <div class="pg-otp-bank-bar">
    <div class="pg-otp-bank-icon">🏦</div>
    <div>
      <div class="pg-otp-bank-name">3D Secure Authentication</div>
      <div class="pg-otp-bank-card">${esc(net)} · ${esc(masked)}</div>
    </div>
    <div class="pg-otp-lock">🔐</div>
  </div>
  <div class="pg-otp-body">
    <div class="pg-otp-phone-anim">
      <div class="pg-otp-phone">📱</div>
      <div class="pg-otp-sms-pop">OTP: ••••••</div>
    </div>
    <h3 class="pg-otp-title">Enter OTP sent to your mobile</h3>
    <p class="pg-otp-sub">A 6-digit OTP has been sent to the number registered with your bank.<br>
      <small style="color:#9ca3af">Demo: type any 6 digits to succeed. Use <strong>000000</strong> to test failure.</small></p>
    <div class="pg-otp-boxes" id="pg-otp-boxes">
      ${Array(6).fill('<input class="pg-otp-box" maxlength="1" inputmode="numeric" type="tel">').join('')}
    </div>
    <div class="pg-otp-timer-row">
      <span>OTP expires in <strong id="pg-otp-secs">120</strong>s</span>
      <button class="pg-otp-resend" id="pg-otp-resend">Resend OTP</button>
    </div>
    <div class="pg-err" id="otp-err"></div>
    <button class="pg-pay-btn" id="pg-otp-submit">
      <svg viewBox="0 0 24 24" width="18" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M9 12l2 2 4-4"/><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
      Verify & Pay ${amtFmt}
    </button>
  </div>
</div>`;

    const boxes = $$('.pg-otp-box', el);
    boxes.forEach((b, i) => {
      b.addEventListener('input', () => {
        b.value = b.value.replace(/\D/g,'').slice(0,1);
        if (b.value && i < boxes.length-1) boxes[i+1].focus();
        /* animate fill */
        b.classList.toggle('filled', !!b.value);
      });
      b.addEventListener('keydown', e => {
        if (e.key === 'Backspace' && !b.value && i > 0) boxes[i-1].focus();
      });
      b.addEventListener('paste', e => {
        const text = (e.clipboardData || window.clipboardData).getData('text').replace(/\D/g,'').slice(0,6);
        boxes.forEach((bx,j) => { bx.value = text[j]||''; bx.classList.toggle('filled', !!bx.value); });
        if (text.length > 0) boxes[Math.min(text.length,5)].focus();
        e.preventDefault();
      });
    });
    boxes[0].focus();

    /* countdown */
    let secs = 120;
    const tick = setInterval(() => {
      secs--;
      const el2 = document.getElementById('pg-otp-secs');
      if (el2) el2.textContent = secs;
      if (secs <= 0) {
        clearInterval(tick);
        const e = document.getElementById('otp-err');
        if (e) e.textContent = 'OTP expired. Click Resend.';
      }
    }, 1000);

    document.getElementById('pg-otp-resend')?.addEventListener('click', () => {
      secs = 120;
      const el2 = document.getElementById('pg-otp-secs');
      if (el2) el2.textContent = 120;
      boxes.forEach(b => { b.value = ''; b.classList.remove('filled'); });
      boxes[0].focus();
      const e = document.getElementById('otp-err');
      if (e) e.textContent = '';
    });

    document.getElementById('pg-otp-submit')?.addEventListener('click', async () => {
      clearInterval(tick);
      const otp = boxes.map(b => b.value).join('');
      const errEl = document.getElementById('otp-err');
      if (errEl) errEl.textContent = '';
      if (otp.length < 6) { if (errEl) errEl.textContent = 'Enter all 6 digits.'; return; }
      showPayProcessing(el, 'Verifying OTP…');
      const d = await fetchAPI('/api/pay/verify-otp', { otp, otp_ref: cardData.otp_ref, order_id: orderId });
      if (d?.status === 'captured') showSuccess(el, d, onSuccess, amtFmt);
      else {
        showOTPScreen(el, cardData, orderId, onSuccess, amtFmt);
        const e2 = document.getElementById('otp-err');
        if (e2) e2.textContent = d?.message || 'OTP incorrect. Try again.';
      }
    });
  }

  /* ── UPI polling ── */
  async function upiPollLoop(el, collectRef, orderId, onSuccess, amtFmt) {
    for (let i = 0; i < 8; i++) {
      await wait(2000);
      const d = await fetchAPI('/api/pay/upi-poll', { collect_ref: collectRef });
      if (d?.status === 'captured') { showSuccess(el, d, onSuccess); return; }
    }
    showFailure(el, 'UPI request timed out. Please try again.');
  }

  /* ── Success screen ── */
  function showSuccess(el, payData, onSuccess, amtFmt) {
    const content = $('#pg-content', el) || el;
    const pid = payData?.payment_id || 'PAY-DEMO';
    const method = payData?.method || 'payment';
    content.innerHTML = `
<div class="pg-result-screen success">
  <div class="pg-success-anim">
    <div class="pg-success-ring"></div>
    <svg class="pg-success-check" viewBox="0 0 60 60" width="60">
      <circle cx="30" cy="30" r="28" fill="#dcfce7" stroke="#22c55e" stroke-width="2"/>
      <path d="M18 32l8 8 16-18" stroke="#16a34a" stroke-width="3.5" fill="none"
        stroke-linecap="round" stroke-linejoin="round"
        stroke-dasharray="45" stroke-dashoffset="45"
        style="animation: pgDrawCheck .5s .15s ease forwards"/>
    </svg>
  </div>
  <div class="pg-success-label">Payment Successful!</div>
  <div class="pg-success-amt">${amtFmt || ''}</div>
  <div class="pg-success-pid">Transaction ID: <code>${esc(pid)}</code></div>
  <div class="pg-success-method">Paid via ${esc(method)}</div>
  <div class="pg-success-note">Your booking is confirmed. Receipt has been generated.</div>
  <button class="pg-pay-btn" id="pg-success-btn">View Booking</button>
</div>`;
    if (onSuccess) setTimeout(() => onSuccess(payData), 300);
    document.getElementById('pg-success-btn')?.addEventListener('click', () => {
      document.querySelectorAll('.modal-backdrop').forEach(n => n.remove());
    });
  }

  /* ── Failure screen ── */
  function showFailure(el, msg) {
    const content = $('#pg-content', el) || el;
    content.innerHTML = `
<div class="pg-result-screen failed">
  <div class="pg-fail-anim">
    <svg viewBox="0 0 60 60" width="60">
      <circle cx="30" cy="30" r="28" fill="#fee2e2" stroke="#ef4444" stroke-width="2"/>
      <path d="M20 20l20 20M40 20l-20 20" stroke="#dc2626" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    </svg>
  </div>
  <div class="pg-fail-label">Payment Failed</div>
  <div class="pg-fail-msg">${esc(msg || 'Payment could not be processed.')}</div>
  <button class="pg-pay-btn retry" id="pg-fail-btn">Try Again</button>
</div>`;
    document.getElementById('pg-fail-btn')?.addEventListener('click', () => {
      document.querySelectorAll('.modal-backdrop').forEach(n => n.remove());
    });
  }

  /* ── generic error helper ── */
  function showError(el, msg) {
    showFailure(el, msg);
  }

  return { buildPaySheet };
})();
