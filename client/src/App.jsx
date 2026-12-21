import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import ShopLayout from './components/ShopLayout';
import Home from './pages/shop/Home';
import ProductList from './pages/shop/ProductList';
import ProductDetail from './pages/shop/ProductDetail';
import SkinQuiz from './pages/shop/SkinQuiz';
import Cart from './pages/shop/Cart';
import Checkout from './pages/shop/Checkout';
import Login from './pages/shop/Login';
import Register from './pages/shop/Register';
import Account from './pages/shop/Account';
import NotFound from './pages/shop/NotFound';
import { useAuth } from './store/auth';
import { track } from './lib/tracker';

// Admin tách chunk riêng (kèm ECharts) để không làm chậm trang shop
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'));
const Dashboard = lazy(() => import('./pages/admin/dashboard/Dashboard'));
const AdminPlaceholder = lazy(() => import('./pages/admin/AdminPlaceholder'));

function RequireRole({ roles, children }) {
  const { user, ready } = useAuth();
  if (!ready) return null;
  if (!user) return <Navigate to="/dang-nhap" replace />;
  if (!roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const location = useLocation();
  const init = useAuth((s) => s.init);

  useEffect(() => { init(); }, [init]);
  useEffect(() => {
    if (!location.pathname.startsWith('/admin')) track('page_view', { title: document.title });
  }, [location.pathname]);

  return (
    <Suspense fallback={<div className="p-8 text-center text-gray-500">Đang tải...</div>}>
      <Routes>
        <Route element={<ShopLayout />}>
          <Route index element={<Home />} />
          <Route path="san-pham" element={<ProductList />} />
          <Route path="danh-muc/:category" element={<ProductList />} />
          <Route path="san-pham/:slug" element={<ProductDetail />} />
          <Route path="skin-quiz" element={<SkinQuiz />} />
          <Route path="gio-hang" element={<Cart />} />
          <Route path="thanh-toan" element={<Checkout />} />
          <Route path="dang-nhap" element={<Login />} />
          <Route path="dang-ky" element={<Register />} />
          <Route path="tai-khoan" element={<Account />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="admin" element={<RequireRole roles={['ADMIN', 'STAFF']}><AdminLayout /></RequireRole>}>
          <Route index element={<Dashboard />} />
          <Route path=":section" element={<AdminPlaceholder />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
