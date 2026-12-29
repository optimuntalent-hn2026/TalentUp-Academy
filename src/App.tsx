import React, { useState, useEffect, useRef } from 'react';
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
import {
  calculateExpirationDate,
  formatDateToISO,
} from './utils/dateUtils';

import { getDiplomaDesignConfig, saveDiplomaDesignConfig } from './utils/diplomaDesignStorage';
import { useFirebase } from './context/FirebaseContext';
import {
  fetchPublishedCourses,
  fetchDiplomaDesignFromFirestore,
  fetchAllCoursesAdmin,
  upsertCourseDoc,
  updateCourseDoc,
  deleteCourseDoc,
    fetchAllUsersAdmin,
  fetchUsersForCompany,
  resolveOrCreateUserForGoogleAuth,
  fetchExistingStudentProfile,
  createUserDoc,
  updateUserDoc,
  
    updateStudentMembershipDoc,
  deleteUserDoc,
  fetchAllCompaniesAdmin,
  createCompanyDoc,
  updateCompanyDoc,
  deleteCompanyDoc,
  fetchAllEnrollmentsAdmin,
  fetchEnrollmentsForCompany,
  fetchMyEnrollments,
  upsertEnrollmentDoc,
  fetchAllCertificatesAdmin,
  fetchCertificatesForCompany,
  fetchMyCertificates,
  upsertCertificateDoc,
  fetchTrainingRequestsForCompany,
  createTrainingRequestDoc,
  updateTrainingRequestDoc,
  subscribeTrainingRequestsAdmin,
  seedLmsCatalogAndDemoData,
} from './services/firestoreLmsService';
import { sendAutomatedEmail, EmailTemplateParams, PLATFORM_URL } from './services/emailService';
import { Award, Download, BookOpen, CheckCircle2, AlertCircle, LogIn, Lock, ShieldCheck, KeyRound, X } from 'lucide-react';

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

  // Quick feedback toast (supports success & error states)
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const welcomedUserIdsRef = useRef<Set<string>>(new Set());
  const [isSeedingFirestore, setIsSeedingFirestore] = useState<boolean>(false);
  const syncedCourseIdsRef = useRef<Set<string>>(new Set());

  const {
    firebaseUser,
    authReady,
    isVerifiedAdminUser,
    signInWithGoogle,
    signOutFirebase,
  } = useFirebase();

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ message: msg, type });
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => setToast(null), 5000);
  };

  // Non-blocking EmailJS helper with try/catch and on-screen notification
  const dispatchAutomatedEmailWithNotification = async (
    params: EmailTemplateParams,
    successToast: string,
    errorPrefix: string
  ) => {
    try {
      const result = await sendAutomatedEmail(params);
      if (result.success) {
        showToast(successToast, 'success');
      } else {
        showToast(
          `${errorPrefix}: ${result.error || 'Error al enviar correo con EmailJS.'}`,
          'error'
        );
      }
    } catch (err: any) {
      showToast(
        `${errorPrefix}: ${err?.message || 'Error inesperado al enviar correo.'}`,
        'error'
      );
    }
  };

  // Load public catalog & institutional diploma design from Firestore on startup
  useEffect(() => {
    let cancelled = false;
    fetchPublishedCourses()
      .then((remoteCourses) => {
        if (cancelled || remoteCourses.length === 0) return;
        remoteCourses.forEach((c) => syncedCourseIdsRef.current.add(c.id));
        setCourses((prev) => {
          const drafts = prev.filter((c) => !c.isPublished);
          const mergedIds = new Set(remoteCourses.map((c) => c.id));
          return [...remoteCourses, ...drafts.filter((d) => !mergedIds.has(d.id))];
        });
      })
      .catch((err) => {
        console.error('Error fetching public courses from Firestore:', err);
      });

    fetchDiplomaDesignFromFirestore()
      .then((remoteDesign) => {
        if (!cancelled && remoteDesign) {
          saveDiplomaDesignConfig(remoteDesign);
        }
      })
      .catch((err) => {
        console.error('Error fetching diploma design from Firestore:', err);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Load role-scoped Firestore data whenever Firebase Auth state settles
  useEffect(() => {
    if (!authReady || !firebaseUser || !firebaseUser.emailVerified) {
      return;
    }

    let cancelled = false;
    let unsubscribeRequests: (() => void) | undefined;

    if (isVerifiedAdminUser) {
      if (isAdminRoute) {
        setIsAdminAuthenticated(true);
        try {
          sessionStorage.setItem('optimum_admin_auth', 'true');
        } catch {
          // Ignore storage error
        }
        setCurrentRole('ADMIN');
        setActiveTab((prev) => (prev.startsWith('admin-') ? prev : 'admin-kpis'));
      }

      Promise.all([
        fetchAllCoursesAdmin(),
        fetchAllUsersAdmin(),
        fetchAllCompaniesAdmin(),
        fetchAllEnrollmentsAdmin(),
        fetchAllCertificatesAdmin(),
      ])
        .then(([remoteCourses, remoteUsers, remoteCompanies, remoteEnrollments, remoteCerts]) => {
          if (cancelled) return;
          if (remoteCourses.length > 0) {
            remoteCourses.forEach((c) => syncedCourseIdsRef.current.add(c.id));
            setCourses(remoteCourses);
          }
          if (remoteUsers.length > 0) {
            setUsers((prev) => {
              const adminFallback = prev.find((u) => u.role === 'ADMIN');
              const hasAdmin = remoteUsers.some((u) => u.role === 'ADMIN');
              return hasAdmin || !adminFallback ? remoteUsers : [adminFallback, ...remoteUsers];
            });
          }
          if (remoteCompanies.length > 0) {
            setCompanies(remoteCompanies);
          }
          if (remoteEnrollments.length > 0) {
            setEnrollments(remoteEnrollments);
          }
          if (remoteCerts.length > 0) {
            setCertificates(remoteCerts);
          }
        })
        .catch((err) => {
          console.error('Error loading Admin collections from Firestore:', err);
        });

      unsubscribeRequests = subscribeTrainingRequestsAdmin((remoteReqs) => {
        if (!cancelled && remoteReqs.length > 0) {
          setTrainingRequests(remoteReqs);
        }
      });
    } else {
  const publishedIds = courses
    .filter((c) => c.isPublished)
    .map((c) => c.id);

  const isEmailPasswordUser = firebaseUser.providerData.some(
    (provider) => provider.providerId === 'password'
  );

  const profilePromise = isEmailPasswordUser
    ? fetchExistingStudentProfile(
        firebaseUser.uid,
        firebaseUser.email || ''
      ).then((user) => ({
        user,
        matchedCompany: null,
        isNewUser: false
      }))
    : resolveOrCreateUserForGoogleAuth(
        firebaseUser.uid,
        firebaseUser.email || '',
        firebaseUser.displayName || '',
        firebaseUser.photoURL || '',
        publishedIds
      );

  profilePromise
    .then(async ({ user: resolvedUser, matchedCompany, isNewUser }) => {
      if (cancelled) return;

      if (!resolvedUser) {
        console.error(
          'No se encontró un perfil autorizado para el usuario autenticado.'
        );
        return;
      }
          if (isNewUser && resolvedUser.email && !welcomedUserIdsRef.current.has(resolvedUser.id)) {
            welcomedUserIdsRef.current.add(resolvedUser.id);
            void dispatchAutomatedEmailWithNotification(
              {
                to_email: resolvedUser.email,
                user_name: resolvedUser.name,
                subject: '¡Bienvenido(a) a TalentUp Academy by Optimun Talent! Registro Completado',
                message: `Hola ${resolvedUser.name},\n\nTu registro en TalentUp Academy by Optimun Talent se completó exitosamente con el correo ${resolvedUser.email}.\n\nYa puedes acceder al campus virtual, explorar tus capacitaciones asignadas, rendir evaluaciones en línea y descargar tus diplomas oficiales con código QR.\n\nIngresa a la plataforma aquí: ${PLATFORM_URL}\n\nAtentamente,\nDirección Académica | TalentUp Academy by Optimun Talent`,
              },
              `Correo de bienvenida enviado a ${resolvedUser.email}.`,
              'Registro completado, pero no se pudo enviar el correo de bienvenida'
            );
          }

          if (resolvedUser.role === 'COMPANY' && matchedCompany && matchedCompany.status === 'ACTIVE') {
            setCompanies((prev) => {
              const exists = prev.some((c) => c.id === matchedCompany.id);
              return exists
                ? prev.map((c) => (c.id === matchedCompany.id ? matchedCompany : c))
                : [matchedCompany, ...prev];
            });
            setActiveCompany((prev) => prev || matchedCompany);

            const [compUsers, compEnrollments, compCerts, compReqs] = await Promise.all([
              fetchUsersForCompany(matchedCompany.id),
              fetchEnrollmentsForCompany(matchedCompany.id),
              fetchCertificatesForCompany(matchedCompany.id),
              fetchTrainingRequestsForCompany(matchedCompany.id),
            ]);
            if (cancelled) return;
            if (compUsers.length > 0) setUsers(compUsers);
            if (compEnrollments.length > 0) setEnrollments(compEnrollments);
            if (compCerts.length > 0) setCertificates(compCerts);
            if (compReqs.length > 0) setTrainingRequests(compReqs);
          } else {
            setUsers((prev) => {
              const exists = prev.some((u) => u.id === resolvedUser.id);
              return exists
                ? prev.map((u) => (u.id === resolvedUser.id ? resolvedUser : u))
                : [resolvedUser, ...prev];
            });
            setActiveStudentUser((prev) => prev || resolvedUser);

            const [myEnrollments, myCerts] = await Promise.all([
              fetchMyEnrollments(firebaseUser.uid, resolvedUser.email),
              fetchMyCertificates(firebaseUser.uid, resolvedUser.email),
            ]);
            if (cancelled) return;
            if (myEnrollments.length > 0) {
              setEnrollments((prev) => {
                const map = new Map(prev.map((e) => [e.id, e]));
                myEnrollments.forEach((e) => map.set(e.id, e));
                return Array.from(map.values());
              });
            }
            if (myCerts.length > 0) {
              setCertificates((prev) => {
                const map = new Map(prev.map((c) => [c.id, c]));
                myCerts.forEach((c) => map.set(c.id, c));
                return Array.from(map.values());
              });
            }
          }
        })
        .catch((err) => {
          console.error('Error hydrating Google user session from Firestore:', err);
        });
    }

    return () => {
      cancelled = true;
      if (unsubscribeRequests) unsubscribeRequests();
    };
  }, [authReady, firebaseUser, isVerifiedAdminUser, isAdminRoute]);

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
    setUsers(prev => prev.map(u => {
      if (u.id === userId) {
        const updated = { ...u, temporaryPassword: newPassword };
        if (isVerifiedAdminUser && u.role !== 'ADMIN') {
          updateUserDoc(updated, false).catch((err) =>
            console.error('Error updating user password in Firestore:', err)
          );
        }
        return updated;
      }
      return u;
    }));
    showToast('Contraseña restablecida exitosamente. Ya puedes iniciar sesión con tu nueva clave.');
  };

  const handleResetCompanyPassword = (companyId: string, newPassword: string) => {
    setCompanies(prev => prev.map(c => {
      if (c.id === companyId) {
        const updated = { ...c, temporaryPassword: newPassword };
        if (isVerifiedAdminUser) {
          updateCompanyDoc(updated).catch((err) =>
            console.error('Error updating company password in Firestore:', err)
          );
        }
        return updated;
      }
      return c;
    }));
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
    if (firebaseUser) {
      signOutFirebase();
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

  // Validar suscripción mensual del estudiante
const hasActiveStudentSubscription = (user: User): boolean => {
  if (user.role !== 'STUDENT') return false;

  if (user.status !== 'ACTIVE') return false;

  if (!user.accessExpiresAt) return false;

  // Comprobar formato YYYY-MM-DD
  const expirationDate = user.accessExpiresAt.slice(0, 10);

  if (!/^\d{4}-\d{2}-\d{2}$/.test(expirationDate)) {
    return false;
  }

  const today = new Date().toLocaleDateString('en-CA', {
    timeZone: 'America/Tegucigalpa'
  });

  return today <= expirationDate;
};
  // Student Authentication Handlers
  const handleStudentLoginSuccess = (user: User) => {
    setActiveStudentUser(user);
    setCurrentRole('STUDENT');
    setIsAdminRoute(false);
    setActiveTab('student-courses');
    showToast(`¡Bienvenido(a), ${user.name}! Sesión iniciada.`);
  };

  const handleGoogleStudentLogin = async () => {
    const signedUser = await signInWithGoogle();
    if (!signedUser || !signedUser.email) return;

    try {
      const publishedIds = courses.filter((c) => c.isPublished).map((c) => c.id);
      const { user: resolvedUser, isNewUser } = await resolveOrCreateUserForGoogleAuth(
        signedUser.uid,
        signedUser.email,
        signedUser.displayName || '',
        signedUser.photoURL || '',
        publishedIds
      );
      if (resolvedUser.status === 'INACTIVE') {
        await signOutFirebase();
        showToast('Tu cuenta se encuentra temporalmente inactiva. Contacta al Administrador Maestro.', 'error');
        return;
      }
      setUsers((prev) => {
        const exists = prev.some((u) => u.id === resolvedUser.id);
        return exists ? prev.map((u) => (u.id === resolvedUser.id ? resolvedUser : u)) : [resolvedUser, ...prev];
      });
      handleStudentLoginSuccess(resolvedUser);
      if (isNewUser && resolvedUser.email && !welcomedUserIdsRef.current.has(resolvedUser.id)) {
        welcomedUserIdsRef.current.add(resolvedUser.id);
        void dispatchAutomatedEmailWithNotification(
          {
            to_email: resolvedUser.email,
            user_name: resolvedUser.name,
            subject: '¡Bienvenido(a) a TalentUp Academy by Optimun Talent! Registro Completado',
            message: `Hola ${resolvedUser.name},\n\nTu registro en TalentUp Academy by Optimun Talent se completó exitosamente con el correo ${resolvedUser.email}.\n\nYa puedes ingresar a tus cursos virtuales y obtener tus diplomas oficiales.\n\nIngresa a la plataforma aquí: ${PLATFORM_URL}\n\nAtentamente,\nDirección Académica | TalentUp Academy by Optimun Talent`,
          },
          `Correo de bienvenida enviado a ${resolvedUser.email}.`,
          'Registro completado, pero no se pudo enviar el correo de bienvenida'
        );
      }
    } catch (err) {
      console.error('Error signing in student with Google:', err);
      showToast('No se pudo completar el inicio de sesión con Google.', 'error');
    }
  };

  const handleStudentLogout = () => {
    setActiveStudentUser(null);
    setCurrentRole('STUDENT');
    setIsAdminRoute(false);
    setActiveTab('student-login');
    if (firebaseUser) {
      signOutFirebase();
    }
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

  const handleGoogleCompanyLogin = async () => {
    const signedUser = await signInWithGoogle();
    if (!signedUser || !signedUser.email) return;

    try {
      const publishedIds = courses.filter((c) => c.isPublished).map((c) => c.id);
      const { matchedCompany } = await resolveOrCreateUserForGoogleAuth(
        signedUser.uid,
        signedUser.email,
        signedUser.displayName || '',
        signedUser.photoURL || '',
        publishedIds
      );
      if (!matchedCompany) {
        await signOutFirebase();
        showToast(`El correo "${signedUser.email}" no está registrado como empresa cliente activa en Firestore.`);
        return;
      }
      if (matchedCompany.status === 'INACTIVE') {
        await signOutFirebase();
        showToast(`La cuenta de "${matchedCompany.name}" está inactiva.`);
        return;
      }
      setCompanies((prev) => {
        const exists = prev.some((c) => c.id === matchedCompany.id);
        return exists ? prev.map((c) => (c.id === matchedCompany.id ? matchedCompany : c)) : [matchedCompany, ...prev];
      });
      handleCompanyLoginSuccess(matchedCompany);
    } catch (err) {
      console.error('Error signing in company with Google:', err);
      showToast('No se pudo validar tu cuenta corporativa con Google.');
    }
  };

  const handleCompanyLogout = () => {
    setActiveCompany(null);
    setCurrentRole('COMPANY');
    setActiveTab('company-login');
    if (firebaseUser) {
      signOutFirebase();
    }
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

  // Explicit Admin Seed Action for Firestore
  const handleSeedFirestore = async () => {
    if (!isVerifiedAdminUser) {
      showToast('Debes iniciar sesión con la cuenta Google del Administrador Maestro (optimuntalent@gmail.com) para sincronizar en Firestore.');
      return;
    }
    setIsSeedingFirestore(true);
    try {
      await seedLmsCatalogAndDemoData({
        courses,
        companies,
        users,
        enrollments,
        certificates,
        trainingRequests,
        diplomaDesign: getDiplomaDesignConfig(),
      });
      courses.forEach((c) => syncedCourseIdsRef.current.add(c.id));
      showToast('¡Catálogo, empresas, estudiantes, inscripciones y diplomas sincronizados en Firestore!');
    } catch (err) {
      console.error('Error seeding Firestore:', err);
      showToast('Ocurrió un error al sincronizar los datos en Firestore.');
    } finally {
      setIsSeedingFirestore(false);
    }
  };

  // Company CRUD & Request Operations
  const handleAddCompany = (newCompany: Company) => {
    // For demo companies, strictly preserve the demo courses chosen by Admin (up to 3)
    if (newCompany.isDemo) {
      setCompanies(prev => [newCompany, ...prev]);
      if (isVerifiedAdminUser) {
        createCompanyDoc(newCompany).catch((err) =>
          console.error('Error saving demo company to Firestore:', err)
        );
      }
      showToast(`Demostración para "${newCompany.name}" creada exitosamente (4 días, ${newCompany.assignedCourseIds.length} cursos).`);
      void dispatchAutomatedEmailWithNotification(
        {
          to_email: newCompany.email,
          user_name: newCompany.contactName || newCompany.name,
          subject: `Acceso Demo Corporativa Activado (4 Días): ${newCompany.name} - TalentUp Academy`,
          message: `Estimado(a) ${newCompany.contactName || newCompany.name},\n\nHemos habilitado el acceso de Demostración Corporativa (4 días / ${newCompany.assignedCourseIds.length} capacitaciones oficiales) para ${newCompany.name}.\n\nDatos de acceso al Portal de Empresas:\n• Enlace de la plataforma: ${PLATFORM_URL}\n• Correo: ${newCompany.email}\n• Vigencia hasta: ${newCompany.accessExpiresAt || '4 días a partir de hoy'}\n\nAtentamente,\nDirección Académica | TalentUp Academy by Optimun Talent`,
        },
        `Correo de activación Demo enviado a ${newCompany.email}.`,
        'Demo creada, pero falló el envío del correo de notificación'
      );
      return;
    }

    // Ensure all platform courses are assigned automatically to regular client companies
    const allCourseIds = courses.map(c => c.id);
    const companyWithAllCourses: Company = {
      ...newCompany,
      assignedCourseIds: Array.from(new Set([...(newCompany.assignedCourseIds || []), ...allCourseIds])),
    };
    setCompanies(prev => [companyWithAllCourses, ...prev]);
    if (isVerifiedAdminUser) {
      createCompanyDoc(companyWithAllCourses).catch((err) =>
        console.error('Error saving company to Firestore:', err)
      );
    }
    showToast(`Empresa "${newCompany.name}" registrada con acceso automático a todas las capacitaciones.`);
    void dispatchAutomatedEmailWithNotification(
      {
        to_email: companyWithAllCourses.email,
        user_name: companyWithAllCourses.contactName || companyWithAllCourses.name,
        subject: `Bienvenida Corporativa: Portal de Empresas Habilitado para ${companyWithAllCourses.name}`,
        message: `Estimado(a) ${companyWithAllCourses.contactName || companyWithAllCourses.name},\n\nLa cuenta corporativa de ${companyWithAllCourses.name} ha sido dada de alta en TalentUp Academy by Optimun Talent con acceso a ${companyWithAllCourses.assignedCourseIds.length} capacitaciones y hasta ${companyWithAllCourses.maxCollaborators} colaboradores.\n\n• Enlace de la plataforma: ${PLATFORM_URL}\n• Correo de ingreso: ${companyWithAllCourses.email}\n\nAtentamente,\nDirección Académica | TalentUp Academy by Optimun Talent`,
      },
      `Correo de bienvenida corporativa enviado a ${companyWithAllCourses.email}.`,
      'Empresa registrada, pero falló el envío del correo de bienvenida'
    );
  };

  const handleUpdateCompany = (updatedCompany: Company) => {
    setCompanies(prev => prev.map(c => c.id === updatedCompany.id ? updatedCompany : c));
    if (activeCompany?.id === updatedCompany.id) {
      setActiveCompany(updatedCompany);
    }
    if (isVerifiedAdminUser) {
      updateCompanyDoc(updatedCompany).catch((err) =>
        console.error('Error updating company in Firestore:', err)
      );
    }
    showToast(`Empresa "${updatedCompany.name}" actualizada con éxito.`);
  };

  const handleToggleCompanyStatus = (companyId: string) => {
    setCompanies(prev => prev.map(c => {
      if (c.id === companyId) {
        const nextStatus = c.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
        const updated = { ...c, status: nextStatus as Company['status'] };
        if (isVerifiedAdminUser) {
          updateCompanyDoc(updated).catch((err) =>
            console.error('Error updating company status in Firestore:', err)
          );
        }
        showToast(`Estado de la empresa ${c.name} cambiado a: ${nextStatus === 'ACTIVE' ? 'Activo' : 'Pausado'}`);
        return updated;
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
    if (isVerifiedAdminUser) {
      deleteCompanyDoc(companyId).catch((err) =>
        console.error('Error deleting company from Firestore:', err)
      );
    }
    showToast('Empresa eliminada del catálogo corporativo.');
  };

  const handleCreateTrainingRequest = (req: TrainingRequest) => {
    setTrainingRequests(prev => [req, ...prev]);
    if (firebaseUser) {
      createTrainingRequestDoc(req, firebaseUser.uid).catch((err) =>
        console.error('Error saving training request to Firestore:', err)
      );
    }
    showToast(`¡Solicitud enviada al Usuario Maestro! Tema: "${req.topic}"`);
  };

  const handleHomeTrainingRequest = async (req: Partial<TrainingRequest>): Promise<boolean> => {
    let activeFbUser = firebaseUser;
    if (!activeFbUser) {
      activeFbUser = await signInWithGoogle();
    }
    if (!activeFbUser) {
      showToast('Por favor inicia sesión con Google para enviar tu solicitud empresarial.');
      return false;
    }

    const fullReq: TrainingRequest = {
      id: `req-home-${Date.now()}`,
      companyId: `comp-lead-${Date.now()}`,
      companyName: req.companyName || 'Empresa Solicitante',
      requestedBy: req.requestedBy || activeFbUser.displayName || 'Contacto Empresarial',
      topic: req.topic || 'Capacitación Corporativa',
      category: req.category || 'Liderazgo',
      targetAudience: req.targetAudience || 'Colaboradores',
      estimatedLearners: req.estimatedLearners || 15,
      details: req.details || '',
      status: 'PENDING',
      createdAt: new Date().toISOString().split('T')[0],
      adminResponse: 'Solicitud empresarial recibida desde la página principal de TalentUp Academy by Optimun Talent. Se contactará para definir propuesta.',
    };

    try {
      await createTrainingRequestDoc(fullReq, activeFbUser.uid);
      setTrainingRequests(prev => [fullReq, ...prev]);
      showToast(`¡Solicitud para "${fullReq.companyName}" enviada y guardada con éxito!`);

      const recipientEmail = (req.contactEmail || activeFbUser.email || '').trim();
      if (recipientEmail) {
        void dispatchAutomatedEmailWithNotification(
          {
            to_email: recipientEmail,
            user_name: fullReq.requestedBy,
            subject: `Confirmación de Solicitud Recibida: ${fullReq.topic} - TalentUp Academy`,
            message: `Hola ${fullReq.requestedBy},\n\nHemos recibido correctamente tu solicitud para "${fullReq.companyName}" en TalentUp Academy by Optimun Talent.\n\nResumen de tu solicitud:\n• Asunto / Programa: ${fullReq.topic}\n• Colaboradores estimados: ${fullReq.estimatedLearners}\n• Categoría: ${fullReq.category}\n• Fecha de registro: ${fullReq.createdAt}\n\nPuedes visitar nuestra plataforma en: ${PLATFORM_URL}\n\nNuestro equipo académico y el Usuario Maestro revisarán tu requerimiento y se pondrán en contacto contigo a la brevedad.\n\nAtentamente,\nTalentUp Academy by Optimun Talent\nWhatsApp: +504 8790-1466`,
          },
          `Correo de confirmación enviado a ${recipientEmail}.`,
          'Solicitud guardada, pero hubo un error al enviar el correo de confirmación'
        );
      }
      return true;
    } catch (err) {
      console.error('Error creating training request in Firestore:', err);
      showToast('No se pudo guardar la solicitud en la nube. Intenta nuevamente.', 'error');
      return false;
    }
  };

  const handleUpdateTrainingRequest = (updatedReq: TrainingRequest) => {
    setTrainingRequests(prev => prev.map(r => r.id === updatedReq.id ? updatedReq : r));
    if (isVerifiedAdminUser) {
      updateTrainingRequestDoc(updatedReq).catch((err) =>
        console.error('Error updating training request in Firestore:', err)
      );
    }
    showToast(`Solicitud "${updatedReq.topic}" actualizada (${updatedReq.status}).`);
  };

  // Student Profile Update (Photo, Name, Professional Info)
  const handleUpdateStudentProfile = (updatedUser: User) => {
    setUsers(prev => prev.map(u => u.id === updatedUser.id ? updatedUser : u));
    setActiveStudentUser(updatedUser);
    if (firebaseUser) {
      updateUserDoc(updatedUser, !isVerifiedAdminUser).catch((err) =>
        console.error('Error updating student profile in Firestore:', err)
      );
    }
    setCertificates(prev => prev.map(c => {
      if (c.userId === updatedUser.id) {
        const updatedCert: Certificate = { ...c, studentName: updatedUser.name };
        if (firebaseUser && syncedCourseIdsRef.current.has(c.courseId)) {
          upsertCertificateDoc(updatedCert, firebaseUser.uid).catch((err) =>
            console.error('Error syncing certificate name in Firestore:', err)
          );
        }
        return updatedCert;
      }
      return c;
    }));
    showToast('¡Perfil actualizado con éxito! Tu información se ha guardado.');
  };

  // Update enrollment (e.g. lesson progress or evaluation result)
  const handleUpdateEnrollment = async (
  updated: Enrollment
): Promise<boolean> => {

  // Verificar autenticación
  if (!firebaseUser) {
    showToast(
      'Debes iniciar sesión para guardar tu avance académico.',
      'error'
    );
    return false;
  }

  // Recuperar el estudiante correspondiente
  const targetUser = users.find(
    (u) => u.id === updated.userId
  ) || activeStudentUser;

  if (
    !targetUser ||
    targetUser.ownerUid !== firebaseUser.uid ||
    targetUser.id !== updated.userId
  ) {
    showToast(
      'No se pudo verificar la identidad del estudiante.',
      'error'
    );
    return false;
  }

  // Preparar inscripción
  const existingEnrollment = enrollments.find(
    (e) =>
      e.userId === updated.userId &&
      e.courseId === updated.courseId
  );

  const enriched: Enrollment = {
    ...updated,
    id: existingEnrollment?.id || updated.id,
    studentEmail: targetUser.email.toLowerCase(),
    companyId: targetUser.companyId,
    ownerUid: firebaseUser.uid,
  };

  try {

    // Guardar primero en Firestore
    await upsertEnrollmentDoc(
      enriched,
      firebaseUser.uid
    );

    // Actualizar React después del guardado
    setEnrollments((prev) => {

      const filtered = prev.filter(
        (e) =>
          e.id !== enriched.id &&
          !(
            e.userId === enriched.userId &&
            e.courseId === enriched.courseId
          )
      );

      return [...filtered, enriched];
    });

    showToast(
  'Tu avance académico se guardó correctamente.',
  'success'
);

// Confirmar que Firestore guardó el avance
return true;

} catch (error) {

  console.error(
    'Error guardando avance académico:',
    error
  );

  showToast(
    'No se pudo guardar el avance en Firestore. Intenta nuevamente.',
    'error'
  );

  return false;
}
};

  // Issue new certificate & send automated completion email without blocking UI
  const handleIssueCertificate = (newCert: Certificate) => {
    const targetUser = users.find((u) => u.id === newCert.userId) || activeStudentUser || currentUser;
    const recipientEmail = (newCert.studentEmail || targetUser?.email || firebaseUser?.email || '').trim();
    const enriched: Certificate = {
      ...newCert,
      studentEmail: recipientEmail.toLowerCase() || undefined,
      companyId: newCert.companyId || targetUser?.companyId,
      ownerUid: newCert.ownerUid || targetUser?.ownerUid || (firebaseUser?.uid === newCert.userId ? firebaseUser.uid : undefined),
    };

    setCertificates(prev => [enriched, ...prev]);
    if (firebaseUser && syncedCourseIdsRef.current.has(enriched.courseId)) {
      upsertCertificateDoc(enriched, firebaseUser.uid).catch((err) =>
        console.error('Error saving certificate to Firestore:', err)
      );
    }
    showToast(`¡Certificado oficial ${enriched.certificateCode} emitido con éxito!`);

    if (recipientEmail) {
      void dispatchAutomatedEmailWithNotification(
        {
          to_email: recipientEmail,
          user_name: enriched.studentName || targetUser?.name || 'Estudiante',
          subject: `¡Felicidades! Has finalizado y aprobado "${enriched.courseTitle}" (${enriched.certificateCode})`,
          message: `¡Felicidades ${enriched.studentName}!\n\nHas completado satisfactoriamente el programa "${enriched.courseTitle}" en TalentUp Academy by Optimun Talent.\n\nResumen de acreditación:\n• Calificación obtenida: ${enriched.score} / 100 pts\n• Carga horaria: ${enriched.durationHours} horas pedagógicas\n• Código de verificación del diploma: ${enriched.certificateCode}\n• Instructor: ${enriched.instructorName}\n• Fecha de emisión: ${enriched.issueDate}\n\nYa puedes visualizar y descargar tu diploma oficial en PDF ingresando a tu portal de estudiante: ${PLATFORM_URL}\n\nAtentamente,\nDirección Académica | TalentUp Academy by Optimun Talent`,
        },
        `Correo de felicitación y acreditación enviado a ${recipientEmail}.`,
        'Diploma emitido, pero hubo un error al enviar el correo de confirmación'
      );
    }
  };

  // User (Student) Handlers
  const handleAddUser = (newUser: User) => {
    setUsers(prev => [newUser, ...prev]);
    if (firebaseUser && (isVerifiedAdminUser || activeCompany?.status === 'ACTIVE')) {
      createUserDoc(newUser).catch((err) =>
        console.error('Error creating user in Firestore:', err)
      );
    }
    showToast(`Usuario ${newUser.name} dado de alta con credenciales generadas.`);
    if (newUser.email) {
      void dispatchAutomatedEmailWithNotification(
        {
          to_email: newUser.email,
          user_name: newUser.name,
          subject: '¡Tu acceso a TalentUp Academy by Optimun Talent ha sido habilitado!',
          message: `Hola ${newUser.name},\n\nTe damos la bienvenida a TalentUp Academy by Optimun Talent. Tu cuenta de colaborador/estudiante ha sido registrada exitosamente.\n\nDatos de ingreso:\n• Enlace de acceso a la plataforma: ${PLATFORM_URL}\n• Correo registrado: ${newUser.email}${newUser.temporaryPassword ? `\n• Contraseña temporal: ${newUser.temporaryPassword}` : ''}${newUser.companyName ? `\n• Organización: ${newUser.companyName}` : ''}${newUser.accessExpiresAt ? `\n• Vigencia de acceso hasta: ${newUser.accessExpiresAt}` : ''}\n\nYa puedes iniciar sesión en el Portal de Estudiantes para comenzar tus capacitaciones.\n\nAtentamente,\nDirección Académica | TalentUp Academy by Optimun Talent`,
        },
        `Correo de bienvenida y credenciales enviado a ${newUser.email}.`,
        'Usuario registrado, pero hubo un error al enviar el correo de bienvenida'
      );
    }
  };

  const handleUpdateUser = async (
  updatedUser: User
): Promise<boolean> => {

  const existingUser = users.find(
    u => u.id === updatedUser.id
  );

  if (!existingUser) {
    showToast('No se encontró el estudiante.', 'error');
    return false;
  }

  if (!firebaseUser) {
    showToast(
      'Debes iniciar sesión para actualizar estudiantes.',
      'error'
    );
    return false;
  }

  const membershipChanged =
    existingUser.accessDuration !== updatedUser.accessDuration ||
    existingUser.accessExpiresAt !== updatedUser.accessExpiresAt ||
    existingUser.status !== updatedUser.status;

  try {
    if (membershipChanged) {

      if (!isVerifiedAdminUser) {
        showToast(
          'Solo el Usuario Maestro puede modificar membresías.',
          'error'
        );
        return false;
      }

      if (
        !updatedUser.accessDuration ||
        !updatedUser.accessExpiresAt
      ) {
        showToast(
          'Debes seleccionar un período y una fecha de vencimiento.',
          'error'
        );
        return false;
      }

      await updateStudentMembershipDoc(
        updatedUser.id,
        updatedUser.status,
        updatedUser.accessDuration,
        updatedUser.accessExpiresAt
      );

    } else {

      if (
        !isVerifiedAdminUser &&
        activeCompany?.status !== 'ACTIVE'
      ) {
        showToast(
          'No tienes autorización para actualizar este estudiante.',
          'error'
        );
        return false;
      }

      await updateUserDoc(updatedUser, false);
    }

    // Actualizar React después de confirmar Firestore
    setUsers(prev =>
      prev.map(u =>
        u.id === updatedUser.id ? updatedUser : u
      )
    );

    if (activeStudentUser?.id === updatedUser.id) {
      setActiveStudentUser(updatedUser);
    }

    showToast(
      `Datos actualizados para ${updatedUser.name}.`
    );

    return true;

  } catch (error) {
    console.error(
      'Error actualizando estudiante:',
      error
    );

    showToast(
      'No se pudieron guardar los cambios en Firestore.',
      'error'
    );

    return false;
  }
};

  const handleToggleUserStatus = async (
  userId: string
): Promise<void> => {

  const user = users.find(u => u.id === userId);

  if (!user) {
    showToast('No se encontró el estudiante.', 'error');
    return;
  }

  if (!firebaseUser || !isVerifiedAdminUser) {
    showToast(
      'Solo el Usuario Maestro puede modificar este estado.',
      'error'
    );
    return;
  }

  const nextStatus: User['status'] =
  user.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';

const validPeriods = [
  '4_DAYS_DEMO',
  '1_MONTH',
  '3_MONTHS',
  '6_MONTHS',
  '1_YEAR',
] as const;

if (
  !user.accessDuration ||
  !validPeriods.some(period => period === user.accessDuration)
) {
  showToast(
    'El estudiante no tiene un período de acceso válido.',
    'error'
  );
  return;
}

let expirationDate = user.accessExpiresAt || '';

// Evitar reactivar membresías vencidas
if (nextStatus === 'ACTIVE' && expirationDate) {
  const today = formatDateToISO(new Date());

  if (expirationDate < today) {
    showToast(
      'La membresía está vencida. Primero debes renovar su período de acceso.',
      'error'
    );
    return;
  }
}

// Calcular vencimiento durante la primera activación
if (nextStatus === 'ACTIVE' && !expirationDate) {
  const now = new Date();

  expirationDate = formatDateToISO(
    calculateExpirationDate(now, user.accessDuration)
  );
}

const updated: User = {
  ...user,
  status: nextStatus,
  accessExpiresAt: expirationDate,
};

  try {
    // Primero confirmar el cambio en Firestore
    await updateStudentMembershipDoc(
  updated.id,
  updated.status,
  updated.accessDuration!,
  updated.accessExpiresAt || ''
);

    // Después actualizar la interfaz
    setUsers(prev =>
      prev.map(u => u.id === userId ? updated : u)
    );

    if (activeStudentUser?.id === userId) {
      setActiveStudentUser(updated);
    }

    showToast(
      `Estado de ${user.name} cambiado a: ${
        nextStatus === 'ACTIVE' ? 'Activo' : 'Baja Temporal'
      }`
    );

  } catch (error) {
    console.error(
      'Error actualizando estado del estudiante:',
      error
    );

    showToast(
      'No se pudo guardar el cambio en Firestore.',
      'error'
    );
  }
};

  const handleDeleteUser = (userId: string) => {
    setUsers(prev => prev.filter(u => u.id !== userId));
    if (firebaseUser && (isVerifiedAdminUser || activeCompany?.status === 'ACTIVE')) {
      deleteUserDoc(userId).catch((err) =>
        console.error('Error deleting user from Firestore:', err)
      );
    }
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
    if (isVerifiedAdminUser) {
      syncedCourseIdsRef.current.add(newCourse.id);
      upsertCourseDoc(newCourse, true).catch((err) =>
        console.error('Error saving new course to Firestore:', err)
      );
    }
    showToast(`Capacitación "${newCourse.title}" creada y habilitada automáticamente para todas las empresas.`);
  };

  const handleToggleCoursePublish = (courseId: string) => {
    setCourses(prev => prev.map(c => {
      if (c.id === courseId) {
        const nextPub = !c.isPublished;
        const updated = { ...c, isPublished: nextPub };
        if (isVerifiedAdminUser) {
          updateCourseDoc(updated).catch((err) =>
            console.error('Error updating course publish status in Firestore:', err)
          );
        }
        showToast(`Curso "${c.title}" marcado como ${nextPub ? 'Publicado' : 'Borrador'}.`);
        return updated;
      }
      return c;
    }));
  };

  const handleUpdateCourse = (updatedCourse: Course) => {
    setCourses(prev => prev.map(c => c.id === updatedCourse.id ? updatedCourse : c));
    if (isVerifiedAdminUser) {
      syncedCourseIdsRef.current.add(updatedCourse.id);
      updateCourseDoc(updatedCourse).catch((err) =>
        console.error('Error updating course in Firestore:', err)
      );
    }
    showToast(`Capacitación "${updatedCourse.title}" actualizada exitosamente.`);
  };

  const handleDeleteCourse = (courseId: string) => {
    setCourses(prev => prev.filter(c => c.id !== courseId));
    if (isVerifiedAdminUser) {
      deleteCourseDoc(courseId).catch((err) =>
        console.error('Error deleting course from Firestore:', err)
      );
    }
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

      {/* Floating Notification Toast (Success & Error) */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl shadow-2xl border flex items-center gap-2.5 text-xs font-semibold max-w-md animate-fadeIn ${
            toast.type === 'error'
              ? 'bg-rose-950 text-rose-50 border-rose-700'
              : 'bg-slate-900 text-white border-slate-700'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span className="flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="p-0.5 text-slate-400 hover:text-white cursor-pointer shrink-0"
            aria-label="Cerrar notificación"
          >
            <X className="w-3.5 h-3.5" />
          </button>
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
              onSeedFirestore={isVerifiedAdminUser ? handleSeedFirestore : undefined}
              isSeedingFirestore={isSeedingFirestore}
              onNotifyToast={showToast}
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
                onGoogleLogin={handleGoogleStudentLogin}
                onSwitchToCompany={() => navigateToPublic('COMPANY')}
                onOpenPasswordRecovery={(email) => handleOpenPasswordRecovery(email, 'STUDENT')}
              />
            )}

            {/* VIEW 0.5: COMPANY LOGIN PORTAL */}
            {activeTab === 'company-login' && (
              <CompanyLoginView
                companies={companies}
                onLoginSuccess={handleCompanyLoginSuccess}
                onGoogleLogin={handleGoogleCompanyLogin}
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
                onOpenCourse={(course) => {
  if (!hasActiveStudentSubscription(activeStudentUser)) {
    showToast(
      'Tu suscripción mensual no está activa o ha vencido. Contacta a TalentUp Academy para renovarla.',
      'error'
    );
    return;
  }

  setActiveModalCourse(course);
}}
                onGoToStats={() => setActiveTab('student-stats')}
                onGoToProfile={() => setActiveTab('student-profile')}
                onLogout={handleStudentLogout}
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
