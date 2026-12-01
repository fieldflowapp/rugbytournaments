(() => {
  if (window.top !== window.self || new URLSearchParams(location.search).get('prueba') === '1') return;
  const {app, icon} = document.currentScript.dataset;
  const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let offer;
  let banner;
  let dismissed = false;
  const key = 'cda-install-dismissed:' + app;
  try { dismissed = sessionStorage.getItem(key) === '1'; } catch {}
  function close() { banner?.remove(); banner = null; }
  function show() {
    if (installed() || dismissed || banner || (!ios && !offer)) return;
    banner = document.createElement('aside');
    banner.setAttribute('aria-label', 'Instalar ' + app);
    banner.style.cssText = 'background:#fff;color:#102641;display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:12px max(16px,calc((100% - 920px)/2));border-bottom:1px solid #ccd4dd;font:15px/1.4 system-ui';
    const image = new Image(42,42);
    image.src = icon; image.alt = ''; image.style.borderRadius = '9px';
    const label = document.createElement('strong');
    label.textContent = 'Instalar ' + app;
    banner.append(image,label);
    if (offer) {
      const button = document.createElement('button');
      button.textContent = 'Instalar';
      button.onclick = async () => {
        const prompt = offer; offer = null; close();
        try { await prompt.prompt(); await prompt.userChoice; } catch {}
      };
      banner.append(button);
    } else {
      const hint = document.createElement('span');
      hint.textContent = 'En Safari, toca Compartir y luego Agregar a inicio.';
      banner.append(hint);
    }
    const hide = document.createElement('button');
    hide.textContent = 'Ahora no';
    hide.onclick = () => { dismissed = true; try { sessionStorage.setItem(key,'1'); } catch {} close(); };
    banner.append(hide);
    document.body.prepend(banner);
  }
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault(); offer = event; close(); show();
  });
  window.addEventListener('appinstalled', () => { offer = null; close(); });
  show();
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(registration => {
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) registration.update().catch(() => {});
      });
    }).catch(error => console.warn('Instalación CDA',error));
  }
})();