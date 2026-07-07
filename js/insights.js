/**
 * FT.Insights - Smart spending insights generation
 */
FT.Insights = (() => {
  function generate() {
    const expenses = FT.Expenses?.getAll() || [];
    const insights = [];

    if (expenses.length === 0) {
      insights.push({ icon: '📊', text: 'Add your first expense to see insights!', color: '#6366f1' });
      return insights;
    }

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
    const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;

    const thisMonthExpenses = expenses.filter(e => {
      const d = new Date(e.date); return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });
    const prevMonthExpenses = expenses.filter(e => {
      const d = new Date(e.date); return d.getMonth() === prevMonth && d.getFullYear() === prevYear;
    });

    const thisTotal = thisMonthExpenses.reduce((s, e) => s + Number(e.amount), 0);
    const prevTotal = prevMonthExpenses.reduce((s, e) => s + Number(e.amount), 0);

    // Category comparison
    const cats = FT.Data.get('categories') || [];
    cats.forEach(c => {
      const thisAmt = thisMonthExpenses.filter(e => e.category === c.name).reduce((s, e) => s + Number(e.amount), 0);
      const prevAmt = prevMonthExpenses.filter(e => e.category === c.name).reduce((s, e) => s + Number(e.amount), 0);
      if (thisAmt > 0 && prevAmt > 0) {
        const diff = ((thisAmt - prevAmt) / prevAmt) * 100;
        if (Math.abs(diff) >= 15) {
          insights.push({
            icon: diff > 0 ? '📈' : '📉',
            text: `${c.name} spending ${diff > 0 ? 'increased' : 'decreased'} by ${Math.abs(Math.round(diff))}% ${diff > 0 ? '📈' : '📉'}.`,
            color: diff > 0 ? '#ef4444' : '#10b981',
          });
        }
      } else if (thisAmt > 0 && prevAmt === 0) {
        insights.push({ icon: '🆕', text: `New spending category: ${c.name} (${format(thisAmt)}).`, color: '#6366f1' });
      }
    });

    // Highest category
    const catTotals = FT.Expenses?.getCategoryTotals(currentMonth, currentYear) || [];
    if (catTotals.length > 0) {
      const top = catTotals[0];
      insights.push({ icon: top.icon || '🏆', text: `<strong>${top.name}</strong> is your highest expense this month (${format(top.total)}).`, color: '#f59e0b' });
    }

    // Savings vs budget
    const budget = FT.Budget?.getCurrentBudget() || 0;
    if (budget > 0) {
      const remaining = Math.max(0, budget - thisTotal);
      if (remaining > 0) {
        insights.push({ icon: '💰', text: `You saved <strong>${format(remaining)}</strong> this month! Keep it up!`, color: '#10b981' });
      } else {
        insights.push({ icon: '⚠️', text: `You've exceeded your monthly budget by <strong>${format(Math.abs(remaining))}</strong>.`, color: '#ef4444' });
      }
    }

    // Average daily spending
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const avgDaily = thisTotal / Math.min(now.getDate(), daysInMonth);
    insights.push({ icon: '📅', text: `Average daily spending is <strong>${format(avgDaily)}</strong>.`, color: '#3b82f6' });

    // Total transactions
    insights.push({ icon: '📋', text: `You made <strong>${thisMonthExpenses.length}</strong> transactions this month.`, color: '#8b5cf6' });

    // Month-over-month comparison
    if (prevTotal > 0) {
      const diff = ((thisTotal - prevTotal) / prevTotal) * 100;
      const absDiff = Math.abs(Math.round(diff));
      if (absDiff >= 10) {
        insights.push({
          icon: diff > 0 ? '📊' : '📊',
          text: `Overall spending ${diff > 0 ? 'increased' : 'decreased'} by <strong>${absDiff}%</strong> compared to last month.`,
          color: diff > 0 ? '#ef4444' : '#10b981',
        });
      }
    }

    return insights.slice(0, 8);
  }

  function format(n) {
    return FT.Settings?.formatCurrency?.(n) || '₹' + Number(n).toFixed(2);
  }

  function render() {
    const containers = ['insightsContainer', 'insightsContainer2'];
    const list = generate();
    const html = list.length === 0
      ? '<div class="text-muted text-sm">No insights available yet.</div>'
      : list.map(ins => `
          <div class="insight-card" style="animation:fadeIn 0.4s ease-out forwards;animation-delay:${list.indexOf(ins) * 0.08}s;opacity:0">
            <div class="insight-icon" style="background:${ins.color}20;color:${ins.color};font-size:1.2rem">${ins.icon}</div>
            <div class="insight-text">${ins.text}</div>
          </div>
        `).join('');
    containers.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = html;
    });
  }

  return { generate, render };
})();
