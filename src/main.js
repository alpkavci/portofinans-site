import { model, AYLAR } from '../veri/model.js';

(function () {
  var root = document.documentElement;
  var STATIC = root.classList.contains('static');

  /* ---------- veri: önce paketteki son bilinen değerler, sonra /api/veri ---------- */
  var M = model();
  var P = M.gonderiler;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }

  /* ---------- the wall ---------- */
  var wall = document.getElementById('wall');
  var lastCols = 0;
  function colsFor(w) { return w >= 1100 ? 5 : (w >= 760 ? 4 : 3); }
  function buildWall() {
    var n = colsFor(window.innerWidth);
    if (n === lastCols) return;
    lastCols = n;
    var html = '';
    var speeds = [26, 21, 30, 23, 28];           // px per second, varied per column
    var statics = [-120, -640, -40, -380, -900];   // static-mode offsets so columns don't line up
    for (var i = 0; i < n; i++) {
      // each column gets every post; a different stride per column (11 is prime,
      // so every stride is a full permutation) keeps neighbours from repeating in step
      var order = [], L = P.length, st = adim(L, i), of = (i * 5) % L;
      for (var k = 0; k < L; k++) order.push(P[(k * st + of) % L]);
      var t = '';
      for (var c = 0; c < 2; c++) {
        for (var j = 0; j < order.length; j++) {
          var p = order[j];
          t += '<a class="post" href="' + p.u + '" target="_blank" rel="noopener" tabindex="-1">' +
            '<img src="' + esc(p.src) + '"' + (p.buyuk !== p.src ? ' srcset="' + esc(p.src) + ' 480w, ' + esc(p.buyuk) + ' 864w" sizes="(min-width:1100px) 20vw, (min-width:760px) 25vw, 33vw"' : '') + ' width="864" height="1080" onerror="this.parentNode.style.display=\'none\'" decoding="async" fetchpriority="low"' +
            ' alt="">' +
            '<span class="cap" aria-hidden="true"><span class="cap-meta"><span>' + esc(p.d || '@portofinans') + '</span><b>Instagram\'da aç</b></span>' + esc(p.c) + '</span></a>';
        }
      }
      html += '<div class="col' + (i % 2 ? ' down' : '') + '" data-i="' + i + '" data-sp="' + speeds[i] + '" style="--so:' + statics[i] + 'px"><div class="track">' + t + '</div></div>';
    }
    wall.innerHTML = html;
    timeWall();
  }
  // her sütun için gönderi sayısıyla aralarında asal bir adım: komşu sütunlar aynı sırada akmasın
  function adim(L, i) {
    var c = [1, 4, 7, 3, 9, 5, 2], n = 0;
    for (var k = 0; k < c.length; k++) { if (ebob(c[k] % L || 1, L) === 1) { if (n === i) return c[k] % L || 1; n++; } }
    return 1;
  }
  function ebob(a, b) { return b ? ebob(b, a % b) : a; }
  function timeWall() {
    // duration from real track height so every column drifts at a calm px/s
    var cols = wall.querySelectorAll('.col');
    for (var i = 0; i < cols.length; i++) {
      var tr = cols[i].firstChild;
      var half = tr.scrollHeight / 2 || 3000;
      var sp = +cols[i].getAttribute('data-sp') * (window.innerWidth < 760 ? .55 : 1);
      var dur = half / sp;
      tr.style.setProperty('--dur', dur.toFixed(1) + 's');
      tr.style.setProperty('--delay', (-dur * ((i * 0.37) % 1)).toFixed(1) + 's');
    }
  }
  buildWall();
  window.addEventListener('load', timeWall);
  var rz;
  window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { buildWall(); timeWall(); }, 180); });

  // pause button (WCAG 2.2.2) + pause when hero is off-screen
  var pauseBtn = document.getElementById('pause');
  pauseBtn.addEventListener('click', function () {
    var on = pauseBtn.getAttribute('aria-pressed') !== 'true';
    pauseBtn.setAttribute('aria-pressed', on);
    pauseBtn.setAttribute('aria-label', on ? 'Kayan duvarı başlat' : 'Kayan duvarı durdur');
    wall.classList.toggle('paused', on);
  });
  var heroVisible = true;
  function syncWall() { wall.classList.toggle('off', document.hidden || !heroVisible); }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { heroVisible = e[0].isIntersecting; syncWall(); }).observe(document.querySelector('.hero'));
  }
  document.addEventListener('visibilitychange', syncWall);

  /* ---------- latest strip ---------- */
  var strip = document.getElementById('strip');
  function seritKur() {
    var s = '';
    P.slice(0, 6).forEach(function (p, i) {
      s += '<a href="' + esc(p.u) + '" target="_blank" rel="noopener" style="--k:' + i + '"><img src="' + esc(p.src) + '"' + (p.buyuk !== p.src ? ' srcset="' + esc(p.src) + ' 480w, ' + esc(p.buyuk) + ' 864w" sizes="(max-width:980px) 33vw, 220px"' : '') + ' width="864" height="1080" onerror="this.parentNode.style.display=\'none\'" loading="lazy" decoding="async" alt="PortoFinans gönderisi: ' + esc(p.c) + '"></a>';
    });
    strip.innerHTML = s;
  }
  seritKur();

  /* ---------- header ---------- */
  var hdr = document.getElementById('hdr');
  function onScroll() { hdr.classList.toggle('scrolled', window.scrollY > 40); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- number formatting ---------- */
  function trf(v, dec) { return v.toLocaleString('tr-TR', { minimumFractionDigits: dec, maximumFractionDigits: dec }); }



  /* ---------- dört rakam ---------- */
  function sayiHTML(k) {
    var t = trf(k.deger, k.ondalik), i = t.indexOf(',');
    return i < 0 ? esc(t) : esc(t.slice(0, i)) + '<span class="d">' + esc(t.slice(i)) + '</span>';
  }
  function kartlariYaz(m) {
    document.getElementById('ay-meta').textContent = m.guncelleme;
    var figs = document.querySelectorAll('#figs .fig');
    m.kartlar.forEach(function (k, i) {
      var f = figs[i]; if (!f) return;
      f.querySelector('.fig-top span').textContent = k.etiket;
      var n = f.querySelector('.num'), donmus = !!n.querySelector('.rl');
      n.setAttribute('data-to', k.deger); n.setAttribute('data-dec', k.ondalik);
      n.classList.toggle('money', !!k.para);
      n.innerHTML = '<span class="pre">' + esc(k.onek) + '</span><span class="v">' + sayiHTML(k) + '</span>';
      f.querySelector('.etki p').textContent = k.metin;
      f.querySelector('.src').textContent = k.kaynak;
      if (donmus) odo(n);
    });
  }

  /* ---------- takvim ---------- */
  function takvimYaz(liste) {
    var h = '';
    liste.slice(0, 6).forEach(function (x, i) {
      var p = x.tarih.split('-');
      h += '<li class="rv" style="--i:' + i + '" data-d="' + x.tarih + '"' + (x.ay ? ' data-ay="1"' : '') + '>' +
        '<div class="cal-d' + (x.ay ? ' w' : '') + '">' + (x.ay ? 'Ay sonu' : +p[2]) + '</div>' +
        '<div class="cal-m">' + AYLAR[+p[1] - 1] + ' ' + p[0] + '</div>' +
        '<p class="cal-e">' + esc(x.baslik) + '</p>' +
        '<div class="cal-s">' + esc(x.kurum) + (x.tahmini ? ' · tahmini tarih' : '') + '</div></li>';
    });
    document.getElementById('cal').innerHTML = h;
  }
  takvimYaz(M.takvim);

  /* ===== hareketler ===== */
  var ANIM = root.classList.contains('anim');
  /* rakam şeridi (sayaç yerine) */
  function odo(el) {
    var to = parseFloat(el.getAttribute('data-to')), dec = +el.getAttribute('data-dec');
    var v = el.querySelector('.v'), txt = trf(to, dec), k = 0, h = '';
    var pre = el.querySelector('.pre'); if (pre) pre.setAttribute('aria-hidden', 'true');
    var sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = (pre ? pre.textContent : '') + txt; el.appendChild(sr);
    var ci = [].indexOf.call(document.querySelectorAll('.num[data-to]'), el); v.style.setProperty('--c', ci < 0 ? 0 : ci);
    for (var i = 0; i < txt.length; i++) {
      var c = txt[i];
      if (/\d/.test(c)) { var st = ''; for (var j = 0; j < 20; j++) st += '<span>' + (j % 10) + '</span>'; h += '<span class="dg" aria-hidden="true"><span class="rl" style="--k:' + (k++) + '" data-n="' + (+c + 10) + '">' + st + '</span></span>'; }
      else h += '<span aria-hidden="true">' + c + '</span>';
    }
    v.innerHTML = h;
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      v.querySelectorAll('.rl').forEach(function (r) { r.style.transform = 'translateY(-' + (r.getAttribute('data-n') * 1.12).toFixed(2) + 'em)'; });
    }); });
  }
  /* başlıkları kelimelere böl */
  if (ANIM) {
    document.querySelectorAll('h2.rv:not(#cal-h)').forEach(function (h) { h.classList.add('sp2'); });
    /* boğaz başlığı: kelimeler kaydırdıkça yanar */
    var ch = document.getElementById('cal-h'), cw = [];
    [].slice.call(ch.childNodes).forEach(function (n) {
      if (n.nodeType !== 3) return;
      var f = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach(function (w) {
        if (!w) return;
        if (/^\s+$/.test(w)) { f.appendChild(document.createTextNode(w)); return; }
        var o = document.createElement('span'); o.className = 'w'; o.textContent = w; cw.push(o); f.appendChild(o);
      });
      ch.replaceChild(f, n);
    });
    var pano = document.getElementById('pano'), pimg = pano.querySelector('img'), tick = false;
    function panoScroll() {
      tick = false;
      var b = pano.getBoundingClientRect(), vh = window.innerHeight;
      if (b.bottom < 0 || b.top > vh) return;
      var p = Math.min(1, Math.max(0, (vh - b.top) / (vh + b.height)));
      pimg.style.setProperty('--py', ((p - .5) * -90).toFixed(1) + 'px');
      var lit = Math.min(1, Math.max(0, (vh * .92 - b.top) / (b.height * .9)));
      cw.forEach(function (w, i) { w.classList.toggle('on', i < Math.round(lit * cw.length * 1.15)); });
    }
    window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(panoScroll); } }, { passive: true });
    panoScroll();
    /* son gönderiler sırayla açılır */
    /* başlık çubuğu: aşağı inerken gizlen, yukarı çıkarken gel */
    var lastY = window.scrollY;
    window.addEventListener('scroll', function () {
      var y = window.scrollY, d = y - lastY;
      if (Math.abs(d) > 6) { hdr.classList.toggle('gizli', d > 0 && y > 500); lastY = y; }
    }, { passive: true });
  }
  /* takvim: kaç gün kaldı (gerçek tarihten) */
  (function () {
    var tag = document.createElement('span'); tag.className = 'tag'; tag.innerHTML = 'Sıradaki<span class="cd" id="cd"></span>';
    var cd = tag.querySelector('.cd');
    /* Türkiye saatine göre bugünün tarihi */
    var bugun = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(new Date());
    var t = new Date(bugun + 'T00:00:00');
    var li = null;
    document.querySelectorAll('.cal li[data-d]').forEach(function (x) {
      if (x.getAttribute('data-d') < bugun) { x.remove(); return; }
      if (!li) li = x;
    });
    if (!li) { var bos = document.getElementById('cal-bos'); if (bos) bos.hidden = false; return; }
    document.querySelectorAll('.cal li.next').forEach(function (x) { x.classList.remove('next'); });
    li.classList.add('next'); li.insertBefore(tag, li.firstChild);
    var g = Math.round((new Date(li.getAttribute('data-d') + 'T00:00:00') - t) / 864e5);
    cd.textContent = g === 0 ? 'bugün' : li.hasAttribute('data-ay') ? 'bu ay' : g === 1 ? 'yarın' : g > 1 ? g + ' gün sonra' : '';
  })();

  kartlariYaz(M);

  /* ---------- reveals ---------- */
  if (!STATIC && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('in');
        if (e.target.classList.contains('fig')) { var n = e.target.querySelector('.num'); if (n) odo(n); }
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    document.querySelectorAll('.rv, .pano').forEach(function (el) { io.observe(el); });
    root.classList.add('ready');
  } else {
    document.querySelectorAll('.rv, .pano').forEach(function (el) { el.classList.add('in'); });
  }

  
  /* ---------- canlı veri ---------- */
  fetch('/api/veri').then(function (r) { return r.ok ? r.json() : null; }).then(function (y) {
    if (!y || !y.kartlar) return;
    kartlariYaz(y);
    if (y.gonderiler && y.gonderiler.length >= 6 && y.gonderiler[0].src !== P[0].src) {
      P = y.gonderiler; lastCols = 0; buildWall(); seritKur();
    }
  }).catch(function () {});
})();
