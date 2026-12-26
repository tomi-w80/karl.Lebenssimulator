/* Version 36 – Fernseher-Version
 *
 * Die App läuft im Browser eines Smart-TV (Samsung, LG, Android TV, Fire TV …) und wird mit der Fernbedienung
 * bedient:
 * - Pfeiltasten bewegen eine gut sichtbare goldene Markierung zum nächsten Knopf in dieser Richtung
 *   (Seitenleiste, Inhalt, Dialoge). OK wählt aus.
 * - Zurück schließt den Dialog oder führt zur Startseite. Play/Pause: „Ein Jahr älter“.
 * - Alles wird so vergrößert, dass es aus ein paar Metern Entfernung lesbar ist.
 * Der Modus schaltet sich auf Fernsehern automatisch ein. Von Hand: Einstellungen → „Fernseher-Modus“ oder die
 * Adresse mit „?tv=1“ öffnen.
 */
const TV_KEY35 = 'lebensmanager-tv';
const TV_UA35 =
  /SMART-?TV|SmartTV|Tizen|Web0S|webOS|NetCast|HbbTV|BRAVIA|Android TV|GoogleTV|AFT[A-Z]|CrKey|Viera|VIDAA|NETTV|MiTV|Roku|AppleTV|PhilipsTV|Hisense/i;
const TV_BACK_KEYS35 = new Set([10009, 461, 166]);
const TV_PLAY_KEYS35 = new Set([415, 19, 10252, 179]);
let tvLastKey35 = '',
  tvBodyKey35 = '',
  tvRestoreQueued35 = false;

function tvSetting35() {
  try {
    return localStorage.getItem(TV_KEY35) || 'auto';
  } catch (e) {
    return 'auto';
  }
}
function tvDetected35() {
  try {
    return TV_UA35.test(navigator.userAgent || '');
  } catch (e) {
    return false;
  }
}
function tvActive35() {
  const v = tvSetting35();
  return v === 'on' || (v === 'auto' && tvDetected35());
}
// Vergrößerung: Die Seite wird gezeichnet, als wäre der Bildschirm etwa 1000 Punkte breit
function tvZoom35() {
  const w = typeof window !== 'undefined' ? window.innerWidth || 0 : 0;
  return w >= 1200 ? Math.min(2.4, Math.round((w / 1000) * 100) / 100) : 1;
}
function tvApply35() {
  if (typeof document === 'undefined' || !document.documentElement) return;
  const on = tvActive35(),
    root = document.documentElement;
  root.classList?.[on ? 'add' : 'remove']('tv35');
  if (root.style) root.style.zoom = on && tvZoom35() > 1 ? String(tvZoom35()) : '';
  if (on) tvRestore35();
}
function tvSet35(v) {
  try {
    if (v === 'auto') localStorage.removeItem(TV_KEY35);
    else localStorage.setItem(TV_KEY35, v === 'on' ? 'on' : 'off');
  } catch (e) {}
  tvApply35();
  if (typeof toast === 'function')
    toast(
      tvActive35()
        ? 'Fernseher-Modus an: Pfeiltasten bewegen, OK wählt, Zurück schließt.'
        : 'Fernseher-Modus aus.',
    );
}

// --- Bewegen mit den Pfeiltasten ---
const TV_FOCUSABLE35 =
  'button:not([disabled]), a[href], input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [onclick]';
