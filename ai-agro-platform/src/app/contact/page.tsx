"use client";

import { Mail, Phone, MapPin, CheckCircle2, AlertTriangle, Loader2 } from "lucide-react";
import { useState } from "react";

export default function Contact() {
  const [formData, setFormData] = useState({ name: '', email: '', phone: '', message: '' });
  const [status, setStatus] = useState<'IDLE' | 'LOADING' | 'SUCCESS' | 'ERROR'>('IDLE');
  const [errorMessage, setErrorMessage] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('LOADING');
    setErrorMessage('');

    try {
      // Connects directly to the structured Express backend running on Port 5000!
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'}/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      const data = await res.json();

      // Handle the strict Zod validation errors we architected in the backend
      if (!res.ok) {
        if (data.details && Array.isArray(data.details)) {
          throw new Error(data.details[0].message || "Validation failed.");
        }
        throw new Error(data.error || "Backend database connection failed.");
      }

      setStatus('SUCCESS');
      setFormData({ name: '', email: '', phone: '', message: '' });
      setTimeout(() => setStatus('IDLE'), 5000);
    } catch (err: any) {
      console.error(err);
      setStatus('ERROR');
      // Graceful error display showing backend response
      setErrorMessage(err.message || "Failed to reach backend API. Is Postgres running?");
    }
  };

  return (
    <div className="w-full bg-warm min-h-screen">
      <section className="section-padding">
        <div className="container-custom animate-fade-up">
          <div className="grid md:grid-cols-2 gap-16 max-w-6xl mx-auto">

            {/* Left Column: Details */}
            <div>
              <h2 className="heading-h2 text-charcoal mb-6">Contact Us</h2>
              <p className="text-body text-grey text-lg mb-10 max-w-md">
                Whether you're a farmer looking to adopt the platform, or an enterprise partner wanting API access, we're here to help.
              </p>

              <div className="space-y-8">
                <div className="flex items-start">
                  <Mail className="text-primary mt-1 mr-4 shrink-0" size={24} />
                  <div>
                    <h4 className="text-label text-grey mb-1">Email</h4>
                    <p className="text-charcoal font-medium">info@satyamagrotech.in</p>
                  </div>
                </div>

                <div className="flex items-start">
                  <Phone className="text-primary mt-1 mr-4 shrink-0" size={24} />
                  <div>
                    <h4 className="text-label text-grey mb-1">Phone</h4>
                    <p className="font-heading text-xl text-charcoal">+91 9284456077</p>
                  </div>
                </div>

                <div className="flex items-start">
                  <MapPin className="text-primary mt-1 mr-4 shrink-0" size={24} />
                  <div>
                    <h4 className="text-label text-grey mb-1">Office Addr.</h4>
                    <p className="font-heading text-xl text-charcoal mb-1">ISB&M, Tower B</p>
                    <p className="text-body text-grey">pune<br />Maharashtra 411001, India</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Form Connected to Backend */}
            <div className="card shadow-md border-border bg-white relative">
              <h3 className="heading-h3 text-charcoal mb-6">Send us a message</h3>

              {status === 'SUCCESS' && (
                <div className="absolute inset-0 bg-white/95 z-10 flex flex-col items-center justify-center text-center p-8">
                  <div className="w-16 h-16 bg-primary/10 text-primary rounded-full flex items-center justify-center mb-4">
                    <CheckCircle2 size={32} />
                  </div>
                  <h4 className="heading-h4 text-charcoal mb-2">Message Sent!</h4>
                  <p className="text-body text-grey text-sm">Your contact submission was securely saved to the database.</p>
                </div>
              )}

              <form className="space-y-4" onSubmit={handleSubmit}>
                {status === 'ERROR' && (
                  <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm font-medium flex items-center gap-2">
                    <AlertTriangle size={18} /> {errorMessage}
                  </div>
                )}

                <div>
                  <label className="block text-label text-grey mb-2" htmlFor="name">Full Name</label>
                  <input type="text" id="name" required value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} className="w-full border border-border rounded-[8px] px-4 py-3 text-[14px] text-charcoal focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary" placeholder="Enter your name" />
                </div>
                <div>
                  <label className="block text-label text-grey mb-2" htmlFor="email">Email Address</label>
                  <input type="email" id="email" required value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} className="w-full border border-border rounded-[8px] px-4 py-3 text-[14px] text-charcoal focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary" placeholder="name@company.com" />
                </div>
                <div>
                  <label className="block text-label text-grey mb-2" htmlFor="phone">Phone Number</label>
                  <input type="tel" id="phone" required value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} className="w-full border border-border rounded-[8px] px-4 py-3 text-[14px] text-charcoal focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary" placeholder="+91 99999 99999" />
                </div>
                <div>
                  <label className="block text-label text-grey mb-2" htmlFor="message">How can we help?</label>
                  <textarea id="message" rows={4} required value={formData.message} onChange={e => setFormData({ ...formData, message: e.target.value })} className="w-full border border-border rounded-[8px] px-4 py-3 text-[14px] text-charcoal focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary" placeholder="Tell us about your requirements..."></textarea>
                </div>

                <button type="submit" disabled={status === 'LOADING'} className="w-full bg-primary hover:bg-[#1B5E20] text-white py-4 rounded-[6px] font-bold uppercase tracking-wide text-sm transition-colors mt-4 flex justify-center items-center">
                  {status === 'LOADING' ? <><Loader2 size={18} className="animate-spin mr-2" /> Processing...</> : "Submit Inquiry"}
                </button>
              </form>
            </div>

          </div>
        </div>
      </section>
    </div>
  );
}
