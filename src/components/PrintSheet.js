import PrintButton from './PrintButton';

// A printable sheet: scale sheets and the first-five chart. Server component.
// globals.css hides every <nav> and <footer> in print, so the sheet footer is a <div>, and the h1 sits in
// the sheet's <header>, never inside a nav.

export default function PrintSheet({ children, className = '' }) {
  return (
    <article className={`sheet bg-white border border-[#e5e8ed] rounded-2xl p-5 md:p-8 print:border-0 print:rounded-none print:p-0 print:shadow-none ${className}`}>
      {children}
    </article>
  );
}

export function SheetHeader({ children }) {
  return (
    <header className="text-center mb-5 pb-4 border-b border-[#e5e8ed] print:border-black print:mb-[0.12in] print:pb-[0.08in]">
      {children}
    </header>
  );
}

// Same wording as the worksheet builder.
export function NameLine() {
  return (
    <p className="hidden md:block print:block text-xs text-[#6b7385] mt-3 print:text-[10pt] print:text-black print:mt-[0.08in]">
      Name: __________________ Period: ____ Date: ________
    </p>
  );
}

export function SheetControls({ children }) {
  return (
    <div className="print:hidden flex flex-wrap items-center gap-2 mb-5">
      <PrintButton />
      {children}
    </div>
  );
}

export function SheetFooter({ children }) {
  return (
    <div className="mt-6 pt-3 border-t border-[#e5e8ed] text-center text-xs text-[#6b7385] print:mt-[0.15in] print:pt-[0.06in] print:border-gray-300 print:text-[8pt]">
      {children}
    </div>
  );
}
