// Pharmacy.jsx
import React, { useState, useEffect, useRef } from 'react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  FileDown,
  Pill,
  X,
  CheckCircle2,
} from 'lucide-react';
import { EmptyState } from '../components/ui/DashboardShell';

const MEDICINES_CATALOG = [
  { id: 1, name: 'Advil (Ibuprofen)', form: 'Tablet', ndc: '0021-0150-01', price: 7.99 },
  { id: 2, name: 'Tylenol (Acetaminophen)', form: 'Capsule', ndc: '50580-001-01', price: 5.25 },
  { id: 3, name: 'Lipitor (Atorvastatin)', form: 'Tablet', ndc: '0071-0155-23', price: 25.5 },
  { id: 4, name: 'Norvasc (Amlodipine)', form: 'Tablet', ndc: '0069-0030-30', price: 18.75 },
  { id: 5, name: 'Pepcid AC (Famotidine)', form: 'Tablet', ndc: '50580-025-01', price: 11.2 },
  { id: 6, name: 'Omeprazole 20mg', form: 'Capsule', ndc: '0206-9112-01', price: 15.99 },
  { id: 7, name: 'Metformin 500mg', form: 'Tablet', ndc: '55154-5723-01', price: 13.25 },
  { id: 8, name: 'Azithromycin 250mg', form: 'Tablet', ndc: '43598-276-06', price: 42.5 },
  { id: 9, name: 'Augmentin (Amoxicillin + Clavulanate)', form: 'Tablet', ndc: '43598-022-07', price: 59.99 },
  { id: 10, name: 'Cetirizine 10mg', form: 'Tablet', ndc: '59746-133-20', price: 6.75 },
  { id: 11, name: 'Zyrtec (Cetirizine)', form: 'Capsule', ndc: '50580-237-02', price: 14.4 },
  { id: 12, name: 'Salbutamol Inhaler', form: 'Inhaler', ndc: '0031-0640-81', price: 32.99 },
  { id: 13, name: 'Ventolin HFA', form: 'Inhaler', ndc: '0006-0034-21', price: 41.99 },
  { id: 14, name: 'Paracetamol 500mg', form: 'Tablet', ndc: '0093-7242-01', price: 4.99 },
  { id: 15, name: 'Insulin Glargine', form: 'Injection', ndc: '0002-8215-01', price: 112.0 },
  { id: 16, name: 'Prednisone 10mg', form: 'Tablet', ndc: '00093-3124-01', price: 9.5 },
  { id: 17, name: 'Amoxicillin 500mg', form: 'Capsule', ndc: '00143-1262-01', price: 18.25 },
  { id: 18, name: 'Dolo 650mg', form: 'Tablet', ndc: '39769-650-01', price: 3.5 },
  { id: 19, name: 'Aspirin 75mg', form: 'Tablet', ndc: '0064-3141-10', price: 6.99 },
  { id: 20, name: 'Montelukast 10mg', form: 'Tablet', ndc: '00378-5040-93', price: 17.2 },
  { id: 21, name: 'Diclofenac Gel 1%', form: 'Gel', ndc: '00548-0200-05', price: 12.99 },
  { id: 22, name: 'Cough Syrup (Dextromethorphan)', form: 'Syrup', ndc: '51079-588-20', price: 9.75 },
  { id: 23, name: 'Benadryl (Diphenhydramine)', form: 'Syrup', ndc: '50580-729-10', price: 6.4 },
  { id: 24, name: 'ORS Oral Rehydration Salt', form: 'Sachet', ndc: '59088-0001-01', price: 2.9 },
  { id: 25, name: 'Zincovit Multivitamin', form: 'Tablet', ndc: '59406-151-01', price: 23.1 },
  { id: 26, name: 'B Complex Syrup', form: 'Syrup', ndc: '68084-098-01', price: 7.8 },
  { id: 27, name: 'Erythromycin 250mg', form: 'Tablet', ndc: '70771-001-01', price: 21.99 },
  { id: 28, name: 'Folic Acid 5mg', form: 'Tablet', ndc: '0054-4567-01', price: 8.1 },
  { id: 29, name: 'Cyclopam (Dicyclomine)', form: 'Tablet', ndc: '68180-111-01', price: 5.45 },
  { id: 30, name: 'Calpol 120mg', form: 'Syrup', ndc: '59088-0105-02', price: 4.5 },
];

