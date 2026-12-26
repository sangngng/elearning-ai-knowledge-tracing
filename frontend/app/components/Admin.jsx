'use client';

// Màn hình quản trị (chỉ admin): người dùng và vai trò (UC26), học kỳ (UC27),
// môn học, lớp và gán giảng viên (UC28).

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Icon from './Icon';
import { Avatar } from './ui';
import { Frame } from './Modals';
import { fmtDate, roleLabel, splitCourseTitle } from '../lib/api';
import { adminApi, adminErrorMessage } from '../lib/adminApi';

const TABS = [
  { id: 'users', label: 'Người dùng', icon: 'users' },
  { id: 'semesters', label: 'Học kỳ', icon: 'calendar' },
  { id: 'courses', label: 'Môn học', icon: 'book' },
  { id: 'classes', label: 'Lớp học', icon: 'layers' },
];
const ROLES = ['student', 'instructor', 'admin'];
const ROLE_TONE = { student: 'badge-info', instructor: 'badge-brand', admin: 'badge-warn' };
const PAGE_SIZE = 20;
const EMAIL_RE = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;

/* ============================================================== SHARED */
/** Tải dữ liệu khi mở tab. Kết quả của lần gọi cũ bị bỏ qua nếu đã có lần gọi mới hơn. */
function useLoad(loader) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const latest = useRef(0);
  const load = useCallback(async () => {
    const id = ++latest.current;
    try {
      const result = await loader();
      if (id === latest.current) { setData(result); setError(''); }
    } catch (err) {
      if (id === latest.current) setError(adminErrorMessage(err));
    }
  }, [loader]);
  useEffect(() => {
    load();
    return () => { latest.current += 1; };
  }, [load]);
  return { data, error, load };
}

function LoadState({ data, error, load }) {
  if (error) {
    return (
      <div className="callout bad" role="alert" style={{ marginBottom: 16 }}>
        <span>{error}</span>
        <button className="btn btn-sm" style={{ marginLeft: 'auto' }} onClick={load}>Thử lại</button>
      </div>
    );
  }
  return data ? null : <p className="muted">Đang tải…</p>;
}

function Empty({ icon, title, children }) {
  return (
    <div className="card empty">
      <i><Icon name={icon} size={28} /></i>
      <b style={{ color: 'var(--text)', fontSize: 16 }}>{title}</b>
      <span>{children}</span>
    </div>
  );
}

/** Khung form dùng chung. onSubmit trả về chuỗi nếu dữ liệu nhập chưa hợp lệ, ngược lại gọi API. */
function FormModal({ title, subtitle, onClose, onSubmit, children }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const invalid = await onSubmit();
      if (invalid) setError(invalid);
      else onClose();
    } catch (err) {
      setError(adminErrorMessage(err));
    } finally { setBusy(false); }
  };
  return (
    <Frame
      title={title} subtitle={subtitle} onClose={onClose}
      footer={<><button className="btn" onClick={onClose}>Hủy</button><button className="btn btn-primary" form="admin-form" disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu'}</button></>}
    >
      <form id="admin-form" onSubmit={submit} noValidate style={{ display: 'grid', gap: 14 }}>
        {error && <div className="callout bad" role="alert"><Icon name="alert" size={16} /> <span>{error}</span></div>}
        <div className="form-grid">{children}</div>
      </form>
    </Frame>
  );
}

