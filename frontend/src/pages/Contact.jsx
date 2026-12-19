// src/pages/Contact.jsx
import React, { useState } from 'react';
import { Phone, Ambulance, Building2, AlertCircle, HeartPulse, MapPin, CheckCircle2 } from 'lucide-react';

const EMERGENCY_LINES = [
  {
    type: 'Medical Emergency',
    number: '108 / 1-800-555-0199',
    description: '24/7 Medical Emergency Helpline',
    icon: Phone,
  },
  {
    type: 'Ambulance Dispatch',
    number: '1-800-AMBULANCE',
    description: 'Rapid-response ambulance service',
    icon: Ambulance,
  },
  {
    type: 'Emergency Room',
    number: '(555) 123-3637',
    description: 'Hospital ER direct triage desk',
    icon: Building2,
  },
  {
    type: 'Cardiac Care Line',
    number: '(555) 123-4327',
    description: '24/7 Cardiac specialist response',
    icon: HeartPulse,
  },
];

const LOCATIONS = [
  {
    name: 'Main Hospital Campus',
    address: '123 Healthcare Avenue, Medical District, NY 10001',
    phone: '(555) 123-4567',
    hours: 'Open 24/7 (Emergency & Inpatient)',
  },
  {
    name: 'Northside Outpatient Center',
    address: '456 Wellness Boulevard, North District, NY 10002',
    phone: '(555) 123-4568',
    hours: 'Mon–Sat: 7:00 AM – 8:00 PM',
  },
];

const Contact = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
    setFormData({ name: '', email: '', phone: '', subject: '', message: '' });
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            Hospital Support &amp; Emergency
          </p>
          <h1 className="text-3xl font-bold text-slate-900 mt-1">Contact MediCare+</h1>
          <p className="text-sm text-slate-600 mt-1">
            24/7 emergency helplines, campus locations, and patient support inquiries.
          </p>
        </div>

        {/* Emergency Notice */}
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3 text-sm text-red-900">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <p>
            <strong>Medical Emergency:</strong> If you or someone near you is experiencing a
            life-threatening emergency, call <strong>108 / 911</strong> or visit the nearest
            Emergency Room immediately.
          </p>
        </div>

        {/* Emergency Lines */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {EMERGENCY_LINES.map((line) => {
            const Icon = line.icon;
            return (
              <div
                key={line.type}
                className="bg-white rounded-xl border border-slate-200 p-5 space-y-2"
              >
                <div className="w-9 h-9 rounded-lg bg-red-50 text-red-600 flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </div>
                <h2 className="font-semibold text-slate-900">{line.type}</h2>
                <p className="text-sm font-bold text-sky-700">{line.number}</p>
                <p className="text-xs text-slate-500">{line.description}</p>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Inquiry Form */}
          <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6 sm:p-8 space-y-5">
            <h2 className="text-lg font-semibold text-slate-900">Send a Message</h2>

            {submitted && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3.5 text-sm text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Your inquiry has been received. Our support desk will respond shortly.</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Subject *</label>
                  <input
                    type="text"
                    required
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Message *</label>
                <textarea
                  rows="4"
                  required
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <button
                type="submit"
                className="min-h-[44px] px-6 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 transition-colors"
              >
                Send Message
              </button>
            </form>
          </div>

          {/* Campus Locations */}
          <div className="lg:col-span-5 space-y-4">
            <h2 className="text-lg font-semibold text-slate-900">Hospital Campuses</h2>
            {LOCATIONS.map((loc) => (
              <div
                key={loc.name}
                className="bg-white rounded-xl border border-slate-200 p-5 space-y-2"
              >
                <div className="flex items-center gap-2 text-slate-900 font-semibold">
                  <MapPin className="w-4 h-4 text-sky-600 shrink-0" />
                  <span>{loc.name}</span>
                </div>
                <p className="text-sm text-slate-600">{loc.address}</p>
                <p className="text-sm font-medium text-sky-700">{loc.phone}</p>
                <p className="text-xs text-slate-500">{loc.hours}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Contact;
