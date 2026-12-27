import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Upload, Download, CheckCircle2, AlertTriangle, Library, BookCopy, Users, History, RefreshCw, ScrollText,
} from '../components/icons';
import { api } from '../api/client';
import Head from '../components/Head';
import Msg, { fromError } from '../components/Msg';
import Status from '../components/Status';
import { Empty, Modal, Section, Stat, Tabs } from '../components/ui';
import { fmtDateTime } from '../utils/format';

const DATASETS = {
  TITLES: {
    label: 'Đầu sách',
    icon: Library,
    headers: ['titleId', 'isbn', 'title', 'authors', 'publisher', 'publishYear', 'docType', 'active'],
    columns: [
      ['titleId', 'Mã sách'],
      ['title', 'Tên sách'],
      ['authors', 'Tác giả'],
      ['publishYear', 'Năm'],
      ['docType', 'Loại'],
    ],
    templateName: 'mau_dau_sach.csv',
    validName: 'dau_sach_hop_le.csv',
    errorName: 'dau_sach_co_loi.csv',
    validCsv: [
      'titleId,isbn,title,authors,publisher,publishYear,docType,active',
      'T14,978-604-1482,"Học máy ứng dụng","Nguyễn Hải Đăng","NXB Đại học",2024,REFERENCE,true',
      'T15,978-604-1520,"Phát triển ứng dụng Web hiện đại","Trần Ngọc Minh","NXB Đại học",2025,TEXTBOOK,true',
      'T16,978-604-1568,"Lập trình thiết bị di động","Phạm Hoàng Long","NXB Đại học",2024,REFERENCE,true',
    ].join('\n'),
    errorCsv: [
      'titleId,isbn,title,authors,publisher,publishYear,docType,active',
      'T14,978-604-1482,"Học máy ứng dụng","Nguyễn Hải Đăng","NXB Đại học",2024,REFERENCE,true',
      'T01,978-604-1001,"Trùng mã hiện có","Nguyễn Văn Hùng","NXB Đại học",2019,TEXTBOOK,true',
      'T15,978-604-1520,"","Trần Ngọc Minh","NXB Đại học",2025,TEXTBOOK,true',
      'T16,978-604-1568,"Lập trình di động","Phạm Hoàng Long","NXB Đại học",20999,UNKNOWN,true',
      'T14,978-604-1489,"Trùng mã trong tệp","Lê Thu Hà","NXB Đại học",2023,REFERENCE,true',
    ].join('\n'),
  },
  COPIES: {
    label: 'Bản sách',
    icon: BookCopy,
    headers: ['barcode', 'titleId', 'locationId', 'usageMode', 'status'],
    columns: [
      ['barcode', 'Mã bản'],
      ['titleId', 'Đầu sách'],
      ['locationId', 'Vị trí'],
      ['usageMode', 'Chế độ'],
      ['status', 'Trạng thái'],
    ],
    templateName: 'mau_ban_sach.csv',
    validName: 'ban_sach_hop_le.csv',
    errorName: 'ban_sach_co_loi.csv',
    validCsv: [
      'barcode,titleId,locationId,usageMode,status',
      'BS0103,T01,L1,BORROWABLE,AVAILABLE',
      'BS0603,T06,L2,BORROWABLE,AVAILABLE',
      'BS1303,T13,L3,BORROWABLE,AVAILABLE',
    ].join('\n'),
    errorCsv: [
      'barcode,titleId,locationId,usageMode,status',
      'BS0103,T01,L1,BORROWABLE,AVAILABLE',
      'BS0101,T01,L1,BORROWABLE,AVAILABLE',
      'BS9901,T99,L99,BORROWABLE,AVAILABLE',
      'BS0604,T06,L2,INVALID_MODE,BORROWED',
      'BS0103,T01,L1,BORROWABLE,AVAILABLE',
    ].join('\n'),
  },
  READERS: {
    label: 'Độc giả',
    icon: Users,
    headers: ['readerCode', 'fullName', 'email', 'readerGroup', 'cardStatus', 'cardExpiry'],
    columns: [
      ['readerCode', 'Mã thẻ'],
      ['fullName', 'Họ tên'],
      ['email', 'Email'],
      ['readerGroup', 'Nhóm'],
      ['cardExpiry', 'Hết hạn'],
    ],
    templateName: 'mau_doc_gia.csv',
    validName: 'doc_gia_hop_le.csv',
    errorName: 'doc_gia_co_loi.csv',
    validCsv: [
      'readerCode,fullName,email,readerGroup,cardStatus,cardExpiry',
      'SV006,"Ngô Gia Bảo",sv006@example.edu.vn,STUDENT,ACTIVE,2027-12-31',
      'SV007,"Phan Ngọc Mai",sv007@example.edu.vn,STUDENT,ACTIVE,2027-12-31',
      'GV002,"Trần Quốc Khánh",gv002@example.edu.vn,LECTURER,ACTIVE,2028-06-30',
    ].join('\n'),
    errorCsv: [
      'readerCode,fullName,email,readerGroup,cardStatus,cardExpiry',
      'SV006,"Ngô Gia Bảo",sv006@example.edu.vn,STUDENT,ACTIVE,2027-12-31',
      'SV001,"Trùng mã hiện có",sv001@example.edu.vn,STUDENT,ACTIVE,2027-12-31',
      'SV008,"",email-khong-hop-le,STUDENT,ACTIVE,2027-02-30',
      'GV002,"Trần Quốc Khánh",gv002@example.edu.vn,VISITOR,ACTIVE,2028-06-30',
      'SV006,"Trùng mã trong tệp",sv006b@example.edu.vn,STUDENT,ACTIVE,2027-12-31',
    ].join('\n'),
  },
};

