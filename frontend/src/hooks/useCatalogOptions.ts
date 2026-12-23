import { useQuery } from '@tanstack/react-query';
import api from '../lib/api';
import type { Category, City, District, FaqCategory, Subcategory } from '../types';

/** Reference data that almost never changes. */
const HOUR = 60 * 60 * 1000;

export const useCities = () =>
  useQuery({
    queryKey: ['cities'],
    queryFn: async () => (await api.get<City[]>('/cities/')).data,
    staleTime: HOUR,
  });

export const useDistricts = (cityId: number | undefined) =>
  useQuery({
    queryKey: ['districts', cityId],
    queryFn: async () => (await api.get<District[]>('/districts/', { params: { city: cityId } })).data,
    enabled: !!cityId,
    staleTime: HOUR,
  });

export const useCategories = () =>
  useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get<Category[]>('/categories/')).data,
    staleTime: HOUR,
  });

/** All subcategories at once: the list is short and most pages need several categories. */
export const useSubcategories = () =>
  useQuery({
    queryKey: ['subcategories'],
    queryFn: async () => (await api.get<Subcategory[]>('/subcategories/')).data,
    staleTime: HOUR,
  });

export const useFaq = () =>
  useQuery({
    queryKey: ['faq'],
    queryFn: async () => (await api.get<FaqCategory[]>('/faq/')).data,
    staleTime: HOUR,
  });
