const BRANCH_FILTERS = ['ALL', 'CSE', 'CS', 'IT', 'ECE'];

export default function SearchStudent({
  searchQuery,
  onSearchChange,
  branchFilter,
  onBranchChange,
  onReset,
}) {
  const hasActiveFilter = searchQuery.trim() !== '' || branchFilter !== 'ALL';

  return (
    <div className="search-bar">
      <div className="search-input-wrap">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search by Student ID or Name..."
          aria-label="Search students"
        />
      </div>

      <select
        value={branchFilter}
        onChange={(e) => onBranchChange(e.target.value)}
        aria-label="Filter by branch"
        className="branch-select"
      >
        {BRANCH_FILTERS.map((branch) => (
          <option key={branch} value={branch}>
            {branch === 'ALL' ? 'All Branches' : branch}
          </option>
        ))}
      </select>

      {hasActiveFilter && (
        <button type="button" onClick={onReset} className="btn btn-ghost">
          Clear
        </button>
      )}
    </div>
  );
}
