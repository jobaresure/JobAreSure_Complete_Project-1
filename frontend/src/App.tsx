import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ProtectedRoute, PublicOnlyRoute } from './routes/ProtectedRoute';

// Layouts
import { SeekerDashboardLayout } from './layouts/SeekerDashboardLayout';
import { EmployerDashboardLayout } from './layouts/EmployerDashboardLayout';
import { AdminDashboardLayout } from './layouts/AdminDashboardLayout';

// Public Pages
import { Home } from './pages/Home';
import { BrowseJobs } from './pages/Jobs/BrowseJobs';
import { JobDetails } from './pages/Jobs/JobDetails';
import { BrowseOrganizations, OrganizationDetails } from './pages/Organizations';

// Practice Pages
import { PracticeLanding } from './pages/Practice/PracticeLanding';
import { CompanyPractice } from './pages/Practice/CompanyPractice';
import { LanguagePractice } from './pages/Practice/LanguagePractice';

// Auth Pages
import { Login } from './pages/Auth/Login';
import { RegisterSeeker } from './pages/Auth/RegisterSeeker';
import { RegisterCompany } from './pages/Auth/RegisterCompany';
import { ForgotPassword, ResetPassword } from './pages/Auth/PasswordReset';

// Error Pages
import { NotFound, Forbidden, Unauthorized } from './pages/ErrorPages';

// Seeker Dashboard Pages
import { SeekerOverview } from './pages/SeekerDashboard/Overview';
import { SeekerProfile } from './pages/SeekerDashboard/Profile';
import { SeekerExperience } from './pages/SeekerDashboard/Experience';
import { SeekerEducation } from './pages/SeekerDashboard/Education';
import { SeekerSkills } from './pages/SeekerDashboard/Skills';
import { ResumeAIWorkspace } from './pages/SeekerDashboard/ResumeAI/ResumeAIWorkspace';
import {
  SeekerApplications,
  SeekerSavedJobs,
  SeekerNotifications,
  SeekerSettings,
} from './pages/SeekerDashboard/ApplicationsAndMore';

// Employer Dashboard Pages
import { EmployerOverview } from './pages/EmployerDashboard/Overview';
import { EmployerCompanyProfile, EmployerMyProfile } from './pages/EmployerDashboard/CompanyProfile';
import { CreateJob } from './pages/EmployerDashboard/CreateJob';
import { ManageJobs, ViewApplicants, EmployerAnalytics, EmployerSettings } from './pages/EmployerDashboard/ManageJobs';

// Admin Dashboard Pages
import {
  AdminOverview,
  AdminVerifyCompanies,
  AdminVerifyUsers,
  AdminManageJobs,
  AdminAnalytics,
} from './pages/AdminDashboard';
import { AdminJobAgent } from './pages/AdminDashboard/AdminJobAgent';
import { AdminAuditLogs } from './pages/AdminDashboard/AdminAuditLogs';
import { AdminAiHealth } from './pages/AdminDashboard/AdminAiHealth';



