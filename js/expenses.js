/**
 * FT.Expenses - CRUD, filters, search, sort, pagination
 */
FT.Expenses = (() => {
  let currentPage = 1;
  const PER_PAGE = 10;

  function getAll() { return FT.Data.get('expenses') || []; }

  function save(all) { FT.Data.set('expenses', all); }

  function add(data) {
    const all = getAll();
    all.push({ id: crypto.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2), ...data, createdAt: new Date().toISOString() });
    save(all);
    FT.Notify.success('Expense added successfully!');
    return all;
  }

  function update(id, data) {
    const all = getAll();
    const idx = all.findIndex(e => e.id === id);
    if (idx > -1) { all[idx] = { ...all[idx], ...data }; save(all); FT.Notify.success('Expense updated!'); }
    return all;
  }

  function remove(id) {
    let all = getAll();
    all = all.filter(e => e.id !== id);
    save(all);
    FT.Notify.success('Expense deleted.');
    return all;
  }

  function duplicate(id) {
    const all = getAll();
    const found = all.find(e => e.id === id);
    if (found) {
      const copy = { ...found, id: crypto.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2), description: found.description + ' (copy)', createdAt: new Date().toISOString() };
      all.push(copy);
      save(all);
      FT.Notify.success('Expense duplicated!');
    }
    return all;
  }

  function getFiltered(filters = {}) {
    let list = getAll();
    const { search, category, month, year, dateFrom, dateTo, sort } = filters;

    if (search) {
      const q = search.toLowerCase();
      list = list.filter(e => e.description?.toLowerCase().includes(q) || e.category?.toLowerCase().includes(q));
    }
    if (category && category !== 'all') list = list.filter(e => e.category === category);
    if (month !== undefined && month !== '' && month !== 'all') {
      list = list.filter(e => new Date(e.date).getMonth() === parseInt(month));
    }
    if (year) list = list.filter(e => new Date(e.date).getFullYear() === parseInt(year));
    if (dateFrom) list = list.filter(e => new Date(e.date) >= new Date(dateFrom));
    if (dateTo) list = list.filter(e => new Date(e.date) <= new Date(dateTo + 'T23:59:59'));

    const sortMap = {
      'date-desc': (a, b) => new Date(b.date) - new Date(a.date),
      'date-asc': (a, b) => new Date(a.date) - new Date(b.date),
      'amount-desc': (a, b) => b.amount - a.amount,
      'amount-asc': (a, b) => a.amount - b.amount,
      'alpha-asc': (a, b) => (a.description || '').localeCompare(b.description || ''),
      'alpha-desc': (a, b) => (b.description || '').localeCompare(a.description || ''),
    };
    if (sort && sortMap[sort]) list.sort(sortMap[sort]);
    else list.sort((a, b) => new Date(b.date) - new Date(a.date));

    return list;
  }

  function getPaginated(list, page = 1) {
    const total = list.length;
    const pages = Math.max(1, Math.ceil(total / PER_PAGE));
    const start = (page - 1) * PER_PAGE;
    const items = list.slice(start, start + PER_PAGE);
    return { items, total, pages, page, start, end: start + items.length };
  }

  function render() {
    const search = document.getElementById('expenseSearch')?.value || '';
    const category = document.getElementById('filterCategory')?.value || 'all';
    const month = document.getElementById('filterMonth')?.value || 'all';
    const sort = document.getElementById('sortExpenses')?.value || 'date-desc';

    const filtered = getFiltered({ search, category, month, sort });
    const paginated = getPaginated(filtered, currentPage);
    renderTable(paginated);
    renderPagination(paginated);
    updateStats();
  }

  function renderTable(p) {
    const tbody = document.getElementById('expenseTableBody');
    const empty = document.getElementById('emptyState');
    if (!tbody) return;

    tbody.innerHTML = '';
    if (p.items.length === 0) {
      if (empty) empty.classList.remove('hidden');
      return;
    }
    if (empty) empty.classList.add('hidden');

    p.items.forEach(e => {
      const cat = FT.Data.get('categories')?.find(c => c.name === e.category);
      const icon = cat?.icon || '📦';
      const color = cat?.color || '#64748b';
      const tr = document.createElement('tr');
      tr.setAttribute('role', 'row');
      tr.innerHTML = `
        <td><span style="font-size:1.1rem">${icon}</span></td>
        <td>${e.category || 'Other'}</td>
        <td class="truncate" style="max-width:180px" title="${e.description}">${e.description}</td>
        <td class="font-semibold">${FT.Settings?.formatCurrency?.(e.amount) || FT.Utils?.formatCurrency?.(e.amount) || '₹' + Number(e.amount).toFixed(2)}</td>
        <td class="text-muted text-sm">${formatDate(e.date)}</td>
        <td>
          <div class="flex gap-1" style="justify-content:flex-end">
            <button class="btn btn-ghost btn-sm btn-icon" data-duplicate="${e.id}" aria-label="Duplicate expense" title="Duplicate"><i class="fas fa-copy"></i></button>
            <button class="btn btn-ghost btn-sm btn-icon" data-edit="${e.id}" aria-label="Edit expense" title="Edit"><i class="fas fa-pen"></i></button>
            <button class="btn btn-ghost btn-sm btn-icon" data-delete="${e.id}" aria-label="Delete expense" title="Delete" style="color:var(--danger)"><i class="fas fa-trash"></i></button>
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    });

    tbody.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => editExpense(b.dataset.edit)));
    tbody.querySelectorAll('[data-delete]').forEach(b => b.addEventListener('click', () => { if (confirm('Delete this expense?')) { remove(b.dataset.delete); render(); FT.Dashboard?.render(); FT.Charts?.renderAll(); } }));
    tbody.querySelectorAll('[data-duplicate]').forEach(b => b.addEventListener('click', () => { duplicate(b.dataset.duplicate); render(); FT.Dashboard?.render(); FT.Charts?.renderAll(); }));
  }

  function renderPagination(p) {
    const container = document.getElementById('pagination');
    if (!container) return;
    if (p.pages <= 1) { container.innerHTML = ''; return; }
    let html = '';
    const prev = p.page > 1 ? p.page - 1 : 1;
    const next = p.page < p.pages ? p.page + 1 : p.pages;
    html += `<button class="page-btn" data-page="${prev}" ${p.page <= 1 ? 'disabled style="opacity:0.4"' : ''} aria-label="Previous page"><i class="fas fa-chevron-left"></i></button>`;
    for (let i = 1; i <= p.pages; i++) {
      html += `<button class="page-btn ${i === p.page ? 'active' : ''}" data-page="${i}">${i}</button>`;
    }
    html += `<button class="page-btn" data-page="${next}" ${p.page >= p.pages ? 'disabled style="opacity:0.4"' : ''} aria-label="Next page"><i class="fas fa-chevron-right"></i></button>`;
    container.innerHTML = html;
    container.querySelectorAll('.page-btn:not([disabled])').forEach(btn => {
      btn.addEventListener('click', () => { currentPage = parseInt(btn.dataset.page); render(); });
    });
  }

  function formatDate(dateStr) {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function updateStats() {
    const all = getAll();
    const total = all.reduce((s, e) => s + Number(e.amount), 0);
    const el = document.getElementById('totalExpenseCount');
    if (el) el.textContent = all.length;
  }

  function getMonthlyTotal(month, year) {
    const y = year || new Date().getFullYear();
    return getAll().filter(e => {
      const d = new Date(e.date);
      return d.getMonth() === month && d.getFullYear() === y;
    }).reduce((s, e) => s + Number(e.amount), 0);
  }

  function getDailyExpenses(date) {
    const d = new Date(date);
    return getAll().filter(e => {
      const ed = new Date(e.date);
      return ed.getFullYear() === d.getFullYear() && ed.getMonth() === d.getMonth() && ed.getDate() === d.getDate();
    });
  }

  function getCategoryTotals(month, year) {
    const y = year || new Date().getFullYear();
    const list = month !== undefined ? getAll().filter(e => {
      const d = new Date(e.date); return d.getMonth() === month && d.getFullYear() === y;
    }) : getAll();
    const cats = FT.Data.get('categories') || [];
    return cats.map(c => ({
      name: c.name,
      icon: c.icon,
      color: c.color,
      total: list.filter(e => e.category === c.name).reduce((s, e) => s + Number(e.amount), 0)
    })).filter(c => c.total > 0).sort((a, b) => b.total - a.total);
  }

  function editExpense(id) {
    const e = getAll().find(x => x.id === id);
    if (!e) return;
    document.getElementById('expenseId').value = e.id;
    document.getElementById('expenseDescription').value = e.description || '';
    document.getElementById('expenseAmount').value = e.amount;
    document.getElementById('expenseCategory').value = e.category || '';
    document.getElementById('expenseDate').value = e.date;
    document.querySelector('#expenseModal .modal-header h2').innerHTML = '<i class="fas fa-pen" style="margin-right:8px;color:var(--primary)"></i>Edit Expense';
    FT.UI.openModal('expenseModal');
  }

  function openAddModal() {
    document.getElementById('expenseId').value = '';
    document.getElementById('expenseDescription').value = '';
    document.getElementById('expenseAmount').value = '';
    document.getElementById('expenseCategory').value = '';
    document.getElementById('expenseDate').value = new Date().toISOString().split('T')[0];
    document.querySelector('#expenseModal .modal-header h2').innerHTML = '<i class="fas fa-plus-circle" style="margin-right:8px;color:var(--primary)"></i>Add Expense';
    FT.UI.openModal('expenseModal');
  }

  function resetPage() { currentPage = 1; }

  return { getAll, add, update, remove, duplicate, getFiltered, getPaginated, render, getMonthlyTotal, getDailyExpenses, getCategoryTotals, openAddModal, editExpense, resetPage, get currentPage() { return currentPage; }, set currentPage(v) { currentPage = v; } };
})();
