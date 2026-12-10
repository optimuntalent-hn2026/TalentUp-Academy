import React, { useState, useEffect } from 'react';
import { 
  INITIAL_USERS, 
  INITIAL_COURSES, 
  INITIAL_ENROLLMENTS, 
  INITIAL_CERTIFICATES,
  INITIAL_COMPANIES,
  INITIAL_TRAINING_REQUESTS
} from './data/mockLmsData';
import { User, Course, Enrollment, Certificate, UserRole, Company, TrainingRequest } from './types';
import { Navbar } from './components/Navbar';
import { StudentDashboard } from './components/StudentDashboard';
import { StudentStatsView } from './components/StudentStatsView';
import { AdminDashboard } from './components/AdminDashboard';
import { CoursePlayerModal } from './components/CoursePlayerModal';
import { ArchitectureDocView } from './components/ArchitectureDocView';
import { StudentLoginView } from './components/StudentLoginView';
import { StudentProfileView } from './components/StudentProfileView';
import { CompanyLoginView } from './components/CompanyLoginView';
import { CompanyDashboard } from './components/CompanyDashboard';
import { AdminLoginView } from './components/AdminLoginView';
import { DiplomaModal } from './components/DiplomaModal';
import { PasswordRecoveryModal } from './components/PasswordRecoveryModal';
import { HomeView } from './components/HomeView';
import { Footer } from './components/Footer';
import { generateCertificatePDF } from './utils/pdfGenerator';
import { Award, Download, BookOpen, CheckCircle2, AlertCircle, LogIn, Lock, ShieldCheck, KeyRound } from 'lucide-react';

// Helper to check whether current URL corresponds to the isolated Admin portal (/admin)
const checkIsAdminUrl = (): boolean => {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  const search = window.location.search.toLowerCase();
  return (
    path === '/admin' || 
    path.startsWith('/admin/') || 
    hash === '#admin' || 
    hash.startsWith('#/admin') || 
    hash.startsWith('#admin/') ||
    search.includes('portal=admin')
  );
};

