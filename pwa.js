(() => {
  'use strict';
  if (!window.isSecureContext || !['https:', 'http:'].includes(location.protocol)) return;

  const panel = document.getElementById('install-panel');
  const button = document.getElementById('install-app');
  const help = document.getElementById('install-help');
  const instructions = document.getElementById('install-instructions');
  const status = document.getElementById('offline-status');
  const standalone = window.matchMedia('(display-mode: standalone)');
  const appleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let deferredPrompt = null;
  let installed = standalone.matches || navigator.standalone === true;
  let offlineReady = false;
  let cacheFailed = false;

  function updateStatus() {
    if (!navigator.onLine) {
      status.textContent = 'Нет интернета. Колода доступна; для песен нужна сеть.';
    } else if (offlineReady) {
      status.textContent = 'Колода готова к игре без интернета. Для песен нужна сеть.';
    } else if (cacheFailed) {
      status.textContent = 'Автономная работа пока недоступна в этом браузере.';
    } else {
      status.textContent = 'Подготавливаем колоду для игры без интернета…';
    }
  }

  function markInstalled() {
    installed = true;
    panel.classList.add('is-installed');
    help.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    updateStatus();
  }

  function showHelp(message) {
    instructions.textContent = message || (appleMobile
      ? 'Открой игру в Safari, нажми «Поделиться» → «На экран Домой». Если есть переключатель «Открывать как веб-приложение», включи его и нажми «Добавить».'
      : 'В меню браузера выбери «Установить приложение» или «Добавить на главный экран». Если такого пункта нет, открой ссылку в Chrome или Edge.');
    help.hidden = false;
    button.setAttribute('aria-expanded', 'true');
  }

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    markInstalled();
  });
  standalone.addEventListener?.('change', (event) => {
    if (event.matches) markInstalled();
  });
  button.addEventListener('click', async () => {
    if (!deferredPrompt) {
      if (!help.hidden) {
        help.hidden = true;
        button.setAttribute('aria-expanded', 'false');
      } else showHelp();
      return;
    }
    const prompt = deferredPrompt;
    deferredPrompt = null;
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice.outcome === 'accepted') markInstalled();
    } catch {
      showHelp();
    }
  });
  window.addEventListener('online', updateStatus);
  window.addEventListener('offline', updateStatus);
  panel.hidden = false;
  if (installed) markInstalled();
  updateStatus();

  if (!('serviceWorker' in navigator)) {
    cacheFailed = true;
    updateStatus();
    return;
  }
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
    .then(() => navigator.serviceWorker.ready)
    .then(() => {
      offlineReady = true;
      updateStatus();
    })
    .catch(() => {
      cacheFailed = true;
      updateStatus();
    });
})();
