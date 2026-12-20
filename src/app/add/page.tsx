import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { AddForm } from './AddForm';

export default function AddPage() {
  return (
    <div className="min-h-screen bg-[#F7F7F9] dark:bg-[#0E0F12] text-[#111318] dark:text-[#F4F5F8]">
      <Navbar>
        <Link href="/" className="hover:text-[#111318] dark:hover:text-[#F4F5F8] transition-colors">
          Back to Vault
        </Link>
      </Navbar>

      <main className="max-w-2xl mx-auto px-4 sm:px-8 py-10">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold tracking-tight">Quick Add Entry</h1>
          <p className="text-sm text-[#5C6270] dark:text-[#9CA3B2] mt-1">
            Direct capture route preserved from testStuff. Entries save directly into My Vault and{' '}
            <code className="font-mono text-xs">/api/whatever</code>.
          </p>
        </div>
        <div className="rounded-xl border border-[#E4E6EC] dark:border-[#252830] bg-white dark:bg-[#15171C] p-6">
          <AddForm />
        </div>
      </main>
    </div>
  );
}
