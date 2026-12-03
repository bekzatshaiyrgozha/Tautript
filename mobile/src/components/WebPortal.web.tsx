import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { SHEET_HOST_ID } from './PhoneFrame';

/**
 * Web: render an overlay at the root of the phone screen (or of the page when there is no
 * iPhone frame). Every react-native-web View is its own stacking context (z-index: 0) and
 * scroll views use transforms, so a `position: fixed` sheet left where it was declared —
 * e.g. the language button in Home's header — ends up under the cards that follow it.
 */
export function WebPortal({ children }: { children: ReactNode }) {
  if (typeof document === 'undefined') return null;
  return createPortal(children, document.getElementById(SHEET_HOST_ID) ?? document.body);
}
