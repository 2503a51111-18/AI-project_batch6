/* Wanderly map field kit. Load after Leaflet and before app.js. No network calls. */
(function () {
  'use strict';
  const enhanced = new WeakMap();
  let expanded = null;
  function enhance(map) {
    const L = window.L;
    if (!L || !map || typeof map.getContainer !== 'function') return null;
    if (enhanced.has(map)) return enhanced.get(map);
    const container = map.getContainer();
    const initialLabel = container.getAttribute('aria-label');
    container.classList.add('wm-map');
    if (!initialLabel) container.setAttribute('aria-label', 'Interactive travel map');
    const tiles = new Map(), domListeners = [], frames = new Set();
    let disposed = false, scheduled = false, timer = null, failed = false, slow = false;
    let placeholder = null, scrollStyle = '', previousFocus = null;
    const reduced = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const later = (fn) => { const id = requestAnimationFrame(() => { frames.delete(id); if (!disposed) fn(); }); frames.add(id); };
    function listen(el, type, fn) { el.addEventListener(type, fn); domListeners.push(() => el.removeEventListener(type, fn)); }
    function control(position, className) {
      const c = L.control({ position });
      c.onAdd = () => { const el = L.DomUtil.create('div', className); L.DomEvent.disableClickPropagation(el); L.DomEvent.disableScrollPropagation(el); return el; };
      c.addTo(map); return c;
    }
    const kit = control('topleft', 'wm-kit leaflet-bar');
    function button(label, icon, action) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'wm-button';
      b.title = label; b.setAttribute('aria-label', label);
      const glyph = document.createElement('span'); glyph.className = 'wm-glyph'; glyph.textContent = icon; glyph.setAttribute('aria-hidden', 'true');
      const text = document.createElement('span'); text.textContent = label; text.className = 'wm-button-label';
      b.append(glyph, text); kit.getContainer().append(b); listen(b, 'click', action); return b;
    }
    const fit = button('Fit itinerary', '⌖', () => {
      const bounds = itineraryBounds();
      if (bounds.isValid()) map.fitBounds(bounds, { padding: [44, 44], maxZoom: 10, animate: !reduced() });
    });
    const full = button('Expand map', '⛶', () => setExpanded(!placeholder));
    full.setAttribute('aria-pressed', 'false');
    const note = control('bottomleft', 'wm-fieldnote');
    const brand = document.createElement('div'); brand.className = 'wm-brand';
    brand.innerHTML = '<span aria-hidden="true" class="wm-compass">N ↑</span><span>Wanderly <em>field notes</em></span>';
    const legend = document.createElement('div'); legend.className = 'wm-legend';
    const status = document.createElement('div'); status.className = 'wm-status'; status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite'); status.setAttribute('aria-atomic', 'true');
    note.getContainer().append(brand, legend, status);
    function itineraryBounds() {
      const b = L.latLngBounds([]);
      map.eachLayer(layer => {
        // Exclude the destination's decorative radius circle and all raster bounds.
        if (layer instanceof L.Polyline && !(layer instanceof L.Polygon)) { const x = layer.getBounds(); if (x.isValid()) b.extend(x); }
        else if (layer instanceof L.Marker || (layer instanceof L.CircleMarker && !(layer instanceof L.Circle))) b.extend(layer.getLatLng());
      }); return b;
    }
    function renderStatus() {
      const loading = [...tiles.keys()].some(t => map.hasLayer(t) && t.isLoading());
      let message = failed ? 'Some tiles unavailable · try another map layer' : slow ? 'Map taking longer · check your connection' : loading ? 'Loading map tiles…' : '';
      status.textContent = message; status.hidden = !message;
      status.dataset.state = failed || slow ? 'error' : 'loading';
      container.setAttribute('aria-busy', String(loading));
      if (!loading && timer) { clearTimeout(timer); timer = null; }
      if (loading && !timer && !slow) timer = setTimeout(() => { timer = null; slow = true; renderStatus(); }, 12000);
    }
    function refresh() {
      scheduled = false;
      let road = false, air = false, connection = false, points = 0;
      map.eachLayer(layer => {
        if (layer instanceof L.Polyline && !(layer instanceof L.Polygon)) {
          const path = layer.getElement && layer.getElement();
          if (path) {
            path.classList.add('wm-route');
            if (path.classList.contains('route-road')) road = true;
            else if (path.classList.contains('route-air')) air = true;
            else { connection = true; path.classList.add('wm-connection'); }
          } else connection = true;
        } else if (layer instanceof L.Marker || (layer instanceof L.CircleMarker && !(layer instanceof L.Circle))) points++;
      });
      const labels = [];
      if (road) labels.push('<span><i class="wm-key-road"></i>Road route</span>');
      if (air) labels.push('<span><i class="wm-key-air"></i>Flight arc · not a road</span>');
      if (connection) labels.push('<span><i class="wm-key-link"></i>Stop connection · not directions</span>');
      if (!labels.length) labels.push('<span><i class="wm-key-point"></i>' + (points ? 'Booked destinations' : 'Your travel canvas') + '</span>');
      legend.innerHTML = labels.join('');
      fit.disabled = !itineraryBounds().isValid();
      renderStatus();
    }
    function schedule() { if (!scheduled && !disposed) { scheduled = true; later(refresh); } }
    function watch(layer) {
      if (!(layer instanceof L.TileLayer) || tiles.has(layer)) return;
      const loading = () => { slow = false; renderStatus(); };
      const error = () => { failed = true; renderStatus(); };
      const load = () => renderStatus();
      layer.on('loading', loading).on('tileerror', error).on('load', load);
      tiles.set(layer, () => layer.off('loading', loading).off('tileerror', error).off('load', load));
    }
    function added(e) { watch(e.layer); schedule(); }
    function removed(e) { const off = tiles.get(e.layer); if (off) { off(); tiles.delete(e.layer); } schedule(); }
    function baseChanged() { failed = false; slow = false; if (timer) clearTimeout(timer); timer = null; schedule(); }
    function setExpanded(on) {
      if (on && !placeholder) {
        if (expanded) expanded.collapse();
        previousFocus = document.activeElement;
        placeholder = document.createElement('div'); placeholder.style.height = container.getBoundingClientRect().height + 'px';
        container.parentNode.insertBefore(placeholder, container);
        document.body.append(container); scrollStyle = document.body.style.overflow; document.body.style.overflow = 'hidden';
        container.classList.add('wm-expanded'); expanded = api;
      } else if (!on && placeholder) {
        placeholder.replaceWith(container); placeholder = null;
        container.classList.remove('wm-expanded'); document.body.style.overflow = scrollStyle;
        if (expanded === api) expanded = null;
        if (previousFocus && previousFocus.isConnected) previousFocus.focus({ preventScroll: true });
      }
      full.setAttribute('aria-pressed', String(!!placeholder));
      full.setAttribute('aria-label', placeholder ? 'Close expanded map' : 'Expand map');
      full.title = placeholder ? 'Close expanded map (Escape)' : 'Expand map';
      full.querySelector('.wm-button-label').textContent = placeholder ? 'Close map' : 'Expand map';
      later(() => map.invalidateSize({ animate: false }));
      if (placeholder) full.focus({ preventScroll: true });
    }
    function keyboard(e) {
      if (!placeholder) return;
      if (e.key === 'Escape') { e.preventDefault(); setExpanded(false); }
      if (e.key === 'Tab') {
        const focusable = [container, ...container.querySelectorAll('a[href],button:not(:disabled),input,[tabindex="0"]')].filter(el => el.getClientRects().length);
        const i = focusable.indexOf(document.activeElement);
        if (i < 0 || (!e.shiftKey && i === focusable.length - 1) || (e.shiftKey && i === 0)) { e.preventDefault(); (e.shiftKey ? focusable[focusable.length - 1] : focusable[0]).focus(); }
      }
    }
    listen(document, 'keydown', keyboard);
    const observer = window.ResizeObserver ? new ResizeObserver(() => later(() => map.invalidateSize({ animate: false }))) : null;
    if (observer) observer.observe(container);
    const api = { collapse: () => setExpanded(false) };
    enhanced.set(map, api);
    map.eachLayer(watch);
    map.on('layeradd', added).on('layerremove', removed).on('baselayerchange', baseChanged).on('zoomend', schedule);
    map.once('unload', () => {
      disposed = true;
      if (placeholder) setExpanded(false);
      if (timer) clearTimeout(timer);
      frames.forEach(cancelAnimationFrame); frames.clear();
      if (observer) observer.disconnect();
      tiles.forEach(off => off()); tiles.clear(); domListeners.forEach(off => off());
      map.off('layeradd', added).off('layerremove', removed).off('baselayerchange', baseChanged).off('zoomend', schedule);
      kit.remove(); note.remove(); enhanced.delete(map);
      container.classList.remove('wm-map'); container.removeAttribute('aria-busy');
      if (!initialLabel) container.removeAttribute('aria-label');
    });
    schedule(); return api;
  }
  window.WanderlyMaps = Object.assign(window.WanderlyMaps || {}, { enhance });
})();