// Loading fallback
function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--color-background)' }}>
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm" style={{ color: 'var(--color-muted-foreground)' }}>Loading…</p>
      </div>
    </div>
  );
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                {/* ── Public Routes ─────────────────────────────────────────── */}
                <Route path="/" element={<Home />} />
                <Route path="/jobs" element={<BrowseJobs />} />
                <Route path="/jobs/:publicId" element={<JobDetails />} />
                <Route path="/organizations" element={<BrowseOrganizations />} />
                <Route path="/organizations/:id" element={<OrganizationDetails />} />

                {/* ── Practice Routes ───────────────────────────────────────── */}
                <Route path="/practice" element={<PracticeLanding />} />
                <Route path="/practice/company/:companySlug" element={<CompanyPractice />} />
                <Route path="/practice/company/:companySlug/:category" element={<CompanyPractice />} />
                <Route path="/practice/language/:languageSlug" element={<LanguagePractice />} />
                <Route path="/practice/language/:languageSlug/:topic" element={<LanguagePractice />} />

                {/* ── Auth Routes (redirect if already logged in) ───────────── */}
                <Route element={<PublicOnlyRoute />}>
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<RegisterSeeker />} />
                  <Route path="/register/company" element={<RegisterCompany />} />
                  <Route path="/forgot-password" element={<ForgotPassword />} />
                  <Route path="/reset-password" element={<ResetPassword />} />
                </Route>

                {/* ── Job Seeker Dashboard ──────────────────────────────────── */}
                <Route element={<ProtectedRoute allowedRoles={['JOB_SEEKER']} />}>
                  <Route
                    path="/dashboard/seeker"
                    element={
                      <SeekerDashboardLayout>
                        <SeekerOverview />
                      </SeekerDashboardLayout>
                    }
                  />
                  <Route
                    path="/dashboard/seeker/profile"
                    element={
                      <SeekerDashboardLayout>
                        <SeekerProfile />
                      </SeekerDashboardLayout>
                    }
                  />
                  <Route
                    path="/dashboard/seeker/experience"
                    element={
                      <SeekerDashboardLayout>
                        <SeekerExperience />
                      </SeekerDashboardLayout>
                    }
                  />
                  <Route
                    path="/dashboard/seeker/education"
                    element={
                      <SeekerDashboardLayout>
                        <SeekerEducation />
                      </SeekerDashboardLayout>
                    }
                  />
                  <Route
                    path="/dashboard/seeker/skills"
                    element={
                      <SeekerDashboardLayout>
                        <SeekerSkills />
                      </SeekerDashboardLayout>
                    }
                  />
                  <Route
                    path="/dashboard/seeker/resume"
                    element={
                      <SeekerDashboardLayout>
                        <ResumeAIWorkspace />
                      </SeekerDashboardLayout>
                    }
                  />
                  <Route
                    path="/dashboard/seeker/applications"
                    element={
                      <SeekerDashboardLayout>
                        <SeekerApplications />
                      </SeekerDashboardLayout>
                    }
                  />
                  <Route
                    path="/dashboard/seeker/saved-jobs"
                    element={
                      <SeekerDashboardLayout>
                        <SeekerSavedJobs />
                      </SeekerDashboardLayout>
                    }
                  />
                  <Route
                    path="/dashboard/seeker/notifications"
                    element={
                      <SeekerDashboardLayout>
                        <SeekerNotifications />
                      </SeekerDashboardLayout>
                    }
                  />
                  <Route
                    path="/dashboard/seeker/settings"
                    element={
                      <SeekerDashboardLayout>
                        <SeekerSettings />
                      </SeekerDashboardLayout>
                    }
                  />
                </Route>

                {/* ── Employer Dashboard ────────────────────────────────────── */}
                <Route element={<ProtectedRoute allowedRoles={['COMPANY']} />}>
                  <Route
                    path="/dashboard/employer"
                    element={
                      <EmployerDashboardLayout>
                        <EmployerOverview />
                      </EmployerDashboardLayout>
                    }
                  />
                  <Route
                    path="/dashboard/employer/company"
                    element={
                      <EmployerDashboardLayout>
                        <EmployerCompanyProfile />
                      </EmployerDashboardLayout>
                    }
                  />
                  <Route
                    path="/dashboard/employer/profile"
                    element={
                      <EmployerDashboardLayout>
                        <EmployerMyProfile />
                      </EmployerDashboardLayout>
                    }
                  />
                  <Route
                    path="/dashboard/employer/create-job"
                    element={
                      <EmployerDashboardLayout>
                        <CreateJob />
                      </EmployerDashboardLayout>
                    }
                  />
                  <Route
                    path="/dashboard/employer/jobs"
                    element={
                      <EmployerDashboardLayout>
                        <ManageJobs />
                      </EmployerDashboardLayout>
                    }
                  />
                  <Route
                    path="/dashboard/employer/applicants"
                    element={
                      <EmployerDashboardLayout>
                        <ViewApplicants />
                      </EmployerDashboardLayout>
                    }
                  />
                  <Route
                    path="/dashboard/employer/analytics"
                    element={
                      <EmployerDashboardLayout>
                        <EmployerAnalytics />
                      </EmployerDashboardLayout>
                    }
                  />
                  <Route
                    path="/dashboard/employer/settings"
                    element={
                      <EmployerDashboardLayout>
                        <EmployerSettings />
                      </EmployerDashboardLayout>
                    }
                  />
                </Route>

                {/* ── Admin Dashboard ───────────────────────────────────────── */}
                <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
                  <Route
                    path="/dashboard/admin"
                    element={
                      <AdminDashboardLayout>
                        <AdminOverview />
                      </AdminDashboardLayout>
                    }
                  />
                  <Route
                    path="/dashboard/admin/verify-companies"
                    element={
                      <AdminDashboardLayout>
                        <AdminVerifyCompanies />
                      </AdminDashboardLayout>
                    }
                  />
                  <Route
                    path="/dashboard/admin/verify-users"
                    element={
                      <AdminDashboardLayout>
                        <AdminVerifyUsers />
                      </AdminDashboardLayout>
                    }
                  />
                  <Route
                    path="/dashboard/admin/jobs"
                    element={
                      <AdminDashboardLayout>
                        <AdminManageJobs />
                      </AdminDashboardLayout>
                    }
                  />
                  <Route
                    path="/dashboard/admin/ai-health"
                    element={
                      <AdminDashboardLayout>
                        <AdminAiHealth />
                      </AdminDashboardLayout>
                    }
                  />
                  <Route
                    path="/dashboard/admin/job-agent"
                    element={
                      <AdminDashboardLayout>
                        <AdminJobAgent />
                      </AdminDashboardLayout>
                    }
                  />

                  <Route
                    path="/dashboard/admin/audit-logs"
                    element={
                      <AdminDashboardLayout>
                        <AdminAuditLogs />
                      </AdminDashboardLayout>
                    }
                  />
                  <Route
                    path="/dashboard/admin/analytics"
                    element={
                      <AdminDashboardLayout>
                        <AdminAnalytics />
                      </AdminDashboardLayout>
                    }
                  />
                </Route>

                {/* ── Role-based default redirect ───────────────────────────── */}
                <Route path="/dashboard" element={<Navigate to="/login" replace />} />

                {/* ── Error Routes ──────────────────────────────────────────── */}
                <Route path="/403" element={<Forbidden />} />
                <Route path="/401" element={<Unauthorized />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>

            {/* Toast notifications */}
            <Toaster
              position="top-right"
              toastOptions={{
                duration: 4000,
                style: {
                  borderRadius: '12px',
                  fontSize: '14px',
                  fontWeight: '500',
                },
              }}
            />
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
