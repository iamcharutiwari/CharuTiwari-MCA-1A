/**
 * UNIFINDER — Global University Explorer
 * Main Application Logic & API Integration
 * Conforms to PRD Specification Version 1.0 (20 November 2026)
 */

(function () {
  'use strict';

  // --- Constants & Config ---
  const API_BASE_URL = 'http://universities.hipolabs.com/search';
  const PAGE_SIZE = 9; // FR-06: Show 9 results initially, reveal 9 more on Load More
  const API_TIMEOUT_MS = 10000;

  // Country alias dictionary for common abbreviations / alternate spellings
  const COUNTRY_ALIASES = {
    'usa': 'United States',
    'us': 'United States',
    'america': 'United States',
    'uk': 'United Kingdom',
    'britain': 'United Kingdom',
    'great britain': 'United Kingdom',
    'england': 'United Kingdom',
    'uae': 'United Arab Emirates',
    'russia': 'Russian Federation',
    'south korea': 'Korea, Republic of',
    'north korea': "Korea, Democratic People's Republic of",
    'holland': 'Netherlands',
    'czechia': 'Czech Republic',
    'vietnam': 'Viet Nam'
  };

  // Curated offline mock data for resilience when offline or network sandbox blocks API
  const OFFLINE_SAMPLE_DATA = {
    'United States': [
      { name: 'Harvard University', 'state-province': 'Massachusetts', country: 'United States', alpha_two_code: 'US', domains: ['harvard.edu'], web_pages: ['https://www.harvard.edu/'] },
      { name: 'Stanford University', 'state-province': 'California', country: 'United States', alpha_two_code: 'US', domains: ['stanford.edu'], web_pages: ['https://www.stanford.edu/'] },
      { name: 'Massachusetts Institute of Technology', 'state-province': 'Massachusetts', country: 'United States', alpha_two_code: 'US', domains: ['mit.edu'], web_pages: ['https://web.mit.edu/'] },
      { name: 'University of California, Berkeley', 'state-province': 'California', country: 'United States', alpha_two_code: 'US', domains: ['berkeley.edu'], web_pages: ['https://www.berkeley.edu/'] },
      { name: 'Columbia University', 'state-province': 'New York', country: 'United States', alpha_two_code: 'US', domains: ['columbia.edu'], web_pages: ['https://www.columbia.edu/'] },
      { name: 'Princeton University', 'state-province': 'New Jersey', country: 'United States', alpha_two_code: 'US', domains: ['princeton.edu'], web_pages: ['https://www.princeton.edu/'] },
      { name: 'Yale University', 'state-province': 'Connecticut', country: 'United States', alpha_two_code: 'US', domains: ['yale.edu'], web_pages: ['https://www.yale.edu/'] },
      { name: 'University of Chicago', 'state-province': 'Illinois', country: 'United States', alpha_two_code: 'US', domains: ['uchicago.edu'], web_pages: ['https://www.uchicago.edu/'] },
      { name: 'Cornell University', 'state-province': 'New York', country: 'United States', alpha_two_code: 'US', domains: ['cornell.edu'], web_pages: ['https://www.cornell.edu/'] },
      { name: 'University of Washington', 'state-province': 'Washington', country: 'United States', alpha_two_code: 'US', domains: ['washington.edu'], web_pages: ['https://www.washington.edu/'] },
      { name: 'University of Michigan', 'state-province': 'Michigan', country: 'United States', alpha_two_code: 'US', domains: ['umich.edu'], web_pages: ['https://umich.edu/'] },
      { name: 'New York University', 'state-province': 'New York', country: 'United States', alpha_two_code: 'US', domains: ['nyu.edu'], web_pages: ['https://www.nyu.edu/'] }
    ],
    'United Kingdom': [
      { name: 'University of Oxford', 'state-province': 'Oxfordshire', country: 'United Kingdom', alpha_two_code: 'GB', domains: ['ox.ac.uk'], web_pages: ['https://www.ox.ac.uk/'] },
      { name: 'University of Cambridge', 'state-province': 'Cambridgeshire', country: 'United Kingdom', alpha_two_code: 'GB', domains: ['cam.ac.uk'], web_pages: ['https://www.cam.ac.uk/'] },
      { name: 'Imperial College London', 'state-province': 'London', country: 'United Kingdom', alpha_two_code: 'GB', domains: ['imperial.ac.uk'], web_pages: ['https://www.imperial.ac.uk/'] },
      { name: 'University College London', 'state-province': 'London', country: 'United Kingdom', alpha_two_code: 'GB', domains: ['ucl.ac.uk'], web_pages: ['https://www.ucl.ac.uk/'] },
      { name: 'University of Edinburgh', 'state-province': 'Scotland', country: 'United Kingdom', alpha_two_code: 'GB', domains: ['ed.ac.uk'], web_pages: ['https://www.ed.ac.uk/'] },
      { name: 'King\'s College London', 'state-province': 'London', country: 'United Kingdom', alpha_two_code: 'GB', domains: ['kcl.ac.uk'], web_pages: ['https://www.kcl.ac.uk/'] },
      { name: 'University of Manchester', 'state-province': 'Greater Manchester', country: 'United Kingdom', alpha_two_code: 'GB', domains: ['manchester.ac.uk'], web_pages: ['https://www.manchester.ac.uk/'] },
      { name: 'University of Warwick', 'state-province': 'West Midlands', country: 'United Kingdom', alpha_two_code: 'GB', domains: ['warwick.ac.uk'], web_pages: ['https://warwick.ac.uk/'] },
      { name: 'University of Bristol', 'state-province': 'Bristol', country: 'United Kingdom', alpha_two_code: 'GB', domains: ['bristol.ac.uk'], web_pages: ['https://www.bristol.ac.uk/'] },
      { name: 'University of Glasgow', 'state-province': 'Scotland', country: 'United Kingdom', alpha_two_code: 'GB', domains: ['gla.ac.uk'], web_pages: ['https://www.gla.ac.uk/'] }
    ],
    'Canada': [
      { name: 'University of Toronto', 'state-province': 'Ontario', country: 'Canada', alpha_two_code: 'CA', domains: ['utoronto.ca'], web_pages: ['https://www.utoronto.ca/'] },
      { name: 'McGill University', 'state-province': 'Quebec', country: 'Canada', alpha_two_code: 'CA', domains: ['mcgill.ca'], web_pages: ['https://www.mcgill.ca/'] },
      { name: 'University of British Columbia', 'state-province': 'British Columbia', country: 'Canada', alpha_two_code: 'CA', domains: ['ubc.ca'], web_pages: ['https://www.ubc.ca/'] },
      { name: 'University of Alberta', 'state-province': 'Alberta', country: 'Canada', alpha_two_code: 'CA', domains: ['ualberta.ca'], web_pages: ['https://www.ualberta.ca/'] },
      { name: 'University of Waterloo', 'state-province': 'Ontario', country: 'Canada', alpha_two_code: 'CA', domains: ['uwaterloo.ca'], web_pages: ['https://uwaterloo.ca/'] },
      { name: 'McMaster University', 'state-province': 'Ontario', country: 'Canada', alpha_two_code: 'CA', domains: ['mcmaster.ca'], web_pages: ['https://www.mcmaster.ca/'] },
      { name: 'Université de Montréal', 'state-province': 'Quebec', country: 'Canada', alpha_two_code: 'CA', domains: ['umontreal.ca'], web_pages: ['https://www.umontreal.ca/'] },
      { name: 'Western University', 'state-province': 'Ontario', country: 'Canada', alpha_two_code: 'CA', domains: ['uwo.ca'], web_pages: ['https://www.uwo.ca/'] },
      { name: 'Queen\'s University', 'state-province': 'Ontario', country: 'Canada', alpha_two_code: 'CA', domains: ['queensu.ca'], web_pages: ['https://www.queensu.ca/'] },
      { name: 'Simon Fraser University', 'state-province': 'British Columbia', country: 'Canada', alpha_two_code: 'CA', domains: ['sfu.ca'], web_pages: ['https://www.sfu.ca/'] }
    ],
    'Australia': [
      { name: 'University of Melbourne', 'state-province': 'Victoria', country: 'Australia', alpha_two_code: 'AU', domains: ['unimelb.edu.au'], web_pages: ['https://www.unimelb.edu.au/'] },
      { name: 'University of Sydney', 'state-province': 'New South Wales', country: 'Australia', alpha_two_code: 'AU', domains: ['sydney.edu.au'], web_pages: ['https://www.sydney.edu.au/'] },
      { name: 'Australian National University', 'state-province': 'Australian Capital Territory', country: 'Australia', alpha_two_code: 'AU', domains: ['anu.edu.au'], web_pages: ['https://www.anu.edu.au/'] },
      { name: 'University of Queensland', 'state-province': 'Queensland', country: 'Australia', alpha_two_code: 'AU', domains: ['uq.edu.au'], web_pages: ['https://www.uq.edu.au/'] },
      { name: 'Monash University', 'state-province': 'Victoria', country: 'Australia', alpha_two_code: 'AU', domains: ['monash.edu'], web_pages: ['https://www.monash.edu/'] },
      { name: 'University of New South Wales', 'state-province': 'New South Wales', country: 'Australia', alpha_two_code: 'AU', domains: ['unsw.edu.au'], web_pages: ['https://www.unsw.edu.au/'] },
      { name: 'University of Western Australia', 'state-province': 'Western Australia', country: 'Australia', alpha_two_code: 'AU', domains: ['uwa.edu.au'], web_pages: ['https://www.uwa.edu.au/'] },
      { name: 'University of Adelaide', 'state-province': 'South Australia', country: 'Australia', alpha_two_code: 'AU', domains: ['adelaide.edu.au'], web_pages: ['https://www.adelaide.edu.au/'] },
      { name: 'University of Technology Sydney', 'state-province': 'New South Wales', country: 'Australia', alpha_two_code: 'AU', domains: ['uts.edu.au'], web_pages: ['https://www.uts.edu.au/'] }
    ],
    'Germany': [
      { name: 'Technical University of Munich', 'state-province': 'Bavaria', country: 'Germany', alpha_two_code: 'DE', domains: ['tum.de'], web_pages: ['https://www.tum.de/'] },
      { name: 'Ludwig Maximilian University of Munich', 'state-province': 'Bavaria', country: 'Germany', alpha_two_code: 'DE', domains: ['lmu.de'], web_pages: ['https://www.lmu.de/'] },
      { name: 'Heidelberg University', 'state-province': 'Baden-Württemberg', country: 'Germany', alpha_two_code: 'DE', domains: ['uni-heidelberg.de'], web_pages: ['https://www.uni-heidelberg.de/'] },
      { name: 'Humboldt University of Berlin', 'state-province': 'Berlin', country: 'Germany', alpha_two_code: 'DE', domains: ['hu-berlin.de'], web_pages: ['https://www.hu-berlin.de/'] },
      { name: 'Free University of Berlin', 'state-province': 'Berlin', country: 'Germany', alpha_two_code: 'DE', domains: ['fu-berlin.de'], web_pages: ['https://www.fu-berlin.de/'] },
      { name: 'RWTH Aachen University', 'state-province': 'North Rhine-Westphalia', country: 'Germany', alpha_two_code: 'DE', domains: ['rwth-aachen.de'], web_pages: ['https://www.rwth-aachen.de/'] },
      { name: 'Karlsruhe Institute of Technology', 'state-province': 'Baden-Württemberg', country: 'Germany', alpha_two_code: 'DE', domains: ['kit.edu'], web_pages: ['https://www.kit.edu/'] },
      { name: 'Technical University of Berlin', 'state-province': 'Berlin', country: 'Germany', alpha_two_code: 'DE', domains: ['tu.berlin'], web_pages: ['https://www.tu.berlin/'] },
      { name: 'University of Freiburg', 'state-province': 'Baden-Württemberg', country: 'Germany', alpha_two_code: 'DE', domains: ['uni-freiburg.de'], web_pages: ['https://uni-freiburg.de/'] }
    ],
    'France': [
      { name: 'Sorbonne University', 'state-province': 'Île-de-France', country: 'France', alpha_two_code: 'FR', domains: ['sorbonne-universite.fr'], web_pages: ['https://www.sorbonne-universite.fr/'] },
      { name: 'École Polytechnique', 'state-province': 'Île-de-France', country: 'France', alpha_two_code: 'FR', domains: ['polytechnique.edu'], web_pages: ['https://www.polytechnique.edu/'] },
      { name: 'Université Paris-Saclay', 'state-province': 'Île-de-France', country: 'France', alpha_two_code: 'FR', domains: ['universite-paris-saclay.fr'], web_pages: ['https://www.universite-paris-saclay.fr/'] },
      { name: 'Sciences Po', 'state-province': 'Île-de-France', country: 'France', alpha_two_code: 'FR', domains: ['sciencespo.fr'], web_pages: ['https://www.sciencespo.fr/'] },
      { name: 'École Normale Supérieure', 'state-province': 'Île-de-France', country: 'France', alpha_two_code: 'FR', domains: ['ens.psl.eu'], web_pages: ['https://www.ens.psl.eu/'] },
      { name: 'Université Paris Cité', 'state-province': 'Île-de-France', country: 'France', alpha_two_code: 'FR', domains: ['u-paris.fr'], web_pages: ['https://u-paris.fr/'] },
      { name: 'Aix-Marseille University', 'state-province': 'Provence-Alpes-Côte d\'Azur', country: 'France', alpha_two_code: 'FR', domains: ['univ-amu.fr'], web_pages: ['https://www.univ-amu.fr/'] },
      { name: 'University of Strasbourg', 'state-province': 'Grand Est', country: 'France', alpha_two_code: 'FR', domains: ['unistra.fr'], web_pages: ['https://www.unistra.fr/'] },
      { name: 'University of Bordeaux', 'state-province': 'Nouvelle-Aquitaine', country: 'France', alpha_two_code: 'FR', domains: ['u-bordeaux.fr'], web_pages: ['https://www.u-bordeaux.fr/'] }
    ],
    'India': [
      { name: 'Indian Institute of Technology Bombay', 'state-province': 'Maharashtra', country: 'India', alpha_two_code: 'IN', domains: ['iitb.ac.in'], web_pages: ['https://www.iitb.ac.in/'] },
      { name: 'Indian Institute of Technology Delhi', 'state-province': 'Delhi', country: 'India', alpha_two_code: 'IN', domains: ['iitd.ac.in'], web_pages: ['https://home.iitd.ac.in/'] },
      { name: 'Indian Institute of Science Bangalore', 'state-province': 'Karnataka', country: 'India', alpha_two_code: 'IN', domains: ['iisc.ac.in'], web_pages: ['https://www.iisc.ac.in/'] },
      { name: 'University of Delhi', 'state-province': 'Delhi', country: 'India', alpha_two_code: 'IN', domains: ['du.ac.in'], web_pages: ['http://www.du.ac.in/'] },
      { name: 'Indian Institute of Technology Madras', 'state-province': 'Tamil Nadu', country: 'India', alpha_two_code: 'IN', domains: ['iitm.ac.in'], web_pages: ['https://www.iitm.ac.in/'] },
      { name: 'Jawaharlal Nehru University', 'state-province': 'Delhi', country: 'India', alpha_two_code: 'IN', domains: ['jnu.ac.in'], web_pages: ['https://www.jnu.ac.in/'] },
      { name: 'Indian Institute of Technology Kharagpur', 'state-province': 'West Bengal', country: 'India', alpha_two_code: 'IN', domains: ['iitkgp.ac.in'], web_pages: ['http://www.iitkgp.ac.in/'] },
      { name: 'Banaras Hindu University', 'state-province': 'Uttar Pradesh', country: 'India', alpha_two_code: 'IN', domains: ['bhu.ac.in'], web_pages: ['https://www.bhu.ac.in/'] },
      { name: 'Indian Institute of Technology Kanpur', 'state-province': 'Uttar Pradesh', country: 'India', alpha_two_code: 'IN', domains: ['iitk.ac.in'], web_pages: ['https://www.iitk.ac.in/'] }
    ]
  };

  // --- State Object ---
  const state = {
    currentCountry: '',
    rawUniversities: [],
    filteredUniversities: [],
    filterQuery: '',
    sortOrder: 'asc', // 'asc' or 'desc'
    visibleCount: PAGE_SIZE,
    isLoading: false,
    hasSearched: false,
    lastError: null
  };

  // --- DOM Elements ---
  const elements = {
    countrySearchForm: document.getElementById('countrySearchForm'),
    countryInput: document.getElementById('countryInput'),
    clearCountryBtn: document.getElementById('clearCountryBtn'),
    searchSubmitBtn: document.getElementById('searchSubmitBtn'),
    quickChips: document.querySelectorAll('.chip-btn'),
    destinationCards: document.querySelectorAll('.destination-card'),
    footerChips: document.querySelectorAll('.footer-chip'),
    mobileNavToggle: document.getElementById('mobileNavToggle'),
    mainNav: document.getElementById('mainNav'),
    siteHeader: document.querySelector('.site-header'),

    // Directory elements
    directorySection: document.getElementById('directory'),
    activeCountryBadge: document.getElementById('activeCountryBadge'),
    resultCountBadge: document.getElementById('resultCountBadge'),
    filterInput: document.getElementById('filterInput'),
    clearFilterBtn: document.getElementById('clearFilterBtn'),
    sortSelect: document.getElementById('sortSelect'),

    // Containers for different view states
    idleState: document.getElementById('idleState'),
    loadingState: document.getElementById('loadingState'),
    emptyState: document.getElementById('emptyState'),
    noFilterMatchState: document.getElementById('noFilterMatchState'),
    errorState: document.getElementById('errorState'),
    resultsGrid: document.getElementById('resultsGrid'),
    paginationControls: document.getElementById('paginationControls'),
    loadMoreBtn: document.getElementById('loadMoreBtn'),
    paginationProgress: document.getElementById('paginationProgress')
  };

  // --- Utility Functions ---

  /**
   * Escape HTML to safely render strings in DOM (XSS prevention)
   */
  function escapeHTML(str) {
    if (!str && str !== 0) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Validate and sanitize external URL
   */
  function sanitizeUrl(url) {
    if (!url || typeof url !== 'string') return null;
    const trimmed = url.trim();
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      return trimmed;
    }
    if (/^[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+/.test(trimmed)) {
      return 'https://' + trimmed;
    }
    return null;
  }

  /**
   * Clean and normalize country name using aliases
   */
  function normalizeCountryName(rawName) {
    if (!rawName) return '';
    const trimmed = rawName.trim();
    const lower = trimmed.toLowerCase();
    if (COUNTRY_ALIASES[lower]) {
      return COUNTRY_ALIASES[lower];
    }
    return trimmed;
  }

  // --- API Fetching Service ---

  /**
   * Fetch universities for given country
   * FR-01: Accept non-empty country string and submit GET request to API
   * FR-02: Encode country parameter safely
   */
  async function fetchUniversities(countryName) {
    const canonicalName = normalizeCountryName(countryName);
    if (!canonicalName) return;

    state.currentCountry = canonicalName;
    state.isLoading = true;
    state.hasSearched = true;
    state.lastError = null;
    state.filterQuery = '';
    state.visibleCount = PAGE_SIZE;

    // Reset filter input in UI
    if (elements.filterInput) elements.filterInput.value = '';
    if (elements.clearFilterBtn) elements.clearFilterBtn.style.display = 'none';

    updateView();

    const encodedCountry = encodeURIComponent(canonicalName);
    const requestUrl = `${API_BASE_URL}?country=${encodedCountry}`;

    // AbortController for network timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT_MS);

    try {
      const response = await fetch(requestUrl, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`Server returned HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();

      if (!Array.isArray(data)) {
        throw new Error('Received unexpected non-array format from universities API.');
      }

      state.rawUniversities = data;
      applyFilterAndSort();
    } catch (err) {
      clearTimeout(timeoutId);
      console.warn('API fetch encountered an issue:', err.message);

      // Check if we have offline sample data for this country to offer graceful degradation
      const offlineSample = findOfflineSample(canonicalName);

      state.lastError = {
        message: err.name === 'AbortError'
          ? 'The request timed out. The Hipolabs public API might be experiencing heavy load.'
          : (err.message || 'Unable to connect to the universities directory service.'),
        hasOfflineSample: !!offlineSample,
        canonicalName: canonicalName
      };

      state.rawUniversities = [];
      state.filteredUniversities = [];
    } finally {
      state.isLoading = false;
      updateView();
    }
  }

  /**
   * Find matching offline sample data
   */
  function findOfflineSample(countryName) {
    if (!countryName) return null;
    const lower = countryName.toLowerCase();
    for (const [key, value] of Object.entries(OFFLINE_SAMPLE_DATA)) {
      if (key.toLowerCase() === lower) return value;
    }
    return null;
  }

  /**
   * Activate offline sample data for current country
   */
  function loadOfflineSampleData() {
    const sample = findOfflineSample(state.currentCountry);
    if (sample) {
      state.rawUniversities = [...sample];
      state.lastError = null;
      applyFilterAndSort();
      updateView();
    }
  }

  // --- Filtering & Sorting (FR-04, FR-05) ---

  /**
   * FR-04: Filter loaded results by university name, case-insensitively
   * FR-05: Sort visible result set alphabetically in either direction
   */
  function applyFilterAndSort() {
    const query = state.filterQuery.trim().toLowerCase();

    // Filter by university name
    let results = state.rawUniversities.filter((uni) => {
      if (!query) return true;
      const name = (uni.name || '').toLowerCase();
      return name.includes(query);
    });

    // Sort alphabetically by name
    results.sort((a, b) => {
      const nameA = (a.name || '').toLowerCase();
      const nameB = (b.name || '').toLowerCase();
      if (state.sortOrder === 'desc') {
        return nameB.localeCompare(nameA);
      }
      return nameA.localeCompare(nameB);
    });

    state.filteredUniversities = results;
    state.visibleCount = PAGE_SIZE; // reset visible count whenever filter or sort changes
  }

  // --- View Rendering & State Management ---

  /**
   * Update full UI based on current state
   * FR-08: Provide clear loading, empty, partial-data, error and no-filter-match states
   */
  function updateView() {
    // Hide all view state containers first
    elements.idleState.style.display = 'none';
    elements.loadingState.style.display = 'none';
    elements.emptyState.style.display = 'none';
    elements.noFilterMatchState.style.display = 'none';
    elements.errorState.style.display = 'none';
    elements.resultsGrid.style.display = 'none';
    elements.paginationControls.style.display = 'none';

    // Update Status badges
    if (state.currentCountry) {
      elements.activeCountryBadge.innerHTML = `<span>Country:</span> <strong>${escapeHTML(state.currentCountry)}</strong>`;
      elements.activeCountryBadge.style.display = 'inline-flex';
    } else {
      elements.activeCountryBadge.style.display = 'none';
    }

    // 1. Loading State
    if (state.isLoading) {
      elements.loadingState.style.display = 'grid';
      elements.resultCountBadge.innerHTML = '<span>Searching universities...</span>';
      return;
    }

    // 2. Idle State (User has not searched yet)
    if (!state.hasSearched) {
      elements.idleState.style.display = 'block';
      elements.resultCountBadge.innerHTML = '<span>Ready to search</span>';
      return;
    }

    // 3. Error State
    if (state.lastError) {
      elements.errorState.style.display = 'block';
      elements.resultCountBadge.innerHTML = '<strong>Connection issue</strong>';

      const errorDesc = document.getElementById('errorDesc');
      const offlineActionBtn = document.getElementById('btnLoadOfflineSample');

      if (errorDesc) {
        errorDesc.textContent = state.lastError.message;
      }

      if (offlineActionBtn) {
        if (state.lastError.hasOfflineSample) {
          offlineActionBtn.style.display = 'inline-flex';
          offlineActionBtn.textContent = `Explore ${state.lastError.canonicalName} (Offline Sample)`;
        } else {
          offlineActionBtn.style.display = 'none';
        }
      }
      return;
    }

    // 4. Empty State (API returned 0 results for the country)
    if (state.rawUniversities.length === 0) {
      elements.emptyState.style.display = 'block';
      elements.resultCountBadge.innerHTML = '<span>Found: <strong>0 universities</strong></span>';

      const emptyCountrySpan = document.getElementById('emptyStateCountryName');
      if (emptyCountrySpan) {
        emptyCountrySpan.textContent = state.currentCountry;
      }
      return;
    }

    // 5. No Filter Match State (API returned universities, but name filter matched 0)
    if (state.filteredUniversities.length === 0) {
      elements.noFilterMatchState.style.display = 'block';
      elements.resultCountBadge.innerHTML = `<span>Filtered: <strong>0 of ${state.rawUniversities.length}</strong></span>`;

      const filterTermSpan = document.getElementById('noFilterTerm');
      if (filterTermSpan) {
        filterTermSpan.textContent = state.filterQuery;
      }
      return;
    }

    // 6. Success State: Render Result Cards
    renderCards();
  }

  /**
   * Render university cards into the grid with load-more pagination (FR-03, FR-06, FR-07)
   */
  function renderCards() {
    elements.resultsGrid.innerHTML = '';
    elements.resultsGrid.style.display = 'grid';

    const totalCount = state.filteredUniversities.length;
    const currentSlice = state.filteredUniversities.slice(0, state.visibleCount);
    const displayedCount = currentSlice.length;

    // Update Status Count Badge
    if (state.filterQuery) {
      elements.resultCountBadge.innerHTML = `<span>Showing: <strong>${displayedCount}</strong> of <strong>${totalCount}</strong> (Filtered from ${state.rawUniversities.length})</span>`;
    } else {
      elements.resultCountBadge.innerHTML = `<span>Showing: <strong>${displayedCount}</strong> of <strong>${totalCount} universities</strong></span>`;
    }

    // Create cards
    currentSlice.forEach((uni) => {
      const card = createUniversityCard(uni);
      elements.resultsGrid.appendChild(card);
    });

    // Render Pagination Controls
    if (totalCount > PAGE_SIZE) {
      elements.paginationControls.style.display = 'flex';

      if (displayedCount < totalCount) {
        elements.loadMoreBtn.style.display = 'inline-flex';
        const remaining = totalCount - displayedCount;
        const nextBatch = Math.min(PAGE_SIZE, remaining);
        elements.loadMoreBtn.innerHTML = `
          <span>Load More Universities (+${nextBatch})</span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        `;
        elements.paginationProgress.innerHTML = `Displayed ${displayedCount} of ${totalCount} institutions`;
      } else {
        elements.loadMoreBtn.style.display = 'none';
        elements.paginationProgress.innerHTML = `<span class="all-loaded-notice">All ${totalCount} universities displayed</span>`;
      }
    } else {
      elements.paginationControls.style.display = 'none';
    }
  }

  /**
   * Create an individual university card
   * FR-03: Render returned records without assuming optional fields exist
   * FR-07: Open official website in a new tab with noopener/noreferrer
   */
  function createUniversityCard(uni) {
    const card = document.createElement('article');
    card.className = 'university-card';

    // Handle name
    const uniName = escapeHTML(uni.name || 'Unnamed Institution');

    // Handle country and alpha-2 code
    const countryName = escapeHTML(uni.country || state.currentCountry || 'Global');
    const countryCode = escapeHTML((uni.alpha_two_code || '').toUpperCase());

    // Handle state / province with neutral fallback (PRD Section 8 & 9)
    const stateProvince = uni['state-province'] ? uni['state-province'].trim() : null;
    let stateBadgeHtml = '';
    let locationLine = '';

    if (stateProvince) {
      stateBadgeHtml = `<span class="state-badge" title="${escapeHTML(stateProvince)}">${escapeHTML(stateProvince)}</span>`;
      locationLine = `${escapeHTML(stateProvince)}, ${countryName}`;
    } else {
      stateBadgeHtml = `<span class="state-badge fallback" title="State/Province not specified in API">Location unlisted</span>`;
      locationLine = countryName;
    }

    // Handle domain
    const domains = Array.isArray(uni.domains) ? uni.domains : [];
    const primaryDomain = domains.length > 0 ? escapeHTML(domains[0]) : null;

    // Handle website URL
    const webPages = Array.isArray(uni.web_pages) ? uni.web_pages : [];
    const rawUrl = webPages.length > 0 ? webPages[0] : null;
    const validatedUrl = sanitizeUrl(rawUrl);

    // Build Website action button
    let websiteButtonHtml = '';
    if (validatedUrl) {
      websiteButtonHtml = `
        <a href="${escapeHTML(validatedUrl)}" target="_blank" rel="noopener noreferrer" class="btn-visit-site" title="Visit official site: ${escapeHTML(validatedUrl)}">
          <span>Visit Official Website</span>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
            <polyline points="15 3 21 3 21 9"></polyline>
            <line x1="10" y1="14" x2="21" y2="3"></line>
          </svg>
        </a>
      `;
    } else {
      websiteButtonHtml = `
        <span class="btn-visit-site disabled" title="No official website registered in the API directory">
          <span>No website listed</span>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="1" y1="1" x2="23" y2="23"></line>
            <path d="M21 21l-4.35-4.35M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0z"></path>
          </svg>
        </span>
      `;
    }

    card.innerHTML = `
      <div>
        <div class="card-top">
          <span class="country-code-badge">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="2" y1="12" x2="22" y2="12"></line>
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
            </svg>
            ${countryCode || 'INTL'}
          </span>
          ${stateBadgeHtml}
        </div>

        <h3 class="uni-name" title="${uniName}">${uniName}</h3>

        <div class="uni-meta-list">
          <div class="meta-row">
            <svg class="meta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
              <circle cx="12" cy="10" r="3"></circle>
            </svg>
            <span>${locationLine}</span>
          </div>

          ${primaryDomain ? `
          <div class="meta-row">
            <svg class="meta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
              <line x1="8" y1="21" x2="16" y2="21"></line>
              <line x1="12" y1="17" x2="12" y2="21"></line>
            </svg>
            <span class="meta-domain" title="Domain: ${primaryDomain}">${primaryDomain}</span>
          </div>
          ` : ''}
        </div>
      </div>

      <div class="card-action">
        ${websiteButtonHtml}
      </div>
    `;

    return card;
  }

  // --- Search & Input Handlers ---

  function triggerSearch(countryName) {
    if (!countryName || !countryName.trim()) return;

    const trimmed = countryName.trim();
    if (elements.countryInput) {
      elements.countryInput.value = trimmed;
      if (elements.clearCountryBtn) {
        elements.clearCountryBtn.style.display = 'inline-flex';
      }
    }

    // Scroll smoothly to directory results
    elements.directorySection.scrollIntoView({ behavior: 'smooth', block: 'start' });

    fetchUniversities(trimmed);
  }

  // --- Event Listeners Setup ---

  function setupEventListeners() {
    // 1. Country Search Form Submit
    if (elements.countrySearchForm) {
      elements.countrySearchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const value = elements.countryInput.value.trim();
        if (value) {
          triggerSearch(value);
        }
      });
    }

    // 2. Country Input Input / Clear Events
    if (elements.countryInput) {
      elements.countryInput.addEventListener('input', () => {
        if (elements.clearCountryBtn) {
          elements.clearCountryBtn.style.display = elements.countryInput.value ? 'inline-flex' : 'none';
        }
      });
    }

    if (elements.clearCountryBtn) {
      elements.clearCountryBtn.addEventListener('click', () => {
        elements.countryInput.value = '';
        elements.clearCountryBtn.style.display = 'none';
        elements.countryInput.focus();
      });
    }

    // 3. Quick Chips in Hero
    elements.quickChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        const country = chip.getAttribute('data-country') || chip.textContent.trim();
        triggerSearch(country);
      });
    });

    // 4. Popular Destination Cards (FR-09)
    elements.destinationCards.forEach((card) => {
      card.addEventListener('click', () => {
        const country = card.getAttribute('data-country');
        if (country) {
          triggerSearch(country);
        }
      });
    });

    // 5. Footer Quick Destination Chips
    elements.footerChips.forEach((chip) => {
      chip.addEventListener('click', () => {
        const country = chip.getAttribute('data-country') || chip.textContent.trim();
        triggerSearch(country);
      });
    });

    // 6. Name Filter Input (FR-04)
    if (elements.filterInput) {
      elements.filterInput.addEventListener('input', (e) => {
        state.filterQuery = e.target.value;
        if (elements.clearFilterBtn) {
          elements.clearFilterBtn.style.display = state.filterQuery ? 'inline-flex' : 'none';
        }
        applyFilterAndSort();
        updateView();
      });
    }

    if (elements.clearFilterBtn) {
      elements.clearFilterBtn.addEventListener('click', () => {
        state.filterQuery = '';
        elements.filterInput.value = '';
        elements.clearFilterBtn.style.display = 'none';
        applyFilterAndSort();
        updateView();
      });
    }

    const btnClearNoFilter = document.getElementById('btnClearNoFilter');
    if (btnClearNoFilter) {
      btnClearNoFilter.addEventListener('click', () => {
        state.filterQuery = '';
        if (elements.filterInput) elements.filterInput.value = '';
        if (elements.clearFilterBtn) elements.clearFilterBtn.style.display = 'none';
        applyFilterAndSort();
        updateView();
      });
    }

    // 7. Sort Order Dropdown (FR-05)
    if (elements.sortSelect) {
      elements.sortSelect.addEventListener('change', (e) => {
        state.sortOrder = e.target.value;
        applyFilterAndSort();
        updateView();
      });
    }

    // 8. Load More Button (FR-06)
    if (elements.loadMoreBtn) {
      elements.loadMoreBtn.addEventListener('click', () => {
        state.visibleCount += PAGE_SIZE;
        renderCards();
      });
    }

    // 9. Retry button on error
    const btnRetrySearch = document.getElementById('btnRetrySearch');
    if (btnRetrySearch) {
      btnRetrySearch.addEventListener('click', () => {
        if (state.currentCountry) {
          fetchUniversities(state.currentCountry);
        }
      });
    }

    // 10. Offline Sample button on error
    const btnLoadOfflineSample = document.getElementById('btnLoadOfflineSample');
    if (btnLoadOfflineSample) {
      btnLoadOfflineSample.addEventListener('click', () => {
        loadOfflineSampleData();
      });
    }

    // 11. Empty state suggestion buttons
    const emptySuggestions = document.querySelectorAll('.empty-suggestion-btn');
    emptySuggestions.forEach((btn) => {
      btn.addEventListener('click', () => {
        const country = btn.getAttribute('data-country');
        if (country) {
          triggerSearch(country);
        }
      });
    });

    // 12. Mobile navigation toggle
    if (elements.mobileNavToggle && elements.mainNav) {
      elements.mobileNavToggle.addEventListener('click', () => {
        const isOpen = elements.mainNav.classList.toggle('active');
        elements.mobileNavToggle.setAttribute('aria-expanded', String(isOpen));
      });

      // Close mobile menu when clicking nav links
      document.querySelectorAll('.nav-link').forEach((link) => {
        link.addEventListener('click', () => {
          elements.mainNav.classList.remove('active');
          elements.mobileNavToggle.setAttribute('aria-expanded', 'false');
        });
      });
    }

    // 13. Back to Top Button
    const backToTopBtn = document.getElementById('backToTopBtn');
    if (backToTopBtn) {
      backToTopBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    // 14. Sticky header shadow on scroll
    window.addEventListener('scroll', () => {
      if (elements.siteHeader) {
        if (window.scrollY > 20) {
          elements.siteHeader.classList.add('scrolled');
        } else {
          elements.siteHeader.classList.remove('scrolled');
        }
      }
    });

    // 15. Check URL parameters for ?country= on initial load
    checkUrlParams();
  }

  /**
   * Check for query parameters (e.g., ?country=Canada) for deep linking
   */
  function checkUrlParams() {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const countryParam = urlParams.get('country');
      if (countryParam) {
        triggerSearch(countryParam);
      }
    } catch (e) {
      // Ignore URL parsing errors in restricted frames
    }
  }

  // Initialize on DOMContentLoaded
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setupEventListeners();
      updateView();
    });
  } else {
    setupEventListeners();
    updateView();
  }

})();
