import React, { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout.jsx';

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
  return (
    <Layout>
      <Suspense fallback={<div className="container state-msg" role="status" aria-live="polite">در حال بارگذاری صفحه...</div>}>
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
