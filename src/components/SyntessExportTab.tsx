import React, { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { AlertTriangle, Download, Filter, Files, FileSpreadsheet } from 'lucide-react';
import {
  exportWeekstaatToSyntess,
  exportMultipleWeekstatenToSyntess,
  exportCombinedWeekstatenToSyntess,
  getSyntessEmployeeCode,
} from '../lib/excelExport';

type SortOption = 'week_desc' | 'week_asc' | 'employee';
type ExportMode = 'combined' | 'perEmployee';

interface SyntessExportTabProps {
  weekstaten: any[];
  users: any[];
  loading: boolean;
  getStatusColor: (status: string) => string;
  getStatusLabel: (status: string) => string;
}

const DAY_KEYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

const countRows = (weekstaat: any) =>
  weekstaat.entries.reduce(
    (count: number, e: any) => count + DAY_KEYS.filter(day => parseFloat(e[day]) > 0).length,
    0
  );

const getIsoWeek = (date: Date) => {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return { week: Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7), year: d.getUTCFullYear() };
};

const toExportData = (w: any) => ({
  id: w.id,
  week_number: w.week_number,
  year: w.year,
  username: w.user.username,
  entries: w.entries,
});

const buildCombinedFilename = (items: any[]) => {
  const years = new Set(items.map(w => w.year));
  const weeks = items.map(w => w.week_number);
  if (years.size === 1) {
    const year = items[0].year;
    const min = Math.min(...weeks);
    const max = Math.max(...weeks);
    return min === max ? `Syntess_Week${min}_${year}.xlsx` : `Syntess_Week${min}-${max}_${year}.xlsx`;
  }
  return `Syntess_export_${new Date().toISOString().split('T')[0]}.xlsx`;
};

