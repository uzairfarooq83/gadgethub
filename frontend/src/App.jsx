import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import CustomerLayout from './components/layout/CustomerLayout';
import AdminLayout from './components/layout/AdminLayout';
import { ProtectedRoute, AdminRoute } from './routes/guards';
import { PageLoader } from './components/common/Feedback';

import Home from './pages/customer/Home';
import Shop from './pages/customer/Shop';
import Categories from './pages/customer/Categories';
import ProductDetails from './pages/customer/ProductDetails';
import Cart from './pages/customer/Cart';
import Wishlist from './pages/customer/Wishlist';
import Login from './pages/customer/Login';
import Register from './pages/customer/Register';
import Contact from './pages/customer/Contact';
import About from './pages/customer/About';
import NotFound from './pages/customer/NotFound';

// Heavier / private pages are code-split
const Checkout = lazy(() => import('./pages/customer/Checkout'));
const OrderSuccess = lazy(() => import('./pages/customer/OrderSuccess'));
const MyAccount = lazy(() => import('./pages/customer/MyAccount'));
const MyOrders = lazy(() => import('./pages/customer/MyOrders'));
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'));
const Dashboard = lazy(() => import('./pages/admin/Dashboard'));
const Products = lazy(() => import('./pages/admin/Products'));
const ProductForm = lazy(() => import('./pages/admin/ProductForm'));
const AdminCategories = lazy(() => import('./pages/admin/Categories'));
const Discounts = lazy(() => import('./pages/admin/Discounts'));
const Orders = lazy(() => import('./pages/admin/Orders'));
const Customers = lazy(() => import('./pages/admin/Customers'));
const Inventory = lazy(() => import('./pages/admin/Inventory'));
const Payments = lazy(() => import('./pages/admin/Payments'));
const Reviews = lazy(() => import('./pages/admin/Reviews'));
const Analytics = lazy(() => import('./pages/admin/Analytics'));
const StoreSettings = lazy(() => import('./pages/admin/StoreSettings'));

const guard = (el) => <ProtectedRoute>{el}</ProtectedRoute>;

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Customer interface */}
        <Route element={<CustomerLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/categories" element={<Categories />} />
          <Route path="/product/:id" element={<ProductDetails />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/about" element={<About />} />
          <Route path="/checkout" element={guard(<Checkout />)} />
          <Route path="/order-success/:id" element={guard(<OrderSuccess />)} />
          <Route path="/my-account" element={guard(<MyAccount />)} />
          <Route path="/my-orders" element={guard(<MyOrders />)} />
          <Route path="*" element={<NotFound />} />
        </Route>

        {/* Admin interface (separate layout, separate login) */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="products" element={<Products />} />
          <Route path="products/new" element={<ProductForm />} />
          <Route path="products/:id/edit" element={<ProductForm />} />
          <Route path="categories" element={<AdminCategories />} />
          <Route path="discounts" element={<Discounts />} />
          <Route path="orders" element={<Orders />} />
          <Route path="customers" element={<Customers />} />
          <Route path="inventory" element={<Inventory />} />
          <Route path="payments" element={<Payments />} />
          <Route path="reviews" element={<Reviews />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="settings" element={<StoreSettings />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
