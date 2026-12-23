import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { compressImage } from './images';

const makeFile = (size: number, name = 'photo.png') =>
  new File([new Uint8Array(size)], name, { type: 'image/png' });

const drawImage = vi.fn();
const openPhoto = vi.fn(async () => ({ width: 4000, height: 3000, close: vi.fn() }));

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('createImageBitmap', openPhoto);
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    fillRect: vi.fn(),
    drawImage,
  } as never);
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(callback =>
    callback(new Blob(['small'], { type: 'image/jpeg' })),
  );
});

afterEach(() => vi.unstubAllGlobals());

it('makes a big photo smaller', async () => {
  const result = await compressImage(makeFile(2_000_000));
  expect([result.name, result.type, result.size]).toEqual(['photo.jpg', 'image/jpeg', 5]);
  expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 1920, 1440);
});

it('returns the original when there is nothing to gain or the format is unknown', async () => {
  const small = makeFile(1000);
  expect(await compressImage(small)).toBe(small);

  openPhoto.mockRejectedValueOnce(new Error('unsupported'));
  const unknown = makeFile(2_000_000, 'photo.heic');
  expect(await compressImage(unknown)).toBe(unknown);
});
