// pages/StaffDashboard.jsx
import React, { useState, useEffect } from 'react';
import {
  Activity,
  Users,
  Calendar,
  Stethoscope,
  CreditCard,
  CheckCircle2,
  ClipboardList,
} from 'lucide-react';
import { api } from '../services/api';
import DashboardShell, { StatCard, StatusBadge, EmptyState } from '../components/ui/DashboardShell';

const StaffDashboard = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [appointments, setAppointments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const loadData = async () => {
    setLoading(true);
    const [appts, pats, docs] = await Promise.all([
      api.getAppointments(),
      api.getPatients(),
      api.getDoctors(),
    ]);
    setAppointments(Array.isArray(appts) ? appts : []);
    setPatients(Array.isArray(pats) ? pats : []);
    setDoctors(Array.isArray(docs) ? docs : []);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleStatusUpdate = async (appointmentId, status) => {
    setUpdatingId(appointmentId);
    const res = await api.updateAppointment(appointmentId, { status });
    if (res.success && res.data) {
      setAppointments((prev) => prev.map((a) => (a._id === appointmentId ? res.data : a)));
    }
    setUpdatingId(null);
  };

  const navItems = [
    { key: 'overview', label: 'Daily Activity', icon: Activity },
    { key: 'appointments', label: 'Appointment Desk', icon: Calendar, badge: appointments.length },
    { key: 'patients', label: 'Patient Records', icon: Users, badge: patients.length },
    { key: 'doctors', label: 'Doctor Availability', icon: Stethoscope, badge: doctors.length },
    { key: 'billing', label: 'Billing Assistance', icon: CreditCard },
  ];

  const displayName = user
    ? `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email
    : 'Staff Member';

  return (
    <DashboardShell
      title="Front Desk & Staff Workspace"
      subtitle={`Signed in as ${displayName}`}
      roleLabel="Staff Portal"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onLogout={onLogout}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Appointments"
          value={appointments.length}
          subtext="Hospital schedule"
          icon={Calendar}
          tone="sky"
        />
        <StatCard
          label="Pending Confirmation"
          value={appointments.filter((a) => a.status === 'scheduled').length}
          subtext="Awaiting front-desk check-in"
          icon={ClipboardList}
          tone="amber"
        />
        <StatCard
          label="Available Doctors"
          value={doctors.filter((d) => d.isAvailable).length}
          subtext={`Out of ${doctors.length} registered`}
          icon={Stethoscope}
          tone="teal"
        />
        <StatCard
          label="Patient Profiles"
          value={patients.length}
          subtext="Active records"
          icon={Users}
          tone="emerald"
        />
      </div>

      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          Loading front-desk workspace...
        </div>
      ) : (
        <>
          {activeTab === 'overview' && (
            <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
              <h2 className="text-lg font-semibold text-slate-900">Daily Activity Overview</h2>
              {appointments.length === 0 ? (
                <EmptyState
                  icon={Activity}
                  title="No appointments scheduled yet"
                  description="New patient bookings will appear here for check-in and coordination."
                />
              ) : (
                <div className="divide-y divide-slate-200">
                  {appointments.slice(0, 6).map((appt) => (
                    <div
                      key={appt._id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm"
                    >
                      <div>
                        <p className="font-medium text-slate-900">
                          {appt.patientId?.firstName} {appt.patientId?.lastName} &rarr; Dr.{' '}
                          {appt.doctorId?.userId?.firstName} {appt.doctorId?.userId?.lastName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {new Date(appt.appointmentDate).toLocaleDateString()} at {appt.timeSlot}
                        </p>
                      </div>
                      <StatusBadge status={appt.status} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'appointments' && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="p-5 border-b border-slate-200">
                <h2 className="text-lg font-semibold text-slate-900">
                  Appointment Scheduling &amp; Status
                </h2>
              </div>
              {appointments.length === 0 ? (
                <div className="p-6">
                  <EmptyState icon={Calendar} title="No appointments found" />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] text-sm text-left">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="px-5 py-3 font-semibold">Patient</th>
                        <th className="px-5 py-3 font-semibold">Doctor</th>
                        <th className="px-5 py-3 font-semibold">Date &amp; Time</th>
                        <th className="px-5 py-3 font-semibold">Status</th>
                        <th className="px-5 py-3 font-semibold text-right">Update</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {appointments.map((appt) => (
                        <tr key={appt._id} className="hover:bg-slate-50/70">
                          <td className="px-5 py-3.5 font-medium text-slate-900">
                            {appt.patientId?.firstName} {appt.patientId?.lastName}
                          </td>
                          <td className="px-5 py-3.5 text-slate-600">
                            Dr. {appt.doctorId?.userId?.firstName} {appt.doctorId?.userId?.lastName}
                          </td>
                          <td className="px-5 py-3.5 text-slate-600">
                            {new Date(appt.appointmentDate).toLocaleDateString()} &bull;{' '}
                            {appt.timeSlot}
                          </td>
                          <td className="px-5 py-3.5">
                            <StatusBadge status={appt.status} />
                          </td>
                          <td className="px-5 py-3.5 text-right space-x-2">
                            {appt.status === 'scheduled' && (
                              <button
                                type="button"
                                disabled={updatingId === appt._id}
                                onClick={() => handleStatusUpdate(appt._id, 'confirmed')}
                                className="px-3 py-1 rounded bg-sky-600 text-white text-xs font-medium hover:bg-sky-700 disabled:opacity-50"
                              >
                                Confirm
                              </button>
                            )}
                            {appt.status !== 'completed' && appt.status !== 'cancelled' && (
                              <button
                                type="button"
                                disabled={updatingId === appt._id}
                                onClick={() => handleStatusUpdate(appt._id, 'cancelled')}
                                className="px-3 py-1 rounded border border-red-200 text-red-600 text-xs font-medium hover:bg-red-50 disabled:opacity-50"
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

          {activeTab === 'patients' && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="p-5 border-b border-slate-200">
                <h2 className="text-lg font-semibold text-slate-900">Patient Records</h2>
              </div>
              {patients.length === 0 ? (
                <div className="p-6">
                  <EmptyState icon={Users} title="No patient records found" />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[580px] text-sm text-left">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="px-5 py-3 font-semibold">Name</th>
                        <th className="px-5 py-3 font-semibold">Age / Gender</th>
                        <th className="px-5 py-3 font-semibold">Blood Group</th>
                        <th className="px-5 py-3 font-semibold">Email</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {patients.map((p) => (
                        <tr key={p._id}>
                          <td className="px-5 py-3.5 font-medium text-slate-900">
                            {p.userId?.firstName} {p.userId?.lastName}
                          </td>
                          <td className="px-5 py-3.5 text-slate-600">
                            {p.age} yrs &bull; {p.gender}
                          </td>
                          <td className="px-5 py-3.5 text-slate-600">{p.bloodGroup || '—'}</td>
                          <td className="px-5 py-3.5 text-slate-600">{p.userId?.email || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'doctors' && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="p-5 border-b border-slate-200">
                <h2 className="text-lg font-semibold text-slate-900">Doctor Availability</h2>
              </div>
              {doctors.length === 0 ? (
                <div className="p-6">
                  <EmptyState icon={Stethoscope} title="No doctors registered" />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] text-sm text-left">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="px-5 py-3 font-semibold">Doctor</th>
                        <th className="px-5 py-3 font-semibold">Specialization</th>
                        <th className="px-5 py-3 font-semibold">Fee</th>
                        <th className="px-5 py-3 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {doctors.map((doc) => (
                        <tr key={doc._id}>
                          <td className="px-5 py-3.5 font-medium text-slate-900">
                            Dr. {doc.userId?.firstName} {doc.userId?.lastName}
                          </td>
                          <td className="px-5 py-3.5 text-slate-600">{doc.specialization}</td>
                          <td className="px-5 py-3.5 font-medium text-slate-900">
                            ${doc.consultationFee ?? 100}
                          </td>
                          <td className="px-5 py-3.5">
                            <StatusBadge status={doc.isAvailable ? 'Available' : 'Unavailable'} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'billing' && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="p-5 border-b border-slate-200 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-slate-900">Billing Assistance</h2>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  Synced with appointments
                </span>
              </div>
              {appointments.length === 0 ? (
                <div className="p-6">
                  <EmptyState icon={CreditCard} title="No billing records" />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] text-sm text-left">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="px-5 py-3 font-semibold">Patient</th>
                        <th className="px-5 py-3 font-semibold">Date</th>
                        <th className="px-5 py-3 font-semibold">Fee</th>
                        <th className="px-5 py-3 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {appointments.map((appt) => (
                        <tr key={appt._id}>
                          <td className="px-5 py-3.5 font-medium text-slate-900">
                            {appt.patientId?.firstName} {appt.patientId?.lastName}
                          </td>
                          <td className="px-5 py-3.5 text-slate-600">
                            {new Date(appt.appointmentDate).toLocaleDateString()}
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
        </>
      )}
    </DashboardShell>
  );
};

export default StaffDashboard;
