// pages/PatientDashboard.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Stethoscope,
  FileText,
  Pill,
  CreditCard,
  Bell,
  User,
  FlaskConical,
  Search,
  CalendarPlus,
  Clock,
} from 'lucide-react';
import { api } from '../services/api';
import DashboardShell, { StatCard, StatusBadge, EmptyState } from '../components/ui/DashboardShell';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import DeleteAccountSection from '../components/DeleteAccountSection';

const getDoctorDisplayName = (doctor) => {
  if (!doctor) return 'Physician';
  const first = doctor.userId?.firstName || '';
  const last = doctor.userId?.lastName || '';
  const full = `${first} ${last}`.trim();
  return full ? `Dr. ${full}` : 'Physician';
};

const PatientDashboard = ({ user, onLogout }) => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [patientProfile, setPatientProfile] = useState(null);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [loadingAppointments, setLoadingAppointments] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSpecialization, setSelectedSpecialization] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState('');

  const loadDashboardData = async () => {
    setLoadingDoctors(true);
    setLoadingAppointments(true);
    const [docsList, apptsList, profileRes] = await Promise.all([
      api.getDoctors({ availableOnly: true }),
      api.getAppointments(),
      api.getMyPatientProfile(),
    ]);
    setDoctors(Array.isArray(docsList) ? docsList : []);
    setAppointments(Array.isArray(apptsList) ? apptsList : []);
    if (profileRes?.success && profileRes.patient) {
      setPatientProfile(profileRes.patient);
    }
    setLoadingDoctors(false);
    setLoadingAppointments(false);
  };

  useEffect(() => {
    loadDashboardData();
  }, []);

  const handleCancelAppointment = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    setCancelError('');
    const res = await api.updateAppointment(cancelTarget._id, { status: 'cancelled' });
    if (res.success) {
      setAppointments((prev) =>
        prev.map((a) => (a._id === cancelTarget._id ? { ...a, status: 'cancelled' } : a))
      );
    } else {
      setCancelError(res.message || 'Could not cancel this appointment. Please try again.');
    }
    setCancelling(false);
    setCancelTarget(null);
  };

  const specializations = [...new Set(doctors.map((d) => d.specialization).filter(Boolean))];
  const filteredDoctors = doctors.filter((doc) => {
    const name = getDoctorDisplayName(doc).toLowerCase();
    const spec = (doc.specialization || '').toLowerCase();
    const matchesSearch =
      name.includes(searchTerm.toLowerCase()) || spec.includes(searchTerm.toLowerCase());
    const matchesSpec = selectedSpecialization
      ? doc.specialization === selectedSpecialization
      : true;
    return matchesSearch && matchesSpec;
  });

  const upcomingAppointments = appointments.filter(
    (a) => a.status === 'scheduled' || a.status === 'confirmed'
  );
  const clinicalRecords = appointments.filter((a) => a.diagnosis || a.prescription);
  const totalBilled = appointments
    .filter((a) => a.status !== 'cancelled')
    .reduce((sum, a) => sum + (Number(a.consultationFee) || 0), 0);

  const displayName = user
    ? `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email
    : 'Patient';

  const navItems = [
    { key: 'overview', label: 'Overview', icon: Calendar },
    { key: 'doctors', label: 'Book Appointment', icon: Stethoscope, badge: doctors.length },
    { key: 'appointments', label: 'Appointments', icon: Clock, badge: upcomingAppointments.length },
    { key: 'records', label: 'Medical History', icon: FileText },
    { key: 'prescriptions', label: 'Prescriptions', icon: Pill },
    { key: 'lab-reports', label: 'Lab Reports', icon: FlaskConical },
    { key: 'billing', label: 'Billing', icon: CreditCard },
    { key: 'notifications', label: 'Notifications', icon: Bell },
    { key: 'profile', label: 'Profile & Settings', icon: User },
  ];

  return (
    <DashboardShell
      title={`Welcome back, ${displayName}`}
      subtitle="Manage your appointments, medical history, prescriptions, and care team."
      roleLabel="Patient Portal"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onLogout={onLogout}
      headerActions={
        <button
          type="button"
          onClick={() => navigate('/appointments')}
          className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 transition-colors"
        >
          <CalendarPlus className="w-4 h-4" />
          <span>New Appointment</span>
        </button>
      }
    >
      {cancelError && (
        <div className="mb-4 bg-red-50 border border-red-200 rounded-lg p-3.5 text-sm text-red-800">
          {cancelError}
        </div>
      )}
      {/* Overview */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard
              label="Upcoming Visits"
              value={upcomingAppointments.length}
              subtext="Scheduled & confirmed"
              icon={Calendar}
              tone="sky"
            />
            <StatCard
              label="Available Doctors"
              value={doctors.length}
              subtext="Ready for booking"
              icon={Stethoscope}
              tone="teal"
            />
            <StatCard
              label="Clinical Records"
              value={clinicalRecords.length}
              subtext="Diagnoses & prescriptions"
              icon={FileText}
              tone="emerald"
            />
            <StatCard
              label="Total Consultation Fees"
              value={`$${totalBilled}`}
              subtext="Across active bookings"
              icon={CreditCard}
              tone="slate"
            />
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <h2 className="text-lg font-semibold text-slate-900">Upcoming Appointments</h2>
              <button
                type="button"
                onClick={() => setActiveTab('doctors')}
                className="text-sm font-medium text-sky-600 hover:text-sky-700 self-start sm:self-auto"
              >
                Browse available doctors &rarr;
              </button>
            </div>

            {loadingAppointments ? (
              <p className="text-sm text-slate-500 py-4">Loading appointments...</p>
            ) : upcomingAppointments.length === 0 ? (
              <EmptyState
                icon={Calendar}
                title="No upcoming appointments"
                description="Book an appointment with one of our available specialists."
                action={
                  <button
                    type="button"
                    onClick={() => setActiveTab('doctors')}
                    className="px-4 py-2 rounded-lg bg-sky-600 text-white text-sm font-medium hover:bg-sky-700"
                  >
                    Find a Doctor
                  </button>
                }
              />
            ) : (
              <div className="divide-y divide-slate-200">
                {upcomingAppointments.slice(0, 5).map((appt) => (
                  <div
                    key={appt._id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">
                        {getDoctorDisplayName(appt.doctorId)}
                        {appt.doctorId?.specialization ? ` — ${appt.doctorId.specialization}` : ''}
                      </p>
                      <p className="text-sm text-slate-500">
                        {new Date(appt.appointmentDate).toLocaleDateString()} at {appt.timeSlot}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusBadge status={appt.status} />
                      <button
                        type="button"
                        onClick={() => setCancelTarget(appt)}
                        className="text-xs font-medium text-red-600 hover:text-red-700"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Available Doctors & Quick Booking */}
      {activeTab === 'doctors' && (
        <div className="space-y-5">
          <div className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Available Doctors</h2>
              <p className="text-sm text-slate-500">
                Live list of registered physicians currently accepting appointments.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search doctor or specialty..."
                  className="pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <select
                value={selectedSpecialization}
                onChange={(e) => setSelectedSpecialization(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500"
              >
                <option value="">All Specializations</option>
                {specializations.map((spec) => (
                  <option key={spec} value={spec}>
                    {spec}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loadingDoctors ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              Loading available doctors...
            </div>
          ) : filteredDoctors.length === 0 ? (
            <EmptyState
              icon={Stethoscope}
              title="No available doctors found"
              description="Adjust your search filter or check back shortly as physicians update their availability."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredDoctors.map((doctor) => (
                <div
                  key={doctor._id}
                  className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between space-y-4 hover:border-sky-300 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold text-slate-900">
                          {getDoctorDisplayName(doctor)}
                        </h3>
                        <p className="text-sm font-medium text-sky-700">{doctor.specialization}</p>
                      </div>
                      <StatusBadge status="Available" />
                    </div>
                    <div className="text-xs text-slate-600 space-y-1 pt-1">
                      <p>Qualification: {doctor.qualification || 'MD'}</p>
                      <p>
                        Experience: {doctor.experience}{' '}
                        {doctor.experience === 1 ? 'year' : 'years'}
                      </p>
                      <p className="text-sm font-semibold text-slate-900 pt-1">
                        Consultation Fee: ${doctor.consultationFee ?? 100}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      navigate('/appointments', { state: { selectedDoctor: doctor } })
                    }
                    className="w-full min-h-[40px] rounded-lg bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 transition-colors"
                  >
                    Book Appointment
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Appointments List */}
      {activeTab === 'appointments' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">All Appointments</h2>
            <button
              type="button"
              onClick={() => navigate('/appointments')}
              className="px-3.5 py-2 rounded-lg bg-sky-600 text-white text-sm font-medium hover:bg-sky-700"
            >
              Book New
            </button>
          </div>

          {loadingAppointments ? (
            <p className="p-6 text-sm text-slate-500">Loading appointments...</p>
          ) : appointments.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={Calendar}
                title="No appointments recorded"
                description="Schedule your first consultation from the Available Doctors tab."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Doctor</th>
                    <th className="px-5 py-3 font-semibold">Date &amp; Time</th>
                    <th className="px-5 py-3 font-semibold">Symptoms</th>
                    <th className="px-5 py-3 font-semibold">Fee</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {appointments.map((appt) => (
                    <tr key={appt._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-900">
                          {getDoctorDisplayName(appt.doctorId)}
                        </p>
                        <p className="text-xs text-slate-500">{appt.doctorId?.specialization}</p>
                      </td>
                      <td className="px-5 py-3.5 text-slate-700">
                        {new Date(appt.appointmentDate).toLocaleDateString()} &bull; {appt.timeSlot}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600 max-w-[200px] truncate">
                        {appt.symptoms || 'General consultation'}
                      </td>
                      <td className="px-5 py-3.5 font-medium text-slate-900">
                        ${appt.consultationFee ?? 100}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={appt.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {(appt.status === 'scheduled' || appt.status === 'confirmed') && (
                          <button
                            type="button"
                            onClick={() => setCancelTarget(appt)}
                            className="text-xs font-medium text-red-600 hover:text-red-700"
                          >
                            Cancel
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Medical History */}
      {activeTab === 'records' && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">Medical History &amp; Diagnoses</h2>
          {clinicalRecords.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No medical records yet"
              description="Diagnoses and visit notes recorded by your doctor after completed consultations will appear here."
            />
          ) : (
            <div className="grid gap-4">
              {clinicalRecords.map((rec) => (
                <div key={rec._id} className="bg-white rounded-xl border border-slate-200 p-5 space-y-1.5">
                  <div className="flex justify-between items-center">
                    <h3 className="font-semibold text-slate-900">
                      {getDoctorDisplayName(rec.doctorId)}
                    </h3>
                    <span className="text-xs text-slate-500">
                      {new Date(rec.appointmentDate).toLocaleDateString()}
                    </span>
                  </div>
                  {rec.diagnosis && (
                    <p className="text-sm text-slate-700">
                      <span className="font-medium">Diagnosis:</span> {rec.diagnosis}
                    </p>
                  )}
                  {rec.notes && (
                    <p className="text-sm text-slate-600">
                      <span className="font-medium">Notes:</span> {rec.notes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Prescriptions */}
      {activeTab === 'prescriptions' && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">Prescriptions</h2>
          {appointments.filter((a) => a.prescription).length === 0 ? (
            <EmptyState
              icon={Pill}
              title="No prescriptions on file"
              description="Prescriptions issued by your physician will appear here."
            />
          ) : (
            <div className="grid gap-4">
              {appointments
                .filter((a) => a.prescription)
                .map((rec) => (
                  <div key={rec._id} className="bg-white rounded-xl border border-slate-200 p-5 space-y-1.5">
                    <div className="flex justify-between items-center">
                      <h3 className="font-semibold text-slate-900">
                        {getDoctorDisplayName(rec.doctorId)}
                      </h3>
                      <span className="text-xs text-slate-500">
                        {new Date(rec.appointmentDate).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700">{rec.prescription}</p>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* Lab Reports */}
      {activeTab === 'lab-reports' && (
        <EmptyState
          icon={FlaskConical}
          title="No lab reports uploaded"
          description="Diagnostic lab results ordered during your consultations will appear here once finalized by the laboratory."
        />
      )}

      {/* Billing */}
      {activeTab === 'billing' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Consultation Billing</h2>
            <span className="text-sm font-semibold text-slate-700">Total: ${totalBilled}</span>
          </div>
          {appointments.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={CreditCard}
                title="No billing entries"
                description="Consultation invoices will appear here after booking appointments."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Date</th>
                    <th className="px-5 py-3 font-semibold">Doctor</th>
                    <th className="px-5 py-3 font-semibold">Amount</th>
                    <th className="px-5 py-3 font-semibold">Appointment Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {appointments.map((appt) => (
                    <tr key={appt._id}>
                      <td className="px-5 py-3.5 text-slate-700">
                        {new Date(appt.appointmentDate).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-3.5 font-medium text-slate-900">
                        {getDoctorDisplayName(appt.doctorId)}
                      </td>
                      <td className="px-5 py-3.5 font-semibold text-slate-900">
                        ${appt.consultationFee ?? 100}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={appt.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Notifications */}
      {activeTab === 'notifications' && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">Notifications</h2>
          {upcomingAppointments.length === 0 ? (
            <EmptyState
              icon={Bell}
              title="You're all caught up"
              description="Appointment reminders and schedule updates will appear here."
            />
          ) : (
            <div className="space-y-3">
              {upcomingAppointments.map((appt) => (
                <div
                  key={appt._id}
                  className="bg-white rounded-xl border border-slate-200 p-4 flex items-start gap-3"
                >
                  <div className="p-2 rounded-lg bg-sky-50 text-sky-600 shrink-0">
                    <Bell className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      Upcoming appointment with {getDoctorDisplayName(appt.doctorId)}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Scheduled for {new Date(appt.appointmentDate).toLocaleDateString()} at{' '}
                      {appt.timeSlot}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Profile & Settings */}
      {activeTab === 'profile' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <h2 className="text-lg font-semibold text-slate-900">Personal Information</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">First Name</label>
                <input
                  type="text"
                  readOnly
                  value={user?.firstName || ''}
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Last Name</label>
                <input
                  type="text"
                  readOnly
                  value={user?.lastName || ''}
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Email</label>
                <input
                  type="email"
                  readOnly
                  value={user?.email || ''}
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">Phone</label>
                <input
                  type="tel"
                  readOnly
                  value={user?.phone || 'Not provided'}
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-800"
                />
              </div>
              {patientProfile && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">
                      Blood Group
                    </label>
                    <input
                      type="text"
                      readOnly
                      value={patientProfile.bloodGroup || 'Not recorded'}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-800"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">
                      Age / Gender
                    </label>
                    <input
                      type="text"
                      readOnly
                      value={`${patientProfile.age} yrs • ${patientProfile.gender}`}
                      className="w-full px-3.5 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-800"
                    />
                  </div>
                </>
              )}
            </div>
          </div>

          <DeleteAccountSection onDeleted={onLogout} />
        </div>
      )}

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Cancel Appointment"
        message={
          cancelTarget
            ? `Are you sure you want to cancel your appointment with ${getDoctorDisplayName(
                cancelTarget.doctorId
              )} on ${new Date(cancelTarget.appointmentDate).toLocaleDateString()} at ${
                cancelTarget.timeSlot
              }?`
            : ''
        }
        confirmLabel="Yes, Cancel Appointment"
        loading={cancelling}
        onConfirm={handleCancelAppointment}
        onCancel={() => setCancelTarget(null)}
      />
    </DashboardShell>
  );
};

export default PatientDashboard;