export default function SyntessExportTab({ weekstaten, users, loading, getStatusColor, getStatusLabel }: SyntessExportTabProps) {
  const [filters, setFilters] = useState({
    employee: '',
    year: new Date().getFullYear().toString(),
    weekFrom: '',
    weekTo: '',
    status: '',
    location: '' as '' | 'utrecht' | 'denhaag',
  });
  const [sort, setSort] = useState<SortOption>('week_desc');
  const [exportMode, setExportMode] = useState<ExportMode>('combined');
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const updateFilters = (changes: Partial<typeof filters>) => setFilters(prev => ({ ...prev, ...changes }));

  const setSingleWeek = (offsetWeeks: number) => {
    const date = new Date();
    date.setDate(date.getDate() - offsetWeeks * 7);
    const { week, year } = getIsoWeek(date);
    updateFilters({ weekFrom: week.toString(), weekTo: week.toString(), year: year.toString() });
  };

  const filtered = useMemo(() => {
    const from = parseInt(filters.weekFrom);
    const to = parseInt(filters.weekTo);
    const list = weekstaten.filter(w => {
      if (filters.employee && w.user_id !== filters.employee) return false;
      if (filters.status && w.status !== filters.status) return false;
      if (filters.year && w.year !== parseInt(filters.year)) return false;
      if (!isNaN(from) && w.week_number < from) return false;
      if (!isNaN(to) && w.week_number > to) return false;
      if (filters.location) {
        const locations: string[] = w.user?.assigned_locations || [];
        const needle = filters.location === 'utrecht' ? 'leerdam' : 'naaldwijk';
        if (!locations.some(loc => loc.toLowerCase().includes(needle))) return false;
      }
      return true;
    });

    const byWeek = (a: any, b: any) => (a.year - b.year) || (a.week_number - b.week_number);
    const byName = (a: any, b: any) => (a.user?.username || '').localeCompare(b.user?.username || '');
    return [...list].sort((a, b) => {
      if (sort === 'employee') return byName(a, b) || -byWeek(a, b);
      return (sort === 'week_asc' ? byWeek(a, b) : -byWeek(a, b)) || byName(a, b);
    });
  }, [weekstaten, filters, sort]);

  const selectedVisible = filtered.filter(w => selected.has(w.id));
  const exportSet = selectedVisible.length > 0 ? selectedVisible : filtered;
  const exportRowCount = exportSet.reduce((sum, w) => sum + countRows(w), 0);
  const missingCodes = Array.from(
    new Set(exportSet.map(w => w.user?.username).filter((name: string) => name && !getSyntessEmployeeCode(name)))
  ) as string[];

  const groups = useMemo(() => {
    if (sort === 'employee') return [{ key: 'all', label: '', items: filtered }];
    const map = new Map<string, any[]>();
    filtered.forEach(w => {
      const key = `${w.year}-${w.week_number}`;
      map.set(key, [...(map.get(key) || []), w]);
    });
    return Array.from(map.entries()).map(([key, items]) => ({
      key,
      label: `Week ${items[0].week_number} - ${items[0].year}`,
      items,
    }));
  }, [filtered, sort]);

  const toggleMany = (ids: string[], checked: boolean) => {
    const next = new Set(selected);
    ids.forEach(id => (checked ? next.add(id) : next.delete(id)));
    setSelected(next);
  };

  const runExport = (items: any[]) => {
    if (items.length === 0) {
      toast.error('Geen weekstaten om te exporteren');
      return;
    }
    const data = items.map(toExportData);
    if (exportMode === 'combined') {
      exportCombinedWeekstatenToSyntess(data, buildCombinedFilename(items));
      toast.success(`1 bestand gedownload met ${items.reduce((s, w) => s + countRows(w), 0)} regels`);
    } else {
      exportMultipleWeekstatenToSyntess(data);
      toast.success('Bestanden per medewerker gedownload');
    }
  };

  const allVisibleSelected = filtered.length > 0 && selectedVisible.length === filtered.length;

  return (
    <div className="space-y-6">
      <div className="card p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div className="flex items-center space-x-2">
            <Filter className="w-5 h-5 text-blue-400" />
            <h2 className="text-xl font-semibold text-white">Filters</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {(['utrecht', 'denhaag'] as const).map(loc => (
              <button
                key={loc}
                onClick={() => updateFilters({ location: filters.location === loc ? '' : loc })}
                className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                  filters.location === loc ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                }`}
              >
                {loc === 'utrecht' ? 'Utrecht' : 'Den Haag'}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
          <div className="lg:col-span-2">
            <label className="block text-sm text-gray-400 mb-2">Medewerker</label>
            <select
              value={filters.employee}
              onChange={e => updateFilters({ employee: e.target.value })}
              className="input-field w-full"
            >
              <option value="">Alle medewerkers</option>
              {users.map(user => (
                <option key={user.id} value={user.id}>{user.username}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-2">Jaar</label>
            <select
              value={filters.year}
              onChange={e => updateFilters({ year: e.target.value })}
              className="input-field w-full"
            >
              {[...Array(5)].map((_, i) => {
                const year = new Date().getFullYear() - i;
                return <option key={year} value={year}>{year}</option>;
              })}
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-2">Van week</label>
            <input
              type="number"
              min="1"
              max="53"
              value={filters.weekFrom}
              onChange={e => updateFilters({ weekFrom: e.target.value })}
              placeholder="Alle"
              className="input-field w-full"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-2">Tot en met week</label>
            <input
              type="number"
              min="1"
              max="53"
              value={filters.weekTo}
              onChange={e => updateFilters({ weekTo: e.target.value })}
              placeholder="Alle"
              className="input-field w-full"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-2">Status</label>
            <select
              value={filters.status}
              onChange={e => updateFilters({ status: e.target.value })}
              className="input-field w-full"
            >
              <option value="">Alle statussen</option>
              <option value="draft">Concept</option>
              <option value="submitted">Ingediend</option>
              <option value="approved">Goedgekeurd</option>
              <option value="declined">Afgekeurd</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 mt-4">
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setSingleWeek(0)} className="btn-secondary text-sm py-1.5 px-3">Deze week</button>
            <button onClick={() => setSingleWeek(1)} className="btn-secondary text-sm py-1.5 px-3">Vorige week</button>
            {(filters.weekFrom || filters.weekTo) && (
              <button
                onClick={() => updateFilters({ weekFrom: '', weekTo: '' })}
                className="text-sm text-gray-400 hover:text-white px-2 transition-colors"
              >
                Weken wissen
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-400">Sorteren op</label>
            <select value={sort} onChange={e => setSort(e.target.value as SortOption)} className="input-field">
              <option value="week_desc">Week (nieuwste eerst)</option>
              <option value="week_asc">Week (oudste eerst)</option>
              <option value="employee">Medewerker (A-Z)</option>
            </select>
          </div>
        </div>
      </div>

      <div className="card p-6 space-y-4">
        <div className="flex flex-wrap justify-between items-center gap-4">
          <div className="text-gray-300">
            <p className="font-medium">
              {filtered.length} weekstaten gevonden
              <span className="text-gray-400 font-normal"> - {selectedVisible.length} geselecteerd</span>
            </p>
            <p className="text-sm text-gray-400">
              Export bevat {exportSet.length} weekstaten en {exportRowCount} regels
              {selectedVisible.length === 0 && filtered.length > 0 ? ' (alle gefilterde)' : ''}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex rounded-lg bg-gray-800 p-1">
              <button
                onClick={() => setExportMode('combined')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm transition-colors ${
                  exportMode === 'combined' ? 'bg-blue-600 text-white' : 'text-gray-300 hover:text-white'
                }`}
              >
                <FileSpreadsheet className="w-4 h-4" />
                1 bestand
              </button>
              <button
                onClick={() => setExportMode('perEmployee')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm transition-colors ${
                  exportMode === 'perEmployee' ? 'bg-blue-600 text-white' : 'text-gray-300 hover:text-white'
                }`}
              >
                <Files className="w-4 h-4" />
                Per medewerker
              </button>
            </div>
            <button
              onClick={() => runExport(selectedVisible)}
              className="btn-primary flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={selectedVisible.length === 0}
            >
              <Download className="w-5 h-5" />
              <span>Exporteer geselecteerde</span>
            </button>
            <button
              onClick={() => runExport(filtered)}
              className="btn-secondary flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={filtered.length === 0}
            >
              <Download className="w-5 h-5" />
              <span>Exporteer alle gefilterde</span>
            </button>
          </div>
        </div>

        {missingCodes.length > 0 && (
          <div className="flex items-start gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-200">
            <AlertTriangle className="w-5 h-5 flex-shrink-0 text-amber-400" />
            <p>
              Geen Syntess medewerkercode bekend voor: <span className="font-medium">{missingCodes.join(', ')}</span>.
              In de export komt bij deze medewerkers de naam te staan in plaats van een code.
            </p>
          </div>
        )}
      </div>

      <div className="card p-6">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-700">
                <th className="text-left py-3 px-4">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={e => toggleMany(filtered.map(w => w.id), e.target.checked)}
                    className="w-4 h-4"
                  />
                </th>
                <th className="text-left py-3 px-4 text-gray-400 font-medium">Medewerker</th>
                <th className="text-left py-3 px-4 text-gray-400 font-medium">Code</th>
                <th className="text-left py-3 px-4 text-gray-400 font-medium">Week</th>
                <th className="text-left py-3 px-4 text-gray-400 font-medium">Jaar</th>
                <th className="text-left py-3 px-4 text-gray-400 font-medium">Status</th>
                <th className="text-left py-3 px-4 text-gray-400 font-medium">Regels</th>
                <th className="text-left py-3 px-4 text-gray-400 font-medium">Actie</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-gray-400">Laden...</td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-gray-400">Geen weekstaten gevonden</td>
                </tr>
              ) : (
                groups.map(group => {
                  const ids = group.items.map(w => w.id);
                  const groupSelected = ids.every(id => selected.has(id));
                  return (
                    <React.Fragment key={group.key}>
                      {group.label && (
                        <tr className="bg-gray-800/60 border-b border-gray-700">
                          <td className="py-2 px-4">
                            <input
                              type="checkbox"
                              checked={groupSelected}
                              onChange={e => toggleMany(ids, e.target.checked)}
                              className="w-4 h-4"
                              title="Selecteer hele week"
                            />
                          </td>
                          <td colSpan={7} className="py-2 px-4 text-sm font-medium text-blue-300">
                            {group.label}
                            <span className="ml-2 text-gray-400 font-normal">
                              {group.items.length} weekstaten - {group.items.reduce((s, w) => s + countRows(w), 0)} regels
                            </span>
                          </td>
                        </tr>
                      )}
                      {group.items.map(weekstaat => {
                        const code = getSyntessEmployeeCode(weekstaat.user.username);
                        return (
                          <tr key={weekstaat.id} className="border-b border-gray-800 hover:bg-gray-800/50 transition-colors">
                            <td className="py-3 px-4">
                              <input
                                type="checkbox"
                                checked={selected.has(weekstaat.id)}
                                onChange={e => toggleMany([weekstaat.id], e.target.checked)}
                                className="w-4 h-4"
                              />
                            </td>
                            <td className="py-3 px-4 text-white">{weekstaat.user.username}</td>
                            <td className="py-3 px-4">
                              {code ? (
                                <span className="font-mono text-sm text-gray-200">{code}</span>
                              ) : (
                                <span className="px-2 py-0.5 rounded text-xs bg-amber-500/15 text-amber-300">Geen code</span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-white">Week {weekstaat.week_number}</td>
                            <td className="py-3 px-4 text-white">{weekstaat.year}</td>
                            <td className="py-3 px-4">
                              <span className={`px-2 py-1 rounded text-xs ${getStatusColor(weekstaat.status)}`}>
                                {getStatusLabel(weekstaat.status)}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-white">{countRows(weekstaat)}</td>
                            <td className="py-3 px-4">
                              <button
                                onClick={() => {
                                  exportWeekstaatToSyntess(toExportData(weekstaat));
                                  toast.success('Weekstaat geëxporteerd naar Excel');
                                }}
                                className="btn-secondary text-sm py-1 px-3 flex items-center space-x-1"
                              >
                                <Download className="w-4 h-4" />
                                <span>Exporteer</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
