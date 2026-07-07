/**
 * FT.App - Main application entry point
 */
FT.App = (() => {
  let initialized = false;

  function init() {
    if (initialized) return;
    initialized = true;

    // Initialize data layer
    FT.Data.init();

    // Load saved theme before UI renders
    const saved = FT.Data.get('settings');
    if (saved?.theme) {
      document.documentElement.setAttribute('data-theme', saved.theme);
    }

    // Initialize modules
    FT.Notify.init();
    FT.UI.init();
    FT.Shortcuts.init();

    // Set welcome message
    const welcomeEl = document.getElementById('welcomeMessage');
    if (welcomeEl && typeof FT.Dashboard?.getWelcomeMessage === 'function') {
      welcomeEl.textContent = FT.Dashboard.getWelcomeMessage();
    }

    // Show dashboard by default
    FT.UI.switchTab('dashboard');

    // Setup expense form
    setupExpenseForm();

    // Setup budget form
    setupBudgetForm();

    // Setup goal form
    setupGoalForm();

    // Setup category management
    setupCategoryManagement();

    // Setup export buttons
    setupExportButtons();

    // Setup filter listeners (debounced)
    setupFilters();

    // Setup app-wide event listeners
    setupAppEvents();

    // Update time periodically
    setInterval(() => {
      const wel = document.getElementById('welcomeMessage');
      if (wel && typeof FT.Dashboard?.getWelcomeMessage === 'function') {
        wel.textContent = FT.Dashboard.getWelcomeMessage();
      }
    }, 60000);
  }

  function setupExpenseForm() {
    const form = document.getElementById('expenseForm');
    if (!form) return;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const id = document.getElementById('expenseId').value;
      const data = {
        description: document.getElementById('expenseDescription').value.trim(),
        amount: parseFloat(document.getElementById('expenseAmount').value),
        category: document.getElementById('expenseCategory').value,
        date: document.getElementById('expenseDate').value,
      };
      if (!data.description || !data.amount || !data.category || !data.date) {
        FT.Notify.warning('Please fill all fields.');
        return;
      }
      if (id) {
        FT.Expenses.update(id, data);
      } else {
        FT.Expenses.add(data);
      }
      FT.UI.closeModal('expenseModal');
      form.reset();
      refreshAll();
    });
  }

  function setupBudgetForm() {
    const form = document.getElementById('budgetForm');
    if (!form) return;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const amount = parseFloat(document.getElementById('budgetInput').value);
      const month = parseInt(document.getElementById('budgetMonth').value);
      const year = parseInt(document.getElementById('budgetYear')?.value || new Date().getFullYear());
      if (!amount || amount <= 0) { FT.Notify.warning('Enter a valid budget amount.'); return; }
      FT.Budget.setBudget(month, year, amount);
      refreshAll();
    });
  }

  function setupGoalForm() {
    const form = document.getElementById('goalForm');
    if (!form) return;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('goalName').value.trim();
      const target = parseFloat(document.getElementById('goalTarget').value);
      const deadline = document.getElementById('goalDeadline').value;
      const icon = document.getElementById('goalIcon')?.value || '🎯';
      if (!name || !target) { FT.Notify.warning('Enter goal name and target.'); return; }
      FT.Goals.add({ name, target, deadline: deadline || null, icon });
      FT.UI.closeModal('goalModal');
      form.reset();
      refreshAll();
    });
  }

  function setupCategoryManagement() {
    const formIds = ['customCategoryForm', 'customCategoryForm2'];
    formIds.forEach(fid => {
      const form = document.getElementById(fid);
      if (!form) return;
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const prefix = fid === 'customCategoryForm2' ? '2' : '';
        const name = document.getElementById(`newCategoryName${prefix}`).value.trim();
        const icon = document.getElementById(`newCategoryIcon${prefix}`).value.trim();
        const color = document.getElementById(`newCategoryColor${prefix}`).value;
        addCustomCategory(name, icon, color);
        form.reset();
      });
    });

    renderCustomCategories('customCategoriesList');
    renderCustomCategories('customCategoriesList2');
  }

  function addCustomCategory(name, icon, color) {
    if (!name) { FT.Notify.warning('Enter a category name.'); return; }
    const cats = FT.Data.get('categories') || [];
    if (cats.find(c => c.name.toLowerCase() === name.toLowerCase())) {
      FT.Notify.warning('Category already exists.'); return;
    }
    cats.push({ id: 'cat-' + Date.now(), name, icon: icon || '📦', color: color || '#64748b' });
    FT.Data.set('categories', cats);
    FT.Notify.success(`Category "${name}" created!`);
    populateCategoryDropdowns();
    renderCustomCategories('customCategoriesList');
    renderCustomCategories('customCategoriesList2');
  }

  function renderCustomCategories(containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;
    const cats = FT.Data.get('categories') || [];
    const defaults = FT.Data.DEFAULT_CATEGORIES.map(c => c.id);
    const custom = cats.filter(c => !defaults.includes(c.id));
    if (custom.length === 0) {
      container.innerHTML = '<div class="text-muted text-sm">No custom categories yet.</div>';
      return;
    }
    container.innerHTML = custom.map(c => `
      <div class="flex items-center justify-between" style="padding:8px 0;border-bottom:1px solid var(--border)">
        <div class="flex items-center gap-2">
          <span style="font-size:1.2rem">${c.icon}</span>
          <span style="font-size:0.85rem;font-weight:500">${c.name}</span>
          <span style="width:12px;height:12px;border-radius:50%;background:${c.color};display:inline-block"></span>
        </div>
        <button class="btn btn-ghost btn-sm" data-delete-cat="${c.id}" style="color:var(--danger)"><i class="fas fa-times"></i></button>
      </div>
    `).join('');
    container.querySelectorAll('[data-delete-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        let cats = FT.Data.get('categories') || [];
        cats = cats.filter(c => c.id !== btn.dataset.deleteCat);
        FT.Data.set('categories', cats);
        FT.Notify.success('Category deleted.');
        populateCategoryDropdowns();
        renderCustomCategories('customCategoriesList');
        renderCustomCategories('customCategoriesList2');
      });
    });
  }

  function setupExportButtons() {
    document.querySelectorAll('[data-export-csv]').forEach(el =>
      el.addEventListener('click', FT.Export.exportCSV));
    document.querySelectorAll('[data-export-json]').forEach(el =>
      el.addEventListener('click', FT.Export.exportJSON));
    document.querySelectorAll('[data-export-pdf]').forEach(el =>
      el.addEventListener('click', FT.Export.exportPDF));
  }

  function debounce(fn, ms = 300) {
    let timer; return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), ms); };
  }

  function setupFilters() {
    const searchInput = document.getElementById('expenseSearch');
    if (searchInput) {
      searchInput.addEventListener('input', debounce(() => {
        FT.Expenses.currentPage = 1;
        FT.Expenses.render();
      }, 250));
    }
    ['filterCategory', 'filterMonth', 'sortExpenses'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('change', () => { FT.Expenses.currentPage = 1; FT.Expenses.render(); });
    });
    ['startDate', 'endDate'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('change', () => { FT.Expenses.currentPage = 1; FT.Expenses.render(); });
    });
  }

  function setupAppEvents() {
    // Add Expense button
    document.querySelectorAll('[data-add-expense]').forEach(btn => {
      btn.addEventListener('click', () => FT.Expenses.openAddModal());
    });

    // Add Goal button
    document.querySelectorAll('[data-add-goal]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById('goalForm')?.reset();
        FT.UI.openModal('goalModal');
      });
    });

    // Add Category button
    document.querySelectorAll('[data-add-category]').forEach(btn => {
      btn.addEventListener('click', () => FT.UI.openModal('categoryModal'));
    });

    // Settings tab triggers
    document.querySelectorAll('[data-tab="settings"]').forEach(el => {
      el.addEventListener('click', () => {
        setTimeout(() => FT.Settings?.render(), 100);
      });
    });
  }

  function populateCategoryDropdowns() {
    const cats = FT.Data.get('categories') || [];
    const selects = ['expenseCategory', 'filterCategory'];
    selects.forEach(id => {
      const sel = document.getElementById(id);
      if (!sel) return;
      const current = sel.value;
      sel.innerHTML = id === 'filterCategory' ? '<option value="all">All Categories</option>' : '<option value="">Select category</option>';
      cats.forEach(c => {
        sel.innerHTML += `<option value="${c.name}" ${current === c.name ? 'selected' : ''}>${c.icon} ${c.name}</option>`;
      });
    });
  }

  function refreshAll() {
    const tab = FT.UI.getCurrentTab?.() || 'dashboard';
    if (tab === 'dashboard') FT.Dashboard?.render();
    else if (tab === 'expenses') FT.Expenses?.render();
    else if (tab === 'analytics') FT.Charts?.renderAll();
    else if (tab === 'budget') FT.Budget?.render();
    else if (tab === 'goals') FT.Goals?.render();
    else if (tab === 'calendar') FT.Calendar?.render();
    // Always update charts if on analytics tab
    if (document.getElementById('tab-analytics')?.classList.contains('active')) {
      FT.Charts?.renderAll();
    }
    FT.Insights?.render();
  }

  return { init, refreshAll, populateCategoryDropdowns };
})();

// Bootstrap on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  FT.App.init();
  FT.App.populateCategoryDropdowns();
});
