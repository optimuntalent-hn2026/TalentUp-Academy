import React from 'react';
import { 
  ShieldCheck, 
  UserCheck, 
  BarChart3, 
  BookOpen, 
  Award, 
  FileCode2, 
  Users,
  LogOut,
  LogIn,
  UserCog,
  Building2,
  FileQuestion,
  Lock,
  ArrowLeft,
  ExternalLink,
  Home
} from 'lucide-react';
import { User, UserRole, Company } from '../types';

interface NavbarProps {
  currentUser: User;
  currentRole: UserRole;
  activeCompany: Company | null;
  onSwitchRole: (role: UserRole) => void;
  activeTab: string;
  onSelectTab: (tab: string) => void;
  isStudentLoggedIn: boolean;
  onLogoutStudent: () => void;
  onOpenStudentLogin: () => void;
  onLogoutCompany: () => void;
  onOpenCompanyLogin: () => void;
  isAdminRoute?: boolean;
  isAdminAuthenticated?: boolean;
  onNavigateToAdmin?: () => void;
  onNavigateToPublic?: (role?: 'STUDENT' | 'COMPANY') => void;
  onLogoutAdmin?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  currentRole,
  activeCompany,
  onSwitchRole,
  activeTab,
  onSelectTab,
  isStudentLoggedIn,
  onLogoutStudent,
  onOpenStudentLogin,
  onLogoutCompany,
  onOpenCompanyLogin,
  isAdminRoute = false,
  isAdminAuthenticated = false,
  onNavigateToAdmin,
  onNavigateToPublic,
  onLogoutAdmin,
}) => {
  const isAdmin = currentRole === 'ADMIN';
  const isCompany = currentRole === 'COMPANY';
  const isStudent = currentRole === 'STUDENT';

  return (
    <header className="sticky top-0 z-40 bg-slate-900 border-b border-slate-800 text-white shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Brand Logo & Tag */}
          <div 
            className="flex items-center gap-3 cursor-pointer shrink-0" 
            onClick={() => {
              if (isAdmin) onSelectTab('admin-kpis');
              else onSelectTab('home');
            }}
            title="Ir a Inicio"
          >
            <div className="h-11 w-11 rounded-xl overflow-hidden bg-white flex items-center justify-center shadow-md shadow-indigo-500/10 border border-slate-700/60 p-0.5 shrink-0">
              <img
                src="/logo_ot.jpg"
                alt="TalentUp Academy by Optimun Talent Logo"
                className="w-full h-full object-contain rounded-lg"
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-base sm:text-lg tracking-tight bg-gradient-to-r from-white via-slate-100 to-indigo-200 bg-clip-text text-transparent leading-none">
                  TalentUp Academy
                </span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-700/50 uppercase tracking-wider">
                  LMS v2.7
                </span>
              </div>
              <span className="block text-[10px] font-bold tracking-wider text-amber-300/90 mt-0.5">
                by Optimun Talent
              </span>
            </div>
          </div>

          {/* Center Navigation Links */}
          <nav className="hidden xl:flex items-center gap-1 bg-slate-800/60 p-1 rounded-xl border border-slate-700/60">
            {!isAdminRoute && (
              <button
                id="nav-home"
                onClick={() => onSelectTab('home')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  activeTab === 'home'
                    ? 'bg-blue-600 text-white shadow-sm font-bold'
                    : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
                }`}
              >
                <Home className="w-3.5 h-3.5" />
                Inicio
              </button>
            )}
            {isAdminRoute ? (
              isAdminAuthenticated ? (
                <>
                  <button
                    id="nav-admin-kpis"
                    onClick={() => onSelectTab('admin-kpis')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      activeTab === 'admin-kpis'
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
                    }`}
                  >
                    <BarChart3 className="w-3.5 h-3.5" />
                    Métricas Globales
                  </button>
                  <button
                    id="nav-admin-users"
                    onClick={() => onSelectTab('admin-users')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      activeTab === 'admin-users'
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    Estudiantes
                  </button>
                  <button
                    id="nav-admin-companies"
                    onClick={() => onSelectTab('admin-companies')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      activeTab === 'admin-companies'
                        ? 'bg-blue-600 text-white shadow-sm font-bold'
                        : 'text-blue-300 hover:text-white hover:bg-blue-900/40'
                    }`}
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    Empresas Clientes
                  </button>
                  <button
                    id="nav-admin-courses"
                    onClick={() => onSelectTab('admin-courses')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      activeTab === 'admin-courses'
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
                    }`}
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Gestión Cursos
                  </button>
                  <button
                    id="nav-admin-certs"
                    onClick={() => onSelectTab('admin-certs')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      activeTab === 'admin-certs'
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
                    }`}
                  >
                    <Award className="w-3.5 h-3.5" />
                    Certificados
                  </button>
                  <button
                    id="nav-blueprint"
                    onClick={() => onSelectTab('blueprint')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      activeTab === 'blueprint'
                        ? 'bg-amber-500 text-slate-950 shadow-sm font-bold'
                        : 'text-amber-400 hover:text-amber-200 hover:bg-amber-950/40 border border-amber-500/30'
                    }`}
                    title="Ver Modelo E/R SQL, Endpoints REST, Snippet PDF y Arquitectura"
                  >
                    <FileCode2 className="w-3.5 h-3.5" />
                    Blueprint
                  </button>
                </>
              ) : (
                <div className="flex items-center gap-2 px-3 py-1 text-xs text-amber-300">
                  <Lock className="w-3.5 h-3.5 text-amber-400" />
                  <span>Área Restringida de Administración • Autenticación Requerida</span>
                </div>
              )
            ) : isCompany ? (
              activeCompany ? (
                <>
                  <button
                    id="nav-company-dashboard"
                    onClick={() => onSelectTab('company-dashboard')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      activeTab === 'company-dashboard'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
                    }`}
                  >
                    <BarChart3 className="w-3.5 h-3.5" />
                    Dashboard & Notas
                  </button>
                  <button
                    id="nav-company-courses"
                    onClick={() => onSelectTab('company-courses')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      activeTab === 'company-courses'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
                    }`}
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Capacitaciones
                  </button>
                  <button
                    id="nav-company-users"
                    onClick={() => onSelectTab('company-users')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      activeTab === 'company-users'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    Colaboradores
                  </button>
                  <button
                    id="nav-company-requests"
                    onClick={() => onSelectTab('company-requests')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      activeTab === 'company-requests'
                        ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                        : 'text-amber-300 hover:text-white hover:bg-amber-950/40'
                    }`}
                  >
                    <FileQuestion className="w-3.5 h-3.5" />
                    Solicitar Capacitación
                  </button>
                  <button
                    id="nav-company-certs"
                    onClick={() => onSelectTab('company-certs')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      activeTab === 'company-certs'
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
                    }`}
                  >
                    <Award className="w-3.5 h-3.5" />
                    Diplomas Equipo
                  </button>
                </>
              ) : (
                <button
                  id="nav-company-login"
                  onClick={() => onSelectTab('company-login')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    activeTab === 'company-login'
                      ? 'bg-blue-600 text-white shadow-sm font-bold'
                      : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5" />
                  Acceso Empresa (Portal Corporativo)
                </button>
              )
            ) : isStudentLoggedIn ? (
              <>
                <button
                  id="nav-student-courses"
                  onClick={() => onSelectTab('student-courses')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    activeTab === 'student-courses'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Mis Capacitaciones
                </button>
                <button
                  id="nav-student-stats"
                  onClick={() => onSelectTab('student-stats')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    activeTab === 'student-stats'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
                  }`}
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  Mis Estadísticas & Notas
                </button>
                <button
                  id="nav-student-certs"
                  onClick={() => onSelectTab('student-certs')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    activeTab === 'student-certs'
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
                  }`}
                >
                  <Award className="w-3.5 h-3.5" />
                  Mis Diplomas PDF
                </button>
                <button
                  id="nav-student-profile"
                  onClick={() => onSelectTab('student-profile')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    activeTab === 'student-profile'
                      ? 'bg-indigo-600 text-white shadow-sm font-bold'
                      : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
                  }`}
                  title="Editar perfil, fotografía y datos personales"
                >
                  <UserCog className="w-3.5 h-3.5" />
                  Mi Perfil
                </button>
              </>
            ) : (
              <button
                id="nav-student-login"
                onClick={() => onSelectTab('student-login')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'student-login'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
                }`}
              >
                <LogIn className="w-3.5 h-3.5" />
                Acceso Estudiante (Correo y Contraseña)
              </button>
            )}

            {/* Architecture Blueprint Documentation tab only in public or non-admin when relevant */}
            {!isAdminRoute && (
              <button
                id="nav-blueprint"
                onClick={() => onSelectTab('blueprint')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === 'blueprint'
                    ? 'bg-amber-500 text-slate-950 shadow-sm font-bold'
                    : 'text-amber-400 hover:text-amber-200 hover:bg-amber-950/40 border border-amber-500/30'
                }`}
                title="Ver Modelo E/R SQL, Endpoints REST, Snippet PDF y Arquitectura"
              >
                <FileCode2 className="w-3.5 h-3.5" />
                Blueprint
              </button>
            )}
          </nav>

          {/* Right Action: Header Actions */}
          <div className="flex items-center">
            {isAdminRoute ? (
              isAdminAuthenticated ? (
                <div className="flex items-center gap-2.5">
                  <div className="hidden lg:flex items-center gap-1.5 px-3 py-1 rounded-xl bg-indigo-950/80 border border-indigo-700/50 text-indigo-300 text-xs">
                    <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
                    <span className="font-mono text-[11px] font-bold text-slate-200">optimuntalent@gmail.com</span>
                    <span className="text-[9px] bg-indigo-900 text-indigo-200 px-1.5 py-0.5 rounded font-sans font-bold">Admin</span>
                  </div>

                  <button
                    onClick={() => onNavigateToPublic?.('STUDENT')}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-semibold border border-slate-700 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
                    title="Ver Portal Público de Clientes (Empresas y Estudiantes)"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Portal Clientes</span>
                  </button>

                  <button
                    onClick={onLogoutAdmin}
                    className="px-3 py-1.5 rounded-xl bg-rose-950/70 hover:bg-rose-900 text-rose-300 hover:text-white text-xs font-bold border border-rose-800/60 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
                    title="Cerrar sesión de Administrador"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Cerrar Sesión</span>
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onNavigateToPublic?.('STUDENT')}
                    className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-bold border border-slate-700 transition-all flex items-center gap-2 cursor-pointer shadow-sm"
                  >
                    <ArrowLeft className="w-3.5 h-3.5 text-slate-400" />
                    <span>Volver a Empresas / Estudiantes</span>
                  </button>
                </div>
              )
            ) : (
              /* Public Portal Role Switcher: ONLY Empresas and Estudiante */
              <div className="flex items-center bg-slate-800 p-0.5 rounded-xl border border-slate-700 text-xs">
                <button
                  id="btn-switch-company"
                  onClick={() => onSwitchRole('COMPANY')}
                  className={`flex items-center gap-1 px-3 py-1 rounded-lg font-medium transition-all cursor-pointer ${
                    isCompany
                      ? 'bg-blue-600 text-white shadow font-bold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                  title="Acceso para Empresas (Gestión de Colaboradores y Cursos)"
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>Empresas</span>
                </button>

                <button
                  id="btn-switch-student"
                  onClick={() => onSwitchRole('STUDENT')}
                  className={`flex items-center gap-1 px-3 py-1 rounded-lg font-medium transition-all cursor-pointer ${
                    isStudent
                      ? 'bg-emerald-600 text-white shadow font-bold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                  title="Cambiar a vista de Estudiante"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>Estudiante</span>
                </button>
              </div>
            )}
          </div>

        </div>
      </div>
    </header>
  );
};
