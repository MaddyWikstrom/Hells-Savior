/* Turns Shopify's white-background mockups into cutouts in the browser.
   Only white that touches the image border is removed (flood fill), so white prints on the garment survive. */
(function () {
  var done = new WeakSet();   /* WeakSet supports delete, used when a product image's src is swapped */
  var cache = {};             /* source URL -> keyed blob URL, so revisiting an image is instant and paint-free */
  function key(img) {
    if (done.has(img) || !img.src) return; done.add(img);
    var src = img.src;
    if (src.indexOf('blob:') !== 0 && !img.dataset.original) img.dataset.original = src;   /* keep the untouched full-size file for the zoom view */
    if (cache[src]) { img.src = cache[src]; img.classList.add('cutout-ready'); return; }
    var pic = new Image(); pic.crossOrigin = 'anonymous';
    pic.onload = function () {
      try {
        var max = 900, sc = Math.min(1, max / Math.max(pic.naturalWidth, pic.naturalHeight));
        var w = Math.round(pic.naturalWidth * sc), h = Math.round(pic.naturalHeight * sc);
        var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(pic, 0, 0, w, h); var id = g.getImageData(0, 0, w, h), d = id.data, n = w * h;
        var light = new Uint8Array(n);           /* 1 = near-white and unsaturated */
        for (var i = 0; i < n; i++) { var r = d[i * 4], gg = d[i * 4 + 1], b = d[i * 4 + 2]; var mn = Math.min(r, gg, b), mx = Math.max(r, gg, b); if (mn > 196 && mx - mn < 28) light[i] = 1; }
        var bg = new Uint8Array(n), stack = [];  /* flood from the border through light pixels */
        for (var x = 0; x < w; x++) { stack.push(x, (h - 1) * w + x); } for (var y = 0; y < h; y++) { stack.push(y * w, y * w + w - 1); }
        while (stack.length) { var p = stack.pop(); if (bg[p] || !light[p]) continue; bg[p] = 1; var px = p % w;
          if (px > 0) stack.push(p - 1); if (px < w - 1) stack.push(p + 1); if (p >= w) stack.push(p - w); if (p < n - w) stack.push(p + w); }
        for (var k = 0; k < n; k++) { if (!bg[k]) continue; var mn2 = Math.min(d[k * 4], d[k * 4 + 1], d[k * 4 + 2]);
          var a = (248 - mn2) / (248 - 196); a = a < 0 ? 0 : a > 1 ? 1 : a; d[k * 4 + 3] = Math.round(255 * a * a); }   /* soft edge: lighter = more transparent */
        g.putImageData(id, 0, 0);
        c.toBlob(function (blob) { if (!blob) { img.classList.add('cutout-ready'); return; } img.onload = null; var u = URL.createObjectURL(blob); cache[src] = u; img.src = u; img.classList.add('cutout-ready'); }, 'image/png');
      } catch (e) { img.classList.add('cutout-ready'); }   /* any failure: show the original */
    };
    pic.onerror = function () { img.classList.add('cutout-ready'); };
    pic.src = src + (src.indexOf('?') > -1 ? '&' : '?') + 'cors=1';
  }
  var SEL = '.product-image img, .merch-preview-image img, .pd-img-main img, .pd-thumb img, .pd-carousel-slide img, .pd-carousel-thumb img';
  function scan(root) { (root.querySelectorAll ? root.querySelectorAll(SEL) : []).forEach(key); }
  /* product page: the main image's src gets swapped when a thumbnail is clicked, so re-key it whenever it points back at Shopify */
  var pdg = document.getElementById('pd-gallery');
  if (pdg) {
    scan(pdg);
    new MutationObserver(function (muts) { muts.forEach(function (m) {
      if (m.type === 'attributes' && m.target.tagName === 'IMG' && m.target.src.indexOf('blob:') !== 0) { done.delete(m.target); m.target.classList.remove('cutout-ready'); key(m.target); }
      m.addedNodes && m.addedNodes.forEach(function (nd) { if (nd.nodeType === 1) scan(nd); });
    }); }).observe(pdg, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
  }
  ['shop-products', 'merch-scroll-track', 'related-grid'].forEach(function (id) {
    var grid = document.getElementById(id); if (!grid) return;
    scan(grid);
    new MutationObserver(function (muts) { muts.forEach(function (m) { m.addedNodes.forEach(function (nd) { if (nd.nodeType === 1) scan(nd); }); }); }).observe(grid, { childList: true, subtree: true });
  });
  if (/[?&]bg=thorns\b/.test(location.search)) document.body.classList.add('bg-thorns');   /* preview the backup background */
})();
