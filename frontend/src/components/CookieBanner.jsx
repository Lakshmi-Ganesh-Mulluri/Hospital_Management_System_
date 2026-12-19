import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
    getAnalyticsConsent,
    isAnalyticsConfigured,
    setAnalyticsConsent,
} from '../utils/analytics';

const CookieBanner = () => {
    const [consent, setConsent] = useState(() => getAnalyticsConsent());

    // Only show when analytics is enabled via env and the user hasn't made a choice yet
    if (!isAnalyticsConfigured() || consent !== null) {
        return null;
    }

    const handleChoice = (choice) => {
        setAnalyticsConsent(choice);
        setConsent(choice);
    };

    return (
        <div className="fixed bottom-4 left-4 right-4 z-50 max-w-2xl mx-auto bg-white border border-gray-200 rounded-xl shadow-xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <p className="text-sm text-gray-700 leading-relaxed">
                We use privacy-friendly analytics (no personal or medical data) only with your consent. Read our{' '}
                <Link to="/privacy" className="text-blue-600 hover:underline font-medium">
                    Privacy Policy
                </Link>.
            </p>
            <div className="flex gap-2 shrink-0 w-full sm:w-auto">
                <button
                    type="button"
                    onClick={() => handleChoice('declined')}
                    className="flex-1 sm:flex-none min-h-[44px] px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                    Decline
                </button>
                <button
                    type="button"
                    onClick={() => handleChoice('accepted')}
                    className="flex-1 sm:flex-none min-h-[44px] px-4 py-2 rounded-lg bg-blue-600 text-sm font-medium text-white hover:bg-blue-700"
                >
                    Accept
                </button>
            </div>
        </div>
    );
};

export default CookieBanner;
