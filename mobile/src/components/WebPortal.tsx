import type { ReactNode } from 'react';

/** Native: sheets use a real Modal, so there is nothing to lift. See WebPortal.web.tsx. */
export function WebPortal({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
