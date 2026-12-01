import { CheckCircle2, Mail, MapPin, PhoneCall, Send } from 'lucide-react';
import React, { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { FormField } from '../../components/ui/FormField';
import type { AppPath } from '../../types';

interface ContactPageProps {
  onNavigate: (path: AppPath) => void;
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
    <div className="max-w-5xl mx-auto space-y-8">
      <div className="pb-5 border-b border-[#E5E9F0]">
        <p className="text-xs font-semibold text-[#174EA6]">Contact &amp; Support Inquiries</p>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0B1F45] tracking-[-0.02em] mt-1">
          Contact &amp; Help
        </h1>
        <p className="mt-1.5 text-sm text-[#667085] leading-relaxed max-w-2xl">
          For platform questions, accessibility feedback, or institutional inquiries. To document an
          online abuse incident, use the{' '}
          <button
            type="button"
            onClick={() => onNavigate('/report')}
            className="font-semibold text-[#174EA6] hover:underline cursor-pointer"
          >
            Report an Incident
          </button>{' '}
          workflow.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Open Hairline-Divided Information Column */}
        <aside className="lg:col-span-5 divide-y divide-[#E5E9F0]">
          <div className="pb-5 flex items-start gap-3">
            <Mail className="w-4 h-4 text-[#174EA6] mt-1 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="font-display text-sm font-semibold text-[#172033]">Support Email</h2>
              <p className="text-sm text-[#667085] mt-0.5">support@cohdarp-safespace.example</p>
            </div>
          </div>

          <div className="py-5 flex items-start gap-3">
            <MapPin className="w-4 h-4 text-[#174EA6] mt-1 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="font-display text-sm font-semibold text-[#172033]">
                Platform Operations
              </h2>
              <p className="text-sm text-[#667085] mt-0.5 leading-relaxed">
                Digital Safety &amp; Documentation Desk · Remote &amp; Regional Support Hours
              </p>
            </div>
          </div>

          <div className="pt-5 flex items-start gap-3">
            <PhoneCall className="w-4 h-4 text-[#D99A16] mt-1 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="font-display text-sm font-semibold text-[#172033]">
                Immediate Danger Notice
              </h2>
              <p className="text-xs text-[#667085] mt-1 leading-relaxed">
                This contact form is not monitored for physical emergencies. If you are in
                immediate danger, please call your local emergency number straight away.
              </p>
            </div>
          </div>
        </aside>

        {/* Primary Form Card Surface */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-[#E5E9F0] p-6 sm:p-8 shadow-[0_1px_3px_rgba(11,31,69,0.04)]">
          {submitted ? (
            <div className="py-4 space-y-4 animate-feedback-in">
              <div className="w-10 h-10 rounded-xl bg-[#EDF7F2] text-[#16865B] flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
              </div>
              <h2 className="font-display text-lg font-semibold text-[#172033]">
                Prototype Message Recorded
              </h2>
              <p className="text-sm text-[#667085] leading-relaxed">
                Thank you, {name}. In this frontend demonstration, no external email has been
                dispatched. In a connected deployment, your inquiry under{' '}
                <strong className="text-[#172033]">{topic}</strong> would route to the support desk.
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
                    className="form-control w-full h-10 px-3.5 rounded-lg border border-[#E5E9F0] bg-white text-sm text-[#172033]"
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
                    className="form-control w-full h-10 px-3.5 rounded-lg border border-[#E5E9F0] bg-white text-sm text-[#172033]"
                  />
                </FormField>
              </div>

              <FormField id="contact-topic" label="Inquiry topic">
                <select
                  id="contact-topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="form-control w-full h-10 px-3.5 rounded-lg border border-[#E5E9F0] bg-white text-sm text-[#172033]"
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
                  className="form-control w-full p-3.5 rounded-lg border border-[#E5E9F0] bg-white text-sm text-[#172033]"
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
  );
}
