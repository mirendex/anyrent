import { useLayoutEffect, useRef, useState } from 'react';

/**
 * State of a horizontal list of photos with native scrolling (`overflow-x-auto snap-x`),
 * so swipes work without touch handlers. Every photo must be as wide as the list.
 */
export function useImageSlider(count: number, initialIndex = 0) {
  const ref = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(initialIndex);

  // Before the first paint, otherwise the first photo flashes.
  useLayoutEffect(() => {
    if (ref.current) ref.current.scrollLeft = initialIndex * ref.current.clientWidth;
  }, [initialIndex]);

  /** After the last photo comes the first one, and the other way round. */
  const goTo = (newIndex: number) => {
    const target = (newIndex + count) % count;
    if (ref.current) ref.current.scrollLeft = target * ref.current.clientWidth;
    setIndex(target);
  };

  const handleScroll = () => {
    if (ref.current) setIndex(Math.round(ref.current.scrollLeft / ref.current.clientWidth));
  };

  return { index, goTo, sliderProps: { ref, onScroll: handleScroll } };
}