function tvVisible35(el) {
  if (!el?.getClientRects || !el.getClientRects().length) return false;
  const r = el.getBoundingClientRect();
  if (r.width < 2 || r.height < 2) return false;
  const st = getComputedStyle(el);
  return (
    st.visibility !== 'hidden' && st.display !== 'none' && !el.closest?.('[hidden],[aria-hidden="true"]')
  );
}
// Bereich, in dem man sich bewegt: offener Dialog oder die ganze Seite
function tvScope35() {
  const d = document.querySelector('#dialogs .modal');
  return d && tvVisible35(d) ? d : document.body;
}
function tvItems35(scope = tvScope35()) {
  // Elemente in einem Knopf (z. B. Symbole) zählen nicht extra
  return [...scope.querySelectorAll(TV_FOCUSABLE35)].filter(
    (el) => tvVisible35(el) && !el.parentElement?.closest('button,a'),
  );
}
// Nächstes Element in einer Richtung: hoch/runter nur in derselben Spalte, links/rechts bevorzugt in derselben Zeile
function tvNext35(from, dir, items) {
  const a = from.getBoundingClientRect(),
    ax = a.left + a.width / 2,
    ay = a.top + a.height / 2;
  let best = null,
    bestScore = Infinity;
  for (const el of items) {
    if (el === from || el.contains(from) || from.contains(el)) continue;
    const b = el.getBoundingClientRect(),
      bx = b.left + b.width / 2,
      by = b.top + b.height / 2;
    let main, cross;
    if (dir === 'down' || dir === 'up') {
      main = dir === 'down' ? b.top - a.bottom : a.top - b.bottom;
      if ((dir === 'down' ? by <= ay + 1 : by >= ay - 1) || main < -a.height / 2) continue;
      cross = Math.max(0, b.left - a.right, a.left - b.right);
      // Hoch/runter bleibt in der Spalte (Inhalt oder Seitenleiste); am Ende wird geblättert
      if (cross > 0) continue;
    } else {
      main = dir === 'right' ? b.left - a.right : a.left - b.right;
      if ((dir === 'right' ? bx <= ax + 1 : bx >= ax - 1) || main < -a.width / 2) continue;
      cross = Math.max(0, b.top - a.bottom, a.top - b.bottom);
    }
    // Elemente in derselben Spalte bzw. Zeile haben klar Vorrang (sonst springt man z. B. in die Seitenleiste)
    const score =
      Math.max(0, main) +
      (cross > 0 ? 600 + cross * 2 : 0) +
      Math.abs(dir === 'up' || dir === 'down' ? bx - ax : by - ay) * 0.05;
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }
  return best;
}
function tvKeyOf35(el) {
  return el ? (el.getAttribute?.('onclick') || '') + '|' + (el.textContent || '').trim().slice(0, 40) : '';
}
function tvFocus35(el) {
  if (!el) return;
  try {
    el.focus({ preventScroll: true });
  } catch (e) {
    el.focus?.();
  }
  tvLastKey35 = tvKeyOf35(el);
  // Merken, von wo ein Dialog geöffnet wurde – nach dem Schließen geht es dort weiter
  if (!el.closest?.('#dialogs')) tvBodyKey35 = tvLastKey35;
  const r = el.getBoundingClientRect(),
    h = window.innerHeight || 0;
  if (r.top < 60 || r.bottom > h - 60) el.scrollIntoView?.({ block: 'center', inline: 'nearest' });
}
// Startpunkt: im Dialog der erste Knopf (nicht das Schließen-Kreuz), sonst der Inhalt
function tvStart35(scope = tvScope35()) {
  const items = tvItems35(scope);
  if (scope !== document.body) return items.find((el) => !el.classList.contains('close')) || items[0] || null;
  const same = tvBodyKey35 && items.find((el) => tvKeyOf35(el) === tvBodyKey35);
  return (
    same ||
    items.find((el) => el.closest('#gameContent') && !el.matches('input,select,textarea')) ||
    items.find((el) => el.closest('.setup-form')) ||
    items[0] ||
    null
  );
}
function tvRestore35() {
  if (tvRestoreQueued35 || typeof requestAnimationFrame !== 'function') return;
  tvRestoreQueued35 = true;
  requestAnimationFrame(() => {
    tvRestoreQueued35 = false;
    if (!document.documentElement.classList.contains('tv35')) return;
    const a = document.activeElement,
      scope = tvScope35();
    if (a && a !== document.body && a.isConnected && tvVisible35(a) && scope.contains(a)) return;
    tvFocus35(tvStart35(scope));
  });
}
function tvBack35() {
  if ($('#dialogs')?.innerHTML) {
    if (!dialogLocked) closeModal();
  } else if (typeof view !== 'undefined' && view !== 'home' && s?.alive) go('home');
  tvRestore35();
}
function tvKey35(e) {
  if (!document.documentElement.classList.contains('tv35')) return;
  const a = document.activeElement,
    typing =
      a &&
      (a.matches?.('textarea') ||
        (a.matches?.('input') && !/^(checkbox|radio|range|button|submit|color)$/.test(a.type)));
  const dir = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.key];
  if (dir) {
    // In Textfeldern bewegen links/rechts den Cursor
    if (typing && (dir === 'left' || dir === 'right')) return;
    e.preventDefault();
    const scope = tvScope35(),
      items = tvItems35(scope);
    if (!a || a === document.body || !scope.contains(a)) return tvFocus35(tvStart35(scope));
    const next = tvNext35(a, dir, items);
    if (next) tvFocus35(next);
    else if (dir === 'up' || dir === 'down') {
      const box = scope === document.body ? window : scope.closest('.modal-overlay') || scope;
      box.scrollBy?.({ top: dir === 'down' ? 240 : -240, behavior: 'smooth' });
    }
    return;
  }
  const back =
    e.key === 'GoBack' ||
    e.key === 'BrowserBack' ||
    e.key === 'Escape' ||
    TV_BACK_KEYS35.has(e.keyCode) ||
    (e.key === 'Backspace' && !typing);
  if (back) {
    e.preventDefault();
    e.stopPropagation();
    return tvBack35();
  }
  if (e.key === 'MediaPlayPause' || e.key === 'MediaPlay' || TV_PLAY_KEYS35.has(e.keyCode)) {
    e.preventDefault();
    if (!$('#dialogs')?.innerHTML && s?.alive && typeof nextYear === 'function') nextYear();
    return;
  }
  // OK auf Elementen, die keine echten Knöpfe sind (Karten mit onclick)
  if (
    (e.key === 'Enter' || e.keyCode === 13) &&
    a?.getAttribute?.('onclick') &&
    !a.matches('button,a,input,select,textarea')
  ) {
    e.preventDefault();
    a.click();
  }
}

