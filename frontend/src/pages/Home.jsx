// src/pages/Home.jsx
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  HeartPulse,
  Stethoscope,
  CalendarCheck,
  ShieldCheck,
  Clock,
  Building2,
  Activity,
  Brain,
  Baby,
  Bone,
  Sparkles,
  Ambulance,
  ArrowRight,
  CheckCircle2,
  PhoneCall,
  Star,
  Calculator,
} from 'lucide-react';
import { api } from '../services/api';
import hospitalHeroImg from '../assets/hosi.png';

const DEPARTMENTS = [
  {
    name: 'Cardiology',
    description: 'Comprehensive heart care, ECG diagnostics, and interventional cardiology.',
    icon: HeartPulse,
  },
  {
    name: 'Neurology',
    description: 'Specialized care for stroke, epilepsy, migraines, and nerve disorders.',
    icon: Brain,
  },
  {
    name: 'Pediatrics',
    description: 'Dedicated infant, child, and adolescent preventive and acute care.',
    icon: Baby,
  },
  {
    name: 'Orthopedics',
    description: 'Joint replacement, sports injury rehabilitation, and fracture care.',
    icon: Bone,
  },
  {
    name: 'Dermatology',
    description: 'Clinical skin diagnostics, allergy care, and dermatological procedures.',
    icon: Sparkles,
  },
  {
    name: 'Emergency Medicine',
    description: '24/7 rapid-response trauma unit with dedicated triage and critical care.',
    icon: Ambulance,
  },
];

const WHY_CHOOSE_US = [
  {
    title: 'Board-Certified Specialists',
    description: 'Experienced physicians across major clinical departments.',
    icon: Stethoscope,
  },
  {
    title: 'Instant Online Scheduling',
    description: 'Book verified time slots with real-time doctor availability.',
    icon: CalendarCheck,
  },
  {
    title: 'Protected Health Records',
    description: 'Role-restricted access to prescriptions, diagnoses, and history.',
    icon: ShieldCheck,
  },
  {
    title: '24/7 Clinical Support',
    description: 'Round-the-clock emergency triage and pharmacy fulfillment.',
    icon: Clock,
  },
];

const TESTIMONIALS = [
  {
    quote:
      'Booking a cardiology follow-up took less than two minutes, and my prescription was ready in the portal right after the consultation.',
    author: 'Priya Nair',
    role: 'Cardiology Patient',
  },
  {
    quote:
      'Having my daily schedule, patient history, and availability controls in one workspace saves hours every week.',
    author: 'Dr. Arjun Rao',
    role: 'Senior Cardiologist',
  },
  {
    quote:
      'Clear communication from admission through discharge. The staff and doctors were attentive at every step.',
    author: 'Rohan Sharma',
    role: 'Orthopedics Patient',
  },
];

