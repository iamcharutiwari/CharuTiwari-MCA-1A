/**
 * LaughLab – Premium Random Joke Generator Application
 * Complete Vanilla JavaScript Implementation
 *
 * Features:
 * - Async Fetch API integration with JokeAPI v2 (https://v2.jokeapi.dev/joke/Any)
 * - Category filtering (Any, Programming, Misc, Dark, Pun, Spooky, Christmas)
 * - Support for Single & Two-Part Jokes (interactive punchline reveal)
 * - Surprise Me Wild Mode
 * - Favorites system with persistent LocalStorage
 * - Joke History tracking
 * - Joke of the Day (seeded by current date)
 * - Web Share API with Clipboard Fallback
 * - Dark & Light mode switcher with persistent preference
 * - Keyboard shortcuts (Space to generate)
 * - Toast notification micro-system
 * - Graceful error handling & offline fallback safety
 */

(function () {
  'use strict';

  // ── 1. Constants & State Management ─────────────────────────────────────
  const STORAGE_KEYS = {
    THEME: 'laughlab_theme_v1',
    FAVORITES: 'laughlab_favorites_v1',
    HISTORY: 'laughlab_history_v1',
    LAST_JOTD_DATE: 'laughlab_jotd_date_v1',
    SAVED_JOTD: 'laughlab_jotd_data_v1'
  };

  const API_BASE_URL = 'https://v2.jokeapi.dev/joke/';
  const BLACKLIST_FLAGS = 'nsfw,religious,political,racist,sexist,explicit';

  // Fallback offline curated jokes in case user loses connection or API is rate-limited
  const FALLBACK_JOKES = [
    {
      id: 9001,
      category: 'Programming',
      type: 'twopart',
      setup: 'Why do programmers prefer dark mode?',
      delivery: 'Because light attracts bugs!',
    },
    {
      id: 9002,
      category: 'Programming',
      type: 'single',
      joke: 'There are 10 types of people in the world: those who understand binary, and those who don’t.',
    },
    {
      id: 9003,
      category: 'Pun',
      type: 'twopart',
      setup: 'What do you call fake spaghetti?',
      delivery: 'An impasta!',
    },
    {
      id: 9004,
      category: 'Miscellaneous',
      type: 'twopart',
      setup: 'Why don’t scientists trust atoms?',
      delivery: 'Because they make up everything!',
    }
  ];

  const appState = {
    currentCategory: 'Any',
    currentJoke: null,
    isLoading: false,
    favorites: [],
    history: [],
    theme: 'dark'
  };

  // ── 2. DOM Elements ─────────────────────────────────────────────────────
  const $ = (id) => document.getElementById(id);

  const themeToggle = $('themeToggle');
  const surpriseBtn = $('surpriseBtn');
  const categoryButtons = document.querySelectorAll('.cat-pill');

  // Main Card Elements
  const mainJokeCard = $('mainJokeCard');
  const cardSkeleton = $('cardSkeleton');
  const jokeContentWrapper = $('jokeContentWrapper');
  const jokeCategoryBadge = $('jokeCategoryBadge');
  const jokeCategoryText = $('jokeCategoryText');
  const jokeTypeBadge = $('jokeTypeBadge');
  const jokeIdBadge = $('jokeIdBadge');
  const jokeSetup = $('jokeSetup');
  const punchlineBox = $('punchlineBox');
  const revealPunchlineBtn = $('revealPunchlineBtn');
  const jokeDelivery = $('jokeDelivery');

  // Action Buttons
  const generateBtn = $('generateBtn');
  const btnSpinner = $('btnSpinner');
  const btnIcon = $('btnIcon');
  const btnText = $('btnText');
  const favoriteBtn = $('favoriteBtn');
  const copyBtn = $('copyBtn');
  const shareBtn = $('shareBtn');

  // Secondary Sections
  const navFavCount = $('navFavCount');
  const favoritesList = $('favoritesList');
  const clearFavoritesBtn = $('clearFavoritesBtn');
  const historyList = $('historyList');
  const clearHistoryBtn = $('clearHistoryBtn');
  const jotdDate = $('jotdDate');
  const jotdSetup = $('jotdSetup');
  const jotdDelivery = $('jotdDelivery');
  const jotdCopyBtn = $('jotdCopyBtn');
  const toastContainer = $('toastContainer');

  // ── 3. Toast Notification Helper ────────────────────────────────────────
  function showToast(message, type = 'info', duration = 3000) {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let icon = '✨';
    if (type === 'success') icon = '✅';
    if (type === 'error') icon = '⚠️';

    toast.innerHTML = `<span>${icon}</span> <span>${message}</span>`;
    toastContainer.appendChild(toast);

    // Trigger animation in next frame
    requestAnimationFrame(() => {
      toast.classList.add('show');
    });

    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => {
        if (toast.parentNode) {
          toast.parentNode.removeChild(toast);
        }
      }, 300);
    }, duration);
  }

  // ── 4. LocalStorage Sync Functions ──────────────────────────────────────
  function loadPersistedData() {
    // Theme
    const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME) || 'dark';
    applyTheme(savedTheme);

    // Favorites
    try {
      const savedFavs = localStorage.getItem(STORAGE_KEYS.FAVORITES);
      appState.favorites = savedFavs ? JSON.parse(savedFavs) : [];
    } catch (_) {
      appState.favorites = [];
    }

    // History
    try {
      const savedHist = localStorage.getItem(STORAGE_KEYS.HISTORY);
      appState.history = savedHist ? JSON.parse(savedHist) : [];
    } catch (_) {
      appState.history = [];
    }

    updateFavoritesUI();
    updateHistoryUI();
  }

  function saveFavorites() {
    try {
      localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(appState.favorites));
    } catch (e) {
      console.warn('LocalStorage save failed:', e);
    }
    updateFavoritesUI();
  }

  function saveHistory() {
    try {
      // Keep up to 20 recent jokes
      const trimmed = appState.history.slice(0, 20);
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(trimmed));
    } catch (e) {
      console.warn('LocalStorage save failed:', e);
    }
    updateHistoryUI();
  }

  // ── 5. Theme Handling ───────────────────────────────────────────────────
  function applyTheme(theme) {
    appState.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    themeToggle.innerHTML = theme === 'dark' ? '<span class="theme-icon">🌙</span>' : '<span class="theme-icon">☀️</span>';
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
  }

  themeToggle.addEventListener('click', () => {
    const nextTheme = appState.theme === 'dark' ? 'light' : 'dark';
    applyTheme(nextTheme);
    showToast(`Switched to ${nextTheme} mode`, 'info');
  });

  // ── 6. JokeAPI Integration & Fetch ──────────────────────────────────────
  async function fetchJoke(category = 'Any') {
    if (appState.isLoading) return;
    setLoadingState(true);

    const safeCategory = encodeURIComponent(category);
    // Request with safety flags to avoid NSFW/offensive content
    const url = `${API_BASE_URL}${safeCategory}?blacklistFlags=${BLACKLIST_FLAGS}`;

    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status}`);
      }
      const data = await response.json();

      if (data.error) {
        throw new Error(data.message || 'JokeAPI reported an issue.');
      }

      displayJoke(data);
      recordHistory(data);
    } catch (error) {
      console.warn('JokeAPI request failed, using offline fallback joke:', error);
      showToast('Offline fallback: Joke loaded from backup collection', 'info');
      // Pick random fallback joke
      const randomFallback = FALLBACK_JOKES[Math.floor(Math.random() * FALLBACK_JOKES.length)];
      displayJoke(randomFallback);
      recordHistory(randomFallback);
    } finally {
      setLoadingState(false);
    }
  }

  function setLoadingState(loading) {
    appState.isLoading = loading;
    if (loading) {
      cardSkeleton.classList.remove('hidden');
      jokeContentWrapper.classList.add('hidden');
      generateBtn.disabled = true;
      btnSpinner.classList.remove('hidden');
      btnIcon.classList.add('hidden');
      btnText.textContent = 'Fetching...';
    } else {
      cardSkeleton.classList.add('hidden');
      jokeContentWrapper.classList.remove('hidden');
      generateBtn.disabled = false;
      btnSpinner.classList.add('hidden');
      btnIcon.classList.remove('hidden');
      btnText.textContent = 'Generate Joke';
    }
  }

  // ── 7. Display Joke on Main Card ────────────────────────────────────────
  function displayJoke(joke) {
    appState.currentJoke = joke;

    // Fade animation trigger
    jokeContentWrapper.style.opacity = '0';
    jokeContentWrapper.style.transform = 'translateY(10px)';

    setTimeout(() => {
      // Category & Meta
      jokeCategoryText.textContent = joke.category || 'General';
      jokeTypeBadge.textContent = joke.type;
      jokeIdBadge.textContent = `#${joke.id || Math.floor(Math.random() * 1000)}`;

      // Body format handling
      if (joke.type === 'single') {
        jokeSetup.textContent = joke.joke;
        punchlineBox.classList.add('hidden');
      } else {
        jokeSetup.textContent = joke.setup;
        jokeDelivery.textContent = joke.delivery;
        punchlineBox.classList.remove('hidden');

        // Reset punchline reveal button
        revealPunchlineBtn.classList.remove('hidden');
        jokeDelivery.classList.add('hidden');
      }

      // Check favorite state
      checkFavoriteState();

      // Smooth enter
      jokeContentWrapper.style.transition = 'opacity 0.35s ease, transform 0.35s ease';
      jokeContentWrapper.style.opacity = '1';
      jokeContentWrapper.style.transform = 'translateY(0)';
    }, 120);
  }

  // Reveal punchline button
  revealPunchlineBtn.addEventListener('click', () => {
    revealPunchlineBtn.classList.add('hidden');
    jokeDelivery.classList.remove('hidden');
  });

  // ── 8. Favorite Actions ─────────────────────────────────────────────────
  function checkFavoriteState() {
    if (!appState.currentJoke) return;
    const isFav = appState.favorites.some(f => f.id === appState.currentJoke.id);
    if (isFav) {
      favoriteBtn.classList.add('favorited');
      favoriteBtn.querySelector('.action-btn-text').textContent = 'Favorited';
    } else {
      favoriteBtn.classList.remove('favorited');
      favoriteBtn.querySelector('.action-btn-text').textContent = 'Favorite';
    }
  }

  favoriteBtn.addEventListener('click', () => {
    if (!appState.currentJoke) return;

    const existingIndex = appState.favorites.findIndex(f => f.id === appState.currentJoke.id);
    if (existingIndex > -1) {
      // Remove
      appState.favorites.splice(existingIndex, 1);
      showToast('Removed from favorites', 'info');
    } else {
      // Add
      appState.favorites.unshift({ ...appState.currentJoke, savedAt: Date.now() });
      showToast('Added to favorites! ❤️', 'success');
    }

    saveFavorites();
    checkFavoriteState();
  });

  function updateFavoritesUI() {
    navFavCount.textContent = appState.favorites.length;
    favoritesList.innerHTML = '';

    if (appState.favorites.length === 0) {
      clearFavoritesBtn.classList.add('hidden');
      favoritesList.innerHTML = `
        <div class="empty-state">
          <span class="empty-icon">💔</span>
          <p>No favorites saved yet. Click the heart icon on any joke to build your vault!</p>
        </div>
      `;
      return;
    }

    clearFavoritesBtn.classList.remove('hidden');

    appState.favorites.forEach((fav) => {
      const card = document.createElement('div');
      card.className = 'glass-card mini-joke-card';

      const setupText = fav.type === 'single' ? fav.joke : fav.setup;
      const deliveryHTML = fav.type === 'twopart' ? `<p class="mini-joke-punchline">${fav.delivery}</p>` : '';

      card.innerHTML = `
        <div class="mini-card-header">
          <span class="category-badge"><span class="badge-dot"></span>${fav.category}</span>
          <button class="action-btn small delete-fav-btn" data-id="${fav.id}" title="Remove">✕</button>
        </div>
        <p class="mini-joke-text">${setupText}</p>
        ${deliveryHTML}
        <div class="mini-card-actions">
          <button class="action-btn small copy-mini-btn" title="Copy">📋 Copy</button>
        </div>
      `;

      // Copy mini joke listener
      card.querySelector('.copy-mini-btn').addEventListener('click', () => {
        const fullText = fav.type === 'single' ? fav.joke : `${fav.setup}\n\n${fav.delivery}`;
        copyToClipboard(fullText);
      });

      // Remove single favorite
      card.querySelector('.delete-fav-btn').addEventListener('click', () => {
        appState.favorites = appState.favorites.filter(f => f.id !== fav.id);
        saveFavorites();
        checkFavoriteState();
        showToast('Favorite removed', 'info');
      });

      favoritesList.appendChild(card);
    });
  }

  clearFavoritesBtn.addEventListener('click', () => {
    if (confirm('Clear all favorite jokes?')) {
      appState.favorites = [];
      saveFavorites();
      checkFavoriteState();
      showToast('Favorites cleared', 'info');
    }
  });

  // ── 9. History Tracking ─────────────────────────────────────────────────
  function recordHistory(joke) {
    // Avoid immediate duplicate in history list
    if (appState.history.length > 0 && appState.history[0].id === joke.id) return;
    appState.history.unshift({ ...joke, recordedAt: Date.now() });
    saveHistory();
  }

  function updateHistoryUI() {
    historyList.innerHTML = '';

    if (appState.history.length === 0) {
      clearHistoryBtn.classList.add('hidden');
      historyList.innerHTML = `
        <div class="empty-state">
          <span class="empty-icon">⏳</span>
          <p>No recently generated jokes. Click 'Generate Joke' above to start laughing!</p>
        </div>
      `;
      return;
    }

    clearHistoryBtn.classList.remove('hidden');

    appState.history.slice(0, 8).forEach((item) => {
      const card = document.createElement('div');
      card.className = 'glass-card mini-joke-card';

      const setupText = item.type === 'single' ? item.joke : item.setup;
      const deliveryHTML = item.type === 'twopart' ? `<p class="mini-joke-punchline">${item.delivery}</p>` : '';

      card.innerHTML = `
        <div class="mini-card-header">
          <span class="category-badge"><span class="badge-dot"></span>${item.category}</span>
          <span class="joke-id-pill">#${item.id || 'N/A'}</span>
        </div>
        <p class="mini-joke-text">${setupText}</p>
        ${deliveryHTML}
        <div class="mini-card-actions">
          <button class="action-btn small copy-mini-btn" title="Copy">📋 Copy</button>
        </div>
      `;

      card.querySelector('.copy-mini-btn').addEventListener('click', () => {
        const fullText = item.type === 'single' ? item.joke : `${item.setup}\n\n${item.delivery}`;
        copyToClipboard(fullText);
      });

      historyList.appendChild(card);
    });
  }

  clearHistoryBtn.addEventListener('click', () => {
    appState.history = [];
    saveHistory();
    showToast('Joke history cleared', 'info');
  });

  // ── 10. Copy & Share Functionality ──────────────────────────────────────
  function getFormattedCurrentJoke() {
    if (!appState.currentJoke) return '';
    if (appState.currentJoke.type === 'single') {
      return `${appState.currentJoke.joke}\n\n— via LaughLab`;
    } else {
      return `${appState.currentJoke.setup}\n\n${appState.currentJoke.delivery}\n\n— via LaughLab`;
    }
  }

  async function copyToClipboard(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        // Fallback for older browsers
        const textarea = document.createElement('textarea');
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      showToast('Joke copied to clipboard! 📋', 'success');
    } catch (_) {
      showToast('Failed to copy to clipboard', 'error');
    }
  }

  copyBtn.addEventListener('click', () => {
    const text = getFormattedCurrentJoke();
    if (text) copyToClipboard(text);
  });

  shareBtn.addEventListener('click', async () => {
    const text = getFormattedCurrentJoke();
    if (!text) return;

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'LaughLab Joke',
          text: text,
          url: window.location.href
        });
        showToast('Shared successfully!', 'success');
      } catch (err) {
        // User aborted share or permission denied - fallback to copy
        if (err.name !== 'AbortError') {
          copyToClipboard(text);
        }
      }
    } else {
      copyToClipboard(text);
    }
  });

  // ── 11. Category Selection ──────────────────────────────────────────────
  categoryButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      categoryButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const selectedCategory = btn.getAttribute('data-category');
      appState.currentCategory = selectedCategory;

      showToast(`Category set to: ${selectedCategory}`, 'info');
      fetchJoke(selectedCategory);
    });
  });

  // ── 12. Surprise Me Feature ─────────────────────────────────────────────
  surpriseBtn.addEventListener('click', () => {
    const categories = ['Any', 'Programming', 'Miscellaneous', 'Pun', 'Spooky', 'Christmas', 'Dark'];
    const randomCat = categories[Math.floor(Math.random() * categories.length)];

    // Update active category UI
    categoryButtons.forEach(b => {
      if (b.getAttribute('data-category') === randomCat) {
        b.classList.add('active');
      } else {
        b.classList.remove('active');
      }
    });

    appState.currentCategory = randomCat;
    showToast(`🎲 Surprise Category: ${randomCat}!`, 'info');
    fetchJoke(randomCat);
  });

  // ── 13. Joke of the Day ─────────────────────────────────────────────────
  function initJokeOfTheDay() {
    const today = new Date().toDateString();
    jotdDate.textContent = today;

    // Static curated jokes map keyed by day of week for daily freshness
    const dailyJokes = [
      { setup: "Why do Java developers wear glasses?", delivery: "Because they don't C#!" },
      { setup: "What's the best thing about a boolean?", delivery: "Even if you're wrong, you're only off by a bit." },
      { setup: "Why was the JavaScript developer sad?", delivery: "Because they didn't know how to 'null' their feelings." },
      { setup: "Why do programmers prefer dark mode?", delivery: "Because light attracts bugs!" },
      { setup: "How many programmers does it take to change a light bulb?", delivery: "None, that's a hardware problem." },
      { setup: "What do you call an alligator in a vest?", delivery: "An investigator!" },
      { setup: "Why do bees have sticky hair?", delivery: "Because they use honeycombs!" }
    ];

    const dayIndex = new Date().getDay();
    const todayJoke = dailyJokes[dayIndex];

    jotdSetup.textContent = todayJoke.setup;
    jotdDelivery.textContent = todayJoke.delivery;

    jotdCopyBtn.addEventListener('click', () => {
      copyToClipboard(`${todayJoke.setup}\n\n${todayJoke.delivery}\n\n— LaughLab Joke of the Day`);
    });
  }

  // ── 14. Keyboard Shortcuts ──────────────────────────────────────────────
  document.addEventListener('keydown', (e) => {
    // Check if user is typing into an input/textarea
    const activeTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : '';
    if (activeTag === 'input' || activeTag === 'textarea') return;

    if (e.code === 'Space') {
      e.preventDefault();
      fetchJoke(appState.currentCategory);
    }
  });

  // Generate button click
  generateBtn.addEventListener('click', () => {
    fetchJoke(appState.currentCategory);
  });

  // ── 15. Initial Boot ────────────────────────────────────────────────────
  function init() {
    loadPersistedData();
    initJokeOfTheDay();
    // Load initial joke on boot
    fetchJoke(appState.currentCategory);
  }

  init();

})();
