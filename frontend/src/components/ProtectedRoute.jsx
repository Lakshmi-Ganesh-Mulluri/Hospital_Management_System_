import React from 'react';
import { Navigate } from 'react-router-dom';
import { getDashboardPath } from '../utils/roleRedirect';

// NOTE: Route guards here are for UX only. Real authorization is enforced on the server.
const ProtectedRoute = ({ isLoggedIn, userRole, allowedRoles, children }) => {
    if (!isLoggedIn) {
        return <Navigate to="/login" replace />;
    }

    if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(userRole)) {
        return <Navigate to={getDashboardPath(userRole)} replace />;
    }

    return children;
};

export default ProtectedRoute;
