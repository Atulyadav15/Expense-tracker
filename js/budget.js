/**
 * FT.Budget - Budget management with progress ring
 */
FT.Budget = (() => {
  function getBudgets() { return FT.Data.get('budget') || {}; }

  function saveBudgets(b) { FT.Data.set('budget', b); }

  function setBudget(month, year, amount) {
    const b = getBudgets();
    const key = `${year}-${month}`;
    b[key] = Number(amount);
    saveBudgets(b);
    FT.Notify.success(`Budget set to ${FT.Settings?.formatCurrency?.(amount) || '₹' + Number(amount).toFixed(2)}`);
  }

  function getBudget(month, year) {
    const y = year || new Date().getFullYear();
    const b = getBudgets();
    return b[`${y}-${month}`] || 0;
  }

  function getCurrentBudget() {
    const now = new Date();
    return getBudget(now.getMonth(), now.getFullYear());
  }

  function getSpending(month, year) {
    return FT.Expenses?.getMonthlyTotal(month, year) || 0;
  }

  function getStatus(month, year) {
    const y = year ?? new Date().getFullYear();
    const m = month ?? new Date().getMonth();
    const budget = getBudget(m, y);
    const spent = getSpending(m, y);
    if (!budget) return { budget: 0, spent, percent: 0, remaining: 0, label: 'No Budget', level: 'none' };
    const percent = Math.min(100, (spent / budget) * 100);
    const remaining = Math.max(0, budget - spent);
    let level = 'safe';
    if (percent >= 100) level = 'danger';
    else if (percent >= 80) level = 'warning';
    return { budget, spent, percent, remaining, level, label: level === 'danger' ? 'Over Budget!' : level === 'warning' ? 'Warning!' : 'On Track' };
  }

  // Renders the budget section on the Budget tab (uses budget-specific IDs)
  function render() {
    const now = new Date();
    const month = now.getMonth();
    const year = now.getFullYear();
    const status = getStatus(month, year);

    const el = document.getElementById('budgetRing');
    if (el) renderRing(el, status);
    const bar = document.getElementById('budgetProgressBar');
    if (bar) renderBar(bar, status);
    const info = document.getElementById('budgetInfo');
    if (info) renderInfo(info, status);
    const noBudget = document.getElementById('noBudgetMsg');
    if (noBudget) noBudget.classList.toggle('hidden', status.budget > 0);
    const container = document.getElementById('budgetProgressContainer');
    if (container) container.classList.toggle('hidden', status.budget === 0);
    const warning = document.getElementById('budgetWarning');
    if (warning) warning.classList.toggle('hidden', status.level !== 'warning');
    const alert = document.getElementById('budgetAlert');
    if (alert) alert.classList.toggle('hidden', status.level !== 'danger');
  }

  // Renders the mini budget widget on the Dashboard (uses dash-prefixed IDs)
  function renderDashboard() {
    const now = new Date();
    const month = now.getMonth();
    const year = now.getFullYear();
    const status = getStatus(month, year);

    const el = document.getElementById('dashBudgetRing');
    if (el) renderRing(el, status);
    const noBudget = document.getElementById('dashNoBudgetMsg');
    if (noBudget) noBudget.classList.toggle('hidden', status.budget > 0);
    const info = document.getElementById('dashBudgetInfo');
    if (info) renderInfo(info, status);
    const container = document.getElementById('dashBudgetProgressContainer');
    if (container) container.classList.toggle('hidden', status.budget === 0);
    const bar = document.getElementById('dashBudgetProgressBar');
    if (bar) renderBar(bar, status);
  }

  function renderRing(el, status) {
    if (status.level === 'none') { el.innerHTML = '<div class="text-muted text-sm" style="padding:40px 0">No budget set</div>'; return; }
    const size = 140;
    const stroke = 8;
    const r = (size - stroke) / 2;
    const circ = 2 * Math.PI * r;
    const offset = circ - (status.percent / 100) * circ;
    const colors = { safe: 'var(--success)', warning: 'var(--warning)', danger: 'var(--danger)' };
    el.innerHTML = `
      <div class="progress-ring-container" style="width:${size}px;height:${size}px">
        <svg class="progress-ring" width="${size}" height="${size}">
          <circle class="bg-circle" cx="${size/2}" cy="${size/2}" r="${r}"/>
          <circle class="fg-circle" cx="${size/2}" cy="${size/2}" r="${r}"
            stroke="${colors[status.level] || 'var(--primary)'}"
            stroke-dasharray="${circ}" stroke-dashoffset="${offset}"/>
        </svg>
        <div class="progress-ring-text">
          ${Math.round(status.percent)}<small>%</small>
        </div>
      </div>
    `;
  }

  function renderBar(el, status) {
    const colors = { safe: 'success', warning: 'warning', danger: 'danger' };
    el.className = `progress-bar-fill ${colors[status.level] || 'success'}`;
    el.style.width = `${status.percent}%`;
    el.setAttribute('aria-valuenow', status.percent);
    el.setAttribute('aria-valuemin', '0');
    el.setAttribute('aria-valuemax', '100');
  }

  function renderInfo(el, status) {
    const fmt = (n) => FT.Settings?.formatCurrency?.(n) || '₹' + Number(n).toFixed(2);
    if (!status.budget) { el.innerHTML = '<div class="text-muted text-sm text-center" style="padding:16px 0">Set a budget to track your spending.</div>'; return; }
    el.innerHTML = `
      <div class="flex justify-between items-center mb-2">
        <span class="text-muted text-sm">Spent</span>
        <span class="font-semibold">${fmt(status.spent)}</span>
      </div>
      <div class="flex justify-between items-center mb-2">
        <span class="text-muted text-sm">Budget</span>
        <span class="font-semibold">${fmt(status.budget)}</span>
      </div>
      <div class="flex justify-between items-center">
        <span class="text-muted text-sm">Remaining</span>
        <span class="font-semibold" style="color:${status.remaining > 0 ? 'var(--success)' : 'var(--danger)'}">${fmt(status.remaining)}</span>
      </div>
      <div class="mt-4" style="padding:10px 14px;border-radius:10px;background:var(--primary-glass);text-align:center;font-size:0.85rem;font-weight:600;color:var(--primary)">
        <i class="fas fa-${status.level === 'danger' ? 'exclamation-circle' : status.level === 'warning' ? 'exclamation-triangle' : 'check-circle'}"></i>
        ${status.label}
      </div>
    `;
  }

  return { setBudget, getBudget, getCurrentBudget, getStatus, render, renderDashboard };
})();
