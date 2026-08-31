export const DEFAULTS = {
    issuer: 'vidalung',
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
};

/**
 * This function is used to generate a TOTP code for a user
 * @param {Object} userData - { label, secret }
 * @returns {String} the generated OTP code
 */
export const getMFACode = function (userData) {
    const totp = new OTPAuth.TOTP({
        issuer: DEFAULTS.issuer,
        label: userData.label,
        algorithm: DEFAULTS.algorithm,
        digits: DEFAULTS.digits,
        period: DEFAULTS.period,
        secret: userData.secret,
    });
    return totp.generate();
}
