import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useScrollLock } from '../../hooks/useScrollLock';
import { GalleryThumbnails } from './GalleryThumbnails';
import { useImageSlider } from './useImageSlider';

const ROUND_BUTTON =
  'absolute z-10 rounded-full transition-colors bg-black/40 text-white hover:bg-black/60 md:bg-gray-100 md:text-gray-800 md:hover:bg-gray-200';

const close = () => window.history.back();

const Photo = ({ src, alt, hasThumbnails }: { src: string; alt: string; hasThumbnails: boolean }) => {
  const [isLoaded, setIsLoaded] = useState(false);
  return (
    <div
      className={`relative flex h-full w-full flex-shrink-0 snap-center items-center justify-center md:px-20 md:pt-5 ${
        hasThumbnails ? 'pb-24' : 'md:pb-5'
      }`}
    >
      {!isLoaded && (
        <span className="absolute h-10 w-10 animate-spin rounded-full border-4 border-purple-main border-t-transparent" />
      )}
      <img
        src={src}
        alt={alt}
        onLoad={() => setIsLoaded(true)}
        onError={() => setIsLoaded(true)}
        className={`relative max-h-full max-w-full object-contain ${isLoaded ? '' : 'opacity-50'}`}
      />
    </div>
  );
};

interface FullscreenGalleryProps {
  images: string[];
  /** Smaller versions of the same images. */
  thumbnails?: string[];
  initialIndex: number;
  onClose: (lastIndex: number) => void;
}

export const FullscreenGallery = ({
  images,
  thumbnails = images,
  initialIndex,
  onClose,
}: FullscreenGalleryProps) => {
  const { index, goTo, sliderProps } = useImageSlider(images.length, initialIndex);
  useScrollLock(true);

  // An extra history entry: the "back" button of a phone closes the gallery instead of leaving the page.
  useEffect(() => {
    if (!window.history.state?.isGalleryOpen) {
      window.history.pushState({ ...window.history.state, isGalleryOpen: true }, '');
    }
    const handleBack = () => onClose(index);
    window.addEventListener('popstate', handleBack);
    return () => window.removeEventListener('popstate', handleBack);
  }, [index, onClose]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
      if (event.key === 'ArrowLeft') goTo(index - 1);
      if (event.key === 'ArrowRight') goTo(index + 1);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [index, goTo]);

  return (
    <div
      className="fixed inset-0 z-[9999] bg-black md:bg-white"
      role="dialog"
      aria-modal="true"
      aria-label="Photo viewer"
    >
      <div
        {...sliderProps}
        className="flex h-full w-full snap-x snap-mandatory overflow-x-auto overscroll-contain scrollbar-hide"
      >
        {images.map((image, imageIndex) => (
          <Photo
            key={imageIndex}
            src={image}
            alt={`Photo ${imageIndex + 1}`}
            hasThumbnails={images.length > 1}
          />
        ))}
      </div>

      <button
        type="button"
        onClick={close}
        aria-label="Close"
        className={`${ROUND_BUTTON} right-4 top-4 p-2`}
      >
        <X size={24} />
      </button>

      {images.length > 1 && (
        <>
          <button
            type="button"
            onClick={() => goTo(index - 1)}
            aria-label="Previous photo"
            className={`${ROUND_BUTTON} left-4 top-1/2 hidden -translate-y-1/2 p-3 md:block`}
          >
            <ChevronLeft size={24} />
          </button>
          <button
            type="button"
            onClick={() => goTo(index + 1)}
            aria-label="Next photo"
            className={`${ROUND_BUTTON} right-4 top-1/2 hidden -translate-y-1/2 p-3 md:block`}
          >
            <ChevronRight size={24} />
          </button>
          <GalleryThumbnails
            images={thumbnails}
            index={index}
            onSelect={goTo}
            className="absolute inset-x-0 bottom-4 mx-auto flex w-fit max-w-full overflow-x-auto scrollbar-hide"
            buttonClassName="h-16 w-16"
          />
        </>
      )}
    </div>
  );
};
