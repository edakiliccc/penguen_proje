/* =========================================================
   PENGUEN KOLONİ DEDEKTÖRÜ — JAVASCRIPT
   1) detections.json dosyasını okur
   2) Tespitleri piksel ekranda tarama animasyonuyla gösterir
   3) Sonuçlar bölümüne tespit kartlarını çizer
   ========================================================= */

const $ = id => document.getElementById(id);

/* ---------- Ekran (canvas) ayarları ---------- */
const cv = $('cv'), c = cv.getContext('2d'), W = 160, H = 120;

// Basit rastgele sayı üreteci: her açılışta aynı "yıldızları" üretir
let seed = 11;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const stars = Array.from({length: 40}, () => ({x: rnd() * W | 0, y: rnd() * H | 0, p: rnd() * 6}));

// Kıyı çizgisi: solda buz, sağda deniz
const coast = [];
for (let y = 0; y < H; y++) coast.push(104 + Math.round(Math.sin(y / 9) * 6 + Math.sin(y / 3.7) * 2));

// Bant sekmelerine göre ekran renkleri (R / G / N)
const pal = {
  R: {ice: '#16354a', edge: '#8fd0f2'},
  G: {ice: '#173a2c', edge: '#7fe0b0'},
  N: {ice: '#2c2140', edge: '#c9a8ff'}
};

// 6x6 piksel penguen çizimi (k = siyah, w = beyaz, g = ayak)
const peng = ["..kk..", ".kkkk.", "kkwwkk", "kkwwkk", ".kwwk.", "..gg.."];

/* ---------- Durum değişkenleri ---------- */
let targets = [];   // detections.json'dan gelen tespitler (ekran konumlarıyla)
let sampleTag = ' (örnek)';   // gerçek veride boş olur
let band = 'R', run = false, t = 0, phase = 0, cur = -1, lock = 0, hits = [], picked = -1, sec = 0;

/* ---------- Yardımcı fonksiyonlar ---------- */
const fmtCoord = d => `${d.enlem.toFixed(4)}° ${d.boylam.toFixed(4)}°`;
const pct = g => Math.round(g * 100);

function setTag(a, b, hit) {
  const g = $('tag');
  g.innerHTML = '';
  g.append(a, document.createElement('br'), b);   // append = metni güvenle ekler
  g.classList.remove('hit');
  void g.offsetWidth;                              // animasyonu yeniden başlatmak için küçük hile
  if (hit) g.classList.add('hit');
}

// Enlem/boylamı küçük ekrandaki buz alanına yerleştirir (sadece görsel amaçlı)
function placeOnScreen(list) {
  const lats = list.map(d => d.enlem);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const span = (maxLat - minLat) || 1;
  return list.map(d => ({
    ...d,
    x: Math.round(14 + ((d.boylam + 180) / 360) * 80),
    y: Math.round(16 + ((maxLat - d.enlem) / span) * 86)
  }));
}

/* ---------- Çizim döngüsü ---------- */
function px(x, y, col) { c.fillStyle = col; c.fillRect(x, y, 1, 1); }

function box(x, y, k, col) {   // köşeli hedef çerçevesi
  c.fillStyle = col; const L = 4;
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => {
    const X = x + a * k, Y = y + b * k;
    c.fillRect(Math.min(X, X - a * L), Y, L, 1);
    c.fillRect(X, Math.min(Y, Y - b * L), 1, L);
  });
}

function sprite(T) {           // bulunan koloninin yanıp sönen işareti
  const blink = (t >> 4) % 2;
  c.fillStyle = blink ? '#3dfc7a' : '#1f8f48';
  c.beginPath(); c.arc(T.x, T.y, 7, 0, 7); c.fill();
  peng.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch !== '.') px(T.x - 3 + i, T.y - 3 + j, ch === 'w' ? '#fff' : '#0a0d12');
  }));
  box(T.x, T.y, 11 + ((t >> 3) % 2), '#3dfc7a');
}

function draw() {
  t++;
  c.fillStyle = '#0b1622'; c.fillRect(0, 0, W, H);
  for (let y = 1; y < H; y += 4) for (let x = 1; x < W; x += 4) px(x, y, '#1d3346');   // noktalı ekran
  const P = pal[band];
  for (let y = 0; y < H; y++) { c.fillStyle = P.ice; c.fillRect(0, y, coast[y], 1); px(coast[y], y, P.edge); }
  stars.forEach(o => { if (((t / 10 + o.p) | 0) % 6 < 4) px(o.x, o.y, '#ffffff'); });

  if (run) {
    phase++;
    const R = (phase % 90) * 1.2;   // radar halkası
    c.strokeStyle = '#8fd0f2'; c.globalAlpha = 1 - R / 108;
    c.beginPath(); c.arc(80, 60, R, 0, 7); c.stroke(); c.globalAlpha = 1;

    if (cur < 0 && phase > 70) {    // sıradaki hedefe geç
      cur = hits.length < targets.length ? hits.length : -1;
      if (cur < 0) { run = false; $('bGo').textContent = '▶'; setTag('TARAMA BİTTİ', `${targets.length} KOLONİ BULUNDU`, false); }
      else lock = 0;
    }
    if (cur >= 0) {                 // hedefe kilitlen
      lock++;
      if (lock === 50) {
        const T = targets[cur];
        hits.push(T);
        setTag('YENİ KOLONİ BULUNDU!', fmtCoord(T), true);
        $('read').textContent = `${T.koloni} · güven %${pct(T.guven)} · ${T.tarih}${sampleTag}`;
        highlightCard(cur);
        cur = -1; phase = 0;
      }
    }
  }
  hits.forEach(sprite);
  if (cur >= 0) { const T = targets[cur]; box(T.x, T.y, Math.max(4, 30 - lock * .55) | 0, '#8fd0f2'); }
  if (picked >= 0 && !hits.includes(targets[picked])) sprite(targets[picked]);
  requestAnimationFrame(draw);
}

