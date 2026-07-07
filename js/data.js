/**
 * FT.Data - Local Storage management & data initialization
 */
FT.Data = (() => {
  const KEYS = {
    expenses: 'ft_expenses_v2',
    budget: 'ft_budget_v2',
    goals: 'ft_goals_v2',
    settings: 'ft_settings_v2',
    categories: 'ft_categories_v2',
  };

  const DEFAULT_CATEGORIES = [
    { id: 'cat-food', name: 'Food', icon: '🍔', color: '#ef4444' },
    { id: 'cat-transport', name: 'Transport', icon: '🚗', color: '#f97316' },
    { id: 'cat-rent', name: 'Rent', icon: '🏠', color: '#eab308' },
    { id: 'cat-shopping', name: 'Shopping', icon: '🛍', color: '#ec4899' },
    { id: 'cat-entertainment', name: 'Entertainment', icon: '🎬', color: '#22c55e' },
    { id: 'cat-bills', name: 'Bills', icon: '💡', color: '#3b82f6' },
    { id: 'cat-healthcare', name: 'Healthcare', icon: '🏥', color: '#14b8a6' },
    { id: 'cat-education', name: 'Education', icon: '📚', color: '#8b5cf6' },
    { id: 'cat-travel', name: 'Travel', icon: '✈', color: '#06b6d4' },
    { id: 'cat-investment', name: 'Investment', icon: '💰', color: '#10b981' },
    { id: 'cat-gifts', name: 'Gifts', icon: '🎁', color: '#f43f5e' },
    { id: 'cat-other', name: 'Other', icon: '📦', color: '#64748b' },
  ];

  const DEFAULT_SETTINGS = {
    theme: 'light',
    currency: 'INR',
    language: 'en',
  };

  function get(key) {
    try {
      return JSON.parse(localStorage.getItem(KEYS[key]));
    } catch { return null; }
  }

  function set(key, data) {
    localStorage.setItem(KEYS[key], JSON.stringify(data));
  }

  function init() {
    if (!get('categories')) set('categories', DEFAULT_CATEGORIES);
    if (!get('expenses')) set('expenses', []);
    if (!get('budget')) set('budget', {});
    if (!get('goals')) set('goals', []);
    if (!get('settings')) set('settings', DEFAULT_SETTINGS);
  }

  function resetAll() {
    Object.values(KEYS).forEach(k => localStorage.removeItem(k));
    init();
  }

  return { get, set, init, resetAll, KEYS, DEFAULT_CATEGORIES, DEFAULT_SETTINGS };
})();
