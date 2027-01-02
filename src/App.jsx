import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { supabase } from './lib/supabaseClient';
import { getDashboardByRole, normalizeStaffRole } from './lib/staffRoutes';
import Landing from './pages/Landing';
import PatientLogin from './pages/auth/PatientLogin';
import StaffLogin from './pages/auth/StaffLogin';
import PatientDashboard from './pages/patient/PatientDashboard';
import AdminDashboard from './pages/admin/AdminDashboard';

function StaffRoleGuard({ requiredRole, children }) {
  const location = useLocation();
  const [status, setStatus] = useState('checking'); // 'checking' | 'allowed' | 'redirect'
  const [redirectPath, setRedirectPath] = useState('/staff/login');

  useEffect(() => {
    let active = true;

    async function verifyStaffAccess() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!active) return;

      // Require both an active Supabase session and completed Step 2 OTP
      if (!user || sessionStorage.getItem('staff_otp_verified') !== user.id) {
        setRedirectPath('/staff/login');
        setStatus('redirect');
        return;
      }

      const { data: profile } = await supabase
        .from('staff_profile')
        .select('role, is_active')
        .eq('id', user.id)
        .maybeSingle();

      if (!active) return;

      if (!profile || !profile.is_active) {
        sessionStorage.removeItem('staff_otp_verified');
        sessionStorage.removeItem('staff_role');
        await supabase.auth.signOut();
        setRedirectPath('/staff/login');
        setStatus('redirect');
        return;
      }

      const role = normalizeStaffRole(profile.role);
      const homeDashboard = getDashboardByRole(role);

      if (!homeDashboard) {
        setRedirectPath('/staff/login');
        setStatus('redirect');
        return;
      }

      if (requiredRole && role !== requiredRole) {
        setRedirectPath(homeDashboard);
        setStatus('redirect');
        return;
      }

      if (!requiredRole) {
        setRedirectPath(homeDashboard);
        setStatus('redirect');
        return;
      }

      setStatus('allowed');
    }

    verifyStaffAccess();
    return () => {
      active = false;
    };
  }, [requiredRole]);

  if (status === 'checking') return null;

  if (status === 'redirect') {
    return (
      <Navigate
        to={redirectPath}
        state={redirectPath === '/staff/login' ? { from: location } : undefined}
        replace
      />
    );
  }

  return children;
}

function PatientGuard({ children }) {
  const [status, setStatus] = useState('checking'); // 'checking' | 'allowed' | 'redirect'
  const [redirectState, setRedirectState] = useState(undefined);

  useEffect(() => {
    let active = true;
    let channel = null;

    async function kickBlockedPatient() {
      await supabase.auth.signOut();
      if (!active) return;
      setRedirectState({ blocked: true });
      setStatus('redirect');
    }

    async function verifyPatientAccess() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!active) return;

      if (!user) {
        setRedirectState(undefined);
        setStatus('redirect');
        return;
      }

      const { data: profile, error } = await supabase
        .from('patient_profile')
        .select('is_active')
        .eq('id', user.id)
        .maybeSingle();

      if (!active) return;

      if (error) {
        await supabase.auth.signOut();
        if (!active) return;
        setRedirectState(undefined);
        setStatus('redirect');
        return;
      }

      if (profile && !profile.is_active) {
        await kickBlockedPatient();
        return;
      }

      setStatus('allowed');

      // Live kick-out if an admin blocks this patient while the tab is open
      channel = supabase
        .channel(`patient-status-${user.id}`)
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'patient_profile',
            filter: `id=eq.${user.id}`,
          },
          (payload) => {
            if (payload.new && payload.new.is_active === false) {
              kickBlockedPatient();
            }
          }
        )
        .subscribe();
    }

    verifyPatientAccess();

    return () => {
      active = false;
      if (channel) {
        supabase.removeChannel(channel);
      }
    };
  }, []);

  if (status === 'checking') return null;

  if (status === 'redirect') {
    return <Navigate to="/login" state={redirectState} replace />;
  }

  return children;
}

function RolePortalPlaceholder({ title }) {
  return (
    <div style={{ padding: '32px' }}>
      <h1 className="headline-lg">{title}</h1>
      <p className="body-md">Dashboard view coming next.</p>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<PatientLogin />} />
        <Route path="/staff/login" element={<StaffLogin />} />

        {/* Patient Portal */}
        <Route
          path="/patient/dashboard"
          element={
            <PatientGuard>
              <PatientDashboard />
            </PatientGuard>
          }
        />
        <Route
          path="/patient/book"
          element={<Navigate to="/patient/dashboard?book=true" replace />}
        />
        <Route
          path="/dashboard"
          element={<Navigate to="/patient/dashboard" replace />}
        />

        {/* Role-Based Staff Portals */}
        <Route
          path="/admin/dashboard"
          element={
            <StaffRoleGuard requiredRole="admin">
              <AdminDashboard />
            </StaffRoleGuard>
          }
        />
        <Route
          path="/receptionist/dashboard"
          element={
            <StaffRoleGuard requiredRole="receptionist">
              <RolePortalPlaceholder title="Receptionist Dashboard" />
            </StaffRoleGuard>
          }
        />
        <Route
          path="/doctor/dashboard"
          element={
            <StaffRoleGuard requiredRole="physician">
              <RolePortalPlaceholder title="Doctor Dashboard" />
            </StaffRoleGuard>
          }
        />
        <Route
          path="/physician/dashboard"
          element={<Navigate to="/doctor/dashboard" replace />}
        />

        {/* Legacy /staff/dashboard auto-redirects to the logged-in staff role */}
        <Route path="/staff/dashboard" element={<StaffRoleGuard />} />

        {/* Catch-all Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}