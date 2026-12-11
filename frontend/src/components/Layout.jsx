import React from 'react';
import Header from './Header.jsx';
import Footer from './Footer.jsx';
import NotificationCenter from './NotificationCenter.jsx';
import SeoManager from './SeoManager.jsx';

export default function Layout({ children }) {
  return <><SeoManager /><Header /><NotificationCenter /><main>{children}</main><Footer /></>;
}
