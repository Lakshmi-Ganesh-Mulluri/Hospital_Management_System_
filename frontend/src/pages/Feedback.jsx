// pages/Feedback.jsx
import React, { useState } from 'react';
import { Star, CheckCircle2, MessageSquare } from 'lucide-react';

const Feedback = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    rating: 0,
    category: '',
    comments: '',
  });
  const [submitted, setSubmitted] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
    setFormData({ name: '', email: '', rating: 0, category: '', comments: '' });
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            Patient Experience
          </p>
          <h1 className="text-3xl font-bold text-slate-900 mt-1">Share Your Feedback</h1>
          <p className="text-sm text-slate-600 mt-1">
            Your experience helps our care teams improve clinical quality and service.
          </p>
        </div>

        {submitted && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-sm text-emerald-800 flex items-start gap-2.5">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Thank you for your feedback</p>
              <p>We appreciate you taking the time to share your experience with MediCare+.</p>
            </div>
          </div>
        )}

        <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  name="name"
                  required
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="Your name"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Email Address *
                </label>
                <input
                  type="email"
                  name="email"
                  required
                  value={formData.email}
                  onChange={handleInputChange}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Department / Category *
              </label>
              <select
                name="category"
                required
                value={formData.category}
                onChange={handleInputChange}
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500"
              >
                <option value="">Select a category</option>
                <option value="consultation">Doctor Consultation</option>
                <option value="nursing">Nursing &amp; Inpatient Care</option>
                <option value="pharmacy">Pharmacy &amp; Billing</option>
                <option value="scheduling">Appointment Scheduling</option>
                <option value="general">General Experience</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Overall Rating
              </label>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, rating: star }))}
                    className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
                    aria-label={`Rate ${star} out of 5`}
                  >
                    <Star
                      className={`w-6 h-6 ${
                        star <= formData.rating
                          ? 'text-amber-500 fill-amber-500'
                          : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Comments *
              </label>
              <textarea
                name="comments"
                rows="4"
                required
                value={formData.comments}
                onChange={handleInputChange}
                placeholder="Share details about your visit or suggestions..."
                className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <button
              type="submit"
              className="min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 transition-colors"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Submit Feedback</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Feedback;
