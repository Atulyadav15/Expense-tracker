/**
 * FT.Shortcuts - Keyboard shortcuts
 */
FT.Shortcuts = (() => {
  function init() {
    document.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
      const ctrl = e.ctrlKey || e.metaKey;
      if (ctrl && e.key === 'n') { e.preventDefault(); openAddExpense(); }
      else if (ctrl && e.key === 'f') { e.preventDefault(); focusSearch(); }
      else if (ctrl && e.key === 's') { e.preventDefault(); saveCurrentForm(); }
    });
  }

  function openAddExpense() {
    FT.UI.switchTab('expenses');
    setTimeout(() => {
      const btn = document.querySelector('[data-add-expense]');
      if (btn) btn.click();
    }, 100);
  }

  function focusSearch() {
    FT.UI.switchTab('expenses');
    setTimeout(() => {
      const input = document.getElementById('expenseSearch');
      if (input) { input.focus(); input.select(); }
    }, 100);
  }

  function saveCurrentForm() {
    const form = document.querySelector('.modal-overlay.open form');
    if (form) form.requestSubmit();
  }

  return { init };
})();
