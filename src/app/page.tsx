import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { listWhatever } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const whatever = listWhatever();

  return (
    <>
      <Navbar>
        <li>
          <Link href="/">Home</Link>
        </li>
        <li>
          <Link href="/add">Add</Link>
        </li>
      </Navbar>

      <div id="messages" />

      <div className="container">
        {whatever.length > 0 ? (
          whatever.map((w) => (
            <div key={w.id}>
              <h2>{w.title}</h2>
              <p>{w.body}</p>
            </div>
          ))
        ) : (
          <p>Nothing.</p>
        )}
      </div>
    </>
  );
}
