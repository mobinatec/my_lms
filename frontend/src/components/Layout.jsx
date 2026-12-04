import React from 'react';
import Header from './Header.jsx';
import Footer from './Footer.jsx';
import NotificationCenter from './NotificationCenter.jsx';

export default function Layout({ children }) {
  return <><Header /><NotificationCenter /><main>{children}</main><Footer /></>;
}
