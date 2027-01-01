'use client';

import { useState, useEffect, useCallback } from 'react';
import { Eye, Download, FileSpreadsheet, FileText, FileCode } from 'lucide-react';
import { apiService } from '@/services/apiService';
import {
  PageHeader, DSCard, DSCardHeader, DSCardContent, DSButton, Badge, Input, Label, Select, InfoBanner, ErrorBanner, TableSkeleton, useToast,
} from '@/components/ui/primitives';

interface ReportDef {
  key: string;
  title: string;
  description: string;
  columns: Array<{ key: string; label: string }>;
}

interface ExportHistoryRow {
  id: string;
  name: string;
  reportType: string;
  format: string;
  status: string;
  recordCount: number;
  fileSizeBytes: number | null;
  requestedBy: string;
  expiresAt: string | null;
  createdAt: string;
  canDownload: boolean;
}

export default function AdminReportsPage() {
  const { notify } = useToast();
  const [defs, setDefs] = useState<ReportDef[]>([]);
  const [reportType, setReportType] = useState('farmer_registrations');
  const [format, setFormat] = useState<'csv' | 'xlsx' | 'pdf'>('xlsx');
  const [selectedCols, setSelectedCols] = useState<string[]>([]);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [region, setRegion] = useState('');
  const [crop, setCrop] = useState('');
  const [status, setStatus] = useState('');

  const [preview, setPreview] = useState<{ title: string; columns: Array<{ key: string; label: string }>; totalCount: number; previewRows: Record<string, unknown>[] } | null>(null);
  const [history, setHistory] = useState<ExportHistoryRow[]>([]);
  const [previewing, setPreviewing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDefs = useCallback(async () => {
    try {
      const res = (await apiService.getReportDefinitions()) as { reports: ReportDef[] };
      setDefs(res.reports || []);
      if (res.reports?.length) {
        setReportType(res.reports[0].key);
        setSelectedCols(res.reports[0].columns.map((c) => c.key));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load report definitions.');
    }
  }, []);

  const loadHistory = useCallback(async () => {
    try {
      const res = (await apiService.getReportHistory()) as { exports: ExportHistoryRow[] };
      setHistory(res.exports || []);
    } catch {
      // non-fatal
    }
  }, []);

  useEffect(() => { loadDefs(); loadHistory(); }, [loadDefs, loadHistory]);

  const activeDef = defs.find((d) => d.key === reportType);

  const handleSelectReport = (key: string) => {
    setReportType(key);
    setPreview(null);
    const next = defs.find((d) => d.key === key);
    setSelectedCols(next ? next.columns.map((c) => c.key) : []);
  };

  const toggleCol = (colKey: string) => {
    setSelectedCols((prev) =>
      prev.includes(colKey) ? prev.filter((c) => c !== colKey) : [...prev, colKey]
    );
  };

  const filters = {
    ...(dateFrom && { dateFrom }),
    ...(dateTo && { dateTo }),
    ...(region && { region }),
    ...(crop && { crop }),
    ...(status && { status }),
  };

  const handlePreview = async () => {
    setPreviewing(true);
    setError(null);
    try {
      const res = (await apiService.previewReport({
        reportType, filters, columns: selectedCols.length ? selectedCols : undefined,
      })) as typeof preview;
      setPreview(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Preview failed.');
    } finally {
      setPreviewing(false);
    }
  };

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExport = async () => {
    setExporting(true);
    setError(null);
    try {
      const { blob, filename, recordCount } = await apiService.exportReport({
        reportType,
        format,
        filters,
        columns: selectedCols.length ? selectedCols : undefined,
      });
      triggerDownload(blob, filename);
      notify(`Exported ${recordCount} records as ${format.toUpperCase()}.`, 'success');
      loadHistory();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Export Center"
        description="Configure filters, select authorized columns, preview row counts, and download CSV, Excel (.xlsx), or PDF reports."
      />

      <InfoBanner tone="sage">
        <strong>Export Security:</strong> Exports apply server-side RBAC column restrictions, mask phone/email fields for non-super-admin roles, neutralize spreadsheet formula injection, store files privately with 24h expiry, and record every download in Audit Logs.
      </InfoBanner>

      {error && <ErrorBanner message={error} />}

      <DSCard>
        <DSCardHeader><h2 className="text-base font-bold text-[#0D2026]">Report Builder</h2></DSCardHeader>
        <DSCardContent className="space-y-5">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <Label htmlFor="rp-type">Report Type</Label>
              <Select id="rp-type" value={reportType} onChange={(e) => handleSelectReport(e.target.value)}>
                {defs.map((d) => <option key={d.key} value={d.key}>{d.title}</option>)}
              </Select>
              {activeDef && <p className="text-[11px] text-[#536B72] mt-1">{activeDef.description}</p>}
            </div>
            <div>
              <Label htmlFor="rp-format">Format</Label>
              <Select id="rp-format" value={format} onChange={(e) => setFormat(e.target.value as 'csv' | 'xlsx' | 'pdf')}>
                <option value="csv">CSV (.csv)</option>
                <option value="xlsx">Excel (.xlsx)</option>
                <option value="pdf">Printable PDF (.pdf)</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="rp-status">Status Filter</Label>
              <Input id="rp-status" value={status} onChange={(e) => setStatus(e.target.value)} placeholder="e.g. completed / active" />
            </div>
          </div>

          <div className="grid sm:grid-cols-4 gap-3">
            <div><Label htmlFor="rp-from">Date From</Label><Input id="rp-from" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} /></div>
            <div><Label htmlFor="rp-to">Date To</Label><Input id="rp-to" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} /></div>
            <div><Label htmlFor="rp-reg">Region / State</Label><Input id="rp-reg" value={region} onChange={(e) => setRegion(e.target.value)} placeholder="e.g. Maharashtra" /></div>
            <div><Label htmlFor="rp-crop">Crop</Label><Input id="rp-crop" value={crop} onChange={(e) => setCrop(e.target.value)} placeholder="e.g. Onion" /></div>
          </div>

          {activeDef && (
            <div>
              <span className="block text-xs font-semibold text-[#3B5259] mb-2">Permitted Columns (click to toggle)</span>
              <div className="flex flex-wrap gap-2">
                {activeDef.columns.map((c) => {
                  const checked = selectedCols.includes(c.key);
                  return (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => toggleCol(c.key)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer ${
                        checked ? 'bg-[#0E4D5C] text-white border-[#0E4D5C]' : 'bg-white text-[#3B5259] border-[#B7C8C5]'
                      }`}
                    >
                      {c.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-2 border-t border-[#E3ECEB]">
            <DSButton variant="outline" loading={previewing} onClick={handlePreview}>
              <Eye className="w-4 h-4" /> Preview & Count
            </DSButton>
            <DSButton loading={exporting} onClick={handleExport}>
              {format === 'xlsx' ? <FileSpreadsheet className="w-4 h-4" /> : format === 'pdf' ? <FileText className="w-4 h-4" /> : <FileCode className="w-4 h-4" />}
              Download {format.toUpperCase()}
            </DSButton>
          </div>
        </DSCardContent>
      </DSCard>

      {preview && (
        <DSCard className="overflow-hidden">
          <DSCardHeader>
            <div>
              <h2 className="text-sm font-bold text-[#0D2026]">Preview: {preview.title}</h2>
              <p className="text-xs text-[#536B72]">Showing first {preview.previewRows.length} of <strong>{preview.totalCount}</strong> matching records</p>
            </div>
            <Badge tone="sage">{preview.totalCount} total rows</Badge>
          </DSCardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#EDF3F2] text-[#3B5259]">
                <tr>{preview.columns.map((c) => <th key={c.key} className="px-3 py-2 font-semibold whitespace-nowrap">{c.label}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-[#E3ECEB]">
                {preview.previewRows.length === 0 ? (
                  <tr><td colSpan={preview.columns.length} className="p-6 text-center text-[#536B72]">No records match the applied filters.</td></tr>
                ) : preview.previewRows.map((row, idx) => (
                  <tr key={idx}>
                    {preview.columns.map((c) => <td key={c.key} className="px-3 py-2 whitespace-nowrap">{String(row[c.key] ?? '—')}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </DSCard>
      )}

      <DSCard className="overflow-hidden">
        <DSCardHeader><h2 className="text-sm font-bold text-[#0D2026]">Export History</h2></DSCardHeader>
        {history.length === 0 ? (
          <TableSkeleton rows={0} cols={5} />
        ) : null}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#EDF3F2] uppercase text-[#3B5259]">
              <tr>
                <th className="px-4 py-3">Report</th>
                <th className="px-4 py-3">Format</th>
                <th className="px-4 py-3">Records</th>
                <th className="px-4 py-3">Requested By</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Download</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3ECEB]">
              {history.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-[#536B72]">No exports generated yet.</td></tr>
              ) : history.map((h) => (
                <tr key={h.id}>
                  <td className="px-4 py-3"><p className="font-semibold">{h.name}</p><p className="text-[10px] text-[#536B72]">{new Date(h.createdAt).toLocaleString()}</p></td>
                  <td className="px-4 py-3 uppercase font-bold">{h.format}</td>
                  <td className="px-4 py-3 tabular-nums">{h.recordCount}</td>
                  <td className="px-4 py-3">{h.requestedBy}</td>
                  <td className="px-4 py-3"><Badge tone={h.status === 'ready' ? 'sage' : 'neutral'}>{h.status}</Badge></td>
                  <td className="px-4 py-3 text-right">
                    {h.canDownload ? (
                      <DSButton
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          try {
                            const { blob, filename } = await apiService.downloadStoredReport(h.id);
                            triggerDownload(blob, filename);
                          } catch (err) {
                            notify(err instanceof Error ? err.message : 'Download expired or denied.', 'error');
                          }
                        }}
                      >
                        <Download className="w-3.5 h-3.5" />
                      </DSButton>
                    ) : <span className="text-[#536B72]">Expired</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DSCard>
    </div>
  );
}
