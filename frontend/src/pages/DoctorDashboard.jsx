// pages/DoctorDashboard.jsx
import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Users,
  FileText,
  Pill,
  Clock,
  CheckCircle2,
  Stethoscope,
  History,
  UserCheck,
  X,
} from 'lucide-react';
import { api } from '../services/api';
import DashboardShell, { StatCard, StatusBadge, EmptyState } from '../components/ui/DashboardShell';
import DeleteAccountSection from '../components/DeleteAccountSection';

const DoctorDashboard = ({ user: propUser, onLogout }) => {
  const [activeTab, setActiveTab] = useState('appointments');
  const [doctorProfile, setDoctorProfile] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingAvailability, setUpdatingAvailability] = useState(false);
  const [availabilityMessage, setAvailabilityMessage] = useState('');
  const [updatingAppointmentId, setUpdatingAppointmentId] = useState(null);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [clinicalForm, setClinicalForm] = useState({ diagnosis: '', prescription: '', notes: '' });
  const [savingClinical, setSavingClinical] = useState(false);
  const [appointmentError, setAppointmentError] = useState('');

  const currentUser = (() => {
    if (propUser) return propUser;
    try {
      return JSON.parse(localStorage.getItem('user') || 'null');
    } catch {
      return null;
    }
  })();

  const fetchDoctorData = async () => {
    if (!currentUser?.id) {
      setLoading(false);
      return;
    }
    try {
      const [doctorResult, appointmentsResult, patientsResult] = await Promise.all([
        api.getDoctorByUserId(currentUser.id),
        api.getAppointments(),
        api.getPatients(),
      ]);

      if (doctorResult?.success && doctorResult.data) {
        setDoctorProfile(doctorResult.data);
      }

      if (Array.isArray(appointmentsResult)) {
        setAppointments(appointmentsResult);
      } else if (appointmentsResult?.success) {
        setAppointments(appointmentsResult.data || []);
      }

      if (Array.isArray(patientsResult)) {
        setPatients(patientsResult);
      }
    } catch (error) {
      console.error('Error fetching doctor data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctorData();
  }, []);

  const handleToggleAvailability = async () => {
    if (!doctorProfile) return;
    setUpdatingAvailability(true);
    setAvailabilityMessage('');
    const nextAvailable = !doctorProfile.isAvailable;
    const result = await api.updateDoctorAvailability({ isAvailable: nextAvailable });
    if (result.success && result.data) {
      setDoctorProfile(result.data);
      setAvailabilityMessage(result.message || 'Availability updated');
    } else {
      setAvailabilityMessage(result.message || 'Failed to update availability');
    }
    setUpdatingAvailability(false);
  };

  const updateAppointmentStatus = async (appointmentId, status) => {
    if (!appointmentId) return;
    setUpdatingAppointmentId(appointmentId);
    setAppointmentError('');
    try {
      const result = await api.updateAppointment(appointmentId, { status });
      if (result.success) {
        setAppointments((prev) =>
          prev.map((a) => ((a._id || a.id) === appointmentId ? result.data || { ...a, status } : a))
        );
        if (selectedAppointment && (selectedAppointment._id || selectedAppointment.id) === appointmentId) {
          setSelectedAppointment(result.data || { ...selectedAppointment, status });
        }
      } else {
        setAppointmentError(result.message || 'Failed to update appointment status.');
      }
    } catch (error) {
      console.error('Error updating appointment:', error);
      setAppointmentError('Error updating appointment.');
    } finally {
      setUpdatingAppointmentId(null);
    }
  };

  const openDetails = (appointment) => {
    setSelectedAppointment(appointment);
    setClinicalForm({
      diagnosis: appointment.diagnosis || '',
      prescription: appointment.prescription || '',
      notes: appointment.notes || '',
    });
  };

  const handleSaveClinicalNotes = async (e) => {
    e.preventDefault();
    if (!selectedAppointment) return;
    const apptId = selectedAppointment._id || selectedAppointment.id;
    setSavingClinical(true);
    setAppointmentError('');

    const result = await api.updateAppointment(apptId, {
      diagnosis: clinicalForm.diagnosis,
      prescription: clinicalForm.prescription,
      notes: clinicalForm.notes,
    });

    if (result.success && result.data) {
      setAppointments((prev) => prev.map((a) => ((a._id || a.id) === apptId ? result.data : a)));
      setSelectedAppointment(result.data);
    } else {
      setAppointmentError(result.message || 'Could not save clinical notes.');
    }
    setSavingClinical(false);
  };

  const todayIso = new Date().toISOString().split('T')[0];
  const todaysAppointments = appointments.filter(
    (a) => a.appointmentDate && new Date(a.appointmentDate).toISOString().split('T')[0] === todayIso
  );
  const upcomingAppointments = appointments.filter(
    (a) => a.status === 'scheduled' || a.status === 'confirmed'
  );
  const completedAppointments = appointments.filter((a) => a.status === 'completed');

  const doctorName = currentUser
    ? `Dr. ${currentUser.firstName || ''} ${currentUser.lastName || ''}`.trim()
    : 'Physician Workspace';

  const navItems = [
    { key: 'appointments', label: 'Appointments', icon: Calendar, badge: upcomingAppointments.length },
    { key: 'patients', label: 'Patients', icon: Users, badge: patients.length },
    { key: 'prescriptions', label: 'Prescriptions & Records', icon: Pill },
    { key: 'history', label: 'Consultation History', icon: History, badge: completedAppointments.length },
    { key: 'availability', label: 'Availability & Profile', icon: UserCheck },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-sky-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-slate-600">Loading physician workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <DashboardShell
      title={doctorName}
      subtitle={
        doctorProfile
          ? `${doctorProfile.specialization} • ${doctorProfile.qualification || 'MD'} • ${doctorProfile.experience} yrs experience`
          : 'Clinical Workspace'
      }
      roleLabel="Doctor Workspace"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onLogout={onLogout}
      headerActions={
        doctorProfile && (
          <button
            type="button"
            disabled={updatingAvailability}
            onClick={handleToggleAvailability}
            className={`min-h-[40px] px-4 py-2 rounded-lg text-sm font-medium text-white transition-colors disabled:opacity-50 ${
              doctorProfile.isAvailable
                ? 'bg-emerald-600 hover:bg-emerald-700'
                : 'bg-red-600 hover:bg-red-700'
            }`}
          >
            {updatingAvailability
              ? 'Updating...'
              : doctorProfile.isAvailable
              ? 'Status: Available'
              : 'Status: Unavailable'}
          </button>
        )
      }
    >
      {/* Top Clinical Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Today's Schedule"
          value={todaysAppointments.length}
          subtext="Appointments today"
          icon={Clock}
          tone="sky"
        />
        <StatCard
          label="Upcoming"
          value={upcomingAppointments.length}
          subtext="Active consultations"
          icon={Calendar}
          tone="teal"
        />
        <StatCard
          label="Completed"
          value={completedAppointments.length}
          subtext="Finished consultations"
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Consultation Fee"
          value={`$${doctorProfile?.consultationFee ?? 100}`}
          subtext={doctorProfile?.specialization || 'General'}
          icon={Stethoscope}
          tone="slate"
        />
      </div>

      {availabilityMessage && (
        <div className="bg-sky-50 border border-sky-200 rounded-lg p-3.5 text-sm text-sky-800">
          {availabilityMessage}
        </div>
      )}

      {appointmentError && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3.5 text-sm text-red-800">
          {appointmentError}
        </div>
      )}

      {/* Appointments Tab */}
      {activeTab === 'appointments' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Patient Appointments</h2>
            <span className="text-xs font-medium text-slate-500">
              {appointments.length} total
            </span>
          </div>

          {appointments.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={Calendar}
                title="No appointments assigned"
                description="Patients can book slots with you while your status is set to Available."
              />
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {appointments.map((appointment) => {
                const apptId = appointment._id || appointment.id;
                const patientName = appointment.patientId
                  ? `${appointment.patientId.firstName || ''} ${appointment.patientId.lastName || ''}`.trim() ||
                    'Patient'
                  : 'Patient';
                const apptDate = appointment.appointmentDate
                  ? new Date(appointment.appointmentDate).toLocaleDateString()
                  : 'N/A';
                const apptStatus = (appointment.status || 'scheduled').toLowerCase();

                return (
                  <div
                    key={apptId}
                    className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 hover:bg-slate-50/70"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2.5">
                        <h3 className="font-semibold text-slate-900">{patientName}</h3>
                        <StatusBadge status={apptStatus} />
                      </div>
                      <p className="text-sm text-slate-600">
                        {apptDate} at {appointment.timeSlot || '10:00'} &bull; Fee: $
                        {appointment.consultationFee ?? 100}
                      </p>
                      <p className="text-xs text-slate-500">
                        Symptoms: {appointment.symptoms || 'General consultation'}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={apptStatus === 'completed' || updatingAppointmentId === apptId}
                        onClick={() => updateAppointmentStatus(apptId, 'completed')}
                        className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {updatingAppointmentId === apptId
                          ? 'Updating...'
                          : apptStatus === 'completed'
                          ? 'Completed'
                          : 'Complete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => openDetails(appointment)}
                        className="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors"
                      >
                        Details
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Patients Tab */}
      {activeTab === 'patients' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="p-5 border-b border-slate-200">
            <h2 className="text-lg font-semibold text-slate-900">Registered Patient Records</h2>
          </div>
          {patients.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={Users}
                title="No patient profiles found"
                description="Patient medical profiles will appear here once created."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-sm text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Patient</th>
                    <th className="px-5 py-3 font-semibold">Age / Gender</th>
                    <th className="px-5 py-3 font-semibold">Blood Group</th>
                    <th className="px-5 py-3 font-semibold">Contact</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {patients.map((patient) => (
                    <tr key={patient._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-medium text-slate-900">
                        {patient.userId
                          ? `${patient.userId.firstName || ''} ${patient.userId.lastName || ''}`.trim()
                          : 'Patient'}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {patient.age != null ? `${patient.age} yrs` : '—'}
                        {patient.gender ? ` • ${patient.gender}` : ''}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">{patient.bloodGroup || '—'}</td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {patient.userId?.email || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Prescriptions & Records Tab */}
      {activeTab === 'prescriptions' && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">
            Prescriptions &amp; Clinical Notes
          </h2>
          {appointments.filter((a) => a.diagnosis || a.prescription).length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No clinical notes recorded yet"
              description="Open any appointment's Details modal to record diagnosis, prescription, and clinical notes."
            />
          ) : (
            <div className="grid gap-4">
              {appointments
                .filter((a) => a.diagnosis || a.prescription)
                .map((rec) => (
                  <div key={rec._id} className="bg-white rounded-xl border border-slate-200 p-5 space-y-1.5">
                    <div className="flex justify-between items-center">
                      <h3 className="font-semibold text-slate-900">
                        {rec.patientId
                          ? `${rec.patientId.firstName || ''} ${rec.patientId.lastName || ''}`.trim()
                          : 'Patient'}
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
                    {rec.prescription && (
                      <p className="text-sm text-slate-700">
                        <span className="font-medium">Prescription:</span> {rec.prescription}
                      </p>
                    )}
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* Consultation History Tab */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">Completed Consultations</h2>
          {completedAppointments.length === 0 ? (
            <EmptyState
              icon={History}
              title="No completed consultations"
              description="Completed appointments will be archived here for reference."
            />
          ) : (
            <div className="grid gap-4">
              {completedAppointments.map((appt) => (
                <div
                  key={appt._id}
                  className="bg-white rounded-xl border border-slate-200 p-5 flex items-center justify-between"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {appt.patientId
                        ? `${appt.patientId.firstName || ''} ${appt.patientId.lastName || ''}`.trim()
                        : 'Patient'}
                    </p>
                    <p className="text-sm text-slate-500">
                      {new Date(appt.appointmentDate).toLocaleDateString()} at {appt.timeSlot}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openDetails(appt)}
                    className="px-3.5 py-1.5 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    View Record
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Availability & Profile Tab */}
      {activeTab === 'availability' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Patient Booking Availability</h2>
              <p className="text-sm text-slate-500">
                When unavailable, patients cannot select you when scheduling appointments.
              </p>
            </div>
            {doctorProfile && (
              <button
                type="button"
                disabled={updatingAvailability}
                onClick={handleToggleAvailability}
                className={`min-h-[44px] px-5 py-2.5 rounded-lg font-medium text-sm text-white transition-colors disabled:opacity-50 ${
                  doctorProfile.isAvailable
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                {updatingAvailability
                  ? 'Updating...'
                  : doctorProfile.isAvailable
                  ? 'Set Unavailable'
                  : 'Set Available'}
              </button>
            )}
          </div>

          <DeleteAccountSection onDeleted={onLogout} />
        </div>
      )}

      {/* Appointment Details & Clinical Notes Modal */}
      {selectedAppointment && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-200 pb-3">
              <h3 className="text-lg font-bold text-slate-900">Consultation Details</h3>
              <button
                type="button"
                onClick={() => setSelectedAppointment(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm bg-slate-50 p-4 rounded-xl border border-slate-200">
              <p>
                <span className="font-semibold text-slate-700">Patient:</span>{' '}
                {selectedAppointment.patientId
                  ? `${selectedAppointment.patientId.firstName || ''} ${selectedAppointment.patientId.lastName || ''}`.trim()
                  : 'Patient'}
              </p>
              <p>
                <span className="font-semibold text-slate-700">Date:</span>{' '}
                {new Date(selectedAppointment.appointmentDate).toLocaleDateString()} at{' '}
                {selectedAppointment.timeSlot}
              </p>
              <p>
                <span className="font-semibold text-slate-700">Email:</span>{' '}
                {selectedAppointment.patientId?.email || '—'}
              </p>
              <p>
                <span className="font-semibold text-slate-700">Status:</span>{' '}
                <StatusBadge status={selectedAppointment.status} />
              </p>
              <p className="sm:col-span-2">
                <span className="font-semibold text-slate-700">Symptoms:</span>{' '}
                {selectedAppointment.symptoms || 'None recorded'}
              </p>
            </div>

            <form onSubmit={handleSaveClinicalNotes} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Diagnosis</label>
                <input
                  type="text"
                  value={clinicalForm.diagnosis}
                  onChange={(e) =>
                    setClinicalForm((prev) => ({ ...prev, diagnosis: e.target.value }))
                  }
                  placeholder="Enter clinical diagnosis"
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Prescription
                </label>
                <textarea
                  rows="2"
                  value={clinicalForm.prescription}
                  onChange={(e) =>
                    setClinicalForm((prev) => ({ ...prev, prescription: e.target.value }))
                  }
                  placeholder="Medications and dosage"
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Clinical Notes
                </label>
                <textarea
                  rows="2"
                  value={clinicalForm.notes}
                  onChange={(e) =>
                    setClinicalForm((prev) => ({ ...prev, notes: e.target.value }))
                  }
                  placeholder="Follow-up instructions"
                  className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-slate-200">
                {(selectedAppointment.status || '').toLowerCase() !== 'completed' && (
                  <button
                    type="button"
                    disabled={
                      updatingAppointmentId === (selectedAppointment._id || selectedAppointment.id)
                    }
                    onClick={() =>
                      updateAppointmentStatus(
                        selectedAppointment._id || selectedAppointment.id,
                        'completed'
                      )
                    }
                    className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 disabled:opacity-50"
                  >
                    Mark Completed
                  </button>
                )}
                <button
                  type="submit"
                  disabled={savingClinical}
                  className="px-4 py-2 rounded-lg bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 disabled:opacity-50"
                >
                  {savingClinical ? 'Saving...' : 'Save Clinical Notes'}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedAppointment(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50"
                >
                  Close
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardShell>
  );
};

export default DoctorDashboard;