function downloadCsv(fileName, content) {
  const blob = new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}

function csvEscape(v) {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export default function ImportPage() {
  const [dataset, setDataset] = useState('TITLES');
  const [fileName, setFileName] = useState('');
  const [csvText, setCsvText] = useState('');
  const [showEditor, setShowEditor] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [report, setReport] = useState(null);
  const [rowFilter, setRowFilter] = useState('all');
  const [skipInvalid, setSkipInvalid] = useState(false);
  const [askConfirm, setAskConfirm] = useState(false);
  const [logs, setLogs] = useState([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const fileRef = useRef(null);

  const meta = DATASETS[dataset];

  const loadLogs = () => {
    api('/api/admin/import/logs').then((d) => setLogs(Array.isArray(d) ? d : [])).catch(() => {});
  };
  useEffect(() => { loadLogs(); }, []);

  const switchDataset = (next) => {
    setDataset(next);
    setFileName('');
    setCsvText('');
    setReport(null);
    setRowFilter('all');
    setSkipInvalid(false);
    setMsg(null);
  };

  const runValidate = async (ds = dataset, name = fileName, text = csvText) => {
    if (!String(text || '').trim()) {
      setMsg({ ok: false, message: 'Vui lòng chọn tệp CSV hoặc dùng tệp mẫu để chạy kiểm tra.' });
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const res = await api('/api/admin/import/validate', {
        method: 'POST',
        body: { dataset: ds, fileName: name || `${ds.toLowerCase()}.csv`, csvText: text },
      });
      setReport(res);
      setSkipInvalid(false);
      setRowFilter('all');
    } catch (e) {
      setMsg(fromError(e));
    } finally {
      setBusy(false);
    }
  };

  const handleFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      setFileName(file.name);
      setCsvText(text);
      runValidate(dataset, file.name, text);
    };
    reader.onerror = () => setMsg({ ok: false, message: 'Không thể đọc tệp đã chọn.' });
    reader.readAsText(file, 'utf-8');
  };

  const loadPreset = (isValid) => {
    const name = isValid ? meta.validName : meta.errorName;
    const text = isValid ? meta.validCsv : meta.errorCsv;
    setFileName(name);
    setCsvText(text);
    runValidate(dataset, name, text);
  };

  const downloadErrors = () => {
    if (!report) return;
    const badRows = report.rows.filter((r) => !r.ok);
    const header = [...meta.headers, 'lineNumber', 'error_reason'].join(',');
    const lines = badRows.map((r) => [
      ...meta.headers.map((h) => csvEscape(r.raw[h])),
      r.lineNumber,
      csvEscape(r.errors.map((e) => `[K${e.checkId}] ${e.message}`).join('; ')),
    ].join(','));
    downloadCsv(`bao_cao_loi_${report.fileName}`, [header, ...lines].join('\n'));
  };

  const commitImport = async () => {
    setAskConfirm(false);
    if (!report || busy) return;
    setBusy(true);
    try {
      const res = await api('/api/admin/import/commit', {
        method: 'POST',
        body: { dataset, fileName: report.fileName, csvText, skipInvalid },
      });
      setMsg({ ok: true, message: res.message, importedDataset: dataset });
      setReport(null);
      setCsvText('');
      setFileName('');
      setShowEditor(false);
      loadLogs();
    } catch (e) {
      setMsg(fromError(e));
    } finally {
      setBusy(false);
    }
  };

  const shownRows = report
    ? report.rows.filter((r) => (rowFilter === 'all' ? true : rowFilter === 'valid' ? r.ok : !r.ok))
    : [];

  const canCommit = report && report.checks[0]?.passed && report.validCount > 0 && (report.errorCount === 0 || skipInvalid);

  return (
    <>
      <Head
        title="Kiểm tra và nhập dữ liệu cũ"
        lead="Nạp danh mục đầu sách, bản sách hoặc độc giả từ tệp CSV (xuất từ Excel hoặc tệp cũ) qua 6 bước kiểm tra chất lượng trước khi ghi vào hệ thống."
        actions={
          <button
            type="button"
            className="btn"
            onClick={() => downloadCsv(meta.templateName, meta.validCsv)}
          >
            <Download className="h-4 w-4" />
            Tải tệp mẫu (.csv)
          </button>
        }
      />

      <Tabs
        ariaLabel="Loại dữ liệu cần nhập"
        value={dataset}
        onChange={switchDataset}
        tabs={Object.entries(DATASETS).map(([k, v]) => ({ value: k, label: v.label, icon: v.icon }))}
      />

      <Msg
        m={msg}
        onClose={() => setMsg(null)}
        action={msg?.ok && (
          <div className="flex flex-wrap gap-2">
            <Link to="/tai-khoan" className="btn btn-sm">Xem nhật ký kiểm toán</Link>
            {msg.importedDataset === 'TITLES' && <Link to="/" className="btn btn-sm">Xem danh mục tra cứu</Link>}
          </div>
        )}
      />

      <div className="card p-5 sm:p-6">
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
          className={`flex flex-col items-center justify-center rounded-[4px] border border-dashed px-5 py-7 text-center transition ${
            dragOver ? 'border-brand bg-brand-mist/60' : 'border-ink/25 bg-canvas/55'
          }`}
        >
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-[3px] border border-ink/15 bg-surface text-brand">
            <Upload className="h-5 w-5" />
          </div>
          <div className="font-display text-[19px] font-semibold text-ink">
            {fileName ? `Đang chọn tệp: ${fileName}` : `Kéo thả tệp CSV ${meta.label.toLowerCase()} vào đây`}
          </div>
          <p className="mt-1 text-[13px] text-ink-secondary">
            Cột bắt buộc: <span className="font-mono text-[12px] text-ink">{meta.headers.join(', ')}</span>
          </p>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.txt,text/csv"
            className="sr-only"
            onChange={(e) => {
              handleFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button type="button" className="btn-pri" onClick={() => fileRef.current?.click()} disabled={busy}>
              <Upload className="h-4 w-4" />
              Chọn tệp CSV
            </button>
            <button type="button" className="btn" onClick={() => loadPreset(true)} disabled={busy}>
              <CheckCircle2 className="h-4 w-4 text-ok" />
              Nạp tệp mẫu hợp lệ (3 dòng)
            </button>
            <button type="button" className="btn" onClick={() => loadPreset(false)} disabled={busy}>
              <AlertTriangle className="h-4 w-4 text-danger" />
              Nạp tệp mẫu có lỗi (5 dòng)
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            className="btn-ghost btn-sm text-brand"
            onClick={() => setShowEditor((v) => !v)}
          >
            <ScrollText className="h-3.5 w-3.5" />
            {showEditor ? 'Ẩn khung chỉnh sửa CSV' : 'Chỉnh sửa nội dung CSV trực tiếp'}
          </button>
          {csvText && (
            <button type="button" className="btn btn-sm" onClick={() => runValidate()} disabled={busy}>
              <RefreshCw className="h-3.5 w-3.5" />
              {busy ? 'Đang kiểm tra...' : 'Kiểm tra lại 6 tiêu chí'}
            </button>
          )}
        </div>

        {showEditor && (
          <div className="mt-3 space-y-2">
            <label htmlFor="csv-editor">Nội dung CSV (có thể sửa dòng lỗi rồi bấm Kiểm tra lại)</label>
            <textarea
              id="csv-editor"
              rows={7}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              className="input min-h-[150px] font-mono text-[12.5px] leading-relaxed"
              placeholder={meta.validCsv}
            />
          </div>
        )}
      </div>

      {report && (
        <div className="fade-in mt-6 space-y-6">
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3">
            <Stat icon={ScrollText} value={report.totalRows} label="Tổng dòng đọc được" />
            <Stat icon={CheckCircle2} value={report.validCount} label="Dòng hợp lệ" tone="ok" />
            <Stat icon={AlertTriangle} value={report.errorCount} label="Dòng cần xử lý" warn={report.errorCount > 0} />
          </div>

          <Section title="Kết quả 6 kiểm tra chất lượng dữ liệu" icon={CheckCircle2} className="mt-2">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {report.checks.map((chk) => (
                <div
                  key={chk.id}
                  className={`rounded-[4px] border p-4 ${
                    chk.passed ? 'border-ok-border bg-ok-bg/55' : 'border-danger-border bg-danger-bg/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {chk.passed
                        ? <CheckCircle2 className="h-4 w-4 flex-none text-ok" />
                        : <AlertTriangle className="h-4 w-4 flex-none text-danger" />}
                      <span className="font-mono text-[11px] font-semibold text-ink-secondary">Kiểm tra {chk.id}</span>
                    </div>
                    <Status s={chk.passed ? 'OK' : 'BAD'}>
                      {chk.passed ? 'Đạt' : `${chk.failCount} lỗi`}
                    </Status>
                  </div>
                  <div className="mt-2 text-[14px] font-semibold text-ink">{chk.name}</div>
                  <div className="mt-1 text-[12.5px] text-ink-secondary">{chk.detail}</div>
                </div>
              ))}
            </div>
          </Section>

          <Section
            title="Xem trước dữ liệu nhập"
            icon={meta.icon}
            count={shownRows.length}
            action={
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Lọc dòng kiểm tra">
                {[
                  ['all', `Tất cả (${report.totalRows})`],
                  ['valid', `Hợp lệ (${report.validCount})`],
                  ['error', `Có lỗi (${report.errorCount})`],
                ].map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={rowFilter === k}
                    onClick={() => setRowFilter(k)}
                    className={`min-h-[34px] rounded-[2px] border px-3 font-sans text-[12.5px] font-semibold cursor-pointer ${
                      rowFilter === k ? 'border-brand bg-brand text-white' : 'border-ink/20 bg-surface text-ink-secondary hover:text-ink'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            }
          >
            {shownRows.length ? (
              <div className="table-wrap scroll-cue">
                <table className="w-full min-w-[700px] [&_th]:px-3 [&_td]:px-3">
                  <thead>
                    <tr>
                      <th>Dòng</th>
                      {meta.columns.map(([k, lbl]) => <th key={k}>{lbl}</th>)}
                      <th>Kết quả</th>
                      <th>Chi tiết lỗi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shownRows.map((r) => (
                      <tr key={r.lineNumber} className={r.ok ? '' : 'bg-danger-bg/30'}>
                        <td className="font-mono text-[12px] text-ink-muted tabular">{r.lineNumber}</td>
                        {meta.columns.map(([k]) => (
                          <td key={k} className={k === meta.columns[0][0] ? 'font-mono text-[12.5px] font-semibold text-ink' : 'text-[13px] text-ink-secondary'}>
                            {r.raw[k] || '-'}
                          </td>
                        ))}
                        <td className="whitespace-nowrap">
                          <Status s={r.ok ? 'OK' : 'BAD'}>{r.ok ? 'Đạt' : 'Lỗi'}</Status>
                        </td>
                        <td className="text-[12.5px] text-danger">
                          {r.ok ? (
                            <span className="text-ink-muted">Hợp lệ</span>
                          ) : (
                            <ul className="space-y-0.5">
                              {r.errors.map((err, i) => (
                                <li key={i}>[K{err.checkId}] {err.message}</li>
                              ))}
                            </ul>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty icon={ScrollText} title="Không có dòng nào khớp bộ lọc" />
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-ink/15 bg-surface px-4 py-3.5 shadow-card">
              <div className="flex flex-wrap items-center gap-3">
                {report.errorCount > 0 && (
                  <>
                    <label className="mb-0 inline-flex items-center gap-2 text-[13px] font-medium text-ink cursor-pointer">
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-[#1E3A5F]"
                        checked={skipInvalid}
                        onChange={(e) => setSkipInvalid(e.target.checked)}
                      />
                      Bỏ qua {report.errorCount} dòng lỗi, chỉ nạp {report.validCount} dòng hợp lệ
                    </label>
                    <button type="button" className="btn btn-sm" onClick={downloadErrors}>
                      <Download className="h-3.5 w-3.5" />
                      Tải báo cáo lỗi (.csv)
                    </button>
                  </>
                )}
                {report.errorCount === 0 && (
                  <span className="text-[13px] font-medium text-ok">
                    Cả 6 kiểm tra đều đạt. Sẵn sàng nạp {report.validCount} dòng vào hệ thống.
                  </span>
                )}
              </div>

              <button
                type="button"
                className="btn-pri"
                disabled={!canCommit || busy}
                onClick={() => setAskConfirm(true)}
              >
                <Upload className="h-4 w-4" />
                {busy ? 'Đang nạp...' : `Nạp dữ liệu vào hệ thống (${report.validCount} dòng)`}
              </button>
            </div>
          </Section>
        </div>
      )}

      <Section title="Lịch sử nhập dữ liệu" icon={History} count={logs.length}>
        {logs.length ? (
          <div className="table-wrap scroll-cue">
            <table className="w-full min-w-[640px] [&_th]:px-3 [&_td]:px-3">
              <thead>
                <tr>
                  <th>Thời điểm</th>
                  <th>Loại dữ liệu</th>
                  <th>Tên tệp</th>
                  <th className="text-right">Đã nạp</th>
                  <th className="text-right">Bỏ qua</th>
                  <th>Người thực hiện</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l.importId}>
                    <td className="whitespace-nowrap font-mono text-[12px] text-ink-secondary tabular">{fmtDateTime(l.occurredAt)}</td>
                    <td><span className="tag">{DATASETS[l.dataset]?.label || l.dataset}</span></td>
                    <td className="font-mono text-[12.5px] text-ink">{l.fileName}</td>
                    <td className="text-right font-mono font-semibold text-ok tabular">{l.importedCount}</td>
                    <td className="text-right font-mono text-ink-secondary tabular">{l.skippedCount}</td>
                    <td className="text-ink-secondary">{l.performedByName || l.performedBy}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty
            icon={History}
            title="Chưa có đợt nhập dữ liệu nào"
            hint="Các lượt kiểm tra và nạp dữ liệu thành công sẽ được lưu tại đây kèm nhật ký kiểm toán."
          />
        )}
      </Section>

      {askConfirm && report && (
        <Modal
          title="Xác nhận nạp dữ liệu"
          onClose={() => setAskConfirm(false)}
          footer={
            <>
              <button type="button" className="btn" onClick={() => setAskConfirm(false)}>Hủy</button>
              <button type="button" className="btn-pri" onClick={commitImport}>
                Xác nhận nạp {report.validCount} dòng
              </button>
            </>
          }
        >
          <p className="text-[14px] text-ink">
            Hệ thống sẽ ghi <b>{report.validCount} dòng hợp lệ</b> từ tệp <span className="code">{report.fileName}</span> vào danh mục <b>{meta.label}</b>
            {report.errorCount > 0 ? ` và bỏ qua ${report.errorCount} dòng chưa đạt kiểm tra` : ''}.
          </p>
          <p className="mt-2 text-[13px] text-ink-secondary">
            Thao tác này sẽ được ghi vào lịch sử nhập dữ liệu và nhật ký kiểm toán của Quản trị hệ thống.
          </p>
        </Modal>
      )}
    </>
  );
}
