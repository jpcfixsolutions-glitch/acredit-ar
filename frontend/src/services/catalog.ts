import { useQuery } from '@tanstack/react-query'
import type { Catalog } from '@/features/events/model'
export function useCatalog() {
  return useQuery({
    queryKey: ['catalog'],
    staleTime: Infinity,
    retry: false,
    queryFn: async (): Promise<Catalog> => {
      if (import.meta.env.LOCAL_REVIEW) return (await import('@/development/catalog')).catalog
      return { events: [] }
    },
  })
}
