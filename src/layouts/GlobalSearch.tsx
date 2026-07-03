import { Search } from 'lucide-react'
import type { KeyboardEvent } from 'react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getUsers } from '../features/users/api/users-api'
import { getUserFullName, roleLabels } from '../features/users/utils/user-utils'
import type { User } from '../features/users/types/user-types'
import { appRouteCatalog, canAccessRoute } from '../routes/route-catalog'
import type { AuthSession } from '../types/auth'

interface GlobalSearchProps {
  session: AuthSession | null
  compact?: boolean
  autoFocus?: boolean
}

type SearchResult =
  | {
      id: string
      type: 'route'
      label: string
      description: string
      to: string
    }
  | {
      id: string
      type: 'user'
      label: string
      description: string
      to: string
    }

const normalizeSearchText = (value: string) =>
  value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()

const highlightMatch = (text: string, query: string) => {
  const normalizedText = normalizeSearchText(text)
  const normalizedQuery = normalizeSearchText(query)
  const start = normalizedText.indexOf(normalizedQuery)

  if (!normalizedQuery || start < 0) return text

  const end = start + normalizedQuery.length

  return (
    <>
      {text.slice(0, start)}
      <mark className="rounded bg-[rgba(212,175,55,0.24)] px-0.5 text-[var(--color-burgundy-dark)]">{text.slice(start, end)}</mark>
      {text.slice(end)}
    </>
  )
}

export function GlobalSearch({ session, compact = false, autoFocus = false }: GlobalSearchProps) {
  const navigate = useNavigate()
  const inputId = useId()
  const listboxId = `${inputId}-results`
  const containerRef = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [isLoadingUsers, setIsLoadingUsers] = useState(false)
  const [userResults, setUserResults] = useState<User[]>([])
  const [activeIndex, setActiveIndex] = useState(0)
  const role = session?.user.role
  const canSearchUsers = role === 'admin' || role === 'manager'
  const shouldSearchUsers = canSearchUsers && debouncedQuery.trim().length >= 2

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query)
      setActiveIndex(0)
    }, 220)
    return () => window.clearTimeout(timer)
  }, [query])

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [])

  useEffect(() => {
    const search = debouncedQuery.trim()

    if (!shouldSearchUsers) {
      return undefined
    }

    let cancelled = false

    void Promise.resolve()
      .then(() => {
        if (!cancelled) setIsLoadingUsers(true)

        return getUsers({
          page: 1,
          pageSize: 5,
          search,
          sortBy: 'name',
          sortDirection: 'asc',
        })
      })
      .then((response) => {
        if (!cancelled) setUserResults(response.items)
      })
      .catch(() => {
        if (!cancelled) setUserResults([])
      })
      .finally(() => {
        if (!cancelled) setIsLoadingUsers(false)
      })

    return () => {
      cancelled = true
    }
  }, [debouncedQuery, shouldSearchUsers])

  const routeResults = useMemo(() => {
    const normalizedQuery = normalizeSearchText(debouncedQuery)
    if (!normalizedQuery) return []

    return appRouteCatalog
      .filter((route) => canAccessRoute(role, route))
      .filter((route) => {
        const haystack = normalizeSearchText([route.label, route.to, ...route.keywords].join(' '))
        return haystack.includes(normalizedQuery)
      })
      .slice(0, 5)
      .map<SearchResult>((route) => ({
        id: `route-${route.to}`,
        type: 'route',
        label: route.label,
        description: `Abrir ${route.label}`,
        to: route.to,
      }))
  }, [debouncedQuery, role])

  const results = useMemo<SearchResult[]>(() => {
    const users = (shouldSearchUsers ? userResults : []).map<SearchResult>((user) => ({
      id: `user-${user.id}`,
      type: 'user',
      label: getUserFullName(user),
      description: `${user.email} · ${roleLabels[user.role]}`,
      to: '/usuarios',
    }))

    return [...routeResults, ...users].slice(0, 8)
  }, [routeResults, shouldSearchUsers, userResults])

  const hasQuery = query.trim().length > 0
  const activeResult = results[activeIndex]

  const openResult = (result: SearchResult | undefined) => {
    if (!result) return

    navigate(result.to)
    setQuery('')
    setDebouncedQuery('')
    setUserResults([])
    setIsOpen(false)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      setIsOpen(false)
      return
    }

    if (!isOpen && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      setIsOpen(true)
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((current) => Math.min(current + 1, Math.max(results.length - 1, 0)))
      return
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((current) => Math.max(current - 1, 0))
      return
    }

    if (event.key === 'Enter') {
      event.preventDefault()
      openResult(activeResult)
    }
  }

  return (
    <div ref={containerRef} className={`relative ${compact ? 'w-full' : 'hidden w-48 sm:block xl:w-64'}`}>
      <div className="flex items-center gap-2 rounded-lg bg-[var(--color-gray-light)] px-3 py-2 focus-within:ring-2 focus-within:ring-[rgba(122,15,46,0.18)]">
        <Search size={16} className="flex-shrink-0 text-[var(--color-gray-medium)]" />
        <input
          id={inputId}
          type="text"
          role="combobox"
          aria-label="Búsqueda global"
          aria-expanded={isOpen && hasQuery}
          aria-controls={listboxId}
          aria-activedescendant={activeResult ? `${listboxId}-${activeResult.id}` : undefined}
          aria-autocomplete="list"
          placeholder="Buscar..."
          value={query}
          autoFocus={autoFocus}
          onFocus={() => setIsOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value)
            setIsOpen(true)
          }}
          onKeyDown={handleKeyDown}
          className="min-w-0 flex-1 border-0 bg-transparent text-sm text-[var(--color-charcoal)] outline-none placeholder:text-[var(--color-gray-medium)]"
        />
      </div>

      {isOpen && hasQuery && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute right-0 top-full z-50 mt-2 w-full min-w-[18rem] overflow-hidden rounded-lg border border-[var(--color-gray-light)] bg-[var(--color-white)] shadow-2xl"
        >
          {shouldSearchUsers && isLoadingUsers && (
            <div className="px-4 py-3 text-sm text-[var(--color-gray-medium)]">Buscando...</div>
          )}

          {(!shouldSearchUsers || !isLoadingUsers) && results.length === 0 && (
            <div className="px-4 py-3 text-sm text-[var(--color-gray-medium)]">Sin resultados</div>
          )}

          {(!shouldSearchUsers || !isLoadingUsers) && results.map((result, index) => (
            <button
              key={result.id}
              id={`${listboxId}-${result.id}`}
              type="button"
              role="option"
              aria-selected={index === activeIndex}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => openResult(result)}
              className={`block w-full px-4 py-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-burgundy)] ${
                index === activeIndex ? 'bg-[rgba(122,15,46,0.08)]' : 'hover:bg-[rgba(122,15,46,0.05)]'
              }`}
            >
              <span className="block text-sm font-semibold text-[var(--color-charcoal)]">{highlightMatch(result.label, debouncedQuery)}</span>
              <span className="mt-0.5 block text-xs text-[var(--color-gray-medium)]">{result.description}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
