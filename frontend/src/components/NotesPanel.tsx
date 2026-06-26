import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { api } from '../api/client'
import type { Note, Paginated } from '../types'

interface NoteItemProps {
  note: Note
  onSaved: (note: Note) => void
  onDeleted: (id: number) => void
}

function NoteItem({ note, onSaved, onDeleted }: NoteItemProps) {
  const [editing, setEditing] = useState(false)
  const [body, setBody] = useState(note.body)
  const [busy, setBusy] = useState(false)

  const save = async () => {
    if (!body.trim()) return
    setBusy(true)
    try {
      const { data } = await api.patch<Note>(`/notes/${note.id}/`, { body })
      onSaved(data)
      setEditing(false)
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    setBusy(true)
    try {
      await api.delete(`/notes/${note.id}/`)
      onDeleted(note.id)
    } finally {
      setBusy(false)
    }
  }

  return (
    <li className="rounded-lg border border-gray-200 bg-gray-50 px-3.5 py-3">
      {editing ? (
        <>
          <textarea
            className="field"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={3}
          />
          <div className="mt-2 flex gap-3">
            <button className="btn-primary px-3 py-1.5" onClick={save} disabled={busy}>
              Save
            </button>
            <button
              className="btn-link"
              onClick={() => {
                setBody(note.body)
                setEditing(false)
              }}
            >
              Cancel
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="m-0 mb-2 whitespace-pre-wrap">{note.body}</p>
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-500">
              Updated {new Date(note.updated_at).toLocaleString()}
            </span>
            <span className="flex gap-3">
              <button className="btn-link" onClick={() => setEditing(true)}>
                Edit
              </button>
              <button
                className="font-semibold text-red-600 hover:text-red-700 disabled:opacity-60"
                onClick={remove}
                disabled={busy}
              >
                Delete
              </button>
            </span>
          </div>
        </>
      )}
    </li>
  )
}

export default function NotesPanel({ bookId }: { bookId: number }) {
  const [notes, setNotes] = useState<Note[]>([])
  const [loading, setLoading] = useState(true)
  const [draft, setDraft] = useState('')
  const [adding, setAdding] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    api
      .get<Paginated<Note>>('/notes/', { params: { book: bookId } })
      .then(({ data }) => {
        if (!cancelled) setNotes(data.results)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [bookId])

  const addNote = async (e: FormEvent) => {
    e.preventDefault()
    if (!draft.trim()) return
    setAdding(true)
    try {
      const { data } = await api.post<Note>('/notes/', { book: bookId, body: draft })
      setNotes((prev) => [data, ...prev])
      setDraft('')
    } finally {
      setAdding(false)
    }
  }

  const onSaved = (updated: Note) =>
    setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)))
  const onDeleted = (id: number) => setNotes((prev) => prev.filter((n) => n.id !== id))

  return (
    <section className="card mt-4">
      <h2 className="mt-0 text-xl font-bold">My notes</h2>
      <p className="text-gray-500">Private to your account — only you can see these.</p>

      <form className="mb-5 flex flex-col gap-2.5" onSubmit={addNote}>
        <textarea
          className="field"
          placeholder="Add a personal note about this book…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={3}
        />
        <button
          className="btn-primary self-start"
          type="submit"
          disabled={adding || !draft.trim()}
        >
          {adding ? 'Adding…' : 'Add note'}
        </button>
      </form>

      {loading ? (
        <p className="text-gray-500">Loading notes…</p>
      ) : notes.length === 0 ? (
        <p className="text-gray-500">No notes yet. Add your first one above.</p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {notes.map((note) => (
            <NoteItem key={note.id} note={note} onSaved={onSaved} onDeleted={onDeleted} />
          ))}
        </ul>
      )}
    </section>
  )
}
