const STORAGE_KEY = 'mfaTheme';
const MODES = ['light', 'dark', 'system'];

let systemQuery = null;

/**
 * This function is used to read the saved theme mode, defaulting to "system"
 * @returns {String} 'light' | 'dark' | 'system'
 */
const getStoredMode = function () {
    const stored = localStorage.getItem(STORAGE_KEY);
    return MODES.includes(stored) ? stored : 'system';
}

/**
 * This function is used to resolve a mode down to the actual theme to render
 * @param {String} mode
 * @returns {String} 'light' | 'dark'
 */
const computeEffective = function (mode) {
    if (mode !== 'system') return mode;
    if (!window.matchMedia) return 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/**
 * This function is used to apply a mode to the page and highlight the active toggle button
 * @param {String} mode
 */
const applyTheme = function (mode) {
    document.documentElement.setAttribute('data-theme', computeEffective(mode));
    document.querySelectorAll('.theme-toggle__btn').forEach(btn => {
        btn.classList.toggle('theme-toggle__btn--active', btn.dataset.mode === mode);
    });
}

/**
 * This function is used to keep the theme in sync with OS changes while mode is "system"
 * @param {String} mode
 */
const watchSystemChanges = function (mode) {
    if (systemQuery) {
        systemQuery.removeEventListener('change', handleSystemChange);
        systemQuery = null;
    }
    if (mode === 'system' && window.matchMedia) {
        systemQuery = window.matchMedia('(prefers-color-scheme: dark)');
        systemQuery.addEventListener('change', handleSystemChange);
    }
}

const handleSystemChange = function () {
    applyTheme('system');
}

/**
 * This function is used to persist and apply a newly selected mode
 * @param {String} mode
 */
const setMode = function (mode) {
    localStorage.setItem(STORAGE_KEY, mode);
    applyTheme(mode);
    watchSystemChanges(mode);
}

/**
 * This function is used to initialize theming: apply the saved/default mode and wire the toggle
 */
export const init = function () {
    const mode = getStoredMode();
    applyTheme(mode);
    watchSystemChanges(mode);

    document.querySelectorAll('.theme-toggle__btn').forEach(btn => {
        btn.addEventListener('click', () => setMode(btn.dataset.mode));
    });
}
