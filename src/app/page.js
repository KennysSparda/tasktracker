import Link from 'next/link';

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4 text-center">
      <h1 className="text-2xl font-bold">Internal Task Tracker</h1>
      <p className="text-gray-500 max-w-md">
        Start by configuring sectors and statuses in Admin, then register and move tasks in Operations.
      </p>
      <div className="flex gap-3 mt-4">
        <Link href="/admin" className="px-4 py-2 rounded-lg bg-gray-900 text-white text-sm">Go to Admin</Link>
        <Link href="/tasks" className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm">Go to Operations</Link>
        <Link href="/dashboard" className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm">Go to Dashboard</Link>
      </div>
    </div>
  );
}
