import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';

const STEPS_BY_ROLE = {
    patient: [
        {
            title: 'Complete your profile',
            description: 'Add your phone number, emergency contact, and medical details so doctors have accurate context.',
            actionLabel: 'Go to Dashboard',
            actionPath: '/patient-dashboard',
        },
        {
            title: 'Find a doctor',
            description: 'Browse our specialists by department, experience, and availability.',
            actionLabel: 'Browse Doctors',
            actionPath: '/doctors',
        },
        {
            title: 'Book an appointment',
            description: 'Pick a registered doctor, date, and time slot that works best for you.',
            actionLabel: 'Book Appointment',
            actionPath: '/appointments',
        },
    ],
    doctor: [
        {
            title: 'Set your specialty',
            description: 'Confirm your department, qualifications, and consultation fee so patients can find you.',
            actionLabel: 'Open Dashboard',
            actionPath: '/doctor-dashboard',
        },
        {
            title: 'Set your availability',
            description: 'Configure your morning and evening shift timings for appointment scheduling.',
            actionLabel: 'Manage Schedule',
            actionPath: '/doctor-dashboard',
        },
        {
            title: 'Manage patient appointments',
            description: 'Review upcoming consultations, update statuses, and record diagnoses securely.',
            actionLabel: 'View Appointments',
            actionPath: '/doctor-dashboard',
        },
    ],
};

const OnboardingModal = ({ user, onComplete }) => {
    const navigate = useNavigate();
    const role = user?.userType === 'doctor' ? 'doctor' : 'patient';
    const steps = STEPS_BY_ROLE[role];
    const [stepIndex, setStepIndex] = useState(0);
    const [saving, setSaving] = useState(false);

    if (!user || user.onboardingCompleted) return null;

    const finish = async (redirectPath) => {
        setSaving(true);
        const result = await api.completeOnboarding();
        if (onComplete) {
            onComplete(result.user || { ...user, onboardingCompleted: true });
        }
        setSaving(false);
        if (redirectPath) {
            navigate(redirectPath);
        }
    };

    const current = steps[stepIndex];
    const isLast = stepIndex === steps.length - 1;

    return (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-8 space-y-6">
                <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wide text-blue-600">
                        Welcome, {user.firstName || 'there'} &bull; Step {stepIndex + 1} of {steps.length}
                    </span>
                    <button
                        type="button"
                        disabled={saving}
                        onClick={() => finish()}
                        className="text-sm text-gray-500 hover:text-gray-700 disabled:opacity-50"
                    >
                        Skip
                    </button>
                </div>

                <div className="space-y-2">
                    <h2 className="text-2xl font-bold text-gray-900">{current.title}</h2>
                    <p className="text-gray-600 leading-relaxed">{current.description}</p>
                </div>

                <div className="flex gap-2">
                    {steps.map((_, idx) => (
                        <div
                            key={idx}
                            className={`h-1.5 flex-1 rounded-full ${
                                idx <= stepIndex ? 'bg-blue-600' : 'bg-gray-200'
                            }`}
                        />
                    ))}
                </div>

                <div className="flex justify-between items-center pt-2">
                    <button
                        type="button"
                        disabled={stepIndex === 0 || saving}
                        onClick={() => setStepIndex((prev) => prev - 1)}
                        className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 disabled:opacity-40"
                    >
                        Back
                    </button>

                    <div className="flex gap-3">
                        {isLast ? (
                            <button
                                type="button"
                                disabled={saving}
                                onClick={() => finish(current.actionPath)}
                                className="px-5 py-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50"
                            >
                                {saving ? 'Saving...' : current.actionLabel}
                            </button>
                        ) : (
                            <button
                                type="button"
                                disabled={saving}
                                onClick={() => setStepIndex((prev) => prev + 1)}
                                className="px-5 py-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50"
                            >
                                Next
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default OnboardingModal;
