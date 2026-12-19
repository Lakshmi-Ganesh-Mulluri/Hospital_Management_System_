import React from 'react';
import { Link } from 'react-router-dom';

const PrivacyPolicy = () => {
    return (
        <div className="min-h-screen bg-gray-50 py-12">
            <div className="container mx-auto px-4 max-w-3xl">
                <div className="bg-white rounded-2xl shadow-lg p-8 space-y-6">
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                        <p className="text-amber-900 text-sm font-medium">
                            Draft Notice: This Privacy Policy is placeholder content for a hospital management system and must be reviewed and approved by qualified legal counsel before production use.
                        </p>
                    </div>

                    <div>
                        <h1 className="text-3xl font-bold text-gray-900">Privacy Policy</h1>
                        <p className="text-sm text-gray-500 mt-1">Last updated: Draft Template</p>
                    </div>

                    <section className="space-y-2">
                        <h2 className="text-xl font-semibold text-gray-800">1. Information We Collect</h2>
                        <p className="text-gray-600 leading-relaxed">
                            MediCare+ collects account information (name, email address, phone number), appointment details, and health-related information you or your care providers submit (such as symptoms, medical history, allergies, diagnoses, prescriptions, and emergency contact details).
                        </p>
                    </section>

                    <section className="space-y-2">
                        <h2 className="text-xl font-semibold text-gray-800">2. How We Use Your Information</h2>
                        <p className="text-gray-600 leading-relaxed">
                            Your information is used strictly to schedule and manage appointments, support communication between patients and authorized healthcare staff, maintain medical records, and send essential security notifications (such as password reset links).
                        </p>
                    </section>

                    <section className="space-y-2">
                        <h2 className="text-xl font-semibold text-gray-800">3. Storage &amp; Security</h2>
                        <p className="text-gray-600 leading-relaxed">
                            Passwords are stored as salted cryptographic hashes and access to records is restricted by role and ownership. In production, health data should be encrypted in transit (HTTPS/TLS) and at rest, with audit logging and retention policies aligned with applicable healthcare regulations (e.g., HIPAA, GDPR, or local equivalents).
                        </p>
                    </section>

                    <section className="space-y-2">
                        <h2 className="text-xl font-semibold text-gray-800">4. Your Rights</h2>
                        <p className="text-gray-600 leading-relaxed">
                            Depending on your jurisdiction, you may request access to, correction of, export of, or deletion of your personal data. You can delete your account directly from your dashboard settings, which removes or anonymises your profile and associated records subject to any mandatory medical-record retention laws.
                        </p>
                    </section>

                    <section className="space-y-2">
                        <h2 className="text-xl font-semibold text-gray-800">5. Contact Us</h2>
                        <p className="text-gray-600 leading-relaxed">
                            If you have questions about this policy or your health data, please visit our{' '}
                            <Link to="/contact" className="text-blue-600 hover:underline">
                                Contact page
                            </Link>{' '}
                            or email <span className="font-medium">privacy@medicare.local</span> (placeholder address).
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

export default PrivacyPolicy;
