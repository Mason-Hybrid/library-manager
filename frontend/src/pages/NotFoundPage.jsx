import { Link } from 'react-router-dom';
import { SearchX } from '../components/icons';
import Head from '../components/Head';
import { Empty } from '../components/ui';

export default function NotFoundPage() {
  return (
    <>
      <Head title="Không tìm thấy trang" lead="Đường dẫn bạn truy cập không tồn tại hoặc đã thay đổi." />
      <Empty
        icon={SearchX}
        title="Trang không tồn tại"
        hint="Quay lại danh mục tài liệu để tiếp tục tra cứu hoặc sử dụng các chức năng thư viện."
        action={<Link to="/" className="btn-pri">Về trang tra cứu</Link>}
      />
    </>
  );
}
