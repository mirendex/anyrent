import { useEffect } from 'react';
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import api, { UPLOAD_TIMEOUT } from '../lib/api';
import { takeInitialPageData } from '../lib/initialPageData';
import { useCurrentUser } from '../stores/authStore';
import type { Item, ItemImage, Page } from '../types';
import { MAX_PHOTOS } from '../utils/images';

export interface ItemFilters {
  city?: number;
  category?: number;
  subcategory?: number;
  owner?: number;
  search?: string;
  min_price?: number;
  max_price?: number;
  start_date?: string;
  end_date?: string;
  exclude_id?: number;
  /** Comma-separated ids. */
  id__in?: string;
  ordering?: string;
  page?: number;
  limit?: number;
}

export const itemKeys = {
  all: ['items'],
  detail: (id: number) => ['items', 'detail', id],
  /** All the public lists, or the one with the given filters. */
  public: (filters?: ItemFilters) => (filters ? ['items', 'public', filters] : ['items', 'public']),
  mine: ['items', 'mine'],
};

export const fetchPublicItems = async (params: ItemFilters) =>
  (await api.get<Page<Item>>('/public-items/', { params })).data;

interface PublicItemsOptions {
  enabled?: boolean;
  /**
   * The list of the catalog or the search page. The first one is rendered by the server, and the previous
   * one stays on the screen while the next is loading.
   */
  isSearch?: boolean;
}

export const usePublicItems = (filters: ItemFilters, { enabled, isSearch }: PublicItemsOptions = {}) =>
  useQuery({
    queryKey: itemKeys.public(filters),
    queryFn: () => fetchPublicItems(filters),
    initialData: isSearch ? () => takeInitialPageData<Page<Item>>() : undefined,
    placeholderData: isSearch ? keepPreviousData : undefined,
    enabled,
  });

const CHECK_POLLING_INTERVAL = 2000;

/** A check takes a few seconds, its result appears without reloading the page. */
const getPollingInterval = (items: Item[] | undefined) =>
  items?.some(item => item.check?.status === 'checking') ? CHECK_POLLING_INTERVAL : false;

/** A listing by id. Hidden listings are available only to their owner. */
export const useItem = (id: number) =>
  useQuery({
    queryKey: itemKeys.detail(id),
    queryFn: async () => (await api.get<Item>(`/public-items/${id}/`)).data,
    initialData: () => {
      const item = takeInitialPageData<Item>();
      return item?.id === id ? item : undefined;
    },
    enabled: Number.isInteger(id),
    refetchInterval: ({ state }) => getPollingInterval(state.data && [state.data]),
  });

/** Counts a visit to the page of a listing. The visits of the owner do not count. */
export const useCountView = ({ id, owner }: Item) => {
  const isOwner = useCurrentUser()?.id === owner;
  useEffect(() => {
    // Nobody needs to know if it fails.
    if (!isOwner) api.post(`/public-items/${id}/view/`).catch(() => undefined);
  }, [id, isOwner]);
};

export const useMyItems = () => {
  const user = useCurrentUser();
  return useQuery({
    queryKey: itemKeys.mine,
    queryFn: async () => (await api.get<Item[]>('/items/')).data,
    enabled: !!user,
    refetchInterval: ({ state }) => getPollingInterval(state.data),
  });
};

/** Puts the new version of a listing into the cache and refreshes the lists it may be in. */
function updateCachedItem(queryClient: QueryClient, item: Item) {
  queryClient.setQueryData(itemKeys.detail(item.id), item);
  queryClient.invalidateQueries({ queryKey: itemKeys.mine });
  queryClient.invalidateQueries({ queryKey: itemKeys.public() });
}

export const useCreateItem = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: FormData) =>
      (await api.post<Item>('/items/', data, { timeout: UPLOAD_TIMEOUT })).data,
    onSuccess: item => updateCachedItem(queryClient, item),
  });
};

export interface ItemPhotoChanges {
  added: File[];
  removedIds: number[];
  /** Saved and added photos in the order in which they should be shown. */
  order: (number | File)[];
}

interface ItemUpdate {
  id: number;
  data: FormData;
  photos: ItemPhotoChanges;
  /** A changed listing is hidden, so it has to be published again. The server checks it only if it has changed. */
  publish?: boolean;
}

/** Old photos are deleted last, so a failure halfway does not leave the listing without photos. */
export async function saveItemChanges({ id, data, photos, publish }: ItemUpdate) {
  const deletePhotos = (ids: number[]) =>
    Promise.all(ids.map(photoId => api.delete(`/items/${id}/images/${photoId}/`)));

  await api.patch(`/items/${id}/`, data);

  // Some have to go before the upload when there is no room for the new ones.
  const excess = Math.max(photos.order.length + photos.removedIds.length - MAX_PHOTOS, 0);
  await deletePhotos(photos.removedIds.slice(0, excess));

  const savedIds = new Map<File, number>();
  // One by one: every new photo is added to the end of the list.
  for (const file of photos.added) {
    const form = new FormData();
    form.append('image', file);
    const { data: image } = await api.post<ItemImage>(`/items/${id}/images/`, form, {
      timeout: UPLOAD_TIMEOUT,
    });
    savedIds.set(file, image.id);
  }
  if (photos.order.length > 0) {
    const orderedIds = photos.order.map(photo => (typeof photo === 'number' ? photo : savedIds.get(photo)));
    await api.patch(`/items/${id}/images/reorder/`, { ordered_ids: orderedIds });
  }
  await deletePhotos(photos.removedIds.slice(excess));
  if (publish) return (await api.post<Item>(`/items/${id}/publish/`)).data;
  return (await api.get<Item>(`/items/${id}/`)).data;
}

export const useUpdateItem = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: saveItemChanges,
    onSuccess: item => updateCachedItem(queryClient, item),
    // Some of the requests may have succeeded.
    onError: () => queryClient.invalidateQueries({ queryKey: itemKeys.all }),
  });
};

export type PublicationAction = 'publish' | 'unpublish' | 'ask_a_person';

export const useItemPublication = (id: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (action: PublicationAction) => (await api.post<Item>(`/items/${id}/${action}/`)).data,
    onSuccess: item => updateCachedItem(queryClient, item),
  });
};
