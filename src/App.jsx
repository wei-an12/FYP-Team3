import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Landing from './pages/Landing';
import PatientLogin from './pages/PatientLogin';
import StaffLogin from './pages/StaffLogin';

export default function App() {
  return (
    <BrowserRouter>
      {/* Public routes */}
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<PatientLogin />} />
        <Route path="/staff/login" element={<StaffLogin />} />
      </Routes>
    </BrowserRouter>
  );
}