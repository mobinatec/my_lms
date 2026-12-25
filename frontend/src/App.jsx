import React, { lazy, Suspense, useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout.jsx';

function LoadingScreen() {
  return <div className="app-preloader" role="status" aria-live="polite"><div className="loader-card"><div className="loader-brand"><span className="loader-brand-mark">&lt;/&gt;</span><div><strong>مبینا فناوران</strong><small>راهکارهای هوشمند دیجیتال</small></div></div><div className="loader-message">در حال آماده‌سازی تجربه شما</div><div className="loader-road"><span className="loader-road-line"/><svg className="loader-car" viewBox="0 0 120 58" aria-hidden="true"><path d="M15 38 20 24Q22 19 29 18L40 7Q43 4 50 4H77Q83 4 87 10L98 25Q107 27 109 34L111 43H9L11 39Z" fill="#19b7e8" stroke="#b8f1ff" strokeWidth="2"/><path d="m43 9-9 12h51L77 9Z" fill="#102d49" stroke="#8de7ff" strokeWidth="1.5"/><path d="M12 30 25 27 23 37 10 39Z" fill="#fff6b8" className="loader-headlight"/><path d="m108 30-12-3 2 10 12 2Z" fill="#fff6b8" className="loader-headlight"/><path d="M24 43h72" stroke="#062039" strokeWidth="3"/><circle cx="32" cy="44" r="8" fill="#071322" stroke="#9db5c8" strokeWidth="2"/><circle cx="88" cy="44" r="8" fill="#071322" stroke="#9db5c8" strokeWidth="2"/><circle cx="32" cy="44" r="3" fill="#d5e8f4"/><circle cx="88" cy="44" r="3" fill="#d5e8f4"/></svg></div><div className="loader-caption">چند لحظه صبر کنید…</div></div></div>;
}

const Home = lazy(() => import('./pages/Home.jsx'));
const About = lazy(() => import('./pages/About.jsx'));
const Services = lazy(() => import('./pages/Services.jsx'));
const ServiceLandingPage = lazy(() => import('./pages/ServiceLandingPage.jsx'));
const Portfolio = lazy(() => import('./pages/Portfolio.jsx'));
const PortfolioDetail = lazy(() => import('./pages/PortfolioDetail.jsx'));
const Courses = lazy(() => import('./pages/Courses.jsx'));
const Blog = lazy(() => import('./pages/Blog.jsx'));
const BlogDetail = lazy(() => import('./pages/BlogDetail.jsx'));
const Contact = lazy(() => import('./pages/Contact.jsx'));
const Admin = lazy(() => import('./pages/Admin.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));
const Auth = lazy(() => import('./pages/Auth.jsx'));
const Account = lazy(() => import('./pages/Account.jsx'));
const CourseDetail = lazy(() => import('./pages/CourseDetail.jsx'));
const Teacher = lazy(() => import('./pages/Teacher.jsx'));
const Subscriptions = lazy(() => import('./pages/Subscriptions.jsx'));
const Employee = lazy(() => import('./pages/Employee.jsx'));
const Cart = lazy(() => import('./pages/Cart.jsx'));
const ContractSign = lazy(() => import('./pages/ContractSign.jsx'));

export default function App() {
  useEffect(() => { document.getElementById('app-preloader')?.remove(); }, []);
  return (
    <Layout>
      <Suspense fallback={<LoadingScreen />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/services" element={<Services />} />
          <Route path="/services/:slug" element={<ServiceLandingPage />} />
          <Route path="/portfolio" element={<Portfolio />} />
          <Route path="/portfolio/:slug" element={<PortfolioDetail />} />
          <Route path="/courses" element={<Courses />} />
          <Route path="/courses/:id" element={<CourseDetail />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/account" element={<Account />} />
          <Route path="/teacher" element={<Teacher />} />
          <Route path="/subscriptions" element={<Subscriptions />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/employee" element={<Employee />} />
          <Route path="/contract-sign/:token" element={<ContractSign />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:id" element={<BlogDetail />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/admin/login" element={<Admin />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </Layout>
  );
}
