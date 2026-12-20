/** Where ReferralCapture keeps the ?ref= code a visitor arrived with. */
export const REFERRAL_KEY = 'rwtw_ref';

export function getStoredReferralCode(): string | null {
    return localStorage.getItem(REFERRAL_KEY);
}
