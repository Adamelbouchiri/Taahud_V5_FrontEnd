import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { RefreshCw, Download, Loader2 } from 'lucide-react';
import { admin } from '../../services';
import { useTranslation } from '../../i18n/LanguageContext';
import { formatNumber } from '../../utils/money';
import {
  PageHeader,
  Card,
  FilterBar,
  FilterSelect,
  FilterText,
  DataTable,
  Pagination,
  Badge,
} from '../../components/admin/AdminUI';

/* ============================================================
 *  AdminUsersPage — list view at /admin/users.
 *
 *  Search box (server-side, debounced), account-type and
 *  suspension filters, paginated results, click-through to
 *  detail page.
 *
 *  No bulk actions in V5 — each user action happens on the
 *  detail screen so the admin sees the surrounding context.
 * ============================================================ */

const ACCOUNT_TYPES = ['individual', 'entrepreneur', 'engineering', 'developer', 'supplier', 'broker'];

// The BE builds PDFs in memory and 422s above this many rows
// (ADMIN_USERS_EXPORT_CHANGES_v1.2.md). We block it up front instead.
const PDF_MAX_ROWS = 500;

export default function AdminUsersPage() {
  const navigate = useNavigate();
  const { t, lang } = useTranslation();
  const [search, setSearch] = useState('');
  const [accountType, setAccountType] = useState('');
  const [suspended, setSuspended] = useState('');
  const [role, setRole] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ rows: [], meta: null });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);
  const [format, setFormat] = useState('csv');
  const [limit, setLimit] = useState('');

  // Rows the file would hold: the list total, capped by the optional limit.
  const total = data.meta?.total;
  const limitNum = Number(limit) > 0 ? Math.floor(Number(limit)) : null;
  const exportRows = total == null ? null : limitNum ? Math.min(limitNum, total) : total;
  const pdfTooBig = format === 'pdf' && exportRows != null && exportRows > PDF_MAX_ROWS;

  // Export = "what I'm looking at now": the current filters go to the
  // BE as-is. Role isn't an export filter, so it's left out (the hint
  // under the button says so when a role is selected).
  const handleExport = async () => {
    if (pdfTooBig || exporting) return;
    setExporting(true);
    setError('');
    try {
      const blob = await admin.users.export({
        search: search || undefined,
        account_type: accountType || undefined,
        suspended: suspended === '' ? undefined : suspended,
        registered_from: from || undefined,
        registered_to: to || undefined,
        sort,
        limit: limitNum || undefined,
        format,
      });
      const d = new Date();
      const p = (n) => String(n).padStart(2, '0');
      const name = `users-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}.${format}`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setError(err.message || t('admin.users.exportError'));
    } finally {
      setExporting(false);
    }
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await admin.users.list({
        search: search || undefined,
        account_type: accountType || undefined,
        suspended: suspended === '' ? undefined : suspended,
        role: role || undefined,
        registered_from: from || undefined,
        registered_to: to || undefined,
        sort,
        per_page: 25,
        page,
      });
      setData({ rows: res.data, meta: res.meta });
    } catch (err) {
      setError(err.message || t('admin.common.loadError'));
      setData({ rows: [], meta: null });
    } finally {
      setLoading(false);
    }
  }, [search, accountType, suspended, role, from, to, sort, page, t]);

  // Debounce the search input so we don't spam the BE on every keystroke.
  useEffect(() => {
    const id = setTimeout(load, 300);
    return () => clearTimeout(id);
  }, [load]);

  // Reset to page 1 whenever a filter changes — otherwise the user
  // could end up on an out-of-range page after narrowing the result set.
  useEffect(() => {
    setPage(1);
  }, [search, accountType, suspended, role, from, to, sort]);

  const columns = useMemo(
    () => [
      {
        key: 'user',
        label: t('admin.users.columns.user'),
        render: (row) => (
          <div className="flex items-center gap-3">
            <div
              className="flex items-center justify-center font-display font-bold flex-shrink-0"
              style={{
                width: 34,
                height: 34,
                borderRadius: '50%',
                background: row.suspended_at ? 'var(--accent-danger)' : '#2c2f7c',
                color: 'white',
                fontSize: 13,
              }}
            >
              {(row.name || '·').trim().charAt(0)}
            </div>
            <div className="min-w-0">
              <div
                className="font-semibold truncate"
                style={{ fontSize: 13.5, color: 'var(--text-ink)' }}
              >
                {row.name || '—'}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                {row.identifier ? (
                  <code
                    dir="ltr"
                    style={{
                      fontFamily:
                        'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
                      letterSpacing: '0.03em',
                    }}
                  >
                    {row.identifier}
                  </code>
                ) : (
                  `ID #${row.id}`
                )}
              </div>
            </div>
          </div>
        ),
      },
      {
        key: 'contact',
        label: t('admin.users.columns.contact'),
        render: (row) => (
          <div className="flex flex-col min-w-0">
            <span className="truncate" style={{ fontSize: 13 }}>
              {row.email || '—'}
            </span>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              {/* LTR isolate so «+966…» keeps its + on the left in Arabic. */}
              {row.phone ? <bdi dir="ltr">{row.phone}</bdi> : '—'}
            </span>
          </div>
        ),
      },
      {
        key: 'account_type',
        label: t('admin.users.columns.accountType'),
        render: (row) =>
          row.account_type ? (
            <Badge tone="primary">{t(`accountType.${row.account_type}`)}</Badge>
          ) : (
            '—'
          ),
      },
      {
        key: 'status',
        label: t('admin.users.columns.status'),
        render: (row) => (
          <div className="flex flex-col gap-1">
            <Badge tone={row.suspended_at ? 'danger' : 'success'}>
              {row.suspended_at
                ? t('admin.users.status.suspended')
                : t('admin.users.status.active')}
            </Badge>
            {!row.is_phone_verified && (
              <Badge tone="warning">{t('admin.users.status.unverified')}</Badge>
            )}
          </div>
        ),
      },
      {
        key: 'roles',
        label: t('admin.users.columns.roles'),
        render: (row) => {
          const roles = Array.isArray(row.roles) ? row.roles : [];
          if (!roles.length) return <span style={{ color: 'var(--text-muted)' }}>—</span>;
          return (
            <div className="flex flex-wrap gap-1">
              {roles.map((r) => (
                <Badge
                  key={r}
                  tone={r === 'super-admin' ? 'warning' : 'primary'}
                >
                  {t(`admin.roles.roleNames.${r}`) || r}
                </Badge>
              ))}
            </div>
          );
        },
      },
    ],
    [t]
  );

  return (
    <div className="px-5 lg:px-8 py-7 max-w-7xl mx-auto">
      <PageHeader
        eyebrow={t('admin.users.eyebrow')}
        title={t('admin.users.title')}
        subtitle={t('admin.users.subtitle')}
        actions={
          <div className="flex flex-col items-end gap-1">
            <div className="flex flex-wrap items-center justify-end gap-2">
              {/* CSV / PDF switch */}
              <div
                role="radiogroup"
                aria-label={t('admin.users.exportFormat')}
                className="inline-flex"
                style={{
                  border: '1px solid var(--border-default)',
                  borderRadius: 999,
                  padding: 3,
                  background: 'var(--bg-canvas)',
                }}
              >
                {['csv', 'pdf'].map((f) => {
                  const on = format === f;
                  return (
                    <button
                      key={f}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setFormat(f)}
                      disabled={exporting}
                      style={{
                        padding: '6px 14px',
                        borderRadius: 999,
                        fontSize: 12.5,
                        fontWeight: 700,
                        border: 0,
                        cursor: 'pointer',
                        background: on ? '#2c2f7c' : 'transparent',
                        color: on ? 'white' : 'var(--text-muted)',
                      }}
                    >
                      {f.toUpperCase()}
                    </button>
                  );
                })}
              </div>
              <input
                type="number"
                min={1}
                max={10000}
                inputMode="numeric"
                value={limit}
                onChange={(e) => setLimit(e.target.value)}
                placeholder={t('admin.users.exportLimit')}
                aria-label={t('admin.users.exportLimit')}
                disabled={exporting}
                style={{
                  width: 120,
                  padding: '9px 12px',
                  borderRadius: 10,
                  border: '1px solid var(--border-default)',
                  background: 'var(--bg-canvas)',
                  color: 'var(--text-ink)',
                  fontSize: 13,
                }}
              />
              <button
                type="button"
                className="btn-secondary"
                style={{ width: 'auto', padding: '10px 16px' }}
                onClick={handleExport}
                disabled={exporting || pdfTooBig}
                aria-busy={exporting}
                title={t('admin.users.exportHint')}
              >
                {exporting ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Download size={14} />
                )}
                {exporting
                  ? format === 'pdf'
                    ? t('admin.users.exportingPdf')
                    : t('admin.users.exporting')
                  : t('admin.users.export')}
              </button>
              <button
                type="button"
                className="btn-secondary"
                style={{ width: 'auto', padding: '10px 16px' }}
                onClick={load}
                disabled={loading}
              >
                <RefreshCw size={14} />
                {t('admin.common.refresh')}
              </button>
            </div>
            {pdfTooBig && (
              <div style={{ fontSize: 11.5, color: 'var(--accent-danger)' }}>
                {t('admin.users.exportPdfTooBig', {
                  count: formatNumber(exportRows, lang, 0, { latin: true }),
                  max: formatNumber(PDF_MAX_ROWS, lang, 0, { latin: true }),
                })}
              </div>
            )}
            {role && (
              <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                {t('admin.users.exportRoleNote')}
              </div>
            )}
          </div>
        }
      />

      <FilterBar
        title={t('admin.common.filtersTitle')}
        activeCount={
          (search ? 1 : 0) +
          (accountType ? 1 : 0) +
          (suspended ? 1 : 0) +
          (role ? 1 : 0) +
          (from ? 1 : 0) +
          (to ? 1 : 0) +
          (sort !== 'newest' ? 1 : 0)
        }
        onReset={() => {
          setSearch('');
          setAccountType('');
          setSuspended('');
          setRole('');
          setFrom('');
          setTo('');
          setSort('newest');
        }}
        resetLabel={t('admin.common.reset')}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder={t('admin.common.searchPlaceholder')}
      >
        <FilterSelect
          label={t('admin.users.filters.accountType')}
          value={accountType}
          onChange={setAccountType}
          options={[
            { value: '', label: t('admin.common.anyAccountType') },
            ...ACCOUNT_TYPES.map((tp) => ({
              value: tp,
              label: t(`accountType.${tp}`),
            })),
          ]}
        />
        <FilterSelect
          label={t('admin.users.columns.status')}
          value={suspended}
          onChange={setSuspended}
          options={[
            { value: '', label: t('admin.users.filters.suspendedAll') },
            { value: '0', label: t('admin.users.filters.suspendedActive') },
            { value: '1', label: t('admin.users.filters.suspendedSuspended') },
          ]}
        />
        <FilterSelect
          label={t('admin.users.filters.role')}
          value={role}
          onChange={setRole}
          options={[
            { value: '', label: t('admin.users.filters.roleAny') },
            { value: 'admin', label: t('admin.users.filters.roleAdmin') },
            {
              value: 'super-admin',
              label: t('admin.users.filters.roleSuperAdmin'),
            },
            { value: 'none', label: t('admin.users.filters.roleNone') },
          ]}
        />
        {/* Both dates are inclusive on the BE — `to` covers the whole day. */}
        <FilterText
          label={t('admin.users.filters.registeredFrom')}
          value={from}
          onChange={setFrom}
          type="date"
          minWidth={170}
        />
        <FilterText
          label={t('admin.users.filters.registeredTo')}
          value={to}
          onChange={setTo}
          type="date"
          minWidth={170}
        />
        <FilterSelect
          label={t('admin.users.filters.sort')}
          value={sort}
          onChange={setSort}
          options={[
            { value: 'newest', label: t('admin.users.filters.sortNewest') },
            { value: 'oldest', label: t('admin.users.filters.sortOldest') },
          ]}
        />
      </FilterBar>

      <div className="mt-4">
        <Card padded={false}>
          {error && (
            <div
              className="p-4"
              style={{
                background: 'rgba(185,28,28,0.06)',
                borderBottom: '1px solid rgba(185,28,28,0.18)',
                color: 'var(--accent-danger)',
                fontSize: 13,
              }}
            >
              {error}
            </div>
          )}
          <DataTable
            columns={columns}
            rows={data.rows}
            rowKey={(row) => row.id}
            loading={loading}
            emptyTitle={t('admin.users.empty')}
            onRowClick={(row) => navigate(`/admin/users/${row.id}`)}
          />
          <Pagination
            meta={data.meta}
            onPage={(p) => setPage(p)}
            t={t}
          />
        </Card>
      </div>
    </div>
  );
}
