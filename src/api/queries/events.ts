import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { eventsApi } from '../events'
import type { EventFilters, EventInput, EventStatus } from '../types'
import { queryKeys } from './keys'

/** Cartelera con filtros. Mantiene los resultados anteriores mientras se filtra. */
export function useEvents(filters: EventFilters = {}) {
  return useQuery({
    queryKey: queryKeys.events.list(filters),
    queryFn: ({ signal }) => eventsApi.list(filters, signal),
    placeholderData: keepPreviousData,
  })
}

export function useEvent(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.events.detail(id ?? ''),
    queryFn: ({ signal }) => eventsApi.get(id!, signal),
    enabled: Boolean(id),
  })
}

/** Eventos del organizador (todos los estados). */
export function useMyEvents() {
  return useQuery({
    queryKey: queryKeys.events.mine,
    queryFn: ({ signal }) => eventsApi.mine(signal),
  })
}

function useInvalidateEvents() {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.events.all })
    void queryClient.invalidateQueries({ queryKey: queryKeys.orders.stats })
  }
}

export function useCreateEvent() {
  const invalidate = useInvalidateEvents()
  return useMutation({
    mutationFn: (input: EventInput) => eventsApi.create(input),
    onSuccess: invalidate,
  })
}

export function useUpdateEvent(id: string) {
  const invalidate = useInvalidateEvents()
  return useMutation({
    mutationFn: (input: EventInput) => eventsApi.update(id, input),
    onSuccess: invalidate,
  })
}

export function useSetEventStatus() {
  const invalidate = useInvalidateEvents()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: EventStatus }) => eventsApi.setStatus(id, status),
    onSuccess: invalidate,
  })
}
