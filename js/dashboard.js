/**
 * FT.Dashboard - Dashboard rendering with stat cards, recent transactions, insights
 */
FT.Dashboard = (() => {
  function render() {
    renderStats();
    renderRecentTransactions();
    renderTopCategories();
    FT.Insights?.render();
    FT.Budget?.renderDashboard();
  }

  function renderStats() {
    const all = FT.Expenses?.getAll() || [];
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const todayTotal = all.filter(e => e.date === todayStr).reduce((s, e) => s + Number(e.amount), 0);
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay());
    const weekTotal = all.filter(e => {
      const d = new Date(e.date);
      return d >= weekStart && d <= now && d.getMonth() === currentMonth;
    }).reduce((s, e) => s + Number(e.amount), 0);
    const monthTotal = all.filter(e => {
      const d = new Date(e.date);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    }).reduce((s, e) => s + Number(e.amount), 0);

    const daysPassed = now.getDate();
    const avgDaily = daysPassed > 0 ? monthTotal / daysPassed : 0;
    const highest = all.length > 0 ? Math.max(...all.map(e => Number(e.amount))) : 0;
    const count = all.length;
    const budget = FT.Budget?.getCurrentBudget() || 0;
    const remaining = Math.max(0, budget - monthTotal);
    const fmt = (n) => FT.Settings?.formatCurrency?.(n) || '₹' + Number(n).toFixed(2);

    setText('todayExpenses', fmt(todayTotal));
    setText('weeklyExpenses', fmt(weekTotal));
    setText('monthlyExpenses', fmt(monthTotal));
    setText('avgDailyExpense', fmt(avgDaily));
    setText('highestExpense', fmt(highest));
    setText('totalTransactions', count);
    setText('totalExpenses', fmt(all.reduce((s, e) => s + Number(e.amount), 0)));
    setText('monthlyBudget2', budget ? fmt(budget) : 'Not set');
    setText('remainingBudget2', budget ? fmt(remaining) : 'N/A');
  }

  function setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  function renderRecentTransactions() {
    const container = document.getElementById('recentTransactions');
    if (!container) return;
    const all = FT.Expenses?.getAll() || [];
    const recent = all.sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);
    if (recent.length === 0) {
      container.innerHTML = `<div class="empty-state" style="padding:30px">
        <div class="empty-icon"><i class="fas fa-receipt"></i></div>
        <h3>No transactions yet</h3>
        <p>Add your first expense to start tracking!</p>
      </div>`;
      return;
    }
    const fmt = (n) => FT.Settings?.formatCurrency?.(n) || '₹' + Number(n).toFixed(2);
    container.innerHTML = recent.map(e => {
      const cat = FT.Data.get('categories')?.find(c => c.name === e.category);
      const icon = cat?.icon || '📦';
      const color = cat?.color || '#64748b';
      return `
        <div class="flex items-center justify-between" style="padding:10px 0;border-bottom:1px solid var(--border)">
          <div class="flex items-center gap-3">
            <div style="width:36px;height:36px;border-radius:10px;background:${color}18;display:flex;align-items:center;justify-content:center;font-size:1rem">${icon}</div>
            <div>
              <div style="font-weight:500;font-size:0.85rem">${e.description}</div>
              <div style="font-size:0.7rem;color:var(--text-muted)">${new Date(e.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} · ${e.category}</div>
            </div>
          </div>
          <span class="font-semibold" style="font-size:0.9rem">${fmt(e.amount)}</span>
        </div>
      `;
    }).join('');
  }

  function renderTopCategories() {
    const container = document.getElementById('topCategories');
    if (!container) return;
    const cats = FT.Expenses?.getCategoryTotals(new Date().getMonth()) || [];
    if (cats.length === 0) {
      container.innerHTML = '<div class="text-muted text-sm" style="padding:16px;text-align:center">No spending this month</div>';
      return;
    }
    const fmt = (n) => FT.Settings?.formatCurrency?.(n) || '₹' + Number(n).toFixed(2);
    const maxTotal = cats[0]?.total || 1;
    container.innerHTML = cats.slice(0, 5).map(c => {
      const pct = (c.total / maxTotal) * 100;
      return `
        <div class="mb-3">
          <div class="flex justify-between items-center mb-1">
            <span style="font-size:0.8rem;font-weight:500">${c.icon} ${c.name}</span>
            <span style="font-size:0.8rem;font-weight:600">${fmt(c.total)}</span>
          </div>
          <div class="progress-bar-track" style="height:5px">
            <div class="progress-bar-fill" style="width:${pct}%;background:${c.color}"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  function getWelcomeMessage() {
    const h = new Date().getHours();
    if (h < 12) return 'Good Morning ☀️';
    if (h < 17) return 'Good Afternoon 🌤️';
    if (h < 21) return 'Good Evening 🌅';
    return 'Good Night 🌙';
  }

  return { render, getWelcomeMessage };
})();
