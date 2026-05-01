import { useState, useCallback } from 'react';
import Header      from './components/Header.jsx';
import SearchBar   from './components/SearchBar.jsx';
import FilterBar   from './components/FilterBar.jsx';
import StatusBar   from './components/StatusBar.jsx';
import ResultsList from './components/ResultsList.jsx';
import SidePanel   from './components/SidePanel.jsx';
import { buildCitation, searchDirect } from './lib/research.js';

// Build /api/search URL — points to Vercel function in prod, proxy in dev
function apiUrl(path, params) {
  const url = new URL(path, window.location.origin);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, v);
    }
  }
  return url.toString();
}

export default function App() {
  const [results,        setResults]        = useState(null);   // null = no search yet
  const [facets,         setFacets]         = useState({});
  const [query,          setQuery]          = useState('');
  const [total,          setTotal]          = useState(0);
  const [loading,        setLoading]        = useState(false);
  const [statusMsg,      setStatusMsg]      = useState('');
  const [fallback,       setFallback]       = useState(false);
  const [domainFilter,   setDomainFilter]   = useState('');
  const [studyTypeFilter,setStudyTypeFilter]= useState('');
  const [yearMin,        setYearMin]        = useState('');
  const [yearMax,        setYearMax]        = useState('');
  const [qualityFilter,  setQualityFilter]  = useState('');
  const [page,           setPage]           = useState(1);
  const PER_PAGE = 20;

  const handleSearch = useCallback(async (q, options = {}) => {
    const isNewQuery = options.newQuery !== false;
    const currentPage = isNewQuery ? 1 : (options.page || page);

    if (isNewQuery) {
      setResults(null);
      setFacets({});
      setFallback(false);
      setPage(1);
    }

    setLoading(true);
    setQuery(q);
    setStatusMsg('Searching…');

    try {
      const params = {
        q,
        domain:          domainFilter,
        study_type:      studyTypeFilter,
        year_min:        yearMin,
        year_max:        yearMax,
        journal_quality: qualityFilter,
        page:            currentPage,
        per_page:        PER_PAGE,
      };

      const res = await fetch(apiUrl('/api/search', params), {
        signal: AbortSignal.timeout(45_000),
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || `API ${res.status}`);
      }

      const data = await res.json();
      setResults(data.results || []);
      setFacets(data.facets || {});
      setTotal(data.total || 0);
      setFallback(!!data.fallback);
      setPage(currentPage);
      setStatusMsg(
        data.fallback
          ? `Direct search — ${data.total || 0} results (Elasticsearch unavailable)`
          : `${data.total || 0} results found`
      );

    } catch (err) {
      const isOffline = err.message?.includes('offline') || err.message?.includes('Failed to fetch') || err.name === 'TimeoutError';
      setStatusMsg(isOffline ? 'API server offline — run: node server.js' : `Search error: ${err.message}`);
      // Fallback to direct PubMed search so something always shows
      try {
        const fallbackRefs = await searchDirect(q, 20);
        setResults(fallbackRefs);
        setTotal(fallbackRefs.length);
        setFallback(true);
        setFacets({});
        setStatusMsg(`Direct PubMed results (${fallbackRefs.length}) — start backend for full search`);
      } catch (fbErr) {
        setStatusMsg('Search failed. Check your connection.');
        setResults([]);
      }
    } finally {
      setLoading(false);
    }
  }, [domainFilter, studyTypeFilter, yearMin, yearMax, qualityFilter, page]);

  function resetFilters() {
    setDomainFilter('');
    setStudyTypeFilter('');
    setYearMin('');
    setYearMax('');
    setQualityFilter('');
  }

  function applyFilter(key, value) {
    switch (key) {
      case 'domain':          setDomainFilter(value);    break;
      case 'study_type':      setStudyTypeFilter(value); break;
      case 'year_min':        setYearMin(value);         break;
      case 'year_max':        setYearMax(value);         break;
      case 'journal_quality': setQualityFilter(value);   break;
    }
  }

  function handleExport() {
    if (!results) return;
    const lines = [
      'DR HAFIZ RESEARCH ENGINE — UNIFIED PROFESSIONAL VERSION',
      `Query: ${query}`,
      `Date: ${new Date().toISOString().split('T')[0]}`,
      `Total: ${total} | Exported: ${results.length}`,
      '',
      ...results.map(r => [
        `Title: ${r.title}`,
        `Citation: ${buildCitation(r)}`,
        `DOI: ${r.doi ? 'https://doi.org/' + r.doi : '—'}`,
        `PMID: ${r.pmid || '—'}`,
        `Journal: ${r.journal || '—'}`,
        `Year: ${r.year || '—'}`,
        `Domain: ${r.domain}`,
        `Study Type: ${r.study_type}`,
        `Evidence Level: ${r._level || r.level || '—'}`,
        `Score: ${r.score || 0}`,
        `Journal Quality: ${r.journal_quality || 'Low'}`,
        `Citations: ${r.citations || 0}`,
        `Match Type: ${r.match_type || '—'}`,
        `Source: ${Array.isArray(r.source) ? r.source.join(', ') : r.source}`,
        `Link: ${r.link || '—'}`,
        r.abstract ? `Abstract: ${r.abstract.slice(0, 600)}` : '',
        '',
      ].filter(Boolean).join('\n')),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `references_${query.replace(/\s+/g, '_').slice(0, 40)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="app">
      <Header />

      <div className="app-body">
        <main className="app-main-col">
          <SearchBar onSearch={q => handleSearch(q, { newQuery: true })} loading={loading} />
          <StatusBar message={statusMsg} visible={loading} />

          {results !== null && (
            <FilterBar
              domainFilter={domainFilter}
              studyTypeFilter={studyTypeFilter}
              yearMin={yearMin}
              yearMax={yearMax}
              qualityFilter={qualityFilter}
              facets={facets}
              onFilter={applyFilter}
              onReset={resetFilters}
              onApply={() => handleSearch(query, { newQuery: false, page: 1 })}
            />
          )}

          <ResultsList
            refs={results}
            query={query}
            total={total}
            page={page}
            perPage={PER_PAGE}
            fallback={fallback}
            onExport={handleExport}
            onPageChange={p => handleSearch(query, { newQuery: false, page: p })}
          />
        </main>

        <SidePanel />
      </div>

      <footer className="app-footer">
        <div className="footer-main">
          Dr Hafiz Research Engine &mdash; v2.0 &nbsp;|&nbsp; PubMed · CrossRef · OpenAlex · Semantic Scholar
        </div>
        <div className="footer-disclaimer">
          For research use only — not for standalone clinical or medical decisions
        </div>
        <div className="footer-credit">
          Designed by Dr. Mahmoud Mostafa &mdash; Developed with Dr.Ahmed Abdel Latif
        </div>
      </footer>
    </div>
  );
}
