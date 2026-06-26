import { useEffect, useState } from 'react'
import { api } from '../api/client'
import SearchBar from '../components/SearchBar'
import BookCard from '../components/BookCard'
import type { Book, Paginated } from '../types'

export default function BookListPage() {
  const [books, setBooks] = useState<Book[]>([])
  const [search, setSearch] = useState('')
  const [author, setAuthor] = useState('')
  const [ordering, setOrdering] = useState('title')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Debounce the text inputs so we don't fire a request on every keystroke.
  const [debounced, setDebounced] = useState({ search: '', author: '' })
  useEffect(() => {
    const t = setTimeout(() => setDebounced({ search, author }), 300)
    return () => clearTimeout(t)
  }, [search, author])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    const params: Record<string, string> = { ordering }
    if (debounced.search) params.search = debounced.search
    if (debounced.author) params.author = debounced.author

    api
      .get<Paginated<Book>>('/books/', { params })
      .then(({ data }) => {
        if (!cancelled) setBooks(data.results)
      })
      .catch(() => {
        if (!cancelled) setError('Failed to load books.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [debounced, ordering])

  return (
    <div>
      <h1 className="mt-0 mb-4 text-2xl font-bold">Browse books</h1>
      <SearchBar
        search={search}
        onSearch={setSearch}
        author={author}
        onAuthor={setAuthor}
        ordering={ordering}
        onOrdering={setOrdering}
      />

      {error && <p className="font-semibold text-red-600">{error}</p>}
      {loading ? (
        <p className="text-gray-500">Loading…</p>
      ) : books.length === 0 ? (
        <p className="text-gray-500">No books match your filters.</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-4">
          {books.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      )}
    </div>
  )
}
