import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { AddForm } from './AddForm';

export default function AddPage() {
  return (
    <>
      <Navbar>
        <li>
          <Link href="/">Cancel</Link>
        </li>
      </Navbar>

      <div id="messages" />

      <div className="container">
        <AddForm />
      </div>
    </>
  );
}
