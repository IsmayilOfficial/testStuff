import Link from 'next/link';
import type { ReactNode } from 'react';

interface NavbarProps {
  children: ReactNode;
}

export function Navbar({ children }: NavbarProps) {
  return (
    <div className="navbar navbar-inverse navbar-fixed-top">
      <div className="navbar-inner">
        <div className="container">
          <Link className="brand" href="/">
            Testing!
          </Link>
          <div className="nav-collapse collapse">
            <ul className="nav">{children}</ul>
          </div>
        </div>
      </div>
    </div>
  );
}
