import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { checkinApi } from '../checkin'
import type { CheckinInput } from '../types'
import { queryKeys } from './keys'

/** Ingresos de un evento. Se refresca cada 15 s mientras la pantalla está abierta. */
export function useCheckinStats(eventId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.checkin.stats(eventId ?? ''),
    queryFn: ({ signal }) => checkinApi.stats(eventId!, signal),
    enabled: Boolean(eventId),
    refetchInterval: 15_000,
  })
}

/** Valida un código en la puerta. */
export function useScanTicket() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CheckinInput) => checkinApi.scan(input),
    onSettled: (_data, _error, input) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.checkin.stats(input.eventId) })
    },
  })
}
