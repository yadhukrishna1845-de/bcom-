import React, { Suspense, lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Home from "./pages/Home";
import ChatWidget from "./components/ai/ChatWidget";

const AboutPage = lazy(() => import("./pages/AboutPage"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
const DepartmentsIndex = lazy(() => import("./pages/DepartmentsIndex"));
const DepartmentPage = lazy(() => import("./pages/DepartmentPage"));
const RolePage = lazy(() => import("./pages/RolePage"));
const CareerFinder = lazy(() => import("./pages/CareerFinder"));
const LabsIndex = lazy(() => import("./pages/LabsIndex"));
const LabPage = lazy(() => import("./pages/LabPage"));
const CompaniesPage = lazy(() => import("./pages/CompaniesPage"));
const CompanyDetailPage = lazy(() => import("./pages/CompanyDetailPage"));
const CompanyComparePage = lazy(() => import("./pages/CompanyComparePage"));
const DashboardPage = lazy(() => import("./pages/DashboardPage"));
const SyllabusPage = lazy(() => import("./pages/SyllabusPage"));
const PracticalLabsPage = lazy(() => import("./pages/PracticalLabsPage"));
const AcademicProfilePage = lazy(() => import("./pages/AcademicProfilePage"));
const SubjectsPage = lazy(() => import("./pages/SubjectsPage"));
const TheoryLearningPage = lazy(() => import("./pages/TheoryLearningPage"));
const SubjectPracticalLabCentre = lazy(() => import("./pages/SubjectPracticalLabCentre"));
const AssessmentCentrePage = lazy(() => import("./pages/AssessmentCentrePage"));
const ExamPrepPage = lazy(() => import("./pages/ExamPrepPage"));
const AssignmentCentrePage = lazy(() => import("./pages/AssignmentCentrePage"));
const AcademicProgressPage = lazy(() => import("./pages/AcademicProgressPage"));
const FacultyDashboardPage = lazy(() => import("./pages/FacultyDashboardPage"));
const AdminDashboardPage = lazy(() => import("./pages/AdminDashboardPage"));

function RouteFallback() {
  return (
    <div className="mx-auto flex min-h-[55vh] max-w-6xl flex-col items-center justify-center gap-3 px-4 py-12">
      <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-[#E8E8ED] border-t-[#15D4D9]" />
      <p className="text-[13px] font-semibold text-[#626879] dark:text-[#D4D7E5]">
        Loading learning module...
      </p>
    </div>
  );
}

export default function App() {
  return (
    <div className="min-h-screen bg-[#E8E8ED] px-0 py-0 text-[#10122F] dark:bg-[#050724] dark:text-white lg:px-5 lg:py-5 2xl:px-8 2xl:py-6">
      <div className="ed-grid-bg relative mx-auto flex min-h-screen max-w-[1440px] flex-col overflow-x-clip bg-white shadow-[0_24px_68px_rgba(8,11,53,0.10)] lg:min-h-[calc(100vh-2.5rem)] lg:rounded-[14px] dark:bg-[#080B35]">
        <Navbar />
        <main className="relative min-w-0 flex-1">
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/career-finder" element={<CareerFinder />} />
              <Route path="/departments" element={<DepartmentsIndex />} />
              <Route path="/departments/:id" element={<DepartmentPage />} />
              <Route path="/roles/:id" element={<RolePage />} />
              <Route path="/labs" element={<LabsIndex />} />
              <Route path="/labs/mock-exam" element={<LabPage forcedLabId="government-mock-exam" />} />
              <Route path="/labs/mock-exam/:examId" element={<LabPage forcedLabId="government-mock-exam" />} />
              <Route path="/labs/:labId" element={<LabPage />} />
              <Route path="/companies" element={<CompaniesPage />} />
              <Route path="/companies/compare" element={<CompanyComparePage />} />
              <Route path="/companies/:id" element={<CompanyDetailPage />} />
              <Route path="/syllabus" element={<SyllabusPage />} />
              <Route path="/syllabus/labs" element={<PracticalLabsPage />} />
              <Route path="/profile" element={<AcademicProfilePage />} />
              <Route path="/subjects" element={<SubjectsPage />} />
              <Route path="/theory" element={<TheoryLearningPage />} />
              <Route path="/practical-labs" element={<SubjectPracticalLabCentre />} />
              <Route path="/assessments" element={<AssessmentCentrePage />} />
              <Route path="/exam-prep" element={<ExamPrepPage />} />
              <Route path="/assignments" element={<AssignmentCentrePage />} />
              <Route path="/progress" element={<AcademicProgressPage />} />
              <Route path="/faculty" element={<FacultyDashboardPage />} />
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </main>
        <Footer />
        <ChatWidget />
      </div>
    </div>
  );
}
