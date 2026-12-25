import { beforeEach, expect, it, vi } from 'vitest';
import api from '../lib/api';
import { saveItemChanges } from './useItems';

const makeFile = (name: string) => new File([], name);

/** Every request as "method path", in the order of sending. */
let requests: string[];

beforeEach(() => {
  requests = [];
  let nextImageId = 100;
  for (const method of ['get', 'post', 'patch', 'delete'] as const) {
    vi.spyOn(api, method).mockImplementation(async (url: string) => {
      requests.push(`${method} ${url.replace('/items/1/', '')}`);
      return { data: { id: nextImageId++ } };
    });
  }
});

it('old photos are deleted after the new ones are uploaded and sorted', async () => {
  const file = makeFile('new.jpg');
  await saveItemChanges({
    id: 1,
    data: new FormData(),
    photos: { added: [file], removedIds: [5], order: [file, 6] },
  });
  expect(requests).toEqual(['patch ', 'post images/', 'patch images/reorder/', 'delete images/5/', 'get ']);
  expect(api.patch).toHaveBeenLastCalledWith(expect.any(String), { ordered_ids: [101, 6] });
});

it('only as many photos as needed are deleted first when there is no room for the new ones', async () => {
  const savedIds = Array.from({ length: 20 }, (_, index) => index + 1);
  const file = makeFile('new.jpg');
  await saveItemChanges({
    id: 1,
    data: new FormData(),
    photos: { added: [file], removedIds: [1, 2], order: [...savedIds.slice(2), file] },
  });
  expect(requests).toEqual([
    'patch ',
    'delete images/1/',
    'post images/',
    'patch images/reorder/',
    'delete images/2/',
    'get ',
  ]);
});

it('a listing that was public is published again after all the changes', async () => {
  await saveItemChanges({
    id: 1,
    data: new FormData(),
    photos: { added: [], removedIds: [5], order: [6] },
    publish: true,
  });
  expect(requests).toEqual(['patch ', 'patch images/reorder/', 'delete images/5/', 'post publish/']);
});