/* ---------- Butonlar ---------- */
function reset() {
  run = false; hits = []; cur = -1; phase = 0; sec = 0; picked = -1;
  $('clock').textContent = '00:00'; $('bGo').textContent = '▶';
  setTag('TARAMAYA HAZIR', 'KONUM BEKLENİYOR', false);
  $('read').textContent = '▶ tuşuna bas, cihaz koloni sinyali arasın.';
  highlightCard(-1);
}

$('bGo').onclick = () => {
  if (!targets.length) return;
  if (hits.length >= targets.length) reset();
  run = !run;
  $('bGo').textContent = run ? '❚❚' : '▶';
  $('bGo').setAttribute('aria-label', run ? 'Taramayı duraklat' : 'Taramayı başlat');
  if (run && !hits.length) setTag('TARANIYOR...', 'SİNYAL ARANIYOR', false);
};
$('bReset').onclick = reset;

document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => {
  band = b.dataset.b;
  document.querySelectorAll('.tabs button').forEach(x => x.setAttribute('aria-pressed', x === b));
});

const msg = {
  rf: 'Model: Random Forest (planlanıyor)',
  cnn: 'Model: CNN (planlanıyor)',
  buz: 'Deniz buzu katmanı: yakında'
};
document.querySelectorAll('.pad [data-k]').forEach(b => b.onclick = () => {
  const k = b.dataset.k;
  if (k === 'arsiv') { $('sonuclar').scrollIntoView(); return; }
  if (k === 'koord') {
    const last = hits[hits.length - 1] || targets[picked];
    $('read').textContent = last ? `${last.koloni}: ${fmtCoord(last)} (WGS84)` : 'Önce bir koloni bul ya da kart seç.';
    return;
  }
  if (k === 'paylas') {
    const url = location.href.split('#')[0];
    if (navigator.share) navigator.share({title: document.title, url}).catch(() => {});
    else if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => $('read').textContent = 'Bağlantı kopyalandı!');
    return;
  }
  $('read').textContent = msg[k];
});

// Tarama süresi sayacı
setInterval(() => {
  if (run) { sec++; $('clock').textContent = String(sec / 60 | 0).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0'); }
}, 1000);

/* ---------- Sonuç kartları ---------- */
function highlightCard(i) {
  document.querySelectorAll('.card').forEach((el, j) => el.classList.toggle('active', j === i));
}

function renderCards(list) {
  const box = $('cards');
  box.innerHTML = '';
  list.forEach((d, i) => {
    // Kartı tek tek oluşturuyoruz; textContent kullanmak JSON'daki metni güvenli gösterir
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'card';
    card.setAttribute('aria-label', `${d.koloni} tespitini dedektörde göster`);

    const img = document.createElement('img');
    img.src = d.goruntu; img.alt = `${d.koloni} uydu görüntüsü (örnek)`;

    const body = document.createElement('div'); body.className = 'body';
    const h = document.createElement('h3'); h.textContent = d.koloni;
    const dl = document.createElement('dl');
    [['Enlem', d.enlem.toFixed(4) + '°'], ['Boylam', d.boylam.toFixed(4) + '°'],
     ['Güven', '%' + pct(d.guven)], ['Tarih', d.tarih]].forEach(([k, v]) => {
      const dt = document.createElement('dt'); dt.textContent = k;
      const dd = document.createElement('dd'); dd.textContent = v;
      dl.append(dt, dd);
    });
    const bar = document.createElement('div'); bar.className = 'bar';
    const fill = document.createElement('span'); fill.style.width = pct(d.guven) + '%';
    bar.append(fill);

    body.append(h, dl, bar);
    card.append(img, body);

    // Karta tıklayınca: dedektörde o koloniyi göster
    card.onclick = () => {
      picked = i; highlightCard(i);
      setTag(d.koloni.toUpperCase(), fmtCoord(d), true);
      $('read').textContent = `${d.koloni} · güven %${pct(d.guven)} · ${d.tarih}${sampleTag}`;
      $('dedektor').scrollIntoView();
    };
    box.append(card);
  });
}

/* ---------- Veriyi yükle ---------- */
fetch('detections.json')
  .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .then(data => {
    const list = data.tespitler || [];
    targets = placeOnScreen(list);
    renderCards(list);
    if (!data.ornek_veri) {        // gerçek veri gelince "örnek" uyarılarını gizle
      $('sampleWarn').hidden = true;
      sampleTag = '';
      document.querySelector('.sample-stamp').hidden = true;
    }
  })
  .catch(() => {
    $('cards').innerHTML = '<p class="placeholder error">detections.json okunamadı. Dosyayı doğrudan açtıysan (file://) tarayıcı engeller; README\'deki "yerelde çalıştırma" adımına bak.</p>';
    $('read').textContent = 'Veri yüklenemedi.';
  });

draw();
