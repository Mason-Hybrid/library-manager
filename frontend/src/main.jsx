import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import './index.css';
import { AuthProvider } from './components/AuthContext';
import Layout, { RequireRole } from './components/Layout';
import SearchPage from './pages/SearchPage';
import LoginPage from './pages/LoginPage';
import ConfirmReservationPage from './pages/ConfirmReservationPage';
import MyBooksPage from './pages/MyBooksPage';
import CounterLoanPage from './pages/CounterLoanPage';
import ReturnPage from './pages/ReturnPage';
import PolicyPage from './pages/PolicyPage';
import HistoryPage from './pages/HistoryPage';
import DashboardPage from './pages/DashboardPage';
import CatalogManagePage from './pages/CatalogManagePage';
import ReadersPage from './pages/ReadersPage';
import AccountsPage from './pages/AccountsPage';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="dang-nhap" element={<LoginPage />} />
          <Route element={<Layout />}>
            <Route index element={<SearchPage />} />
            <Route path="dat-muon/:titleId" element={<RequireRole roles={['READER']}><ConfirmReservationPage /></RequireRole>} />
            <Route path="sach-cua-toi" element={<RequireRole roles={['READER']}><MyBooksPage /></RequireRole>} />
            <Route path="lap-phieu" element={<RequireRole roles={['LIBRARIAN']}><CounterLoanPage /></RequireRole>} />
            <Route path="tra-sach" element={<RequireRole roles={['LIBRARIAN']}><ReturnPage /></RequireRole>} />
            <Route path="quy-dinh" element={<RequireRole roles={['MANAGER']}><PolicyPage /></RequireRole>} />
            <Route path="tong-quan" element={<RequireRole roles={['LIBRARIAN', 'MANAGER']}><DashboardPage /></RequireRole>} />
            <Route path="quan-ly-sach" element={<RequireRole roles={['LIBRARIAN']}><CatalogManagePage /></RequireRole>} />
            <Route path="doc-gia" element={<RequireRole roles={['LIBRARIAN']}><ReadersPage /></RequireRole>} />
            <Route path="tai-khoan" element={<RequireRole roles={['ADMIN']}><AccountsPage /></RequireRole>} />
            <Route path="lich-su" element={<RequireRole roles={['LIBRARIAN', 'MANAGER']}><HistoryPage /></RequireRole>} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  </React.StrictMode>,
);
