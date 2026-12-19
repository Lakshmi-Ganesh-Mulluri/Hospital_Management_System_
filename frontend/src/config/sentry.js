import * as Sentry from '@sentry/react';

const SENSITIVE_KEYS = [
    'password',
    'token',
    'authorization',
    'cookie',
    'symptoms',
    'diagnosis',
    'prescription',
    'medicalHistory',
    'allergies',
    'bloodGroup',
    'notes',
    'emergencyContact',
    'insurance',
];

const scrub = (obj) => {
    if (!obj || typeof obj !== 'object') return obj;
    if (Array.isArray(obj)) return obj.map(scrub);
    const cleaned = {};
    for (const [k, v] of Object.entries(obj)) {
        if (SENSITIVE_KEYS.some((s) => s.toLowerCase() === k.toLowerCase())) {
            cleaned[k] = '[REDACTED]';
        } else if (v && typeof v === 'object') {
            cleaned[k] = scrub(v);
        } else {
            cleaned[k] = v;
        }
    }
    return cleaned;
};

export const initFrontendSentry = () => {
    const dsn = import.meta.env.VITE_SENTRY_DSN;
    if (!dsn) return false;

    Sentry.init({
        dsn,
        environment: import.meta.env.MODE,
        sendDefaultPii: false,
        beforeSend(event) {
            if (event.request) {
                delete event.request.data;
                delete event.request.cookies;
                if (event.request.headers) {
                    event.request.headers = scrub(event.request.headers);
                }
            }
            if (event.extra) {
                event.extra = scrub(event.extra);
            }
            if (event.user) {
                delete event.user.email;
                delete event.user.ip_address;
            }
            return event;
        },
    });
    return true;
};

export { Sentry };
