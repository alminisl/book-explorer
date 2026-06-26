interface SearchBarProps {
  search: string
  onSearch: (value: string) => void
  author: string
  onAuthor: (value: string) => void
  ordering: string
  onOrdering: (value: string) => void
}

export default function SearchBar({
  search,
  onSearch,
  author,
  onAuthor,
  ordering,
  onOrdering,
}: SearchBarProps) {
  return (
    <div className="mb-5 flex flex-wrap gap-3">
      <input
        className="field flex-[2_1_220px]"
        type="search"
        placeholder="Search title or author…"
        value={search}
        onChange={(e) => onSearch(e.target.value)}
      />
      <input
        className="field flex-[1_1_160px]"
        type="text"
        placeholder="Filter by author"
        value={author}
        onChange={(e) => onAuthor(e.target.value)}
      />
      <select
        className="field flex-[1_1_160px]"
        value={ordering}
        onChange={(e) => onOrdering(e.target.value)}
      >
        <option value="title">Title (A→Z)</option>
        <option value="-title">Title (Z→A)</option>
        <option value="author">Author (A→Z)</option>
        <option value="publication_year">Year (oldest)</option>
        <option value="-publication_year">Year (newest)</option>
      </select>
    </div>
  )
}
