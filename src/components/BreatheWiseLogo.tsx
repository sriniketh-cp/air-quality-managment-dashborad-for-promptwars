import Link from 'next/link';
import { Wind } from 'lucide-react';

export function BreatheWiseLogo({ href = '/' }: { href?: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2.5 font-semibold tracking-tight text-slate-900 focus-visible:rounded-lg"
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-700 via-teal-600 to-sky-600 text-white shadow-sm">
        <Wind className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="text-lg font-bold tracking-tight">
        Breathe<span className="text-teal-700">Wise</span>
      </span>
    </Link>
  );
}