const Pharmacy = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filtered, setFiltered] = useState(MEDICINES_CATALOG);
  const [cart, setCart] = useState({});
  const [showModal, setShowModal] = useState(false);
  const [isPaying, setIsPaying] = useState(false);
  const [paymentDone, setPaymentDone] = useState(false);

  const [patientName, setPatientName] = useState('');
  const [patientProblem, setPatientProblem] = useState('');
  const [consultDoctor, setConsultDoctor] = useState('');
  const receiptRef = useRef(null);

  const TAX_RATE = 0.18;

  useEffect(() => {
    const q = searchTerm.trim().toLowerCase();
    setFiltered(
      MEDICINES_CATALOG.filter(
        (m) => m.name.toLowerCase().includes(q) || m.ndc.toLowerCase().includes(q)
      )
    );
  }, [searchTerm]);

  const addToCart = (item) => {
    setCart((prev) => {
      const existing = prev[item.id];
      return {
        ...prev,
        [item.id]: existing ? { ...existing, qty: existing.qty + 1 } : { ...item, qty: 1 },
      };
    });
  };

  const updateQty = (id, change) => {
    setCart((prev) => {
      const existing = prev[id];
      if (!existing) return prev;
      const nextQty = existing.qty + change;
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: { ...existing, qty: nextQty } };
    });
  };

  const cartItems = Object.values(cart);
  const subtotal = cartItems.reduce((sum, c) => sum + c.price * c.qty, 0);
  const tax = subtotal * TAX_RATE;
  const total = subtotal + tax;

  const handleCheckout = (e) => {
    e.preventDefault();
    setIsPaying(true);
    setTimeout(() => {
      setIsPaying(false);
      setPaymentDone(true);
    }, 600);
  };

  const handleDownloadPdf = async () => {
    if (!receiptRef.current) return;
    const canvas = await html2canvas(receiptRef.current, { scale: 2 });
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const width = pdf.internal.pageSize.getWidth();
    const height = (canvas.height * width) / canvas.width;
    pdf.addImage(imgData, 'PNG', 0, 10, width, height);
    pdf.save(`medicare-pharmacy-receipt-${Date.now()}.pdf`);
  };

  const resetOrder = () => {
    setShowModal(false);
    setPaymentDone(false);
    setCart({});
    setPatientName('');
    setPatientProblem('');
    setConsultDoctor('');
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
              Hospital Dispensary
            </p>
            <h1 className="text-3xl font-bold text-slate-900 mt-1">MediCare+ Pharmacy</h1>
            <p className="text-sm text-slate-600 mt-1">
              Browse formulary medications, prepare orders, and download itemized billing receipts.
            </p>
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search medication or NDC..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-sky-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Medication Grid */}
          <div className="lg:col-span-8">
            {filtered.length === 0 ? (
              <EmptyState
                icon={Pill}
                title="No medications found"
                description="Try another medication name or NDC code."
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {filtered.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between space-y-3 hover:border-sky-300 transition-colors"
                  >
                    <div>
                      <span className="inline-block px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-600">
                        {item.form}
                      </span>
                      <h3 className="font-semibold text-sm text-slate-900 mt-2">{item.name}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">NDC: {item.ndc}</p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                      <span className="font-bold text-slate-900">${item.price.toFixed(2)}</span>
                      <button
                        type="button"
                        onClick={() => addToCart(item)}
                        className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-medium hover:bg-sky-700"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Cart / Order Summary */}
          <div className="lg:col-span-4">
            <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4 sticky top-24">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div className="flex items-center gap-2">
                  <ShoppingCart className="w-5 h-5 text-sky-600" />
                  <h2 className="text-base font-semibold text-slate-900">Medication Order</h2>
                </div>
                <span className="text-xs font-semibold text-slate-500">
                  {cartItems.reduce((sum, c) => sum + c.qty, 0)} items
                </span>
              </div>

              {cartItems.length === 0 ? (
                <p className="text-sm text-slate-500 py-6 text-center">
                  Your medication order is empty. Add items from the formulary.
                </p>
              ) : (
                <>
                  <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                    {cartItems.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between gap-2 text-sm border-b border-slate-100 pb-2.5"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900 truncate">{c.name}</p>
                          <p className="text-xs text-slate-500">${c.price.toFixed(2)} each</p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateQty(c.id, -1)}
                            className="p-1 rounded border border-slate-200 hover:bg-slate-100"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-6 text-center font-medium">{c.qty}</span>
                          <button
                            type="button"
                            onClick={() => updateQty(c.id, 1)}
                            className="p-1 rounded border border-slate-200 hover:bg-slate-100"
                            aria-label="Increase quantity"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-1.5 text-sm pt-2 border-t border-slate-200">
                    <div className="flex justify-between text-slate-600">
                      <span>Subtotal</span>
                      <span>${subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>GST (18%)</span>
                      <span>${tax.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-slate-900 text-base pt-1">
                      <span>Total</span>
                      <span>${total.toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setCart({})}
                      className="min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-50"
                      aria-label="Clear cart"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowModal(true)}
                      className="flex-1 min-h-[42px] bg-sky-600 text-white rounded-lg text-sm font-semibold hover:bg-sky-700"
                    >
                      Proceed to Billing
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Checkout & Receipt Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-lg font-bold text-slate-900">
                {paymentDone ? 'Pharmacy Receipt' : 'Patient & Billing Details'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {!paymentDone ? (
              <form onSubmit={handleCheckout} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Patient Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="Full name"
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Prescribing Doctor
                  </label>
                  <input
                    type="text"
                    value={consultDoctor}
                    onChange={(e) => setConsultDoctor(e.target.value)}
                    placeholder="Dr. Name (optional)"
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Indication / Notes
                  </label>
                  <input
                    type="text"
                    value={patientProblem}
                    onChange={(e) => setPatientProblem(e.target.value)}
                    placeholder="Optional clinical note"
                    className="w-full px-3.5 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>

                <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 flex justify-between text-sm font-semibold">
                  <span>Total Payable (incl. 18% GST)</span>
                  <span>${total.toFixed(2)}</span>
                </div>

                <button
                  type="submit"
                  disabled={isPaying}
                  className="w-full min-h-[44px] bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50"
                >
                  {isPaying ? 'Processing Payment...' : `Pay $${total.toFixed(2)}`}
                </button>
              </form>
            ) : (
              <div className="space-y-4">
                <div ref={receiptRef} className="p-4 border border-slate-200 rounded-xl space-y-3 bg-white">
                  <div className="flex items-center gap-2 text-emerald-700 font-semibold text-sm">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>MediCare+ Pharmacy Receipt</span>
                  </div>
                  <div className="text-xs text-slate-600 space-y-0.5">
                    <p>Patient: {patientName}</p>
                    {consultDoctor && <p>Doctor: {consultDoctor}</p>}
                    {patientProblem && <p>Notes: {patientProblem}</p>}
                    <p>Date: {new Date().toLocaleString()}</p>
                  </div>
                  <table className="w-full text-xs border-t border-slate-200 pt-2">
                    <thead>
                      <tr className="text-left text-slate-500 border-b border-slate-200">
                        <th className="py-1.5">Item</th>
                        <th className="py-1.5 text-center">Qty</th>
                        <th className="py-1.5 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cartItems.map((c) => (
                        <tr key={c.id} className="border-b border-slate-100">
                          <td className="py-1.5">{c.name}</td>
                          <td className="py-1.5 text-center">{c.qty}</td>
                          <td className="py-1.5 text-right">${(c.price * c.qty).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="text-xs text-right space-y-0.5 font-semibold text-slate-900">
                    <p>Subtotal: ${subtotal.toFixed(2)}</p>
                    <p>GST (18%): ${tax.toFixed(2)}</p>
                    <p className="text-sm">Total Paid: ${total.toFixed(2)}</p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-2 bg-sky-600 text-white rounded-lg text-sm font-medium hover:bg-sky-700"
                  >
                    <FileDown className="w-4 h-4" />
                    <span>Download PDF Receipt</span>
                  </button>
                  <button
                    type="button"
                    onClick={resetOrder}
                    className="min-h-[42px] px-4 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Done
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Pharmacy;
