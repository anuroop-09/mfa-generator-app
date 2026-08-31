const STORAGE_KEY = 'mfaData';

/**
 * This function is used to persist the uploaded MFA data
 * @param {Object} data
 */
export const saveData = function (data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

/**
 * This function is used to load the persisted MFA data
 * @returns {Object|null} the stored data, or null if missing/corrupt
 */
export const loadData = function () {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    try {
        return JSON.parse(raw);
    } catch {
        return null;
    }
}

/**
 * This function is used to clear the persisted MFA data
 */
export const clearData = function () {
    localStorage.removeItem(STORAGE_KEY);
}
