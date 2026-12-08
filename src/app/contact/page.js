import Link from 'next/link';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import ContactForm from './ContactForm';
import { SITE_URL, OG_BASE } from '@/data/site';

export const metadata = {
  title: 'Contact – Report a Fingering Error',
  description: 'Get in touch with the Arpelio team. Report a fingering error, request a feature, or ask about the band instrument fingering charts and worksheets.',
  openGraph: {
    ...OG_BASE,
    type: 'website',
    title: 'Contact Us | Arpelio',
    description: 'Get in touch with the Arpelio team.',
    url: `${SITE_URL}/contact`,
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Arpelio — fingering charts for recorder, flute and brass' }],
  },
  twitter: {
    card: 'summary',
    title: 'Contact Us | Arpelio',
    description: 'Get in touch with the Arpelio team.',
    images: ['/og-image.png'],
  },
  alternates: {
    canonical: `${SITE_URL}/contact`,
  },
};

export default function ContactPage() {
  return (
    <>
      <Nav />
      <main id="main" tabIndex={-1} className="focus:outline-none px-4 sm:px-6 md:px-8 py-10 max-w-[600px] mx-auto">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-ink mb-2 tracking-tight">
          Contact Us
        </h1>
        <p className="text-base text-body mb-8">
          Have a question, found a fingering error, or want to request a feature? Email us at{' '}
          <a href="mailto:info@arpelio.com" className="text-accent font-semibold hover:underline">info@arpelio.com</a>,
          or fill out the form below to start an email in your own email app.
        </p>

        <ContactForm />

        <div className="text-center text-sm text-muted mt-8">
          <p>You can also check our <Link href="/faq" className="text-accent font-semibold hover:underline">FAQ & Help</Link> page for quick answers to common questions.</p>
        </div>
      </main>
      <Footer />
    </>
  );
}
