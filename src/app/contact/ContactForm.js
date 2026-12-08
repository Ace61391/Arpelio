'use client';
import { useState } from 'react';
import { BTN_PRIMARY, LABEL, INPUT } from '@/components/buttons';

const TOPICS = [
  { id: 'fingering-error', label: 'Report a fingering error' },
  { id: 'request-instrument', label: 'Request an instrument' },
  { id: 'feature-suggestion', label: 'Feature suggestion' },
  { id: 'general', label: 'General question' },
];

export default function ContactForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    const topicLabel = TOPICS.find(t => t.id === topic)?.label || 'General';
    const subject = encodeURIComponent(`[Arpelio] ${topicLabel}`);
    const body = encodeURIComponent(
      `Name: ${name}\nEmail: ${email}\nTopic: ${topicLabel}\n\n${message}`
    );
    window.location.href = `mailto:info@arpelio.com?subject=${subject}&body=${body}`;
    setSent(true);
  };

  if (sent) {
    return (
      <div className="border border-line rounded-xl p-8 bg-white text-center">
        {/* Nothing has been sent: a mailto: link only asks the device to open an email app, and some
            (school Chromebooks, for one) have none. Say so, and give the address. */}
        <h2 className="text-xl font-bold text-ink mb-2">Your email app should have opened</h2>
        <p className="text-sm text-body mb-4">
          We put your message into a new email. It is not sent until you press Send in your email app.
        </p>
        <p className="text-sm text-body mb-4">
          If no email app opened, go back to the form (your message is still there), copy it, and send it to{' '}
          <a href="mailto:info@arpelio.com" className="text-accent font-semibold hover:underline select-all">info@arpelio.com</a>
        </p>
        <button type="button" onClick={() => setSent(false)}
          className="inline-flex items-center min-h-11 text-sm text-accent font-semibold hover:underline">
          Back to the form
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="border border-line rounded-xl p-5 sm:p-8 bg-white">
      <div className="mb-5">
        <label htmlFor="contact-name" className={LABEL}>Your name</label>
        <input type="text" id="contact-name" required value={name} onChange={e => setName(e.target.value)}
          placeholder="Jane Smith"
          className={INPUT} />
      </div>

      <div className="mb-5">
        <label htmlFor="contact-email" className={LABEL}>Your email</label>
        <input type="email" id="contact-email" required value={email} onChange={e => setEmail(e.target.value)}
          placeholder="jane@school.edu"
          className={INPUT} />
      </div>

      <div className="mb-5">
        <label htmlFor="contact-topic" className={LABEL}>Topic</label>
        <select id="contact-topic" required value={topic} onChange={e => setTopic(e.target.value)}
          className={`${INPUT} ${topic ? '' : '!text-muted'}`}>
          <option value="" disabled>Select a topic...</option>
          {TOPICS.map(t => (
            <option key={t.id} value={t.id}>{t.label}</option>
          ))}
        </select>
      </div>

      <div className="mb-6">
        <label htmlFor="contact-message" className={LABEL}>Message</label>
        <textarea id="contact-message" required value={message} onChange={e => setMessage(e.target.value)}
          rows={5}
          placeholder="Tell us what's on your mind..."
          className={`${INPUT} py-2.5 resize-none`} />
      </div>

      <button type="submit" className={`${BTN_PRIMARY} w-full`}>
        Open in my email app
      </button>

      <p className="text-xs text-muted text-center mt-3">
        This opens your email app with the message filled in; nothing is sent from this page.
        No email app? Write to <span className="font-semibold text-body select-all">info@arpelio.com</span>.
      </p>
    </form>
  );
}