function Field({ id, label, wide, hint, children }) {
  return (
    <div className={`field ${wide ? 'span-2' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && <span className="muted" style={{ fontSize: 12 }}>{hint}</span>}
    </div>
  );
}

function InstructorSelect({ id, value, onChange, instructors }) {
  return (
    <select id={id} className="input" value={value} onChange={onChange}>
      <option value="">Chọn giảng viên</option>
      {instructors.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.email})</option>)}
    </select>
  );
}

const useForm = (initial) => {
  const [form, setForm] = useState(initial);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  return [form, set];
};

/* =============================================================== USERS */
function UserForm({ app, user, onClose, onSaved }) {
  const [form, set] = useForm({ name: user?.name ?? '', email: user?.email ?? '', role: user?.role ?? 'student', password: '' });
  const isSelf = user?.id === app.user.id;

  const save = async () => {
    const body = { name: form.name.trim(), email: form.email.trim().toLowerCase(), role: form.role };
    if (!body.name) return 'Nhập họ tên.';
    if (!EMAIL_RE.test(body.email)) return 'Email không hợp lệ.';
    if (!user && form.password.length < 8) return 'Mật khẩu phải có ít nhất 8 ký tự.';
    if (user) await adminApi.updateUser(user.id, body);
    else await adminApi.createUser({ ...body, password: form.password });
    const roleChanged = user && user.role !== body.role;
    app.toast(
      roleChanged ? `${body.name} là ${roleLabel(body.role)} từ lần đăng nhập sau`
        : user ? `Đã cập nhật ${body.name}` : `Đã tạo tài khoản ${body.email}`,
      'ok',
    );
    await onSaved();
  };

  return (
    <FormModal title={user ? 'Sửa người dùng' : 'Thêm người dùng'} subtitle={user?.email} onClose={onClose} onSubmit={save}>
      <Field id="uf-name" label="Họ tên" wide><input id="uf-name" className="input" maxLength={120} value={form.name} onChange={set('name')} /></Field>
      <Field id="uf-email" label="Email" wide><input id="uf-email" className="input" type="email" maxLength={255} value={form.email} onChange={set('email')} placeholder="ten@hcmut.edu.vn" /></Field>
      <Field id="uf-role" label="Vai trò" wide hint={isSelf ? 'Bạn không thể tự đổi vai trò của mình.' : undefined}>
        <select id="uf-role" className="input" value={form.role} onChange={set('role')} disabled={isSelf}>
          {ROLES.map((r) => <option key={r} value={r}>{roleLabel(r)}</option>)}
        </select>
      </Field>
      {!user && (
        <Field id="uf-pass" label="Mật khẩu ban đầu" wide hint="Ít nhất 8 ký tự. Gửi mật khẩu này cho người dùng.">
          <input id="uf-pass" className="input" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} />
        </Field>
      )}
    </FormModal>
  );
}

function UsersTab({ app }) {
  const [typed, setTyped] = useState('');
  const [filter, setFilter] = useState({ q: '', role: '', page: 1 });
  const [editing, setEditing] = useState(null); // 'new' | user

  useEffect(() => {
    const id = window.setTimeout(() => setFilter((f) => (f.q === typed.trim() ? f : { ...f, q: typed.trim(), page: 1 })), 300);
    return () => window.clearTimeout(id);
  }, [typed]);

  const state = useLoad(useCallback(() => adminApi.users({ ...filter, pageSize: PAGE_SIZE }), [filter]));
  const { data, load } = state;
  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;
  const goTo = (page) => setFilter((f) => ({ ...f, page }));

  return (
    <>
      <div className="toolbar">
        <div className="input-wrap">
          <span className="lead"><Icon name="search" size={17} /></span>
          <input className="input has-lead" placeholder="Tìm theo tên hoặc email…" aria-label="Tìm người dùng" value={typed} onChange={(e) => setTyped(e.target.value)} />
        </div>
        <div className="seg" role="group" aria-label="Lọc theo vai trò">
          {['', ...ROLES].map((r) => (
            <button key={r || 'all'} className={filter.role === r ? 'on' : ''} aria-pressed={filter.role === r} onClick={() => setFilter((f) => ({ ...f, role: r, page: 1 }))}>
              {r ? roleLabel(r) : 'Tất cả'}
            </button>
          ))}
        </div>
        <button className="btn btn-primary" style={{ marginLeft: 'auto' }} onClick={() => setEditing('new')}>Thêm người dùng</button>
      </div>

      <LoadState {...state} />
      {data && data.total === 0 && <Empty icon="search" title="Không tìm thấy người dùng">Thử từ khóa hoặc vai trò khác.</Empty>}
      {data && data.total > 0 && (
        <>
          <div className="table-wrap card">
            <table className="tbl">
              <thead><tr><th>Họ tên</th><th>Email</th><th>Vai trò</th><th>Lớp phụ trách</th><th>Ngày tạo</th><th><span className="sr-only">Thao tác</span></th></tr></thead>
              <tbody>
                {data.users.map((u) => (
                  <tr key={u.id}>
                    <td><div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><Avatar name={u.name} size="sm" /><b>{u.name}</b>{u.id === app.user.id && <span className="muted">(bạn)</span>}</div></td>
                    <td>{u.email}</td>
                    <td><span className={`badge ${ROLE_TONE[u.role]}`}>{roleLabel(u.role)}</span></td>
                    <td>{u.role === 'student' ? '—' : u.teaching_count}</td>
                    <td>{new Date(u.created_at).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })}</td>
                    <td style={{ textAlign: 'right' }}><button className="btn btn-sm" aria-label={`Sửa ${u.name}`} onClick={() => setEditing(u)}><Icon name="edit" size={14} /> Sửa</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 14 }}>
            <span className="muted" style={{ marginRight: 'auto' }}>{data.total} người dùng</span>
            {pages > 1 && (
              <>
                <button className="btn btn-sm" disabled={filter.page <= 1} onClick={() => goTo(filter.page - 1)}>Trang trước</button>
                <span>Trang {filter.page}/{pages}</span>
                <button className="btn btn-sm" disabled={filter.page >= pages} onClick={() => goTo(filter.page + 1)}>Trang sau</button>
              </>
            )}
          </div>
        </>
      )}
      {editing && <UserForm app={app} user={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={load} />}
    </>
  );
}

/* =========================================================== SEMESTERS */
function SemesterForm({ app, semester, onClose, onSaved }) {
  const [form, set] = useForm({
    code: semester?.code ?? '', name: semester?.name ?? '',
    startDate: semester?.start_date ?? '', endDate: semester?.end_date ?? '',
  });
  const save = async () => {
    const body = { ...form, code: form.code.trim(), name: form.name.trim() };
    if (!body.code || !body.name) return 'Nhập mã và tên học kỳ.';
    if (!body.startDate || !body.endDate) return 'Chọn ngày bắt đầu và ngày kết thúc.';
    if (body.endDate <= body.startDate) return 'Ngày kết thúc phải sau ngày bắt đầu.';
    if (semester) await adminApi.updateSemester(semester.id, body);
    else await adminApi.createSemester(body);
    app.toast(semester ? `Đã cập nhật ${body.code}` : `Đã tạo học kỳ ${body.code}`, 'ok');
    await onSaved();
  };
  return (
    <FormModal title={semester ? `Sửa học kỳ ${semester.code}` : 'Thêm học kỳ'} onClose={onClose} onSubmit={save}>
      <Field id="sm-code" label="Mã học kỳ"><input id="sm-code" className="input" maxLength={20} value={form.code} onChange={set('code')} placeholder="HK262" /></Field>
      <Field id="sm-name" label="Tên học kỳ"><input id="sm-name" className="input" maxLength={160} value={form.name} onChange={set('name')} placeholder="Semester 2, 2026-2027" /></Field>
      <Field id="sm-start" label="Ngày bắt đầu"><input id="sm-start" className="input" type="date" value={form.startDate} onChange={set('startDate')} /></Field>
      <Field id="sm-end" label="Ngày kết thúc"><input id="sm-end" className="input" type="date" value={form.endDate} onChange={set('endDate')} /></Field>
    </FormModal>
  );
}

function SemestersTab({ app }) {
  const state = useLoad(adminApi.semesters);
  const { data, load } = state;
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(null);
  const saved = () => Promise.all([load(), app.reload()]);

  const activate = async (s) => {
    setBusy(s.id);
    try {
      await adminApi.activateSemester(s.id);
      app.toast(`${s.code} là học kỳ hiện hành`, 'ok');
      await saved();
    } catch (err) {
      app.toast(adminErrorMessage(err), 'bad');
    } finally { setBusy(null); }
  };

  return (
    <>
      <div className="toolbar">
        <span className="muted">Chỉ một học kỳ là hiện hành tại một thời điểm.</span>
        <button className="btn btn-primary" style={{ marginLeft: 'auto' }} onClick={() => setEditing('new')}>Thêm học kỳ</button>
      </div>
      <LoadState {...state} />
      {data && data.semesters.length === 0 && <Empty icon="calendar" title="Chưa có học kỳ nào">Thêm học kỳ trước khi tạo lớp.</Empty>}
      {data && data.semesters.length > 0 && (
        <div className="table-wrap card">
          <table className="tbl">
            <thead><tr><th>Mã</th><th>Tên</th><th>Thời gian</th><th>Số lớp</th><th>Trạng thái</th><th><span className="sr-only">Thao tác</span></th></tr></thead>
            <tbody>
              {data.semesters.map((s) => (
                <tr key={s.id}>
                  <td><b>{s.code}</b></td>
                  <td>{s.name}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>{fmtDate(s.start_date)} - {fmtDate(s.end_date)}</td>
                  <td>{s.class_count}</td>
                  <td>{s.is_active
                    ? <span className="badge badge-ok">Hiện hành</span>
                    : <button className="btn btn-sm btn-soft" disabled={busy !== null} aria-label={`Đặt ${s.code} làm hiện hành`} onClick={() => activate(s)}>Đặt hiện hành</button>}
                  </td>
                  <td style={{ textAlign: 'right' }}><button className="btn btn-sm" aria-label={`Sửa ${s.code}`} onClick={() => setEditing(s)}><Icon name="edit" size={14} /> Sửa</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && <SemesterForm app={app} semester={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={saved} />}
    </>
  );
}

/* ============================================================= COURSES */
function CourseForm({ app, course, instructors, onClose, onSaved }) {
  const parts = splitCourseTitle(course?.title);
  const [form, set] = useForm({ code: parts.code, name: parts.name, description: course?.description ?? '', instructorId: course?.instructor_id ?? '' });
  const save = async () => {
    const code = form.code.trim().toUpperCase();
    const name = form.name.trim();
    // Khóa học cũ có thể không có mã; khóa mới thì bắt buộc.
    if ((!course || parts.code || code) && !/^[A-Z]{2}\d{4}$/.test(code)) return 'Mã môn gồm 2 chữ cái và 4 chữ số, ví dụ CO2003.';
    if (!name) return 'Nhập tên môn học.';
    if (!form.instructorId) return 'Chọn giảng viên phụ trách môn.';
    const title = code ? `${code} ${name}` : name;
    if (title.length > 200) return 'Tên môn học quá dài (tối đa 200 ký tự kể cả mã).';
    const body = { title, description: form.description.trim() || null, instructorId: form.instructorId };
    if (course) await adminApi.updateCourse(course.id, body);
    else await adminApi.createCourse(body);
    app.toast(course ? `Đã cập nhật ${title}` : `Đã tạo môn ${title}`, 'ok');
    await onSaved();
  };
  return (
    <FormModal title={course ? 'Sửa môn học' : 'Thêm môn học'} subtitle={course?.title} onClose={onClose} onSubmit={save}>
      <Field id="cf-code" label="Mã môn"><input id="cf-code" className="input" maxLength={6} value={form.code} onChange={set('code')} placeholder="CO2003" /></Field>
      <Field id="cf-name" label="Tên môn"><input id="cf-name" className="input" maxLength={193} value={form.name} onChange={set('name')} /></Field>
      <Field id="cf-ins" label="Giảng viên phụ trách môn" wide><InstructorSelect id="cf-ins" value={form.instructorId} onChange={set('instructorId')} instructors={instructors} /></Field>
      <Field id="cf-desc" label="Mô tả" wide><textarea id="cf-desc" className="input" style={{ height: 96, paddingTop: 10 }} value={form.description} onChange={set('description')} /></Field>
    </FormModal>
  );
}

const loadCourses = async () => {
  const [{ courses }, instructors] = await Promise.all([adminApi.courses(), adminApi.instructors()]);
  return { courses, instructors };
};

function CoursesTab({ app }) {
  const state = useLoad(loadCourses);
  const { data, load } = state;
  const [editing, setEditing] = useState(null);
  return (
    <>
      <div className="toolbar">
        <button className="btn btn-primary" style={{ marginLeft: 'auto' }} disabled={!data} onClick={() => setEditing('new')}>Thêm môn học</button>
      </div>
      <LoadState {...state} />
      {data && data.courses.length === 0 && <Empty icon="book" title="Chưa có môn học nào">Thêm môn học trước khi tạo lớp.</Empty>}
      {data && data.courses.length > 0 && (
        <div className="table-wrap card">
          <table className="tbl">
            <thead><tr><th>Mã</th><th>Tên môn</th><th>Giảng viên phụ trách</th><th>Số lớp</th><th><span className="sr-only">Thao tác</span></th></tr></thead>
            <tbody>
              {data.courses.map((c) => {
                const { code, name } = splitCourseTitle(c.title);
                return (
                  <tr key={c.id}>
                    <td><b>{code || '—'}</b></td>
                    <td>{name}</td>
                    <td>{c.instructor_name}</td>
                    <td>{c.class_count}</td>
                    <td style={{ textAlign: 'right' }}><button className="btn btn-sm" aria-label={`Sửa ${c.title}`} onClick={() => setEditing(c)}><Icon name="edit" size={14} /> Sửa</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {editing && <CourseForm app={app} course={editing === 'new' ? null : editing} instructors={data.instructors} onClose={() => setEditing(null)} onSaved={() => Promise.all([load(), app.reload()])} />}
    </>
  );
}

/* ============================================================= CLASSES */
function ClassForm({ app, cls, data, semesterId, onClose, onSaved }) {
  const [form, set] = useForm({
    courseId: cls?.course_id ?? '',
    semesterId: cls?.semester_id ?? semesterId,
    classCode: cls?.class_code ?? '',
    instructorId: cls?.instructor_id ?? '',
    maxCapacity: String(cls?.max_capacity ?? 60),
    defaultRoom: cls?.default_room ?? '',
  });
  const save = async () => {
    const maxCapacity = Number(form.maxCapacity);
    const body = { classCode: form.classCode.trim(), instructorId: form.instructorId, maxCapacity, defaultRoom: form.defaultRoom.trim() || null };
    if (!form.courseId || !form.semesterId) return 'Chọn môn học và học kỳ.';
    if (!body.classCode) return 'Nhập mã lớp.';
    if (!body.instructorId) return 'Chọn giảng viên cho lớp.';
    if (!Number.isInteger(maxCapacity) || maxCapacity < 1) return 'Sĩ số tối đa phải là số nguyên từ 1 trở lên.';
    if (cls && maxCapacity < cls.enrolled_count) return `Lớp đang có ${cls.enrolled_count} sinh viên, sĩ số tối đa không được nhỏ hơn.`;
    if (cls) await adminApi.updateClass(cls.class_id, body);
    else await adminApi.createClass({ ...body, courseId: form.courseId, semesterId: form.semesterId });
    app.toast(cls ? `Đã cập nhật lớp ${body.classCode}` : `Đã tạo lớp ${body.classCode}`, 'ok');
    await onSaved(form.semesterId);
  };
  return (
    <FormModal title={cls ? `Sửa lớp ${cls.class_code}` : 'Thêm lớp học'} subtitle={cls ? `${cls.course_title} • ${cls.semester_code}` : undefined} onClose={onClose} onSubmit={save}>
      {!cls && (
        <>
          <Field id="cl-course" label="Môn học" wide>
            <select id="cl-course" className="input" value={form.courseId} onChange={set('courseId')}>
              <option value="">Chọn môn học</option>
              {data.courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </Field>
          <Field id="cl-sem" label="Học kỳ" wide>
            <select id="cl-sem" className="input" value={form.semesterId} onChange={set('semesterId')}>
              <option value="">Chọn học kỳ</option>
              {data.semesters.map((s) => <option key={s.id} value={s.id}>{s.code} - {s.name}{s.is_active ? ' (hiện hành)' : ''}</option>)}
            </select>
          </Field>
        </>
      )}
      <Field id="cl-ins" label="Giảng viên" wide><InstructorSelect id="cl-ins" value={form.instructorId} onChange={set('instructorId')} instructors={data.instructors} /></Field>
      <Field id="cl-code" label="Mã lớp"><input id="cl-code" className="input" maxLength={40} value={form.classCode} onChange={set('classCode')} placeholder="CC01" /></Field>
      <Field id="cl-cap" label="Sĩ số tối đa"><input id="cl-cap" className="input" type="number" min="1" value={form.maxCapacity} onChange={set('maxCapacity')} /></Field>
      <Field id="cl-room" label="Phòng mặc định" wide><input id="cl-room" className="input" maxLength={80} value={form.defaultRoom} onChange={set('defaultRoom')} placeholder="B4-301" /></Field>
    </FormModal>
  );
}

const loadClasses = async () => {
  const [{ classes }, { courses }, { semesters }, instructors] = await Promise.all([
    adminApi.classes(), adminApi.courses(), adminApi.semesters(), adminApi.instructors(),
  ]);
  return { classes, courses, semesters, instructors };
};

function ClassesTab({ app }) {
  const state = useLoad(loadClasses);
  const { data, load } = state;
  const [picked, setPicked] = useState(null); // null = theo học kỳ hiện hành, '' = mọi học kỳ
  const [editing, setEditing] = useState(null);
  const semesterId = picked ?? data?.semesters.find((s) => s.is_active)?.id ?? '';
  const list = useMemo(
    () => (data?.classes ?? []).filter((c) => !semesterId || c.semester_id === semesterId),
    [data, semesterId],
  );
  const saved = async (savedSemesterId) => {
    if (semesterId) setPicked(savedSemesterId); // hiện đúng học kỳ của lớp vừa lưu
    await Promise.all([load(), app.reload()]);
  };

  return (
    <>
      {data && (
        <div className="toolbar">
          <select className="input" style={{ maxWidth: 340 }} aria-label="Lọc theo học kỳ" value={semesterId} onChange={(e) => setPicked(e.target.value)}>
            <option value="">Mọi học kỳ</option>
            {data.semesters.map((s) => <option key={s.id} value={s.id}>{s.code} - {s.name}{s.is_active ? ' (hiện hành)' : ''}</option>)}
          </select>
          <button className="btn btn-primary" style={{ marginLeft: 'auto' }} disabled={!data.courses.length || !data.semesters.length} onClick={() => setEditing('new')}>Thêm lớp học</button>
        </div>
      )}
      <LoadState {...state} />
      {data && list.length === 0 && (
        <Empty icon="layers" title="Chưa có lớp nào">
          {data.courses.length && data.semesters.length ? 'Thêm lớp và gán giảng viên cho học kỳ này.' : 'Cần có ít nhất một môn học và một học kỳ trước khi tạo lớp.'}
        </Empty>
      )}
      {list.length > 0 && (
        <div className="table-wrap card">
          <table className="tbl">
            <thead><tr><th>Lớp</th><th>Môn học</th><th>Học kỳ</th><th>Giảng viên</th><th>Sĩ số</th><th>Phòng</th><th><span className="sr-only">Thao tác</span></th></tr></thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.class_id}>
                  <td><b>{c.class_code}</b></td>
                  <td>{c.course_title}</td>
                  <td>{c.semester_code}</td>
                  <td>{c.instructor_name}</td>
                  <td>{c.enrolled_count}/{c.max_capacity}</td>
                  <td>{c.default_room || '—'}</td>
                  <td style={{ textAlign: 'right' }}><button className="btn btn-sm" aria-label={`Sửa lớp ${c.class_code} ${c.semester_code}`} onClick={() => setEditing(c)}><Icon name="edit" size={14} /> Sửa</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && <ClassForm app={app} cls={editing === 'new' ? null : editing} data={data} semesterId={semesterId} onClose={() => setEditing(null)} onSaved={saved} />}
    </>
  );
}

/* ================================================================ VIEW */
export default function AdminView({ app }) {
  const [tab, setTab] = useState('users');
  return (
    <div className="view">
      <div className="page-head">
        <div>
          <h1>Quản trị hệ thống</h1>
          <p>Người dùng, học kỳ, môn học và lớp học</p>
        </div>
      </div>
      <div className="tabs-bar">
        <div className="tabs" role="tablist" aria-label="Mục quản trị">
          {TABS.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} className={`tab ${tab === t.id ? 'on' : ''}`} style={tab === t.id ? { background: 'var(--primary-soft)', borderRadius: 11 } : undefined} onClick={() => setTab(t.id)}>
              <Icon name={t.icon} size={17} /> {t.label}
            </button>
          ))}
        </div>
      </div>
      {tab === 'users' && <UsersTab app={app} />}
      {tab === 'semesters' && <SemestersTab app={app} />}
      {tab === 'courses' && <CoursesTab app={app} />}
      {tab === 'classes' && <ClassesTab app={app} />}
    </div>
  );
}
