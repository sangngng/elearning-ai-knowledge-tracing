'use client';

// Course assistant tab: questions are answered only from the materials of this class,
// with the material, session and page of every passage used. The back end checks that
// the user belongs to the class before the question reaches the AI service.

import { useCallback, useEffect, useRef, useState } from 'react';
import Icon from './Icon';
import { api, openMaterial } from '../lib/api';

const MAX_QUESTION = 1000;

function fmtSeconds(ms) {
  if (ms == null) return '';
  return `${(ms / 1000).toFixed(ms < 10000 ? 1 : 0)} giây`;
}

function Citation({ c, onOpen }) {
  const range = c.page_end && c.page_end !== c.page_number ? `${c.page_number}–${c.page_end}` : c.page_number;
  const page = c.page_number ? `trang ${range}` : 'không rõ trang';
  return (
    <li style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '8px 10px', borderRadius: 10, background: 'var(--surface-2)' }}>
      <span className="badge badge-brand" style={{ flex: 'none' }}>[{c.ref}]</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13.5, fontWeight: 600 }}>{c.material_title}</div>
        <div className="muted" style={{ fontSize: 12.5 }}>Buổi {c.session_number} • {c.session_title} • {page}</div>
        {c.excerpt && (
          <details style={{ marginTop: 4 }}>
            <summary className="muted" style={{ fontSize: 12, cursor: 'pointer' }}>Xem đoạn trích</summary>
            <p style={{ fontSize: 12.5, whiteSpace: 'pre-wrap', margin: '6px 0 0' }}>{c.excerpt}</p>
          </details>
        )}
      </div>
      <button className="btn btn-sm btn-ghost" onClick={() => onOpen(c)} aria-label={`Mở ${c.material_title} ${page}`}>
        <Icon name="file" size={15} /> Mở
      </button>
    </li>
  );
}

function Turn({ turn, onOpen }) {
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <div style={{ justifySelf: 'end', maxWidth: '80%', padding: '10px 14px', borderRadius: '16px 16px 4px 16px', background: 'var(--primary)', color: 'var(--on-primary)', whiteSpace: 'pre-wrap', fontSize: 14 }}>
        {turn.question}
      </div>
      <div style={{ justifySelf: 'start', maxWidth: '90%', padding: '12px 14px', borderRadius: '16px 16px 16px 4px', border: '1px solid var(--border)', background: turn.refused ? 'var(--warn-soft)' : 'var(--surface)' }}>
        {turn.pending ? (
          <span className="muted" style={{ display: 'flex', gap: 8, alignItems: 'center' }}><span className="spinner" /> Đang tìm trong tài liệu môn học…</span>
        ) : (
          <>
            {turn.refused && <div style={{ display: 'flex', gap: 6, alignItems: 'center', fontWeight: 600, fontSize: 13, marginBottom: 6, color: 'var(--warn)' }}><Icon name="info" size={15} /> Ngoài phạm vi tài liệu</div>}
            <div style={{ whiteSpace: 'pre-wrap', fontSize: 14, lineHeight: 1.55 }}>{turn.answer}</div>
            {turn.citations?.length > 0 && (
              <div style={{ marginTop: 10 }}>
                <div className="muted" style={{ fontSize: 12, fontWeight: 600, marginBottom: 6 }}>Nguồn</div>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 6 }}>
                  {turn.citations.map((c) => <Citation key={`${c.ref}-${c.material_id}-${c.page_number}`} c={c} onOpen={onOpen} />)}
                </ul>
              </div>
            )}
            {turn.latency_ms != null && <div className="muted" style={{ fontSize: 11.5, marginTop: 8 }}>Thời gian trả lời: {fmtSeconds(turn.latency_ms)}</div>}
          </>
        )}
      </div>
    </div>
  );
}

