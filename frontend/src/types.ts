export interface Book {
  id: number
  title: string
  author: string
  publication_year: number | null
  isbn: string
  description: string
  page_count: number | null
  cover_image_url: string
  created_at: string
}

export interface Note {
  id: number
  user: number
  book: number
  body: string
  created_at: string
  updated_at: string
}

export interface User {
  id: number
  username: string
  email: string
}

/** Shape of DRF's PageNumberPagination responses. */
export interface Paginated<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}
