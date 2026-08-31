import { copyText } from "./clipboard.js";

const escapeHtml = function (str) {
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

class View {

    _dropzone = document.getElementById("dropzone");
    _errorToast = document.getElementById("errorToast");
    _fileInput = document.getElementById("fileInput");
    _sectionsContainer = document.getElementById("mfaSections");
    _searchWrap = document.getElementById("searchWrap");
    _searchInput = document.getElementById("searchInput");
    _replaceDataBtn = document.getElementById("replaceDataBtn");

    // Flat list of { label, secret } indexed by the data-key used on each rendered card.
    _flatUsers = [];

    // Handle for the error toast's auto-dismiss timeout.
    _errorTimeout = null;

    /**
     * This method is used to show the upload screen (no data loaded yet)
     */
    showUploadUI() {
        this._dropzone.hidden = false;
        this._searchWrap.hidden = true;
        this._replaceDataBtn.hidden = true;
        this._sectionsContainer.hidden = true;
        this._sectionsContainer.innerHTML = "";
        this._searchInput.value = "";
        this._flatUsers = [];
    }

    /**
     * This method is used to show the loaded data screen
     */
    showDataUI() {
        this._dropzone.hidden = true;
        this._searchWrap.hidden = false;
        this._replaceDataBtn.hidden = false;
        this._sectionsContainer.hidden = false;
    }

    /**
     * This method is used to render the uploaded MFA data grouped by environment
     * @param {Object} data - { envName: [{ label, secret }, ...], ... }
     */
    render(data) {
        this._flatUsers = [];
        const sections = Object.keys(data).map(env => {
            const usersHtml = data[env].map(user => this._cardMarkup(user)).join("");
            return `
                <section class="mfa">
                    <h2 class="mfa__heading">${escapeHtml(env)}</h2>
                    <ul class="mfa__list">${usersHtml}</ul>
                </section>`;
        });
        this._sectionsContainer.innerHTML = sections.join("");
    }

    /**
     * This method is used to build the markup for a single user card, tracking its
     * label/secret in the flat lookup instead of exposing the secret in the DOM
     * @param {Object} user - { label, secret }
     * @returns {String}
     */
    _cardMarkup(user) {
        const key = this._flatUsers.length;
        this._flatUsers.push({ label: user.label, secret: user.secret });
        return `
            <li class="mfa__item" data-key="${key}">
                <span class="mfa__status"></span>
                <p class="mfa__user" title="${escapeHtml(user.label)}">${escapeHtml(user.label)}</p>
                <div class="mfa__code-wrap">
                    <p class="mfa__code" title="Click to copy">------</p>
                    <span class="copy-badge">Copied!</span>
                </div>
                <div class="mfa__timer">
                    <div class="mfa__timer-track">
                        <div class="mfa__timer-bar"></div>
                    </div>
                    <span class="mfa__seconds">30s</span>
                </div>
            </li>`;
    }

    /**
     * This method is used to get every rendered card element paired with its user data
     * @returns {Array<{element: Element, userData: {label: String, secret: String}}>}
     */
    getAllCards() {
        return Array.from(this._sectionsContainer.querySelectorAll(".mfa__item")).map(element => ({
            element,
            userData: this._flatUsers[Number(element.dataset.key)],
        }));
    }

    /**
     * This method is used to update a single card's displayed code
     * @param {Element} cardEl
     * @param {String} code
     */
    updateCode(cardEl, code) {
        cardEl.querySelector(".mfa__code").textContent = code;
    }

    /**
     * This method is used to update the countdown text + progress ring on every card at once,
     * since all codes now share a single synchronized timer
     * @param {Number} remaining
     * @param {Number} period
     */
    updateAllTimers(remaining, period) {
        const progress = remaining / period;
        this._sectionsContainer.querySelectorAll(".mfa__item").forEach(cardEl => {
            const bar = cardEl.querySelector(".mfa__timer-bar");
            const seconds = cardEl.querySelector(".mfa__seconds");
            bar.style.width = `${progress * 100}%`;
            seconds.textContent = `${remaining}s`;
        });
    }

    /**
     * This method is used to live-filter the rendered cards by label text
     * @param {String} query
     */
    filterUsers(query) {
        const needle = query.trim().toLowerCase();
        this._sectionsContainer.querySelectorAll(".mfa").forEach(section => {
            let visibleCount = 0;
            section.querySelectorAll(".mfa__item").forEach(cardEl => {
                const label = cardEl.querySelector(".mfa__user").textContent.toLowerCase();
                const matches = label.includes(needle);
                cardEl.hidden = !matches;
                if (matches) visibleCount += 1;
            });
            section.hidden = visibleCount === 0;
        });
    }

    /**
     * This method is used to wire up the dropzone's click-to-browse and drag-and-drop behavior
     * @param {Function} onFile - called with the selected/dropped File
     */
    bindDropzone(onFile) {
        this._dropzone.addEventListener("click", () => this._fileInput.click());

        this._fileInput.addEventListener("change", () => {
            const [file] = this._fileInput.files;
            if (file) onFile(file);
            this._fileInput.value = "";
        });

        this._dropzone.addEventListener("dragover", (e) => {
            e.preventDefault();
            this._dropzone.classList.add("dropzone--active");
        });

        this._dropzone.addEventListener("dragleave", () => {
            this._dropzone.classList.remove("dropzone--active");
        });

        this._dropzone.addEventListener("drop", (e) => {
            e.preventDefault();
            this._dropzone.classList.remove("dropzone--active");
            const [file] = e.dataTransfer.files;
            if (file) onFile(file);
        });
    }

    /**
     * This method is used to wire up the replace-data button, guarded by a confirmation prompt
     * @param {Function} handler
     */
    bindReplaceData(handler) {
        this._replaceDataBtn.addEventListener("click", () => {
            if (confirm("Replace the loaded data? You'll need to upload a JSON file again.")) {
                handler();
            }
        });
    }

    /**
     * This method is used to wire up live search filtering
     * @param {Function} handler
     */
    bindSearch(handler) {
        this._searchInput.addEventListener("input", () => handler(this._searchInput.value));
    }

    /**
     * This method is used to wire up click-to-copy on every card's OTP code, via a single
     * delegated listener so it keeps working as cards are re-rendered
     */
    bindCodeCopy() {
        this._sectionsContainer.addEventListener("click", (e) => {
            const codeEl = e.target.closest(".mfa__code");
            if (!codeEl) return;
            const code = codeEl.textContent.trim();
            if (!code || code === "------") return;
            const badge = codeEl.closest(".mfa__code-wrap").querySelector(".copy-badge");
            copyText(code).then(() => this._flashCopyBadge(badge)).catch(() => this.showError("Couldn't copy the code."));
        });
    }

    /**
     * This method is used to briefly show a "Copied!" badge next to a copied code
     * @param {Element} badge
     */
    _flashCopyBadge(badge) {
        clearTimeout(badge._hideTimeout);
        badge.classList.add("copy-badge--show");
        badge._hideTimeout = setTimeout(() => badge.classList.remove("copy-badge--show"), 1200);
    }

    /**
     * This method is used to show an error message as a toast that slides down from the
     * top of the page, stays for a few seconds, then slides back off
     * @param {String} message
     */
    showError(message) {
        clearTimeout(this._errorTimeout);
        this._errorToast.textContent = message;
        this._errorToast.classList.add("toast--show");
        this._errorTimeout = setTimeout(() => {
            this._errorToast.classList.remove("toast--show");
        }, 4000);
    }

    /**
     * This method is used to dismiss the error toast immediately
     */
    clearError() {
        clearTimeout(this._errorTimeout);
        this._errorToast.classList.remove("toast--show");
    }

}

export default new View();