// Karten mit onclick erreichbar machen, Fokus nach jedem Neuzeichnen wiederherstellen
function tvPrepare35() {
  if (!document.documentElement.classList.contains('tv35')) return;
  for (const el of document.querySelectorAll('[onclick]:not(button):not(a):not([tabindex])'))
    if (!el.classList.contains('modal-overlay')) el.setAttribute('tabindex', '0');
  tvRestore35();
}

// --- Einstellungen: „Fernseher-Modus“ ---
const settingsModalTv35 = settingsModal;
settingsModal = function (...args) {
  const r = settingsModalTv35(...args);
  const m = typeof document !== 'undefined' ? document.querySelector('#dialogs .modal') : null;
  const v = tvSetting35();
  const field =
    '<div class="field tv35-setting"><label for="tv35mode">📺 Fernseher-Modus</label><select id="tv35mode" onchange="tvSet35(this.value)">' +
    [
      ['auto', 'Automatisch' + (tvDetected35() ? ' (Fernseher erkannt)' : '')],
      ['on', 'An – Bedienung mit der Fernbedienung'],
      ['off', 'Aus'],
    ]
      .map(
        ([k, t]) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + esc(t) + '</option>',
      )
      .join('') +
    '</select><small class="muted">Pfeiltasten bewegen, OK wählt, Zurück schließt, Play/Pause: ein Jahr älter.</small></div>';
  if (m?.insertAdjacentHTML && !String(m.innerHTML || '').includes('tv35mode'))
    m.insertAdjacentHTML('beforeend', field);
  return r;
};

// --- Start ---
(function tvInit35() {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  try {
    const q = new URLSearchParams(location.search || '').get('tv');
    if (q === '1' || q === 'on') localStorage.setItem(TV_KEY35, 'on');
    else if (q === '0' || q === 'off') localStorage.setItem(TV_KEY35, 'off');
  } catch (e) {}
  tvApply35();
  document.addEventListener?.('keydown', tvKey35, true);
  window.addEventListener?.('resize', () => tvActive35() && tvApply35());
  if (typeof MutationObserver === 'function' && document.body)
    new MutationObserver(() => {
      if (document.documentElement.classList.contains('tv35')) {
        if (!tvRestoreQueued35) requestAnimationFrame(tvPrepare35);
      }
    }).observe(document.body, { childList: true, subtree: true });
  if (tvActive35() && tvSetting35() === 'auto' && typeof toast === 'function')
    setTimeout(() => toast('📺 Fernseher erkannt: Pfeiltasten bewegen, OK wählt, Zurück schließt.'), 800);
})();
