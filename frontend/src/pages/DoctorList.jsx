// pages/DoctorList.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Stethoscope, RotateCcw } from 'lucide-react';
import { api } from '../services/api';
import { StatusBadge, EmptyState } from '../components/ui/DashboardShell';

const getDoctorDisplayName = (doctor) => {
  const first = doctor.userId?.firstName || '';
  const last = doctor.userId?.lastName || '';
  const full = `${first} ${last}`.trim();
  return full ? `Dr. ${full}` : 'Physician';
};

const DoctorList = () => {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSpecialization, setSelectedSpecialization] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    const fetchDoctors = async () => {
      setLoading(true);
      const list = await api.getDoctors();
      if (!active) return;
      setDoctors(Array.isArray(list) ? list : []);
      setLoading(false);
    };
    fetchDoctors();
    return () => {
      active = false;
    };
  }, []);

  const specializations = [...new Set(doctors.map((d) => d.specialization).filter(Boolean))];

  const filteredDoctors = doctors.filter((doctor) => {
    const name = getDoctorDisplayName(doctor).toLowerCase();
    const spec = (doctor.specialization || '').toLowerCase();
    const matchesSearch =
      name.includes(searchTerm.toLowerCase()) || spec.includes(searchTerm.toLowerCase());
    const matchesSpecialization = selectedSpecialization
      ? doctor.specialization === selectedSpecialization
      : true;
    return matchesSearch && matchesSpecialization;
  });

  const handleBookAppointment = (doctor) => {
    if (!doctor.isAvailable) return;
    navigate('/appointments', { state: { selectedDoctor: doctor } });
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            Medical Directory
          </p>
          <h1 className="text-3xl font-bold text-slate-900 mt-1">Our Medical Specialists</h1>
          <p className="text-sm text-slate-600 mt-1">
            Browse registered physicians, review qualifications and fees, and book an appointment.
          </p>
        </div>

        {/* Search & Filter */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search by doctor name or specialty..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <select
              value={selectedSpecialization}
              onChange={(e) => setSelectedSpecialization(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500"
            >
              <option value="">All Specializations</option>
              {specializations.map((spec) => (
                <option key={spec} value={spec}>
                  {spec}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setSelectedSpecialization('');
              }}
              className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset Filters</span>
            </button>
          </div>
        </div>

        {/* Doctors Grid */}
        {loading ? (
          <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
            Loading specialist directory...
          </div>
        ) : filteredDoctors.length === 0 ? (
          <EmptyState
            icon={Stethoscope}
            title="No specialists found"
            description="No registered doctors match your current search or specialization filter."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredDoctors.map((doctor) => (
              <div
                key={doctor._id}
                className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between space-y-5 hover:border-sky-300 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">
                        {getDoctorDisplayName(doctor)}
                      </h3>
                      <p className="text-sm font-semibold text-sky-700">{doctor.specialization}</p>
                    </div>
                    <StatusBadge status={doctor.isAvailable ? 'Available' : 'Unavailable'} />
                  </div>

                  <div className="space-y-1 text-sm text-slate-600 pt-1 border-t border-slate-100">
                    <p>Qualification: {doctor.qualification || 'MD'}</p>
                    <p>
                      Experience: {doctor.experience}{' '}
                      {doctor.experience === 1 ? 'year' : 'years'}
                    </p>
                    <p className="font-semibold text-slate-900 pt-1">
                      Consultation Fee: ${doctor.consultationFee ?? 100}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!doctor.isAvailable}
                  onClick={() => handleBookAppointment(doctor)}
                  className="w-full min-h-[44px] bg-sky-600 text-white py-2.5 rounded-lg text-sm font-semibold hover:bg-sky-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {doctor.isAvailable ? 'Book Appointment' : 'Currently Unavailable'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default DoctorList;
