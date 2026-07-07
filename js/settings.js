/**
 * FT.Settings - User settings (theme, currency, language, reset, import/export)
 */
FT.Settings = (() => {
  const CURRENCIES = {
    INR: { symbol: '₹', locale: 'en-IN', label: 'Indian Rupee (₹)' },
    USD: { symbol: '$', locale: 'en-US', label: 'US Dollar ($)' },
    EUR: { symbol: '€', locale: 'de-DE', label: 'Euro (€)' },
    GBP: { symbol: '£', locale: 'en-GB', label: 'British Pound (£)' },
    JPY: { symbol: '¥', locale: 'ja-JP', label: 'Japanese Yen (¥)' },
  };

  const LANGUAGES = {
    en: 'English',
    hi: 'हिन्दी (Hindi)',
    es: 'Español',
    fr: 'Français',
  };

  function get() { return FT.Data.get('settings') || FT.Data.DEFAULT_SETTINGS; }

  function update(key, value) {
    const s = get();
    s[key] = value;
    FT.Data.set('settings', s);
    if (key === 'theme') {
      document.documentElement.setAttribute('data-theme', value);
      // Sync sidebar toggle checkbox
      document.querySelectorAll('#themeToggleCheckbox').forEach(cb => cb.checked = value === 'dark');
    }
    FT.Notify.success('Settings updated!');
  }

  function formatCurrency(amount) {
    const s = get();
    const curr = CURRENCIES[s.currency || 'INR'];
    try {
      return new Intl.NumberFormat(curr.locale, { style: 'currency', currency: s.currency || 'INR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(amount);
    } catch {
      return curr.symbol + Number(amount).toLocaleString('en-IN');
    }
  }

  function resetData() {
    if (confirm('Are you sure? This will delete ALL your data!')) {
      FT.Data.resetAll();
      FT.Notify.success('All data has been reset.');
      setTimeout(() => location.reload(), 500);
    }
  }

  function exportJSON() {
    const data = {
      expenses: FT.Expenses?.getAll() || [],
      budget: FT.Data.get('budget') || {},
      goals: FT.Goals?.getAll() || [],
      categories: FT.Data.get('categories') || [],
      settings: get(),
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    downloadBlob(blob, `finance-tracker-backup-${new Date().toISOString().split('T')[0]}.json`);
    FT.Notify.success('Data exported as JSON!');
  }

  function importJSON(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        if (data.expenses) FT.Data.set('expenses', data.expenses);
        if (data.budget) FT.Data.set('budget', data.budget);
        if (data.goals) FT.Data.set('goals', data.goals);
        if (data.categories) FT.Data.set('categories', data.categories);
        if (data.settings) FT.Data.set('settings', data.settings);
        FT.Notify.success('Data imported successfully!');
        setTimeout(() => location.reload(), 500);
      } catch {
        FT.Notify.error('Invalid file format.');
      }
    };
    reader.readAsText(file);
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  }

  function render() {
    const settings = get();
    // Theme
    const themeSelect = document.getElementById('settingTheme');
    if (themeSelect) themeSelect.value = settings.theme || 'light';
    // Currency
    const currencySelect = document.getElementById('settingCurrency');
    if (currencySelect) {
      currencySelect.innerHTML = Object.entries(CURRENCIES).map(([k, v]) =>
        `<option value="${k}" ${(settings.currency || 'INR') === k ? 'selected' : ''}>${v.label}</option>`
      ).join('');
    }
    // Language
    const langSelect = document.getElementById('settingLanguage');
    if (langSelect) {
      langSelect.innerHTML = Object.entries(LANGUAGES).map(([k, v]) =>
        `<option value="${k}" ${(settings.language || 'en') === k ? 'selected' : ''}>${v}</option>`
      ).join('');
    }

    // Event listeners
    if (themeSelect) themeSelect.addEventListener('change', () => update('theme', themeSelect.value));
    if (currencySelect) currencySelect.addEventListener('change', () => update('currency', currencySelect.value));
    if (langSelect) langSelect.addEventListener('change', () => update('language', langSelect.value));

    // Reset data
    const resetBtn = document.getElementById('resetDataBtn');
    if (resetBtn) resetBtn.addEventListener('click', resetData);

    // Export JSON
    const exportBtn = document.getElementById('exportJsonBtn');
    if (exportBtn) exportBtn.addEventListener('click', exportJSON);

    // Import JSON
    const importInput = document.getElementById('importJsonInput');
    const importBtn = document.getElementById('importJsonBtn');
    if (importBtn && importInput) {
      importBtn.addEventListener('click', () => importInput.click());
      importInput.addEventListener('change', (e) => {
        if (e.target.files[0]) { importJSON(e.target.files[0]); e.target.value = ''; }
      });
    }
  }

  return { get, update, formatCurrency, render, exportJSON, importJSON, resetData, CURRENCIES };
})();
