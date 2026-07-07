/**
 * FT.Goals - Savings goals with progress tracking & celebration animation
 */
FT.Goals = (() => {
  function getAll() { return FT.Data.get('goals') || []; }
  function save(all) { FT.Data.set('goals', all); }

  function add(data) {
    const all = getAll();
    all.push({ id: crypto.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2), ...data, saved: 0, createdAt: new Date().toISOString() });
    save(all);
    FT.Notify.success('Goal created! Start saving!');
    return all;
  }

  function update(id, data) {
    const all = getAll();
    const idx = all.findIndex(g => g.id === id);
    if (idx > -1) { all[idx] = { ...all[idx], ...data }; save(all); }
    return all;
  }

  function remove(id) {
    let all = getAll();
    all = all.filter(g => g.id !== id);
    save(all);
    return all;
  }

  function contribute(id, amount) {
    const all = getAll();
    const goal = all.find(g => g.id === id);
    if (!goal) return all;
    const prev = goal.saved || 0;
    goal.saved = Math.min(goal.target, prev + Number(amount));
    save(all);
    if (goal.saved >= goal.target && prev < goal.target) {
      celebrate(goal);
    }
    return all;
  }

  function celebrate(goal) {
    FT.Notify.success(`🎉 Goal "${goal.name}" completed!`, 6000);
    const container = document.createElement('div');
    container.className = 'confetti-container';
    container.setAttribute('aria-hidden', 'true');
    const colors = ['#6366f1','#ef4444','#22c55e','#eab308','#ec4899','#3b82f6','#f97316','#14b8a6'];
    for (let i = 0; i < 60; i++) {
      const piece = document.createElement('div');
      piece.className = 'confetti-piece';
      piece.style.left = Math.random() * 100 + '%';
      piece.style.background = colors[Math.floor(Math.random() * colors.length)];
      piece.style.width = (Math.random() * 8 + 4) + 'px';
      piece.style.height = (Math.random() * 8 + 4) + 'px';
      piece.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
      piece.style.animationDelay = (Math.random() * 0.5) + 's';
      piece.style.animationDuration = (Math.random() * 2 + 2) + 's';
      container.appendChild(piece);
    }
    document.body.appendChild(container);
    setTimeout(() => container.remove(), 4000);
  }

  function render() {
    const list = getAll();
    const container = document.getElementById('goalsList');
    const empty = document.getElementById('goalsEmpty');
    if (!container) return;

    if (list.length === 0) {
      container.innerHTML = '';
      if (empty) empty.classList.remove('hidden');
      return;
    }
    if (empty) empty.classList.add('hidden');

    const now = new Date();
    let html = '';
    list.forEach(g => {
      const percent = g.target > 0 ? Math.min(100, ((g.saved || 0) / g.target) * 100) : 0;
      const remaining = Math.max(0, g.target - (g.saved || 0));
      const deadline = g.deadline ? new Date(g.deadline) : null;
      const isOverdue = deadline && deadline < now;
      const isComplete = (g.saved || 0) >= g.target;
      const fmt = (n) => FT.Settings?.formatCurrency?.(n) || '₹' + Number(n).toFixed(2);
      html += `
        <div class="goal-card ${isComplete ? 'completed' : ''}" role="region" aria-label="Goal: ${g.name}">
          <div class="goal-header">
            <div>
              <div class="goal-title">${g.icon || '🎯'} ${g.name}</div>
              <div class="goal-amount">${fmt(g.saved || 0)} / ${fmt(g.target)}</div>
            </div>
            <div class="flex gap-1">
              <button class="btn btn-ghost btn-sm btn-icon contribute-goal" data-id="${g.id}" aria-label="Contribute to ${g.name}" title="Add savings"><i class="fas fa-plus"></i></button>
              <button class="btn btn-ghost btn-sm btn-icon" data-delete-goal="${g.id}" aria-label="Delete goal" title="Delete" style="color:var(--danger)"><i class="fas fa-trash"></i></button>
            </div>
          </div>
          <div class="progress-bar-track" style="height:6px">
            <div class="progress-bar-fill ${isComplete ? 'success' : ''}" style="width:${percent}%"></div>
          </div>
          <div class="flex justify-between mt-2 text-xs text-muted">
            <span>${Math.round(percent)}% complete</span>
            <span>${remaining > 0 ? fmt(remaining) + ' left' : '✅ Completed'}</span>
          </div>
          ${deadline ? `<div class="text-xs text-muted mt-1">${isOverdue ? '⚠ Overdue: ' : '📅 '}${deadline.toLocaleDateString('en-IN')}</div>` : ''}
        </div>
      `;
    });
    container.innerHTML = html;

    container.querySelectorAll('.contribute-goal').forEach(btn => {
      btn.addEventListener('click', () => {
        const amount = prompt('Enter amount to add:', '100');
        if (amount && !isNaN(amount) && Number(amount) > 0) {
          contribute(btn.dataset.id, Number(amount));
          render();
          FT.Dashboard?.render();
        }
      });
    });
    container.querySelectorAll('[data-delete-goal]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (confirm('Delete this goal?')) { remove(btn.dataset.deleteGoal); render(); FT.Dashboard?.render(); }
      });
    });
  }

  return { getAll, add, update, remove, contribute, render };
})();
