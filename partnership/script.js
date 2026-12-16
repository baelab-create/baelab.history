(() => {
  'use strict';
  document.documentElement.classList.add('js');
  const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
  const panels = Array.from(document.querySelectorAll('[role="tabpanel"]'));
  const ids = new Set(panels.map(panel => panel.id));
  const tabBar = document.querySelector('.tab-bar');
  const updateTabBarHeight = () => document.documentElement.style.setProperty('--tab-bar-height', tabBar.offsetHeight + 'px');
  updateTabBarHeight();
  new ResizeObserver(updateTabBarHeight).observe(tabBar);
  const selectedId = () => tabs.find(tab => tab.getAttribute('aria-selected') === 'true').getAttribute('aria-controls');
  let scrollRequest = 0;
  let entryUntouched = true;
  function scrollToTabStart(id) {
    const request = ++scrollRequest;
    const align = () => {
      if (request !== scrollRequest) return;
      const top = id === 'about' ? 0 : document.getElementById(id).getBoundingClientRect().top + window.scrollY - tabBar.offsetHeight - 12;
      window.scrollTo({ top: Math.max(0, top), behavior: 'instant' });
    };
    align();
    requestAnimationFrame(align);
    if (document.fonts) document.fonts.ready.then(align);
  }
  ['pointerdown', 'keydown', 'wheel', 'touchmove'].forEach(type => {
    window.addEventListener(type, () => { entryUntouched = false; scrollRequest++; }, { passive: true, capture: true });
  });
  function selectTab(id, { updateHash = false, scroll = false, focus = false } = {}) {
    if (!ids.has(id)) return;
    tabs.forEach(tab => {
      const selected = tab.getAttribute('aria-controls') === id;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      if (selected && focus) tab.focus({ preventScroll: true });
    });
    panels.forEach(panel => { panel.hidden = panel.id !== id; });
    if (updateHash && location.hash !== '#' + id) history.pushState(null, '', '#' + id);
    if (scroll) scrollToTabStart(id);
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', event => { event.preventDefault(); selectTab(tab.getAttribute('aria-controls'), { updateHash: true, scroll: true }); });
    tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length - 1;
      if (next !== undefined) { event.preventDefault(); selectTab(tabs[next].getAttribute('aria-controls'), { updateHash: true, focus: true, scroll: true }); }
    });
  });
  document.querySelectorAll('[data-tab-link]').forEach(link => link.addEventListener('click', event => {
    event.preventDefault(); selectTab(link.dataset.tabLink, { updateHash: true, scroll: true });
  }));
  function onHashChange() {
    const id = location.hash.slice(1);
    if (ids.has(id)) selectTab(id, { scroll: true });
    else if (!id || id === 'top') selectTab('about', { scroll: true });
  }
  window.addEventListener('hashchange', onHashChange);
  function resetEntry() {
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    selectTab('about', { scroll: true });
  }
  resetEntry();
  window.addEventListener('pageshow', event => {
    if (event.persisted || entryUntouched) resetEntry();
  });
  const canonical = 'https://baelab-create.github.io/baelab.history/partnership/';
  let toastTimer;
  const toast = document.getElementById('toast');
  function notify(message) { clearTimeout(toastTimer); toast.textContent = message; toast.classList.add('show'); toastTimer = setTimeout(() => toast.classList.remove('show'), 3500); }
  document.querySelectorAll('[data-share]').forEach(button => button.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(canonical); notify('소개 링크를 복사했습니다. 그대로 전달해 주세요.'); }
    catch {
      const dialog = document.getElementById('share-dialog');
      const input = document.getElementById('share-url');
      input.value = canonical;
      dialog.showModal();
      input.focus(); input.select();
    }
  }));
  document.getElementById('print-button').addEventListener('click', () => window.print());
  let beforePrintId;
  window.addEventListener('beforeprint', () => { beforePrintId = selectedId(); panels.forEach(panel => { panel.hidden = false; }); });
  window.addEventListener('afterprint', () => selectTab(beforePrintId || 'about'));
})();
