import { Link } from 'react-router-dom'
import type { Book } from '../types'

export default function BookCard({ book }: { book: Book }) {
  return (
    <Link
      to={`/books/${book.id}`}
      className="flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white text-gray-800 transition hover:-translate-y-0.5 hover:shadow-lg"
    >
      {book.cover_image_url ? (
        <img
          className="aspect-[2/3] w-full bg-gray-100 object-cover"
          src={book.cover_image_url}
          alt={`Cover of ${book.title}`}
          loading="lazy"
        />
      ) : (
        <div className="grid aspect-[2/3] w-full place-items-center bg-gray-100 text-sm text-gray-500">
          No cover
        </div>
      )}
      <div className="px-3 py-2.5">
        <h3 className="m-0 mb-0.5 text-base font-semibold">{book.title}</h3>
        <p className="m-0 text-sm text-gray-500">{book.author}</p>
        {book.publication_year && (
          <p className="m-0 mt-1 text-xs text-gray-400">{book.publication_year}</p>
        )}
      </div>
    </Link>
  )
}
