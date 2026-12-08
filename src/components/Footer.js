import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="bg-ink py-12">
      {/* Same container as the header and pages (design review v46 L1). */}
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 md:px-8 flex justify-between items-center flex-wrap gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <img src="/logo.svg" alt="" width={28} height={28} className="w-7 h-7 rounded-[7px]" />
            <span className="text-xl font-extrabold text-[#f0f1f4] tracking-tight">Arpelio</span>
          </div>
          <p className="text-sm text-[#b5bbc8]">Fingering charts, printable quiz worksheets, and fingerings for your own sheet music. Free.</p>
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {[
            { label: 'Fingering charts', href: '/instruments' },
            { label: 'Find a note', href: '/fingerings' },
            { label: 'Scale sheets', href: '/scales' },
            { label: 'First five notes', href: '/first-five-notes' },
            { label: 'Worksheet builder', href: '/builder' },
            { label: 'Score import', href: '/import' },
            { label: 'Sight-reading builder', href: '/sight-reading' },
            { label: 'Rhythm reading', href: '/rhythm-reading' },
            { label: 'FAQ', href: '/faq' },
            { label: 'Contact', href: '/contact' },
          ].map(item => (
            <Link key={item.href} href={item.href} className="text-sm text-[#b5bbc8] hover:text-[#f0f1f4] transition-colors">
              {item.label}
            </Link>
          ))}
        </div>
      </div>
      <div className="max-w-[1160px] mx-auto mt-6 px-4 sm:px-6 md:px-8">
        <div className="pt-6 border-t border-[#2a2d35] flex justify-between flex-wrap gap-3">
          <span className="text-xs text-[#b5bbc8]">© 2026 Arpelio · arpelio.com</span>
          <div className="flex gap-5">
            <Link href="/privacy" className="text-xs text-[#b5bbc8] hover:text-[#f0f1f4]">Privacy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
