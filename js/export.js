/**
 * FT.Export - CSV, JSON, PDF export utilities
 */
FT.Export = (() => {
  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.style.display = 'none';
    document.body.appendChild(a); a.click();
    setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 200);
  }

  function exportCSV() {
    const expenses = FT.Expenses?.getAll() || [];
    if (expenses.length === 0) { FT.Notify.warning('No expenses to export.'); return; }
    const headers = ['Date', 'Category', 'Description', 'Amount'];
    const rows = expenses.map(e => [
      e.date,
      e.category || 'Other',
      `"${(e.description || '').replace(/"/g, '""')}"`,
      e.amount
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    downloadBlob(blob, `expenses-${new Date().toISOString().split('T')[0]}.csv`);
    FT.Notify.success('CSV exported!');
  }

  function exportJSON() {
    const expenses = FT.Expenses?.getAll() || [];
    if (expenses.length === 0) { FT.Notify.warning('No data to export.'); return; }
    const blob = new Blob([JSON.stringify(expenses, null, 2)], { type: 'application/json' });
    downloadBlob(blob, `expenses-${new Date().toISOString().split('T')[0]}.json`);
    FT.Notify.success('JSON exported!');
  }

  function exportPDF() {
    const expenses = FT.Expenses?.getAll() || [];
    if (expenses.length === 0) { FT.Notify.warning('No data to export as PDF.'); return; }

    // Use jsPDF if available via CDN
    if (typeof window.jspdf === 'undefined' && typeof window.jsPDF === 'undefined') {
      // Fallback: print to PDF via browser
      FT.Notify.info('Opening print dialog for PDF export...');
      setTimeout(() => window.print(), 300);
      return;
    }

    try {
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF();
      const fmt = (n) => FT.Settings?.formatCurrency?.(n) || '₹' + Number(n).toFixed(2);

      doc.setFontSize(18);
      doc.text('Expense Report', 20, 20);
      doc.setFontSize(10);
      doc.text(`Generated: ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}`, 20, 28);
      doc.text(`Total Expenses: ${expenses.length}`, 20, 34);
      const totalAmount = expenses.reduce((s, e) => s + Number(e.amount), 0);
      doc.text(`Total Amount: ${fmt(totalAmount)}`, 20, 40);

      doc.setFontSize(8);
      let y = 50;
      doc.text('Date', 20, y);
      doc.text('Category', 50, y);
      doc.text('Description', 90, y);
      doc.text('Amount', 170, y);
      y += 6;

      expenses.sort((a, b) => new Date(b.date) - new Date(a.date)).forEach((e, i) => {
        if (y > 270) { doc.addPage(); y = 20; }
        const d = new Date(e.date).toLocaleDateString('en-IN');
        doc.text(d, 20, y);
        doc.text(e.category || 'Other', 50, y);
        const desc = e.description || '';
        doc.text(desc.length > 30 ? desc.slice(0, 28) + '...' : desc, 90, y);
        doc.text(fmt(e.amount), 170, y);
        y += 5;
      });

      doc.save(`expenses-${new Date().toISOString().split('T')[0]}.pdf`);
      FT.Notify.success('PDF exported!');
    } catch {
      FT.Notify.info('Opening print dialog for PDF export...');
      setTimeout(() => window.print(), 300);
    }
  }

  return { exportCSV, exportJSON, exportPDF };
})();
