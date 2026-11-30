import { CheckCircle2, Mail, MapPin, PhoneCall, Send } from 'lucide-react';
import React, { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { FormField } from '../../components/ui/FormField';
import type { AppRoute } from '../../types';

interface ContactPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function ContactPage({ onNavigate }: ContactPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('General Platform Question');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!name.trim()) nextErrors.name = 'Please enter your name or preferred alias.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Please enter a valid email address for a reply.';
    }
    if (!message.trim() || message.trim().length < 15) {
      nextErrors.message = 'Please enter a message of at least 15 characters.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    setSubmitted(true);
  };

  return (
    <div className="bg-[#F7F8FA] min-h-[calc(100vh-4rem)] py-10 sm:py-14">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-[#158A7E]">Contact & Support Inquiries</p>
          <h1 className="font-display text-3xl font-bold text-[#1A2A4A] mt-1">
            Get in Touch with COHDARP SafeSpace
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#667085] leading-relaxed">
            For platform questions, accessibility feedback, or institutional partnerships. To submit
            an online abuse incident, please use the dedicated{' '}
            <button
              type="button"
              onClick={() => onNavigate('report')}
              className="font-semibold text-[#158A7E] hover:underline cursor-pointer"
            >
              Report an Incident
            </button>{' '}
            workflow.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Contact Details */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white rounded-2xl border border-[#D9DEE5] p-6 space-y-5">
              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-[#158A7E] mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <h2 className="font-display text-sm font-bold text-[#1A2A4A]">Support Email</h2>
                  <p className="text-sm text-[#667085] mt-0.5">
                    support@cohdarp-safespace.example
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#5B4EDB] mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <h2 className="font-display text-sm font-bold text-[#1A2A4A]">
                    Platform Operations
                  </h2>
                  <p className="text-sm text-[#667085] mt-0.5">
                    Digital Safety & Documentation Desk · Remote & Regional Support Hours
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-[#D9DEE5] flex items-start gap-3">
                <PhoneCall className="w-5 h-5 text-[#C4660E] mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <h2 className="font-display text-sm font-bold text-[#1A2A4A]">
                    Immediate Danger Notice
                  </h2>
                  <p className="text-xs text-[#667085] mt-1 leading-relaxed">
                    This contact form is not monitored for physical emergencies. If you are in
                    immediate danger, please call your local emergency number straight away.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Form */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-[#D9DEE5] p-6 sm:p-8 shadow-sm">
            {submitted ? (
              <div className="py-6 space-y-4">
                <div className="w-11 h-11 rounded-xl bg-[#E6F8F6] text-[#158A7E] flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
                </div>
                <h2 className="font-display text-xl font-bold text-[#1A2A4A]">
                  Prototype Message Recorded
                </h2>
                <p className="text-sm text-[#667085] leading-relaxed">
                  Thank you, {name}. In this frontend demonstration, no external email has been
                  dispatched. In a connected deployment, your inquiry under{' '}
                  <strong className="text-[#1A2A4A]">{topic}</strong> would route to the support
                  desk.
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSubmitted(false);
                    setMessage('');
                  }}
                >
                  Send Another Inquiry
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField id="contact-name" label="Your name or alias" required error={errors.name}>
                    <input
                      id="contact-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Name or alias"
                      className="w-full h-11 px-3.5 rounded-lg border border-[#D9DEE5] text-sm text-[#1A2A4A] focus:border-[#2EC4B6] focus:outline-none"
                    />
                  </FormField>

                  <FormField
                    id="contact-reply-email"
                    label="Email address"
                    required
                    error={errors.email}
                  >
                    <input
                      id="contact-reply-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full h-11 px-3.5 rounded-lg border border-[#D9DEE5] text-sm text-[#1A2A4A] focus:border-[#2EC4B6] focus:outline-none"
                    />
                  </FormField>
                </div>

                <FormField id="contact-topic" label="Inquiry topic">
                  <select
                    id="contact-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-lg border border-[#D9DEE5] bg-white text-sm text-[#1A2A4A] focus:border-[#2EC4B6] focus:outline-none"
                  >
                    <option value="General Platform Question">General Platform Question</option>
                    <option value="Accessibility Feedback">Accessibility Feedback</option>
                    <option value="Safety Resource Request">Safety Resource Request</option>
                    <option value="Institutional Collaboration">Institutional Collaboration</option>
                  </select>
                </FormField>

                <FormField id="contact-message" label="Message" required error={errors.message}>
                  <textarea
                    id="contact-message"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="How can we help?"
                    className="w-full p-3.5 rounded-lg border border-[#D9DEE5] text-sm text-[#1A2A4A] focus:border-[#2EC4B6] focus:outline-none"
                  />
                </FormField>

                <Button type="submit" variant="primary">
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>Submit Inquiry</span>
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
