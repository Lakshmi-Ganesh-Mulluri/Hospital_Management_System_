// Privacy-friendly Plausible analytics wrapper.
// Only loads after explicit user consent and never transmits personal or medical data.

const CONSENT_KEY = 'analyticsConsent';
const ALLOWED_EVENTS = new Set(['signup', 'login', 'appointment_booked']);
let scriptLoaded = false;

export const isAnalyticsConfigured = () =>
    import.meta.env.VITE_ANALYTICS_ENABLED === 'true' &&
    Boolean(import.meta.env.VITE_PLAUSIBLE_DOMAIN);

export const getAnalyticsConsent = () => {
    try {
        return localStorage.getItem(CONSENT_KEY); // 'accepted' | 'declined' | null
    } catch {
        return null;
    }
};

export const setAnalyticsConsent = (choice) => {
    try {
        localStorage.setItem(CONSENT_KEY, choice);
    } catch {
        // Ignore storage failures
    }
    if (choice === 'accepted') {
        loadPlausibleScript();
    }
};

export const loadPlausibleScript = () => {
    if (!isAnalyticsConfigured() || scriptLoaded || typeof document === 'undefined') {
        return;
    }
    if (getAnalyticsConsent() !== 'accepted') {
        return;
    }

    const script = document.createElement('script');
    script.defer = true;
    script.dataset.domain = import.meta.env.VITE_PLAUSIBLE_DOMAIN;
    script.src = 'https://plausible.io/js/script.manual.js';
    document.head.appendChild(script);
    scriptLoaded = true;
};

export const trackPageView = (pathname) => {
    if (!isAnalyticsConfigured() || getAnalyticsConsent() !== 'accepted') return;
    if (typeof window !== 'undefined' && typeof window.plausible === 'function') {
        window.plausible('pageview', { u: `${window.location.origin}${pathname}` });
    }
};

export const trackEvent = (eventName) => {
    if (!ALLOWED_EVENTS.has(eventName)) return;
    if (!isAnalyticsConfigured() || getAnalyticsConsent() !== 'accepted') return;
    if (typeof window !== 'undefined' && typeof window.plausible === 'function') {
        window.plausible(eventName);
    }
};
