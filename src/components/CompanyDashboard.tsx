import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  Users, 
  BookOpen, 
  Award, 
  Plus, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Search, 
  KeyRound, 
  Trash2, 
  Edit3, 
  Eye, 
  Download, 
  ExternalLink, 
  ShieldCheck, 
  Video, 
  FileCheck, 
  LogIn, 
  Calendar, 
  CalendarClock, 
  Sparkles, 
  Send, 
  HelpCircle, 
  LogOut, 
  Copy, 
  Check, 
  AlertCircle,
  FileQuestion,
  ChevronRight,
  TrendingUp,
  Filter,
  Play,
  Flame,
  Layers,
  Tag,
  X,
  Briefcase,
  Compass,
  ArrowRight,
  BarChart3,
  GraduationCap,
  Target,
  Percent,
  Star,
  FileText,
  Trophy,
  UserCheck,
  FileSpreadsheet,
  MessageCircle,
  Lock,
  Unlock
} from 'lucide-react';
import { Company, User, Course, Enrollment, Certificate, TrainingRequest, AccessPeriod } from '../types';
import { 
  ACCESS_PERIOD_OPTIONS, 
  formatAccessPeriodLabel, 
  formatSpanishDate, 
  calculateExpirationDate, 
  formatDateToISO,
  getAccessRemainingStatus 
} from '../utils/dateUtils';
import { DiplomaModal } from './DiplomaModal';
import { MembershipQuotationCard } from './MembershipQuotationCard';
import { WhatsAppMembershipModal } from './WhatsAppMembershipModal';
import { generateCertificatePDF } from '../utils/pdfGenerator';
import {
  exportComprehensiveDashboardExcel,
  exportCoursesBreakdownExcel,
  exportSingleCourseExcel,
  exportMatrixExcel,
  exportIndividualEmployeeExcel,
  exportExecutiveKpisExcel,
  DashboardExecutiveKPIs
} from '../utils/excelExport';

export type CompanySubtab = 'company-dashboard' | 'company-courses' | 'company-users' | 'company-requests' | 'company-certs';

interface CompanyDashboardProps {
  company: Company;
  users: User[];
  courses: Course[];
  enrollments: Enrollment[];
  certificates: Certificate[];
  trainingRequests: TrainingRequest[];
  currentSubtab?: string;
  onSelectSubtab?: (tab: CompanySubtab) => void;
  onAddUser: (user: User) => void;
  onUpdateUser: (user: User) => void;
  onToggleUserStatus: (userId: string) => void;
  onDeleteUser: (userId: string) => void;
  onCreateTrainingRequest: (req: TrainingRequest) => void;
  onLogout: () => void;
  onOpenCourse?: (course: Course) => void;
  onOpenPasswordRecovery?: (email?: string) => void;
}

