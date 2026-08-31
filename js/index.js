import * as model from "./model.js";
import * as storage from "./storage.js";
import * as theme from "./theme.js";
import view from "./view.js";
import popupView from "./popupView.js";

let timerInterval = null;
let prevRemaining = null;
let tempCodeIntervals = [];

/**
 * This function is used to validate the shape of an uploaded JSON file:
 * { envName: [ { label, secret }, ... ], ... }
 * @param {*} data
 * @returns {String|null} an error message, or null if valid
 */
const validateData = function (data) {
    if (typeof data !== "object" || data === null || Array.isArray(data)) {
        return "JSON must be an object of { envName: [ { label, secret }, ... ] }";
    }
    for (const env of Object.keys(data)) {
        const users = data[env];
        if (!Array.isArray(users) || users.length === 0) {
            return `"${env}" must be a non-empty array of users`;
        }
        for (const user of users) {
            if (!user || typeof user.label !== "string" || user.label.trim() === "" ||
                typeof user.secret !== "string" || user.secret.trim() === "") {
                return `Each user under "${env}" needs a non-empty "label" and "secret"`;
            }
        }
    }
    return null;
}

/**
 * This function is used to regenerate every rendered card's OTP code
 */
const regenerateAllCodes = function () {
    view.getAllCards().forEach(({ element, userData }) => {
        view.updateCode(element, model.getMFACode(userData));
    });
}

/**
 * This function is used to stop the shared auto-refresh timer
 */
const stopTimer = function () {
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = null;
    prevRemaining = null;
}

/**
 * This function is used to start the shared auto-refresh timer, synchronized to the
 * real TOTP period boundary so every card counts down and refreshes together
 */
const startTimer = function () {
    stopTimer();
    const tick = function () {
        const nowSeconds = Math.floor(Date.now() / 1000);
        const remaining = model.DEFAULTS.period - (nowSeconds % model.DEFAULTS.period);
        view.updateAllTimers(remaining, model.DEFAULTS.period);
        if (prevRemaining !== null && remaining > prevRemaining) {
            regenerateAllCodes();
        }
        prevRemaining = remaining;
    }
    tick();
    timerInterval = setInterval(tick, 1000);
}

/**
 * This function is used to render the loaded data and kick off the auto-refresh timer
 * @param {Object} data
 */
const renderAndStart = function (data) {
    view.render(data);
    regenerateAllCodes();
    startTimer();
}

/**
 * This function is used to read, validate and load an uploaded JSON file
 * @param {File} file
 */
const handleFile = function (file) {
    const reader = new FileReader();
    reader.onload = () => {
        let data;
        try {
            data = JSON.parse(reader.result);
        } catch {
            view.showError("That file isn't valid JSON.");
            return;
        }
        const error = validateData(data);
        if (error) {
            view.showError(error);
            return;
        }
        view.clearError();
        storage.saveData(data);
        view.showDataUI();
        renderAndStart(data);
    };
    reader.onerror = () => view.showError("Could not read that file.");
    reader.readAsText(file);
}

/**
 * This function is used to clear the loaded data and return to the upload screen
 */
const handleReplaceData = function () {
    storage.clearData();
    stopTimer();
    view.showUploadUI();
}

/**
 * This function is used to generate a one-off temporary MFA code from the popup form
 * @param {Object} userData
 */
const controlTempCodeGen = function (userData) {
    const mfaCode = model.getMFACode(userData);
    popupView.updateMfaTempCodeDisplay(mfaCode);
    startTempCodeTimer();
}

/**
 * This function is used to reset the temp-code popup when it's closed
 */
const controlTempCodePopup = function () {
    popupView.clearIntervals(tempCodeIntervals);
    tempCodeIntervals = [];
    popupView.toggleTempCodeGenBtnState(false);
    popupView.clearForm();
    popupView.updateMfaTempCodeDisplay("000000");
    popupView.updateTempCodeTimer(model.DEFAULTS.period);
}

/**
 * This function is used to start the countdown for a temp-code popup generation
 */
const startTempCodeTimer = function () {
    let timeout = model.DEFAULTS.period;
    popupView.toggleTempCodeGenBtnState(true);
    const interval = setInterval(() => {
        if (timeout > 0) {
            timeout -= 1;
            popupView.updateTempCodeTimer(timeout);
        } else {
            popupView.updateMfaTempCodeDisplay("Expired");
            popupView.updateTempCodeTimer(model.DEFAULTS.period);
            popupView.toggleTempCodeGenBtnState(false);
            clearInterval(interval);
        }
    }, 1000);
    tempCodeIntervals.push(interval);
}

const init = function () {
    theme.init();

    const existingData = storage.loadData();
    if (existingData) {
        view.showDataUI();
        renderAndStart(existingData);
    } else {
        view.showUploadUI();
    }

    view.bindDropzone(handleFile);
    view.bindReplaceData(handleReplaceData);
    view.bindSearch(query => view.filterUsers(query));
    view.bindCodeCopy();

    popupView.addHandlerPopup(controlTempCodePopup);
    popupView.addHandlerTempCodeGeneration(controlTempCodeGen);
    popupView.bindCodeCopy();
}

document.addEventListener('DOMContentLoaded', init);
