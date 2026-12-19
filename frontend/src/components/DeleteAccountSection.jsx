import React, { useState } from 'react';
import { api } from '../services/api';

const DeleteAccountSection = ({ onDeleted }) => {
    const [open, setOpen] = useState(false);
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleDelete = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        const result = await api.deleteAccount(password);
        if (result.success) {
            setOpen(false);
            setPassword('');
            if (onDeleted) onDeleted();
        } else {
            setError(result.message || 'Could not delete account.');
        }
        setLoading(false);
    };

    return (
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 mt-6">
            <h3 className="text-lg font-semibold text-red-800">Delete My Account</h3>
            <p className="text-sm text-red-700 mt-1">
                Permanently delete your account and related profile and appointment data. This action cannot be undone.
            </p>
            <button
                type="button"
                onClick={() => {
                    setError('');
                    setPassword('');
                    setOpen(true);
                }}
                className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition-colors"
            >
                Delete my account
            </button>

            {open && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4">
                        <h4 className="text-xl font-bold text-gray-900">Confirm Account Deletion</h4>
                        <p className="text-sm text-gray-600">
                            Enter your current password to permanently delete your account and all associated records.
                        </p>

                        {error && (
                            <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-800">
                                {error}
                            </div>
                        )}

                        <form onSubmit={handleDelete} className="space-y-4">
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                disabled={loading}
                                placeholder="Current password"
                                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 disabled:opacity-50"
                            />
                            <div className="flex justify-end gap-3">
                                <button
                                    type="button"
                                    disabled={loading}
                                    onClick={() => setOpen(false)}
                                    className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="px-4 py-2 rounded-lg bg-red-600 text-white font-medium hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {loading ? 'Deleting...' : 'Permanently Delete'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DeleteAccountSection;
