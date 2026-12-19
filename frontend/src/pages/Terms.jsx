import React from 'react';
import { Link } from 'react-router-dom';

const Terms = () => {
    return (
        <div className="min-h-screen bg-gray-50 py-12">
            <div className="container mx-auto px-4 max-w-3xl">
                <div className="bg-white rounded-2xl shadow-lg p-8 space-y-6">
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                        <p className="text-amber-900 text-sm font-medium">
                            Draft Notice: These Terms of Service are placeholder content for a hospital management system and must be reviewed and approved by qualified legal counsel before production use.
                        </p>
                    </div>

                    <div>
                        <h1 className="text-3xl font-bold text-gray-900">Terms of Service</h1>
                        <p className="text-sm text-gray-500 mt-1">Last updated: Draft Template</p>
                    </div>

                    <section className="space-y-2">
                        <h2 className="text-xl font-semibold text-gray-800">1. Acceptance of Terms</h2>
                        <p className="text-gray-600 leading-relaxed">
                            By creating an account or using MediCare+, you agree to these terms and our{' '}
                            <Link to="/privacy" className="text-blue-600 hover:underline">
                                Privacy Policy
                            </Link>. If you do not agree, do not use the platform.
                        </p>
                    </section>

                    <section className="space-y-2">
                        <h2 className="text-xl font-semibold text-gray-800">2. Accounts &amp; Verification</h2>
                        <p className="text-gray-600 leading-relaxed">
                            You must provide accurate information when registering and keep your password confidential. Patient, doctor, and staff accounts are governed by role-based access controls.
                        </p>
                    </section>

                    <section className="space-y-2">
                        <h2 className="text-xl font-semibold text-gray-800">3. Not for Emergencies</h2>
                        <p className="text-gray-600 leading-relaxed">
                            MediCare+ is intended for scheduling, record management, and non-urgent communication. If you are experiencing a medical emergency, contact local emergency services immediately.
                        </p>
                    </section>

                    <section className="space-y-2">
                        <h2 className="text-xl font-semibold text-gray-800">4. Health Data &amp; Acceptable Use</h2>
                        <p className="text-gray-600 leading-relaxed">
                            You may only access data you are authorized to view. Attempts to access other users&apos; records, bypass role restrictions, or disrupt the platform may result in account suspension.
                        </p>
                    </section>

                    <section className="space-y-2">
                        <h2 className="text-xl font-semibold text-gray-800">5. Account Termination</h2>
                        <p className="text-gray-600 leading-relaxed">
                            You may delete your account at any time from your dashboard settings after confirming your password. Certain clinical records may be subject to statutory retention obligations depending on jurisdiction.
                        </p>
                    </section>

                    <section className="space-y-2">
                        <h2 className="text-xl font-semibold text-gray-800">6. Contact</h2>
                        <p className="text-gray-600 leading-relaxed">
                            Questions regarding these terms can be directed through our{' '}
                            <Link to="/contact" className="text-blue-600 hover:underline">
                                Contact page
                            </Link>.
                        </p>
                    </section>

                    <div className="pt-4 border-t">
                        <Link to="/" className="text-blue-600 hover:text-blue-700 font-medium">
                            &larr; Back to Home
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Terms;