export const CompanyDashboard: React.FC<CompanyDashboardProps> = ({
  company,
  users,
  courses,
  enrollments,
  certificates,
  trainingRequests,
  currentSubtab,
  onSelectSubtab,
  onAddUser,
  onUpdateUser,
  onToggleUserStatus,
  onDeleteUser,
  onCreateTrainingRequest,
  onLogout,
  onOpenCourse,
  onOpenPasswordRecovery,
}) => {
  // Subtabs with synchronized state
  const [activeTab, setActiveTabState] = useState<CompanySubtab>(
    (currentSubtab as CompanySubtab) || 'company-dashboard'
  );

  useEffect(() => {
    if (currentSubtab && currentSubtab !== activeTab) {
      setActiveTabState(currentSubtab as CompanySubtab);
    }
  }, [currentSubtab]);

  const setActiveTab = (tab: CompanySubtab) => {
    setActiveTabState(tab);
    if (onSelectSubtab) {
      onSelectSubtab(tab);
    }
  };
  
  // Filter company users & company courses
  const companyUsers = users.filter(u => u.companyId === company.id || u.email.endsWith(`@${company.email.split('@')[1]}`));
  const companyCourses = courses.filter(c => company.assignedCourseIds.includes(c.id));
  const companyCertificates = certificates.filter(cert => {
    return companyUsers.some(u => u.id === cert.userId || u.name === cert.studentName);
  });
  const myTrainingRequests = trainingRequests.filter(r => r.companyId === company.id);

  // ==========================================
  // 1. CONTEO DE LA VIGENCIA DEL PLAN
  // ==========================================
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const planDuration: AccessPeriod = company.accessDuration || '1_YEAR';
  const planDurationLabel = formatAccessPeriodLabel(planDuration);

  const startDateStr = company.createdAt || '2026-01-15';
  const startDate = new Date(startDateStr + 'T00:00:00');

  // Calculated expiration date
  const expiresAtStr = company.accessExpiresAt || formatDateToISO(calculateExpirationDate(startDate, planDuration));
  const expirationDate = new Date(expiresAtStr + 'T00:00:00');

  // Days calculations
  const diffTime = expirationDate.getTime() - today.getTime();
  const daysRemaining = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
  const isPlanExpired = expirationDate.getTime() < today.getTime();

  // Total duration in days of the plan
  const totalPlanTime = Math.max(1, expirationDate.getTime() - startDate.getTime());
  const totalPlanDays = Math.max(1, Math.round(totalPlanTime / (1000 * 60 * 60 * 24)));
  const daysElapsed = Math.max(0, Math.min(totalPlanDays, Math.round((today.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))));
  const percentElapsed = Math.min(100, Math.max(0, Math.round((daysElapsed / totalPlanDays) * 100)));
  const percentRemaining = 100 - percentElapsed;

  // Plan health status badge
  const planStatus = isPlanExpired 
    ? { label: 'Plan Expirado', color: 'bg-rose-500 text-white', badge: 'bg-rose-50 border-rose-200 text-rose-700', alert: true }
    : daysRemaining <= 15
    ? { label: 'Por Vencer Pronto', color: 'bg-amber-500 text-slate-950', badge: 'bg-amber-50 border-amber-300 text-amber-800', alert: true }
    : { label: 'Plan Activo & Vigente', color: 'bg-emerald-500 text-white', badge: 'bg-emerald-50 border-emerald-300 text-emerald-800', alert: false };

  // ==========================================
  // 2. REPORTE Y MÉTRICAS DE CUMPLIMIENTO & NOTAS
  // ==========================================
  interface EmployeeCourseReport {
    user: User;
    course: Course;
    enrollment?: Enrollment;
    certificate?: Certificate;
    status: 'COMPLETED' | 'IN_PROGRESS' | 'NOT_STARTED';
    progressPercentage: number;
    completedLessons: number;
    totalLessons: number;
    score?: number;
    evaluationStatus: 'PASSED' | 'FAILED' | 'PENDING' | 'NOT_TAKEN';
    evaluationDate?: string;
  }

  const employeeCourseReports: EmployeeCourseReport[] = [];

  companyUsers.forEach(u => {
    const userCourseIds = (u.assignedCourseIds && u.assignedCourseIds.length > 0)
      ? u.assignedCourseIds
      : company.assignedCourseIds;

    userCourseIds.forEach(courseId => {
      const course = courses.find(c => c.id === courseId);
      if (!course) return;

      const enr = enrollments.find(e => e.userId === u.id && e.courseId === courseId);
      const cert = certificates.find(c => (c.userId === u.id || c.studentName === u.name) && c.courseId === courseId);

      const status: 'COMPLETED' | 'IN_PROGRESS' | 'NOT_STARTED' = enr
        ? enr.status
        : 'NOT_STARTED';

      const progress = enr ? enr.progressPercentage : 0;
      const completedLessons = enr 
        ? (enr.completedLessonIds ? enr.completedLessonIds.length : (progress === 100 ? course.lessons.length : Math.round((progress / 100) * course.lessons.length)))
        : 0;

      let evalStatus: 'PASSED' | 'FAILED' | 'PENDING' | 'NOT_TAKEN' = 'NOT_TAKEN';
      let score: number | undefined = enr?.evaluationScore;

      if (enr?.evaluationStatus) {
        evalStatus = enr.evaluationStatus;
      } else if (score !== undefined) {
        evalStatus = score >= course.evaluation.passingScore ? 'PASSED' : 'FAILED';
      } else if (cert) {
        evalStatus = 'PASSED';
        score = cert.score;
      } else if (status === 'COMPLETED' || progress === 100) {
        evalStatus = 'PENDING';
      }

      employeeCourseReports.push({
        user: u,
        course,
        enrollment: enr,
        certificate: cert,
        status,
        progressPercentage: progress,
        completedLessons,
        totalLessons: course.lessons.length,
        score,
        evaluationStatus: evalStatus,
        evaluationDate: enr?.evaluationDate || cert?.issueDate,
      });
    });
  });

  // Global Compliance KPI calculations
  const totalAssignedAssignments = employeeCourseReports.length;
  const completedAssignments = employeeCourseReports.filter(r => r.status === 'COMPLETED').length;
  const inProgressAssignments = employeeCourseReports.filter(r => r.status === 'IN_PROGRESS').length;
  const notStartedAssignments = employeeCourseReports.filter(r => r.status === 'NOT_STARTED').length;

  const globalComplianceRate = totalAssignedAssignments > 0
    ? Math.round((completedAssignments / totalAssignedAssignments) * 100)
    : 0;

  // Grade Statistics
  const gradedReports = employeeCourseReports.filter(r => r.score !== undefined);
  const averageGrade = gradedReports.length > 0
    ? Math.round((gradedReports.reduce((sum, r) => sum + (r.score || 0), 0) / gradedReports.length) * 10) / 10
    : 0;

  const passedEvaluationsCount = employeeCourseReports.filter(r => r.evaluationStatus === 'PASSED').length;
  const failedEvaluationsCount = employeeCourseReports.filter(r => r.evaluationStatus === 'FAILED').length;
  const pendingEvaluationsCount = employeeCourseReports.filter(r => r.evaluationStatus === 'PENDING').length;

  const passRate = gradedReports.length > 0
    ? Math.round((passedEvaluationsCount / gradedReports.length) * 100)
    : 0;

  // Accumulated training hours completed by collaborators
  const totalTrainingHoursCompleted = employeeCourseReports
    .filter(r => r.status === 'COMPLETED')
    .reduce((sum, r) => sum + r.course.durationHours, 0);

  // Per-Course Breakdown
  const perCourseStats = companyCourses.map(course => {
    const reportsForCourse = employeeCourseReports.filter(r => r.course.id === course.id);
    const assignedCount = reportsForCourse.length;
    const completedCount = reportsForCourse.filter(r => r.status === 'COMPLETED').length;
    const inProgressCount = reportsForCourse.filter(r => r.status === 'IN_PROGRESS').length;
    const notStartedCount = reportsForCourse.filter(r => r.status === 'NOT_STARTED').length;

    const complianceRate = assignedCount > 0 ? Math.round((completedCount / assignedCount) * 100) : 0;
    
    const gradedForCourse = reportsForCourse.filter(r => r.score !== undefined);
    const avgScore = gradedForCourse.length > 0
      ? Math.round((gradedForCourse.reduce((acc, r) => acc + (r.score || 0), 0) / gradedForCourse.length) * 10) / 10
      : null;

    const maxScore = gradedForCourse.length > 0 ? Math.max(...gradedForCourse.map(r => r.score || 0)) : null;
    const minScore = gradedForCourse.length > 0 ? Math.min(...gradedForCourse.map(r => r.score || 0)) : null;
    const passedCount = reportsForCourse.filter(r => r.evaluationStatus === 'PASSED').length;
    const failedCount = reportsForCourse.filter(r => r.evaluationStatus === 'FAILED').length;

    return {
      course,
      assignedCount,
      completedCount,
      inProgressCount,
      notStartedCount,
      complianceRate,
      avgScore,
      maxScore,
      minScore,
      passedCount,
      failedCount,
    };
  });

  // Dashboard Filters & State
  const [dashSearchUser, setDashSearchUser] = useState('');
  const [dashFilterCourseId, setDashFilterCourseId] = useState<string>('ALL');
  const [dashFilterDept, setDashFilterDept] = useState<string>('ALL');
  const [dashFilterStatus, setDashFilterStatus] = useState<string>('ALL'); // 'ALL' | 'PASSED' | 'FAILED' | 'IN_PROGRESS' | 'NOT_STARTED'

  // Selected Employee for Detailed Individual Record Modal
  const [selectedEmployeeRecord, setSelectedEmployeeRecord] = useState<User | null>(null);

  // Filtered employee course reports for dashboard table
  const filteredDashboardReports = employeeCourseReports.filter(r => {
    // Search filter
    if (dashSearchUser.trim()) {
      const q = dashSearchUser.toLowerCase();
      const matchName = r.user.name.toLowerCase().includes(q);
      const matchEmail = r.user.email.toLowerCase().includes(q);
      const matchCourse = r.course.title.toLowerCase().includes(q);
      const matchDept = (r.user.department || '').toLowerCase().includes(q);
      const matchJob = (r.user.jobTitle || '').toLowerCase().includes(q);
      const matchEmpId = (r.user.employeeId || '').toLowerCase().includes(q);
      if (!matchName && !matchEmail && !matchCourse && !matchDept && !matchJob && !matchEmpId) return false;
    }

    // Course filter
    if (dashFilterCourseId !== 'ALL' && r.course.id !== dashFilterCourseId) {
      return false;
    }

    // Department filter
    if (dashFilterDept !== 'ALL' && (r.user.department || 'Sin área') !== dashFilterDept) {
      return false;
    }

    // Status filter
    if (dashFilterStatus === 'PASSED' && r.evaluationStatus !== 'PASSED') return false;
    if (dashFilterStatus === 'FAILED' && r.evaluationStatus !== 'FAILED') return false;
    if (dashFilterStatus === 'IN_PROGRESS' && r.status !== 'IN_PROGRESS') return false;
    if (dashFilterStatus === 'NOT_STARTED' && r.status !== 'NOT_STARTED') return false;

    return true;
  });

  // Unique departments for filter dropdown
  const uniqueDepartments = Array.from(new Set(companyUsers.map(u => u.department || 'Sin área'))).filter(Boolean);

  // Excel Export Menu State & User Feedback
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const notifyExportSuccess = (msg: string) => {
    setExportNotice(msg);
    setTimeout(() => {
      setExportNotice(null);
    }, 4500);
  };

  // Assembled KPIs object for dashboard exports
  const dashboardKpis: DashboardExecutiveKPIs = {
    companyName: company.name,
    planDurationLabel,
    totalPlanDays,
    daysRemaining,
    daysElapsed,
    percentElapsed,
    startDateStr,
    expiresAtStr,
    globalComplianceRate,
    totalAssignedAssignments,
    completedAssignments,
    inProgressAssignments,
    notStartedAssignments,
    averageGrade,
    gradedReportsCount: gradedReports.length,
    passRate,
    passedEvaluationsCount,
    failedEvaluationsCount,
    totalCertificatesCount: companyCertificates.length,
    totalTrainingHoursCompleted,
  };

  const handleExportComprehensive = () => {
    exportComprehensiveDashboardExcel(
      company,
      dashboardKpis,
      perCourseStats,
      employeeCourseReports,
      companyCertificates
    );
    notifyExportSuccess(`Informe integral en Excel generado exitosamente para ${company.name}`);
  };

  const handleExportExecutiveKpis = () => {
    exportExecutiveKpisExcel(company, dashboardKpis);
    notifyExportSuccess(`Resumen de indicadores y vigencia descargado en Excel`);
  };

  const handleExportCoursesBreakdown = () => {
    exportCoursesBreakdownExcel(company, perCourseStats);
    notifyExportSuccess(`Desglose de rendimiento por capacitación descargado en Excel`);
  };

  const handleExportFilteredMatrix = () => {
    const filterDesc = dashSearchUser || dashFilterCourseId !== 'ALL' || dashFilterDept !== 'ALL' || dashFilterStatus !== 'ALL'
      ? 'Filtrado'
      : 'Completo';
    exportMatrixExcel(company, filteredDashboardReports, filterDesc);
    notifyExportSuccess(`Matriz de calificaciones (${filteredDashboardReports.length} asignaciones) descargada en Excel`);
  };

  const handleExportAllMatrix = () => {
    exportMatrixExcel(company, employeeCourseReports, 'Total_General');
    notifyExportSuccess(`Matriz completa (${employeeCourseReports.length} asignaciones) descargada en Excel`);
  };

  const handleExportIndividualEmployee = (empUser: User) => {
    const empReports = employeeCourseReports.filter(r => r.user.id === empUser.id);
    const empCerts = companyCertificates.filter(c => c.userId === empUser.id || c.studentName === empUser.name);
    exportIndividualEmployeeExcel(company, empUser, empReports, empCerts);
    notifyExportSuccess(`Expediente académico de ${empUser.name} descargado en Excel`);
  };

  // Search filter for collaborators
  const [userSearch, setUserSearch] = useState('');

  // Course Catalog Exploration & Filtering States
  const [courseSearch, setCourseSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | 'Liderazgo' | 'Tecnología' | 'Cumplimiento' | 'Habilidades Blandas' | 'Operaciones'>('ALL');
  const [catalogScope, setCatalogScope] = useState<'all' | 'assigned'>('all');
  
  // Interactive Course Access & Syllabus Preview Modal
  const [previewingCourse, setPreviewingCourse] = useState<Course | null>(null);
  const [previewLessonIndex, setPreviewLessonIndex] = useState<number>(0);

  // Modal: Assign course to collaborators
  const [courseToAssign, setCourseToAssign] = useState<Course | null>(null);
  const [collaboratorsForCourse, setCollaboratorsForCourse] = useState<string[]>([]);
  const [courseAssignNotice, setCourseAssignNotice] = useState<string | null>(null);

  // Add Collaborator modal
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserDept, setNewUserDept] = useState('Operaciones');
  const [newUserJob, setNewUserJob] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('OptimumColab2026!');
  const [newUserAccessPeriod, setNewUserAccessPeriod] = useState<AccessPeriod>('6_MONTHS');
  const [selectedCourseIdsForNewUser, setSelectedCourseIdsForNewUser] = useState<string[]>(company.assignedCourseIds);

  // Manage Assigned Courses for Existing Collaborator Modal
  const [managingCoursesUser, setManagingCoursesUser] = useState<User | null>(null);
  const [collaboratorCourseIds, setCollaboratorCourseIds] = useState<string[]>([]);

  // Request Training Modal / Form (Supports Custom Training & 4-Day Demo Requests)
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [reqKind, setReqKind] = useState<'DEMO' | 'CUSTOM'>('CUSTOM');
  const [demoSelectedCourseIdsForReq, setDemoSelectedCourseIdsForReq] = useState<string[]>([]);
  const [reqTopic, setReqTopic] = useState('');
  const [reqCategory, setReqCategory] = useState<'Liderazgo' | 'Tecnología' | 'Cumplimiento' | 'Habilidades Blandas' | 'Operaciones' | 'Demostración'>('Tecnología');
  const [reqTargetAudience, setReqTargetAudience] = useState('');
  const [reqLearners, setReqLearners] = useState<number>(10);
  const [reqDeadline, setReqDeadline] = useState('');
  const [reqDetails, setReqDetails] = useState('');
  const [requestSuccessNotice, setRequestSuccessNotice] = useState<string | null>(null);

  // Diploma preview
  const [selectedDiploma, setSelectedDiploma] = useState<Certificate | null>(null);
  const [copiedPassUserId, setCopiedPassUserId] = useState<string | null>(null);
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);

  // All published courses enabled by the master user on the platform
  const allPublishedCourses = courses.filter(c => c.isPublished);

  // Most recent courses sorted by createdAt descending
  const recentCourses = [...allPublishedCourses].sort((a, b) => {
    const dateA = new Date(a.createdAt || '2026-01-01').getTime();
    const dateB = new Date(b.createdAt || '2026-01-01').getTime();
    return dateB - dateA;
  }).slice(0, 3);

  // Course Areas / Categories metadata
  const AREAS = [
    {
      id: 'ALL' as const,
      name: 'Todas las Áreas',
      icon: Layers,
      description: 'Catálogo global de especialidades',
      bgClass: 'bg-indigo-50 border-indigo-200 text-indigo-700',
      badgeClass: 'bg-indigo-100 text-indigo-800',
      count: allPublishedCourses.length,
    },
    {
      id: 'Liderazgo' as const,
      name: 'Liderazgo & Dirección',
      icon: TrendingUp,
      description: 'Gestión de equipos, coaching y toma de decisiones',
      bgClass: 'bg-amber-50 border-amber-200 text-amber-700',
      badgeClass: 'bg-amber-100 text-amber-800',
      count: allPublishedCourses.filter(c => c.category === 'Liderazgo').length,
    },
    {
      id: 'Tecnología' as const,
      name: 'Tecnología & Cloud',
      icon: Sparkles,
      description: 'Metodologías ágiles, Scrum y transformación digital',
      bgClass: 'bg-blue-50 border-blue-200 text-blue-700',
      badgeClass: 'bg-blue-100 text-blue-800',
      count: allPublishedCourses.filter(c => c.category === 'Tecnología').length,
    },
    {
      id: 'Cumplimiento' as const,
      name: 'Cumplimiento & Normativa',
      icon: ShieldCheck,
      description: 'Ciberseguridad, ISO 27001 y seguridad ocupacional',
      bgClass: 'bg-emerald-50 border-emerald-200 text-emerald-700',
      badgeClass: 'bg-emerald-100 text-emerald-800',
      count: allPublishedCourses.filter(c => c.category === 'Cumplimiento').length,
    },
    {
      id: 'Habilidades Blandas' as const,
      name: 'Habilidades Blandas',
      icon: Users,
      description: 'Comunicación asertiva, negociación y ventas',
      bgClass: 'bg-purple-50 border-purple-200 text-purple-700',
      badgeClass: 'bg-purple-100 text-purple-800',
      count: allPublishedCourses.filter(c => c.category === 'Habilidades Blandas').length,
    },
    {
      id: 'Operaciones' as const,
      name: 'Operaciones & Logística',
      icon: Briefcase,
      description: 'Cadena de suministro, metodología 5S y Lean',
      bgClass: 'bg-rose-50 border-rose-200 text-rose-700',
      badgeClass: 'bg-rose-100 text-rose-800',
      count: allPublishedCourses.filter(c => c.category === 'Operaciones').length,
    },
  ];

  // Base course list depending on scope (all platform vs company assigned)
  const baseCourseList = catalogScope === 'assigned' ? companyCourses : allPublishedCourses;

  // Filtered courses by search and category
  const filteredCourses = baseCourseList.filter(c => {
    const q = courseSearch.trim().toLowerCase();
    const matchesSearch = !q || (
      c.title.toLowerCase().includes(q) ||
      (c.subtitle && c.subtitle.toLowerCase().includes(q)) ||
      c.description.toLowerCase().includes(q) ||
      c.instructorName.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q) ||
      c.lessons.some(l => l.title.toLowerCase().includes(q) || l.description.toLowerCase().includes(q))
    );

    const matchesCategory = selectedCategory === 'ALL' || c.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  // Generate random password
  const generateNewPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%';
    let res = 'Colab-';
    for (let i = 0; i < 6; i++) {
      res += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setNewUserPassword(res);
  };

  // Submit Add Collaborator
  const handleCreateCollaborator = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim() || !newUserEmail.trim()) return;

    if (companyUsers.length >= company.maxCollaborators) {
      alert(`Has alcanzado el límite de cupos contratados (${company.maxCollaborators} colaboradores). Contacta al Administrador Maestro para ampliar tus cupos.`);
      return;
    }

    const now = new Date();
    const createdAtStr = formatDateToISO(now);
    const expiryDate = calculateExpirationDate(now, newUserAccessPeriod);
    const expiresAtStr = formatDateToISO(expiryDate);

    const newColab: User = {
      id: `u-colab-${Date.now()}`,
      name: newUserName.trim(),
      email: newUserEmail.trim().toLowerCase(),
      role: 'STUDENT',
      department: newUserDept,
      jobTitle: newUserJob || 'Colaborador',
      companyId: company.id,
      companyName: company.name,
      assignedCourseIds: selectedCourseIdsForNewUser,
      assignedCoursesCount: selectedCourseIdsForNewUser.length,
      avatarUrl: `https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80`,
      status: 'ACTIVE',
      createdAt: createdAtStr,
      accessDuration: newUserAccessPeriod,
      accessExpiresAt: expiresAtStr,
      temporaryPassword: newUserPassword,
      notificationPreferences: {
        emailReminders: true,
        courseAnnouncements: true,
        diplomaNotifications: true,
      },
    };

    onAddUser(newColab);
    setShowAddUserModal(false);
    setNewUserName('');
    setNewUserEmail('');
    setNewUserJob('');
    generateNewPassword();
  };

  // Save courses for an individual collaborator
  const handleSaveCoursesForCollaborator = () => {
    if (!managingCoursesUser) return;
    const updated: User = {
      ...managingCoursesUser,
      assignedCourseIds: collaboratorCourseIds,
      assignedCoursesCount: collaboratorCourseIds.length,
    };
    onUpdateUser(updated);
    setManagingCoursesUser(null);
  };

  // Open modal specifically for 4-Day Demo Request
  const handleOpenRequestDemoModal = () => {
    setReqKind('DEMO');
    setReqTopic('SOLICITUD DE DEMO (4 Días • 3 Cursos)');
    setReqCategory('Demostración');
    setReqTargetAudience('Equipo Directivo y Líderes de RRHH');
    setReqLearners(10);
    // Auto-select up to 3 published courses if empty
    if (demoSelectedCourseIdsForReq.length === 0) {
      const published = courses.filter(c => c.isPublished);
      setDemoSelectedCourseIdsForReq(published.slice(0, 3).map(c => c.id));
    }
    setReqDetails('Solicitamos acceso de prueba piloto de 4 días de duración con hasta 3 capacitaciones para evaluar con nuestro equipo antes de contratar la suscripción corporativa.');
    setShowRequestModal(true);
  };

  // Open modal for Custom Training Request
  const handleOpenCustomRequestModal = () => {
    setReqKind('CUSTOM');
    setReqTopic('');
    setReqCategory('Tecnología');
    setReqTargetAudience('');
    setReqLearners(15);
    setReqDetails('');
    setShowRequestModal(true);
  };

  // Submit Training / Demo Request to Master Admin
  const handleCreateRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    let finalTopic = reqTopic.trim();
    let finalDetails = reqDetails.trim();

    if (reqKind === 'DEMO') {
      const selectedCourses = courses.filter(c => demoSelectedCourseIdsForReq.includes(c.id));
      const courseTitles = selectedCourses.map(c => c.title);
      finalTopic = `SOLICITUD DE DEMO (4 Días • 3 Cursos): ${courseTitles.length > 0 ? courseTitles.slice(0, 2).join(' + ') : company.name}`;
      finalDetails = `SOLICITUD DE DEMOSTRACIÓN (4 Días de Vigencia • Límite 3 Cursos):\n` +
        `• Cursos Solicitados (${courseTitles.length}/3):\n${courseTitles.map((t, i) => `  ${i + 1}. ${t}`).join('\n')}\n\n` +
        `• Observaciones de la Empresa: ${reqDetails.trim() || 'Evaluación piloto de la plataforma y contenidos con colaboradores.'}\n` +
        `• Contacto Corporativo: ${company.contactName || 'RRHH'} (${company.email || ''})\n` +
        `• Colaboradores Estimados en Demo: ${reqLearners} usuarios`;
    } else {
      if (!finalTopic || !finalDetails) return;
    }

    const newReq: TrainingRequest = {
      id: `req-${Date.now()}`,
      companyId: company.id,
      companyName: company.name,
      requestedBy: company.contactName || 'Administrador de Empresa',
      topic: finalTopic,
      category: reqKind === 'DEMO' ? 'Demostración' : reqCategory,
      targetAudience: reqTargetAudience.trim() || (reqKind === 'DEMO' ? 'Líderes y Colaboradores en Demostración' : 'Colaboradores de la Empresa'),
      estimatedLearners: reqLearners || 10,
      preferredDeadline: reqDeadline || undefined,
      details: finalDetails,
      status: 'PENDING',
      createdAt: new Date().toISOString().split('T')[0],
      adminResponse: reqKind === 'DEMO'
        ? 'Solicitud de demostración recibida. El Usuario Maestro procederá a dar de alta el acceso demo de 4 días y asignará las capacitaciones seleccionadas.'
        : 'Solicitud enviada a la Dirección Académica de TalentUp Academy by Optimun Talent. Se contactará para definir el temario y fechas.',
    };

    onCreateTrainingRequest(newReq);
    setShowRequestModal(false);
    setRequestSuccessNotice(
      reqKind === 'DEMO'
        ? '¡Solicitud de Demostración (4 Días • 3 Cursos) enviada! El Usuario Maestro dará de alta el acceso en su panel.'
        : `¡Solicitud enviada con éxito! El Usuario Maestro analizará tu requerimiento sobre "${newReq.topic}".`
    );
    setReqTopic('');
    setReqDetails('');
    setTimeout(() => setRequestSuccessNotice(null), 6000);
  };

  // Open modal to assign a course to collaborators
  const handleOpenAssignCourseModal = (course: Course) => {
    setCourseToAssign(course);
    // Pre-select collaborators who currently have this course assigned
    const enrolledUserIds = companyUsers
      .filter(u => {
        const list = u.assignedCourseIds || company.assignedCourseIds;
        return list.includes(course.id);
      })
      .map(u => u.id);
    setCollaboratorsForCourse(enrolledUserIds);
  };

  // Save assignments of a course to collaborators
  const handleSaveCourseAssignments = () => {
    if (!courseToAssign) return;

    companyUsers.forEach(u => {
      const isSelected = collaboratorsForCourse.includes(u.id);
      const currentList = u.assignedCourseIds || company.assignedCourseIds;
      const hasCourse = currentList.includes(courseToAssign.id);

      if (isSelected && !hasCourse) {
        onUpdateUser({
          ...u,
          assignedCourseIds: [...currentList, courseToAssign.id],
          assignedCoursesCount: currentList.length + 1,
        });
      } else if (!isSelected && hasCourse) {
        const updatedList = currentList.filter(id => id !== courseToAssign.id);
        onUpdateUser({
          ...u,
          assignedCourseIds: updatedList,
          assignedCoursesCount: Math.max(0, updatedList.length),
        });
      }
    });

    setCourseAssignNotice(`¡Capacitación "${courseToAssign.title}" asignada a ${collaboratorsForCourse.length} colaborador(es)!`);
    setTimeout(() => setCourseAssignNotice(null), 4000);
    setCourseToAssign(null);
  };

  // Open course preview & syllabus modal
  const handleOpenCoursePreview = (course: Course) => {
    setPreviewingCourse(course);
    setPreviewLessonIndex(0);
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* COMPANY HEADER BANNER (SIMILAR AL USUARIO MAESTRO) */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-slate-800 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center p-1 shadow-lg shrink-0">
              {company.logoUrl ? (
                <img src={company.logoUrl} alt={company.name} className="w-full h-full object-cover rounded-xl" />
              ) : (
                <Building2 className="w-8 h-8 text-blue-400" />
              )}
            </div>

            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-500/20 text-blue-300 border border-blue-400/30">
                  Portal Corporativo B2B
                </span>
                {company.isDemo && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-amber-400 text-slate-950 shadow-xs flex items-center gap-1 animate-pulse">
                    <Sparkles className="w-3 h-3 fill-slate-950" />
                    DEMO (4 Días &bull; 3 Cursos)
                  </span>
                )}
                <span className="text-xs text-slate-400 font-mono">
                  {company.legalId || 'ID Registrado'}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-black mt-1 text-white tracking-tight">
                {company.name}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 mt-0.5 flex items-center gap-2 flex-wrap">
                <span>Contacto: <strong>{company.contactName}</strong> ({company.email})</span>
                <span>&bull;</span>
                <span className={company.isDemo ? "text-amber-400 font-bold" : "text-emerald-400 font-medium"}>
                  {company.isDemo ? "Demostración de Evaluación (4 Días &bull; Máx. 3 Cursos)" : "Convenio Vigente TalentUp Academy by Optimun Talent"}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={() => {
                generateNewPassword();
                setShowAddUserModal(true);
              }}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl shadow-md shadow-blue-600/30 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Dar de Alta Colaborador</span>
            </button>

            <button
              onClick={() => setShowRequestModal(true)}
              className="px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-xl shadow-md shadow-amber-500/20 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Solicitar Capacitación</span>
            </button>

            <button
              onClick={() => setShowWhatsAppModal(true)}
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-600/30 transition-all flex items-center gap-1.5 cursor-pointer"
              title="Cotizar precios o renovar membresías corporativas por WhatsApp"
            >
              <MessageCircle className="w-4 h-4 text-white" />
              <span>Cotizar Membresía WhatsApp</span>
            </button>

            {onOpenPasswordRecovery && (
              <button
                onClick={() => onOpenPasswordRecovery(company.email)}
                className="px-3.5 py-2.5 bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
                title="Recuperar o cambiar contraseña corporativa"
              >
                <KeyRound className="w-4 h-4 text-amber-300" />
                <span className="hidden sm:inline">Recuperar Clave</span>
              </button>
            )}

            <button
              id="btn-company-header-logout"
              type="button"
              onClick={onLogout}
              className="px-3.5 py-2.5 bg-rose-950/70 hover:bg-rose-900 text-rose-200 hover:text-white border border-rose-500/40 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
              title="Cerrar sesión de la empresa"
            >
              <LogOut className="w-4 h-4" />
              <span>Cerrar Sesión</span>
            </button>
          </div>
        </div>

        {/* Conteo de la Vigencia del Plan y KPIs Ejecutivos en el Header */}
        <div className="mt-6 pt-6 border-t border-white/10 space-y-4">
          {/* Card Destacado de Conteo de Vigencia */}
          <div className={`${
            company.isDemo
              ? 'bg-gradient-to-r from-amber-950/80 via-slate-900 to-amber-950/80 border-2 border-amber-400/60 shadow-amber-950/40'
              : 'bg-gradient-to-r from-blue-900/60 to-indigo-900/60 border border-blue-400/30'
          } backdrop-blur-md rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-lg`}>
            <div className="flex items-center gap-3.5">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 shadow-inner ${
                company.isDemo
                  ? 'bg-amber-500/20 border border-amber-400/40 text-amber-300'
                  : 'bg-blue-500/20 border border-blue-400/30 text-blue-300'
              }`}>
                {company.isDemo ? (
                  <Sparkles className="w-6 h-6 text-amber-300 animate-pulse" />
                ) : (
                  <CalendarClock className="w-6 h-6 text-blue-300" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`text-xs font-black uppercase tracking-wider ${
                    company.isDemo ? 'text-amber-300' : 'text-blue-200'
                  }`}>
                    {company.isDemo ? 'Periodo de Demostración Corporativa:' : 'Vigencia del Plan Corporativo:'}
                  </span>
                  <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                    company.isDemo
                      ? 'bg-amber-500/30 text-amber-200 border border-amber-400/50'
                      : 'bg-blue-500/20 text-blue-200 border border-blue-400/30'
                  }`}>
                    {company.isDemo ? 'Prueba 4 Días (Máx. 3 Cursos)' : `${planDurationLabel} (${totalPlanDays} días)`}
                  </span>
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${planStatus.badge}`}>
                    {planStatus.label}
                  </span>
                </div>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className={`text-2xl sm:text-3xl font-black tracking-tight ${
                    company.isDemo ? 'text-amber-300' : 'text-white'
                  }`}>
                    {daysRemaining} {daysRemaining === 1 ? 'Día Restante' : 'Días Restantes'}
                  </span>
                  <span className="text-xs text-slate-300 font-medium">
                    {company.isDemo ? 'de prueba de 4 días' : 'de acceso corporativo habilitado'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  Válido desde el <strong>{formatSpanishDate(startDateStr)}</strong> hasta el <strong>{formatSpanishDate(expiresAtStr)}</strong>
                  {company.isDemo && (
                    <span className="text-amber-300 font-semibold block sm:inline sm:ml-2">
                      &bull; Límite de prueba: {company.assignedCourseIds.length} de 3 capacitaciones habilitadas
                    </span>
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => setShowWhatsAppModal(true)}
                  className={`mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    company.isDemo
                      ? 'bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white shadow-sm'
                      : 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-400/30'
                  }`}
                >
                  <MessageCircle className="w-3.5 h-3.5 text-white" />
                  <span>{company.isDemo ? 'Cotizar Membresía Corporativa Completa por WhatsApp &rarr;' : 'Cotizar Renovación / Nuevos Cupos por WhatsApp &rarr;'}</span>
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:items-end justify-center min-w-[200px] border-t md:border-t-0 md:border-l border-white/10 pt-3 md:pt-0 md:pl-5">
              <div className="flex items-center justify-between w-full sm:w-auto gap-4 text-xs">
                <span className="text-slate-300">{company.isDemo ? 'Consumo de prueba:' : 'Tiempo del plan:'}</span>
                <span className="font-bold text-white font-mono">{percentElapsed}% consumido</span>
              </div>
              <div className="w-full sm:w-44 bg-slate-800/80 rounded-full h-2 mt-1.5 overflow-hidden border border-white/10">
                <div 
                  className={`h-full rounded-full transition-all duration-500 ${
                    company.isDemo
                      ? 'bg-gradient-to-r from-amber-400 to-orange-400'
                      : daysRemaining <= 15 ? 'bg-amber-400' : 'bg-gradient-to-r from-blue-400 to-emerald-400'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(5, percentElapsed))}%` }}
                />
              </div>
              <span className="text-[10px] text-slate-400 mt-1 font-mono">
                {daysRemaining} días disponibles de {totalPlanDays} totales
              </span>
            </div>
          </div>

          {/* Quick KPI stats in header */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="bg-white/5 backdrop-blur-xs rounded-xl p-3 border border-white/10">
              <span className="text-slate-400 block text-[11px]">Cupo de Colaboradores</span>
              <span className="text-lg font-black text-white">{companyUsers.length} / {company.maxCollaborators}</span>
              <div className="w-full bg-slate-800 rounded-full h-1 mt-1 overflow-hidden">
                <div 
                  className="bg-blue-500 h-full rounded-full" 
                  style={{ width: `${Math.min(100, Math.round((companyUsers.length / company.maxCollaborators) * 100))}%` }} 
                />
              </div>
            </div>

            <div className="bg-white/5 backdrop-blur-xs rounded-xl p-3 border border-white/10">
              <span className="text-slate-400 block text-[11px]">Cumplimiento del Equipo</span>
              <span className="text-lg font-black text-emerald-400">{globalComplianceRate}% finalizado</span>
              <span className="text-[10px] text-slate-400 block">{completedAssignments} de {totalAssignedAssignments} cursos</span>
            </div>

            <div className="bg-white/5 backdrop-blur-xs rounded-xl p-3 border border-white/10">
              <span className="text-slate-400 block text-[11px]">Nota Promedio Evaluaciones</span>
              <span className="text-lg font-black text-amber-300">{averageGrade > 0 ? `${averageGrade} / 100` : 'Sin notas'}</span>
              <span className="text-[10px] text-slate-400 block">{gradedReports.length} exámenes rendidos</span>
            </div>

            <div className="bg-white/5 backdrop-blur-xs rounded-xl p-3 border border-white/10">
              <span className="text-slate-400 block text-[11px]">Diplomas Oficiales</span>
              <span className="text-lg font-black text-blue-300">{companyCertificates.length} acreditaciones</span>
              <span className="text-[10px] text-slate-400 block">Descargables en PDF</span>
            </div>
          </div>
        </div>
      </div>

      {requestSuccessNotice && (
        <div className="p-4 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-2xl flex items-center gap-3 text-xs sm:text-sm font-semibold animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{requestSuccessNotice}</span>
        </div>
      )}

      {courseAssignNotice && (
        <div className="p-4 bg-blue-50 border border-blue-300 text-blue-900 rounded-2xl flex items-center gap-3 text-xs sm:text-sm font-semibold animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 text-blue-600 shrink-0" />
          <span>{courseAssignNotice}</span>
        </div>
      )}

      {/* NAVIGATION TABS */}
      <div className="flex border-b border-slate-200 bg-white rounded-2xl p-1.5 shadow-xs gap-1.5 overflow-x-auto">
        <button
          id="tab-btn-company-dashboard"
          onClick={() => setActiveTab('company-dashboard')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'company-dashboard'
              ? 'bg-blue-600 text-white shadow-sm font-black'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>Dashboard & Cumplimiento</span>
        </button>

        <button
          onClick={() => setActiveTab('company-courses')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'company-courses'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Catálogo de Capacitaciones ({allPublishedCourses.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('company-users')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'company-users'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Mis Colaboradores ({companyUsers.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('company-requests')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'company-requests'
              ? 'bg-amber-500 text-slate-950 shadow-sm font-black'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>Solicitar Capacitación a Medida ({myTrainingRequests.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('company-certs')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'company-certs'
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Award className="w-4 h-4" />
          <span>Diplomas & Certificaciones ({companyCertificates.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setShowWhatsAppModal(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 ml-auto shrink-0 shadow-xs"
          title="Cotizar o ampliar membresías corporativas por WhatsApp"
        >
          <MessageCircle className="w-4 h-4 text-emerald-600" />
          <span>Cotizar Membresía WhatsApp</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* SUBTAB 0: DASHBOARD DE CUMPLIMIENTO, CONTEO DE PLAN Y CALIFICACIONES */}
      {/* ========================================================================= */}
      {activeTab === 'company-dashboard' && (
        <div className="space-y-6">

          {/* 1. HERO BANNER: CONTEO DE LA VIGENCIA DEL PLAN CORPORATIVO */}
          <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-6 sm:p-7 text-white shadow-xl border border-indigo-900/40 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
              <div className="space-y-2 max-w-2xl">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-3 py-1 rounded-full text-xs font-black bg-blue-500/20 text-blue-300 border border-blue-400/30 flex items-center gap-1.5">
                    <CalendarClock className="w-3.5 h-3.5 text-blue-300" />
                    Vigencia de Acceso Corporativo
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-white/10 text-slate-200 border border-white/10">
                    Plan {planDurationLabel} ({totalPlanDays} días)
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${planStatus.badge}`}>
                    {planStatus.label}
                  </span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                  Dashboard de Cumplimiento & Notas de Colaboradores
                </h2>

                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Supervisa en tiempo real el progreso formativo, las calificaciones obtenidas en las evaluaciones oficiales y el cumplimiento de las capacitaciones asignadas al personal de <strong>{company.name}</strong>.
                </p>

                <div className="pt-2 flex items-center gap-4 text-xs text-slate-400 flex-wrap">
                  <span>Inicio de Vigencia: <strong className="text-white">{formatSpanishDate(startDateStr)}</strong></span>
                  <span>&bull;</span>
                  <span>Término Oficial: <strong className="text-white">{formatSpanishDate(expiresAtStr)}</strong></span>
                </div>

                {/* Export Options Toolbar in Hero Banner */}
                <div className="pt-3 flex items-center gap-2.5 flex-wrap">
                  <button
                    type="button"
                    onClick={handleExportComprehensive}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-xl text-xs shadow-lg transition-all cursor-pointer transform hover:scale-[1.02]"
                    title="Descargar informe completo con todas las métricas, cursos y notas en Excel"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-slate-950" />
                    <span>Descargar Informe Completo (Excel)</span>
                  </button>

                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowExportMenu(!showExportMenu)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold border border-white/15 transition-all cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-300" />
                      <span>Más Opciones de Excel</span>
                      <ChevronRight className={`w-3.5 h-3.5 transition-transform ${showExportMenu ? 'rotate-90' : ''}`} />
                    </button>

                    {showExportMenu && (
                      <>
                        <div className="fixed inset-0 z-30" onClick={() => setShowExportMenu(false)} />
                        <div className="absolute left-0 mt-2 w-72 bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl p-2 z-40 text-xs space-y-1 backdrop-blur-xl">
                          <button
                            type="button"
                            onClick={() => { setShowExportMenu(false); handleExportComprehensive(); }}
                            className="w-full text-left p-2.5 hover:bg-slate-800 rounded-xl text-slate-200 hover:text-white flex items-center gap-2.5 transition-colors cursor-pointer"
                          >
                            <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                              <FileSpreadsheet className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="font-bold">Informe Integral Consolidado</div>
                              <div className="text-[10px] text-slate-400">Todas las hojas (KPIs, Cursos, Notas, Diplomas)</div>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => { setShowExportMenu(false); handleExportExecutiveKpis(); }}
                            className="w-full text-left p-2.5 hover:bg-slate-800 rounded-xl text-slate-200 hover:text-white flex items-center gap-2.5 transition-colors cursor-pointer"
                          >
                            <div className="w-7 h-7 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
                              <BarChart3 className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="font-bold">Resumen de Métricas y Vigencia</div>
                              <div className="text-[10px] text-slate-400">KPIs de cumplimiento, vigencia y promedios</div>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => { setShowExportMenu(false); handleExportCoursesBreakdown(); }}
                            className="w-full text-left p-2.5 hover:bg-slate-800 rounded-xl text-slate-200 hover:text-white flex items-center gap-2.5 transition-colors cursor-pointer"
                          >
                            <div className="w-7 h-7 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
                              <BookOpen className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="font-bold">Rendimiento por Capacitación</div>
                              <div className="text-[10px] text-slate-400">Desglose de cursos, aprobados y reprobados</div>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => { setShowExportMenu(false); handleExportAllMatrix(); }}
                            className="w-full text-left p-2.5 hover:bg-slate-800 rounded-xl text-slate-200 hover:text-white flex items-center gap-2.5 transition-colors cursor-pointer"
                          >
                            <div className="w-7 h-7 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center shrink-0">
                              <Users className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="font-bold">Matriz de Notas de Colaboradores</div>
                              <div className="text-[10px] text-slate-400">Todas las asignaciones con notas y diplomas</div>
                            </div>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Countdown Highlight Card */}
              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/15 flex flex-col justify-between min-w-[280px] shadow-lg">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-blue-200 uppercase tracking-wider">Conteo de Vigencia</span>
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                </div>

                <div className="my-3">
                  <div className="text-4xl sm:text-5xl font-black text-white font-mono tracking-tight">
                    {daysRemaining}
                  </div>
                  <div className="text-xs font-semibold text-blue-300 uppercase tracking-wide mt-0.5">
                    Días Restantes de Acceso
                  </div>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-white/10">
                  <div className="flex items-center justify-between text-[11px] text-slate-300">
                    <span>Transcurrido: {percentElapsed}%</span>
                    <span className="font-mono">{daysElapsed} / {totalPlanDays} días</span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden border border-white/10">
                    <div 
                      className={`h-full rounded-full transition-all duration-700 ${
                        daysRemaining <= 15 ? 'bg-amber-400' : 'bg-gradient-to-r from-blue-400 via-indigo-400 to-emerald-400'
                      }`}
                      style={{ width: `${Math.min(100, Math.max(4, percentElapsed))}%` }}
                    />
                  </div>
                  <p className="text-[10px] text-slate-400 text-right">
                    Habilitado por el Usuario Maestro
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Feedback Notice on Excel Generation */}
          {exportNotice && (
            <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 px-4 py-3 rounded-2xl text-xs flex items-center justify-between shadow-xs animate-fadeIn">
              <div className="flex items-center gap-2.5">
                <div className="w-6 h-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                </div>
                <span className="font-bold">{exportNotice}</span>
              </div>
              <button 
                type="button" 
                onClick={() => setExportNotice(null)}
                className="p-1 text-emerald-700 hover:text-emerald-950 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* 2. EXECUTIVE METRICS HEADER & CARDS */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
              <div>
                <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <Target className="w-4 h-4 text-emerald-600" />
                  Indicadores Clave & KPIs del Equipo
                </h3>
                <p className="text-xs text-slate-500">
                  Resumen consolidado de horas, notas de aprobación y avance global
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportExecutiveKpis}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold transition-all shadow-2xs self-start sm:self-auto cursor-pointer"
                title="Descargar indicadores ejecutivos a Excel"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                <span>Descargar KPIs (Excel)</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            {/* Tasa de Cumplimiento Global */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Cumplimiento Global</span>
                <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center">
                  <Target className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-black text-slate-900 tracking-tight">{globalComplianceRate}%</span>
                  <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                    {completedAssignments} finalizados
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2 mt-2.5 overflow-hidden">
                  <div 
                    className="bg-emerald-500 h-full rounded-full transition-all" 
                    style={{ width: `${globalComplianceRate}%` }} 
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-2">
                  De <strong>{totalAssignedAssignments}</strong> asignaciones ({inProgressAssignments} en curso, {notStartedAssignments} sin iniciar)
                </p>
              </div>
            </div>

            {/* Promedio General de Notas */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Nota Promedio Equipo</span>
                <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center">
                  <Star className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-black text-slate-900 tracking-tight">
                    {averageGrade > 0 ? averageGrade : '--'}
                  </span>
                  <span className="text-sm font-bold text-slate-400">/ 100 pts</span>
                  {averageGrade >= 85 && (
                    <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                      Sobresaliente
                    </span>
                  )}
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2 mt-2.5 overflow-hidden">
                  <div 
                    className="bg-amber-500 h-full rounded-full transition-all" 
                    style={{ width: `${Math.min(100, averageGrade)}%` }} 
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-2">
                  Basado en <strong>{gradedReports.length}</strong> evaluaciones oficiales rendidas
                </p>
              </div>
            </div>

            {/* Tasa de Aprobación */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Tasa de Aprobación</span>
                <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-black text-slate-900 tracking-tight">{passRate}%</span>
                  <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                    {passedEvaluationsCount} aprobados
                  </span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2 mt-2.5 overflow-hidden">
                  <div 
                    className="bg-blue-600 h-full rounded-full transition-all" 
                    style={{ width: `${passRate}%` }} 
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-2">
                  {failedEvaluationsCount > 0 ? (
                    <span className="text-rose-600 font-semibold">{failedEvaluationsCount} reprobados (nota &lt; 80 pts)</span>
                  ) : (
                    <span>100% de éxito en colaboradores evaluados</span>
                  )}
                </p>
              </div>
            </div>

            {/* Horas & Diplomas Obtenidos */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Acreditaciones & Horas</span>
                <div className="w-9 h-9 rounded-xl bg-purple-50 border border-purple-200 text-purple-600 flex items-center justify-center">
                  <Trophy className="w-5 h-5" />
                </div>
              </div>
              <div className="mt-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-3xl font-black text-slate-900 tracking-tight">{companyCertificates.length}</span>
                  <span className="text-xs font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">
                    Diplomas oficiales
                  </span>
                </div>
                <p className="text-xs text-slate-700 font-semibold mt-2 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-purple-600" />
                  <span><strong>{totalTrainingHoursCompleted} horas</strong> académicas acumuladas</span>
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Certificados con código QR verificable
                </p>
              </div>
            </div>

          </div>
        </div>

          {/* 3. DESGLOSE DE CUMPLIMIENTO Y NOTAS POR CAPACITACIÓN */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-blue-600" />
                  Rendimiento y Cumplimiento por Capacitación
                </h3>
                <p className="text-xs text-slate-500">
                  Desglose del progreso del equipo, tasa de finalización y promedio de notas obtenido en cada curso habilitado.
                </p>
              </div>
              <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
                <button
                  type="button"
                  onClick={handleExportCoursesBreakdown}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs"
                  title="Descargar tabla comparativa de todas las capacitaciones a Excel"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Descargar Cursos (Excel)</span>
                </button>
                <span className="text-xs font-bold text-slate-600 bg-slate-100 px-3 py-1.5 rounded-xl">
                  {perCourseStats.length} capacitaciones evaluadas
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {perCourseStats.map((item) => (
                <div 
                  key={`course-stat-${item.course.id}`}
                  className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 hover:bg-white hover:border-blue-300 hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-blue-100 text-blue-800">
                        {item.course.category}
                      </span>
                      <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {item.course.durationHours} hrs
                      </span>
                    </div>

                    <h4 className="text-xs font-black text-slate-900 line-clamp-2 leading-snug">
                      {item.course.title}
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Relator: {item.course.instructorName}
                    </p>

                    {/* Progress Bar of Course Compliance */}
                    <div className="mt-3.5 space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-slate-600">Cumplimiento del Equipo:</span>
                        <strong className="text-blue-900 font-bold">{item.complianceRate}%</strong>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                        <div 
                          className="bg-blue-600 h-full rounded-full transition-all" 
                          style={{ width: `${item.complianceRate}%` }} 
                        />
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-slate-500 pt-0.5">
                        <span>{item.completedCount} de {item.assignedCount} colaboradores</span>
                        <span>{item.inProgressCount} en curso &bull; {item.notStartedCount} sin iniciar</span>
                      </div>
                    </div>
                  </div>

                  {/* Course Grade Performance */}
                  <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-500 block uppercase font-bold">Nota Promedio:</span>
                      {item.avgScore !== null ? (
                        <div className="flex items-baseline gap-1">
                          <span className={`text-base font-black ${item.avgScore >= 80 ? 'text-emerald-700' : 'text-rose-700'}`}>
                            {item.avgScore}
                          </span>
                          <span className="text-[10px] text-slate-400">/ 100</span>
                        </div>
                      ) : (
                        <span className="text-xs font-semibold text-slate-400 italic">Pendiente</span>
                      )}
                    </div>

                    <div className="text-right flex items-center gap-1.5">
                      {item.passedCount > 0 && (
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                          {item.passedCount} aprobados
                        </span>
                      )}
                      {item.failedCount > 0 && (
                        <span className="text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full">
                          {item.failedCount} reprobados
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          const courseReports = employeeCourseReports.filter(r => r.course.id === item.course.id);
                          exportSingleCourseExcel(company, item, courseReports);
                          notifyExportSuccess(`Excel descargado para "${item.course.title}"`);
                        }}
                        className="p-1.5 text-emerald-700 hover:text-emerald-900 hover:bg-emerald-50 border border-emerald-200 rounded-lg transition-colors cursor-pointer"
                        title="Descargar datos y notas de los colaboradores de este curso en Excel"
                      >
                        <FileSpreadsheet className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDashFilterCourseId(item.course.id);
                          const el = document.getElementById('section-employee-grades-table');
                          if (el) el.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                        title="Filtrar colaboradores de este curso en la tabla"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 4. MATRIZ DETALLADA: NOTAS Y CUMPLIMIENTO INDIVIDUAL POR COLABORADOR */}
          <div id="section-employee-grades-table" className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            
            {/* Header & Interactive Filter Controls */}
            <div className="p-6 border-b border-slate-100 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                    <GraduationCap className="w-5 h-5 text-blue-600" />
                    Notas de Colaboradores e Individual por Capacitación
                  </h3>
                  <p className="text-xs text-slate-500">
                    Consulta el estatus, avance, porcentaje y calificación obtenida en la evaluación final de cada capacitación asignada.
                  </p>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
                  <button
                    type="button"
                    onClick={handleExportFilteredMatrix}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
                    title="Descargar exactamente los datos que cumplen con los filtros actuales en Excel"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Descargar Filtrados ({filteredDashboardReports.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportAllMatrix}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 rounded-xl text-xs font-bold transition-all cursor-pointer"
                    title="Descargar todas las asignaciones sin filtro a Excel"
                  >
                    <Download className="w-3.5 h-3.5 text-slate-600" />
                    <span>Descargar Todo ({employeeCourseReports.length})</span>
                  </button>
                  <span className="text-xs font-bold text-slate-600 bg-slate-100 px-3 py-1.5 rounded-xl">
                    {filteredDashboardReports.length} asignaciones
                  </span>
                </div>
              </div>

              {/* Filters Toolbar */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2">
                
                {/* Search Input */}
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Buscar empleado, cargo o email..."
                    value={dashSearchUser}
                    onChange={(e) => setDashSearchUser(e.target.value)}
                    className="w-full pl-9 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                {/* Filter by Course */}
                <div>
                  <select
                    value={dashFilterCourseId}
                    onChange={(e) => setDashFilterCourseId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 cursor-pointer"
                  >
                    <option value="ALL">Todas las Capacitaciones</option>
                    {companyCourses.map(c => (
                      <option key={`filter-c-${c.id}`} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Filter by Department */}
                <div>
                  <select
                    value={dashFilterDept}
                    onChange={(e) => setDashFilterDept(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 cursor-pointer"
                  >
                    <option value="ALL">Todas las Áreas / Departamentos</option>
                    {uniqueDepartments.map(dept => (
                      <option key={`filter-dept-${dept}`} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Filter by Grade / Status */}
                <div>
                  <select
                    value={dashFilterStatus}
                    onChange={(e) => setDashFilterStatus(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none focus:ring-2 focus:ring-blue-500 text-slate-800 cursor-pointer font-medium"
                  >
                    <option value="ALL">Todos los Estados de Evaluación</option>
                    <option value="PASSED">Solo Evaluaciones Aprobadas (&gt;= 80 pts)</option>
                    <option value="FAILED">Solo Evaluaciones Reprobadas (&lt; 80 pts)</option>
                    <option value="IN_PROGRESS">En Curso / Pendiente de Examen</option>
                    <option value="NOT_STARTED">Sin Iniciar</option>
                  </select>
                </div>
              </div>

              {(dashSearchUser || dashFilterCourseId !== 'ALL' || dashFilterDept !== 'ALL' || dashFilterStatus !== 'ALL') && (
                <div className="flex items-center justify-between text-xs pt-1 text-slate-500">
                  <span>Filtros aplicados activos</span>
                  <button
                    type="button"
                    onClick={() => {
                      setDashSearchUser('');
                      setDashFilterCourseId('ALL');
                      setDashFilterDept('ALL');
                      setDashFilterStatus('ALL');
                    }}
                    className="text-blue-600 hover:text-blue-800 font-bold hover:underline cursor-pointer"
                  >
                    Limpiar todos los filtros
                  </button>
                </div>
              )}
            </div>

            {/* Table Matrix */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/80 text-slate-600 border-b border-slate-200">
                    <th className="py-3 px-4 font-bold">Colaborador / Empleado</th>
                    <th className="py-3 px-4 font-bold">Área & Cargo</th>
                    <th className="py-3 px-4 font-bold">Capacitación Asignada</th>
                    <th className="py-3 px-4 font-bold">Progreso de Lecciones</th>
                    <th className="py-3 px-4 font-bold">Estado</th>
                    <th className="py-3 px-4 font-bold">Nota / Calificación</th>
                    <th className="py-3 px-4 font-bold">Diploma</th>
                    <th className="py-3 px-4 font-bold text-right">Ficha Individual</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredDashboardReports.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-400">
                        <AlertCircle className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                        <p className="font-semibold text-slate-700">No se encontraron registros con los filtros seleccionados.</p>
                        <p className="text-xs text-slate-400 mt-1">Prueba cambiando los criterios de búsqueda o limpia los filtros.</p>
                      </td>
                    </tr>
                  ) : (
                    filteredDashboardReports.map((report, idx) => {
                      const isPassed = report.evaluationStatus === 'PASSED';
                      const isFailed = report.evaluationStatus === 'FAILED';
                      const isCompleted = report.status === 'COMPLETED';

                      return (
                        <tr key={`dash-rep-${report.user.id}-${report.course.id}-${idx}`} className="hover:bg-blue-50/40 transition-colors">
                          
                          {/* Colaborador */}
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2.5">
                              {report.user.avatarUrl ? (
                                <img src={report.user.avatarUrl} alt={report.user.name} className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0" />
                              ) : (
                                <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-xs shrink-0">
                                  {report.user.name.charAt(0)}
                                </div>
                              )}
                              <div>
                                <p className="font-bold text-slate-900 leading-tight">{report.user.name}</p>
                                <p className="text-[11px] text-slate-400 truncate max-w-[170px]" title={report.user.email}>
                                  {report.user.email}
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* Área & Cargo */}
                          <td className="py-3 px-4">
                            <p className="font-medium text-slate-800 leading-tight">{report.user.department || 'General'}</p>
                            <p className="text-[11px] text-slate-400">{report.user.jobTitle || 'Colaborador'}</p>
                          </td>

                          {/* Capacitación Asignada */}
                          <td className="py-3 px-4">
                            <p className="font-bold text-slate-900 line-clamp-1" title={report.course.title}>
                              {report.course.title}
                            </p>
                            <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-slate-500">
                              <span className="font-semibold text-blue-700">{report.course.category}</span>
                              <span>&bull;</span>
                              <span>{report.course.durationHours} hrs</span>
                            </div>
                          </td>

                          {/* Progreso de Lecciones */}
                          <td className="py-3 px-4">
                            <div className="w-32 space-y-1">
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="font-bold text-slate-800">{report.progressPercentage}%</span>
                                <span className="text-[10px] text-slate-400 font-mono">
                                  {report.completedLessons}/{report.totalLessons} mod.
                                </span>
                              </div>
                              <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                                <div 
                                  className={`h-full rounded-full transition-all ${
                                    report.progressPercentage === 100 ? 'bg-emerald-500' : 'bg-blue-600'
                                  }`}
                                  style={{ width: `${report.progressPercentage}%` }} 
                                />
                              </div>
                            </div>
                          </td>

                          {/* Estado */}
                          <td className="py-3 px-4">
                            {isCompleted ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <CheckCircle2 className="w-3 h-3" /> Completado
                              </span>
                            ) : report.status === 'IN_PROGRESS' ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                                <Clock className="w-3 h-3" /> En Curso
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600">
                                No Iniciado
                              </span>
                            )}
                          </td>

                          {/* Nota / Calificación Obtenida */}
                          <td className="py-3 px-4">
                            {report.score !== undefined ? (
                              <div className="space-y-0.5">
                                <div className="flex items-center gap-1.5">
                                  <span className={`text-sm font-black font-mono ${
                                    isPassed ? 'text-emerald-700' : 'text-rose-700'
                                  }`}>
                                    {report.score} / 100
                                  </span>
                                  {isPassed ? (
                                    <span className="text-[10px] font-black px-2 py-0.2 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-300">
                                      Aprobado
                                    </span>
                                  ) : (
                                    <span className="text-[10px] font-black px-2 py-0.2 rounded-md bg-rose-100 text-rose-800 border border-rose-300">
                                      Reprobado
                                    </span>
                                  )}
                                </div>
                                {report.evaluationDate && (
                                  <p className="text-[10px] text-slate-400">
                                    Rendido: {report.evaluationDate}
                                  </p>
                                )}
                              </div>
                            ) : report.status === 'IN_PROGRESS' || isCompleted ? (
                              <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                                Pendiente Examen
                              </span>
                            ) : (
                              <span className="text-[11px] text-slate-400 italic">
                                Sin evaluación
                              </span>
                            )}
                          </td>

                          {/* Diploma */}
                          <td className="py-3 px-4">
                            {report.certificate ? (
                              <button
                                type="button"
                                onClick={() => setSelectedDiploma(report.certificate!)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg text-[11px] font-bold transition-all cursor-pointer shadow-xs"
                                title="Ver diploma oficial emitido"
                              >
                                <Award className="w-3.5 h-3.5 text-amber-600" />
                                <span>Ver Diploma</span>
                              </button>
                            ) : isPassed ? (
                              <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" /> Acreditado
                              </span>
                            ) : (
                              <span className="text-[10px] text-slate-400">--</span>
                            )}
                          </td>

                          {/* Ficha Individual & Descarga Excel */}
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleExportIndividualEmployee(report.user)}
                                className="p-1.5 text-emerald-700 hover:text-emerald-900 hover:bg-emerald-50 border border-emerald-200 rounded-xl text-[11px] font-bold transition-all inline-flex items-center cursor-pointer shadow-2xs"
                                title={`Descargar historial académico de ${report.user.name} en Excel`}
                              >
                                <FileSpreadsheet className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setSelectedEmployeeRecord(report.user)}
                                className="px-2.5 py-1.5 bg-slate-100 hover:bg-blue-600 hover:text-white text-slate-700 rounded-xl text-[11px] font-bold transition-all inline-flex items-center gap-1 cursor-pointer"
                                title="Ver expediente individual de todas las capacitaciones de este colaborador"
                              >
                                <UserCheck className="w-3.5 h-3.5" />
                                <span>Ficha Individual</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Table Footer Summary */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
              <div className="flex items-center gap-3">
                <span>Nota mínima de aprobación en plataforma: <strong>80 / 100 puntos</strong></span>
                <span>&bull;</span>
                <span className="text-emerald-700 font-semibold">{passedEvaluationsCount} evaluaciones aprobadas</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportFilteredMatrix}
                  className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1 rounded-xl transition-colors cursor-pointer"
                  title="Exportar datos visibles según filtros a Excel"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Descargar estas {filteredDashboardReports.length} asignaciones en Excel</span>
                </button>
                <div className="text-slate-500 font-medium">
                  Mostrando {filteredDashboardReports.length} asignaciones formativas
                </div>
              </div>
            </div>
          </div>

        </div>
      )}

      {/* TAB 1: CATÁLOGO DE CAPACITACIONES, BUSCADOR, FILTRADO POR ÁREA Y MÁS RECIENTES */}
      {activeTab === 'company-courses' && (
        <div className="space-y-6">
          
          {/* DEMO NOTICE BANNER IF COMPANY IS IN 4-DAY DEMO MODE */}
          {company.isDemo && (
            <div className="bg-gradient-to-r from-amber-500/15 via-amber-600/10 to-orange-500/15 border-2 border-amber-500/40 rounded-3xl p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start sm:items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0 shadow-md">
                  <Sparkles className="w-6 h-6 fill-slate-950" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-amber-400 text-slate-950 uppercase tracking-wider">
                      Demostración Corporativa Activa (4 Días &bull; 3 Cursos)
                    </span>
                    <span className="text-xs font-bold text-amber-900 bg-amber-200/80 px-2 py-0.5 rounded-full">
                      {company.assignedCourseIds.length} de 3 cursos habilitados
                    </span>
                  </div>
                  <p className="text-xs text-amber-950 mt-1 max-w-3xl">
                    Tu empresa tiene acceso a una demostración de 4 días con cupo para evaluar hasta <strong>3 capacitaciones oficiales</strong>. Los programas restantes se encuentran bloqueados en periodo de prueba.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowWhatsAppModal(true)}
                className="px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white text-xs font-black rounded-xl shadow-md shadow-emerald-700/20 transition-all flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                <MessageCircle className="w-4 h-4 text-white" />
                <span>Cotizar Desbloqueo Total WhatsApp</span>
              </button>
            </div>
          )}

          {/* 1. SECCIÓN: CAPACITACIONES MÁS RECIENTES */}
          <div className="bg-gradient-to-br from-indigo-900 via-slate-900 to-blue-950 rounded-3xl p-6 sm:p-7 text-white shadow-lg border border-indigo-800/40 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 relative z-10">
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-amber-400 text-slate-950 shadow-xs mb-2">
                  <Flame className="w-3.5 h-3.5 fill-slate-950" />
                  Novedades & Últimos Lanzamientos
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                  Capacitaciones Más Recientes en la Plataforma
                </h2>
                <p className="text-xs text-slate-300 mt-1 max-w-2xl">
                  Nuevos programas incorporados y habilitados por la Dirección Académica de TalentUp Academy by Optimun Talent para fortalecer las competencias de tus colaboradores.
                </p>
              </div>

              <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-white/10 text-slate-200 border border-white/10 shrink-0 self-start sm:self-auto">
                {recentCourses.length} Cursos Recientes
              </span>
            </div>

            {/* Recent Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 relative z-10">
              {recentCourses.map((course) => {
                const isAssignedToComp = company.assignedCourseIds.includes(course.id);
                const isLockedForDemo = company.isDemo && !isAssignedToComp;
                const enrolledCount = companyUsers.filter(u => {
                  const list = u.assignedCourseIds || company.assignedCourseIds;
                  return list.includes(course.id);
                }).length;

                return (
                  <div
                    key={`recent-${course.id}`}
                    className={`rounded-2xl border p-4 flex flex-col justify-between transition-all group shadow-md backdrop-blur-md ${
                      isLockedForDemo 
                        ? 'bg-slate-950/60 border-amber-500/30 opacity-90' 
                        : 'bg-white/10 border-white/15 hover:bg-white/15'
                    }`}
                  >
                    <div>
                      {/* Thumbnail & Badges */}
                      <div className="relative aspect-video rounded-xl overflow-hidden mb-3 border border-white/10">
                        <img
                          src={course.thumbnailUrl}
                          alt={course.title}
                          className={`w-full h-full object-cover transition-transform duration-300 ${isLockedForDemo ? 'grayscale-[50%] brightness-75' : 'group-hover:scale-105'}`}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
                        
                        {isLockedForDemo ? (
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md text-[10px] font-black bg-amber-400 text-slate-950 flex items-center gap-1 shadow-xs">
                            <Lock className="w-3 h-3 text-slate-950" /> Bloqueado en Demo
                          </span>
                        ) : (
                          <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md text-[10px] font-black bg-amber-400 text-slate-950 flex items-center gap-1 shadow-xs">
                            <Sparkles className="w-3 h-3" /> ¡Nuevo!
                          </span>
                        )}

                        <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-900/80 text-white backdrop-blur-xs">
                          {course.category}
                        </span>
                        <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-900/80 text-white backdrop-blur-xs flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {course.durationHours} hrs
                        </span>
                      </div>

                      <h3 className="text-sm font-bold text-white line-clamp-2 leading-snug group-hover:text-blue-300 transition-colors">
                        {course.title}
                      </h3>
                      <p className="text-[11px] text-slate-300 line-clamp-2 mt-1">
                        {course.subtitle || course.description}
                      </p>

                      <div className="mt-2.5 pt-2 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-300">
                        <span>Relator: <strong>{course.instructorName}</strong></span>
                        <span className="font-mono text-[10px] text-slate-400">
                          {course.createdAt ? formatSpanishDate(course.createdAt) : 'Reciente'}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-white/10 flex flex-col gap-2">
                      <div className="flex items-center justify-between text-[11px]">
                        {company.isDemo ? (
                          isAssignedToComp ? (
                            <span className="text-amber-300 font-bold flex items-center gap-1">
                              <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Habilitado en Demo (1 de 3)
                            </span>
                          ) : (
                            <span className="text-amber-400/90 font-medium flex items-center gap-1">
                              <Lock className="w-3.5 h-3.5 text-amber-400" /> Bloqueado en Demo (Máx 3)
                            </span>
                          )
                        ) : isAssignedToComp ? (
                          <span className="text-emerald-400 font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Habilitado en tu empresa
                          </span>
                        ) : (
                          <span className="text-blue-300 font-medium">
                            Disponible en plataforma
                          </span>
                        )}
                        <span className="text-slate-400 text-[10px]">
                          {enrolledCount} asignados
                        </span>
                      </div>

                      {isLockedForDemo ? (
                        <button
                          type="button"
                          onClick={() => setShowWhatsAppModal(true)}
                          className="w-full px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-400/30 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                        >
                          <Lock className="w-3.5 h-3.5 text-amber-300" />
                          <span>Desbloquear con Plan Corporativo</span>
                        </button>
                      ) : (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenCoursePreview(course)}
                            className="px-3 py-1.5 bg-white text-slate-950 hover:bg-slate-100 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 shadow-sm cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5 text-blue-600" />
                            <span>Acceder</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenAssignCourseModal(course)}
                            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 shadow-sm cursor-pointer"
                          >
                            <Users className="w-3.5 h-3.5" />
                            <span>Asignar</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 2. ESPACIO DE CAPACITACIONES POR ÁREA Y FILTRADO */}
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-100 mb-1">
                  <Compass className="w-3.5 h-3.5" />
                  Especialidades Corporativas
                </div>
                <h3 className="text-base font-black text-slate-900">
                  Exploración de Capacitaciones por Área
                </h3>
                <p className="text-xs text-slate-500">
                  Haz clic en un área temática para filtrar automáticamente los cursos y ver su contenido detallado:
                </p>
              </div>

              {selectedCategory !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setSelectedCategory('ALL')}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-1 cursor-pointer self-start sm:self-auto"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Restablecer Filtro de Área</span>
                </button>
              )}
            </div>

            {/* Interactive Area Cards */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              {AREAS.map((area) => {
                const isSelected = selectedCategory === area.id;
                const IconComponent = area.icon;

                return (
                  <button
                    key={area.id}
                    type="button"
                    onClick={() => setSelectedCategory(area.id)}
                    className={`p-3.5 rounded-2xl border text-left transition-all flex flex-col justify-between group cursor-pointer relative ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/80 shadow-md ring-2 ring-blue-500/20'
                        : 'border-slate-200 bg-slate-50/60 hover:bg-white hover:border-slate-300 hover:shadow-xs'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                        isSelected ? 'bg-blue-600 text-white shadow-xs' : 'bg-white border border-slate-200 text-slate-700 group-hover:text-blue-600'
                      }`}>
                        <IconComponent className="w-4 h-4" />
                      </div>
                      <span className={`text-[11px] font-black px-2 py-0.5 rounded-full ${
                        isSelected ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-700'
                      }`}>
                        {area.count}
                      </span>
                    </div>

                    <div>
                      <h4 className={`text-xs font-bold leading-tight ${isSelected ? 'text-blue-950 font-black' : 'text-slate-800'}`}>
                        {area.name}
                      </h4>
                      <p className="text-[10px] text-slate-500 mt-1 line-clamp-2 leading-tight">
                        {area.description}
                      </p>
                    </div>

                    {isSelected && (
                      <span className="mt-2 text-[10px] font-black text-blue-700 flex items-center gap-0.5">
                        <Check className="w-3 h-3" /> Filtrado activo
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. BARRA DE BÚSQUEDA Y FILTROS PRINCIPALES */}
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              
              {/* Buscador en Tiempo Real */}
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Buscar por nombre de capacitación, relator, palabras clave o módulo..."
                  value={courseSearch}
                  onChange={(e) => setCourseSearch(e.target.value)}
                  className="w-full pl-10 pr-9 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
                />
                {courseSearch && (
                  <button
                    type="button"
                    onClick={() => setCourseSearch('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    title="Limpiar búsqueda"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Selector de Alcance: Catálogo Completo vs Asignadas a Empresa */}
              <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs shrink-0">
                <button
                  type="button"
                  onClick={() => setCatalogScope('all')}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                    catalogScope === 'all'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Todas en Plataforma ({allPublishedCourses.length})
                </button>
                <button
                  type="button"
                  onClick={() => setCatalogScope('assigned')}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                    catalogScope === 'assigned'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Habilitadas para Mi Empresa ({companyCourses.length})
                </button>
              </div>
            </div>

            {/* Status & Results Summary Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs text-slate-500">
              <div className="flex items-center gap-2 flex-wrap">
                <span>
                  Mostrando <strong>{filteredCourses.length}</strong> de {baseCourseList.length} capacitaciones
                </span>
                {selectedCategory !== 'ALL' && (
                  <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-bold border border-blue-200 text-[11px]">
                    Área: {selectedCategory}
                  </span>
                )}
                {courseSearch && (
                  <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 font-bold border border-amber-200 text-[11px]">
                    Búsqueda: "{courseSearch}"
                  </span>
                )}
              </div>

              {(selectedCategory !== 'ALL' || courseSearch || catalogScope !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('ALL');
                    setCourseSearch('');
                    setCatalogScope('all');
                  }}
                  className="text-blue-600 hover:underline font-bold text-xs self-start sm:self-auto cursor-pointer"
                >
                  Restablecer todos los filtros
                </button>
              )}
            </div>
          </div>

          {/* 4. GRILLA PRINCIPAL DE CAPACITACIONES */}
          {filteredCourses.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-4">
              <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto text-slate-400">
                <Search className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-slate-800">
                No se encontraron capacitaciones
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                No hay capacitaciones que coincidan con los filtros aplicados o término de búsqueda. Prueba con otra categoría o solicita un curso a medida.
              </p>
              <div className="flex justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('ALL');
                    setCourseSearch('');
                    setCatalogScope('all');
                  }}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Limpiar Filtros
                </button>
                <button
                  type="button"
                  onClick={() => setShowRequestModal(true)}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-bold cursor-pointer flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Solicitar este tema al Maestro</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredCourses.map((course) => {
                const isAssignedToCompany = company.assignedCourseIds.includes(course.id);
                const isLockedForDemo = company.isDemo && !isAssignedToCompany;
                const assignedCollaborators = companyUsers.filter(u => {
                  const list = u.assignedCourseIds || company.assignedCourseIds;
                  return list.includes(course.id);
                });

                return (
                  <div
                    key={course.id}
                    className={`rounded-3xl border p-5 shadow-sm transition-all flex flex-col justify-between group relative overflow-hidden ${
                      isLockedForDemo
                        ? 'bg-slate-50/70 border-amber-200 hover:border-amber-300'
                        : 'bg-white border-slate-200 hover:shadow-md'
                    }`}
                  >
                    <div>
                      {/* Course Image Header */}
                      <div className="relative aspect-video rounded-2xl overflow-hidden mb-4 border border-slate-100">
                        <img
                          src={course.thumbnailUrl}
                          alt={course.title}
                          className={`w-full h-full object-cover transition-transform duration-300 ${isLockedForDemo ? 'grayscale-[40%] brightness-90' : 'group-hover:scale-105'}`}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/20 to-transparent" />
                        
                        <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                          {isLockedForDemo ? (
                            <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-black bg-amber-500 text-slate-950 shadow-xs flex items-center gap-1">
                              <Lock className="w-3 h-3 text-slate-950" />
                              Bloqueado en Demo
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-black bg-blue-600 text-white shadow-xs">
                              {course.category}
                            </span>
                          )}
                          {company.isDemo && isAssignedToCompany && (
                            <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-black bg-amber-400 text-slate-950 shadow-xs flex items-center gap-1">
                              <Sparkles className="w-3 h-3" />
                              Demo Autorizado
                            </span>
                          )}
                        </div>

                        <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between text-[11px] text-white">
                          <span className="flex items-center gap-1 font-bold">
                            <Clock className="w-3.5 h-3.5 text-blue-300" />
                            {course.durationHours} hrs lectivas
                          </span>
                          <span className="flex items-center gap-1 font-medium bg-slate-950/60 backdrop-blur-xs px-2 py-0.5 rounded-md">
                            <Video className="w-3.5 h-3.5 text-blue-300" />
                            {course.lessons.length} clases
                          </span>
                        </div>

                        {/* Quick Play/Access overlay button or Lock overlay */}
                        {isLockedForDemo ? (
                          <div
                            onClick={() => setShowWhatsAppModal(true)}
                            className="absolute inset-0 bg-slate-950/60 backdrop-blur-2xs flex flex-col items-center justify-center p-3 text-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                          >
                            <div className="w-11 h-11 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center mb-1.5 shadow-lg">
                              <Lock className="w-5 h-5 text-slate-950" />
                            </div>
                            <span className="text-xs font-black text-white">Capacitación Bloqueada</span>
                            <span className="text-[10px] text-amber-300 font-semibold mt-0.5">Haz clic para cotizar plan corporativo</span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleOpenCoursePreview(course)}
                            className="absolute inset-0 m-auto w-12 h-12 rounded-full bg-blue-600/90 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg hover:scale-110 cursor-pointer"
                            title="Acceder a la capacitación"
                          >
                            <Play className="w-5 h-5 fill-white ml-0.5" />
                          </button>
                        )}
                      </div>

                      {/* Title & Description */}
                      <h3 className="text-base font-bold text-slate-900 leading-snug group-hover:text-blue-600 transition-colors">
                        {course.title}
                      </h3>
                      {course.subtitle && (
                        <p className="text-xs font-medium text-slate-600 mt-1 line-clamp-1">
                          {course.subtitle}
                        </p>
                      )}
                      <p className="text-xs text-slate-500 mt-1.5 line-clamp-2 leading-relaxed">
                        {course.description}
                      </p>

                      {/* Instructor info */}
                      <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                        <div>
                          <span className="text-[10px] text-slate-400 block leading-tight">Instructor Titular:</span>
                          <span className="font-bold text-slate-800 leading-tight">{course.instructorName}</span>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] text-slate-400 block leading-tight">Evaluación:</span>
                          <span className="font-bold text-emerald-600 leading-tight">&ge; {course.evaluation.passingScore} pts</span>
                        </div>
                      </div>

                      {/* Company Status Badge */}
                      <div className="mt-3 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1.5">
                          {company.isDemo ? (
                            isAssignedToCompany ? (
                              <span className="inline-flex items-center gap-1 font-black text-amber-700 text-[11px]">
                                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                                Habilitada en Demo (1 de 3)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 font-bold text-slate-500 text-[11px]">
                                <Lock className="w-3.5 h-3.5 text-amber-600" />
                                Bloqueada en Demo (Límite 3 Cursos)
                              </span>
                            )
                          ) : isAssignedToCompany ? (
                            <span className="inline-flex items-center gap-1 font-bold text-emerald-700 text-[11px]">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              Habilitada para tu Empresa
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-bold text-blue-700 text-[11px]">
                              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                              Habilitada por Usuario Maestro
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-bold text-slate-700">
                          {assignedCollaborators.length} de {companyUsers.length} asignados
                        </span>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    {isLockedForDemo ? (
                      <div className="mt-4 pt-3 border-t border-slate-100 flex flex-col gap-2">
                        <button
                          type="button"
                          onClick={() => setShowWhatsAppModal(true)}
                          className="w-full py-2.5 px-3 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-black rounded-xl text-xs transition-all flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                        >
                          <Lock className="w-4 h-4 text-slate-950" />
                          <span>Desbloquear Curso con Plan Corporativo</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowWhatsAppModal(true)}
                          className="w-full py-1 text-[11px] font-bold text-emerald-700 hover:text-emerald-800 flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Consultar precios por WhatsApp</span>
                        </button>
                      </div>
                    ) : (
                      <div className="mt-4 pt-3 border-t border-slate-100 flex flex-col gap-2">
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenCoursePreview(course)}
                            className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold border border-blue-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                            title="Acceder a videos, módulos y programa completo"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Acceder</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenAssignCourseModal(course)}
                            className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                            title="Asignar este curso a colaboradores de tu empresa"
                          >
                            <Users className="w-3.5 h-3.5" />
                            <span>Asignar</span>
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            // Quick assign to all collaborators
                            companyUsers.forEach(u => {
                              const current = u.assignedCourseIds || company.assignedCourseIds;
                              if (!current.includes(course.id)) {
                                onUpdateUser({
                                  ...u,
                                  assignedCourseIds: [...current, course.id],
                                  assignedCoursesCount: current.length + 1,
                                });
                              }
                            });
                            setCourseAssignNotice(`"${course.title}" asignado a todos los colaboradores de tu empresa.`);
                            setTimeout(() => setCourseAssignNotice(null), 4000);
                          }}
                          className="w-full py-1.5 text-[11px] font-semibold text-slate-500 hover:text-slate-800 transition-colors text-center cursor-pointer"
                        >
                          Asignar a todo el equipo ({companyUsers.length} colaboradores)
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: GESTIÓN DE COLABORADORES */}
      {activeTab === 'company-users' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar colaborador por nombre, correo o departamento..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  generateNewPassword();
                  setShowAddUserModal(true);
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Dar de Alta Colaborador</span>
              </button>
            </div>
          </div>

          {/* Table of Company Collaborators */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-slate-900">Nómina de Colaboradores Registrados</h3>
                <p className="text-xs text-slate-500">Tus colaboradores ingresan como estudiantes al portal con estas credenciales</p>
              </div>
              <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
                {companyUsers.length} de {company.maxCollaborators} cupos
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/75 text-slate-500 border-b border-slate-200">
                    <th className="py-3 px-4 font-bold">Colaborador</th>
                    <th className="py-3 px-4 font-bold">Cargo & Área</th>
                    <th className="py-3 px-4 font-bold">Credenciales de Acceso</th>
                    <th className="py-3 px-4 font-bold">Capacitaciones Asignadas</th>
                    <th className="py-3 px-4 font-bold">Vigencia</th>
                    <th className="py-3 px-4 font-bold">Estado</th>
                    <th className="py-3 px-4 font-bold text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {companyUsers
                    .filter(u => 
                      u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
                      u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
                      (u.department && u.department.toLowerCase().includes(userSearch.toLowerCase()))
                    )
                    .map((user) => {
                      const userCourses = user.assignedCourseIds || company.assignedCourseIds;
                      const isActive = user.status === 'ACTIVE';

                      return (
                        <tr key={user.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={user.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'}
                                alt={user.name}
                                className="w-8 h-8 rounded-full object-cover border border-slate-200"
                              />
                              <div>
                                <p className="font-bold text-slate-900 leading-tight">{user.name}</p>
                                <p className="text-[11px] text-slate-500 font-mono leading-tight">{user.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="font-semibold text-slate-800">{user.jobTitle || 'Colaborador'}</p>
                            <p className="text-[11px] text-slate-500">{user.department || 'General'}</p>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="bg-slate-50 border border-slate-200 rounded-lg p-1.5 space-y-0.5 max-w-[190px]">
                              <div className="flex items-center justify-between gap-1 text-[11px] font-mono text-blue-700 font-bold">
                                <span>{user.temporaryPassword || 'Optimum2026!'}</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard.writeText(user.temporaryPassword || 'Optimum2026!');
                                    setCopiedPassUserId(user.id);
                                    setTimeout(() => setCopiedPassUserId(null), 2000);
                                  }}
                                  className="text-slate-400 hover:text-blue-600 transition-colors cursor-pointer"
                                  title="Copiar contraseña del estudiante"
                                >
                                  {copiedPassUserId === user.id ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  ) : (
                                    <KeyRound className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="px-2 py-0.5 bg-blue-50 text-blue-700 font-bold rounded text-[11px] border border-blue-200">
                                {userCourses.length} asignadas
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setManagingCoursesUser(user);
                                  setCollaboratorCourseIds([...userCourses]);
                                }}
                                className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded text-[11px] transition-colors cursor-pointer"
                                title="Seleccionar cursos asignados a este colaborador"
                              >
                                Gestionar
                              </button>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-500">
                            {user.accessExpiresAt ? formatSpanishDate(user.accessExpiresAt) : 'Sin límite'}
                          </td>
                          <td className="py-3.5 px-4">
                            {isActive ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <CheckCircle2 className="w-3 h-3" /> Activo
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                <XCircle className="w-3 h-3" /> Baja
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5 justify-end">
                              <button
                                type="button"
                                onClick={() => onToggleUserStatus(user.id)}
                                className={`px-2 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer ${
                                  user.status === 'ACTIVE'
                                    ? 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                                    : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                }`}
                              >
                                {user.status === 'ACTIVE' ? 'Pausar' : 'Activar'}
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteUser(user.id)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                                title="Eliminar colaborador"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SOLICITAR CAPACITACIÓN O DEMOSTRACIÓN AL MAESTRO */}
      {activeTab === 'company-requests' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 text-xs font-bold border border-amber-200">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                Servicio Exclusivo B2B • Soporte del Usuario Maestro
              </div>
              <h2 className="text-lg font-black text-slate-900 mt-1">Requerimientos & Demostraciones de Capacitación</h2>
              <p className="text-xs text-slate-500 mt-0.5 max-w-2xl leading-relaxed">
                Solicita una <strong>Demostración de 4 días (hasta 3 cursos)</strong> para evaluar con tus líderes de RRHH o pide el diseño de una <strong>capacitación a medida</strong> adaptada a las directrices de tu empresa.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleOpenRequestDemoModal}
                className="px-4 py-2.5 bg-gradient-to-r from-amber-500 via-amber-400 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 text-xs font-black rounded-xl flex items-center gap-2 shadow-md shadow-amber-500/25 ring-2 ring-amber-400/40 transition-all cursor-pointer hover:scale-[1.02]"
              >
                <Sparkles className="w-4 h-4 fill-slate-950 text-slate-950" />
                <span>Solicitar Demostración (4 Días • 3 Cursos)</span>
              </button>
              <button
                type="button"
                onClick={handleOpenCustomRequestModal}
                className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-sm transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Capacitación a Medida</span>
              </button>
            </div>
          </div>

          {/* List of Requests */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Historial de Requerimientos y Solicitudes de Demostración</h3>

            {myTrainingRequests.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-300 rounded-2xl text-slate-500 text-xs space-y-2">
                <p>Aún no has solicitado capacitaciones o demostraciones. Puedes solicitar una demostración de 4 días para que el Usuario Maestro habilite hasta 3 cursos para tu equipo.</p>
                <button
                  type="button"
                  onClick={handleOpenRequestDemoModal}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg text-xs"
                >
                  <Sparkles className="w-3.5 h-3.5 fill-slate-950" />
                  <span>Probar Demostración de 4 Días</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {myTrainingRequests.map((req) => {
                  const isDemo = 
                    req.topic.toUpperCase().includes('DEMO') || 
                    req.details.toUpperCase().includes('DEMO') ||
                    req.details.toUpperCase().includes('DEMOSTRACIÓN') ||
                    (req.category && req.category.toUpperCase().includes('DEMO'));

                  const statusBadges: Record<string, { label: string; class: string }> = {
                    PENDING: { label: 'Pendiente de Revisión', class: 'bg-amber-50 text-amber-800 border-amber-200' },
                    IN_REVIEW: { label: 'En Evaluación Académica', class: 'bg-blue-50 text-blue-800 border-blue-200' },
                    APPROVED: { label: isDemo ? 'Demostración Habilitada por el Maestro' : 'Aprobada por el Maestro', class: 'bg-emerald-50 text-emerald-800 border-emerald-300 font-black' },
                    IN_PROGRESS: { label: 'En Producción de Contenido', class: 'bg-purple-50 text-purple-800 border-purple-200' },
                    COMPLETED: { label: 'Publicada & Disponible', class: 'bg-emerald-100 text-emerald-900 border-emerald-300' },
                    REJECTED: { label: 'Desestimada', class: 'bg-rose-50 text-rose-800 border-rose-200' },
                  };

                  const badge = statusBadges[req.status] || { label: req.status, class: 'bg-slate-100 text-slate-700' };

                  return (
                    <div 
                      key={req.id} 
                      className={`p-4 rounded-xl border space-y-3 transition-all ${
                        isDemo 
                          ? 'border-amber-300 bg-gradient-to-br from-amber-50/40 via-white to-amber-50/20' 
                          : 'border-slate-200 bg-slate-50/50'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badge.class}`}>
                            {badge.label}
                          </span>
                          {isDemo ? (
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 border border-amber-600 flex items-center gap-1 shadow-xs">
                              <Sparkles className="w-3 h-3 fill-slate-950" /> Solicitud Demo (4 Días • 3 Cursos)
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-200 text-slate-700">
                              {req.category}
                            </span>
                          )}
                          <span className="text-[11px] text-slate-400">
                            Enviada el {req.createdAt}
                          </span>
                        </div>
                      </div>

                      <h4 className="text-sm font-bold text-slate-900">{req.topic}</h4>
                      <p className="text-xs text-slate-600 bg-white p-3 rounded-lg border border-slate-200 whitespace-pre-line">
                        {req.details}
                      </p>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] text-slate-500">
                        <div><strong>Audiencia:</strong> {req.targetAudience}</div>
                        <div><strong>Colaboradores estimados:</strong> {req.estimatedLearners} personas</div>
                        {req.preferredDeadline && (
                          <div><strong>Plazo Deseado:</strong> {req.preferredDeadline}</div>
                        )}
                      </div>

                      {isDemo && req.status === 'APPROVED' && (
                        <div className="p-3 bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-300 rounded-xl flex items-center gap-2.5 text-xs text-emerald-950 font-bold">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>¡Demostración de 4 días activada exitosamente por el Usuario Maestro! Las capacitaciones autorizadas están disponibles en la plataforma.</span>
                        </div>
                      )}

                      {req.adminResponse && (
                        <div className="p-3 bg-blue-50 rounded-xl border border-blue-200 text-xs text-blue-900">
                          <strong className="block text-[11px] font-bold text-blue-950 mb-0.5">
                            Respuesta de la Dirección de TalentUp Academy by Optimun Talent:
                          </strong>
                          <span>{req.adminResponse}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: DIPLOMAS & CERTIFICACIONES DE COLABORADORES */}
      {activeTab === 'company-certs' && (
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Diplomas Obtenidos por Colaboradores</h2>
              <p className="text-xs text-slate-500">
                Acreditaciones certificadas emitidas a miembros de tu equipo por completar el 100% de las capacitaciones y aprobar con &ge; 80 pts.
              </p>
            </div>
            <span className="px-3 py-1 bg-emerald-50 text-emerald-800 text-xs font-bold rounded-xl border border-emerald-200 self-start sm:self-auto">
              {companyCertificates.length} Diplomas Oficiales
            </span>
          </div>

          {companyCertificates.length === 0 ? (
            <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center space-y-3">
              <Award className="w-12 h-12 text-slate-300 mx-auto" />
              <h3 className="text-base font-bold text-slate-800">Aún no hay diplomas emitidos en tu empresa</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Tus colaboradores deben completar sus lecciones y aprobar las evaluaciones de sus capacitaciones para obtener su acreditación oficial.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {companyCertificates.map((cert) => (
                <div key={cert.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between space-y-3">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                        {cert.certificateCode}
                      </span>
                      <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Nota: {cert.score} pts
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-slate-900">{cert.courseTitle}</h4>
                    <p className="text-xs text-slate-600 mt-1">
                      Titular: <strong>{cert.studentName}</strong>
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Fecha: {cert.issueDate} &bull; Carga: {cert.durationHours} hrs pedagógicas
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                    <button
                      onClick={() => setSelectedDiploma(cert)}
                      className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <Award className="w-3.5 h-3.5" />
                      <span>Ver Diploma</span>
                    </button>
                    <button
                      onClick={() => generateCertificatePDF(cert)}
                      className="px-3 py-1.5 bg-slate-900 hover:bg-blue-600 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>PDF</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: ACCESO & EXPLORACIÓN COMPLETA DE CAPACITACIÓN (AULA / SYLLABUS)   */}
      {/* ========================================================================= */}
      {previewingCourse && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto space-y-6">
            
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap mb-1.5">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-blue-600 text-white">
                    {previewingCourse.category}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-500" />
                    {previewingCourse.durationHours} horas pedagógicas
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700 flex items-center gap-1">
                    <Video className="w-3.5 h-3.5 text-slate-500" />
                    {previewingCourse.lessons.length} clases de video
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  {previewingCourse.title}
                </h2>
                {previewingCourse.subtitle && (
                  <p className="text-xs sm:text-sm font-medium text-slate-600 mt-1">
                    {previewingCourse.subtitle}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => setPreviewingCourse(null)}
                className="p-2 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Video Player & Lesson Viewer */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              {/* Left 2 Cols: Active Lesson Video Embed */}
              <div className="lg:col-span-2 space-y-3">
                <div className="relative aspect-video bg-slate-950 rounded-2xl overflow-hidden shadow-inner border border-slate-800">
                  {previewingCourse.lessons[previewLessonIndex]?.videoUrl ? (
                    (previewingCourse.lessons[previewLessonIndex].videoUrl.startsWith('data:video/') || 
                     previewingCourse.lessons[previewLessonIndex].videoUrl.startsWith('blob:') || 
                     previewingCourse.lessons[previewLessonIndex].videoUrl.toLowerCase().includes('.mp4')) ? (
                      <video
                        key={previewingCourse.lessons[previewLessonIndex].videoUrl}
                        src={previewingCourse.lessons[previewLessonIndex].videoUrl}
                        controls
                        className="w-full h-full object-contain bg-black"
                        playsInline
                      >
                        Tu navegador no soporta reproducción de video MP4.
                      </video>
                    ) : (
                      <iframe
                        src={previewingCourse.lessons[previewLessonIndex].videoUrl}
                        title={previewingCourse.lessons[previewLessonIndex].title}
                        className="w-full h-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    )
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-500 text-xs">
                      <Video className="w-12 h-12 text-slate-600 mb-2" />
                      <span>Vista previa multimedia no disponible</span>
                    </div>
                  )}
                </div>

                <div>
                  <h4 className="font-bold text-base text-slate-900">
                    {previewingCourse.lessons[previewLessonIndex]?.title || 'Clase de Capacitación'}
                  </h4>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {previewingCourse.lessons[previewLessonIndex]?.description}
                  </p>
                </div>
              </div>

              {/* Right 1 Col: Lesson Playlist & Details */}
              <div className="space-y-4">
                <div>
                  <h4 className="text-xs font-black uppercase text-slate-500 tracking-wider mb-2">
                    Módulos & Lecciones ({previewingCourse.lessons.length})
                  </h4>
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {previewingCourse.lessons.map((lesson, idx) => {
                      const isActive = previewLessonIndex === idx;
                      return (
                        <button
                          key={lesson.id}
                          type="button"
                          onClick={() => setPreviewLessonIndex(idx)}
                          className={`w-full p-2.5 rounded-xl border text-left text-xs transition-all flex items-start gap-2.5 cursor-pointer ${
                            isActive
                              ? 'border-blue-600 bg-blue-50/80 shadow-xs'
                              : 'border-slate-200 bg-slate-50 hover:bg-white'
                          }`}
                        >
                          <div className={`w-6 h-6 rounded-lg flex items-center justify-center text-[11px] font-black shrink-0 ${
                            isActive ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-700'
                          }`}>
                            {idx + 1}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className={`font-bold truncate ${isActive ? 'text-blue-950' : 'text-slate-800'}`}>
                              {lesson.title}
                            </p>
                            <span className="text-[10px] text-slate-400 block mt-0.5">
                              {lesson.durationMinutes} minutos
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Evaluation Info Banner */}
                <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2 text-xs">
                  <div className="flex items-center gap-2 text-slate-800 font-bold">
                    <FileCheck className="w-4 h-4 text-emerald-600" />
                    <span>Evaluación Google Forms</span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-tight">
                    {previewingCourse.evaluation.title}
                  </p>
                  <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-200/60 font-semibold text-slate-700">
                    <span>Exigencia mínima:</span>
                    <strong className="text-emerald-700">&ge; {previewingCourse.evaluation.passingScore} pts</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer Actions */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-slate-100">
              <div className="text-xs text-slate-500">
                Relator: <strong>{previewingCourse.instructorName}</strong> &bull; {previewingCourse.instructorRole}
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const c = previewingCourse;
                    setPreviewingCourse(null);
                    handleOpenAssignCourseModal(c);
                  }}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Users className="w-4 h-4" />
                  <span>Asignar a Colaboradores</span>
                </button>

                {onOpenCourse && (
                  <button
                    type="button"
                    onClick={() => {
                      const c = previewingCourse;
                      setPreviewingCourse(null);
                      onOpenCourse(c);
                    }}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
                    title="Ingresar a la vista de aula virtual con evaluación interactiva"
                  >
                    <Play className="w-4 h-4" />
                    <span>Abrir Aula Virtual</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setPreviewingCourse(null)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: ASIGNACIÓN DE CAPACITACIÓN A COLABORADORES                       */}
      {/* ========================================================================= */}
      {courseToAssign && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto space-y-4">
            
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200 mb-1">
                  <Users className="w-3.5 h-3.5" />
                  Asignación de Capacitación
                </div>
                <h3 className="text-lg font-bold text-slate-900 leading-snug">
                  {courseToAssign.title}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Selecciona qué colaboradores tendrán acceso a este programa de {courseToAssign.durationHours} horas.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setCourseToAssign(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Actions: Select All / Deselect All */}
            <div className="flex items-center justify-between text-xs pt-1">
              <span className="font-bold text-slate-700">
                {collaboratorsForCourse.length} de {companyUsers.length} seleccionados
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setCollaboratorsForCourse(companyUsers.map(u => u.id))}
                  className="text-blue-600 hover:underline font-bold cursor-pointer"
                >
                  Seleccionar Todos
                </button>
                <span>&bull;</span>
                <button
                  type="button"
                  onClick={() => setCollaboratorsForCourse([])}
                  className="text-slate-500 hover:underline cursor-pointer"
                >
                  Limpiar
                </button>
              </div>
            </div>

            {/* Collaborators List */}
            <div className="space-y-2 max-h-72 overflow-y-auto p-1">
              {companyUsers.map((user) => {
                const isSelected = collaboratorsForCourse.includes(user.id);

                return (
                  <div
                    key={user.id}
                    onClick={() => {
                      if (isSelected) {
                        setCollaboratorsForCourse(prev => prev.filter(id => id !== user.id));
                      } else {
                        setCollaboratorsForCourse(prev => [...prev, user.id]);
                      }
                    }}
                    className={`p-3 rounded-2xl border flex items-center justify-between gap-3 cursor-pointer transition-all ${
                      isSelected
                        ? 'border-blue-500 bg-blue-50/70 shadow-xs'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => {}}
                        className="rounded text-blue-600 focus:ring-blue-500 cursor-pointer w-4 h-4"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{user.name}</p>
                        <p className="text-[11px] text-slate-500 truncate">{user.email} &bull; {user.department}</p>
                      </div>
                    </div>

                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                      isSelected ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500'
                    }`}>
                      {isSelected ? 'Asignado' : 'Sin acceso'}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Footer Buttons */}
            <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setCourseToAssign(null)}
                className="px-4 py-2 border border-slate-300 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-50 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveCourseAssignments}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-blue-600/20 cursor-pointer flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Guardar Asignaciones ({collaboratorsForCourse.length})</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: DAR DE ALTA COLABORADOR COMO ESTUDIANTE                           */}
      {/* ========================================================================= */}
      {showAddUserModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <div className="w-10 h-10 rounded-2xl bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-600/20">
                <Plus className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Dar de Alta Colaborador Estudiante</h3>
                <p className="text-xs text-slate-500">
                  {company.name} ({companyUsers.length}/{company.maxCollaborators} cupos utilizados)
                </p>
              </div>
            </div>

            <form onSubmit={handleCreateCollaborator} className="mt-4 space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-slate-700 mb-1 block">Nombre Completo del Colaborador: *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Francisca Rivas"
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 mb-1 block">Correo Electrónico Corporativo: *</label>
                <input
                  type="email"
                  required
                  placeholder={`Ej. f.rivas@${company.email.split('@')[1] || 'empresa.com'}`}
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 mb-1 block">Área o Departamento:</label>
                  <select
                    value={newUserDept}
                    onChange={(e) => setNewUserDept(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl font-medium"
                  >
                    <option value="Operaciones">Operaciones</option>
                    <option value="Tecnología & IT">Tecnología & IT</option>
                    <option value="Finanzas & Contabilidad">Finanzas & Contabilidad</option>
                    <option value="Ventas & B2B">Ventas & B2B</option>
                    <option value="Recursos Humanos">Recursos Humanos</option>
                    <option value="Legal & Cumplimiento">Legal & Cumplimiento</option>
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-700 mb-1 block">Cargo del Colaborador:</label>
                  <input
                    type="text"
                    placeholder="Ej. Analista Senior"
                    value={newUserJob}
                    onChange={(e) => setNewUserJob(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700">Contraseña que se Generará para el Estudiante: *</label>
                  <button
                    type="button"
                    onClick={generateNewPassword}
                    className="text-[11px] text-blue-600 font-bold hover:underline cursor-pointer"
                  >
                    Generar otra clave
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={newUserPassword}
                  onChange={(e) => setNewUserPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-blue-50/60 border border-blue-200 rounded-xl font-mono font-bold text-blue-900"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  El colaborador ingresará al portal de Estudiantes con este correo y esta clave.
                </p>
              </div>

              <div>
                <label className="font-bold text-slate-700 mb-1 block">
                  Capacitaciones Iniciales Asignadas ({selectedCourseIdsForNewUser.length}):
                </label>
                <div className="max-h-36 overflow-y-auto space-y-1.5 p-2 bg-slate-50 border border-slate-200 rounded-xl">
                  {allPublishedCourses.map((c) => {
                    const isSelected = selectedCourseIdsForNewUser.includes(c.id);
                    return (
                      <label key={c.id} className="flex items-center gap-2 p-1 hover:bg-white rounded-lg cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => {
                            if (isSelected) {
                              setSelectedCourseIdsForNewUser(prev => prev.filter(id => id !== c.id));
                            } else {
                              setSelectedCourseIdsForNewUser(prev => [...prev, c.id]);
                            }
                          }}
                          className="rounded text-blue-600 focus:ring-blue-500"
                        />
                        <span className="font-medium text-slate-800 flex-1 truncate">{c.title}</span>
                        <span className="text-[10px] text-slate-400">{c.category}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddUserModal(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 font-semibold rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow-md shadow-blue-600/20 cursor-pointer"
                >
                  Guardar & Dar de Alta
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: GESTIONAR CAPACITACIONES ASIGNADAS A COLABORADOR INDIVIDUAL      */}
      {/* ========================================================================= */}
      {managingCoursesUser && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <div className="w-10 h-10 rounded-2xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-600/20">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Capacitaciones de {managingCoursesUser.name}
                </h3>
                <p className="text-xs text-slate-500">
                  {managingCoursesUser.jobTitle || 'Colaborador'} &bull; {managingCoursesUser.email}
                </p>
              </div>
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto p-1">
              {allPublishedCourses.map((c) => {
                const isSelected = collaboratorCourseIds.includes(c.id);
                return (
                  <div
                    key={c.id}
                    onClick={() => {
                      if (isSelected) {
                        setCollaboratorCourseIds(prev => prev.filter(id => id !== c.id));
                      } else {
                        setCollaboratorCourseIds(prev => [...prev, c.id]);
                      }
                    }}
                    className={`p-3 rounded-2xl border flex items-center gap-3 cursor-pointer transition-all ${
                      isSelected
                        ? 'border-blue-500 bg-blue-50/70 shadow-xs'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => {}}
                      className="rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{c.title}</p>
                      <p className="text-[11px] text-slate-500">{c.category} &bull; {c.durationHours} horas</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setManagingCoursesUser(null)}
                className="px-4 py-2 border border-slate-300 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-50 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveCoursesForCollaborator}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-blue-600/20 cursor-pointer"
              >
                Guardar Asignaciones ({collaboratorCourseIds.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 5: SOLICITAR CAPACITACIÓN O DEMOSTRACIÓN AL MAESTRO                 */}
      {/* ========================================================================= */}
      {showRequestModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto space-y-4">
            
            {/* Header */}
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center text-slate-950 shadow-md shadow-amber-500/20 shrink-0 font-black">
                <Sparkles className="w-5 h-5 fill-slate-950 text-slate-950" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-black text-slate-900">
                  {reqKind === 'DEMO' ? 'Solicitar Acceso de Demostración' : 'Solicitar Capacitación a Medida'}
                </h3>
                <p className="text-xs text-slate-500">
                  Envío directo a la Dirección Académica y Gestión del Usuario Maestro
                </p>
              </div>
            </div>

            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-2xl">
              <button
                type="button"
                onClick={() => {
                  setReqKind('DEMO');
                  if (demoSelectedCourseIdsForReq.length === 0) {
                    setDemoSelectedCourseIdsForReq(courses.filter(c => c.isPublished).slice(0, 3).map(c => c.id));
                  }
                }}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  reqKind === 'DEMO'
                    ? 'bg-amber-500 text-slate-950 shadow-sm font-black'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 fill-slate-950 text-slate-950" />
                <span>Demostración (4 Días • 3 Cursos)</span>
              </button>
              <button
                type="button"
                onClick={() => setReqKind('CUSTOM')}
                className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  reqKind === 'CUSTOM'
                    ? 'bg-white text-slate-900 shadow-sm font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Capacitación a Medida</span>
              </button>
            </div>

            {/* FORM */}
            <form onSubmit={handleCreateRequestSubmit} className="space-y-3.5 text-xs">
              {reqKind === 'DEMO' ? (
                /* ================= DEMO MODE FIELDS ================= */
                <>
                  <div className="p-3.5 bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-300 rounded-2xl space-y-1.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-amber-950 font-black">
                        <Sparkles className="w-4 h-4 text-amber-600" />
                        <span>Prueba Piloto Institucional de 4 Días</span>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-200 text-amber-950 border border-amber-400">
                        4 Días • Hasta 3 Cursos
                      </span>
                    </div>
                    <p className="text-[11px] text-amber-900 leading-relaxed">
                      Selecciona hasta <strong>3 capacitaciones</strong> del catálogo. El <strong>Usuario Maestro</strong> recibirá tu requerimiento en su panel de administración y dará de alta el acceso inmediato por 4 días para tu empresa.
                    </p>
                  </div>

                  {/* Course Picker (up to 3) */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-slate-700 flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-amber-600" />
                        <span>Elige hasta 3 Cursos para la Demostración:</span>
                      </label>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                        demoSelectedCourseIdsForReq.length === 3
                          ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                          : 'bg-amber-100 text-amber-800 border-amber-300'
                      }`}>
                        {demoSelectedCourseIdsForReq.length} / 3 Seleccionadas
                      </span>
                    </div>

                    <div className="space-y-1.5 max-h-52 overflow-y-auto p-1.5 border border-slate-200 rounded-2xl bg-slate-50">
                      {courses.filter(c => c.isPublished).map((c) => {
                        const isSelected = demoSelectedCourseIdsForReq.includes(c.id);
                        const isMax = demoSelectedCourseIdsForReq.length >= 3 && !isSelected;

                        return (
                          <div
                            key={c.id}
                            onClick={() => {
                              if (isSelected) {
                                setDemoSelectedCourseIdsForReq(prev => prev.filter(id => id !== c.id));
                              } else if (!isMax) {
                                setDemoSelectedCourseIdsForReq(prev => [...prev, c.id]);
                              }
                            }}
                            className={`p-2.5 rounded-xl border flex items-center gap-2.5 cursor-pointer transition-all ${
                              isSelected
                                ? 'border-amber-400 bg-amber-50/70 shadow-xs'
                                : isMax
                                ? 'border-slate-200 bg-slate-100/60 opacity-60 cursor-not-allowed'
                                : 'border-slate-200 bg-white hover:bg-slate-100/60'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              disabled={isMax}
                              onChange={() => {}}
                              className="rounded text-amber-600 focus:ring-amber-500 cursor-pointer"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-bold text-slate-900 truncate">{c.title}</p>
                              <p className="text-[10px] text-slate-500">{c.category} &bull; {c.durationHours} horas</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Learners and Audience */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Colaboradores en la Demo:</label>
                      <select
                        value={reqLearners}
                        onChange={(e) => setReqLearners(Number(e.target.value))}
                        className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl font-bold bg-white"
                      >
                        <option value={5}>5 colaboradores</option>
                        <option value={10}>10 colaboradores (Recomendado)</option>
                        <option value={15}>15 colaboradores</option>
                        <option value={20}>20 colaboradores</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Público / Áreas Evaluadoras:</label>
                      <input
                        type="text"
                        placeholder="Ej. Líderes de RRHH y Gerentes"
                        value={reqTargetAudience}
                        onChange={(e) => setReqTargetAudience(e.target.value)}
                        className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Observaciones o Necesidades Específicas:
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Indica qué áreas o directivos participarán en la prueba piloto de 4 días..."
                      value={reqDetails}
                      onChange={(e) => setReqDetails(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl leading-relaxed focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    />
                  </div>
                </>
              ) : (
                /* ================= CUSTOM TRAINING MODE FIELDS ================= */
                <>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Tema / Título de la Capacitación Requerida: *</label>
                    <input
                      type="text"
                      required
                      placeholder="Ej. Ciberseguridad Bancaria y Prevención de Phishing Financiero"
                      value={reqTopic}
                      onChange={(e) => setReqTopic(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl font-semibold"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Área o Especialidad:</label>
                      <select
                        value={reqCategory}
                        onChange={(e: any) => setReqCategory(e.target.value)}
                        className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl font-medium"
                      >
                        <option value="Tecnología">Tecnología & Nube</option>
                        <option value="Liderazgo">Liderazgo & Gestión</option>
                        <option value="Cumplimiento">Cumplimiento & Normativa</option>
                        <option value="Habilidades Blandas">Habilidades Blandas</option>
                        <option value="Operaciones">Operaciones & Logística</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Colaboradores Estimados:</label>
                      <input
                        type="number"
                        min={1}
                        max={500}
                        value={reqLearners}
                        onChange={(e) => setReqLearners(Number(e.target.value) || 1)}
                        className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl font-bold"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Público Objetivo en la Empresa:</label>
                      <input
                        type="text"
                        placeholder="Ej. Área de Tesorería y Contabilidad"
                        value={reqTargetAudience}
                        onChange={(e) => setReqTargetAudience(e.target.value)}
                        className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Fecha Límite / Deseada (Opcional):</label>
                      <input
                        type="date"
                        value={reqDeadline}
                        onChange={(e) => setReqDeadline(e.target.value)}
                        className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Detalle de Necesidades y Objetivos Específicos: *</label>
                    <textarea
                      rows={4}
                      required
                      placeholder="Describe qué competencias específicas necesitas que tus colaboradores adquieran, problemáticas que buscas resolver y cualquier material o directriz interna a considerar..."
                      value={reqDetails}
                      onChange={(e) => setReqDetails(e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl leading-relaxed focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    />
                  </div>

                  <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-amber-900 text-[11px] leading-relaxed">
                    El Usuario Maestro recibirá esta solicitud en su panel y diseñará el temario, clases de video y formulario de evaluación específico para tu empresa.
                  </div>
                </>
              )}

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowRequestModal(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 font-semibold rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={reqKind === 'DEMO' && demoSelectedCourseIdsForReq.length === 0}
                  className="px-5 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black rounded-xl shadow-md shadow-amber-500/20 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {reqKind === 'DEMO' ? (
                    <>
                      <Sparkles className="w-3.5 h-3.5 fill-slate-950 text-slate-950" />
                      <span>Solicitar Acceso Demo (4 Días • {demoSelectedCourseIdsForReq.length} Cursos)</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Enviar al Usuario Maestro</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 6: EXPEDIENTE ACADÉMICO INDIVIDUAL POR COLABORADOR                  */}
      {/* ========================================================================= */}
      {selectedEmployeeRecord && (() => {
        const emp = selectedEmployeeRecord;
        const empReports = employeeCourseReports.filter(r => r.user.id === emp.id);
        const empCertificates = companyCertificates.filter(c => c.userId === emp.id || c.studentName === emp.name);
        
        const empAssignedCount = empReports.length;
        const empCompletedCount = empReports.filter(r => r.status === 'COMPLETED').length;
        const empGradedReports = empReports.filter(r => r.score !== undefined);
        const empAvgScore = empGradedReports.length > 0
          ? Math.round((empGradedReports.reduce((sum, r) => sum + (r.score || 0), 0) / empGradedReports.length) * 10) / 10
          : null;
        const empTotalHours = empReports.filter(r => r.status === 'COMPLETED').reduce((acc, r) => acc + r.course.durationHours, 0);

        return (
          <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
            <div className="bg-white rounded-3xl max-w-3xl w-full p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto space-y-6">
              
              {/* Header */}
              <div className="flex items-start justify-between pb-4 border-b border-slate-100 gap-4">
                <div className="flex items-center gap-3.5">
                  {emp.avatarUrl ? (
                    <img src={emp.avatarUrl} alt={emp.name} className="w-14 h-14 rounded-2xl object-cover border-2 border-blue-500/20 shadow-md shrink-0" />
                  ) : (
                    <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white font-black text-xl flex items-center justify-center shadow-md shrink-0">
                      {emp.name.charAt(0)}
                    </div>
                  )}
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                        {emp.department || 'Área General'}
                      </span>
                      {emp.employeeId && (
                        <span className="text-[11px] font-mono text-slate-400">
                          ID: {emp.employeeId}
                        </span>
                      )}
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        emp.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                      }`}>
                        {emp.status === 'ACTIVE' ? 'Colaborador Activo' : 'Inactivo'}
                      </span>
                    </div>
                    <h3 className="text-xl font-black text-slate-900 mt-1">{emp.name}</h3>
                    <p className="text-xs text-slate-500">{emp.jobTitle || 'Colaborador'} &bull; {emp.email}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleExportIndividualEmployee(emp)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
                    title="Descargar expediente académico completo en Excel"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Descargar Ficha (Excel)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedEmployeeRecord(null)}
                    className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-all cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Personal Performance KPIs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200/80">
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">Promedio de Notas:</span>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-2xl font-black text-amber-900 font-mono">
                      {empAvgScore !== null ? empAvgScore : '--'}
                    </span>
                    <span className="text-xs text-amber-700 font-bold">/ 100</span>
                  </div>
                  <span className="text-[10px] text-amber-700 block mt-0.5 font-medium">
                    {empGradedReports.length} evaluaciones rendidas
                  </span>
                </div>

                <div className="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200/80">
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">Cumplimiento:</span>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-2xl font-black text-emerald-900 font-mono">
                      {empCompletedCount} / {empAssignedCount}
                    </span>
                  </div>
                  <span className="text-[10px] text-emerald-700 block mt-0.5 font-medium">
                    {empAssignedCount > 0 ? Math.round((empCompletedCount / empAssignedCount) * 100) : 0}% finalizado
                  </span>
                </div>

                <div className="p-3 rounded-2xl bg-blue-50/70 border border-blue-200/80">
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">Horas Acumuladas:</span>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-2xl font-black text-blue-900 font-mono">{empTotalHours}</span>
                    <span className="text-xs text-blue-700 font-bold">hrs</span>
                  </div>
                  <span className="text-[10px] text-blue-700 block mt-0.5 font-medium">Formación completada</span>
                </div>

                <div className="p-3 rounded-2xl bg-purple-50/70 border border-purple-200/80">
                  <span className="text-slate-500 block text-[10px] uppercase font-bold">Diplomas Ganados:</span>
                  <div className="flex items-baseline gap-1 mt-1">
                    <span className="text-2xl font-black text-purple-900 font-mono">{empCertificates.length}</span>
                    <span className="text-xs text-purple-700 font-bold">cert.</span>
                  </div>
                  <span className="text-[10px] text-purple-700 block mt-0.5 font-medium">Descargables en PDF</span>
                </div>
              </div>

              {/* Individual Breakdown of Each Assigned Course */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-blue-600" />
                    Detalle Individual por Cada Capacitación Asignada ({empReports.length})
                  </h4>
                  <span className="text-[11px] text-slate-500 font-semibold">
                    Aprobación con nota &gt;= 80 pts
                  </span>
                </div>

                <div className="space-y-2.5">
                  {empReports.length === 0 ? (
                    <div className="p-6 text-center text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                      Este colaborador no tiene capacitaciones asignadas actualmente.
                    </div>
                  ) : (
                    empReports.map((item, i) => {
                      const isPassed = item.evaluationStatus === 'PASSED';
                      const isFailed = item.evaluationStatus === 'FAILED';

                      return (
                        <div 
                          key={`emp-course-${item.course.id}-${i}`}
                          className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:shadow-sm transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                        >
                          <div className="space-y-1 max-w-md">
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 rounded text-[10px] font-black bg-blue-100 text-blue-800">
                                {item.course.category}
                              </span>
                              <span className="text-[11px] text-slate-400">
                                {item.course.durationHours} hrs de carga
                              </span>
                              <span className="text-[11px] text-slate-400">&bull; Relator: {item.course.instructorName}</span>
                            </div>
                            <h5 className="font-bold text-slate-900 text-sm">{item.course.title}</h5>
                            
                            {/* Progress bar */}
                            <div className="flex items-center gap-3 pt-1">
                              <div className="w-32 bg-slate-200 rounded-full h-1.5 overflow-hidden">
                                <div 
                                  className={`h-full rounded-full ${item.progressPercentage === 100 ? 'bg-emerald-500' : 'bg-blue-600'}`}
                                  style={{ width: `${item.progressPercentage}%` }} 
                                />
                              </div>
                              <span className="text-[10px] text-slate-500 font-medium">
                                {item.completedLessons} / {item.totalLessons} módulos ({item.progressPercentage}%)
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-4 self-end sm:self-auto">
                            {/* Score Box */}
                            <div className="text-right">
                              {item.score !== undefined ? (
                                <div>
                                  <div className="flex items-center justify-end gap-1.5">
                                    <span className={`text-base font-black font-mono ${isPassed ? 'text-emerald-700' : 'text-rose-700'}`}>
                                      {item.score} / 100
                                    </span>
                                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                                      isPassed ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                                    }`}>
                                      {isPassed ? 'Aprobado' : 'Reprobado'}
                                    </span>
                                  </div>
                                  {item.evaluationDate && (
                                    <span className="text-[10px] text-slate-400 block mt-0.5">
                                      Evaluado: {item.evaluationDate}
                                    </span>
                                  )}
                                </div>
                              ) : item.status === 'IN_PROGRESS' || item.status === 'COMPLETED' ? (
                                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                  Examen Pendiente
                                </span>
                              ) : (
                                <span className="text-[11px] text-slate-400 italic">
                                  Sin Iniciar
                                </span>
                              )}
                            </div>

                            {/* Diploma download if passed */}
                            {item.certificate && (
                              <button
                                type="button"
                                onClick={() => setSelectedDiploma(item.certificate!)}
                                className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl shadow-xs text-xs flex items-center gap-1.5 transition-all cursor-pointer"
                              >
                                <Award className="w-3.5 h-3.5" />
                                <span>Ver Diploma</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between flex-wrap gap-2">
                <span className="text-xs text-slate-500">
                  Informe académico oficial generado por TalentUp Academy by Optimun Talent
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleExportIndividualEmployee(emp)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-bold rounded-xl transition-all cursor-pointer"
                    title="Exportar expediente y asignaciones en archivo Excel"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                    <span>Descargar Excel (.xlsx)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedEmployeeRecord(null)}
                    className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-xl transition-all cursor-pointer"
                  >
                    Cerrar Expediente
                  </button>
                </div>
              </div>

            </div>
          </div>
        );
      })()}

      {/* DIPLOMA VIEWER */}
      {selectedDiploma && (
        <DiplomaModal
          certificate={selectedDiploma}
          isOpen={!!selectedDiploma}
          onClose={() => setSelectedDiploma(null)}
          canEdit={false}
        />
      )}
    </div>
  );
};
