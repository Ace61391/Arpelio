'use client';
import { useState } from 'react';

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
      <div className="border border-[#e5e8ed] rounded-xl p-8 bg-white text-center">
        {/* Nothing has been sent: a mailto: link only asks the device to open an email app, and some
            (school Chromebooks, for one) have none. Say so, and give the address. */}
        <h2 className="text-lg font-bold text-[#1a1d23] mb-2">Your email app should have opened</h2>
        <p className="text-sm text-[#4a5060] mb-4">
          We put your message into a new email. It is not sent until you press Send in your email app.
        </p>
        <p className="text-sm text-[#4a5060] mb-4">
          If no email app opened, go back to the form (your message is still there), copy it, and send it to{' '}
          <a href="mailto:info@arpelio.com" className="text-accent font-semibold hover:underline select-all">info@arpelio.com</a>
        </p>
        <button onClick={() => setSent(false)}
          className="text-sm text-accent font-semibold hover:underline">
          Back to the form
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="border border-[#e5e8ed] rounded-xl p-8 bg-white">
      <div className="mb-5">
        <label htmlFor="contact-name" className="text-xs font-semibold text-[#4a5060] block mb-1.5">Your name</label>
        <input type="text" id="contact-name" required value={name} onChange={e => setName(e.target.value)}
          placeholder="Jane Smith"
          className="w-full px-4 py-2.5 rounded-lg border border-[#e5e8ed] text-sm focus:border-accent focus:outline-none" />
      </div>

      <div className="mb-5">
        <label htmlFor="contact-email" className="text-xs font-semibold text-[#4a5060] block mb-1.5">Your email</label>
        <input type="email" id="contact-email" required value={email} onChange={e => setEmail(e.target.value)}
          placeholder="jane@school.edu"
          className="w-full px-4 py-2.5 rounded-lg border border-[#e5e8ed] text-sm focus:border-accent focus:outline-none" />
      </div>

      <div className="mb-5">
        <label htmlFor="contact-topic" className="text-xs font-semibold text-[#4a5060] block mb-1.5">Topic</label>
        <select id="contact-topic" required value={topic} onChange={e => setTopic(e.target.value)}
          className={`w-full px-4 py-2.5 rounded-lg border border-[#e5e8ed] text-sm focus:border-accent focus:outline-none ${topic ? 'text-[#1a1d23]' : 'text-[#6b7385]'}`}>
          <option value="" disabled>Select a topic...</option>
          {TOPICS.map(t => (
            <option key={t.id} value={t.id}>{t.label}</option>
          ))}
        </select>
      </div>

      <div className="mb-6">
        <label htmlFor="contact-message" className="text-xs font-semibold text-[#4a5060] block mb-1.5">Message</label>
        <textarea id="contact-message" required value={message} onChange={e => setMessage(e.target.value)}
          rows={5}
          placeholder="Tell us what's on your mind..."
          className="w-full px-4 py-2.5 rounded-lg border border-[#e5e8ed] text-sm focus:border-accent focus:outline-none resize-none" />
      </div>

      <button type="submit"
        className="w-full bg-accent hover:bg-accent-hover text-white rounded-lg px-6 py-3 text-sm font-bold transition-all">
        Open in my email app
      </button>

      <p className="text-xs text-[#6b7385] text-center mt-3">
        This opens your email app with the message filled in; nothing is sent from this page.
        No email app? Write to <span className="font-semibold text-[#4a5060] select-all">info@arpelio.com</span>.
      </p>
    </form>
  );
}
