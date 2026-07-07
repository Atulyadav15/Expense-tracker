/**
 * FT.Calendar - Calendar view with expense indicators
 */
FT.Calendar = (() => {
  let currentMonth, currentYear;

  function render(month, year) {
    const now = new Date();
    currentMonth = month ?? now.getMonth();
    currentYear = year ?? now.getFullYear();
    const container = document.getElementById('calendarView');
    if (!container) return;

    const firstDay = new Date(currentYear, currentMonth, 1).getDay();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(currentYear, currentMonth, 0).getDate();
    const monthName = new Date(currentYear, currentMonth).toLocaleString('en-US', { month: 'long', year: 'numeric' });

    const allExpenses = FT.Expenses?.getAll() || [];
    const fmt = (n) => FT.Settings?.formatCurrency?.(n) || '₹' + Number(n).toFixed(2);

    let html = `
      <div class="flex items-center justify-between mb-4">
        <button id="calPrev" class="btn btn-ghost btn-sm"><i class="fas fa-chevron-left"></i></button>
        <h3 style="font-size:1.1rem;font-weight:600">${monthName}</h3>
        <button id="calNext" class="btn btn-ghost btn-sm"><i class="fas fa-chevron-right"></i></button>
      </div>
      <div class="calendar-header">
        <span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span>
      </div>
      <div class="calendar-grid" role="grid" aria-label="Calendar for ${monthName}">
    `;

    // Previous month days
    for (let i = firstDay - 1; i >= 0; i--) {
      const day = daysInPrevMonth - i;
      const dateStr = `${currentYear}-${String(currentMonth === 0 ? 11 : currentMonth - 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayExpenses = allExpenses.filter(e => e.date === dateStr);
      const total = dayExpenses.reduce((s, e) => s + Number(e.amount), 0);
      html += `<div class="calendar-day other-month" role="gridcell">${day}${total > 0 ? `<div class="day-amount">${fmt(total)}</div>` : ''}</div>`;
    }

    // Current month days
    const today = new Date();
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayExpenses = allExpenses.filter(e => e.date === dateStr);
      const total = dayExpenses.reduce((s, e) => s + Number(e.amount), 0);
      const isToday = d === today.getDate() && currentMonth === today.getMonth() && currentYear === today.getFullYear();
      const hasExpenses = dayExpenses.length > 0;
      const cls = `calendar-day ${isToday ? 'today' : ''} ${hasExpenses ? 'has-expenses' : ''}`;
      html += `<div class="${cls}" role="gridcell" data-date="${dateStr}" ${hasExpenses ? `title="${dayExpenses.length} expense(s): ${fmt(total)}"` : ''}>
        ${d}${total > 0 ? `<div class="day-amount">${fmt(total)}</div>` : ''}
      </div>`;
    }

    // Next month padding
    const totalCells = firstDay + daysInMonth;
    const remaining = (7 - (totalCells % 7)) % 7;
    for (let d = 1; d <= remaining; d++) {
      const dateStr = `${currentYear}-${String(currentMonth + 2).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayExpenses = allExpenses.filter(e => e.date === dateStr);
      const total = dayExpenses.reduce((s, e) => s + Number(e.amount), 0);
      html += `<div class="calendar-day other-month" role="gridcell">${d}${total > 0 ? `<div class="day-amount">${fmt(total)}</div>` : ''}</div>`;
    }

    html += '</div>';
    container.innerHTML = html;

    // Click on day with expenses
    container.querySelectorAll('.calendar-day[data-date]').forEach(el => {
      el.addEventListener('click', () => {
        const date = el.dataset.date;
        const dayExpenses = allExpenses.filter(e => e.date === date);
        if (dayExpenses.length > 0) {
          showDayExpenses(date, dayExpenses);
        }
      });
    });

    // Navigation
    const prevBtn = document.getElementById('calPrev');
    const nextBtn = document.getElementById('calNext');
    if (prevBtn) prevBtn.addEventListener('click', () => {
      currentMonth--;
      if (currentMonth < 0) { currentMonth = 11; currentYear--; }
      render(currentMonth, currentYear);
    });
    if (nextBtn) nextBtn.addEventListener('click', () => {
      currentMonth++;
      if (currentMonth > 11) { currentMonth = 0; currentYear++; }
      render(currentMonth, currentYear);
    });
  }

  function showDayExpenses(date, expenses) {
    const fmt = (n) => FT.Settings?.formatCurrency?.(n) || '₹' + Number(n).toFixed(2);
    const modal = document.getElementById('calendarModal');
    if (!modal) return;
    const body = modal.querySelector('.modal-body');
    const d = new Date(date);
    modal.querySelector('.modal-header h2').innerHTML = `<i class="fas fa-calendar-day" style="margin-right:8px;color:var(--primary)"></i>${d.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`;
    body.innerHTML = expenses.map(e => `
      <div class="flex items-center justify-between" style="padding:10px 0;border-bottom:1px solid var(--border)">
        <div class="flex items-center gap-2">
          <span style="font-size:1.2rem">${FT.Data.get('categories')?.find(c => c.name === e.category)?.icon || '📦'}</span>
          <div>
            <div style="font-weight:500;font-size:0.9rem">${e.description}</div>
            <div style="font-size:0.75rem;color:var(--text-muted)">${e.category}</div>
          </div>
        </div>
        <span class="font-semibold">${fmt(e.amount)}</span>
      </div>
    `).join('');
    const total = expenses.reduce((s, e) => s + Number(e.amount), 0);
    body.innerHTML += `<div class="flex justify-between font-semibold" style="padding:12px 0"><span>Total</span><span>${fmt(total)}</span></div>`;
    FT.UI.openModal('calendarModal');
  }

  return { render };
})();
