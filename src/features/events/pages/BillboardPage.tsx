import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import type { EventCategory } from '../../../api/types'
import { useEvents } from '../../../api/queries/events'
import { ErrorState } from '../../../components/ui/ErrorState'
import { cn } from '../../../lib/cn'
import { CATEGORIES, CITIES } from '../../../lib/labels'
import { BillboardEmpty } from '../components/BillboardEmpty'
import { EventCard } from '../components/EventCard'
import { EventCardSkeleton } from '../components/EventCardSkeleton'
import { EventFilters } from '../components/EventFilters'
import { FeaturedEvent } from '../components/FeaturedEvent'
import { FeaturedEventSkeleton } from '../components/FeaturedEventSkeleton'
import { pickFeatured, timeframeLabel, timeframeOf, type Timeframe } from '../event-utils'

/** Nombres de los filtros en la URL (compartibles): /?q=jazz&categoria=concert&ciudad=La+Paz */
const PARAM = { q: 'q', category: 'categoria', city: 'ciudad' } as const
const SEARCH_DEBOUNCE_MS = 250
const TIMEFRAMES: Timeframe[] = ['week', 'month', 'later']

function isCategory(value: string | null): value is EventCategory {
  return CATEGORIES.some((c) => c === value)
}

function countLabel(n: number): string {
  return n === 1 ? '1 evento' : `${n} eventos`
}

export function BillboardPage() {
  const [params, setParams] = useSearchParams()
  const q = (params.get(PARAM.q) ?? '').trim()
  const categoryParam = params.get(PARAM.category)
  const category = isCategory(categoryParam) ? categoryParam : undefined
  const city = CITIES.find((c) => c === params.get(PARAM.city))
  const hasFilters = Boolean(q || category || city)

  const setParam = (key: string, value: string | undefined) => {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true, preventScrollReset: true },
    )
  }

  // La búsqueda se escribe al instante y se aplica a la URL (y a la consulta) tras una pausa.
  const [query, setQuery] = useState(q)
  useEffect(() => {
    setQuery((current) => (current.trim() === q ? current : q))
  }, [q])
  useEffect(() => {
    if (query.trim() === q) return
    const timer = window.setTimeout(() => setParam(PARAM.q, query.trim() || undefined), SEARCH_DEBOUNCE_MS)
    return () => window.clearTimeout(timer)
    // setParam se recrea en cada render; basta con reaccionar al texto.
  }, [query, q])

  const clearFilters = () => {
    setQuery('')
    setParams(new URLSearchParams(), { replace: true, preventScrollReset: true })
  }

  const all = useEvents()
  const results = useEvents({ q: q || undefined, category, city })
  const featured = all.data ? pickFeatured(all.data) : undefined

  const list = results.data ?? []
  // Sin filtros, el destacado ya está arriba: no se repite en la grilla.
  const visible = hasFilters ? list : list.filter((e) => e.id !== featured?.id)
  const groups = TIMEFRAMES.map((tf) => ({ tf, events: visible.filter((e) => timeframeOf(e.date) === tf) })).filter(
    (g) => g.events.length > 0,
  )

  return (
    <>
      <section aria-labelledby="billboard-heading" className="bg-primary text-on-primary">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 pt-8 pb-10 sm:gap-8 sm:px-6 sm:pt-12 sm:pb-14">
          <div className="flex animate-rise flex-col gap-2">
            <h1 id="billboard-heading" className="text-4xl text-white sm:text-5xl">
              Lo que se viene en Bolivia
            </h1>
            <p className="max-w-[60ch] text-lg text-primary-100">
              Conciertos, partidos, teatro, ferias y charlas. Compra en minutos y entra con el QR de tu celular.
            </p>
          </div>
          {all.isPending ? <FeaturedEventSkeleton /> : featured ? <FeaturedEvent event={featured} /> : null}
        </div>
      </section>

      <section aria-labelledby="billboard-list" className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 sm:pt-14">
        <div className="mb-5 flex items-end justify-between gap-4">
          <h2 id="billboard-list" className="text-3xl">
            Cartelera
          </h2>
          <p role="status" className="text-sm text-fg-muted">
            {results.isPending ? 'Buscando eventos…' : results.isError ? '' : countLabel(list.length)}
          </p>
        </div>

        <EventFilters
          query={query}
          onQueryChange={setQuery}
          category={category}
          onCategoryChange={(value) => setParam(PARAM.category, value)}
          city={city}
          onCityChange={(value) => setParam(PARAM.city, value)}
        />

        <div className="mt-8">
          {results.isPending ? (
            <ul aria-label="Cargando eventos" className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 8 }, (_, i) => (
                <li key={i}>
                  <EventCardSkeleton />
                </li>
              ))}
            </ul>
          ) : results.isError && !results.data ? (
            <ErrorState
              title="No pudimos cargar la cartelera"
              error={results.error}
              onRetry={() => void results.refetch()}
            />
          ) : visible.length === 0 ? (
            <BillboardEmpty hasFilters={hasFilters} featured={featured} onClear={clearFilters} onRetry={() => void results.refetch()} />
          ) : (
            <div
              aria-busy={results.isPlaceholderData || undefined}
              className={cn('flex flex-col gap-12 transition-opacity', results.isPlaceholderData && 'opacity-60')}
            >
              {groups.map(({ tf, events }) => (
                <section key={tf} aria-labelledby={`tf-${tf}`} className="flex flex-col gap-5">
                  <h3 id={`tf-${tf}`} className="flex items-baseline gap-3 border-b border-line pb-3 text-2xl">
                    {timeframeLabel[tf]}
                    <span className="font-sans text-sm font-medium tracking-normal text-fg-muted">{countLabel(events.length)}</span>
                  </h3>
                  <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
                    {events.map((event) => (
                      <li key={event.id}>
                        <EventCard event={event} />
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  )
}
