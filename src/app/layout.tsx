import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'BreatheWise – AI-Powered Air Quality & Sustainable Living Assistant',
  description:
    'Navigate winter smog and urban air pollution with personalized daily routines, indoor air quality solutions, Gemini-powered guidance, and measurable environmental impact.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#f5fbf8] text-slate-900 selection:bg-teal-200 selection:text-teal-950">
        {children}
      </body>
    </html>
  );
}