const Home = () => {
  const [doctors, setDoctors] = useState([]);
  const [bmiWeight, setBmiWeight] = useState('');
  const [bmiHeight, setBmiHeight] = useState('');
  const [bmiResult, setBmiResult] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .getDoctors({ availableOnly: true })
      .then((list) => {
        if (active && Array.isArray(list)) {
          setDoctors(list.slice(0, 3));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleCalculateBmi = (e) => {
    e.preventDefault();
    const w = parseFloat(bmiWeight);
    const h = parseFloat(bmiHeight) / 100;
    if (w > 0 && h > 0) {
      const value = (w / (h * h)).toFixed(1);
      const status =
        value < 18.5
          ? 'Underweight'
          : value < 25
          ? 'Normal range'
          : value < 30
          ? 'Overweight'
          : 'Obese';
      setBmiResult({ value, status });
    }
  };

  return (
    <div className="bg-slate-50 text-slate-900">
      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-700 text-xs font-semibold uppercase tracking-wide">
                <Activity className="w-3.5 h-3.5" />
                <span>Accredited Multi-Specialty Hospital Platform</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-tight">
                Coordinated Healthcare for{' '}
                <span className="text-sky-600">Patients, Doctors &amp; Care Teams</span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
                MediCare+ brings appointment scheduling, specialist directories, electronic medical
                records, and pharmacy management together in one reliable clinical system.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <Link
                  to="/signup"
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-sky-600 text-white font-semibold hover:bg-sky-700 transition-colors shadow-xs"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/doctors"
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg border border-slate-300 bg-white text-slate-700 font-semibold hover:bg-slate-50 transition-colors"
                >
                  <Stethoscope className="w-4 h-4 text-teal-600" />
                  <span>Browse Specialists</span>
                </Link>
                <Link
                  to="/login"
                  className="min-h-[44px] inline-flex items-center justify-center px-5 py-3 rounded-lg text-sky-700 font-semibold hover:bg-sky-50 transition-colors"
                >
                  Sign In
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-200 max-w-lg">
                <div>
                  <p className="text-2xl font-bold text-slate-900">24/7</p>
                  <p className="text-xs text-slate-500">Emergency Care</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-900">15+</p>
                  <p className="text-xs text-slate-500">Medical Specialties</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-900">100%</p>
                  <p className="text-xs text-slate-500">Role-Secured Records</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-xl bg-white border border-slate-200 flex items-center justify-center p-2 shrink-0">
                    <img
                      src={hospitalHeroImg}
                      alt="MediCare+ Clinical Center"
                      className="h-12 w-auto object-contain"
                    />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900">
                      Quick Patient Services
                    </h2>
                    <p className="text-sm text-slate-500">
                      Direct access to essential care workflows
                    </p>
                  </div>
                </div>

                <ul className="space-y-3 text-sm text-slate-700">
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                    <span>Real-time doctor availability &amp; slot booking</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                    <span>Online video consultations &amp; digital prescriptions</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                    <span>Integrated hospital pharmacy &amp; billing receipts</span>
                  </li>
                </ul>

                <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-red-50 text-red-600">
                      <PhoneCall className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-500 uppercase">
                        Emergency Helpline
                      </p>
                      <p className="text-sm font-bold text-slate-900">Dial 108 / +1-800-555-0199</p>
                    </div>
                  </div>
                  <Link
                    to="/contact"
                    className="text-xs font-semibold text-sky-600 hover:text-sky-700 whitespace-nowrap"
                  >
                    Contact &rarr;
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Departments & Specialties */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
              Clinical Departments
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Departments &amp; Specialties
            </h2>
          </div>
          <Link
            to="/doctors"
            className="text-sm font-semibold text-sky-600 hover:text-sky-700 inline-flex items-center gap-1"
          >
            <span>View all specialists</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {DEPARTMENTS.map((dept) => {
            const Icon = dept.icon;
            return (
              <div
                key={dept.name}
                className="bg-white rounded-xl border border-slate-200 p-6 hover:border-sky-300 transition-colors"
              >
                <div className="w-10 h-10 rounded-lg bg-sky-50 text-sky-700 flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-lg font-semibold text-slate-900">{dept.name}</h3>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{dept.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Why Choose Our Hospital */}
      <section className="bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
              Why Choose MediCare+
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Built for Safe, Timely Patient Care
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {WHY_CHOOSE_US.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="space-y-3">
                  <div className="w-10 h-10 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">{item.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Live Doctor Highlights (when registered doctors exist in DB) */}
      {doctors.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                Medical Team
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
                Available Specialists
              </h2>
            </div>
            <Link
              to="/doctors"
              className="text-sm font-semibold text-sky-600 hover:text-sky-700 inline-flex items-center gap-1"
            >
              <span>See full directory</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {doctors.map((doc) => {
              const fullName = `${doc.userId?.firstName || ''} ${doc.userId?.lastName || ''}`.trim();
              return (
                <div
                  key={doc._id}
                  className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-1.5">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Available
                    </span>
                    <h3 className="text-lg font-semibold text-slate-900 pt-1">
                      {fullName ? `Dr. ${fullName}` : 'Specialist'}
                    </h3>
                    <p className="text-sm font-medium text-sky-700">{doc.specialization}</p>
                    <p className="text-xs text-slate-500">
                      {doc.qualification || 'MD'} &bull; {doc.experience} years experience
                    </p>
                  </div>
                  <Link
                    to="/appointments"
                    state={{ selectedDoctor: doc }}
                    className="min-h-[40px] inline-flex items-center justify-center rounded-lg bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 transition-colors"
                  >
                    Book Consultation (${doc.consultationFee ?? 100})
                  </Link>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Quick BMI Tool & Testimonials */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Quick BMI Calculator */}
          <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-sky-50 text-sky-700">
                <Calculator className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Quick BMI Check</h3>
                <p className="text-xs text-slate-500">Informational health screening tool</p>
              </div>
            </div>

            <form onSubmit={handleCalculateBmi} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Weight (kg)
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="0.1"
                    required
                    value={bmiWeight}
                    onChange={(e) => setBmiWeight(e.target.value)}
                    placeholder="70"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Height (cm)
                  </label>
                  <input
                    type="number"
                    min="30"
                    step="0.1"
                    required
                    value={bmiHeight}
                    onChange={(e) => setBmiHeight(e.target.value)}
                    placeholder="175"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full min-h-[40px] rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 transition-colors"
              >
                Calculate BMI
              </button>
            </form>

            {bmiResult && (
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between text-sm">
                <span className="text-slate-600">Result:</span>
                <span className="font-semibold text-slate-900">
                  {bmiResult.value} ({bmiResult.status})
                </span>
              </div>
            )}
          </div>

          {/* Patient & Clinician Testimonials */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-teal-700" />
              <h2 className="text-xl font-bold text-slate-900">Patient &amp; Clinician Feedback</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {TESTIMONIALS.map((t) => (
                <div
                  key={t.author}
                  className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex gap-0.5 text-amber-500">
                      {[...Array(5)].map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                      ))}
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{t.author}</p>
                    <p className="text-xs text-slate-500">{t.role}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
