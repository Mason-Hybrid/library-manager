import { useLocation } from 'react-router-dom';
import { NAV } from './Layout';

// Tiêu đề trang: biểu tượng theo mục menu, tên trang, mô tả ngắn và nút thao tác bên phải
export default function Head({ title, lead, actions }) {
  const { pathname } = useLocation();
  const item = NAV.find((n) => n.to === pathname) || NAV.find((n) => n.to !== '/' && pathname.startsWith(n.to));
  const Icon = item?.icon;
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div className="flex items-start gap-4">
        {Icon && <div className="hidden h-12 w-12 flex-none items-center justify-center rounded-2xl bg-brand text-white shadow-lg shadow-brand/25 sm:flex"><Icon className="h-6 w-6" /></div>}
        <div>
          <h2 className="text-[28px]">{title}</h2>
          {lead && <p className="mt-1 max-w-[70ch] text-gray-500">{lead}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
