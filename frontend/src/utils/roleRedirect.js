export const getDashboardPath = (userType) => {
    switch (userType) {
        case 'doctor':
            return '/doctor-dashboard';
        case 'staff':
            return '/staff-dashboard';
        case 'admin':
            return '/admin-dashboard';
        case 'patient':
        default:
            return '/patient-dashboard';
    }
};
