import React from 'react';
import { Link } from 'react-router-dom';

const NotFound = ({ isLoggedIn, userRole }) => {
    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50 flex items-center justify-center py-12 px-4">
            <div className="bg-white rounded-2xl shadow-xl p-10 max-w-md w-full text-center space-y-6">
                <p className="text-6xl font-extrabold text-blue-600">404</p>
                <div className="space-y-2">
                    <h1 className="text-2xl font-bold text-gray-900">Page not found</h1>
                    <p className="text-gray-600">
                        Sorry, we couldn&apos;t find the page you&apos;re looking for. It may have been moved or deleted.
                    </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    <Link
                        to="/"
                        className="px-5 py-2.5 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 transition-colors"
                    >
                        Back to Home
                    </Link>
                    {isLoggedIn && (
                        <Link
                            to={`/${userRole}-dashboard`}
                            className="px-5 py-2.5 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition-colors"
                        >
                            Go to Dashboard
                        </Link>
                    )}
                </div>
            </div>
        </div>
    );
};

export default NotFound;
