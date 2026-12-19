import React, { useState, useEffect } from 'react';
import { Video, Search, Calendar, Clock, CheckCircle2, Stethoscope } from 'lucide-react';
import { api } from '../services/api';
import { StatusBadge, EmptyState } from '../components/ui/DashboardShell';

const TIME_SLOTS = ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00'];

const getDoctorDisplayName = (doctor) => {
  if (!doctor) return 'Physician';
  const first = doctor.userId?.firstName || '';
  const last = doctor.userId?.lastName || '';
  const full = `${first} ${last}`.trim();
  return full ? `Dr. ${full}` : 'Physician';
};

const OnlineConsultation = () => {
  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [consultationDate, setConsultationDate] = useState('');
  const [consultationTime, setConsultationTime] = useState('');
  const [symptoms, setSymptoms] = useState('');
  const [search, setSearch] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [meetingLink, setMeetingLink] = useState('');
  const [appointments, setAppointments] = useState([]);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      setLoadingDoctors(true);
      const [docs, appts] = await Promise.all([
        api.getDoctors({ availableOnly: true }),
        api.getAppointments(),
      ]);
      if (!active) return;
      setDoctors(Array.isArray(docs) ? docs : []);
      setAppointments(Array.isArray(appts) ? appts : []);
      setLoadingDoctors(false);
    };
    loadData();
    return () => {
      active = false;
    };
  }, []);

  const filteredDoctors = doctors.filter((doc) => {
    const name = getDoctorDisplayName(doc).toLowerCase();
    const spec = (doc.specialization || '').toLowerCase();
    return name.includes(search.toLowerCase()) || spec.includes(search.toLowerCase());
  });

  const handleScheduleConsultation = async (e) => {
    e.preventDefault();
    setError('');
    setMeetingLink('');

    if (!selectedDoctor || !consultationDate || !consultationTime) {
      setError('Please select a doctor, date, and time slot.');
      return;
    }

    setSubmitting(true);
    const res = await api.createAppointment({
      doctorId: selectedDoctor._id,
      appointmentDate: consultationDate,
      timeSlot: consultationTime,
      consultationFee: selectedDoctor.consultationFee ?? 100,
      symptoms: symptoms || 'Online Telehealth Consultation',
    });

    if (res.success) {
      const code = Math.random().toString(36).slice(2, 10);
      setMeetingLink(`https://meet.medicare.local/${code}`);
      setConsultationDate('');
      setConsultationTime('');
      setSymptoms('');
      const updated = await api.getAppointments();
      setAppointments(Array.isArray(updated) ? updated : []);
    } else {
      setError(res.message || 'Could not schedule online consultation.');
    }
    setSubmitting(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            Telehealth Services
          </p>
          <h1 className="text-3xl font-bold text-slate-900 mt-1">Online Consultation</h1>
          <p className="text-sm text-slate-600 mt-1">
            Schedule a secure remote video consultation with an available MediCare+ specialist.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Available Doctors */}
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search available specialists..."
                  className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            {loadingDoctors ? (
              <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
                Loading available specialists...
              </div>
            ) : filteredDoctors.length === 0 ? (
              <EmptyState
                icon={Stethoscope}
                title="No online specialists available"
                description="Adjust your search filter or check back shortly."
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredDoctors.map((doc) => {
                  const selected = selectedDoctor?._id === doc._id;
                  return (
                    <button
                      key={doc._id}
                      type="button"
                      onClick={() => setSelectedDoctor(doc)}
                      className={`text-left bg-white rounded-xl border p-5 space-y-2 transition-colors ${
                        selected
                          ? 'border-sky-600 ring-2 ring-sky-100'
                          : 'border-slate-200 hover:border-sky-300'
                      }`}
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <h3 className="font-semibold text-slate-900">
                            {getDoctorDisplayName(doc)}
                          </h3>
                          <p className="text-xs font-medium text-sky-700">{doc.specialization}</p>
                        </div>
                        <StatusBadge status="Available" />
                      </div>
                      <p className="text-xs text-slate-500">
                        {doc.qualification || 'MD'} &bull; {doc.experience} yrs experience
                      </p>
                      <p className="text-sm font-semibold text-slate-900 pt-1">
                        Fee: ${doc.consultationFee ?? 100}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Booking Form */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-sky-50 text-sky-600">
                  <Video className="w-5 h-5" />
                </div>
                <h2 className="text-lg font-semibold text-slate-900">Schedule Video Visit</h2>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-800">
                  {error}
                </div>
              )}

              {meetingLink && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 text-sm text-emerald-900 space-y-1">
                  <div className="flex items-center gap-2 font-semibold">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Consultation Scheduled</span>
                  </div>
                  <p className="text-xs break-all">
                    Video Room Link: <span className="font-mono underline">{meetingLink}</span>
                  </p>
                </div>
              )}

              <form onSubmit={handleScheduleConsultation} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Selected Specialist
                  </label>
                  <div className="px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-800">
                    {selectedDoctor
                      ? `${getDoctorDisplayName(selectedDoctor)} (${selectedDoctor.specialization})`
                      : 'Select a doctor from the list'}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Date *</label>
                  <input
                    type="date"
                    required
                    min={new Date().toISOString().split('T')[0]}
                    value={consultationDate}
                    onChange={(e) => setConsultationDate(e.target.value)}
                    disabled={submitting}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Time Slot *
                  </label>
                  <select
                    required
                    value={consultationTime}
                    onChange={(e) => setConsultationTime(e.target.value)}
                    disabled={submitting}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500"
                  >
                    <option value="">Choose time slot</option>
                    {TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Consultation Notes
                  </label>
                  <textarea
                    rows="2"
                    value={symptoms}
                    onChange={(e) => setSymptoms(e.target.value)}
                    disabled={submitting}
                    placeholder="Reason for video visit..."
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || !selectedDoctor}
                  className="w-full min-h-[44px] bg-sky-600 text-white py-2.5 rounded-lg text-sm font-semibold hover:bg-sky-700 transition-colors disabled:opacity-50"
                >
                  {submitting ? 'Scheduling...' : 'Confirm Online Consultation'}
                </button>
              </form>
            </div>

            {appointments.length > 0 && (
              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                <h3 className="text-sm font-semibold text-slate-900">Recent Bookings</h3>
                <div className="space-y-2">
                  {appointments.slice(0, 3).map((appt) => (
                    <div
                      key={appt._id}
                      className="text-xs flex items-center justify-between py-2 border-b border-slate-100 last:border-0"
                    >
                      <span className="flex items-center gap-1.5 text-slate-700">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {new Date(appt.appointmentDate).toLocaleDateString()} &bull;{' '}
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {appt.timeSlot}
                      </span>
                      <StatusBadge status={appt.status} />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default OnlineConsultation;
