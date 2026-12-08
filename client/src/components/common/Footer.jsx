// client/src/components/common/Footer.jsx
// Application footer.

import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-white border-t border-gray-200 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-500">
        <div className="flex items-center gap-2">
          <span aria-hidden="true">🚗</span>
          <span className="font-semibold text-gray-800">ShareWay</span>
          <span>· Verified Community Carpooling</span>
        </div>

        <nav aria-label="Footer" className="flex flex-wrap items-center gap-4">
          <Link to="/discover" className="hover:text-indigo-600 transition">
            Discover Rides
          </Link>
          <Link to="/commutes" className="hover:text-indigo-600 transition">
            My Commutes
          </Link>
          <Link to="/ride-requests" className="hover:text-indigo-600 transition">
            Ride Requests
          </Link>
          <Link to="/bookings" className="hover:text-indigo-600 transition">
            Bookings
          </Link>
          <Link to="/community" className="hover:text-indigo-600 transition">
            Community
          </Link>
        </nav>
      </div>
    </footer>
  );
}
