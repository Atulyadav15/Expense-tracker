/**
 * FT.Notify - Toast notification system
 */
FT.Notify = (() => {
  let container;

  function init() {
    container = document.getElementById('toastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toastContainer';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
  }

  function show(message, type = 'info', duration = 3500) {
    const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.setAttribute('role', 'alert');
    toast.innerHTML = `<span class="toast-icon">${icons[type] || 'ℹ️'}</span><span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('toast-leave');
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }

  function success(msg, d) { show(msg, 'success', d); }
  function error(msg, d) { show(msg, 'error', d); }
  function warning(msg, d) { show(msg, 'warning', d); }
  function info(msg, d) { show(msg, 'info', d); }

  return { init, show, success, error, warning, info };
})();
