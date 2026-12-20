/* I.ZINO CONCEPT Five-Factor Share Analyser – runs entirely in the visitor's browser (no uploads to any server). */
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
  var today = function () { var d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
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
    { k: 'research', n: '1', t: 'investing.com “PRO Research” documents', d: 'Upload the PRO Research PDF, screenshots or a screen recording to extract the text for your review. This browser tool does not automatically validate analyst forecasts or create a research rating.', ph: 'Text read from your research files appears here. You can edit or paste text too.' },
    { k: 'book', n: '2', t: 'Afrinvest order book (Buy Quantity / Sell Quantity)', d: 'Upload screenshots, PDFs or a recording of the order book for ONE share. Pending quantities are the orders waiting in the book – they have not traded.', ph: 'Order-book rows appear here, e.g.  250,000  12.50  12.55  80,000', extra: '<label>Type total pending Buy qty <input id="m-buy" type="text" inputmode="numeric" placeholder="required"></label><label>Sell qty <input id="m-sell" type="text" inputmode="numeric" placeholder="required"></label><label>Best bid <input id="m-bid" type="text" inputmode="decimal" placeholder="optional"></label><label>Best ask <input id="m-ask" type="text" inputmode="decimal" placeholder="optional"></label><p class="note">Type the exact totals shown by Afrinvest. OCR text is for reference only and is not automatically summed.</p>' },
    { k: 'trades', n: '3', t: 'Afrinvest Trades tab (latest executed transactions)', d: 'Upload screenshots/PDFs for visual reference, then enter a structured CSV below to calculate executions. Trades are completed transactions, unlike pending order-book quantities. Buyer/seller direction needs a bid and ask captured at the time of each trade.', ph: 'For reliable calculations paste CSV with header: Time,Price,Quantity,Bid,Ask\n10:15:02,12.55,15000,12.50,12.55\nUse plain digits (15000), or quote comma-formatted numbers (\"15,000\"). Missing quotes = unclassified.', extra: '<p class="note">Trade CSV must include per-trade Bid and Ask columns captured at the same time as each execution. If the quotes are not contemporaneous, do not classify the trade.</p>' }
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
    if (rows.length > 1 && rows.every(function(r){return isFinite(r.d);})) {
      rows.sort(function(a,b){return a.d-b.d;});
      var seen={}; rows=rows.filter(function(r){var k=String(r.d);if(seen[k])return false;seen[k]=1;return true;});
    }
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
    else { var ok = C[i] > m20 && m20 > m20b; R.push([ok ? 'pass' : 'fail', 'Price ' + C[i].toFixed(2) + (C[i] > m20 ? ' above' : ' below') + ' MA20 ' + m20.toFixed(2) + '; MA20 is ' + (m20 > m20b ? 'rising' : 'not rising') + (isNaN(m50) ? '. MA50 unavailable (need 50 sessions).' : '. ' + (C[i] > m50 ? 'Above preferred MA50 ' : 'Below preferred MA50 ') + m50.toFixed(2))]); }
    var rs = rsi(C, 14);
    if (isNaN(rs[i]) || isNaN(rs[i - 3])) R.push(['na', 'Need at least 20 price rows for RSI.']);
    else R.push([rs[i] > 50 && rs[i] > rs[i - 3] ? 'pass' : 'fail', 'RSI(14) ' + rs[i].toFixed(1) + ' vs ' + rs[i - 3].toFixed(1) + ' three bars ago']);
    if (n < 60) R.push(['na', 'Need at least 60 daily sessions for a more stable MACD calculation; 100+ is preferable.']);
    else {
      var e12 = ema(C, 12), e26 = ema(C, 26), mc = e12.map(function (v, k) { return v - e26[k]; }), sg = ema(mc, 9), crossed = mc[i] > sg[i] && mc[i-1] <= sg[i-1];
      R.push([crossed ? 'pass' : 'fail', 'MACD ' + mc[i].toFixed(3) + (mc[i] > sg[i] ? ' above' : ' below') + ' signal ' + sg[i].toFixed(3) + (crossed ? ' — bullish crossover on latest session.' : ' — no bullish crossover on latest session.')]);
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
    /* OCR text is deliberately NOT totalled: column alignment/commas can be misread.
       Use the visible totals typed by the user and treat them as pending orders only. */
    var buy = num($('#m-buy').value), sell = num($('#m-sell').value);
    var bid = num($('#m-bid').value), ask = num($('#m-ask').value);
    if (!isFinite(buy) || !isFinite(sell) || buy < 0 || sell < 0) return null;
    return { buy: buy, sell: sell, bid: bid, ask: ask, n: 0 };
  }
  function parseTrades(t, qtyFirst) {
    /* Only accept an explicitly structured CSV with a per-trade quote.
       OCR/free-form text is not reliable enough to classify executions. */
    var lines = t.trim().split(/\r?\n/).filter(function(x){return x.trim() && !/^=== .* ===$/.test(x.trim());});
    if (lines.length < 2) return [];
    var hi = lines.findIndex(function(line){var h=split(line).map(function(x){return x.trim().toLowerCase();});return h.some(function(x){return /^(price|trade price)$/.test(x);}) && h.some(function(x){return /^(quantity|qty|volume|shares)$/.test(x);});});
    if (hi < 0) return [];
    lines = lines.slice(hi);
    var head = split(lines[0]).map(function(x){return x.trim().toLowerCase();});
    var ti = head.findIndex(function(x){return /^(time|trade time)$/.test(x);});
    var pi = head.findIndex(function(x){return /^(price|trade price)$/.test(x);});
    var qi = head.findIndex(function(x){return /^(quantity|qty|volume|shares)$/.test(x);});
    var bi = head.findIndex(function(x){return /^(bid|best bid)$/.test(x);});
    var ai = head.findIndex(function(x){return /^(ask|best ask|offer)$/.test(x);});
    if (pi < 0 || qi < 0) return [];
    return lines.slice(1).map(function(line){
      var c=split(line), price=num(c[pi]), qty=num(c[qi]), bid=bi>=0?num(c[bi]):NaN, ask=ai>=0?num(c[ai]):NaN;
      return {t:ti>=0?c[ti]:'',p:price,q:qty,bid:bid,ask:ask};
    }).filter(function(r){return isFinite(r.p)&&r.p>0&&isFinite(r.q)&&r.q>0;});
  }
  function classify(rows) {
    var B=0,S=0,U=0;
    rows.forEach(function(r){
      if (isFinite(r.ask) && r.ask>0 && r.p>=r.ask) B+=r.q;
      else if (isFinite(r.bid) && r.bid>0 && r.p<=r.bid) S+=r.q;
      else U+=r.q;
    });
    return {B:B,S:S,U:U};
  }

  /* ---------- analyse ---------- */
  var ICON = { pass: '✔', fail: '✘', na: '–' };
  function verdictBox(v) { return '<span class="vd vd-' + v + '">' + v + '</span>'; }
  function analyse() {
    var out = [], tk = $('#tk').value.trim().toUpperCase(), mk = $('#mk').value, conf = [], last = NaN;
    if (!tk) { $('#res').innerHTML = '<p class="warn">Enter the share ticker first.</p>'; return; }
    var rows = parsePrices($('#px').value), tech = rows && rows.length > 1 ? technicals(rows) : null;
    var names = ['MA20 rising and price above MA20 (MA50 preferred)', 'RSI(14) above 50 and rising', 'MACD bullish crossover on latest session', 'Buying volume stronger on up days', 'Pending order-book buy quantity exceeds sell quantity'];
    if (tech) { conf = tech.R.slice(); last = tech.last; }
    else conf = [['na','Add dated daily price history.'],['na','Add dated daily price history.'],['na','Add at least 60 dated daily sessions.']];
    var book = ($('#m-buy').value.trim() && $('#m-sell').value.trim()) ? parseBook('', false) : null;
    var tr = $('#t-trades').value.trim() ? parseTrades($('#t-trades').value, false) : [], flow = null;
    if (tr.length) { flow = classify(tr); flow.tot = flow.B + flow.S + flow.U; flow.n = tr.length; }
    var vu = rows ? volUp(rows) : null;
    conf.push(vu ? [vu.ok ? 'pass':'fail',vu.t] : ['na','Price CSV must contain valid daily volume for up/down-day comparison.']);
    if (book && (book.buy + book.sell) > 0) conf.push([book.buy > book.sell ? 'pass':'fail','Manually verified pending buy ' + fmt(book.buy) + ' vs pending sell ' + fmt(book.sell) + '. These are unexecuted orders.']);
    else conf.push(['na','Enter the broker-displayed total pending buy and sell quantities. OCR rows are not automatically totalled.']);
    var ev = conf.filter(function(c){return c[0]!=='na';}).length, ps = conf.filter(function(c){return c[0]==='pass';}).length;
    /* A BUY or SELL is only allowed when all five confirmations are actually measurable. */
    var latestDate = rows && rows.length && isFinite(rows[rows.length-1].d) ? rows[rows.length-1].d : NaN;
    var dated = rows && rows.length && rows.every(function(r){return isFinite(r.d);});
    var ageDays = isFinite(latestDate) ? Math.floor((new Date(today()+'T23:59:59').getTime()-latestDate)/86400000) : NaN;
    var fresh = dated && ageDays >= 0 && ageDays <= 7;
    var vd = ev < 5 || !fresh ? 'HOLD' : ps >= 4 ? 'BUY' : ps <= 1 ? 'SELL' : 'HOLD';
    var score = ps * 20;
    out.push('<h3>' + esc(tk) + ' (' + mk + ') ' + verdictBox(vd) + '</h3><p class="note">Latest price-history session: ' + (isFinite(latestDate)?new Date(latestDate).toISOString().slice(0,10):'date missing') + (isFinite(ageDays)?' ('+ageDays+' days old)':'') + '</p><p class="scoreline">' + score + '/100 points (' + ps + ' of 5 confirmations met)</p><p>' + (ev < 5 ? 'INCOMPLETE EVIDENCE: only ' + ev + ' of 5 checks could be evaluated. BUY/SELL is withheld; HOLD means wait for complete evidence, not a positive signal.' : (!fresh ? 'STALE OR UNDATED PRICE HISTORY: latest session must be dated within the last 7 calendar days. BUY/SELL is withheld.' : 'All five checks and a recent dated price history are available. BUY requires 4–5 passes; SELL requires 0–1 pass; otherwise HOLD.')) + '</p>');
    out.push('<ul class="cf">' + conf.map(function(c,i){return '<li class="c-' + c[0] + '"><b>' + ICON[c[0]] + ' ' + (i+1) + '. ' + names[i] + ' — ' + (c[0]==='pass'?20:c[0]==='fail'?0:'N/A') + '/20</b><br><small>' + esc(c[1]) + '</small></li>';}).join('') + '</ul>');
    var cards=[];
    if (book && book.buy+book.sell>0) {
      var tt=book.buy+book.sell;
      cards.push('<div class="mc"><h4>Pending orders — not executed</h4><p>Buy: <b>'+fmt(book.buy)+'</b> ('+Math.round(book.buy/tt*100)+'%)<br>Sell: <b>'+fmt(book.sell)+'</b> ('+Math.round(book.sell/tt*100)+'%)<br>Buy/sell ratio: <b>'+(book.sell? (book.buy/book.sell).toFixed(2):'—')+'</b></p></div>');
    }
    if (flow) {
      var pc=function(x){return flow.tot?Math.round(x/flow.tot*100)+'%':'—';};
      cards.push('<div class="mc"><h4>Actual executed volume in supplied trade rows</h4><p><b>'+fmt(flow.tot)+'</b> shares across '+flow.n+' rows</p></div>');
      cards.push('<div class="mc g"><h4>Buyer-initiated (quote-confirmed only)</h4><p><b>'+fmt(flow.B)+'</b> ('+pc(flow.B)+')</p></div>');
      cards.push('<div class="mc r"><h4>Seller-initiated (quote-confirmed only)</h4><p><b>'+fmt(flow.S)+'</b> ('+pc(flow.S)+')<br>Unclassified: <b>'+fmt(flow.U)+'</b> ('+pc(flow.U)+')</p></div>');
      cards.push('<p class="note">Aggressor direction is assigned only when each trade row includes its own bid and ask: trade price at/above that row’s ask = buyer-initiated; at/below that row’s bid = seller-initiated; otherwise unclassified. No uptick/downtick inference is used. Enter CSV with columns Time,Price,Quantity,Bid,Ask.</p>');
    }
    if(cards.length) out.push('<div class="mcs">'+cards.join('')+'</div>');
    var rs=$('#t-research').value.trim();
    if(rs) out.push('<div class="mc"><h4>Research document extracted text</h4><p class="note">The analyser does not infer a recommendation from keyword counts. Read the original analyst rating, valuation date, target price, assumptions, risks and report date; confirm they refer to the same ticker.</p><details><summary>Show extracted text</summary><pre style="white-space:pre-wrap;max-height:420px;overflow:auto">'+esc(rs.slice(0,30000))+'</pre></details></div>');
    $('#res').innerHTML=out.join('');
    var W={}; try{W=JSON.parse(localStorage.getItem('izino_watch')||'{}');}catch(e){}
    W[mk+':'+tk]={t:tk,m:mk,v:vd,p:ps,e:ev,score:score,px:last,d:today()};
    try{localStorage.setItem('izino_watch',JSON.stringify(W));}catch(e){}
    list();
  }

  /* ---------- item 8: buy list ---------- */
  var STARTER = { NG: ['DANGCEM', 'MTNN', 'ZENITHBANK', 'GTCO', 'ACCESSCORP', 'UBA', 'SEPLAT', 'BUACEMENT', 'AIRTELAFRI', 'FIRSTHOLDCO', 'STANBIC', 'TRANSCORP', 'UCAP', 'AFIPRUD', 'UACN', 'HBMNG'], US: ['AAPL', 'MSFT', 'NVDA', 'AMZN', 'GOOGL', 'META', 'TSLA', 'JPM', 'XOM', 'KO'] };
  function list() {
    var W = {}; try { W = JSON.parse(localStorage.getItem('izino_watch') || '{}'); } catch(e) {} var f = $('#flt').value, all = Object.keys(W).map(function (k) { return W[k]; }).filter(function (x) { return f === 'ALL' || x.m === f; });
    var buys = all.filter(function (x) { return x.v === 'BUY'; });
    var row = function (x) { return '<tr><td>' + esc(x.t) + '</td><td>' + x.m + '</td><td>' + verdictBox(x.v) + '</td><td>' + (x.score||0) + '/100 (' + x.e + '/5)</td><td>' + (isFinite(x.px) ? x.px : '–') + '</td><td>' + x.d + '</td><td><a href="#" data-del="' + x.m + ':' + x.t + '">remove</a></td></tr>'; };
    $('#buys').innerHTML = buys.length ? '<table class="tb"><tr><th>Share</th><th>Mkt</th><th>Call</th><th>Score</th><th>Last close</th><th>Analysed</th><th></th></tr>' + buys.map(row).join('') + '</table>' : '<p class="note">No complete five-factor analysis currently meets the BUY rule. Analyses are saved only on this device.</p>'; 
    var rest = all.filter(function (x) { return buys.indexOf(x) < 0; });
    $('#others').innerHTML = rest.length ? '<table class="tb"><tr><th>Share</th><th>Mkt</th><th>Call</th><th>Score</th><th>Last close</th><th>Analysed</th><th></th></tr>' + rest.map(row).join('') + '</table>' : '';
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
