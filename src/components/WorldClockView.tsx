import { ArrowDown, ArrowUp, Moon, Plus, Search, Sun, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useClock } from '../context/ClockContext';
import { CITY_DIRECTORY } from '../data/cities';
import {
  formatRelativeTimeDiff,
  formatShortDateFrench,
  formatUtcOffset,
  getRelativeDayLabel,
  getTimeParts,
  getTimeZoneOffsetMinutes,
  isDaytimeHour,
} from '../utils/time';

export function WorldClockView() {
  const {
    now,
    localTimeZone,
    worldCities,
    addWorldCity,
    removeWorldCity,
    moveWorldCity,
    settings,
  } = useClock();

  const [filterQuery, setFilterQuery] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [citySearch, setCitySearch] = useState('');

  const localOffset = getTimeZoneOffsetMinutes(now, localTimeZone);

  const displayedCities = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    if (!q) return worldCities;
    return worldCities.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.country.toLowerCase().includes(q) ||
        c.timeZone.toLowerCase().includes(q)
    );
  }, [worldCities, filterQuery]);

  const availableDirectoryCities = useMemo(() => {
    const q = citySearch.trim().toLowerCase();
    const addedIds = new Set(worldCities.map((c) => c.id));
    return CITY_DIRECTORY.filter((c) => {
      if (addedIds.has(c.id)) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.country.toLowerCase().includes(q) ||
        c.timeZone.toLowerCase().includes(q)
      );
    });
  }, [citySearch, worldCities]);

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder="Filtrer vos villes (ex. Douala, Paris, Tokyo...)"
            aria-label="Filtrer les horloges mondiales"
            className="w-full h-11 pl-10 pr-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]"
          />
        </div>

        <button
          type="button"
          onClick={() => {
            setCitySearch('');
            setIsAddOpen(true);
          }}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[var(--accent)] text-white dark:text-[#101114] text-sm font-semibold hover:opacity-90 transition-opacity flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Ajouter une ville
        </button>
      </div>

      {/* City Grid */}
      {displayedCities.length === 0 ? (
        <div
          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-10 text-center"
          style={{ boxShadow: 'var(--shadow-soft)' }}
        >
          <p className="text-sm text-[var(--text-secondary)]">
            {worldCities.length === 0
              ? 'Aucune ville configurée dans votre horloge mondiale.'
              : 'Aucune ville ne correspond à votre recherche.'}
          </p>
          {worldCities.length === 0 && (
            <button
              type="button"
              onClick={() => setIsAddOpen(true)}
              className="mt-4 min-h-[42px] px-4 py-2 rounded-xl bg-[var(--accent)] text-white dark:text-[#101114] text-sm font-medium"
            >
              Ajouter une ville
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {displayedCities.map((city, idx) => {
            const parts = getTimeParts(now, settings.use24Hour, city.timeZone);
            const offset = getTimeZoneOffsetMinutes(now, city.timeZone);
            const utcLabel = formatUtcOffset(offset);
            const diffLabel = formatRelativeTimeDiff(offset, localOffset);
            const dayLabel = getRelativeDayLabel(now, city.timeZone);
            const localDateStr = formatShortDateFrench(now, city.timeZone);
            const isDay = isDaytimeHour(parts.hour24);
            const realIndex = worldCities.findIndex((c) => c.id === city.id);

            return (
              <article
                key={city.id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 flex flex-col justify-between gap-4"
                style={{ boxShadow: 'var(--shadow-soft)' }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-[var(--text-primary)] truncate">
                      {city.name}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
                      {city.country} · {utcLabel}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {!filterQuery && (
                      <>
                        <button
                          type="button"
                          onClick={() => moveWorldCity(city.id, 'up')}
                          disabled={realIndex === 0}
                          aria-label={`Monter ${city.name}`}
                          className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-muted)] disabled:opacity-30"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveWorldCity(city.id, 'down')}
                          disabled={realIndex === worldCities.length - 1}
                          aria-label={`Descendre ${city.name}`}
                          className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-muted)] disabled:opacity-30"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => removeWorldCity(city.id)}
                      aria-label={`Supprimer ${city.name}`}
                      className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-red-500 hover:bg-[var(--surface-muted)]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-baseline justify-between gap-2">
                  <div className="text-3xl sm:text-4xl font-light tracking-tight tabular-nums text-[var(--text-primary)]">
                    {parts.hours}:{parts.minutes}
                    {settings.showSeconds && (
                      <span className="text-xl text-[var(--text-secondary)] ml-0.5">
                        :{parts.seconds}
                      </span>
                    )}
                    {!settings.use24Hour && parts.period && (
                      <span className="text-xs font-medium uppercase text-[var(--text-secondary)] ml-1.5">
                        {parts.period}
                      </span>
                    )}
                  </div>

                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] shrink-0">
                    {isDay ? (
                      <Sun className="w-3.5 h-3.5 text-amber-500" />
                    ) : (
                      <Moon className="w-3.5 h-3.5 text-[var(--accent)]" />
                    )}
                    {isDay ? 'Jour' : 'Nuit'}
                  </span>
                </div>

                <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-secondary)]">
                  <span>
                    {dayLabel} · {localDateStr}
                  </span>
                  <span className="font-medium text-[var(--text-primary)] tabular-nums">
                    {diffLabel}
                  </span>
                </div>
                <span className="sr-only">Position {idx + 1}</span>
              </article>
            );
          })}
        </div>
      )}

      {/* Add City Modal */}
      {isAddOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-city-title"
        >
          <div
            className="w-full max-w-lg rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6 flex flex-col max-h-[82vh]"
            style={{ boxShadow: 'var(--shadow-card)' }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3
                id="add-city-title"
                className="text-base font-semibold text-[var(--text-primary)]"
              >
                Ajouter une ville
              </h3>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                aria-label="Fermer"
                className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative mb-4">
              <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                autoFocus
                value={citySearch}
                onChange={(e) => setCitySearch(e.target.value)}
                placeholder="Rechercher une ville, un pays ou un fuseau..."
                className="w-full h-11 pl-10 pr-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-elevated)] text-sm text-[var(--text-primary)]"
              />
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[var(--border-subtle)] -mx-2 px-2">
              {availableDirectoryCities.length === 0 ? (
                <p className="py-8 text-center text-sm text-[var(--text-secondary)]">
                  Aucune autre ville trouvée pour cette recherche.
                </p>
              ) : (
                availableDirectoryCities.map((city) => {
                  const parts = getTimeParts(now, settings.use24Hour, city.timeZone);
                  const offset = getTimeZoneOffsetMinutes(now, city.timeZone);
                  return (
                    <button
                      key={city.id}
                      type="button"
                      onClick={() => {
                        addWorldCity(city);
                        setIsAddOpen(false);
                      }}
                      className="w-full py-3 px-2 flex items-center justify-between gap-3 text-left hover:bg-[var(--surface-elevated)] rounded-xl transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[var(--text-primary)] truncate">
                          {city.name}
                        </div>
                        <div className="text-xs text-[var(--text-secondary)] truncate">
                          {city.country} · {formatUtcOffset(offset)}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-sm font-medium tabular-nums text-[var(--text-primary)]">
                          {parts.hours}:{parts.minutes}
                        </span>
                        <Plus className="w-4 h-4 text-[var(--accent)]" />
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
