import React, { useState } from 'react';
import { Check, Clock, Mail, MapPin, Phone, Send, Sparkles } from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';

export const ContactView: React.FC = () => {
  const { settings } = useRestaurant();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [inquiryType, setInquiryType] = useState('Table Reservation');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    setTimeout(() => {
      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
      setSubmitted(false);
    }, 4000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12 animate-in fade-in">
      {/* Header */}
      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <span className="text-xs font-bold text-amber-400 uppercase tracking-widest">
          Get in Touch & Dine In
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-white uppercase">Contact & Reservations</h1>
        <p className="text-xs sm:text-sm text-zinc-400">
          We welcome table reservations, private catering inquiries, and corporate dining events in Victoria Island.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Contact Info Cards (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-6 rounded-3xl bg-[#141414] border border-white/10 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <MapPin className="w-5 h-5 text-amber-400" />
              Victoria Island Restaurant & Lounge
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              {settings?.address || '14 Ahmadu Bello Way, Victoria Island, Lagos, Nigeria'}
            </p>
            <div className="pt-2 border-t border-white/5 space-y-2 text-xs">
              <div className="flex items-center gap-2.5 text-zinc-300">
                <Phone className="w-4 h-4 text-amber-400" />
                <span>{settings?.phone || '+234 812 345 6789'}</span>
              </div>
              <div className="flex items-center gap-2.5 text-zinc-300">
                <Mail className="w-4 h-4 text-amber-400" />
                <span>{settings?.email || 'reservations@savora-dining.com'}</span>
              </div>
              <div className="flex items-center gap-2.5 text-zinc-300">
                <Clock className="w-4 h-4 text-amber-400" />
                <span>{settings?.opening_hours || 'Mon - Sun: 10:00 AM - 11:30 PM'}</span>
              </div>
            </div>
          </div>

          {/* Styled Visual Map Card */}
          <div className="p-6 rounded-3xl bg-[#141414] border border-white/10 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-white">Location Map</span>
              <span className="text-emerald-400 font-semibold flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /> Live Kitchen
              </span>
            </div>
            <div className="h-44 rounded-2xl bg-zinc-900 border border-white/10 relative overflow-hidden flex items-center justify-center text-center p-4">
              <div className="space-y-1">
                <MapPin className="w-8 h-8 text-amber-400 mx-auto animate-bounce" />
                <p className="text-xs font-bold text-white">SAVORA Lagos Island HQ</p>
                <p className="text-[10px] text-zinc-500">14 Ahmadu Bello Way, VI</p>
              </div>
            </div>
          </div>
        </div>

        {/* Form (7 cols) */}
        <div className="lg:col-span-7 bg-[#141414] border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <h3 className="text-xl font-bold text-white">Send an Inquiry or Reserve a Table</h3>
            <p className="text-xs text-zinc-400">Our concierge desk responds within 15 minutes.</p>
          </div>

          {submitted ? (
            <div className="py-12 text-center text-emerald-400 space-y-3 animate-in fade-in">
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center mx-auto">
                <Check className="w-6 h-6" />
              </div>
              <p className="text-base font-bold text-white">Message Received!</p>
              <p className="text-xs text-zinc-400 max-w-xs mx-auto">
                Our reservations manager will reach out to you directly via phone/email shortly.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-zinc-300">Your Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Chioma Okafor"
                    className="w-full px-4 py-3 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-zinc-300">Email Address</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="chioma@example.com"
                    className="w-full px-4 py-3 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-zinc-300">Phone Number</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+234 800 000 0000"
                    className="w-full px-4 py-3 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-zinc-300">Inquiry Type</label>
                  <select
                    value={inquiryType}
                    onChange={(e) => setInquiryType(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="Table Reservation" className="bg-[#141414]">Table Reservation</option>
                    <option value="Private VIP Dining" className="bg-[#141414]">Private VIP Dining</option>
                    <option value="Corporate Catering" className="bg-[#141414]">Corporate Catering</option>
                    <option value="Feedback / Question" className="bg-[#141414]">Feedback / Question</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-zinc-300">Message & Special Requests</label>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Date, number of guests, seating preference, dietary requirements..."
                  className="w-full px-4 py-3 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 active:scale-[0.98] transition-all cursor-pointer"
                >
                  <Send className="w-4 h-4" /> Send Reservation Request
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
