import { useState, type SyntheticEvent } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { itemPlaceholder } from '../../utils/images';
import type { ItemImage } from '../../types';
import { FullscreenGallery } from './FullscreenGallery';
import { GalleryThumbnails } from './GalleryThumbnails';
import { useImageSlider } from './useImageSlider';

const ARROW =
  'absolute top-1/2 z-10 hidden -translate-y-1/2 rounded-full bg-white/90 p-2 opacity-0 shadow-md transition-all hover:bg-white focus-visible:opacity-100 group-hover:translate-x-0 group-hover:opacity-100 md:block';

/** Wide photos keep their proportions up to 3:2, tall ones up to 4:5, the rest is cropped. */
const getFrameRatio = (photo: HTMLImageElement) =>
  Math.min(3 / 2, Math.max(4 / 5, photo.naturalWidth / photo.naturalHeight));

/** The frame has the proportions of the first photo. */
export const ProductGallery = ({ images, title }: { images: ItemImage[]; title: string }) => {
  const photos = images.map(image => image.medium_url ?? image.image_url ?? itemPlaceholder);
  const thumbnails = images.map((image, index) => image.thumbnail_url ?? photos[index]);
  const largePhotos = images.map((image, index) => image.large_url ?? image.image_url ?? photos[index]);

  const { index, goTo, sliderProps } = useImageSlider(photos.length);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [frameRatio, setFrameRatio] = useState(3 / 2);

  const handleFirstPhotoLoad = ({ currentTarget }: SyntheticEvent<HTMLImageElement>) =>
    setFrameRatio(getFrameRatio(currentTarget));

  if (photos.length === 0) {
    return <img src={itemPlaceholder} alt={title} className="aspect-[3/2] w-full object-contain" />;
  }

  return (
    <div className="flex gap-4">
      <div className="group relative min-w-0 flex-1 overflow-hidden md:rounded-[30px]">
        <div
          {...sliderProps}
          className="flex snap-x snap-mandatory overflow-x-auto scrollbar-hide"
          style={{ aspectRatio: frameRatio }}
        >
          {photos.map((photo, photoIndex) => (
            <button
              key={images[photoIndex].id}
              type="button"
              onClick={() => setIsFullscreen(true)}
              aria-label={`Open photo ${photoIndex + 1} in full screen`}
              className="relative h-full w-full flex-shrink-0 snap-center overflow-hidden"
            >
              <img
                src={photo}
                alt={`${title}, photo ${photoIndex + 1}`}
                loading={photoIndex === 0 ? 'eager' : 'lazy'}
                onLoad={photoIndex === 0 ? handleFirstPhotoLoad : undefined}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>

        <div className="absolute bottom-4 right-4 rounded-full bg-black/50 px-3 py-1 text-sm text-white">
          {index + 1} / {photos.length}
        </div>

        {photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => goTo(index - 1)}
              aria-label="Previous photo"
              className={`${ARROW} left-4 -translate-x-4`}
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => goTo(index + 1)}
              aria-label="Next photo"
              className={`${ARROW} right-4 translate-x-4`}
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {photos.length > 1 && (
        // The list is as high as the photo and scrolls inside.
        <div className="relative hidden w-16 flex-shrink-0 md:block lg:w-24">
          <GalleryThumbnails
            images={thumbnails}
            index={index}
            onSelect={goTo}
            className="absolute inset-0 flex flex-col overflow-y-auto scrollbar-hide"
            buttonClassName="h-16 w-16 lg:h-24 lg:w-24"
          />
        </div>
      )}

      {isFullscreen && (
        <FullscreenGallery
          images={largePhotos}
          thumbnails={thumbnails}
          initialIndex={index}
          onClose={lastIndex => {
            setIsFullscreen(false);
            goTo(lastIndex);
          }}
        />
      )}
    </div>
  );
};
