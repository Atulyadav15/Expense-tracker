/**
 * FT.Charts - All Chart.js charts (Pie, Line, Bar, Doughnut)
 */
FT.Charts = (() => {
  let pieChart, lineChart, barChart, doughnutChart, dailyChart;

  function renderAll() {
    renderPieChart();
    renderLineChart();
    renderBarChart();
    renderDoughnutChart();
    renderDailyChart();
  }

  function getChartDefaults() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    return {
      textColor: isDark ? '#94a3b8' : '#64748b',
      gridColor: isDark ? '#1e293b' : '#f1f5f9',
      borderColor: isDark ? '#334155' : '#e2e8f0',
    };
  }

  function renderPieChart() {
    const canvas = document.getElementById('pieChart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (pieChart) { pieChart.destroy(); pieChart = null; }
    const data = FT.Expenses?.getCategoryTotals() || [];
    if (data.length === 0) {
      pieChart = new Chart(ctx, {
        type: 'doughnut',
        data: { labels: ['No Data'], datasets: [{ data: [1], backgroundColor: ['#e2e8f0'] }] },
        options: getOpts({ plugins: { legend: { display: false } } })
      });
      return;
    }
    pieChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: data.map(d => `${d.icon} ${d.name}`),
        datasets: [{ data: data.map(d => d.total), backgroundColor: data.map(d => d.color), borderWidth: 2, borderColor: 'transparent' }]
      },
      options: getOpts({
        cutout: '55%',
        plugins: {
          legend: { position: 'bottom', labels: { boxWidth: 12, padding: 12, font: { size: 11 }, color: getChartDefaults().textColor } }
        }
      })
    });
  }

  function renderLineChart() {
    const canvas = document.getElementById('lineChart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (lineChart) { lineChart.destroy(); lineChart = null; }
    const defaults = getChartDefaults();
    const data = [];
    for (let i = 0; i < 12; i++) {
      data.push({ label: new Date(2024, i).toLocaleString('en-US', { month: 'short' }), total: FT.Expenses?.getMonthlyTotal(i) || 0 });
    }
    lineChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: data.map(d => d.label),
        datasets: [{
          label: 'Monthly Spending',
          data: data.map(d => d.total),
          borderColor: '#6366f1',
          backgroundColor: 'rgba(99,102,241,0.08)',
          fill: true, tension: 0.4,
          pointBackgroundColor: '#6366f1',
          pointBorderColor: '#fff',
          pointBorderWidth: 2,
          pointRadius: 4,
          pointHoverRadius: 6,
        }]
      },
      options: getOpts({
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { color: defaults.textColor } },
          y: { grid: { color: defaults.gridColor }, ticks: { color: defaults.textColor, callback: v => '₹' + v } }
        }
      })
    });
  }

  function renderBarChart() {
    const canvas = document.getElementById('barChart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (barChart) { barChart.destroy(); barChart = null; }
    const defaults = getChartDefaults();
    const weeklyData = getWeeklyData();
    barChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: weeklyData.map(d => d.label),
        datasets: [{
          label: 'Weekly',
          data: weeklyData.map(d => d.total),
          backgroundColor: ['#6366f1', '#818cf8', '#a5b4fc', '#6366f1', '#818cf8'],
          borderRadius: 6,
          borderSkipped: false,
        }]
      },
      options: getOpts({
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { color: defaults.textColor } },
          y: { grid: { color: defaults.gridColor }, ticks: { color: defaults.textColor, callback: v => '₹' + v } }
        }
      })
    });
  }

  function renderDoughnutChart() {
    const canvas = document.getElementById('doughnutChart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (doughnutChart) { doughnutChart.destroy(); doughnutChart = null; }
    const status = FT.Budget?.getStatus() || { budget: 0, spent: 0, percent: 0 };
    const remaining = status.budget - status.spent;
    const hasBudget = status.budget > 0;
    doughnutChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: hasBudget ? ['Spent', 'Remaining'] : ['No Budget'],
        datasets: [{
          data: hasBudget ? [Math.max(0, status.spent), Math.max(0, remaining)] : [1],
          backgroundColor: hasBudget ? ['#6366f1', '#e2e8f0'] : ['#e2e8f0'],
          borderWidth: 0,
        }]
      },
      options: getOpts({
        cutout: '65%',
        plugins: {
          legend: { position: 'bottom', labels: { boxWidth: 12, padding: 10, font: { size: 10 }, color: getChartDefaults().textColor } }
        }
      })
    });
  }

  function renderDailyChart() {
    const canvas = document.getElementById('dailyChart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (dailyChart) { dailyChart.destroy(); dailyChart = null; }
    const defaults = getChartDefaults();
    const days = getDailyData();
    dailyChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: days.map(d => d.label),
        datasets: [{
          label: 'Daily',
          data: days.map(d => d.total),
          backgroundColor: '#10b981',
          borderRadius: 4,
          borderSkipped: false,
        }]
      },
      options: getOpts({
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { color: defaults.textColor, font: { size: 9 } } },
          y: { grid: { color: defaults.gridColor }, ticks: { color: defaults.textColor, callback: v => '₹' + v, font: { size: 9 } } }
        }
      })
    });
  }

  function getOpts(extra = {}) {
    return {
      responsive: true,
      maintainAspectRatio: true,
      animation: { duration: 600, easing: 'easeOutQuart' },
      ...extra,
    };
  }

  function getWeeklyData() {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    const weeks = [];
    let cursor = new Date(start);
    let weekNum = 1;
    while (cursor <= end) {
      const weekEnd = new Date(cursor);
      weekEnd.setDate(weekEnd.getDate() + 6);
      const total = (FT.Expenses?.getAll() || []).filter(e => {
        const d = new Date(e.date);
        return d >= cursor && d <= weekEnd && d.getMonth() === now.getMonth();
      }).reduce((s, e) => s + Number(e.amount), 0);
      weeks.push({ label: `W${weekNum}`, total });
      cursor.setDate(cursor.getDate() + 7);
      weekNum++;
    }
    return weeks;
  }

  function getDailyData() {
    const now = new Date();
    const days = [];
    const today = now.getDate();
    const start = Math.max(1, today - 6);
    for (let d = start; d <= today; d++) {
      const date = new Date(now.getFullYear(), now.getMonth(), d);
      const total = (FT.Expenses?.getAll() || []).filter(e => {
        const ed = new Date(e.date);
        return ed.getFullYear() === date.getFullYear() && ed.getMonth() === date.getMonth() && ed.getDate() === date.getDate();
      }).reduce((s, e) => s + Number(e.amount), 0);
      days.push({ label: date.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' }), total });
    }
    return days;
  }

  return { renderAll };
})();
