import { useMutation, useQuery } from '@tanstack/react-query'
import { ticketsApi } from '../tickets'
import type { Ticket } from '../types'
import { queryKeys } from './keys'

export function useMyTickets() {
  return useQuery({
    queryKey: queryKeys.tickets.mine,
    queryFn: ({ signal }) => ticketsApi.mine(signal),
  })
}

export function useTicket(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.tickets.detail(id ?? ''),
    queryFn: ({ signal }) => ticketsApi.get(id!, signal),
    enabled: Boolean(id),
  })
}

/** Descarga el PDF de una entrada y lo guarda con un nombre legible. */
export function useDownloadTicketPdf() {
  return useMutation({
    mutationFn: async (ticket: Pick<Ticket, 'id' | 'code'>) => {
      const blob = await ticketsApi.pdf(ticket.id)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `entrada-${ticket.code}.pdf`
      document.body.append(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    },
  })
}
