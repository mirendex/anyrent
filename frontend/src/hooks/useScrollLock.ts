import { useEffect } from 'react';

/** Stops the page behind a modal window from scrolling. */
export function useScrollLock(isLocked: boolean) {
  useEffect(() => {
    if (!isLocked) return;
    const { style } = document.documentElement;
    const { overflow, paddingRight } = style;
    // Keep the width of the page when the scrollbar disappears.
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    style.overflow = 'hidden';
    if (scrollbarWidth > 0) style.paddingRight = `${scrollbarWidth}px`;
    return () => {
      style.overflow = overflow;
      style.paddingRight = paddingRight;
    };
  }, [isLocked]);
}
