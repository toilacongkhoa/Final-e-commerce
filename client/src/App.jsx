import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Feedback from './components/ui/Feedback';
import Seo from './components/Seo';
import ShopLayout from './components/layout/ShopLayout';
import Home from './pages/shop/Home/Home';
import Collection from './pages/shop/Collection/Collection';
import ProductDetail from './pages/shop/ProductDetail/ProductDetail';
import Cart from './pages/shop/Cart';
import VerifyInvoice from './pages/shop/VerifyInvoice';
import Checkout from './pages/shop/Checkout';
import Barcode from './pages/shop/Barcode';
import Ingredient from './pages/shop/Ingredient';
import Advice from './pages/shop/Advice';
import Password from './pages/shop/Password';
import Auth from './pages/shop/Auth';
import OrderDetail from './pages/shop/OrderDetail';
import './styles/shopFlows.css';
import Favorites from './pages/shop/Favorites';
import Information from './pages/shop/Information';
import Account from './pages/shop/Account';
import NotFound from './pages/shop/NotFound';
import { useAuth } from './store/auth';
import useCartSync from './hooks/useCartSync';
import { track } from './lib/tracker';

const SkinQuiz = lazy(() => import('./pages/shop/SkinQuiz'));

// Admin tách chunk riêng (kèm ECharts) để không làm chậm trang shop
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'));
const Dashboard = lazy(() => import('./pages/admin/dashboard/Dashboard'));
const Management = lazy(() => import('./pages/admin/Management'));

function RequireRole({ roles, children }) {
  const { user, ready } = useAuth();
  if (!ready) return null;
  if (!user) return <Navigate to="/dang-nhap" replace />;
  if (!roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  useCartSync();
  const location = useLocation();
  const init = useAuth((s) => s.init);

  useEffect(() => { init(); }, [init]);
  useEffect(() => {
    if (!location.pathname.startsWith('/admin')) track('page_view', { title: document.title });
  }, [location.pathname]);

  return (
    <Suspense fallback={<div className="p-8 text-center text-gray-500">Đang tải...</div>}>
      <Feedback />
      <Routes>
        <Route element={<ShopLayout />}>
          <Route index element={<Home />} />
          <Route path="san-pham" element={<Collection />} />
          <Route path="danh-muc/:category" element={<Collection />} />
          <Route path="san-pham/:slug" element={<ProductDetail />} />
          <Route path="skin-quiz" element={<SkinQuiz />} />
          <Route path="tra-cuu" element={<Barcode />} />
          <Route path="tu-van" element={<Advice />} />
          <Route path="thanh-phan/:slug?" element={<Ingredient />} />
          <Route path="gio-hang" element={<Cart />} />
          <Route path="thanh-toan" element={<Checkout />} />
          <Route path="verify/:code" element={<VerifyInvoice />} />
          <Route path="thanh-toan/ket-qua" element={<><Seo title="Kết quả thanh toán" /><OrderDetail result /></>} />
          <Route path="don-hang" element={<Account historyOnly />} />
          <Route path="don-hang/:code" element={<><Seo title="Chi tiết đơn hàng" /><OrderDetail /></>} />
          <Route path="quen-mat-khau" element={<Password key="forgot" />} />
          <Route path="doi-mat-khau" element={<Password change key="change" />} />
          <Route path="dang-nhap" element={<Auth key="login" />} />
          <Route path="dang-ky" element={<Auth key="register" signup />} />
          <Route path="gioi-thieu" element={<Information page="gioi-thieu" />} />
          <Route path="faq" element={<Information page="faq" />} />
          <Route path="chinh-sach" element={<Information page="chinh-sach" />} />
          <Route path="yeu-thich" element={<Favorites />} />
          <Route path="tai-khoan" element={<Account />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="admin" element={<RequireRole roles={['ADMIN', 'STAFF']}><Seo title="Quản trị" /><AdminLayout /></RequireRole>}>
          <Route index element={<Dashboard />} />
          <Route path=":section" element={<Management />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
