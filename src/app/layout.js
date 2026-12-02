import './globals.css';
import Link from 'next/link';
import { LayoutDashboard, Settings, ClipboardList } from 'lucide-react';

export const metadata = {
  title: 'Task Tracker | Executive Metrics',
  description: 'Internal task tracking and executive metric system',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <nav className="bg-white border-b border-gray-200 sticky top-0 z-10">
          <div className="max-w-7xl mx-auto px-4 flex items-center justify-between h-14">
            <span className="font-semibold text-gray-800">Task Tracker</span>
            <div className="flex gap-4 text-sm">
              <Link href="/tasks" className="flex items-center gap-1 text-gray-600 hover:text-gray-900">
                <ClipboardList size={16} /> Operations
              </Link>
              <Link href="/dashboard" className="flex items-center gap-1 text-gray-600 hover:text-gray-900">
                <LayoutDashboard size={16} /> Dashboard
              </Link>
              <Link href="/admin" className="flex items-center gap-1 text-gray-600 hover:text-gray-900">
                <Settings size={16} /> Admin
              </Link>
            </div>
          </div>
        </nav>
        <main className="max-w-7xl mx-auto px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
