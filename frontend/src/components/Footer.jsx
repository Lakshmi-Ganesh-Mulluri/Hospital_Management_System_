import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, ShieldCheck, Clock } from 'lucide-react';
import logo from '../assets/hosi.png';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  const quickLinks = [
    { name: 'Find a Doctor', path: '/doctors' },
    { name: 'Book Appointment', path: '/appointments' },
    { name: 'Online Consultation', path: '/consultation' },
    { name: 'Pharmacy', path: '/pharmacy' },
    { name: 'Emergency Contact', path: '/contact' },
  ];

  const departments = [
    'Emergency Medicine',
    'Cardiology',
    'Neurology',
    'Orthopedics',
    'Pediatrics',
    'Dermatology',
    'General Surgery',
    'Diagnostics & Radiology',
  ];

  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand & Summary */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <img src={logo} alt="MediCare+ Hospital" className="h-9 w-auto" />
              <div>
                <span className="text-lg font-bold text-white">
                  MediCare<span className="text-sky-400">+</span>
                </span>
                <p className="text-xs text-slate-400">Hospital Management System</p>
              </div>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              Integrated clinical care platform connecting patients, physicians, and hospital staff
              with secure scheduling, medical records, and pharmacy services.
            </p>
            <div className="inline-flex items-center gap-2 text-xs text-emerald-400 bg-emerald-950/50 border border-emerald-800/60 px-3 py-1.5 rounded-lg">
              <ShieldCheck className="w-4 h-4" />
              <span>24/7 Emergency &amp; Clinical Support</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
              Quick Links
            </h3>
            <ul className="space-y-2.5 text-sm">
              {quickLinks.map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="text-slate-400 hover:text-white transition-colors"
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Departments */}
          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
              Departments
            </h3>
            <ul className="grid grid-cols-1 gap-2 text-sm text-slate-400">
              {departments.map((dept) => (
                <li key={dept}>{dept}</li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4">
              Hospital Contact
            </h3>
            <ul className="space-y-3 text-sm text-slate-400">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                <span>123 Healthcare Avenue, Medical District, NY 10001</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-sky-400 shrink-0" />
                <span>+1 (800) 555-0199 (24/7 Emergency: 108)</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-sky-400 shrink-0" />
                <span>care@medicare.local</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-sky-400 shrink-0" />
                <span>OPD: Mon–Sat, 8:00 AM – 8:00 PM</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom Legal Bar */}
      <div className="border-t border-slate-800 bg-slate-950/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <p>&copy; {currentYear} MediCare+ Hospital Management System. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <Link to="/privacy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-white transition-colors">
              Terms of Service
            </Link>
            <Link to="/contact" className="hover:text-white transition-colors">
              Support
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
