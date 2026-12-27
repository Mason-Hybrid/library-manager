import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { BookOpen, MapPin, RotateCcw, Send, Sparkles, ShieldCheck, ScrollText, BookMarked } from '../components/icons';
import { api } from '../api/client';
import { useAuth } from '../components/AuthContext';
import Head from '../components/Head';
import Msg, { fromError } from '../components/Msg';
import Status from '../components/Status';
import { BookCover } from '../components/ui';
import { formatLocations } from '../utils/format';

const DEFAULT_PROMPTS = [
  'Gợi ý sách về kiến trúc phần mềm còn bản mượn được',
  'Sinh viên được mượn tối đa bao nhiêu giáo trình và gia hạn mấy lần?',
  'Tìm sách cơ sở dữ liệu hoặc SQL tại thư viện',
  'Tài khoản của tôi đang mượn sách nào và có phiếu đặt nào không?',
];

export default function AssistantPage() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const initialQ = sp.get('q') || '';

  const [statusInfo, setStatusInfo] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState(initialQ);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    let active = true;
    api('/api/assistant/status')
      .then((res) => { if (active) setStatusInfo(res); })
      .catch(() => { if (active) setStatusInfo(null); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (messages.length > 0) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages, busy]);

  const prompts = statusInfo?.samplePrompts?.length
    ? statusInfo.samplePrompts
    : DEFAULT_PROMPTS;

  const isReader = user?.role === 'READER';

  const sendQuestion = async (rawText) => {
    const q = (rawText ?? input).trim();
    if (!q || busy) return;
    setErr(null);
    setInput('');

    const history = messages.slice(-6).map((m) => ({
      role: m.role === 'user' ? 'user' : 'model',
      text: m.text,
    }));

    const userMsg = { id: `u-${Date.now()}`, role: 'user', text: q };
    setMessages((prev) => [...prev, userMsg]);
    setBusy(true);

    try {
      const reply = await api('/api/assistant/chat', {
        method: 'POST',
        body: { question: q, history },
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: reply.answer,
          recommendations: reply.recommendations || [],
          provider: reply.provider,
          model: reply.model,
          fallback: Boolean(reply.fallback),
          notice: reply.notice,
          latencyMs: reply.latencyMs,
        },
      ]);
    } catch (e) {
      setErr(fromError(e));
    } finally {
      setBusy(false);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    sendQuestion(input);
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendQuestion(input);
    }
  };

  const clearChat = () => {
    setMessages([]);
    setErr(null);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  return (
    <>
      <Head
        title="Trợ lý AI thư viện"
        lead="Hỏi đáp quy định mượn trả, gợi ý đầu sách phù hợp môn học và kiểm tra tình trạng bản sách theo thời gian thực từ cơ sở dữ liệu."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {statusInfo && (
              <span className="pill border border-ink/20 bg-surface text-ink-secondary">
                <span
                  className={`h-2 w-2 rounded-full ${statusInfo.geminiConfigured ? 'bg-ok' : 'bg-brass'}`}
                  aria-hidden="true"
                />
                {statusInfo.geminiConfigured
                  ? `${statusInfo.provider} · ${statusInfo.model}`
                  : 'Trợ lý nội bộ'}
              </span>
            )}
            {messages.length > 0 && (
              <button type="button" className="btn btn-sm" onClick={clearChat} disabled={busy}>
                <RotateCcw className="h-3.5 w-3.5" />
                Làm mới hội thoại
              </button>
            )}
          </div>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px] items-start">
        <section className="card p-0 overflow-hidden flex flex-col h-[calc(100vh-215px)] min-h-[460px] max-h-[650px]">
          <div className="flex-none border-b border-ink/15 bg-subtle/60 px-5 py-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[13px] font-semibold text-ink">
              <Sparkles className="h-4 w-4 text-brand" />
              <span>Hỏi đáp tra cứu thư viện</span>
            </div>
            <span className="font-sans text-[12px] text-ink-muted">
              {user ? `Đang đăng nhập: ${user.displayName}` : 'Chế độ khách'}
            </span>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 sm:px-5 space-y-4">
            {messages.length === 0 ? (
              <div className="py-6 space-y-5">
                <div className="max-w-xl">
                  <h2 className="font-display text-[20px] font-semibold text-ink">
                    Bạn cần tìm tài liệu hay hỏi quy định gì hôm nay?
                  </h2>
                  <p className="mt-1.5 text-[14px] text-ink-secondary">
                    Trợ lý đối chiếu trực tiếp danh mục sách, số bản sẵn sàng, vị trí kệ và quy định mượn trả hiện hành để trả lời chính xác.
                  </p>
                </div>

                <div>
                  <div className="mb-2 text-[12px] font-semibold text-ink-muted">Câu hỏi gợi ý</div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {prompts.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => sendQuestion(p)}
                        className="text-left rounded-[3px] border border-ink/20 bg-surface px-3.5 py-3 text-[13.5px] font-medium text-ink hover:border-brand hover:bg-brand-mist transition cursor-pointer"
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`fade-in flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[92%] sm:max-w-[85%] rounded-[4px] px-4 py-3 text-[14px] leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-brand text-white'
                        : 'border border-ink/15 bg-canvas/75 text-ink'
                    }`}
                  >
                    <div className="whitespace-pre-line">{m.text}</div>

                    {m.role === 'assistant' && m.notice && (
                      <p className="mt-2.5 border-t border-ink/10 pt-2 text-[12px] text-brass">
                        {m.notice}
                      </p>
                    )}

                    {m.role === 'assistant' && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-ink-muted">
                        <span>{m.provider} · {m.model}</span>
                        {m.latencyMs != null && <span>{Number(m.latencyMs).toLocaleString('vi-VN')} ms</span>}
                      </div>
                    )}
                  </div>

                  {m.role === 'assistant' && m.recommendations?.length > 0 && (
                    <div
                      className={`mt-2.5 w-full grid gap-2.5 ${
                        m.recommendations.length === 1 ? 'grid-cols-1 max-w-[560px]' : 'sm:grid-cols-2'
                      }`}
                    >
                      {m.recommendations.map((b) => {
                        const out = !b.readOnlyOnly && b.availableCount === 0;
                        const locText = formatLocations(b.locations);
                        const docCode = b.docTypeLabel === 'Giáo trình' ? 'TEXTBOOK' : 'REFERENCE';
                        return (
                          <article
                            key={b.titleId}
                            className="rounded-[3px] border border-ink/20 bg-surface p-3.5 shadow-card flex gap-3 items-start"
                          >
                            <BookCover
                              id={b.titleId}
                              title={b.title}
                              authors={b.authors}
                              docType={docCode}
                              size="sm"
                            />
                            <div className="min-w-0 flex-1 flex flex-col gap-1.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="code">{b.titleId}</span>
                                <Status s={b.readOnlyOnly ? 'READ_ONLY' : out ? 'BORROWED' : 'AVAILABLE'}>
                                  {b.readOnlyOnly
                                    ? 'Chỉ đọc tại chỗ'
                                    : b.availableCount > 0
                                      ? `Còn ${b.availableCount} bản`
                                      : 'Tạm hết bản'}
                                </Status>
                              </div>
                              <div>
                                <h3 className="font-display text-[15.5px] font-semibold leading-snug text-ink">
                                  {b.title}
                                </h3>
                                <div className="mt-0.5 text-[12.5px] text-ink-secondary">{b.authors}</div>
                              </div>
                              <div className="flex flex-wrap items-start gap-x-2 gap-y-1 text-[12px] text-ink-muted">
                                <span className="tag flex-none">{b.docTypeLabel}</span>
                                <span className="inline-flex items-start gap-1 min-w-0">
                                  <MapPin className="mt-0.5 h-3.5 w-3.5 flex-none" />
                                  <span className="line-clamp-2">{locText || 'Chưa xếp giá'}</span>
                                </span>
                              </div>
                              {b.reason && (
                                <p className="text-[12.5px] text-ink-secondary border-t border-rule pt-1.5">
                                  {b.reason}
                                </p>
                              )}
                              <div className="mt-auto flex flex-wrap gap-2 pt-1">
                                <Link to={`/?q=${encodeURIComponent(b.titleId)}`} className="btn btn-sm">
                                  <BookOpen className="h-3.5 w-3.5" />
                                  Xem mục lục
                                </Link>
                                {isReader && !b.readOnlyOnly && b.availableCount > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => nav(`/dat-muon/${encodeURIComponent(b.titleId)}`)}
                                    className="btn-pri btn-sm"
                                  >
                                    Đặt mượn
                                  </button>
                                )}
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))
            )}

            {busy && (
              <div className="flex items-start">
                <div className="rounded-[4px] border border-ink/15 bg-canvas/75 px-4 py-3 text-[13.5px] text-ink-secondary">
                  Đang truy xuất dữ liệu thư viện và soạn câu trả lời...
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          <div className="flex-none border-t border-ink/15 bg-surface px-4 py-3 sm:px-5">
            <Msg m={err} className="mb-3 mt-0" onClose={() => setErr(null)} />
            <form onSubmit={onSubmit} className="flex flex-col sm:flex-row gap-2">
              <label htmlFor="ai-question" className="sr-only">Nhập câu hỏi cho Trợ lý AI</label>
              <textarea
                ref={inputRef}
                id="ai-question"
                rows={2}
                maxLength={600}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder="Ví dụ: Gợi ý sách về cơ sở dữ liệu còn bản mượn được... (Enter để gửi, Shift+Enter xuống dòng)"
                className="input flex-1 resize-none py-2.5 text-[14px]"
              />
              <button
                type="submit"
                disabled={busy || !input.trim()}
                className="btn-pri sm:self-end sm:h-[44px] px-5"
              >
                <Send className="h-4 w-4" />
                Gửi câu hỏi
              </button>
            </form>
            <div className="mt-1.5 flex items-center justify-between text-[11.5px] text-ink-muted">
              <span>Tối đa 600 ký tự mỗi lượt hỏi. Không gửi thông tin nhạy cảm.</span>
              <span className="font-mono tabular">{input.length}/600</span>
            </div>
          </div>
        </section>

        <aside className="space-y-4">
          <div className="card space-y-3">
            <div className="flex items-center gap-2 font-display text-[17px] font-semibold text-ink">
              <ShieldCheck className="h-5 w-5 text-brand" />
              <span>Nguồn dữ liệu đối chiếu</span>
            </div>
            <ul className="space-y-2 text-[13.5px] text-ink-secondary">
              <li>- Đầu sách, số bản còn lại và vị trí giá sách lấy trực tiếp từ danh mục thư viện.</li>
              <li>- Quy định mượn, trả, gia hạn và thời hạn giữ chỗ theo quy định đang hiệu lực.</li>
              <li>- Mọi mã sách gợi ý đều được đối chiếu lại để bảo đảm tồn tại thật trên kệ.</li>
              <li>- Khi dịch vụ ngoài gián đoạn, hệ thống tự dùng chế độ tra cứu nội bộ trên dữ liệu thật.</li>
            </ul>
          </div>

          <div className="card space-y-2.5">
            <div className="font-display text-[16px] font-semibold text-ink">Lối tắt hữu ích</div>
            <div className="flex flex-col gap-2">
              <Link to="/" className="btn justify-start btn-sm">
                <BookOpen className="h-4 w-4" />
                Mở trang tra cứu mục lục
              </Link>
              <Link to="/noi-quy" className="btn justify-start btn-sm">
                <ScrollText className="h-4 w-4" />
                Xem bảng quy định mượn trả
              </Link>
              {isReader ? (
                <Link to="/sach-cua-toi" className="btn justify-start btn-sm">
                  <BookMarked className="h-4 w-4" />
                  Xem sách và phiếu đặt của tôi
                </Link>
              ) : !user ? (
                <Link to="/dang-nhap" className="btn justify-start btn-sm">
                  Đăng nhập để hỏi thông tin cá nhân
                </Link>
              ) : null}
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