export function AssistantTab({ app, cls }) {
  const [turns, setTurns] = useState([]);
  const [historyError, setHistoryError] = useState('');
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef(null);

  const loadHistory = useCallback(async () => {
    try {
      const { items } = await api.assistantHistory(cls.class_id);
      const saved = new Set(items.map((item) => item.id));
      // Keep a question sent while the history was still loading.
      setTurns((t) => [...[...items].reverse(), ...t.filter((turn) => !saved.has(turn.id))]);
      setHistoryError('');
    } catch (err) {
      setHistoryError(err.status === 404 ? '' : err.message); // history API not deployed yet: start empty
    }
  }, [cls.class_id]);
  useEffect(() => { loadHistory(); }, [loadHistory]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [turns]);

  const ask = async (event) => {
    event?.preventDefault();
    const text = question.trim();
    if (!text || busy) return;
    setBusy(true);
    setError('');
    setQuestion('');
    setTurns((t) => [...t, { question: text, answer: '', refused: false, citations: [], pending: true }]);
    try {
      const turn = await api.assistantAsk(cls.class_id, text);
      setTurns((t) => [...t.slice(0, -1), { ...turn, question: text }]);
    } catch (err) {
      setTurns((t) => t.slice(0, -1));
      setQuestion(text);
      setError(err.status === 503 ? 'Mô hình ngôn ngữ trên máy chủ chưa sẵn sàng. Vui lòng thử lại sau.' : err.message);
    } finally {
      setBusy(false);
    }
  };

  const onOpen = async (c) => {
    try {
      await openMaterial(`/api/materials/${c.material_id}/download`, c.original_filename || c.material_title, c.page_number);
    } catch (err) {
      app.toast?.(err.message, 'bad');
    }
  };

  return (
    <div className="card card-pad" style={{ display: 'grid', gap: 14 }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
        <span className="badge badge-ai" style={{ flex: 'none' }}><Icon name="sparkles" size={14} /> RAG</span>
        <div>
          <h3 style={{ margin: 0 }}>Trợ lý môn học</h3>
          <p className="card-sub" style={{ margin: '4px 0 0' }}>
            Chỉ trả lời từ tài liệu đã tải lên lớp {cls.class_code}, kèm buổi học và số trang. Câu hỏi ngoài tài liệu sẽ được báo là không có trong tài liệu. Hãy đối chiếu với slide khi học.
          </p>
        </div>
      </div>

      {historyError && <div className="callout bad" role="alert"><Icon name="alert" size={16} /> {historyError}</div>}

      <div style={{ display: 'grid', gap: 16, minHeight: 160, maxHeight: '58vh', overflowY: 'auto', padding: '4px 2px' }} aria-live="polite">
        {turns.length === 0 ? (
          <div className="empty muted" style={{ textAlign: 'center', padding: '28px 12px', fontSize: 14 }}>
            Chưa có câu hỏi nào. Ví dụ: “What are the two main components of a recursive algorithm?”
          </div>
        ) : turns.map((turn, i) => <Turn key={turn.id || `t${i}`} turn={turn} onOpen={onOpen} />)}
        <div ref={endRef} />
      </div>

      <form onSubmit={ask} style={{ display: 'grid', gap: 8 }}>
        <textarea
          className="input" rows={3} maxLength={MAX_QUESTION} value={question} disabled={busy}
          placeholder="Nhập câu hỏi về nội dung môn học…" aria-label="Câu hỏi cho trợ lý môn học"
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) ask(e); }}
          style={{ resize: 'vertical', minHeight: 72 }}
        />
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {error ? <span role="alert" style={{ color: 'var(--bad)', fontSize: 13 }}>{error}</span>
            : <span className="muted" style={{ fontSize: 12 }}>Enter để gửi, Shift+Enter xuống dòng • {question.length}/{MAX_QUESTION}</span>}
          <button type="submit" className="btn btn-primary" style={{ marginLeft: 'auto' }} disabled={busy || !question.trim()}>
            <Icon name="chat" size={15} /> {busy ? 'Đang trả lời…' : 'Gửi câu hỏi'}
          </button>
        </div>
      </form>
    </div>
  );
}
