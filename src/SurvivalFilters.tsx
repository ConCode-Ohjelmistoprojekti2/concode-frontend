import { useState } from "react";
import type { SurvivalFilters as Filters } from "./gameTypes";

type SongGroup = { decade: number | null; genre: string | null; count: number };
type Props = { onChange: (filters: Filters, empty: boolean) => void };

export function SurvivalFilters({ onChange }: Props) {
  const [groups, setGroups] = useState<SongGroup[] | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [filters, setFilters] = useState<Filters>({});

  async function loadOptions() {
    if (groups || status === "loading") return;
    setStatus("loading");
    try {
      const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/challenges/random/options`);
      if (!response.ok) throw new Error("Could not load song filters");
      const options: SongGroup[] = await response.json();
      setGroups(options);
      onChange({}, countMatches(options, {}) === 0);
      setStatus("idle");
    } catch {
      setStatus("error");
    }
  }

  function update(next: Filters) {
    setFilters(next);
    onChange(next, countMatches(groups ?? [], next) === 0);
  }

  const decades = [...new Set(groups?.flatMap(({ decade }) => decade === null ? [] : [decade]))].sort((a, b) => a - b);
  const genres = [...new Set(groups?.flatMap(({ genre }) => genre ? [genre] : []))].sort((a, b) => a.localeCompare(b));

  return (
    <details className="survival-filters" onToggle={(event) => { if (event.currentTarget.open) void loadOptions(); }}>
      <summary>Filter songs</summary>
      {status === "loading" && <p className="form-help" role="status">Loading song filters…</p>}
      {status === "error" && (
        <p className="form-help" role="status">
          Could not load song filters. <button className="text-button" onClick={() => void loadOptions()}>Retry</button>
        </p>
      )}
      {groups && (
        <>
          <div className="survival-filter-fields">
            <label className="guess-field">
              <span>Decade</span>
              <select value={filters.decade ?? ""} onChange={(event) => update({ ...filters, decade: event.target.value ? Number(event.target.value) : undefined })}>
                <option value="">All decades</option>
                {decades.map((decade) => <option key={decade} value={decade}>{decade}s</option>)}
              </select>
            </label>
            <label className="guess-field">
              <span>Genre</span>
              <select value={filters.genre ?? ""} onChange={(event) => update({ ...filters, genre: event.target.value || undefined })}>
                <option value="">All genres</option>
                {genres.map((genre) => <option key={genre}>{genre}</option>)}
              </select>
            </label>
          </div>
          <p className="form-help" aria-live="polite">
            Songs available: {countMatches(groups, filters)}
            {(filters.decade !== undefined || filters.genre) && " · Unranked"}
          </p>
        </>
      )}
    </details>
  );
}

function countMatches(groups: SongGroup[], filters: Filters) {
  return groups.reduce((total, group) => total + (
    (filters.decade === undefined || filters.decade === group.decade) &&
    (!filters.genre || filters.genre === group.genre) ? group.count : 0
  ), 0);
}
