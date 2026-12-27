import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, Presentation, Clock3, AlertTriangle, Search } from '../components/icons';
import { api } from '../api/client';
import { useAuth } from '../components/AuthContext';
import Head from '../components/Head';
import { SkeletonCards } from '../components/ui';

const GROUP_LABEL = { STUDENT: 'Sinh viên', LECTURER: 'Giảng viên' };
const DOC_LABEL = { TEXTBOOK: 'Giáo trình', REFERENCE: 'Tham khảo' };

const FALLBACK_RULES = {
  blockOverdue: true,
  current: [
    { readerGroup: 'STUDENT', docType: 'TEXTBOOK', maxItems: 10, loanDays: 60, maxRenewals: 1, renewDays: 30, holdHours: 24 },
    { readerGroup: 'STUDENT', docType: 'REFERENCE', maxItems: 5, loanDays: 30, maxRenewals: 1, renewDays: 7, holdHours: 24 },
    { readerGroup: 'LECTURER', docType: 'TEXTBOOK', maxItems: 15, loanDays: 60, maxRenewals: 1, renewDays: 30, holdHours: 24 },
    { readerGroup: 'LECTURER', docType: 'REFERENCE', maxItems: 5, loanDays: 30, maxRenewals: 1, renewDays: 7, holdHours: 24 },
  ],
};

export default function PublicRulesPage() {
  const { user } = useAuth();
  const isStaff = user && ['LIBRARIAN', 'MANAGER', 'ADMIN'].includes(user.role);
  const [rules, setRules] = useState(null);

  useEffect(() => {
    api('/api/policies/public')
      .then((d) => setRules(d?.current?.length ? d : FALLBACK_RULES))
      .catch(() => setRules(FALLBACK_RULES));
  }, []);

  const groups = ['STUDENT', 'LECTURER'];
  const holdValues = rules?.current?.length ? [...new Set(rules.current.map((x) => x.holdHours || 24))] : [24];
  const holdSummary = holdValues.length <= 1
    ? `trong ${holdValues[0]} giờ kể từ lúc xác nhận`
    : `từ ${Math.min(...holdValues)} đến ${Math.max(...holdValues)} giờ tùy nhóm độc giả và loại tài liệu (xem bảng bên dưới)`;

  return (
    <>
      <Head
        title="Quy định mượn trả"
        lead="Hạn mức sách, thời hạn mượn, số lượt gia hạn và thời gian giữ chỗ áp dụng chung tại thư viện."
        actions={
          <Link to="/" className="btn-pri">
            <Search className="h-4 w-4" />
            Tra cứu tài liệu
          </Link>
        }
      />

      {!rules ? (
        <SkeletonCards count={2} />
      ) : (
        <>
          <div className="mb-6 grid gap-4 md:grid-cols-2">
            <div className="card flex items-start gap-3.5 p-5">
              <div className="flex h-10 w-10 flex-none items-center justify-center rounded-[3px] border border-loan-border bg-loan-bg text-loan">
                <Clock3 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-[20px] font-semibold text-ink">Giữ chỗ khi đặt trực tuyến</h2>
                <p className="mt-1 text-[13.5px] text-ink-secondary">
                  Bản sách khả dụng được tạm giữ tại quầy {holdSummary}.
                  Quá thời hạn trên, phiếu đặt tự động hủy.
                </p>
              </div>
            </div>

            <div className="card flex items-start gap-3.5 p-5">
              <div className="flex h-10 w-10 flex-none items-center justify-center rounded-[3px] border border-brass-border bg-brass-bg text-brass">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-[20px] font-semibold text-ink">Điều kiện mượn và gia hạn</h2>
                <p className="mt-1 text-[13.5px] text-ink-secondary">
                  Thẻ thư viện phải đang hoạt động và còn hạn. {rules.blockOverdue ? 'Độc giả còn sách quá hạn sẽ tạm bị chặn đặt mượn mới cho tới khi hoàn trả.' : 'Liên hệ quầy mượn trả nếu cần hỗ trợ về sách quá hạn.'}
                </p>
              </div>
            </div>
          </div>

          <div className={`grid gap-5 ${isStaff ? '2xl:grid-cols-2' : 'lg:grid-cols-2'}`}>
            {groups.map((rg) => {
              const Icon = rg === 'STUDENT' ? GraduationCap : Presentation;
              const items = rules.current.filter((x) => x.readerGroup === rg);
              return (
                <section key={rg} className="card min-w-0 p-4 sm:p-6">
                  <div className="mb-4 flex items-center gap-3 border-b border-ink/15 pb-3.5">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-[3px] border ${
                      rg === 'STUDENT' ? 'border-loan-border bg-loan-bg text-loan' : 'border-brass-border bg-brass-bg text-brass'
                    }`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <h2 className="font-display text-[24px] font-semibold text-ink">{GROUP_LABEL[rg]}</h2>
                  </div>

                  <div className="overflow-x-auto scroll-cue">
                    <table className="w-full min-w-[460px]">
                      <thead>
                        <tr>
                          <th className="bg-transparent px-2 sm:px-3 whitespace-nowrap">Loại sách</th>
                          <th className="bg-transparent px-2 sm:px-3 text-right whitespace-nowrap">Tối đa</th>
                          <th className="bg-transparent px-2 sm:px-3 text-right whitespace-nowrap">Hạn mượn</th>
                          <th className="bg-transparent px-2 sm:px-3 text-right whitespace-nowrap">Gia hạn</th>
                          <th className="bg-transparent px-2 sm:px-3 text-right whitespace-nowrap">Giữ chỗ</th>
                        </tr>
                      </thead>
                      <tbody>
                        {items.map((p) => (
                          <tr key={`${p.readerGroup}-${p.docType}`}>
                            <td className="px-2 sm:px-3 font-semibold text-ink whitespace-nowrap">{DOC_LABEL[p.docType]}</td>
                            <td className="px-2 sm:px-3 text-right font-mono tabular whitespace-nowrap">{p.maxItems} cuốn</td>
                            <td className="px-2 sm:px-3 text-right font-mono tabular whitespace-nowrap">{p.loanDays} ngày</td>
                            <td className="px-2 sm:px-3 text-right text-[13px] text-ink-secondary tabular whitespace-nowrap">
                              {p.maxRenewals} lần ({p.renewDays} ngày)
                            </td>
                            <td className="px-2 sm:px-3 text-right font-mono tabular whitespace-nowrap">{p.holdHours} giờ</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}
