// client/src/components/common/AppLayout.jsx
// Shared page shell wrapping Navbar, main content area, and Footer.

import Navbar from './Navbar';
import Footer from './Footer';

export default function AppLayout({ children, maxWidth = 'max-w-7xl' }) {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />
      <main className={`flex-1 w-full ${maxWidth} mx-auto px-4 sm:px-6 lg:px-8 py-8`}>
        {children}
      </main>
      <Footer />
    </div>
  );
}
