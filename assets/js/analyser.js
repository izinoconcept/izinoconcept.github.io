/* I.ZINO CONCEPT AI Stock Trading Analyser – runs entirely in the visitor's browser (no uploads to any server). */
(function () {
  var $ = function (s) { return document.querySelector(s); };
  var PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
  var PDFW = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  var TESS = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var fmt = function (n) { return isFinite(n) ? Math.round(n).toLocaleString('en-US') : '–'; };
  var num = function (s) {
    s = String(s).trim().replace(/,/g, '');
    var m = s.match(/^(-?\d*\.?\d+)\s*([KMB])?$/i); if (!m) return NaN;
    var u = (m[2] || '').toUpperCase();
    return parseFloat(m[1]) * (u === 'K' ? 1e3 : u === 'M' ? 1e6 : u === 'B' ? 1e9 : 1);
  };
  var today = function () { return new Date().toLocaleDateString('en-CA'); };
  var loaded = {};
  function load(src) {
    return loaded[src] || (loaded[src] = new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = src; s.onload = res;
      s.onerror = function () { delete loaded[src]; rej(new Error('Could not load a reading library – check your internet connection.')); };
      document.head.appendChild(s);
    }));
  }

  /* ---------- reading files: PDF text, OCR for screenshots / scanned PDFs / video frames ---------- */
  var worker;
  async function ocr(canvas) {
    if (!worker) {
      await load(TESS);
      worker = await Tesseract.createWorker('eng');
      await worker.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '1' });
    }
    return (await worker.recognize(canvas)).data.text;
  }
  function toCanvas(src, w, h) {
    var sc = w < 1400 ? 2 : 1, c = document.createElement('canvas');
    c.width = w * sc; c.height = h * sc;
    var x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height);
    return c;
  }
  function loadImg(url) {
    return new Promise(function (res, rej) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = function () { rej(new Error('Could not open image')); }; i.src = url; });
  }
  async function readPdf(file, say) {
    await load(PDFJS); pdfjsLib.GlobalWorkerOptions.workerSrc = PDFW;
    var pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise, out = [];
    for (var p = 1; p <= Math.min(pdf.numPages, 40); p++) {
      say(file.name + ': page ' + p + '/' + Math.min(pdf.numPages, 40));
      var page = await pdf.getPage(p), tc = await page.getTextContent(), rows = {};
      tc.items.forEach(function (i) { var y = Math.round(i.transform[5] / 3); (rows[y] = rows[y] || []).push(i); });
      var text = Object.keys(rows).sort(function (a, b) { return b - a; }).map(function (y) {
        return rows[y].sort(function (a, b) { return a.transform[4] - b.transform[4]; }).map(function (i) { return i.str; }).join(' ');
      }).join('\n');
      if (text.replace(/\s/g, '').length < 40) { /* scanned page → OCR */
        var vp = page.getViewport({ scale: 2 }), c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height;
        await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise; text = await ocr(c);
      }
      out.push('=== ' + file.name + ' p' + p + ' ===\n' + text);
    }
    return out;
  }
  async function readVideo(file, say, frames) {
    var url = URL.createObjectURL(file), v = document.createElement('video'); v.muted = true; v.preload = 'auto'; v.src = url;
    await new Promise(function (r, j) { v.onloadedmetadata = r; v.onerror = function () { j(new Error('This video format cannot be opened by your browser (try MP4).')); }; });
    var out = [], n = Math.max(1, frames), d = v.duration || 1;
    for (var k = 0; k < n; k++) {
      say(file.name + ': frame ' + (k + 1) + '/' + n);
      v.currentTime = Math.min(d - 0.05, (d * (k + 0.5)) / n);
      await new Promise(function (r) { v.onseeked = r; });
      out.push('=== ' + file.name + ' frame' + (k + 1) + ' ===\n' + (await ocr(toCanvas(v, v.videoWidth, v.videoHeight))));
    }
    URL.revokeObjectURL(url); return out;
  }
  async function readFile(file, say, frames) {
    var n = file.name.toLowerCase(), t = file.type;
    if (t.indexOf('text') === 0 || /\.(txt|csv|md)$/.test(n)) return ['=== ' + file.name + ' ===\n' + await file.text()];
    if (t === 'application/pdf' || /\.pdf$/.test(n)) return readPdf(file, say);
    if (t.indexOf('image') === 0) {
      say(file.name + ': reading image…'); var url = URL.createObjectURL(file), i = await loadImg(url);
      var txt = await ocr(toCanvas(i, i.width, i.height)); URL.revokeObjectURL(url); return ['=== ' + file.name + ' ===\n' + txt];
    }
    if (t.indexOf('video') === 0 || /\.(mp4|mov|webm|m4v)$/.test(n)) return readVideo(file, say, frames);
    throw new Error(file.name + ': this file type is not supported. Use PDF, image, video, TXT or CSV.');
  }

  /* ---------- upload boxes ---------- */
  var SECS = [
    { k: 'research', n: '1', t: 'investing.com “PRO Research” documents', d: 'Upload the PRO Research PDF, screenshots or a screen recording. The analyser reads the text and scores the tone (bullish / bearish) and pulls out targets, support, resistance and ratings.', ph: 'Text read from your research files appears here. You can edit or paste text too.' },
    { k: 'book', n: '2', t: 'Afrinvest order book (Buy Quantity / Sell Quantity)', d: 'Upload screenshots, PDFs or a recording of the order book for ONE share. Pending quantities are the orders waiting in the book – they have not traded.', ph: 'Order-book rows appear here, e.g.  250,000  12.50  12.55  80,000', extra: '<label>Column order <select id="o-book"><option value="0">Buy Qty | Buy Price | Sell Price | Sell Qty</option><option value="1">Sell Qty | Sell Price | Buy Price | Buy Qty</option></select></label><label>or type totals: Buy qty <input id="m-buy" type="text" inputmode="numeric" placeholder="optional"></label><label>Sell qty <input id="m-sell" type="text" inputmode="numeric" placeholder="optional"></label>' },
    { k: 'trades', n: '3', t: 'Afrinvest Trades tab (latest executed transactions)', d: 'Upload screenshots, PDFs or a recording of the Trades tab for the same share, preferably the latest transactions. These are orders that have actually executed.', ph: 'Trade rows appear here, e.g.  14:32:10  12.55  15,000', extra: '<label>Column order <select id="o-trades"><option value="0">Price then Quantity</option><option value="1">Quantity then Price</option></select></label><label><input type="checkbox" id="c-latest" checked> Newest trade is at the top</label><label><input type="checkbox" id="c-quote" checked> Use order-book best bid/ask to judge direction</label>' }
  ];
  function build() {
    $('#secs').innerHTML = SECS.map(function (s) {
      return '<div class="box"><h3>' + s.n + '. ' + s.t + '</h3><p>' + s.d + '</p><div class="opts">' + (s.extra || '') + '</div>' +
        '<input type="file" id="f-' + s.k + '" multiple accept=".pdf,image/*,video/*,.txt,.csv"> ' +
        '<button class="btn btn-default" id="b-' + s.k + '">Read files</button> <span class="st" id="s-' + s.k + '"></span>' +
        '<textarea id="t-' + s.k + '" rows="7" placeholder="' + esc(s.ph) + '"></textarea></div>';
    }).join('');
    SECS.forEach(function (s) {
      $('#b-' + s.k).onclick = async function () {
        var files = $('#f-' + s.k).files, st = $('#s-' + s.k), all = [];
        if (!files.length) { st.textContent = 'Choose at least one file first.'; return; }
        this.disabled = true;
        try {
          for (var i = 0; i < files.length; i++) all = all.concat(await readFile(files[i], function (m) { st.textContent = m; }, +$('#frames').value || 8));
          $('#t-' + s.k).value = all.join('\n\n'); st.textContent = 'Done – check the text, fix any OCR slips, then press “Analyse”.';
        } catch (e) { st.textContent = e.message; }
        this.disabled = false;
      };
    });
  }

  /* ---------- price history & indicators ---------- */
  function split(l) { var r = [], c = '', q = false; for (var i = 0; i < l.length; i++) { var ch = l[i]; if (ch === '"') q = !q; else if ((ch === ',' || ch === '\t') && !q) { r.push(c); c = ''; } else c += ch; } r.push(c); return r; }
  function parsePrices(text) {
    var L = text.trim().split(/\r?\n/).filter(function (x) { return x.trim(); }); if (!L.length) return null;
    var h = split(L[0]).map(function (x) { return x.toLowerCase().trim(); }), hasH = /[a-z]/.test(L[0]) && isNaN(num(h[0])), di = -1, ci = -1, vi = -1;
    if (hasH) {
      di = h.findIndex(function (x) { return /date/.test(x); });
      ci = h.findIndex(function (x) { return /^close|^adj/.test(x); }); if (ci < 0) ci = h.findIndex(function (x) { return /price|last/.test(x); });
      vi = h.findIndex(function (x) { return /vol/.test(x); }); L = L.slice(1);
    } else { var w = split(L[0]).length; if (w >= 3) { di = 0; ci = 1; vi = 2; } else if (w === 2) { ci = 0; vi = 1; } else ci = 0; }
    if (ci < 0) return null;
    var rows = L.map(function (l) { var c = split(l); return { d: di >= 0 ? Date.parse(c[di]) : NaN, c: num(c[ci]), v: vi >= 0 ? num(c[vi]) : NaN }; }).filter(function (r) { return isFinite(r.c); });
    if (rows.length > 1 && isFinite(rows[0].d) && isFinite(rows[rows.length - 1].d) && rows[0].d > rows[rows.length - 1].d) rows.reverse();
    return rows;
  }
  function sma(a, n, i) { if (i < n - 1) return NaN; var s = 0; for (var k = i - n + 1; k <= i; k++) s += a[k]; return s / n; }
  function ema(a, n) { var k = 2 / (n + 1), e = a[0]; return a.map(function (v, i) { e = i ? v * k + e * (1 - k) : v; return e; }); }
  function rsi(a, n) {
    var o = a.map(function () { return NaN; }); if (a.length <= n) return o; var g = 0, l = 0, i, d;
    for (i = 1; i <= n; i++) { d = a[i] - a[i - 1]; d > 0 ? g += d : l -= d; } g /= n; l /= n; o[n] = 100 - 100 / (1 + g / (l || 1e-9));
    for (i = n + 1; i < a.length; i++) { d = a[i] - a[i - 1]; g = (g * (n - 1) + Math.max(d, 0)) / n; l = (l * (n - 1) + Math.max(-d, 0)) / n; o[i] = 100 - 100 / (1 + g / (l || 1e-9)); }
    return o;
  }
  function technicals(rows) {
    var C = rows.map(function (r) { return r.c; }), n = C.length, i = n - 1, R = [];
    var m20 = sma(C, 20, i), m20b = sma(C, 20, i - 5), m50 = sma(C, 50, i);
    if (isNaN(m20) || isNaN(m20b)) R.push(['na', 'Need at least 26 price rows for the MA20 check.']);
    else { var ok = C[i] > m20 && m20 > m20b; R.push([ok ? 'pass' : 'fail', 'Price ' + C[i].toFixed(2) + (C[i] > m20 ? ' above' : ' below') + ' MA20 ' + m20.toFixed(2) + '; MA20 is ' + (m20 > m20b ? 'rising' : 'not rising') + (isNaN(m50) ? '' : '. ' + (C[i] > m50 ? 'Also above MA50 (preferred) ' : 'Below MA50 ') + m50.toFixed(2))]); }
    var rs = rsi(C, 14);
    if (isNaN(rs[i]) || isNaN(rs[i - 3])) R.push(['na', 'Need at least 20 price rows for RSI.']);
    else R.push([rs[i] > 50 && rs[i] > rs[i - 3] ? 'pass' : 'fail', 'RSI(14) ' + rs[i].toFixed(1) + ' vs ' + rs[i - 3].toFixed(1) + ' three bars ago']);
    if (n < 35) R.push(['na', 'Need at least 35 price rows for MACD.']);
    else {
      var e12 = ema(C, 12), e26 = ema(C, 26), mc = e12.map(function (v, k) { return v - e26[k]; }), sg = ema(mc, 9), h0 = mc[i] - sg[i], h1 = mc[i - 1] - sg[i - 1], fresh = false;
      for (var k = i; k > i - 5; k--) if (mc[k] > sg[k] && mc[k - 1] <= sg[k - 1]) fresh = true;
      R.push([mc[i] > sg[i] && h0 >= h1 ? 'pass' : 'fail', 'MACD ' + mc[i].toFixed(3) + (mc[i] > sg[i] ? ' above' : ' below') + ' signal ' + sg[i].toFixed(3) + (fresh ? ' (fresh crossover)' : '')]);
    }
    return { R: R, last: C[i] };
  }
  function volUp(rows) {
    var u = [], d = [], k, s = Math.max(1, rows.length - 10);
    for (k = s; k < rows.length; k++) { if (!isFinite(rows[k].v)) continue; (rows[k].c > rows[k - 1].c ? u : d).push(rows[k].v); }
    if (!u.length || !d.length) return null;
    var a = function (x) { return x.reduce(function (p, q) { return p + q; }, 0) / x.length; };
    return { ok: a(u) > a(d), t: 'Avg volume on up days ' + fmt(a(u)) + ' vs down days ' + fmt(a(d)) + ' (last 10 bars)' };
  }

  /* ---------- parsers: research, order book, trades ---------- */
  var lastSeg = function (t) { return t.split(/^=== .*? ===$/m).filter(function (x) { return x.trim(); }).pop() || ''; };
  function parseResearch(t) {
    var bull = /bullish|upgrade|outperform|overweight|buy\b|uptrend|breakout|strong buy|upside|undervalued|rebound/gi, bear = /bearish|downgrade|underperform|underweight|sell\b|downtrend|breakdown|strong sell|downside|overvalued|overbought|decline/gi;
    var b = (t.match(bull) || []).length, s = (t.match(bear) || []).length;
    var key = t.split('\n').filter(function (l) { return /target|support|resistance|fair value|rating|recommend|pivot|upside|downside|valuation/i.test(l) && l.length < 220; }).slice(0, 10);
    return { b: b, s: s, tone: b > s * 1.3 ? 'Bullish' : s > b * 1.3 ? 'Bearish' : 'Neutral / mixed', key: key };
  }
  function parseBook(t, swap) {
    var s = lastSeg(t), buy = 0, sell = 0, bid = NaN, ask = NaN, n = 0;
    s.split('\n').forEach(function (l) {
      var m = (l.replace(/(\d),(?=\d{3})/g, '$1').match(/\d+(?:\.\d+)?/g) || []).map(Number); if (m.length < 4) return;
      var q = m.slice(-4), bq = q[0], bp = q[1], sp = q[2], sq = q[3];
      if (swap) { bq = q[3]; bp = q[2]; sp = q[1]; sq = q[0]; }
      if (bq > 0 && sq > 0 && bp > 0 && sp >= bp && sp / bp < 1.5) { buy += bq; sell += sq; n++; bid = isNaN(bid) ? bp : Math.max(bid, bp); ask = isNaN(ask) ? sp : Math.min(ask, sp); }
    });
    if (!n) { var tb = s.match(/total\s*(?:buy|bid)[^\d\n]*([\d,]+)/i), ts = s.match(/total\s*(?:sell|ask|offer)[^\d\n]*([\d,]+)/i); if (tb && ts) { buy = num(tb[1]); sell = num(ts[1]); } }
    var mb = num($('#m-buy').value), ms = num($('#m-sell').value); if (isFinite(mb) && isFinite(ms)) { buy = mb; sell = ms; }
    return { buy: buy, sell: sell, bid: bid, ask: ask, n: n };
  }
  function parseTrades(t, qtyFirst) {
    var segs = t.split(/^=== .*? ===$/m).filter(function (x) { return x.trim(); }), seen = {}, rows = [];
    segs.forEach(function (sg) {
      var cur = [];
      sg.split('\n').forEach(function (l) {
        var tm = l.match(/\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM)?/i), rest = tm ? l.replace(tm[0], ' ') : l;
        var m = (rest.replace(/(\d),(?=\d{3})/g, '$1').match(/\d+(?:\.\d+)?/g) || []).map(Number); if (m.length < 2) return;
        var p = qtyFirst ? m[m.length - 1] : m[m.length - 2], q = qtyFirst ? m[m.length - 2] : m[m.length - 1];
        if (p > 0 && q > 0) cur.push({ t: tm ? tm[0].trim() : '', p: p, q: q, key: (tm ? tm[0] : '') + '|' + p + '|' + q });
      });
      var fresh = segs.length > 1 ? cur.filter(function (r) { return !seen[r.key]; }) : cur;
      cur.forEach(function (r) { seen[r.key] = 1; }); rows = rows.concat(fresh);
    });
    return rows;
  }
  function classify(rows, bid, ask, useQuote) {
    var prev = NaN, last = '', B = 0, S = 0, U = 0;
    rows.forEach(function (r) {
      var d = '';
      if (useQuote && isFinite(ask) && r.p >= ask) d = 'B'; else if (useQuote && isFinite(bid) && r.p <= bid) d = 'S';
      else if (r.p > prev) d = 'B'; else if (r.p < prev) d = 'S'; else d = last;
      prev = r.p; if (d) last = d;
      if (d === 'B') B += r.q; else if (d === 'S') S += r.q; else U += r.q;
    });
    return { B: B, S: S, U: U };
  }

  /* ---------- analyse ---------- */
  var ICON = { pass: '✔', fail: '✘', na: '–' };
  function verdictBox(v) { return '<span class="vd vd-' + v + '">' + v + '</span>'; }
  function analyse() {
    var out = [], tk = $('#tk').value.trim().toUpperCase(), mk = $('#mk').value, conf = [], last = NaN;
    if (!tk) { $('#res').innerHTML = '<p class="warn">Enter the stock ticker/name first (box 0).</p>'; return; }
    var rows = parsePrices($('#px').value), tech = rows && rows.length > 1 ? technicals(rows) : null, names = ['MA20 turns bullish (price above MA50 preferred)', 'RSI above 50 and rising', 'MACD bullish crossover', 'Buying volume increases on upward moves', 'Order book: buy quantity stronger than sell quantity'];
    if (tech) { conf = tech.R.slice(); last = tech.last; } else conf = [['na', 'Add price history in box 0.'], ['na', ''], ['na', '']];
    var book = $('#t-book').value.trim() || ($('#m-buy').value && $('#m-sell').value) ? parseBook($('#t-book').value, $('#o-book').value === '1') : null;
    var tr = $('#t-trades').value.trim() ? parseTrades($('#t-trades').value, $('#o-trades').value === '1') : null, flow = null;
    if (tr && tr.length) { var ord = $('#c-latest').checked ? tr.slice().reverse() : tr; flow = classify(ord, book ? book.bid : NaN, book ? book.ask : NaN, $('#c-quote').checked); flow.tot = flow.B + flow.S + flow.U; flow.n = tr.length; }
    /* confirmation 4 */
    var parts = [], vu = rows ? volUp(rows) : null;
    if (vu) parts.push([vu.ok, vu.t]);
    if (flow) parts.push([flow.B > flow.S, 'Buyer-initiated ' + fmt(flow.B) + ' vs seller-initiated ' + fmt(flow.S) + ' executed shares']);
    conf.push(parts.length ? [parts.every(function (p) { return p[0]; }) ? 'pass' : 'fail', parts.map(function (p) { return p[1]; }).join('. ')] : ['na', 'Add price history with volume, or Trades-tab data.']);
    /* confirmation 5 */
    if (book && book.buy > 0 && book.sell > 0) conf.push([book.buy > book.sell ? 'pass' : 'fail', 'Pending buy ' + fmt(book.buy) + ' vs pending sell ' + fmt(book.sell) + ' (ratio ' + (book.buy / book.sell).toFixed(2) + ')']);
    else conf.push(['na', 'Add the order book (box 2).']);
    var ev = conf.filter(function (c) { return c[0] !== 'na'; }).length, ps = conf.filter(function (c) { return c[0] === 'pass'; }).length;
    var vd = ev < 3 ? 'HOLD' : ps >= 4 ? 'BUY' : ps <= 1 ? 'SELL' : 'HOLD';
    out.push('<h3>' + esc(tk) + ' (' + mk + ') ' + verdictBox(vd) + '</h3><p>' + ps + ' of ' + ev + ' checkable confirmations met' + (ev < 5 ? ' – add the missing data above for a firmer call.' : '.') + ' Rule used: 4–5 met = BUY, 2–3 = HOLD, 0–1 = SELL (HOLD if fewer than 3 can be checked).</p>');
    out.push('<ul class="cf">' + conf.map(function (c, i) { return '<li class="c-' + c[0] + '"><b>' + ICON[c[0]] + ' ' + (i + 1) + '. ' + names[i] + '</b><br><small>' + esc(c[1]) + '</small></li>'; }).join('') + '</ul>');
    /* items 4-7 */
    var cards = [];
    if (book && book.buy + book.sell > 0) {
      var tt = book.buy + book.sell;
      cards.push('<div class="mc"><h4>Pending orders (not yet traded)</h4><p>Pending buy: <b>' + fmt(book.buy) + '</b> (' + Math.round(book.buy / tt * 100) + '%)<br>Pending sell: <b>' + fmt(book.sell) + '</b> (' + Math.round(book.sell / tt * 100) + '%)<br>Net: <b>' + (book.buy >= book.sell ? '+' : '') + fmt(book.buy - book.sell) + '</b> ' + (book.buy >= book.sell ? 'in favour of buyers' : 'in favour of sellers') + (book.n ? '<br><small>' + book.n + ' book rows read; best bid ' + book.bid + ', best ask ' + book.ask + '</small>' : '<br><small>from totals you entered/read</small>') + '</p></div>');
    }
    if (flow) {
      var pc = function (x) { return flow.tot ? Math.round(x / flow.tot * 100) + '%' : '–'; };
      cards.push('<div class="mc"><h4>Actual executed volume</h4><p><b>' + fmt(flow.tot) + '</b> shares across ' + flow.n + ' trades</p></div>');
      cards.push('<div class="mc g"><h4>Buyer-initiated executed</h4><p><b>' + fmt(flow.B) + '</b> (' + pc(flow.B) + ')</p></div>');
      cards.push('<div class="mc r"><h4>Seller-initiated executed</h4><p><b>' + fmt(flow.S) + '</b> (' + pc(flow.S) + ')' + (flow.U ? '<br><small>Unclassified: ' + fmt(flow.U) + '</small>' : '') + '</p></div>');
      cards.push('<p class="note">Buyer/seller direction is an <b>estimate</b>: a trade at or above the best ask (or higher than the previous trade) counts as buyer-initiated; at or below the best bid (or lower than the previous trade) counts as seller-initiated.</p>');
    }
    if (cards.length) out.push('<div class="mcs">' + cards.join('') + '</div>');
    var rs = $('#t-research').value.trim();
    if (rs) { var r = parseResearch(rs); out.push('<div class="mc"><h4>PRO Research tone: ' + r.tone + '</h4><p><small>' + r.b + ' bullish vs ' + r.s + ' bearish keywords.</small>' + (r.key.length ? '<br>' + r.key.map(esc).join('<br>') : '') + '</p></div>'); }
    $('#res').innerHTML = out.join('');
    var W = JSON.parse(localStorage.getItem('izino_watch') || '{}'); W[mk + ':' + tk] = { t: tk, m: mk, v: vd, p: ps, e: ev, px: last, d: today() };
    try { localStorage.setItem('izino_watch', JSON.stringify(W)); } catch (e) { }
    list();
  }

  /* ---------- item 8: buy list ---------- */
  var STARTER = { NG: ['DANGCEM', 'MTNN', 'ZENITHBANK', 'GTCO', 'ACCESSCORP', 'UBA', 'SEPLAT', 'BUACEMENT', 'AIRTELAFRI', 'FBNH', 'STANBIC', 'TRANSCORP'], US: ['AAPL', 'MSFT', 'NVDA', 'AMZN', 'GOOGL', 'META', 'TSLA', 'JPM', 'XOM', 'KO'] };
  function list() {
    var W = JSON.parse(localStorage.getItem('izino_watch') || '{}'), f = $('#flt').value, all = Object.keys(W).map(function (k) { return W[k]; }).filter(function (x) { return f === 'ALL' || x.m === f; });
    var buys = all.filter(function (x) { return x.v === 'BUY' && x.d === today(); });
    var row = function (x) { return '<tr><td>' + esc(x.t) + '</td><td>' + x.m + '</td><td>' + verdictBox(x.v) + '</td><td>' + x.p + '/' + x.e + '</td><td>' + (isFinite(x.px) ? x.px : '–') + '</td><td>' + x.d + '</td><td><a href="#" data-del="' + x.m + ':' + x.t + '">remove</a></td></tr>'; };
    $('#buys').innerHTML = buys.length ? '<table class="tb"><tr><th>Stock</th><th>Mkt</th><th>Call</th><th>Met</th><th>Last</th><th>Date</th><th></th></tr>' + buys.map(row).join('') + '</table>' : '<p class="note">No stock is rated BUY for today yet. Analyse stocks above – each one you analyse is saved here on this device.</p>';
    var rest = all.filter(function (x) { return buys.indexOf(x) < 0; });
    $('#others').innerHTML = rest.length ? '<table class="tb"><tr><th>Stock</th><th>Mkt</th><th>Call</th><th>Met</th><th>Last</th><th>Date</th><th></th></tr>' + rest.map(row).join('') + '</table>' : '';
    document.querySelectorAll('[data-del]').forEach(function (a) { a.onclick = function (e) { e.preventDefault(); delete W[a.getAttribute('data-del')]; localStorage.setItem('izino_watch', JSON.stringify(W)); list(); }; });
  }
  function chips() {
    $('#chips').innerHTML = Object.keys(STARTER).map(function (m) { return STARTER[m].map(function (t) { return '<a href="#" class="chip" data-t="' + t + '" data-m="' + m + '">' + t + '</a>'; }).join(''); }).join('');
    document.querySelectorAll('.chip').forEach(function (c) { c.onclick = function (e) { e.preventDefault(); $('#tk').value = c.dataset.t; $('#mk').value = c.dataset.m; $('#px').focus(); }; });
  }

  build(); chips(); list();
  $('#go').onclick = analyse; $('#flt').onchange = list;
  $('#pxf').onchange = async function () { if (this.files[0]) $('#px').value = await this.files[0].text(); };
})();
