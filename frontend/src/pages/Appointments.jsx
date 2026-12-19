// pages/Appointments.jsx
import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Calendar, Clock, Search, Stethoscope, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';
import { trackEvent } from '../utils/analytics';
import { StatusBadge, EmptyState } from '../components/ui/DashboardShell';

const TIME_SLOTS = ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00', '17:00'];

const getDoctorDisplayName = (doctor) => {
  if (!doctor) return 'Physician';
  const first = doctor.userId?.firstName || '';
  const last = doctor.userId?.lastName || '';
  const full = `${first} ${last}`.trim();
  return full ? `Dr. ${full}` : 'Physician';
};

const Appointments = ({ userRole }) => {
  const location = useLocation();
  const canBook = userRole === 'patient';
  const [doctors, setDoctors] = useState([]);
  const [upcomingAppointments, setUpcomingAppointments] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [loadingAppointments, setLoadingAppointments] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSpecialization, setSelectedSpecialization] = useState('');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [formData, setFormData] = useState({
    doctorId: '',
    appointmentDate: '',
    timeSlot: '',
    symptoms: '',
  });
  const [bookedSlots, setBookedSlots] = useState([]);
  const [cancellingId, setCancellingId] = useState(null);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      setLoadingDoctors(true);
      setLoadingAppointments(true);

      const [docsList, apptsList] = await Promise.all([
        api.getDoctors({ availableOnly: true }),
        api.getAppointments(),
      ]);

      if (!active) return;
      const availableDoctors = Array.isArray(docsList) ? docsList : [];
      setDoctors(availableDoctors);
      setUpcomingAppointments(Array.isArray(apptsList) ? apptsList : []);

      const preselected = location.state?.selectedDoctor;
      if (preselected?._id && availableDoctors.some((d) => d._id === preselected._id)) {
        setFormData((prev) => ({ ...prev, doctorId: preselected._id }));
      }

      setLoadingDoctors(false);
      setLoadingAppointments(false);
    };

    loadData();
    return () => {
      active = false;
    };
  }, [location.state]);

  useEffect(() => {
    let active = true;
    const loadSlots = async () => {
      if (!formData.doctorId || !formData.appointmentDate) {
        setBookedSlots([]);
        return;
      }
      const result = await api.getBookedSlots(formData.doctorId, formData.appointmentDate);
      if (!active) return;
      setBookedSlots(Array.isArray(result.bookedSlots) ? result.bookedSlots : []);
    };
    loadSlots();
    return () => {
      active = false;
    };
  }, [formData.doctorId, formData.appointmentDate]);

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

  const selectedDoctor = doctors.find((d) => d._id === formData.doctorId) || null;
  const availableSlots = TIME_SLOTS.filter((slot) => !bookedSlots.includes(slot));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    if (!formData.doctorId || !formData.appointmentDate || !formData.timeSlot) {
      setError('Please select a doctor, date, and time slot.');
      return;
    }

    setSubmitting(true);
    const result = await api.createAppointment({
      doctorId: formData.doctorId,
      appointmentDate: formData.appointmentDate,
      timeSlot: formData.timeSlot,
      consultationFee: selectedDoctor?.consultationFee ?? 100,
      symptoms: formData.symptoms,
    });

    if (result.success) {
      trackEvent('appointment_booked');
      setSuccessMessage('Appointment booked successfully!');
      setFormData({
        doctorId: formData.doctorId,
        appointmentDate: '',
        timeSlot: '',
        symptoms: '',
      });
      const updated = await api.getAppointments();
      setUpcomingAppointments(Array.isArray(updated) ? updated : []);
    } else {
      const detail = result.errors?.length
        ? `: ${result.errors.map((err) => err.message).join(', ')}`
        : '';
      setError((result.message || 'Failed to book appointment.') + detail);
    }

    setSubmitting(false);
  };

  const handleCancelAppointment = async (appointmentId) => {
    if (!appointmentId) return;
    setError('');
    setSuccessMessage('');
    setCancellingId(appointmentId);
    const result = await api.updateAppointment(appointmentId, { status: 'cancelled' });
    if (result.success) {
      setUpcomingAppointments((prev) =>
        prev.map((appt) => (appt._id === appointmentId ? { ...appt, status: 'cancelled' } : appt))
      );
      setSuccessMessage('Appointment cancelled.');
      if (formData.doctorId && formData.appointmentDate) {
        const slots = await api.getBookedSlots(formData.doctorId, formData.appointmentDate);
        setBookedSlots(Array.isArray(slots.bookedSlots) ? slots.bookedSlots : []);
      }
    } else {
      setError(result.message || 'Could not cancel this appointment.');
    }
    setCancellingId(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            Clinical Scheduling
          </p>
          <h1 className="text-3xl font-bold text-slate-900 mt-1">Book an Appointment</h1>
          <p className="text-sm text-slate-600 mt-1">
            Select an available specialist and reserve your consultation slot.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Booking Form */}
          <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 shadow-xs p-6 sm:p-8 space-y-5">
            <h2 className="text-lg font-semibold text-slate-900">Appointment Details</h2>
            {!canBook && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3.5 text-sm text-amber-800">
                Booking is available to patients. Physicians can manage visits from the doctor dashboard.
              </div>
            )}

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3.5 text-sm text-red-800">
                {error}
              </div>
            )}

            {successMessage && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3.5 text-sm text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successMessage}</span>
              </div>
            )}

            {/* Search & Filter */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search doctor or specialty..."
                  className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500"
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

            <form onSubmit={handleSubmit} className="space-y-4">
              {!canBook ? null : (
              <>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Select Available Doctor *
                </label>
                {loadingDoctors ? (
                  <p className="text-sm text-slate-500 py-2">Loading available doctors...</p>
                ) : filteredDoctors.length === 0 ? (
                  <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">
                    No available doctors found. Adjust your filters or check back later.
                  </div>
                ) : (
                  <select
                    value={formData.doctorId}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, doctorId: e.target.value }))
                    }
                    required
                    disabled={submitting}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 disabled:bg-slate-50"
                  >
                    <option value="">Choose an available doctor</option>
                    {filteredDoctors.map((doc) => (
                      <option key={doc._id} value={doc._id}>
                        {getDoctorDisplayName(doc)} — {doc.specialization} (${doc.consultationFee ?? 100})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {selectedDoctor && (
                <div className="bg-sky-50 border border-sky-200 rounded-lg p-4 text-sm space-y-1">
                  <p className="font-semibold text-slate-900">
                    {getDoctorDisplayName(selectedDoctor)} ({selectedDoctor.qualification || 'MD'})
                  </p>
                  <p className="text-slate-600">
                    {selectedDoctor.specialization} &bull; {selectedDoctor.experience} years
                    experience
                  </p>
                  <p className="text-sky-800 font-semibold">
                    Consultation Fee: ${selectedDoctor.consultationFee ?? 100}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Appointment Date *
                  </label>
                  <input
                    type="date"
                    value={formData.appointmentDate}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, appointmentDate: e.target.value }))
                    }
                    min={new Date().toISOString().split('T')[0]}
                    required
                    disabled={submitting}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 disabled:bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Time Slot *
                  </label>
                  <select
                    value={formData.timeSlot}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, timeSlot: e.target.value }))
                    }
                    required
                    disabled={submitting}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 disabled:bg-slate-50"
                  >
                    <option value="">Select time slot</option>
                    {availableSlots.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Symptoms / Reason for Visit
                </label>
                <textarea
                  value={formData.symptoms}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, symptoms: e.target.value }))
                  }
                  rows="3"
                  disabled={submitting}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 disabled:bg-slate-50"
                  placeholder="Briefly describe your symptoms or reason for consultation"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || loadingDoctors || filteredDoctors.length === 0 || availableSlots.length === 0}
                className="w-full min-h-[44px] bg-sky-600 text-white py-2.5 px-4 rounded-lg font-semibold text-sm hover:bg-sky-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? 'Booking Appointment...' : 'Confirm Appointment'}
              </button>
              </>
              )}
            </form>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-slate-900">Available Specialists</h3>
                <Stethoscope className="w-4 h-4 text-teal-600" />
              </div>

              {loadingDoctors ? (
                <p className="text-sm text-slate-500 py-4">Loading specialists...</p>
              ) : filteredDoctors.length === 0 ? (
                <EmptyState
                  icon={Stethoscope}
                  title="No available specialists"
                  description="No physicians match your current filters."
                />
              ) : (
                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                  {filteredDoctors.map((doc) => (
                    <button
                      key={doc._id}
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, doctorId: doc._id }))}
                      className={`w-full text-left p-3.5 rounded-lg border transition-colors ${
                        formData.doctorId === doc._id
                          ? 'border-sky-600 bg-sky-50'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <p className="font-semibold text-sm text-slate-900">
                            {getDoctorDisplayName(doc)}
                          </p>
                          <p className="text-xs text-sky-700 font-medium">
                            {doc.specialization} &bull; {doc.qualification || 'MD'}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {doc.experience} yrs exp &bull; ${doc.consultationFee ?? 100}
                          </p>
                        </div>
                        <StatusBadge status="Available" />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-slate-900">Your Appointments</h3>
                <Calendar className="w-4 h-4 text-sky-600" />
              </div>

              {loadingAppointments ? (
                <p className="text-sm text-slate-500 py-4">Loading appointments...</p>
              ) : upcomingAppointments.length === 0 ? (
                <EmptyState
                  icon={Clock}
                  title="No appointments yet"
                  description="Your booked consultations will appear here."
                />
              ) : (
                <div className="space-y-3">
                  {upcomingAppointments.map((appt) => (
                    <div
                      key={appt._id}
                      className="p-3.5 rounded-lg border border-slate-200 flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-semibold text-sm text-slate-900">
                          {getDoctorDisplayName(appt.doctorId)}
                        </p>
                        <p className="text-xs text-slate-500">
                          {new Date(appt.appointmentDate).toLocaleDateString()} at {appt.timeSlot}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={appt.status} />
                        {canBook &&
                          (appt.status === 'scheduled' || appt.status === 'confirmed') && (
                            <button
                              type="button"
                              disabled={cancellingId === appt._id}
                              onClick={() => handleCancelAppointment(appt._id)}
                              className="text-xs font-medium text-red-600 hover:text-red-700 disabled:opacity-50"
                            >
                              {cancellingId === appt._id ? 'Cancelling...' : 'Cancel'}
                            </button>
                          )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Appointments;
