/**
 * FT.UI - Theme management, modal system, sidebar, animations
 */
FT.UI = (() => {
  let currentTab = 'dashboard';

  function init() {
    const saved = FT.Data.get('settings');
    if (saved?.theme === 'dark' || (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.setAttribute('data-theme', 'light');
    }

    initSidebar();
    initTabs();
    initModals();
    initThemeToggle();
    updateDateTime();
    setInterval(updateDateTime, 1000);
  }

  function updateDateTime() {
    const el = document.getElementById('currentDateTime');
    if (!el) return;
    const now = new Date();
    const opts = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
    const time = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    el.textContent = `${now.toLocaleDateString('en-US', opts)} | ${time}`;
  }

  function initSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebarOverlay');
    const menuBtn = document.getElementById('menuBtn');
    const closeBtn = document.getElementById('closeSidebar');

    if (menuBtn) menuBtn.addEventListener('click', () => { sidebar?.classList.add('open'); overlay?.classList.remove('hidden'); });
    if (closeBtn) closeBtn.addEventListener('click', closeSidebar);
    if (overlay) overlay.addEventListener('click', closeSidebar);

    function closeSidebar() {
      sidebar?.classList.remove('open');
      overlay?.classList.add('hidden');
    }

    document.querySelectorAll('.nav-item').forEach(item => {
      item.addEventListener('click', () => {
        const tab = item.dataset.tab;
        if (tab) switchTab(tab);
        if (window.innerWidth < 1024) closeSidebar();
      });
    });
  }

  function initTabs() {
    const hash = window.location.hash.replace('#', '');
    if (hash && document.querySelector(`[data-tab="${hash}"]`)) {
      switchTab(hash);
    }
  }

  function switchTab(tab) {
    currentTab = tab;
    document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
    const target = document.getElementById(`tab-${tab}`);
    if (target) target.classList.add('active');
    document.querySelectorAll('.nav-item').forEach(el => {
      el.classList.toggle('active', el.dataset.tab === tab);
    });
    window.location.hash = tab;

    // Update page title
    const titles = { dashboard: 'Dashboard', expenses: 'Expenses', analytics: 'Analytics', budget: 'Budget', goals: 'Goals', calendar: 'Calendar', settings: 'Settings' };
    const titleEl = document.getElementById('pageTitle');
    if (titleEl) titleEl.textContent = titles[tab] || 'Dashboard';

    if (tab === 'dashboard' && typeof FT.Dashboard !== 'undefined') FT.Dashboard.render();
    else if (tab === 'analytics' && typeof FT.Charts !== 'undefined') FT.Charts.renderAll();
    else if (tab === 'expenses' && typeof FT.Expenses !== 'undefined') FT.Expenses.render();
    else if (tab === 'budget' && typeof FT.Budget !== 'undefined') FT.Budget.render();
    else if (tab === 'goals' && typeof FT.Goals !== 'undefined') FT.Goals.render();
    else if (tab === 'calendar' && typeof FT.Calendar !== 'undefined') FT.Calendar.render();
    else if (tab === 'settings' && typeof FT.Settings !== 'undefined') FT.Settings.render();
  }

  function initModals() {
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closeModal(overlay.id);
      });
    });
    document.querySelectorAll('.modal-close').forEach(btn => {
      btn.addEventListener('click', () => {
        const modal = btn.closest('.modal-overlay');
        if (modal) closeModal(modal.id);
      });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-overlay.open').forEach(m => closeModal(m.id));
      }
    });
  }

  function openModal(id) {
    const modal = document.getElementById(id);
    if (modal) { modal.classList.add('open'); document.body.style.overflow = 'hidden'; }
  }

  function closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) { modal.classList.remove('open'); document.body.style.overflow = ''; }
  }

  function initThemeToggle() {
    syncThemeCheckbox();
    document.addEventListener('click', (e) => {
      const toggle = e.target.closest('[data-theme-toggle]');
      if (toggle) toggleTheme();
    });
  }

  function syncThemeCheckbox() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    document.querySelectorAll('#themeToggleCheckbox').forEach(cb => cb.checked = isDark);
  }

  function toggleTheme() {
    const html = document.documentElement;
    const current = html.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', next);
    const settings = FT.Data.get('settings') || FT.Data.DEFAULT_SETTINGS;
    settings.theme = next;
    FT.Data.set('settings', settings);
    syncThemeCheckbox();
    if (typeof FT.Charts !== 'undefined' && typeof FT.Charts.renderAll === 'function') FT.Charts.renderAll();
  }

  function getCurrentTab() { return currentTab; }

  return { init, switchTab, openModal, closeModal, toggleTheme, getCurrentTab, updateDateTime, syncThemeCheckbox };
})();
