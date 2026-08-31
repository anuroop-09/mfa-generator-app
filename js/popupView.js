import { copyText } from "./clipboard.js";

class PopupView {

    _tempCodeForm = document.getElementById("tempCodeGenForm");
    _tempCodeEl = document.getElementById("tempMfaCode");

    /**
     * This method is used to handle the popup open/close and form submission
     */
    addHandlerPopup(handler) {
        const tempBtn = document.getElementById("tempCodeGenBtn");
        const popupCloseIcon = document.getElementById("popupIconClose");
        tempBtn.addEventListener('click', () => {
            this._toggleTempCodeGenPopup();
        });

        popupCloseIcon.addEventListener('click', () => {
            handler();
            this._toggleTempCodeGenPopup();
        });
    }

    /**
     * This method is used to handle the temp code generation form submission
     * @param {Function} handler
     */
    addHandlerTempCodeGeneration(handler) {
        this._tempCodeForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const formEle = e.target;
            const labelValue = (formEle.elements["label"].value).trim();
            const secretValue = (formEle.elements["secret"].value).trim();
            if (labelValue === "" || secretValue === "") {
                alert("Label / Secret must not be empty");
            } else {
                const userData = { label: labelValue, secret: secretValue }
                handler(userData);
            }
        })
    }

    /**
     * This method is used to toggle the popup display
     */
    _toggleTempCodeGenPopup() {
        const tempCodePopup = document.getElementById("tempCodePopup");
        tempCodePopup.classList.toggle("popup--show");
    }

    /**
     * This method is used to clear the intervals
     * @param {Array} intervals
     */
    clearIntervals(intervals) {
        if (Array.isArray(intervals) && intervals.length > 0) {
            intervals.forEach(interval => clearInterval(interval));
        }
    }

    /**
     * This method is used to clear the form inputs
     */
    clearForm() {
        const label = this._tempCodeForm.querySelector("#label");
        const secret = this._tempCodeForm.querySelector("#secret");
        label.value = secret.value = "";
    }

    /**
     * This method is used to toggle the temp code generation button state
     * @param {Boolean} state
     */
    toggleTempCodeGenBtnState(state) {
        const formBtn = this._tempCodeForm.querySelector("button");
        formBtn.disabled = state;
    }

    /**
     * This method is used to update the temp MFA code display
     * @param {String} tempCode
     */
    updateMfaTempCodeDisplay(tempCode) {
        this._tempCodeEl.textContent = tempCode;
        this._tempCodeEl.classList.toggle("temp-form__code--expired", tempCode === "Expired");
    }

    /**
     * This method is used to wire up click-to-copy on the temp code display
     */
    bindCodeCopy() {
        this._tempCodeEl.addEventListener("click", () => {
            const code = this._tempCodeEl.textContent.trim();
            if (!code || code === "000000" || code === "Expired") return;
            const badge = this._tempCodeEl.closest(".temp-form__code-wrap").querySelector(".copy-badge");
            copyText(code).then(() => {
                clearTimeout(badge._hideTimeout);
                badge.classList.add("copy-badge--show");
                badge._hideTimeout = setTimeout(() => badge.classList.remove("copy-badge--show"), 1200);
            });
        });
    }

    /**
     * This method is used to update the temp code timer
     * @param {Integer} timeLeft
     */
    updateTempCodeTimer(timeLeft) {
        const timer = this._tempCodeForm.querySelector(".temp-form__timer span");
        timer.innerText = `${timeLeft}`;
    }

}

export default new PopupView();
