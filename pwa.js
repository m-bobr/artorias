(() => {
  'use strict';

  // 1. Register Service Worker for offline support (disable & clean up on local dev servers)
  if ('serviceWorker' in navigator && location.hostname !== 'appassets.androidplatform.net') {
    const isLocalDev = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (isLocalDev) {
      const hadController = Boolean(navigator.serviceWorker.controller);
      Promise.all([
        navigator.serviceWorker.getRegistrations().then((regs) =>
          Promise.all(regs.map((r) => r.unregister()))
        ),
        'caches' in window
          ? caches.keys().then((keys) =>
              Promise.all(keys.filter((k) => k.startsWith('artorias-pwa-')).map((k) => caches.delete(k)))
            )
          : Promise.resolve()
      ]).then(() => {
        try {
          if (hadController && !sessionStorage.getItem('artorias_sw_cleared')) {
            sessionStorage.setItem('artorias_sw_cleared', '1');
            location.reload();
          }
        } catch (_) {}
      }).catch(() => {});
    } else {
      let reloaded = false;
      let waitingWorker = null;
      const emitSwStatus = (swReady, swUpdateAvailable) => {
        try {
          window.dispatchEvent(new CustomEvent('artorias:sw-status', {
            detail: { swReady: Boolean(swReady), swUpdateAvailable: Boolean(swUpdateAvailable) }
          }));
        } catch (_) {}
      };
      window.__artoriasApplyUpdate = () => {
        if (waitingWorker) {
          waitingWorker.postMessage('SKIP_WAITING');
        } else {
          location.reload();
        }
      };
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (reloaded) return;
        reloaded = true;
        location.reload();
      });
      navigator.serviceWorker.ready.then(() => {
        emitSwStatus(true, Boolean(waitingWorker));
      }).catch(() => {});
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js', { scope: './' })
          .then((reg) => {
            if (reg.waiting) {
              waitingWorker = reg.waiting;
              emitSwStatus(true, true);
            }
            reg.addEventListener('updatefound', () => {
              const installing = reg.installing;
              if (!installing) return;
              installing.addEventListener('statechange', () => {
                if (installing.state === 'installed' && navigator.serviceWorker.controller) {
                  waitingWorker = installing;
                  emitSwStatus(true, true);
                }
              });
            });
            reg.update().catch(() => {});
          })
          .catch(() => {});
      });
    }
  }

  // 2. Handle app shortcut (?quick=1)
  window.addEventListener('load', () => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('quick') === '1') {
      const fab = document.querySelector('[data-action="open-quick-add"]');
      if (fab) fab.click();
    }
  });

  // 3. Language helper (reads app state lang or browser preference)
  function getLang() {
    try {
      const raw = localStorage.getItem('artorias_local_state_v12');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && (parsed.lang === 'uk' || parsed.lang === 'en')) return parsed.lang;
      }
    } catch (_) {}
    return (navigator.language || '').toLowerCase().startsWith('uk') ? 'uk' : 'en';
  }

  // 4. Cross-platform PWA Install prompt (Android/Desktop Chrome & Edge + iOS Safari A2HS hint)
  let deferredPrompt = null;
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const DISMISS_KEY = 'artorias_pwa_install_dismissed_v12';

  function createBannerShell() {
    const bar = document.createElement('div');
    bar.id = 'artorias-install-banner';
    bar.className = 'no-print';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Install Artorias App');
    bar.style.cssText = [
      'position:fixed',
      'left:16px',
      'right:16px',
      'bottom:calc(88px + env(safe-area-inset-bottom, 0px))',
      'max-width:440px',
      'margin:0 auto',
      'z-index:70',
      'display:flex',
      'align-items:center',
      'justify-content:space-between',
      'gap:10px',
      'padding:12px 14px',
      'border-radius:24px',
      'background:var(--ed-charcoal, #1e1e20)',
      'color:#ffffff',
      'border:1px solid rgba(255,255,255,0.12)',
      'box-shadow:0 16px 36px -8px rgba(0,0,0,0.42)',
      'font-size:13px',
    ].join(';');
    return bar;
  }

  function showInstallBanner() {
    if (isStandalone || sessionStorage.getItem(DISMISS_KEY)) return;
    if (document.getElementById('artorias-install-banner')) return;

    const lang = getLang();
    const subtitle = lang === 'uk' ? 'Встановіть для офлайн-доступу' : 'Install for offline access';
    const installText = lang === 'uk' ? 'Встановити' : 'Install';
    const dismissLabel = lang === 'uk' ? 'Закрити' : 'Dismiss';

    const bar = createBannerShell();
    bar.innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;min-width:0">
        <img src="./icons/icon.svg" alt="Artorias" style="width:36px;height:36px;border-radius:12px;flex-shrink:0" />
        <div style="min-width:0">
          <div style="font-weight:800;line-height:1.2">Artorias</div>
          <div style="font-size:11px;color:rgba(255,255,255,0.72)">${subtitle}</div>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:6px;flex-shrink:0">
        <button id="artorias-install-btn" style="min-height:40px;padding:0 14px;border-radius:999px;border:none;background:var(--ed-matcha,#c5d882);color:#1c1c1e;font-weight:700;font-size:12px;cursor:pointer">${installText}</button>
        <button id="artorias-install-close" aria-label="${dismissLabel}" style="min-width:40px;min-height:40px;border-radius:999px;border:1px solid rgba(255,255,255,0.2);background:transparent;color:rgba(255,255,255,0.8);font-size:13px;cursor:pointer">✕</button>
      </div>
    `;

    document.body.appendChild(bar);

    bar.querySelector('#artorias-install-btn').addEventListener('click', async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      try { await deferredPrompt.userChoice; } catch (_) {}
      deferredPrompt = null;
      bar.remove();
    });

    bar.querySelector('#artorias-install-close').addEventListener('click', () => {
      sessionStorage.setItem(DISMISS_KEY, '1');
      bar.remove();
    });
  }

  function showIosInstallHint() {
    if (isStandalone || sessionStorage.getItem(DISMISS_KEY)) return;
    if (document.getElementById('artorias-install-banner')) return;
    const ua = navigator.userAgent || '';
    const isIos = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isSafari = /Safari/i.test(ua) && !/CriOS|FxiOS|EdgiOS/i.test(ua);
    if (!isIos || !isSafari) return;

    const lang = getLang();
    const title = lang === 'uk' ? 'Додати Artorias на екран' : 'Add Artorias to Home Screen';
    const hint = lang === 'uk'
      ? 'Натисніть «Поділитися» (⬆) → «На Початковий екран»'
      : 'Tap Share (⬆) → “Add to Home Screen”';
    const dismissLabel = lang === 'uk' ? 'Закрити' : 'Dismiss';

    const bar = createBannerShell();
    bar.innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;min-width:0">
        <img src="./icons/icon.svg" alt="Artorias" style="width:36px;height:36px;border-radius:12px;flex-shrink:0" />
        <div style="min-width:0">
          <div style="font-weight:800;line-height:1.2;font-size:12px">${title}</div>
          <div style="font-size:11px;color:rgba(255,255,255,0.78);margin-top:2px">${hint}</div>
        </div>
      </div>
      <button id="artorias-install-close" aria-label="${dismissLabel}" style="min-width:40px;min-height:40px;border-radius:999px;border:1px solid rgba(255,255,255,0.2);background:transparent;color:rgba(255,255,255,0.8);font-size:13px;cursor:pointer;flex-shrink:0">✕</button>
    `;

    document.body.appendChild(bar);
    bar.querySelector('#artorias-install-close').addEventListener('click', () => {
      sessionStorage.setItem(DISMISS_KEY, '1');
      bar.remove();
    });
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    showInstallBanner();
  });

  window.addEventListener('load', () => {
    setTimeout(() => {
      if (!deferredPrompt) showIosInstallHint();
    }, 1800);
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    const bar = document.getElementById('artorias-install-banner');
    if (bar) bar.remove();
  });
})();
