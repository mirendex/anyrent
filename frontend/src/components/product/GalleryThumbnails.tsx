import { useEffect, useRef } from 'react';

interface GalleryThumbnailsProps {
  images: string[];
  index: number;
  onSelect: (index: number) => void;
  /** Direction and size of the list. */
  className: string;
  /** Size of one thumbnail. */
  buttonClassName: string;
}

export const GalleryThumbnails = ({
  images,
  index,
  onSelect,
  className,
  buttonClassName,
}: GalleryThumbnailsProps) => {
  const listRef = useRef<HTMLDivElement>(null);

  // Keeps the current thumbnail in the middle. Not `scrollIntoView`, because it scrolls the page too.
  useEffect(() => {
    const list = listRef.current;
    const current = list?.children[index];
    if (!list || !(current instanceof HTMLElement)) return;
    list.scrollLeft = current.offsetLeft - (list.clientWidth - current.offsetWidth) / 2;
    list.scrollTop = current.offsetTop - (list.clientHeight - current.offsetHeight) / 2;
  }, [index]);

  return (
    <div ref={listRef} className={`gap-3 overscroll-contain ${className}`}>
      {images.map((image, imageIndex) => (
        <button
          key={imageIndex}
          type="button"
          onClick={() => onSelect(imageIndex)}
          aria-label={`Show photo ${imageIndex + 1}`}
          aria-current={imageIndex === index}
          className={`flex-shrink-0 overflow-hidden rounded-lg transition-all ${buttonClassName} ${
            imageIndex === index
              ? 'outline outline-2 -outline-offset-2 outline-purple-main'
              : 'opacity-70 hover:opacity-100'
          }`}
        >
          <img src={image} alt="" loading="lazy" className="h-full w-full object-cover" />
        </button>
      ))}
    </div>
  );
};
