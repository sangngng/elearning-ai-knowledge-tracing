'use client';

// Màn hình quản lý lớp: tài liệu buổi học, sửa/xóa buổi, nhập danh sách lớp,
// chi tiết chuyên cần từng sinh viên, và bảng điểm (giảng viên + sinh viên).

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icon';
import { Avatar, Progress } from './ui';
import { Frame } from './Modals';
import { api, dayName, fmtDate, hm, openMaterial, pct } from '../lib/api';

const ATT = {
  present: { label: 'Có mặt', tone: 'badge-ok' },
  late: { label: 'Đi trễ', tone: 'badge-warn' },
  absent: { label: 'Vắng', tone: 'badge-bad' },
  excused: { label: 'Có phép', tone: 'badge-info' },
  upcoming: { label: 'Chưa diễn ra', tone: '' },
};
const CATEGORY = { quiz: 'Quiz', midterm: 'Giữa kỳ', final: 'Cuối kỳ', other: 'Khác' };
const EMAIL_RE = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;

const num = (v) => (v === null || v === undefined || v === '' ? null : Number(v));
const fmtScore = (v) => (v === null || v === undefined ? '—' : String(Number(Number(v).toFixed(2))));
const fmtDuration = (ms) => {
  if (!ms) return '—';
  const s = Math.round(ms / 1000);
  return s >= 60 ? `${Math.floor(s / 60)} phút ${s % 60} giây` : `${s} giây`;
};
const fmtDateTime = (iso) => (iso ? new Date(iso).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
const rateTone = (r) => (r === null ? '' : r >= 80 ? 'ok' : r >= 60 ? 'warn' : 'bad');

function InlineError({ text }) {
  if (!text) return null;
  return <div className="callout bad" role="alert"><Icon name="alert" size={16} /> <span>{text}</span></div>;
}

/* ============================================================ MATERIALS */
/** Danh sách tài liệu của một buổi. Mở file qua API có token; giảng viên được tải lên và xóa. */
export function SessionMaterials({ app, session, isLecturer, onChanged }) {
  const fileRef = useRef(null);
  const [busy, setBusy] = useState(null); // 'upload' | material id
  const [error, setError] = useState('');

  const open = async (m) => {
    try {
      if (/^https?:\/\//i.test(m.fileUrl)) window.open(m.fileUrl, '_blank', 'noopener');
      else await openMaterial(m.fileUrl, m.title);
    } catch (err) {
      app.toast(`Không mở được tài liệu: ${err.message}`, 'bad');
    }
  };

  const upload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!/\.(pdf|pptx)$/i.test(file.name)) { setError('Chỉ nhận tệp PDF hoặc PPTX.'); return; }
    if (file.size > 25 * 1024 * 1024) { setError('Tệp vượt quá 25 MB.'); return; }
    setBusy('upload'); setError('');
    try {
      await api.uploadMaterial(session.id, file);
      app.toast(`Đã tải lên "${file.name}" cho Buổi ${session.session_number}`, 'ok');
      await onChanged();
    } catch (err) {
      setError(err.message);
    } finally { setBusy(null); }
  };

  const remove = async (m) => {
    if (!window.confirm(`Xóa tài liệu "${m.title}" khỏi Buổi ${session.session_number}? Tệp sẽ bị xóa khỏi máy chủ.`)) return;
    setBusy(m.id); setError('');
    try {
      await api.deleteMaterial(m.id);
      app.toast('Đã xóa tài liệu', 'ok');
      await onChanged();
    } catch (err) {
      setError(err.message);
    } finally { setBusy(null); }
  };

  return (
    <div style={{ display: 'grid', gap: 8, alignContent: 'start' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span className="eyebrow">Tài liệu buổi học</span>
        {isLecturer && (
          <>
            <input ref={fileRef} type="file" accept=".pdf,.pptx" hidden onChange={upload} />
            <button className="btn btn-sm btn-soft" disabled={busy === 'upload'} onClick={() => fileRef.current?.click()}>
              <Icon name="upload" size={14} /> {busy === 'upload' ? 'Đang tải lên…' : 'Tải lên PDF/PPTX'}
            </button>
          </>
        )}
      </div>
      <InlineError text={error} />
      {session.materials.length === 0 ? (
        <p className="muted" style={{ fontSize: 13 }}>Chưa có tài liệu cho buổi này.</p>
      ) : (
        session.materials.map((m) => (
          <div className="mat-row" key={m.id}>
            <Icon name="file" size={18} style={{ color: 'var(--bad)', flex: 'none' }} />
            <button className="mat-title" onClick={() => open(m)} title={m.title}>{m.title}</button>
            <button className="btn btn-sm btn-ghost" onClick={() => open(m)} aria-label={`Mở ${m.title}`}><Icon name="download" size={15} /></button>
            {isLecturer && (
              <button className="btn btn-sm btn-ghost" disabled={busy === m.id} onClick={() => remove(m)} aria-label={`Xóa ${m.title}`}><Icon name="trash" size={15} /></button>
            )}
          </div>
        ))
      )}
    </div>
  );
}

/* ======================================================== SESSION FORM */
const toInputDate = (v) => String(v || '').slice(0, 10);

/** Tạo mới (session = null) hoặc sửa một buổi học. */
export function SessionFormModal({ app, cls, session, sessions, onClose, onSaved }) {
  const used = new Set(sessions.filter((s) => s.id !== session?.id).map((s) => s.session_number));
  const firstFree = Array.from({ length: 15 }, (_, i) => i + 1).find((n) => !used.has(n)) ?? 1;
  const [form, setForm] = useState({
    sessionNumber: session?.session_number ?? firstFree,
    title: session?.title ?? '',
    sessionDate: toInputDate(session?.session_date) || new Date().toISOString().slice(0, 10),
    startTime: hm(session?.start_time) || '07:00',
    endTime: hm(session?.end_time) || '09:50',
    room: session?.room ?? cls.default_room ?? '',
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async (e) => {
    e.preventDefault();
    const n = Number(form.sessionNumber);
    if (!Number.isInteger(n) || n < 1 || n > 15) return setError('Số buổi phải từ 1 đến 15.');
    if (used.has(n)) return setError(`Buổi ${n} đã tồn tại trong lớp này.`);
    if (!form.title.trim()) return setError('Nhập tên buổi học.');
    if (form.endTime <= form.startTime) return setError('Giờ kết thúc phải sau giờ bắt đầu.');
    const body = { sessionNumber: n, title: form.title.trim(), sessionDate: form.sessionDate, startTime: form.startTime, endTime: form.endTime, room: form.room.trim() || null };
    setBusy(true); setError('');
    try {
      if (session) await api.updateSession(session.id, body);
      else await api.createSession(cls.class_id, body);
      app.toast(session ? `Đã cập nhật Buổi ${n}` : `Đã thêm Buổi ${n}`, 'ok');
      await app.refreshSchedule?.();
      await onSaved();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally { setBusy(false); }
  };

  return (
    <Frame
      title={session ? `Sửa Buổi ${session.session_number}` : 'Thêm buổi học'}
      subtitle={`Lớp ${cls.class_code} • mỗi lớp có tối đa 15 buổi`}
      onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Hủy</button><button className="btn btn-primary" form="session-form" disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu'}</button></>}
    >
      <form id="session-form" onSubmit={save} style={{ display: 'grid', gap: 14 }}>
        <InlineError text={error} />
        <div className="form-grid">
          <div className="field"><label htmlFor="sf-n">Buổi số</label><input id="sf-n" className="input" type="number" min="1" max="15" value={form.sessionNumber} onChange={set('sessionNumber')} /></div>
          <div className="field"><label htmlFor="sf-d">Ngày học</label><input id="sf-d" className="input" type="date" value={form.sessionDate} onChange={set('sessionDate')} required /></div>
          <div className="field span-2"><label htmlFor="sf-t">Tên buổi học</label><input id="sf-t" className="input" maxLength={200} value={form.title} onChange={set('title')} placeholder="Ví dụ: Heaps and Priority Queues" required /></div>
          <div className="field"><label htmlFor="sf-s">Bắt đầu</label><input id="sf-s" className="input" type="time" value={form.startTime} onChange={set('startTime')} required /></div>
          <div className="field"><label htmlFor="sf-e">Kết thúc</label><input id="sf-e" className="input" type="time" value={form.endTime} onChange={set('endTime')} required /></div>
          <div className="field span-2"><label htmlFor="sf-r">Phòng</label><input id="sf-r" className="input" maxLength={50} value={form.room} onChange={set('room')} placeholder={cls.default_room || 'Để trống để dùng phòng mặc định của lớp'} /></div>
        </div>
      </form>
    </Frame>
  );
}

/** Nút sửa / xóa của một buổi (chỉ giảng viên). */
export function SessionAdminActions({ app, cls, session, sessions, reload }) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const remove = async () => {
    if (!window.confirm(`Xóa Buổi ${session.session_number}: ${session.title}? Tài liệu và quiz của buổi này cũng bị xóa.`)) return;
    setBusy(true);
    try {
      await api.deleteSession(session.id);
      app.toast(`Đã xóa Buổi ${session.session_number}`, 'ok');
      await app.refreshSchedule?.();
      await reload();
    } catch (err) {
      app.toast(err.status === 409 ? 'Không xóa được: buổi này đã có dữ liệu điểm danh.' : err.message, 'bad');
    } finally { setBusy(false); }
  };
  return (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      <button className="btn btn-sm" onClick={() => setEditing(true)}><Icon name="edit" size={14} /> Sửa buổi</button>
      <button className="btn btn-sm btn-danger" disabled={busy} onClick={remove}><Icon name="trash" size={14} /> Xóa buổi</button>
      {editing && <SessionFormModal app={app} cls={cls} session={session} sessions={sessions} onClose={() => setEditing(false)} onSaved={reload} />}
    </div>
  );
}

/* ========================================================= CLASS LIST */
/** Nhập danh sách lớp từ email (dán từ Excel/CSV, mỗi dòng hoặc phân tách bởi dấu phẩy). */
export function ImportClassListModal({ app, cls, onClose, onDone }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const parsed = useMemo(() => {
    const tokens = text.split(/[\s,;]+/).map((t) => t.trim().toLowerCase()).filter(Boolean).filter((t) => t !== 'email');
    const unique = [...new Set(tokens)];
    return { valid: unique.filter((t) => EMAIL_RE.test(t)), invalid: unique.filter((t) => !EMAIL_RE.test(t)) };
  }, [text]);

  const readFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) setText(await file.text());
  };

  const submit = async () => {
    if (!parsed.valid.length) return setError('Chưa có email hợp lệ nào.');
    if (parsed.valid.length > 500) return setError('Mỗi lần nhập tối đa 500 email.');
    setBusy(true); setError('');
    try {
      const r = await api.importClassList(cls.class_id, parsed.valid);
      setResult(r);
      app.toast(`Đã thêm ${r.added} sinh viên vào lớp ${cls.class_code}`, 'ok');
      await onDone();
    } catch (err) {
      setError(err.message);
    } finally { setBusy(false); }
  };

  return (
    <Frame
      wide title={`Nhập danh sách lớp ${cls.class_code}`}
      subtitle="Dán cột email từ Excel hoặc chọn tệp CSV. Tài khoản phải có sẵn trong hệ thống."
      onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Đóng</button><button className="btn btn-primary" onClick={submit} disabled={busy || !parsed.valid.length}>{busy ? 'Đang nhập…' : `Nhập ${parsed.valid.length} email`}</button></>}
    >
      <div style={{ display: 'grid', gap: 12 }}>
        <InlineError text={error} />
        <textarea className="input" value={text} onChange={(e) => { setText(e.target.value); setResult(null); }} placeholder={'email\nsv1@hcmut.edu.vn\nsv2@hcmut.edu.vn'} aria-label="Danh sách email" />
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <label className="btn btn-sm"><Icon name="folder" size={14} /> Chọn tệp CSV<input type="file" accept=".csv,.txt" hidden onChange={readFile} /></label>
          <span className="muted" style={{ fontSize: 13 }}>{parsed.valid.length} email hợp lệ{parsed.invalid.length ? ` • ${parsed.invalid.length} dòng bỏ qua` : ''}</span>
        </div>
        {parsed.invalid.length > 0 && <p className="muted" style={{ fontSize: 12.5 }}>Bỏ qua: {parsed.invalid.slice(0, 8).join(', ')}{parsed.invalid.length > 8 ? '…' : ''}</p>}
        {result && (
          <div className="callout info">
            <span>
              Đã thêm <b>{result.added}</b> • đã có trong lớp <b>{result.alreadyEnrolled}</b>
              {result.notFound.length > 0 && <> • không tìm thấy tài khoản <b>{result.notFound.length}</b>: {result.notFound.slice(0, 6).join(', ')}{result.notFound.length > 6 ? '…' : ''}</>}
            </span>
          </div>
        )}
      </div>
    </Frame>
  );
}

/* ================================================== STUDENT ATTENDANCE */
export function StudentAttendanceModal({ cls, student, onClose }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api.studentAttendance(cls.class_id, student.userId).then(setData).catch((err) => setError(err.message));
  }, [cls.class_id, student.userId]);
  const s = data?.summary;
  const missed = data?.sessions.filter((x) => x.completed && x.status === 'absent') ?? [];

  return (
    <Frame wide title={student.name} subtitle={`${student.email} • Lớp ${cls.class_code}`} onClose={onClose}>
      <InlineError text={error} />
      {!data && !error && <p className="muted">Đang tải…</p>}
      {data && (
        <div style={{ display: 'grid', gap: 16 }}>
          <div className="mini-stats">
            <div><b>{s.presentCount}</b><span>Có mặt</span></div>
            <div><b>{s.lateCount}</b><span>Đi trễ</span></div>
            <div><b>{s.absentCount}</b><span>Vắng</span></div>
            <div><b>{s.excusedCount}</b><span>Có phép</span></div>
            <div><b>{pct(s.attendanceRatePercent)}</b><span>Chuyên cần / {s.completedSessions} buổi</span></div>
          </div>
          {missed.length > 0 && (
            <div className="callout bad"><span>Vắng không phép {missed.length} buổi: {missed.map((m) => `Buổi ${m.session_number} (${fmtDate(m.session_date)})`).join(', ')}</span></div>
          )}
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th>Buổi</th><th>Ngày</th><th>Giờ học</th><th>Trạng thái</th><th>Giờ điểm danh</th><th>Cách</th><th>Ghi chú</th></tr></thead>
              <tbody>
                {data.sessions.map((r) => {
                  const st = ATT[r.status] || ATT.upcoming;
                  return (
                    <tr key={r.session_id}>
                      <td><b>{r.session_number}</b> <span className="muted">{r.title}</span></td>
                      <td>{dayName(r.session_date)} {fmtDate(r.session_date)}</td>
                      <td>{hm(r.start_time)}-{hm(r.end_time)}</td>
                      <td>{st.tone ? <span className={`badge ${st.tone}`}>{st.label}</span> : <span className="muted">{r.completed ? 'Chưa ghi nhận' : st.label}</span>}</td>
                      <td>{r.checkin_time ? new Date(r.checkin_time).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '—'}</td>
                      <td>{r.method === 'pin' ? 'Mã PIN' : r.method === 'manual' ? 'Thủ công' : r.method || '—'}</td>
                      <td className="muted">{r.note || ''}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Frame>
  );
}

/* =============================================================== GRADES */
export function GradesTab({ app, cls, isLecturer }) {
  return isLecturer ? <LecturerGrades app={app} cls={cls} /> : <MyGrades cls={cls} />;
}

function MyGrades({ cls }) {
  const [row, setRow] = useState(undefined);
  const [error, setError] = useState('');
  useEffect(() => {
    api.myGrades().then(({ grades }) => setRow(grades.find((g) => g.class_id === cls.class_id) || null)).catch((err) => setError(err.message));
  }, [cls.class_id]);
  if (error) return <InlineError text={error} />;
  if (row === undefined) return <p className="muted">Đang tải bảng điểm…</p>;
  const comps = row?.component_grades ?? [];
  const quizzes = row?.quiz_submissions ?? [];
  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <div className="card card-pad">
        <div className="card-head">
          <div><h3 className="card-title">Điểm thành phần</h3><p className="card-sub">Điểm tổng hợp tính theo trọng số của các cột đã có điểm</p></div>
          <span className="badge badge-brand" style={{ height: 30, fontSize: 14 }}>Tổng hợp: {pct(row?.component_grade_percent)}</span>
        </div>
        {comps.length === 0 ? <p className="muted">Giảng viên chưa nhập điểm thành phần.</p> : (
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th>Cột điểm</th><th>Loại</th><th>Trọng số</th><th>Điểm</th></tr></thead>
              <tbody>
                {comps.map((g) => (
                  <tr key={g.componentId}><td><b>{g.componentName}</b></td><td>{CATEGORY[g.category] || g.category}</td><td>{fmtScore(g.weightPercent)}%</td><td><b>{fmtScore(g.score)}</b><span className="muted">/{fmtScore(g.maxScore)}</span></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <QuizSubmissionsCard rows={quizzes.map((q) => ({ id: q.submissionId, quiz_title: q.quizTitle, score: q.score, max_score: q.maxScore, score_percent: q.scorePercent, duration_ms: q.durationMs, submitted_at: q.submittedAt }))} />
    </div>
  );
}

function QuizSubmissionsCard({ rows, withStudent }) {
  return (
    <div className="card card-pad">
      <div className="card-head"><div><h3 className="card-title">Kết quả quiz</h3><p className="card-sub">Mỗi lần nộp bài được chấm trên máy chủ và lưu lại</p></div></div>
      {rows.length === 0 ? <p className="muted">Chưa có bài quiz nào được nộp.</p> : (
        <div className="table-wrap">
          <table className="tbl">
            <thead><tr>{withStudent && <th>Sinh viên</th>}<th>Quiz</th><th>Điểm</th><th>Tỉ lệ</th><th>Thời gian làm</th><th>Nộp lúc</th></tr></thead>
            <tbody>
              {rows.map((q) => {
                const p = num(q.score_percent);
                return (
                  <tr key={q.id}>
                    {withStudent && <td><b>{q.student_name}</b></td>}
                    <td>{q.quiz_title}</td>
                    <td><b>{fmtScore(q.score)}</b><span className="muted">/{fmtScore(q.max_score)}</span></td>
                    <td><div className="rate"><Progress value={p ?? 0} tone={rateTone(p)} /><b>{pct(p)}</b></div></td>
                    <td>{fmtDuration(q.duration_ms)}</td>
                    <td>{fmtDateTime(q.submitted_at)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function LecturerGrades({ app, cls }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);
  const [importing, setImporting] = useState(false);
  const [draft, setDraft] = useState({}); // `${componentId}:${userId}` -> text
  const [saving, setSaving] = useState(null);

  const load = useCallback(async () => {
    try { setData(await api.classGrades(cls.class_id)); setError(''); } catch (err) { setError(err.message); }
  }, [cls.class_id]);
  useEffect(() => { load(); }, [load]);

  if (error) return <div style={{ display: 'grid', gap: 12 }}><InlineError text={error} /><button className="btn btn-sm" onClick={load} style={{ justifySelf: 'start' }}>Thử lại</button></div>;
  if (!data) return <p className="muted">Đang tải bảng điểm…</p>;

  const weightSum = data.components.reduce((a, c) => a + Number(c.weight_percent), 0);
  const cellOf = (student, componentId) => student.grades.find((g) => g.componentId === componentId);

  const commit = async (component, student) => {
    const key = `${component.id}:${student.user_id}`;
    const text = draft[key];
    if (text === undefined) return;
    const current = cellOf(student, component.id);
    if (text.trim() === '' || (current && Number(text) === Number(current.score))) { setDraft(({ [key]: _, ...rest }) => rest); return; }
    const score = Number(text.replace(',', '.'));
    if (!Number.isFinite(score) || score < 0 || score > Number(component.max_score)) {
      app.toast(`Điểm "${component.name}" phải từ 0 đến ${fmtScore(component.max_score)}`, 'bad');
      return;
    }
    setSaving(key);
    try {
      await api.setGrade(component.id, student.user_id, score);
      setDraft(({ [key]: _, ...rest }) => rest);
      await load();
    } catch (err) {
      app.toast(err.message, 'bad');
    } finally { setSaving(null); }
  };

  const exportCsv = () => {
    const header = ['email', 'name', ...data.components.map((c) => c.name), 'weighted_percent'];
    const lines = data.students.map((s) => [s.email, s.name, ...data.components.map((c) => cellOf(s, c.id)?.score ?? ''), s.weighted_grade_percent ?? '']);
    const csv = [header, ...lines].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' }));
    const a = document.createElement('a'); a.href = url; a.download = `bang-diem-${cls.class_code}.csv`; a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <div className="card card-pad">
        <div className="card-head" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h3 className="card-title">Bảng điểm lớp {cls.class_code}</h3>
            <p className="card-sub">{data.students.length} sinh viên • {data.components.length} cột điểm • tổng trọng số {fmtScore(weightSum)}%</p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-sm" onClick={exportCsv} disabled={!data.students.length}><Icon name="download" size={14} /> Xuất CSV</button>
            <button className="btn btn-sm" onClick={() => setImporting(true)} disabled={!data.components.length}><Icon name="folder" size={14} /> Nhập điểm CSV</button>
            <button className="btn btn-sm btn-primary" onClick={() => setAdding(true)}><Icon name="grades" size={14} /> Thêm cột điểm</button>
          </div>
        </div>
        {data.components.length > 0 && Math.abs(weightSum - 100) > 0.001 && (
          <div className="callout info" style={{ marginBottom: 12 }}><span>Tổng trọng số hiện là {fmtScore(weightSum)}%, chưa đủ 100%. Điểm tổng hợp đang được chuẩn hóa theo các cột đã có điểm.</span></div>
        )}
        {data.components.length === 0 ? (
          <div className="empty"><i><Icon name="grades" size={28} /></i><b>Chưa có cột điểm</b><span>Thêm cột Quiz, Giữa kỳ, Cuối kỳ… rồi nhập điểm trực tiếp hoặc từ CSV.</span></div>
        ) : (
          <div className="table-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Sinh viên</th>
                  {data.components.map((c) => <th key={c.id} style={{ textAlign: 'right' }}>{c.name}<br /><span className="muted" style={{ fontWeight: 500 }}>{CATEGORY[c.category]} • {fmtScore(c.weight_percent)}% • /{fmtScore(c.max_score)}</span></th>)}
                  <th style={{ textAlign: 'right' }}>Tổng hợp</th>
                </tr>
              </thead>
              <tbody>
                {data.students.map((s) => (
                  <tr key={s.user_id}>
                    <td><div className="person"><Avatar name={s.name} size="sm" /><div><b>{s.name}</b><span>{s.email}</span></div></div></td>
                    {data.components.map((c) => {
                      const key = `${c.id}:${s.user_id}`;
                      const cell = cellOf(s, c.id);
                      const value = draft[key] ?? (cell ? fmtScore(cell.score) : '');
                      return (
                        <td key={c.id} style={{ textAlign: 'right' }}>
                          <input
                            className="input grade-input" inputMode="decimal" value={value} disabled={saving === key}
                            aria-label={`${c.name} của ${s.name}`} placeholder="—"
                            onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.value }))}
                            onBlur={() => commit(c, s)}
                            onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); if (e.key === 'Escape') setDraft(({ [key]: _, ...rest }) => rest); }}
                          />
                        </td>
                      );
                    })}
                    <td style={{ textAlign: 'right' }}><b>{pct(s.weighted_grade_percent)}</b></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <QuizSubmissionsCard rows={data.quizSubmissions} withStudent />

      {adding && <GradeComponentModal app={app} cls={cls} weightSum={weightSum} onClose={() => setAdding(false)} onSaved={load} />}
      {importing && <ImportGradesModal app={app} cls={cls} components={data.components} onClose={() => setImporting(false)} onDone={load} />}
    </div>
  );
}

function GradeComponentModal({ app, cls, weightSum, onClose, onSaved }) {
  const [form, setForm] = useState({ name: '', category: 'midterm', weightPercent: String(Math.max(0, 100 - weightSum)), maxScore: '10' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const save = async (e) => {
    e.preventDefault();
    const weightPercent = Number(form.weightPercent);
    const maxScore = Number(form.maxScore);
    if (!form.name.trim()) return setError('Nhập tên cột điểm.');
    if (!Number.isFinite(weightPercent) || weightPercent < 0 || weightPercent > 100) return setError('Trọng số phải từ 0 đến 100.');
    if (weightSum + weightPercent > 100.001) return setError(`Tổng trọng số sẽ vượt 100% (hiện có ${fmtScore(weightSum)}%).`);
    if (!Number.isFinite(maxScore) || maxScore <= 0) return setError('Thang điểm phải lớn hơn 0.');
    setBusy(true); setError('');
    try {
      await api.createGradeComponent(cls.class_id, { name: form.name.trim(), category: form.category, weightPercent, maxScore });
      app.toast(`Đã thêm cột "${form.name.trim()}"`, 'ok');
      await onSaved();
      onClose();
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  return (
    <Frame title="Thêm cột điểm" subtitle={`Lớp ${cls.class_code} • còn ${fmtScore(Math.max(0, 100 - weightSum))}% trọng số`} onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Hủy</button><button className="btn btn-primary" form="gc-form" disabled={busy}>{busy ? 'Đang lưu…' : 'Thêm'}</button></>}>
      <form id="gc-form" onSubmit={save} style={{ display: 'grid', gap: 14 }}>
        <InlineError text={error} />
        <div className="form-grid">
          <div className="field span-2"><label htmlFor="gc-n">Tên cột</label><input id="gc-n" className="input" maxLength={100} value={form.name} onChange={set('name')} placeholder="Ví dụ: Kiểm tra giữa kỳ" required /></div>
          <div className="field"><label htmlFor="gc-c">Loại</label>
            <select id="gc-c" className="input" value={form.category} onChange={set('category')}>
              {Object.entries(CATEGORY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div className="field"><label htmlFor="gc-w">Trọng số (%)</label><input id="gc-w" className="input" type="number" min="0" max="100" step="0.5" value={form.weightPercent} onChange={set('weightPercent')} /></div>
          <div className="field"><label htmlFor="gc-m">Thang điểm</label><input id="gc-m" className="input" type="number" min="0.5" step="0.5" value={form.maxScore} onChange={set('maxScore')} /></div>
        </div>
      </form>
    </Frame>
  );
}

function ImportGradesModal({ app, cls, components, onClose, onDone }) {
  const sample = `email,component,score\nb.nguyen@hcmut.edu.vn,${components[0]?.name ?? 'Kiểm tra giữa kỳ'},8.5`;
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const readFile = async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) setText(await f.text()); };
  const submit = async () => {
    const body = text.replace(/^﻿/, '').trim();
    if (!/^email\s*,\s*component\s*,\s*score/i.test(body)) return setError('Dòng đầu phải là: email,component,score');
    setBusy(true); setError('');
    try {
      const r = await api.importGrades(cls.class_id, body);
      app.toast(`Đã nhập ${r.imported} điểm`, 'ok');
      await onDone();
      onClose();
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  return (
    <Frame wide title="Nhập điểm từ CSV" subtitle={`Cột component phải trùng tên cột điểm: ${components.map((c) => c.name).join(', ')}`} onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Hủy</button><button className="btn btn-primary" onClick={submit} disabled={busy || !text.trim()}>{busy ? 'Đang nhập…' : 'Nhập điểm'}</button></>}>
      <div style={{ display: 'grid', gap: 12 }}>
        <InlineError text={error} />
        <textarea className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder={sample} aria-label="Nội dung CSV" />
        <div style={{ display: 'flex', gap: 10 }}>
          <label className="btn btn-sm"><Icon name="folder" size={14} /> Chọn tệp CSV<input type="file" accept=".csv,.txt" hidden onChange={readFile} /></label>
          <button className="btn btn-sm btn-ghost" onClick={() => setText(sample)}>Dùng mẫu</button>
        </div>
      </div>
    </Frame>
  );
}

/* ====================================================== STUDENT DASHBOARD */
/** Khối thống kê đầu trang Bảng điều khiển của sinh viên (API /api/students/dashboard). */
export function StudentDashboardPanel({ app }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(() => {
    api.studentDashboard().then((d) => { setData(d); setError(''); }).catch((err) => setError(err.message));
  }, []);
  useEffect(() => { load(); }, [load]);

  if (error) return <div className="callout bad" style={{ marginBottom: 16 }}><span>{error}</span><button className="btn btn-sm" style={{ marginLeft: 'auto' }} onClick={load}>Thử lại</button></div>;
  if (!data) return <p className="muted" style={{ margin: '20px 0' }}>Đang tải thống kê…</p>;

  const t = data.classes.reduce((a, c) => ({
    done: a.done + c.completed_sessions, present: a.present + c.present_count + c.late_count,
    absent: a.absent + c.absent_count, excused: a.excused + c.excused_count,
  }), { done: 0, present: 0, absent: 0, excused: 0 });
  const base = t.done - t.excused;
  const rate = base > 0 ? Math.round((t.present / base) * 1000) / 10 : null;
  const quizAvg = (() => {
    const v = data.classes.map((c) => num(c.quiz_average_percent)).filter((x) => x !== null);
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
  })();
  const cards = [
    { icon: 'book', tone: 'tone-brand', label: 'Lớp đang học', value: data.classCount, note: 'Trong học kỳ hiện tại' },
    { icon: 'check-circle', tone: 'tone-ok', label: 'Buổi đã tham gia', value: t.present, suffix: `/${base}`, note: `${t.excused} buổi có phép không tính` },
    { icon: 'alert', tone: 'tone-warn', label: 'Buổi vắng', value: t.absent, note: rate === null ? 'Chưa có buổi nào kết thúc' : `Chuyên cần ${pct(rate)}` },
    { icon: 'grades', tone: 'tone-info', label: 'Điểm quiz trung bình', value: quizAvg === null ? '—' : pct(quizAvg), note: 'Trung bình các lần nộp bài' },
  ];

  return (
    <>
      <div className="stat-grid stagger">
        {cards.map((c) => (
          <div className="card stat" key={c.label}>
            <div className="stat-top"><div className={`stat-ico ${c.tone}`}><Icon name={c.icon} size={20} /></div></div>
            <div className="stat-val">{c.value}<small>{c.suffix}</small></div>
            <div><div className="stat-lab" style={{ color: 'var(--text-2)', fontWeight: 600 }}>{c.label}</div><div className="stat-lab">{c.note}</div></div>
          </div>
        ))}
      </div>

      <section className="card card-pad" style={{ marginBottom: 20 }}>
        <div className="card-head"><div><h3 className="card-title">Kết quả theo môn</h3><p className="card-sub">Chuyên cần tính trên các buổi đã kết thúc, không tính buổi có phép</p></div></div>
        <div className="table-wrap">
          <table className="tbl">
            <thead><tr><th>Môn học</th><th>Lớp</th><th>Có mặt</th><th>Trễ</th><th>Vắng</th><th>Có phép</th><th>Chuyên cần</th><th>Quiz TB</th><th>Điểm thành phần</th><th /></tr></thead>
            <tbody>
              {data.classes.map((c) => {
                const r = num(c.attendance_rate_percent);
                return (
                  <tr key={c.class_id}>
                    <td><b>{c.course_title}</b><br /><span className="muted" style={{ fontSize: 12 }}>GV: {c.instructor_name}</span></td>
                    <td>{c.class_code}</td>
                    <td>{c.present_count}</td><td>{c.late_count}</td><td>{c.absent_count}</td><td>{c.excused_count}</td>
                    <td><div className="rate"><Progress value={r ?? 0} tone={rateTone(r)} /><b>{pct(r)}</b></div></td>
                    <td>{pct(c.quiz_average_percent)}</td>
                    <td>{pct(c.component_grade_percent)}</td>
                    <td><button className="btn btn-sm btn-soft" onClick={() => app.openCourse(c.class_id, 'grades')}>Bảng điểm</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

