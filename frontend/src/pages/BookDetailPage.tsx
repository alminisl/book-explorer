import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { api } from '../api/client'
import NotesPanel from '../components/NotesPanel'
import type { Book } from '../types'

export default function BookDetailPage() {
  const { id } = useParams<{ id: string }>()
  const [book, setBook] = useState<Book | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    api
      .get<Book>(`/books/${id}/`)
      .then(({ data }) => {
        if (!cancelled) setBook(data)
      })
      .catch(() => {
        if (!cancelled) setError('Book not found.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [id])

  if (loading) return <p className="text-gray-500">Loading…</p>
  if (error || !book) return <p className="font-semibold text-red-600">{error || 'Not found.'}</p>

  return (
    <div>
      <Link to="/" className="btn-link mb-4 inline-block">
        ← Back to books
      </Link>

      <div className="mb-6 grid grid-cols-1 gap-6 sm:grid-cols-[200px_1fr]">
        <div>
          {book.cover_image_url ? (
            <img
              className="w-full rounded-lg"
              src={book.cover_image_url}
              alt={`Cover of ${book.title}`}
            />
          ) : (
            <div className="grid aspect-[2/3] w-full place-items-center rounded-lg bg-gray-100 text-sm text-gray-500">
              No cover
            </div>
          )}
        </div>
        <div>
          <h1 className="m-0 mb-1 text-2xl font-bold">{book.title}</h1>
          <p className="mt-0 text-gray-500">by {book.author}</p>
          <dl className="my-4 grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1">
            {book.publication_year && (
              <>
                <dt className="font-semibold text-gray-500">Published</dt>
                <dd className="m-0">{book.publication_year}</dd>
              </>
            )}
            {book.page_count && (
              <>
                <dt className="font-semibold text-gray-500">Pages</dt>
                <dd className="m-0">{book.page_count}</dd>
              </>
            )}
            {book.isbn && (
              <>
                <dt className="font-semibold text-gray-500">ISBN</dt>
                <dd className="m-0">{book.isbn}</dd>
              </>
            )}
          </dl>
          <p className="leading-relaxed">{book.description}</p>
        </div>
      </div>

      <NotesPanel bookId={book.id} />
    </div>
  )
}
