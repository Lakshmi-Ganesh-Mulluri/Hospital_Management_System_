// pages/AdminDashboard.jsx
import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Users,
  Stethoscope,
  Calendar,
  Building2,
  BarChart3,
  ShieldCheck,
  UserPlus,
  DollarSign,
} from 'lucide-react';
import { api } from '../services/api';
import DashboardShell, { StatCard, StatusBadge, EmptyState } from '../components/ui/DashboardShell';

const AdminDashboard = ({ user, onLogout, systemHealth }) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [users, setUsers] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  const [staff, setStaff] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadAll = async () => {
      setLoading(true);
      const [u, d, p, s, a] = await Promise.all([
        api.getUsers(),
        api.getDoctors(),
        api.getPatients(),
        api.getStaff(),
        api.getAppointments(),
      ]);
      if (!active) return;
      setUsers(Array.isArray(u) ? u : []);
      setDoctors(Array.isArray(d) ? d : []);
      setPatients(Array.isArray(p) ? p : []);
      setStaff(Array.isArray(s) ? s : []);
      setAppointments(Array.isArray(a) ? a : []);
      setLoading(false);
    };
    loadAll();
    return () => {
      active = false;
    };
  }, []);

  const totalRevenue = appointments
    .filter((a) => a.status !== 'cancelled')
    .reduce((sum, a) => sum + (Number(a.consultationFee) || 0), 0);

  const departments = Object.entries(
    doctors.reduce((acc, doc) => {
      const dept = doc.department || doc.specialization || 'General';
      acc[dept] = (acc[dept] || 0) + 1;
      return acc;
    }, {})
  );

  const statusCounts = ['scheduled', 'confirmed', 'completed', 'cancelled'].map((status) => ({
    status,
    count: appointments.filter((a) => a.status === status).length,
  }));

  const navItems = [
    { key: 'overview', label: 'Overview', icon: LayoutDashboard },
    { key: 'doctors', label: 'Doctors', icon: Stethoscope, badge: doctors.length },
    { key: 'patients', label: 'Patients', icon: Users, badge: patients.length },
    { key: 'staff', label: 'Staff', icon: UserPlus, badge: staff.length },
    { key: 'appointments', label: 'Appointments', icon: Calendar, badge: appointments.length },
    { key: 'departments', label: 'Departments', icon: Building2 },
    { key: 'analytics', label: 'Reports & Revenue', icon: BarChart3 },
  ];

  const displayName = user
    ? `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email
    : 'Administrator';

  return (
    <DashboardShell
      title="Hospital Administration"
      subtitle={`Signed in as ${displayName} • System status: ${systemHealth?.database || 'Online'}`}
      roleLabel="Admin Console"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onLogout={onLogout}
    >
      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Patients"
          value={patients.length || users.filter((u) => u.userType === 'patient').length}
          subtext="Registered patient accounts"
          icon={Users}
          tone="sky"
        />
        <StatCard
          label="Total Doctors"
          value={doctors.length}
          subtext={`${doctors.filter((d) => d.isAvailable).length} currently available`}
          icon={Stethoscope}
          tone="teal"
        />
        <StatCard
          label="Appointments"
          value={appointments.length}
          subtext={`${appointments.filter((a) => a.status === 'completed').length} completed`}
          icon={Calendar}
          tone="emerald"
        />
        <StatCard
          label="Consultation Revenue"
          value={`$${totalRevenue}`}
          subtext={`${staff.length} staff profiles`}
          icon={DollarSign}
          tone="slate"
        />
      </div>

      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          Loading hospital metrics...
        </div>
      ) : (
        <>
          {/* Overview */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                <h2 className="text-lg font-semibold text-slate-900">Appointment Breakdown</h2>
                <div className="space-y-3">
                  {statusCounts.map((item) => {
                    const pct = appointments.length
                      ? Math.round((item.count / appointments.length) * 100)
                      : 0;
                    return (
                      <div key={item.status} className="space-y-1">
                        <div className="flex justify-between text-sm">
                          <span className="capitalize font-medium text-slate-700">
                            {item.status}
                          </span>
                          <span className="text-slate-500">
                            {item.count} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full bg-sky-600 rounded-full"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                <h2 className="text-lg font-semibold text-slate-900">Registered User Accounts</h2>
                {users.length === 0 ? (
                  <EmptyState icon={Users} title="No users found" />
                ) : (
                  <div className="divide-y divide-slate-200">
                    {users.slice(0, 6).map((u) => (
                      <div key={u._id} className="py-2.5 flex items-center justify-between text-sm">
                        <div>
                          <p className="font-medium text-slate-900">
                            {u.firstName} {u.lastName}
                          </p>
                          <p className="text-xs text-slate-500">{u.email}</p>
                        </div>
                        <StatusBadge status={u.userType} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Doctors Table */}
          {activeTab === 'doctors' && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="p-5 border-b border-slate-200">
                <h2 className="text-lg font-semibold text-slate-900">Doctor Directory</h2>
              </div>
              {doctors.length === 0 ? (
                <div className="p-6">
                  <EmptyState icon={Stethoscope} title="No doctors registered" />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-sm text-left">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="px-5 py-3 font-semibold">Physician</th>
                        <th className="px-5 py-3 font-semibold">Specialization</th>
                        <th className="px-5 py-3 font-semibold">Experience</th>
                        <th className="px-5 py-3 font-semibold">Fee</th>
                        <th className="px-5 py-3 font-semibold">Availability</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {doctors.map((doc) => (
                        <tr key={doc._id} className="hover:bg-slate-50/70">
                          <td className="px-5 py-3.5 font-medium text-slate-900">
                            Dr. {doc.userId?.firstName} {doc.userId?.lastName}
                          </td>
                          <td className="px-5 py-3.5 text-slate-600">{doc.specialization}</td>
                          <td className="px-5 py-3.5 text-slate-600">{doc.experience} yrs</td>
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

          {/* Patients Table */}
          {activeTab === 'patients' && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="p-5 border-b border-slate-200">
                <h2 className="text-lg font-semibold text-slate-900">Patient Management</h2>
              </div>
              {users.filter((u) => u.userType === 'patient').length === 0 ? (
                <div className="p-6">
                  <EmptyState icon={Users} title="No patient accounts found" />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] text-sm text-left">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="px-5 py-3 font-semibold">Name</th>
                        <th className="px-5 py-3 font-semibold">Email</th>
                        <th className="px-5 py-3 font-semibold">Phone</th>
                        <th className="px-5 py-3 font-semibold">Joined</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {users
                        .filter((u) => u.userType === 'patient')
                        .map((p) => (
                          <tr key={p._id} className="hover:bg-slate-50/70">
                            <td className="px-5 py-3.5 font-medium text-slate-900">
                              {p.firstName} {p.lastName}
                            </td>
                            <td className="px-5 py-3.5 text-slate-600">{p.email}</td>
                            <td className="px-5 py-3.5 text-slate-600">{p.phone || '—'}</td>
                            <td className="px-5 py-3.5 text-slate-500">
                              {p.createdAt ? new Date(p.createdAt).toLocaleDateString() : '—'}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Staff Table */}
          {activeTab === 'staff' && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="p-5 border-b border-slate-200">
                <h2 className="text-lg font-semibold text-slate-900">Hospital Staff</h2>
              </div>
              {users.filter((u) => u.userType === 'staff' || u.userType === 'admin').length === 0 ? (
                <div className="p-6">
                  <EmptyState icon={ShieldCheck} title="No staff accounts found" />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] text-sm text-left">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="px-5 py-3 font-semibold">Name</th>
                        <th className="px-5 py-3 font-semibold">Email</th>
                        <th className="px-5 py-3 font-semibold">Role</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {users
                        .filter((u) => u.userType === 'staff' || u.userType === 'admin')
                        .map((s) => (
                          <tr key={s._id} className="hover:bg-slate-50/70">
                            <td className="px-5 py-3.5 font-medium text-slate-900">
                              {s.firstName} {s.lastName}
                            </td>
                            <td className="px-5 py-3.5 text-slate-600">{s.email}</td>
                            <td className="px-5 py-3.5">
                              <StatusBadge status={s.userType} />
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Appointments Table */}
          {activeTab === 'appointments' && (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="p-5 border-b border-slate-200">
                <h2 className="text-lg font-semibold text-slate-900">All Hospital Appointments</h2>
              </div>
              {appointments.length === 0 ? (
                <div className="p-6">
                  <EmptyState icon={Calendar} title="No appointments recorded" />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-sm text-left">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="px-5 py-3 font-semibold">Patient</th>
                        <th className="px-5 py-3 font-semibold">Doctor</th>
                        <th className="px-5 py-3 font-semibold">Date &amp; Time</th>
                        <th className="px-5 py-3 font-semibold">Fee</th>
                        <th className="px-5 py-3 font-semibold">Status</th>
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
                          <td className="px-5 py-3.5 font-medium text-slate-900">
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

          {/* Departments */}
          {activeTab === 'departments' && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold text-slate-900">Clinical Departments</h2>
              {departments.length === 0 ? (
                <EmptyState icon={Building2} title="No active departments" />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {departments.map(([dept, count]) => (
                    <div
                      key={dept}
                      className="bg-white rounded-xl border border-slate-200 p-5 flex items-center justify-between"
                    >
                      <div>
                        <h3 className="font-semibold text-slate-900">{dept}</h3>
                        <p className="text-xs text-slate-500">Active clinical specialty</p>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-sky-50 text-sky-700 text-xs font-semibold border border-sky-200">
                        {count} {count === 1 ? 'doctor' : 'doctors'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Reports & Revenue */}
          {activeTab === 'analytics' && (
            <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
              <h2 className="text-lg font-semibold text-slate-900">Revenue &amp; Operations Summary</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-slate-500">Total Billed Consultations</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">${totalRevenue}</p>
                </div>
                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-slate-500">Completion Rate</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">
                    {appointments.length
                      ? `${Math.round(
                          (appointments.filter((a) => a.status === 'completed').length /
                            appointments.length) *
                            100
                        )}%`
                      : '0%'}
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                  <p className="text-slate-500">Database Connectivity</p>
                  <p className="text-2xl font-bold text-emerald-700 mt-1">
                    {systemHealth?.database || 'Connected'}
                  </p>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </DashboardShell>
  );
};

export default AdminDashboard;
