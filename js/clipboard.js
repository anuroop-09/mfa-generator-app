/**
 * This function is used to copy text to the clipboard, falling back to a hidden
 * textarea + execCommand for contexts where the async Clipboard API isn't available
 * @param {String} text
 * @returns {Promise<void>}
 */
export const copyText = function (text) {
    if (navigator.clipboard && window.isSecureContext) {
        return navigator.clipboard.writeText(text);
    }
    return new Promise((resolve, reject) => {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        try {
            document.execCommand("copy") ? resolve() : reject(new Error("Copy command failed"));
        } catch (e) {
            reject(e);
        } finally {
            document.body.removeChild(textarea);
        }
    });
}