export default function App() {
  // Global LMS State
  const [users, setUsers] = useState<User[]>(INITIAL_USERS);
  const [courses, setCourses] = useState<Course[]>(INITIAL_COURSES);
  const [enrollments, setEnrollments] = useState<Enrollment[]>(INITIAL_ENROLLMENTS);
  const [certificates, setCertificates] = useState<Certificate[]>(INITIAL_CERTIFICATES);
  const [companies, setCompanies] = useState<Company[]>(INITIAL_COMPANIES);
  const [trainingRequests, setTrainingRequests] = useState<TrainingRequest[]>(INITIAL_TRAINING_REQUESTS);

  // Dedicated URL route state for Administrator Portal (/admin)
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() => checkIsAdminUrl());
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return sessionStorage.getItem('optimum_admin_auth') === 'true';
    }
    return false;
  });

  // Active Role and Sessions
  const [currentRole, setCurrentRole] = useState<UserRole>(() => checkIsAdminUrl() ? 'ADMIN' : 'STUDENT');
  const [activeStudentUser, setActiveStudentUser] = useState<User | null>(null);
  const [activeCompany, setActiveCompany] = useState<Company | null>(null);

  const adminUser = users.find(u => u.role === 'ADMIN') || users[0];
  const currentUser: User = isAdminRoute
    ? adminUser
    : (currentRole === 'ADMIN'
        ? adminUser
        : (activeStudentUser || users.find(u => u.role === 'STUDENT') || users[1]));

  // Active Navigation Tab
  const [activeTab, setActiveTab] = useState<string>(() => checkIsAdminUrl() ? 'admin-kpis' : 'home');

  // Currently open course in classroom modal
  const [activeModalCourse, setActiveModalCourse] = useState<Course | null>(null);
  const [selectedAppDiplomaCert, setSelectedAppDiplomaCert] = useState<Certificate | null>(null);

  // Quick feedback toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Global Password Recovery State across all profiles (Admin, Company, Student)
  const [isRecoveryModalOpen, setIsRecoveryModalOpen] = useState(false);
  const [recoveryModalRole, setRecoveryModalRole] = useState<UserRole>('STUDENT');
  const [recoveryModalEmail, setRecoveryModalEmail] = useState('');

  const handleOpenPasswordRecovery = (email: string = '', role?: UserRole) => {
    const targetRole = role || (isAdminRoute ? 'ADMIN' : currentRole);
    setRecoveryModalRole(targetRole);
    setRecoveryModalEmail(email || (targetRole === 'ADMIN' ? 'optimuntalent@gmail.com' : ''));
    setIsRecoveryModalOpen(true);
  };

  const handleResetUserPassword = (userId: string, newPassword: string) => {
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, temporaryPassword: newPassword } : u));
    showToast('Contraseña restablecida exitosamente. Ya puedes iniciar sesión con tu nueva clave.');
  };

  const handleResetCompanyPassword = (companyId: string, newPassword: string) => {
    setCompanies(prev => prev.map(c => c.id === companyId ? { ...c, temporaryPassword: newPassword } : c));
    showToast('Contraseña de Empresa restablecida exitosamente. Ya puedes iniciar sesión.');
  };

  const handleRecoverySuccessRedirect = (role: UserRole, email: string) => {
    if (role === 'ADMIN') {
      navigateToAdmin();
    } else if (role === 'COMPANY') {
      navigateToPublic('COMPANY');
    } else {
      navigateToPublic('STUDENT');
    }
  };

  // Synchronize browser history / URL with Admin route isolation
  useEffect(() => {
    const handlePopState = () => {
      const isNowAdmin = checkIsAdminUrl();
      setIsAdminRoute(isNowAdmin);
      if (isNowAdmin) {
        setCurrentRole('ADMIN');
      } else {
        if (currentRole === 'ADMIN') {
          setCurrentRole('STUDENT');
        }
      }
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('hashchange', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('hashchange', handlePopState);
    };
  }, [currentRole]);

  // Navigate to isolated Admin URL (/admin)
  const navigateToAdmin = () => {
    setIsAdminRoute(true);
    setCurrentRole('ADMIN');
    if (isAdminAuthenticated) {
      setActiveTab('admin-kpis');
    }
    try {
      if (window.location.pathname !== '/admin') {
        window.history.pushState(null, '', '/admin');
      }
    } catch {
      window.location.hash = '#/admin';
    }
    showToast('Redirigiendo a URL Aislada de Administrador (/admin)');
  };

  // Navigate back to public portal (/ for Empresas and Estudiantes)
  const navigateToPublic = (targetRole: 'STUDENT' | 'COMPANY' = 'STUDENT') => {
    setIsAdminRoute(false);
    setCurrentRole(targetRole);
    try {
      if (window.location.pathname === '/admin') {
        window.history.pushState(null, '', '/');
      }
    } catch {
      window.location.hash = targetRole === 'COMPANY' ? '#/empresas' : '#/estudiantes';
    }
    if (targetRole === 'COMPANY') {
      setActiveTab(activeCompany ? 'company-dashboard' : 'company-login');
      showToast('Portal de Empresas Clientes');
    } else {
      setActiveTab(activeStudentUser ? 'student-courses' : 'student-login');
      showToast('Portal de Estudiantes / Colaboradores');
    }
  };

  // Admin authentication handlers
  const handleAdminLoginSuccess = () => {
    setIsAdminAuthenticated(true);
    try {
      sessionStorage.setItem('optimum_admin_auth', 'true');
    } catch (e) {
      console.error('Error saving admin session', e);
    }
    setCurrentRole('ADMIN');
    setActiveTab('admin-kpis');
    showToast('¡Bienvenido(a)! Sesión autorizada como Administrador Maestro.');
  };

  const handleAdminLogout = () => {
    setIsAdminAuthenticated(false);
    try {
      sessionStorage.removeItem('optimum_admin_auth');
    } catch (e) {
      console.error('Error removing admin session', e);
    }
    showToast('Has cerrado la sesión del Administrador Maestro.');
  };

  // Switch role handler (Empresas | Estudiantes | Admin)
  const handleSwitchRole = (newRole: UserRole) => {
    if (newRole === 'ADMIN') {
      navigateToAdmin();
      return;
    }

    // Switch between public roles
    navigateToPublic(newRole);
  };

  // Student Authentication Handlers
  const handleStudentLoginSuccess = (user: User) => {
    setActiveStudentUser(user);
    setCurrentRole('STUDENT');
    setIsAdminRoute(false);
    setActiveTab('student-courses');
    showToast(`¡Bienvenido(a), ${user.name}! Sesión iniciada.`);
  };

  const handleStudentLogout = () => {
    setActiveStudentUser(null);
    setCurrentRole('STUDENT');
    setIsAdminRoute(false);
    setActiveTab('student-login');
    showToast('Has cerrado sesión del portal de estudiantes.');
  };

  const handleOpenStudentLogin = () => {
    setCurrentRole('STUDENT');
    setIsAdminRoute(false);
    setActiveTab('student-login');
  };

  const handleImpersonateStudent = (user: User) => {
    setActiveStudentUser(user);
    setCurrentRole('STUDENT');
    setIsAdminRoute(false);
    setActiveTab('student-courses');
    showToast(`Ingresando como estudiante: ${user.name} (${user.email})`);
  };

  // Company Authentication & Management Handlers
  const handleCompanyLoginSuccess = (company: Company) => {
    setActiveCompany(company);
    setCurrentRole('COMPANY');
    setActiveTab('company-dashboard');
    showToast(`¡Bienvenido(a) a ${company.name}! Portal de gestión habilitado.`);
  };

  const handleCompanyLogout = () => {
    setActiveCompany(null);
    setCurrentRole('COMPANY');
    setActiveTab('company-login');
    showToast('Sesión de empresa desconectada.');
  };

  const handleOpenCompanyLogin = () => {
    setCurrentRole('COMPANY');
    setActiveTab('company-login');
  };

  const handleImpersonateCompany = (company: Company) => {
    setActiveCompany(company);
    setCurrentRole('COMPANY');
    setActiveTab('company-dashboard');
    showToast(`Ingresando al portal corporativo de: ${company.name}`);
  };

  // Company CRUD & Request Operations
  const handleAddCompany = (newCompany: Company) => {
    // For demo companies, strictly preserve the demo courses chosen by Admin (up to 3)
    if (newCompany.isDemo) {
      setCompanies(prev => [newCompany, ...prev]);
      showToast(`Demostración para "${newCompany.name}" creada exitosamente (4 días, ${newCompany.assignedCourseIds.length} cursos).`);
      return;
    }

    // Ensure all platform courses are assigned automatically to regular client companies
    const allCourseIds = courses.map(c => c.id);
    const companyWithAllCourses: Company = {
      ...newCompany,
      assignedCourseIds: Array.from(new Set([...(newCompany.assignedCourseIds || []), ...allCourseIds])),
    };
    setCompanies(prev => [companyWithAllCourses, ...prev]);
    showToast(`Empresa "${newCompany.name}" registrada con acceso automático a todas las capacitaciones.`);
  };

  const handleUpdateCompany = (updatedCompany: Company) => {
    setCompanies(prev => prev.map(c => c.id === updatedCompany.id ? updatedCompany : c));
    if (activeCompany?.id === updatedCompany.id) {
      setActiveCompany(updatedCompany);
    }
    showToast(`Empresa "${updatedCompany.name}" actualizada con éxito.`);
  };

  const handleToggleCompanyStatus = (companyId: string) => {
    setCompanies(prev => prev.map(c => {
      if (c.id === companyId) {
        const nextStatus = c.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
        showToast(`Estado de la empresa ${c.name} cambiado a: ${nextStatus === 'ACTIVE' ? 'Activo' : 'Pausado'}`);
        return { ...c, status: nextStatus };
      }
      return c;
    }));
  };

  const handleDeleteCompany = (companyId: string) => {
    setCompanies(prev => prev.filter(c => c.id !== companyId));
    if (activeCompany?.id === companyId) {
      setActiveCompany(null);
      setActiveTab('company-login');
    }
    showToast('Empresa eliminada del catálogo corporativo.');
  };

  const handleCreateTrainingRequest = (req: TrainingRequest) => {
    setTrainingRequests(prev => [req, ...prev]);
    showToast(`¡Solicitud enviada al Usuario Maestro! Tema: "${req.topic}"`);
  };

  const handleHomeTrainingRequest = (req: Partial<TrainingRequest>) => {
    const fullReq: TrainingRequest = {
      id: `req-home-${Date.now()}`,
      companyId: `comp-lead-${Date.now()}`,
      companyName: req.companyName || 'Empresa Solicitante',
      requestedBy: req.requestedBy || 'Contacto Empresarial',
      topic: req.topic || 'Capacitación Corporativa',
      category: req.category || 'Liderazgo',
      targetAudience: req.targetAudience || 'Colaboradores',
      estimatedLearners: req.estimatedLearners || 15,
      details: req.details || '',
      status: 'PENDING',
      createdAt: new Date().toISOString().split('T')[0],
      adminResponse: 'Solicitud empresarial recibida desde la página principal de TalentUp Academy by Optimun Talent. Se contactará para definir propuesta.',
    };
    setTrainingRequests(prev => [fullReq, ...prev]);
    showToast(`¡Solicitud para "${fullReq.companyName}" enviada con éxito a TalentUp Academy by Optimun Talent!`);
  };

  const handleUpdateTrainingRequest = (updatedReq: TrainingRequest) => {
    setTrainingRequests(prev => prev.map(r => r.id === updatedReq.id ? updatedReq : r));
    showToast(`Solicitud "${updatedReq.topic}" actualizada (${updatedReq.status}).`);
  };

  // Student Profile Update (Photo, Name, Professional Info)
  const handleUpdateStudentProfile = (updatedUser: User) => {
    setUsers(prev => prev.map(u => u.id === updatedUser.id ? updatedUser : u));
    setActiveStudentUser(updatedUser);
    setCertificates(prev => prev.map(c => {
      if (c.userId === updatedUser.id) {
        return { ...c, studentName: updatedUser.name };
      }
      return c;
    }));
    showToast('¡Perfil actualizado con éxito! Tu información se ha guardado.');
  };

  // Update enrollment (e.g. lesson progress or evaluation result)
  const handleUpdateEnrollment = (updated: Enrollment) => {
    setEnrollments(prev => {
      const idx = prev.findIndex(e => e.id === updated.id || (e.userId === updated.userId && e.courseId === updated.courseId));
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = updated;
        return next;
      }
      return [...prev, updated];
    });
  };

  // Issue new certificate
  const handleIssueCertificate = (newCert: Certificate) => {
    setCertificates(prev => [newCert, ...prev]);
    showToast(`¡Certificado oficial ${newCert.certificateCode} emitido con éxito!`);
  };

  // User (Student) Handlers
  const handleAddUser = (newUser: User) => {
    setUsers(prev => [newUser, ...prev]);
    showToast(`Usuario ${newUser.name} dado de alta con credenciales generadas.`);
  };

  const handleUpdateUser = (updatedUser: User) => {
    setUsers(prev => prev.map(u => u.id === updatedUser.id ? updatedUser : u));
    if (activeStudentUser?.id === updatedUser.id) {
      setActiveStudentUser(updatedUser);
    }
    showToast(`Datos actualizados para ${updatedUser.name}.`);
  };

  const handleToggleUserStatus = (userId: string) => {
    setUsers(prev => prev.map(u => {
      if (u.id === userId) {
        const nextStatus = u.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
        showToast(`Estado de ${u.name} cambiado a: ${nextStatus === 'ACTIVE' ? 'Activo' : 'Baja Temporal'}`);
        return { ...u, status: nextStatus };
      }
      return u;
    }));
  };

  const handleDeleteUser = (userId: string) => {
    setUsers(prev => prev.filter(u => u.id !== userId));
    showToast('Usuario colaborador eliminado.');
  };

  // Course Handlers
  const handleAddCourse = (newCourse: Course) => {
    setCourses(prev => [newCourse, ...prev]);
    // Ensure all companies automatically get access to newly uploaded trainings
    setCompanies(prev => prev.map(comp => ({
      ...comp,
      assignedCourseIds: comp.assignedCourseIds.includes(newCourse.id)
        ? comp.assignedCourseIds
        : [...comp.assignedCourseIds, newCourse.id]
    })));
    showToast(`Capacitación "${newCourse.title}" creada y habilitada automáticamente para todas las empresas.`);
  };

  const handleToggleCoursePublish = (courseId: string) => {
    setCourses(prev => prev.map(c => {
      if (c.id === courseId) {
        const nextPub = !c.isPublished;
        showToast(`Curso "${c.title}" marcado como ${nextPub ? 'Publicado' : 'Borrador'}.`);
        return { ...c, isPublished: nextPub };
      }
      return c;
    }));
  };

  const handleUpdateCourse = (updatedCourse: Course) => {
    setCourses(prev => prev.map(c => c.id === updatedCourse.id ? updatedCourse : c));
    showToast(`Capacitación "${updatedCourse.title}" actualizada exitosamente.`);
  };

  const handleDeleteCourse = (courseId: string) => {
    setCourses(prev => prev.filter(c => c.id !== courseId));
    showToast('Capacitación eliminada del catálogo.');
  };

  // Filter student-specific certificates
  const studentCertificates = certificates.filter(c => c.userId === currentUser.id);

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col selection:bg-indigo-500 selection:text-white">
      
      {/* Top Main Navigation */}
      <Navbar
        currentUser={currentUser}
        currentRole={isAdminRoute ? 'ADMIN' : currentRole}
        activeCompany={activeCompany}
        onSwitchRole={handleSwitchRole}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        isStudentLoggedIn={currentRole === 'STUDENT' && !!activeStudentUser}
        onLogoutStudent={handleStudentLogout}
        onOpenStudentLogin={handleOpenStudentLogin}
        onLogoutCompany={handleCompanyLogout}
        onOpenCompanyLogin={handleOpenCompanyLogin}
        isAdminRoute={isAdminRoute}
        isAdminAuthenticated={isAdminAuthenticated}
        onNavigateToAdmin={navigateToAdmin}
        onNavigateToPublic={navigateToPublic}
        onLogoutAdmin={handleAdminLogout}
      />

      {/* Floating Notification Toast */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl border border-slate-700 flex items-center gap-2.5 text-xs font-semibold animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main App Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        
        {/* ============================================================== */}
        {/* ISOLATED ADMIN PORTAL ROUTE (/admin)                           */}
        {/* ============================================================== */}
        {isAdminRoute ? (
          !isAdminAuthenticated ? (
            <AdminLoginView
              adminUser={adminUser}
              onLoginSuccess={handleAdminLoginSuccess}
              onReturnToPublic={() => navigateToPublic('STUDENT')}
              onOpenPasswordRecovery={(email) => handleOpenPasswordRecovery(email, 'ADMIN')}
            />
          ) : (
            <AdminDashboard
              users={users}
              courses={courses}
              enrollments={enrollments}
              certificates={certificates}
              companies={companies}
              trainingRequests={trainingRequests}
              activeSubtab={activeTab as any}
              onSubtabChange={(sub) => setActiveTab(sub)}
              onAddUser={handleAddUser}
              onUpdateUser={handleUpdateUser}
              onToggleUserStatus={handleToggleUserStatus}
              onDeleteUser={handleDeleteUser}
              onAddCourse={handleAddCourse}
              onUpdateCourse={handleUpdateCourse}
              onToggleCoursePublish={handleToggleCoursePublish}
              onDeleteCourse={handleDeleteCourse}
              onImpersonateStudent={(student) => {
                handleImpersonateStudent(student);
                navigateToPublic('STUDENT');
              }}
              onAddCompany={handleAddCompany}
              onUpdateCompany={handleUpdateCompany}
              onToggleCompanyStatus={handleToggleCompanyStatus}
              onDeleteCompany={handleDeleteCompany}
              onUpdateTrainingRequest={handleUpdateTrainingRequest}
              onImpersonateCompany={(company) => {
                handleImpersonateCompany(company);
                navigateToPublic('COMPANY');
              }}
              onOpenPasswordRecovery={(email, role) => handleOpenPasswordRecovery(email, role || 'ADMIN')}
            />
          )
        ) : (
          /* ============================================================== */
          /* PUBLIC PORTAL: EMPRESAS CLIENTES & ESTUDIANTES (/ OR /#...)     */
          /* ============================================================== */
          <>
            {/* VIEW 0: MODERN CORPORATE HOME LANDING PAGE */}
            {(activeTab === 'home' || (!activeTab && !activeStudentUser && !activeCompany)) && (
              <HomeView
                courses={courses}
                companies={companies}
                onExploreCourses={() => {
                  const el = document.getElementById('catalogo-cursos');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                onOpenStudentLogin={handleOpenStudentLogin}
                onOpenCompanyLogin={handleOpenCompanyLogin}
                onOpenPasswordRecovery={handleOpenPasswordRecovery}
                onRequestTraining={handleHomeTrainingRequest}
                onSelectCourse={(course) => setActiveModalCourse(course)}
                onNavigateToAdmin={navigateToAdmin}
              />
            )}

            {/* VIEW 0.2: STUDENT LOGIN WITH ASSIGNED EMAIL & PASSWORD */}
            {activeTab === 'student-login' && (
              <StudentLoginView
                users={users}
                onLoginSuccess={handleStudentLoginSuccess}
                onSwitchToCompany={() => navigateToPublic('COMPANY')}
                onOpenPasswordRecovery={(email) => handleOpenPasswordRecovery(email, 'STUDENT')}
              />
            )}

            {/* VIEW 0.5: COMPANY LOGIN PORTAL */}
            {activeTab === 'company-login' && (
              <CompanyLoginView
                companies={companies}
                onLoginSuccess={handleCompanyLoginSuccess}
                onSwitchToStudent={() => navigateToPublic('STUDENT')}
                onOpenPasswordRecovery={(email) => handleOpenPasswordRecovery(email, 'COMPANY')}
              />
            )}

            {/* VIEW 1: STUDENT CATALOG & COURSES */}
            {activeTab === 'student-courses' && activeStudentUser && (
              <StudentDashboard
                courses={courses.filter(c => c.isPublished)}
                enrollments={enrollments.filter(e => e.userId === activeStudentUser.id)}
                certificates={studentCertificates}
                studentName={activeStudentUser.name}
                studentUser={activeStudentUser}
                onOpenCourse={(course) => setActiveModalCourse(course)}
                onGoToStats={() => setActiveTab('student-stats')}
                onGoToProfile={() => setActiveTab('student-profile')}
              />
            )}

            {/* VIEW 2: STUDENT ANALYTICS & RECHARTS GRAPHS */}
            {activeTab === 'student-stats' && activeStudentUser && (
              <StudentStatsView
                courses={courses}
                enrollments={enrollments.filter(e => e.userId === activeStudentUser.id)}
                certificates={studentCertificates}
                studentName={activeStudentUser.name}
              />
            )}

            {/* VIEW 3: STUDENT DIPLOMAS PDF */}
            {activeTab === 'student-certs' && activeStudentUser && (
              <div className="space-y-6 animate-fadeIn">
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <span className="text-xs font-bold text-amber-600 uppercase tracking-wider bg-amber-50 px-2.5 py-1 rounded-md border border-amber-200">
                      Acreditaciones Oficiales
                    </span>
                    <h1 className="text-2xl font-black text-slate-900 mt-2">
                      Diplomas Obtenidos de {activeStudentUser.name}
                    </h1>
                    <p className="text-xs text-slate-500 mt-1">
                      Certificados digitales emitidos por completar el 100% del programa y obtener una calificación aprobatoria (&ge;80 pts).
                    </p>
                  </div>
                  <span className="text-xs font-bold text-slate-700 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200">
                    {studentCertificates.length} Diplomas Disponibles
                  </span>
                </div>

                {studentCertificates.length === 0 ? (
                  <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-3">
                    <Award className="w-12 h-12 text-slate-300 mx-auto" />
                    <h3 className="text-base font-bold text-slate-800">Aún no tienes diplomas emitidos</h3>
                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                      Completa el 100% de las lecciones de tus capacitaciones y aprueba las evaluaciones con al menos 80 puntos para desbloquear tus certificados.
                    </p>
                    <button
                      onClick={() => setActiveTab('student-courses')}
                      className="mt-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold"
                    >
                      Ir a Mis Capacitaciones
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {studentCertificates.map((cert) => (
                      <div
                        key={cert.id}
                        className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between relative overflow-hidden"
                      >
                        <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/10 rounded-bl-full pointer-events-none" />

                        <div>
                          <div className="flex items-center justify-between gap-2 mb-3">
                            <span className="font-mono text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                              {cert.certificateCode}
                            </span>
                            <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Aprobado ({cert.score} pts)
                            </span>
                          </div>

                          <h3 className="font-bold text-base text-slate-900">{cert.courseTitle}</h3>
                          <p className="text-xs text-slate-500 mt-1">
                            Carga horaria: <strong>{cert.durationHours} horas pedagógicas</strong>
                          </p>

                          <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-600 space-y-1">
                            <p><strong>Titular:</strong> {cert.studentName}</p>
                            <p><strong>Fecha de Emisión:</strong> {cert.issueDate}</p>
                            <p><strong>Instructor:</strong> {cert.instructorName}</p>
                          </div>
                        </div>

                        <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between flex-wrap gap-2">
                          <span className="text-[11px] text-slate-400">PDF Oficial • Validez Curricular HN</span>
                          <div className="flex items-center gap-2">
                            <button
                              id={`btn-view-diploma-tab-${cert.id}`}
                              onClick={() => setSelectedAppDiplomaCert(cert)}
                              className="px-3 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-xl shadow-md transition-all flex items-center gap-1.5"
                              title="Ver documento oficial de diploma con campos editables"
                            >
                              <Award className="w-4 h-4" />
                              Ver Diploma Oficial
                            </button>
                            <button
                              onClick={() => generateCertificatePDF(cert)}
                              className="px-3 py-2 bg-slate-900 hover:bg-indigo-600 text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center gap-1.5"
                              title="Descargar directamente en PDF"
                            >
                              <Download className="w-4 h-4" />
                              PDF
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* VIEW 3.5: STUDENT PROFILE & AVATAR EDITOR (WITH LOGOUT) */}
            {activeTab === 'student-profile' && activeStudentUser && (
              <StudentProfileView
                user={activeStudentUser}
                certificates={studentCertificates}
                enrollments={enrollments.filter(e => e.userId === activeStudentUser.id)}
                onUpdateProfile={handleUpdateStudentProfile}
                onGoToCourses={() => setActiveTab('student-courses')}
                onLogout={handleStudentLogout}
                onOpenPasswordRecovery={(email) => handleOpenPasswordRecovery(email, 'STUDENT')}
              />
            )}

            {/* VIEW 4.5: COMPANY DASHBOARD (PORTAL CORPORATIVO) */}
            {(activeTab === 'company-dashboard' || activeTab === 'company-users' || activeTab === 'company-courses' || activeTab === 'company-requests' || activeTab === 'company-certs') && activeCompany && (
              <CompanyDashboard
                company={activeCompany}
                users={users}
                courses={courses}
                enrollments={enrollments}
                certificates={certificates}
                trainingRequests={trainingRequests}
                currentSubtab={activeTab}
                onSelectSubtab={(tab) => setActiveTab(tab)}
                onAddUser={handleAddUser}
                onUpdateUser={handleUpdateUser}
                onToggleUserStatus={handleToggleUserStatus}
                onDeleteUser={handleDeleteUser}
                onCreateTrainingRequest={handleCreateTrainingRequest}
                onLogout={handleCompanyLogout}
                onOpenCourse={(course) => setActiveModalCourse(course)}
                onOpenPasswordRecovery={(email) => handleOpenPasswordRecovery(email, 'COMPANY')}
              />
            )}

            {/* VIEW 5: TECHNICAL BLUEPRINT & ARCHITECTURE SPECIFICATION */}
            {activeTab === 'blueprint' && (
              <ArchitectureDocView />
            )}
          </>
        )}

      </main>

      {/* Interactive Video Player & Google Forms Classroom Modal */}
      {activeModalCourse && (
        <CoursePlayerModal
          course={activeModalCourse}
          enrollment={enrollments.find(e => e.courseId === activeModalCourse.id && e.userId === currentUser.id)}
          studentName={currentUser.name}
          studentId={currentUser.id}
          certificates={certificates.filter(c => c.userId === currentUser.id)}
          onClose={() => setActiveModalCourse(null)}
          onUpdateEnrollment={handleUpdateEnrollment}
          onIssueCertificate={handleIssueCertificate}
        />
      )}

      {/* Interactive Official Diploma Document Modal for Student Diplomas Tab */}
      {selectedAppDiplomaCert && (
        <DiplomaModal
          certificate={selectedAppDiplomaCert}
          isOpen={!!selectedAppDiplomaCert}
          onClose={() => setSelectedAppDiplomaCert(null)}
          canEdit={true}
        />
      )}

      {/* Corporate Footer with PDF Contact, Social & Brand Info */}
      <Footer
        onNavigateToHome={() => {
          setActiveTab('home');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNavigateToCourses={() => {
          setActiveTab('home');
          setTimeout(() => {
            const el = document.getElementById('catalogo-cursos');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          }, 100);
        }}
        onNavigateToStudentLogin={handleOpenStudentLogin}
        onNavigateToCompanyLogin={handleOpenCompanyLogin}
        onOpenPasswordRecovery={() => handleOpenPasswordRecovery()}
        onNavigateToAdmin={navigateToAdmin}
      />

      {/* Global Multi-Profile Password Recovery Modal */}
      <PasswordRecoveryModal
        isOpen={isRecoveryModalOpen}
        onClose={() => setIsRecoveryModalOpen(false)}
        initialRole={recoveryModalRole}
        initialEmail={recoveryModalEmail}
        users={users}
        companies={companies}
        onResetUserPassword={handleResetUserPassword}
        onResetCompanyPassword={handleResetCompanyPassword}
        onSuccessRedirect={handleRecoverySuccessRedirect}
      />

    </div>
  );
}
