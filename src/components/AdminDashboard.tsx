import React, { useState, useRef, useMemo } from 'react';
import { 
  Users, 
  BookOpen, 
  Award, 
  Plus, 
  CheckCircle2, 
  XCircle, 
  TrendingUp, 
  Clock, 
  Search, 
  Key, 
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
  AlertTriangle,
  ChevronUp,
  ChevronDown,
  Save,
  Link2,
  Image,
  Upload,
  FileImage,
  RefreshCw,
  Layers,
  Play,
  X,
  Settings,
  FileText,
  Building2,
  Send,
  Check,
  FileVideo,
  Film,
  Palette,
  Copy,
  MessageCircle,
  Share2,
  Lock,
  Unlock,
  ArrowUpRight,
  Laptop,
  Mail
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts';
import { User, Course, Enrollment, Certificate, Lesson, Company, TrainingRequest, UserRole } from '../types';
import { generateCertificatePDF } from '../utils/pdfGenerator';
import { DiplomaModal } from './DiplomaModal';
import { Mp4VideoUploader } from './Mp4VideoUploader';
import { ExpiringAccessManager } from './ExpiringAccessManager';
import { DiplomaDesignEditor } from './DiplomaDesignEditor';
import { AdminEmailCampaignManager } from './AdminEmailCampaignManager';
import { AdminQuoteManager } from './AdminQuoteManager';
import {
  AccessPeriod,
  ACCESS_PERIOD_OPTIONS,
  calculateExpirationDate,
  formatDateToISO,
  formatAccessPeriodLabel,
  formatSpanishDate,
  getAccessRemainingStatus,
} from '../utils/dateUtils';

// Supported company logo image formats: JPEG, PNG, GIF, TIFF, BMP, SVG y WEBP
export const SUPPORTED_LOGO_FORMATS = ['JPEG', 'PNG', 'GIF', 'TIFF', 'BMP', 'SVG', 'WEBP'];
export const ALLOWED_LOGO_EXTENSIONS = ['jpeg', 'jpg', 'png', 'gif', 'tiff', 'tif', 'bmp', 'svg', 'webp'];
export const ALLOWED_LOGO_MIMES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/tiff',
  'image/bmp',
  'image/x-ms-bmp',
  'image/svg+xml',
  'image/webp'
];

export const formatImageFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

export const handleProcessLogoFile = (
  file: File,
  setUrl: (url: string) => void,
  setFileName: (name: string) => void,
  setFileSize: (size: number | null) => void,
  setFormat: (fmt: string) => void,
  setError: (err: string | null) => void
) => {
  setError(null);
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const isAllowedExt = ALLOWED_LOGO_EXTENSIONS.includes(ext);
  const isAllowedMime = ALLOWED_LOGO_MIMES.includes(file.type.toLowerCase()) || file.type.startsWith('image/');

  if (!isAllowedExt && !isAllowedMime) {
    setError(`Formato no compatible (.${ext || 'desconocido'}). Sube un logo en formatos: JPEG, PNG, GIF, TIFF, BMP, SVG o WEBP.`);
    return;
  }

  if (file.size > 10 * 1024 * 1024) {
    setError('El archivo supera el tamaño máximo permitido de 10 MB.');
    return;
  }

  let normalizedFormat = ext.toUpperCase();
  if (normalizedFormat === 'JPG') normalizedFormat = 'JPEG';
  if (normalizedFormat === 'TIF') normalizedFormat = 'TIFF';
  if (!normalizedFormat && file.type) {
    normalizedFormat = file.type.replace('image/', '').replace('+xml', '').toUpperCase();
  }

  const reader = new FileReader();
  reader.onload = (event) => {
    if (typeof event.target?.result === 'string') {
      setUrl(event.target.result);
      setFileName(file.name);
      setFileSize(file.size);
      setFormat(normalizedFormat || 'IMAGEN');
      setError(null);
    }
  };
  reader.onerror = () => {
    setError('Error al procesar el archivo de imagen. Por favor intenta con otra imagen.');
  };
  reader.readAsDataURL(file);
};

interface AdminDashboardProps {
  users: User[];
  courses: Course[];
  enrollments: Enrollment[];
  certificates: Certificate[];
  companies: Company[];
  trainingRequests: TrainingRequest[];
  activeSubtab: 'admin-kpis' | 'admin-users' | 'admin-companies' | 'admin-courses' | 'admin-certs' | 'admin-expiring' | 'admin-diploma-design' | 'admin-email-marketing' | 'admin-quotes';
  onSubtabChange: (subtab: 'admin-kpis' | 'admin-users' | 'admin-companies' | 'admin-courses' | 'admin-certs' | 'admin-expiring' | 'admin-diploma-design' | 'admin-email-marketing' | 'admin-quotes') => void;
  onAddUser: (user: User) => void;
  onUpdateUser?: (user: User) => void;
  onToggleUserStatus: (userId: string) => void;
  onDeleteUser: (userId: string) => void;
  onAddCourse: (course: Course) => void;
  onUpdateCourse?: (course: Course) => void;
  onToggleCoursePublish: (courseId: string) => void;
  onDeleteCourse: (courseId: string) => void;
  onImpersonateStudent?: (user: User) => void;
  onAddCompany: (company: Company) => void;
  onUpdateCompany: (company: Company) => void;
  onToggleCompanyStatus: (companyId: string) => void;
  onDeleteCompany: (companyId: string) => void;
  onUpdateTrainingRequest: (req: TrainingRequest) => void;
  onImpersonateCompany?: (company: Company) => void;
  onOpenPasswordRecovery?: (email?: string, role?: UserRole) => void;
  onSeedFirestore?: () => Promise<void>;
  isSeedingFirestore?: boolean;
  onNotifyToast?: (msg: string, type?: 'success' | 'error') => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  users,
  courses,
  enrollments,
  certificates,
  companies,
  trainingRequests,
  activeSubtab,
  onSubtabChange,
  onAddUser,
  onUpdateUser,
  onToggleUserStatus,
  onDeleteUser,
  onAddCourse,
  onUpdateCourse,
  onToggleCoursePublish,
  onDeleteCourse,
  onImpersonateStudent,
  onAddCompany,
  onUpdateCompany,
  onToggleCompanyStatus,
  onDeleteCompany,
  onUpdateTrainingRequest,
  onImpersonateCompany,
  onOpenPasswordRecovery,
  onSeedFirestore,
  isSeedingFirestore = false,
  onNotifyToast,
}) => {
  // Search & filter states
  const [userSearch, setUserSearch] = useState('');
  const [companySearch, setCompanySearch] = useState('');
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [showAddCompanyModal, setShowAddCompanyModal] = useState(false);
  const [showAddCourseModal, setShowAddCourseModal] = useState(false);
  const [adminSelectedDiplomaCert, setAdminSelectedDiplomaCert] = useState<Certificate | null>(null);

  // Critical counts for expiring access in <= 10 days
  const criticalUsersCount = useMemo(() => {
    return users.filter(u => u.accessExpiresAt && getAccessRemainingStatus(u.accessExpiresAt).isWithin10Days).length;
  }, [users]);

  const criticalCompaniesCount = useMemo(() => {
    return companies.filter(c => c.accessExpiresAt && getAccessRemainingStatus(c.accessExpiresAt).isWithin10Days).length;
  }, [companies]);

  const totalCritical10DaysCount = criticalUsersCount + criticalCompaniesCount;

  // Company management state
  const [managingCompanyCourses, setManagingCompanyCourses] = useState<Company | null>(null);
  const [companySelectedCourseIds, setCompanySelectedCourseIds] = useState<string[]>([]);
  const [newCompName, setNewCompName] = useState('');
  const [newCompLegalId, setNewCompLegalId] = useState('');
  const [newCompContact, setNewCompContact] = useState('');
  const [newCompEmail, setNewCompEmail] = useState('');
  const [newCompPassword, setNewCompPassword] = useState('Empresa2026!#');
  const [newCompMaxUsers, setNewCompMaxUsers] = useState(30);
  const [newCompCourseIds, setNewCompCourseIds] = useState<string[]>(['c-1', 'c-2']);
  const [newCompAccessPeriod, setNewCompAccessPeriod] = useState<AccessPeriod>('6_MONTHS');
  const [copiedCompId, setCopiedCompId] = useState<string | null>(null);
  const [reqResponseDrafts, setReqResponseDrafts] = useState<Record<string, string>>({});

  // Demo Company Management State
  const [showCreateDemoModal, setShowCreateDemoModal] = useState(false);
  const [createdDemoSuccessModal, setCreatedDemoSuccessModal] = useState<Company | null>(null);
  const [demoCompName, setDemoCompName] = useState('');
  const [demoCompContact, setDemoCompContact] = useState('');
  const [demoCompEmail, setDemoCompEmail] = useState('');
  const [demoCompPassword, setDemoCompPassword] = useState('Demo2026!#');
  const [demoCompLegalId, setDemoCompLegalId] = useState('');
  const [demoSelectedCourseIds, setDemoSelectedCourseIds] = useState<string[]>([]);
  const [demoMaxUsers, setDemoMaxUsers] = useState(10);
  const [demoCopiedNotice, setDemoCopiedNotice] = useState(false);
  const [companyTypeFilter, setCompanyTypeFilter] = useState<'ALL' | 'CLIENT' | 'DEMO'>('ALL');
  const [upgradingDemoCompany, setUpgradingDemoCompany] = useState<Company | null>(null);
  const [upgradeAccessPeriod, setUpgradeAccessPeriod] = useState<AccessPeriod>('6_MONTHS');
  const [upgradeMaxCollaborators, setUpgradeMaxCollaborators] = useState<number>(30);

  const [originatingDemoRequest, setOriginatingDemoRequest] = useState<TrainingRequest | null>(null);
  const [quoteTargetCompanyId, setQuoteTargetCompanyId] = useState<string | undefined>(undefined);

  const generateNewDemoPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%';
    let res = 'Demo-';
    for (let i = 0; i < 6; i++) {
      res += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setDemoCompPassword(res);
  };

  const handleOpenDemoFromRequest = (req: TrainingRequest) => {
    setOriginatingDemoRequest(req);
    setDemoCompName(req.companyName || 'Empresa Prospecto');
    setDemoCompContact(req.requestedBy || 'Responsable de Capacitación');
    setDemoMaxUsers(req.estimatedLearners && req.estimatedLearners > 0 ? req.estimatedLearners : 10);
    
    // Check if company already exists in list
    const existingComp = companies.find(
      c => c.name.toLowerCase() === req.companyName.toLowerCase() || c.id === req.companyId
    );

    if (existingComp) {
      setDemoCompEmail(existingComp.email);
      setDemoCompLegalId(existingComp.legalId || 'DEMO-CLIENTE');
    } else {
      // Extract email from req.details or generate fallback
      const emailMatch = req.details.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
      if (emailMatch && emailMatch[0]) {
        setDemoCompEmail(emailMatch[0]);
      } else {
        const cleanName = req.companyName.toLowerCase().replace(/[^a-z0-9]/g, '');
        setDemoCompEmail(`demo.${cleanName || 'empresa'}@gmail.com`);
      }
      setDemoCompLegalId('DEMO-CLIENTE');
    }

    // Auto-generate fresh temporary password
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%';
    let res = 'Demo-';
    for (let i = 0; i < 6; i++) {
      res += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setDemoCompPassword(res);

    // Try to auto-match requested courses from text
    const matchedCourseIds: string[] = [];
    const textToSearch = `${req.topic} ${req.details}`.toLowerCase();
    
    for (const c of courses.filter(item => item.isPublished)) {
      if (matchedCourseIds.length >= 3) break;
      if (textToSearch.includes(c.title.toLowerCase()) || textToSearch.includes(c.category.toLowerCase())) {
        matchedCourseIds.push(c.id);
      }
    }

    // If less than 3 matched, complete with available published courses
    if (matchedCourseIds.length < 3) {
      for (const c of courses.filter(item => item.isPublished)) {
        if (matchedCourseIds.length >= 3) break;
        if (!matchedCourseIds.includes(c.id)) {
          matchedCourseIds.push(c.id);
        }
      }
    }

    setDemoSelectedCourseIds(matchedCourseIds);
    setShowCreateDemoModal(true);
  };

  const handleCreateDemoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!demoCompName.trim() || !demoCompEmail.trim() || !demoCompContact.trim()) return;

    if (demoSelectedCourseIds.length === 0) {
      alert('Debes seleccionar al menos una capacitación para la demostración (máximo 3).');
      return;
    }

    if (demoSelectedCourseIds.length > 3) {
      alert('Las demostraciones están limitadas a un máximo de 3 capacitaciones.');
      return;
    }

    // Expiration in exactly 4 days
    const expirationDate = calculateExpirationDate(new Date(), '4_DAYS_DEMO');

    // Check if company already exists
    const existingComp = companies.find(
      c => c.email.toLowerCase() === demoCompEmail.trim().toLowerCase() ||
           c.name.toLowerCase() === demoCompName.trim().toLowerCase()
    );

    let registeredComp: Company;
    if (existingComp) {
      registeredComp = {
        ...existingComp,
        name: demoCompName.trim(),
        contactName: demoCompContact.trim(),
        temporaryPassword: demoCompPassword.trim() || existingComp.temporaryPassword,
        maxCollaborators: demoMaxUsers || 10,
        assignedCourseIds: demoSelectedCourseIds.slice(0, 3),
        accessDuration: '4_DAYS_DEMO',
        accessExpiresAt: formatDateToISO(expirationDate),
        isDemo: true,
        maxDemoCourses: 3,
        demoStartedAt: new Date().toISOString(),
        status: 'ACTIVE',
      };
      onUpdateCompany(registeredComp);
    } else {
      registeredComp = {
        id: `comp-demo-${Date.now()}`,
        name: demoCompName.trim(),
        legalId: demoCompLegalId.trim() || 'DEMO-CLIENTE',
        contactName: demoCompContact.trim(),
        email: demoCompEmail.trim().toLowerCase(),
        temporaryPassword: demoCompPassword.trim() || 'Demo2026!#',
        logoUrl: '',
        status: 'ACTIVE',
        maxCollaborators: demoMaxUsers || 10,
        assignedCourseIds: demoSelectedCourseIds.slice(0, 3),
        createdAt: formatDateToISO(new Date()),
        accessDuration: '4_DAYS_DEMO',
        accessExpiresAt: formatDateToISO(expirationDate),
        isDemo: true,
        maxDemoCourses: 3,
        demoStartedAt: new Date().toISOString(),
      };
      onAddCompany(registeredComp);
    }

    // If this demo was created in response to a TrainingRequest, mark it APPROVED automatically
    if (originatingDemoRequest) {
      onUpdateTrainingRequest({
        ...originatingDemoRequest,
        status: 'APPROVED',
        adminResponse: `¡Demostración de 4 días activada exitosamente! Se autorizaron ${demoSelectedCourseIds.length} capacitaciones para ${registeredComp.name}. Credenciales creadas para ${registeredComp.email} (Clave: ${registeredComp.temporaryPassword}).`,
      });
      setOriginatingDemoRequest(null);
    }

    setShowCreateDemoModal(false);
    setCreatedDemoSuccessModal(registeredComp);
  };

  const handleExtendDemo = (company: Company) => {
    const currentExp = company.accessExpiresAt ? new Date(company.accessExpiresAt + 'T00:00:00') : new Date();
    const baseDate = currentExp > new Date() ? currentExp : new Date();
    const newExp = new Date(baseDate);
    newExp.setDate(newExp.getDate() + 4);

    const updated: Company = {
      ...company,
      accessExpiresAt: formatDateToISO(newExp),
      status: 'ACTIVE',
    };
    onUpdateCompany(updated);
  };

  const handleConfirmUpgradeDemo = () => {
    if (!upgradingDemoCompany) return;
    const newExp = calculateExpirationDate(new Date(), upgradeAccessPeriod);
    const allPublishedCourseIds = courses.filter(c => c.isPublished).map(c => c.id);

    const updated: Company = {
      ...upgradingDemoCompany,
      isDemo: false,
      maxDemoCourses: undefined,
      accessDuration: upgradeAccessPeriod,
      accessExpiresAt: formatDateToISO(newExp),
      maxCollaborators: upgradeMaxCollaborators,
      assignedCourseIds: allPublishedCourseIds,
      status: 'ACTIVE',
    };
    onUpdateCompany(updated);
    setUpgradingDemoCompany(null);
  };

  const getDemoShareText = (comp: Company) => {
    const courseTitles = comp.assignedCourseIds
      .map((id, index) => {
        const c = courses.find(item => item.id === id);
        return `${index + 1}. ${c?.title || id}`;
      })
      .join('\n');

    return `*DEMOSTRACIÓN CORPORATIVA - TALENTUP ACADEMY BY OPTIMUN TALENT*\n\n` +
      `Estimado(a) ${comp.contactName},\n` +
      `Se ha habilitado la demostración de evaluación para *${comp.name}*:\n\n` +
      `🔗 *Portal Corporativo:* ${typeof window !== 'undefined' ? window.location.origin : ''}/#company-login\n` +
      `👤 *Correo de Acceso:* ${comp.email}\n` +
      `🔑 *Contraseña:* ${comp.temporaryPassword}\n` +
      `⏱️ *Vigencia de la Prueba:* 4 Días (hasta el ${formatSpanishDate(comp.accessExpiresAt)})\n` +
      `👥 *Colaboradores Autorizados:* ${comp.maxCollaborators}\n\n` +
      `📚 *Capacitaciones Habilitadas (3):*\n${courseTitles}\n\n` +
      `Cualquier duda, estamos a tu disposición. ¡Éxito en la prueba piloto!`;
  };

  // New Company Logo state (Supports JPEG, PNG, GIF, TIFF, BMP, SVG, WEBP)
  const [newCompLogoUrl, setNewCompLogoUrl] = useState('');
  const [newCompLogoFileName, setNewCompLogoFileName] = useState('');
  const [newCompLogoFileSize, setNewCompLogoFileSize] = useState<number | null>(null);
  const [newCompLogoFormat, setNewCompLogoFormat] = useState('');
  const [newCompLogoError, setNewCompLogoError] = useState<string | null>(null);
  const [isDraggingNewLogo, setIsDraggingNewLogo] = useState(false);
  const [showNewLogoUrlInput, setShowNewLogoUrlInput] = useState(false);
  const newCompLogoInputRef = useRef<HTMLInputElement>(null);

  // Edit Company State
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [editCompName, setEditCompName] = useState('');
  const [editCompLegalId, setEditCompLegalId] = useState('');
  const [editCompContact, setEditCompContact] = useState('');
  const [editCompEmail, setEditCompEmail] = useState('');
  const [editCompPassword, setEditCompPassword] = useState('');
  const [editCompMaxUsers, setEditCompMaxUsers] = useState(30);
  const [editCompLogoUrl, setEditCompLogoUrl] = useState('');
  const [editCompLogoFileName, setEditCompLogoFileName] = useState('');
  const [editCompLogoFileSize, setEditCompLogoFileSize] = useState<number | null>(null);
  const [editCompLogoFormat, setEditCompLogoFormat] = useState('');
  const [editCompLogoError, setEditCompLogoError] = useState<string | null>(null);
  const [isDraggingEditLogo, setIsDraggingEditLogo] = useState(false);
  const [showEditLogoUrlInput, setShowEditLogoUrlInput] = useState(false);
  const editCompLogoInputRef = useRef<HTMLInputElement>(null);

  // Course Editor State
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [courseEditTab, setCourseEditTab] = useState<'data' | 'lessons' | 'evaluation' | 'danger'>('data');
  const [courseToDelete, setCourseToDelete] = useState<Course | null>(null);

  // Helper form state for adding a lesson inside the course editor
  const [showAddLessonForm, setShowAddLessonForm] = useState(false);
  const [newLessonData, setNewLessonData] = useState({
    title: '',
    description: '',
    durationMinutes: 45,
    videoUrl: 'https://www.youtube.com/embed/fW8amMCVAJQ',
  });

  // New User form state
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserDept, setNewUserDept] = useState('Finanzas & Operaciones');
  const [newUserPassword, setNewUserPassword] = useState('Optimum2026!#8k');
  const [newUserAccessPeriod, setNewUserAccessPeriod] = useState<AccessPeriod>('6_MONTHS');
  const [generatedCredNotice, setGeneratedCredNotice] = useState<string | null>(null);
  const [recentlyCreatedUser, setRecentlyCreatedUser] = useState<User | null>(null);

  // Edit existing user access period state
  const [editingAccessUser, setEditingAccessUser] = useState<User | null>(null);
  const [editingAccessPeriod, setEditingAccessPeriod] = useState<AccessPeriod>('6_MONTHS');

  // New Course form state
  const [newCourseTitle, setNewCourseTitle] = useState('');
  const [newCourseCategory, setNewCourseCategory] = useState<'Liderazgo' | 'Tecnología' | 'Cumplimiento' | 'Habilidades Blandas' | 'Operaciones'>('Liderazgo');
  const [newCourseHours, setNewCourseHours] = useState(10);
  const [newCourseInstructor, setNewCourseInstructor] = useState('');
  const [newCourseDesc, setNewCourseDesc] = useState('');
  const [newCourseFormUrl, setNewCourseFormUrl] = useState('https://forms.google.com/eval-optimum-sample');
  const [newCoursePassingScore, setNewCoursePassingScore] = useState(80);
  // Multiple lessons state for New Course Creation
  const [newCourseLessons, setNewCourseLessons] = useState<Array<{
    id: string;
    title: string;
    durationMinutes: number;
    videoUrl: string;
    description: string;
  }>>([
    {
      id: 'init-lesson-1',
      title: 'Módulo 1: Introducción y Fundamentos',
      durationMinutes: 45,
      videoUrl: 'https://www.youtube.com/embed/fW8amMCVAJQ',
      description: 'Introducción teórica y aplicaciones prácticas empresariales.',
    }
  ]);

  const handleAddNewCourseLesson = () => {
    const nextIdx = newCourseLessons.length + 1;
    setNewCourseLessons(prev => [
      ...prev,
      {
        id: `les-temp-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        title: `Módulo ${nextIdx}: Desarrollo Avanzado y Metodología`,
        durationMinutes: 45,
        videoUrl: '',
        description: 'Desarrollo de competencias y casos prácticos.',
      }
    ]);
  };

  const handleRemoveNewCourseLesson = (id: string) => {
    if (newCourseLessons.length <= 1) return;
    setNewCourseLessons(prev => prev.filter(l => l.id !== id));
  };

  const handleUpdateNewCourseLessonField = (id: string, field: 'title' | 'durationMinutes' | 'videoUrl' | 'description', value: any) => {
    setNewCourseLessons(prev => prev.map(l => l.id === id ? { ...l, [field]: value } : l));
  };

  // Helper form state for adding a lesson inside the course editor with MP4
  const [editLessonVideoSource, setEditLessonVideoSource] = useState<'mp4' | 'url'>('mp4');
  const [editLessonMp4FileName, setEditLessonMp4FileName] = useState('');
  const [editLessonMp4FileSize, setEditLessonMp4FileSize] = useState('');
  const [editLessonMp4Error, setEditLessonMp4Error] = useState<string | null>(null);
  const [isDraggingEditLessonMp4, setIsDraggingEditLessonMp4] = useState(false);
  const editLessonVideoInputRef = useRef<HTMLInputElement>(null);

  // Helper to process uploaded MP4 file
  const handleProcessMp4File = (
    file: File, 
    onSuccess: (url: string, fileName: string, sizeStr: string) => void,
    onError: (err: string) => void
  ) => {
    const isMp4 = file.type === 'video/mp4' || file.name.toLowerCase().endsWith('.mp4');
    if (!isMp4) {
      onError('Formato no admitido. Por favor selecciona un archivo de video en formato MP4 (.mp4).');
      return;
    }

    const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
    const sizeStr = `${sizeMB} MB`;

    // Try reading as Data URL if under 35MB for cross-session inline permanence, else object URL
    if (file.size <= 35 * 1024 * 1024) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          onSuccess(reader.result, file.name, sizeStr);
        } else {
          const blobUrl = URL.createObjectURL(file);
          onSuccess(blobUrl, file.name, sizeStr);
        }
      };
      reader.onerror = () => {
        const blobUrl = URL.createObjectURL(file);
        onSuccess(blobUrl, file.name, sizeStr);
      };
      reader.readAsDataURL(file);
    } else {
      const blobUrl = URL.createObjectURL(file);
      onSuccess(blobUrl, file.name, sizeStr);
    }
  };

  // Compute Platform Metrics
  const totalStudents = users.filter(u => u.role === 'STUDENT').length;
  const activeStudents = users.filter(u => u.role === 'STUDENT' && u.status === 'ACTIVE').length;
  const publishedCourses = courses.filter(c => c.isPublished).length;
  const totalCertificates = certificates.length;

  const totalEvaluations = enrollments.filter(e => typeof e.evaluationScore === 'number').length;
  const passedEvaluations = enrollments.filter(e => e.evaluationStatus === 'PASSED').length;
  const globalPassRate = totalEvaluations > 0 
    ? Math.round((passedEvaluations / totalEvaluations) * 100) 
    : 100;

  // Chart: Enrollments per department
  const deptMap: Record<string, number> = {};
  users.forEach(u => {
    if (u.department) {
      deptMap[u.department] = (deptMap[u.department] || 0) + (u.assignedCoursesCount || 1);
    }
  });
  const deptChartData = Object.keys(deptMap).map(dept => ({
    name: dept.split('&')[0].trim(),
    fullDept: dept,
    count: deptMap[dept],
  }));

  // Handle Create User with Access Duration Option
  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim() || !newUserEmail.trim()) return;

    const now = new Date();
    const createdAtStr = formatDateToISO(now);
    const expiryDate = calculateExpirationDate(now, newUserAccessPeriod);
    const expiresAtStr = formatDateToISO(expiryDate);

    const newUser: User = {
      id: `u-${Date.now()}`,
      name: newUserName.trim(),
      email: newUserEmail.trim(),
      role: 'STUDENT',
      department: newUserDept,
      avatarUrl: `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80`,
      status: 'INACTIVE',
      createdAt: createdAtStr,
      accessDuration: newUserAccessPeriod,
      accessExpiresAt: expiresAtStr,
      assignedCoursesCount: courses.length,
      temporaryPassword: newUserPassword,
    };

    onAddUser(newUser);
    setRecentlyCreatedUser(newUser);
    setGeneratedCredNotice(
      `Credencial generada para ${newUser.name}: Correo: ${newUser.email} | Clave: ${newUserPassword} | Periodo de acceso: ${formatAccessPeriodLabel(newUser.accessDuration)} (Vigente hasta el ${formatSpanishDate(newUser.accessExpiresAt)})`
    );
    setShowAddUserModal(false);
    setNewUserName('');
    setNewUserEmail('');
    setNewUserAccessPeriod('6_MONTHS');
  };

  // Generate random secure password
  const generateNewPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%';
    let res = 'Optimum-';
    for (let i = 0; i < 6; i++) {
      res += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setNewUserPassword(res);
  };

  // Handle Create Course
  const handleCreateCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCourseTitle.trim()) return;

    const courseId = `c-${Date.now()}`;
    const newCourse: Course = {
      id: courseId,
      title: newCourseTitle,
      subtitle: 'Programa formativo oficial de TalentUp Academy by Optimun Talent.',
      description: newCourseDesc || 'Capacitación profesional estructurada para el desarrollo de competencias clave.',
      category: newCourseCategory,
      durationHours: Number(newCourseHours) || 8,
      thumbnailUrl: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=80',
      isPublished: true,
      instructorName: newCourseInstructor || 'Equipo Académico TalentUp Academy',
      instructorRole: 'Especialista de Área',
      createdAt: new Date().toISOString().split('T')[0],
      lessons: newCourseLessons.map((l, idx) => ({
        id: `les-${Date.now()}-${idx + 1}`,
        courseId: courseId,
        title: l.title.trim() || `Módulo ${idx + 1}: Clase de Capacitación`,
        description: l.description.trim() || 'Contenido audiovisual y desarrollo formativo.',
        durationMinutes: Number(l.durationMinutes) || 45,
        videoUrl: l.videoUrl.trim() || 'https://www.youtube.com/embed/fW8amMCVAJQ',
        orderIndex: idx + 1,
      })),
      evaluation: {
        id: `eval-${Date.now()}`,
        courseId: courseId,
        title: `Evaluación Final: ${newCourseTitle}`,
        externalFormUrl: newCourseFormUrl,
        passingScore: Number(newCoursePassingScore) || 80,
        totalQuestions: 10,
      }
    };

    onAddCourse(newCourse);
    setShowAddCourseModal(false);
    setNewCourseTitle('');
    setNewCourseDesc('');
    setNewCourseLessons([
      {
        id: 'init-lesson-1',
        title: 'Módulo 1: Introducción y Fundamentos',
        durationMinutes: 45,
        videoUrl: 'https://www.youtube.com/embed/fW8amMCVAJQ',
        description: 'Introducción teórica y aplicaciones prácticas empresariales.',
      }
    ]);
  };

  // Course Editor Handlers
  const handleStartEditCourse = (course: Course) => {
    setEditingCourse(JSON.parse(JSON.stringify(course)));
    setCourseEditTab('data');
    setShowAddLessonForm(false);
    setNewLessonData({
      title: '',
      description: '',
      durationMinutes: 45,
      videoUrl: 'https://www.youtube.com/embed/fW8amMCVAJQ',
    });
  };

  const handleSaveCourseChanges = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!editingCourse || !editingCourse.title.trim()) return;
    if (onUpdateCourse) {
      onUpdateCourse(editingCourse);
    }
    setEditingCourse(null);
  };

  const handleAddLessonToCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCourse || !newLessonData.title.trim()) return;
    const newLesson: Lesson = {
      id: `les-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      courseId: editingCourse.id,
      title: newLessonData.title.trim(),
      description: newLessonData.description.trim() || 'Contenido audiovisual y desarrollo formativo.',
      durationMinutes: Number(newLessonData.durationMinutes) || 30,
      videoUrl: newLessonData.videoUrl.trim() || 'https://www.youtube.com/embed/fW8amMCVAJQ',
      orderIndex: editingCourse.lessons.length + 1,
    };
    setEditingCourse({
      ...editingCourse,
      lessons: [...editingCourse.lessons, newLesson],
    });
    setNewLessonData({
      title: '',
      description: '',
      durationMinutes: 45,
      videoUrl: 'https://www.youtube.com/embed/fW8amMCVAJQ',
    });
    setShowAddLessonForm(false);
  };

  const handleDeleteLessonFromCourse = (lessonId: string) => {
    if (!editingCourse) return;
    const filtered = editingCourse.lessons
      .filter(l => l.id !== lessonId)
      .map((l, idx) => ({ ...l, orderIndex: idx + 1 }));
    setEditingCourse({
      ...editingCourse,
      lessons: filtered,
    });
  };

  const handleMoveLesson = (index: number, direction: 'up' | 'down') => {
    if (!editingCourse) return;
    const newLessons = [...editingCourse.lessons];
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= newLessons.length) return;

    const temp = newLessons[index];
    newLessons[index] = newLessons[targetIdx];
    newLessons[targetIdx] = temp;

    const reordered = newLessons.map((l, idx) => ({ ...l, orderIndex: idx + 1 }));
    setEditingCourse({
      ...editingCourse,
      lessons: reordered,
    });
  };

  const handleUpdateLessonField = (lessonId: string, field: keyof Lesson, value: any) => {
    if (!editingCourse) return;
    const updated = editingCourse.lessons.map(l => {
      if (l.id === lessonId) {
        return { ...l, [field]: value };
      }
      return l;
    });
    setEditingCourse({
      ...editingCourse,
      lessons: updated,
    });
  };

  const handleConfirmDelete = () => {
    if (!courseToDelete) return;
    onDeleteCourse(courseToDelete.id);
    if (editingCourse && editingCourse.id === courseToDelete.id) {
      setEditingCourse(null);
    }
    setCourseToDelete(null);
  };

  // Company Handlers
  const generateNewCompanyPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%';
    let res = 'Empresa-';
    for (let i = 0; i < 6; i++) {
      res += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setNewCompPassword(res);
  };

  const resetNewCompanyForm = () => {
    setNewCompName('');
    setNewCompLegalId('');
    setNewCompContact('');
    setNewCompEmail('');
    setNewCompAccessPeriod('6_MONTHS');
    setNewCompMaxUsers(30);
    setNewCompLogoUrl('');
    setNewCompLogoFileName('');
    setNewCompLogoFileSize(null);
    setNewCompLogoFormat('');
    setNewCompLogoError(null);
    setIsDraggingNewLogo(false);
    setShowNewLogoUrlInput(false);
    if (newCompLogoInputRef.current) {
      newCompLogoInputRef.current.value = '';
    }
    generateNewCompanyPassword();
  };

  const handleCreateCompany = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompName.trim() || !newCompEmail.trim()) return;

    const now = new Date();
    const createdAtStr = formatDateToISO(now);
    const expiryDate = calculateExpirationDate(now, newCompAccessPeriod);
    const expiresAtStr = formatDateToISO(expiryDate);

    // Automatic access to all current and future courses uploaded to platform
    const allPlatformCourseIds = courses.map(c => c.id);

    const newCompany: Company = {
      id: `comp-${Date.now()}`,
      name: newCompName.trim(),
      legalId: newCompLegalId.trim() || 'ID Pendiente',
      contactName: newCompContact.trim() || 'Gerente de Talento',
      email: newCompEmail.trim().toLowerCase(),
      temporaryPassword: newCompPassword,
      logoUrl: newCompLogoUrl.trim() || undefined,
      status: 'ACTIVE',
      maxCollaborators: Number(newCompMaxUsers) || 25,
      assignedCourseIds: allPlatformCourseIds,
      createdAt: createdAtStr,
      accessDuration: newCompAccessPeriod,
      accessExpiresAt: expiresAtStr,
    };

    onAddCompany(newCompany);
    setShowAddCompanyModal(false);
    resetNewCompanyForm();
    setGeneratedCredNotice(
      `Empresa "${newCompany.name}" registrada exitosamente con logo corporativo y acceso total a todas las capacitaciones. Correo corporativo: ${newCompany.email} | Clave: ${newCompany.temporaryPassword} | Periodo de acceso: ${formatAccessPeriodLabel(newCompany.accessDuration)} (Vigente hasta el ${formatSpanishDate(newCompany.accessExpiresAt)}) | Cupo: ${newCompany.maxCollaborators} colaboradores.`
    );
  };

  const handleOpenEditCompany = (comp: Company) => {
    setEditingCompany(comp);
    setEditCompName(comp.name);
    setEditCompLegalId(comp.legalId || '');
    setEditCompContact(comp.contactName || '');
    setEditCompEmail(comp.email);
    setEditCompPassword(comp.temporaryPassword || '');
    setEditCompMaxUsers(comp.maxCollaborators || 30);
    setEditCompLogoUrl(comp.logoUrl || '');
    setEditCompLogoFileName(comp.logoUrl ? 'Logo corporativo' : '');
    setEditCompLogoFileSize(null);
    setEditCompLogoFormat(comp.logoUrl ? 'LOGO' : '');
    setEditCompLogoError(null);
    setIsDraggingEditLogo(false);
    setShowEditLogoUrlInput(false);
  };

  const handleSaveEditCompany = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCompany || !editCompName.trim() || !editCompEmail.trim()) return;

    const updated: Company = {
      ...editingCompany,
      name: editCompName.trim(),
      legalId: editCompLegalId.trim() || 'ID Pendiente',
      contactName: editCompContact.trim() || 'Gerente de Talento',
      email: editCompEmail.trim().toLowerCase(),
      temporaryPassword: editCompPassword || editingCompany.temporaryPassword,
      maxCollaborators: Number(editCompMaxUsers) || 30,
      logoUrl: editCompLogoUrl.trim() || undefined,
    };

    onUpdateCompany(updated);
    setEditingCompany(null);
  };

  const handleSaveCompanyCourses = () => {
    if (!managingCompanyCourses) return;
    const updated: Company = {
      ...managingCompanyCourses,
      assignedCourseIds: companySelectedCourseIds,
    };
    onUpdateCompany(updated);
    setManagingCompanyCourses(null);
  };

  const handleUpdateRequestStatus = (req: TrainingRequest, newStatus: any) => {
    const draft = reqResponseDrafts[req.id] !== undefined ? reqResponseDrafts[req.id] : (req.adminResponse || '');
    onUpdateTrainingRequest({
      ...req,
      status: newStatus,
      adminResponse: draft,
    });
  };

  const handleSaveRequestDraft = (req: TrainingRequest) => {
    const draft = reqResponseDrafts[req.id];
    if (draft !== undefined) {
      onUpdateTrainingRequest({
        ...req,
        adminResponse: draft,
      });
      alert(`Respuesta enviada a ${req.companyName}.`);
    }
  };

  const handleConvertRequestToCourse = (req: TrainingRequest) => {
    setNewCourseTitle(req.topic);
    const validCategory = req.category === 'Demostración' ? 'Tecnología' : req.category;
    setNewCourseCategory(validCategory);
    setNewCourseDesc(`Programa formativo oficial diseñado para ${req.companyName}. ${req.details}`);
    setShowAddCourseModal(true);
    onUpdateTrainingRequest({
      ...req,
      status: 'IN_PROGRESS',
      adminResponse: `Capacitación incorporada al temario general de TalentUp Academy by Optimun Talent a solicitud de ${req.companyName}.`,
    });
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      
      {/* Top Admin Header */}
      <div className="bg-slate-900 text-white p-6 rounded-3xl border border-slate-800 shadow-xl flex flex-col gap-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold border border-amber-500/30">
              <ShieldCheck className="w-4 h-4" />
              Panel Maestro de Administración
            </div>
            <h1 className="text-2xl sm:text-3xl font-black mt-2">
              Gestión Global de TalentUp Academy by Optimun Talent
            </h1>
            <p className="text-slate-400 text-sm mt-1 max-w-3xl">
              Control centralizado de altas de usuarios corporativos, publicación de capacitaciones multimedia, configuración de Google Forms y emisión de diplomas certificados.
            </p>
          </div>
        </div>

        {/* Quick actions buttons */}
        <div className="pt-4 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
          <button
            type="button"
            onClick={() => onSubtabChange('admin-email-marketing')}
            className="w-full px-3.5 py-2.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-black rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
            title="Enviar correos masivos a clientes y prospectar nuevas empresas con información de la plataforma y periodos de acceso"
          >
            <Mail className="w-4 h-4 shrink-0" />
            <span className="truncate">Envío Masivo &amp; Prospección</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setQuoteTargetCompanyId(undefined);
              onSubtabChange('admin-quotes');
            }}
            className="w-full px-3.5 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-xs font-black rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
            title="Generar y enviar cotizaciones comerciales prediseñadas al correo de los clientes"
          >
            <FileText className="w-4 h-4 text-slate-950 shrink-0" />
            <span className="truncate">Generar Cotización</span>
          </button>
          <button
            onClick={() => {
              setNewCompPassword('Empresa-' + Math.random().toString(36).substring(2, 7) + '!');
              setShowAddCompanyModal(true);
            }}
            className="w-full px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-xl border border-slate-700 shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Building2 className="w-4 h-4 text-blue-400 shrink-0" />
            <span className="truncate">Dar de Alta Empresa</span>
          </button>
          <button
            id="btn-admin-add-user"
            onClick={() => {
              generateNewPassword();
              setShowAddUserModal(true);
            }}
            className="w-full px-3.5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span className="truncate">Dar de Alta Estudiante</span>
          </button>
          <button
            id="btn-admin-add-course"
            onClick={() => setShowAddCourseModal(true)}
            className="w-full px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span className="truncate">Crear Capacitación</span>
          </button>
          {onSeedFirestore && (
            <button
              type="button"
              onClick={onSeedFirestore}
              disabled={isSeedingFirestore}
              className="w-full px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-emerald-300 hover:text-emerald-200 text-xs font-bold rounded-xl border border-slate-700 shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              title="Inicializar o sincronizar catálogo y datos base en Firestore"
            >
              <RefreshCw className={`w-4 h-4 shrink-0 ${isSeedingFirestore ? 'animate-spin' : ''}`} />
              <span className="truncate">{isSeedingFirestore ? 'Sincronizando...' : 'Sincronizar Datos en Firestore'}</span>
            </button>
          )}
          {onOpenPasswordRecovery && (
            <button
              onClick={() => onOpenPasswordRecovery('optimuntalent@gmail.com', 'ADMIN')}
              className="w-full px-3.5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-bold rounded-xl border border-slate-700 shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
              title="Recuperar o cambiar contraseña de Administrador Maestro o gestionar credenciales"
            >
              <KeyRound className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="truncate">Recuperar / Clave Maestra</span>
            </button>
          )}
        </div>
      </div>

      {/* Generated Credential Notification Banner */}
      {generatedCredNotice && (
        <div className="bg-emerald-50 border border-emerald-300 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-emerald-900 text-xs shadow-sm">
          <div className="flex items-center gap-2.5">
            <Key className="w-5 h-5 text-emerald-600 shrink-0" />
            <div>
              <span className="font-bold block text-sm text-emerald-950">¡Credenciales generadas exitosamente!</span>
              <span className="font-medium text-emerald-800">{generatedCredNotice}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {recentlyCreatedUser && onImpersonateStudent && (
              <button
                onClick={() => onImpersonateStudent(recentlyCreatedUser)}
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold flex items-center gap-1.5 shadow-sm transition-all"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Ingresar como este Estudiante</span>
              </button>
            )}
            <button
              onClick={() => {
                setGeneratedCredNotice(null);
                setRecentlyCreatedUser(null);
              }}
              className="text-emerald-700 hover:text-emerald-950 font-bold px-2 py-1"
            >
              Cerrar aviso
            </button>
          </div>
        </div>
      )}

      {/* Admin Subtabs Navigation Bar */}
      <div className="flex border-b border-slate-200 overflow-x-auto">
        <button
          onClick={() => onSubtabChange('admin-kpis')}
          className={`pb-3 px-4 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
            activeSubtab === 'admin-kpis'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5" />
          Métricas Generales & KPIs
        </button>
        <button
          onClick={() => onSubtabChange('admin-users')}
          className={`pb-3 px-4 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
            activeSubtab === 'admin-users'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Gestión de Usuarios ({users.length})</span>
          {criticalUsersCount > 0 && (
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" title="Hay usuarios con acceso por vencer en ≤ 10 días" />
          )}
        </button>
        <button
          onClick={() => onSubtabChange('admin-companies')}
          className={`pb-3 px-4 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
            activeSubtab === 'admin-companies'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>Empresas Clientes ({companies.length})</span>
          {criticalCompaniesCount > 0 && (
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" title="Hay empresas con acceso por vencer en ≤ 10 días" />
          )}
          {trainingRequests.filter(r => r.status === 'PENDING').length > 0 && (
            <span className="w-2 h-2 rounded-full bg-indigo-500" title="Hay solicitudes pendientes" />
          )}
        </button>
        <button
          onClick={() => onSubtabChange('admin-expiring')}
          className={`pb-3 px-4 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
            activeSubtab === 'admin-expiring'
              ? 'border-amber-500 text-amber-600 font-black'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Clock className="w-3.5 h-3.5 text-amber-600" />
          <span>Vencimientos & Recordatorios (10 Días)</span>
          {totalCritical10DaysCount > 0 && (
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-black bg-amber-500 text-slate-950 animate-pulse">
              {totalCritical10DaysCount}
            </span>
          )}
        </button>
        <button
          onClick={() => onSubtabChange('admin-courses')}
          className={`pb-3 px-4 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 ${
            activeSubtab === 'admin-courses'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          Gestión de Capacitaciones ({courses.length})
        </button>
        <button
          onClick={() => onSubtabChange('admin-certs')}
          className={`pb-3 px-4 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
            activeSubtab === 'admin-certs'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Award className="w-3.5 h-3.5" />
          Auditoría de Certificados ({certificates.length})
        </button>
        <button
          onClick={() => onSubtabChange('admin-diploma-design')}
          className={`pb-3 px-4 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
            activeSubtab === 'admin-diploma-design'
              ? 'border-amber-500 text-amber-600 font-extrabold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Palette className="w-3.5 h-3.5 text-amber-500" />
          <span>Diseño de Diplomas</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
            Editor
          </span>
        </button>
        <button
          onClick={() => onSubtabChange('admin-email-marketing')}
          className={`pb-3 px-4 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
            activeSubtab === 'admin-email-marketing'
              ? 'border-blue-600 text-blue-600 font-black'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Mail className="w-3.5 h-3.5 text-blue-600" />
          <span>Correos Masivos & Prospección</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] font-black bg-blue-100 text-blue-800 border border-blue-300">
            B2B
          </span>
        </button>
        <button
          onClick={() => {
            setQuoteTargetCompanyId(undefined);
            onSubtabChange('admin-quotes');
          }}
          className={`pb-3 px-4 text-xs font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
            activeSubtab === 'admin-quotes'
              ? 'border-amber-500 text-amber-600 font-black'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <FileText className="w-3.5 h-3.5 text-amber-600" />
          <span>Cotizaciones Comerciales</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 border border-amber-300">
            Semi-Auto
          </span>
        </button>
      </div>

      {/* SUBTAB 1: KPIS & METRICS */}
      {activeSubtab === 'admin-kpis' && (
        <div className="space-y-6">
          {/* KPI Stat Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold text-slate-500">Estudiantes Registrados</span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-black text-slate-900">{totalStudents}</span>
                <span className="text-xs text-emerald-600 font-bold">({activeStudents} activos)</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Con credenciales asignadas</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold text-slate-500">Cursos Publicados</span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-black text-indigo-600">{publishedCourses}</span>
                <span className="text-xs text-slate-400">de {courses.length} totales</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Con lecciones multimedia</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold text-slate-500">Tasa de Aprobación Global</span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-black text-emerald-600">{globalPassRate}%</span>
                <span className="text-xs text-slate-500">aprobados</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Puntaje medio: 81.6 / 100</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold text-slate-500">Certificados PDF Emitidos</span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-black text-amber-500">{totalCertificates}</span>
                <span className="text-xs text-slate-400">folios únicos</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">100% avance + nota &ge; 80</p>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Chart: Enrollments by Dept */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <h3 className="font-bold text-base text-slate-900 mb-1">
                Demanda Formativa por Departamento
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Distribución de colaboradores capacitados según unidad organizativa
              </p>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={deptChartData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b' }} allowDecimals={false} />
                    <Tooltip 
                      formatter={(val: any) => [`${val} colaboradores`, 'Inscritos']}
                      contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                    />
                    <Bar dataKey="count" fill="#4f46e5" radius={[6, 6, 0, 0]} maxBarSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Quick Overview Info */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-base text-slate-900 mb-1">
                  Resumen Operativo del Sistema LMS
                </h3>
                <p className="text-xs text-slate-500 mb-4">
                  Estado de los flujos de integración y servicios activos
                </p>

                <div className="space-y-3">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-500"></div>
                      <span className="text-xs font-semibold text-slate-800">Motor de Certificación PDF (jsPDF / PDFKit)</span>
                    </div>
                    <span className="text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">Operativo</span>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-500"></div>
                      <span className="text-xs font-semibold text-slate-800">Conector de Evaluaciones Google Forms</span>
                    </div>
                    <span className="text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">Sincronizado</span>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-500"></div>
                      <span className="text-xs font-semibold text-slate-800">Streaming Seguro de Videos Multimedia</span>
                    </div>
                    <span className="text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">Activo</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>Versión del Servidor: v2.6.4</span>
                <span className="font-semibold text-indigo-600">TalentUp Academy by Optimun Talent</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: USER MANAGEMENT */}
      {activeSubtab === 'admin-users' && (
        <div className="space-y-6">
          {/* APARTADO DE PRÓXIMOS A VENCER EL ACCESO & RECORDATORIOS AUTOMÁTICOS (10 DÍAS) */}
          <ExpiringAccessManager
            users={users}
            companies={companies}
            onUpdateUser={onUpdateUser}
            onUpdateCompany={onUpdateCompany}
            initialFilter="STUDENTS"
            onNotifyToast={onNotifyToast}
          />

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Buscar por nombre, correo o departamento..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>

            <button
              onClick={() => {
                generateNewPassword();
                setNewUserAccessPeriod('6_MONTHS');
                setShowAddUserModal(true);
              }}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              Dar de Alta Estudiante
            </button>
          </div>

          {/* Users Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-6">Usuario / Colaborador</th>
                    <th className="py-3 px-4">Departamento</th>
                    <th className="py-3 px-4">Rol en Sistema</th>
                    <th className="py-3 px-4">Periodo de Acceso</th>
                    <th className="py-3 px-4">Fecha Alta</th>
                    <th className="py-3 px-4">Estado</th>
                    <th className="py-3 px-6 text-right">Acciones Directas</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users
                    .filter(u => 
                      u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
                      u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
                      (u.department && u.department.toLowerCase().includes(userSearch.toLowerCase()))
                    )
                    .map((user) => {
                      const isActive = user.status === 'ACTIVE';
                      const isAdmin = user.role === 'ADMIN';

                      return (
                        <tr key={user.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-4 px-6">
                            <div className="flex items-center gap-3">
                              <img
                                src={user.avatarUrl}
                                alt={user.name}
                                className="w-9 h-9 rounded-full object-cover border border-slate-200"
                              />
                              <div>
                                <p className="font-bold text-slate-900 leading-tight">{user.name}</p>
                                <p className="text-xs text-slate-500 leading-tight">{user.email}</p>
                                {user.temporaryPassword && user.role === 'STUDENT' && (
                                  <div className="flex items-center gap-1 mt-1 text-[11px] text-slate-600">
                                    <KeyRound className="w-3 h-3 text-amber-500 shrink-0" />
                                    <span>Clave generada: </span>
                                    <code className="text-amber-800 font-mono font-bold bg-amber-50 border border-amber-200 px-1 rounded">
                                      {user.temporaryPassword}
                                    </code>
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>

                          <td className="py-4 px-4 text-xs font-medium text-slate-700">
                            {user.department || 'Sin asignar'}
                          </td>

                          <td className="py-4 px-4">
                            <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                              isAdmin ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-800'
                            }`}>
                              {user.role}
                            </span>
                          </td>

                          <td className="py-4 px-4">
                            {isAdmin ? (
                              <span className="text-[11px] text-slate-400 italic">Ilimitado (Admin)</span>
                            ) : (
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                    user.accessDuration === '1_MONTH'
                                      ? 'bg-blue-50 text-blue-700 border-blue-200'
                                      : user.accessDuration === '3_MONTHS'
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                      : user.accessDuration === '6_MONTHS'
                                      ? 'bg-purple-50 text-purple-700 border-purple-200'
                                      : 'bg-amber-50 text-amber-700 border-amber-200'
                                  }`}>
                                    {formatAccessPeriodLabel(user.accessDuration || '6_MONTHS')}
                                  </span>
                                  {onUpdateUser && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingAccessUser(user);
                                        setEditingAccessPeriod(user.accessDuration || '6_MONTHS');
                                      }}
                                      className="text-slate-400 hover:text-indigo-600 transition-colors p-0.5 rounded hover:bg-slate-100"
                                      title="Modificar o extender periodo de acceso"
                                    >
                                      <CalendarClock className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                                <div className="mt-1 text-[10px] text-slate-500 flex flex-col gap-0.5">
                                  <span>Vence: <strong className="text-slate-700 font-semibold">{user.accessExpiresAt ? formatSpanishDate(user.accessExpiresAt) : 'Sin fecha'}</strong></span>
                                  {user.accessExpiresAt && (
                                    <span className={`inline-block px-1.5 py-0.2 rounded font-semibold border w-fit ${getAccessRemainingStatus(user.accessExpiresAt).badgeClass}`}>
                                      {getAccessRemainingStatus(user.accessExpiresAt).label}
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}
                          </td>

                          <td className="py-4 px-4 text-xs text-slate-500">
                            {user.createdAt}
                          </td>

                          <td className="py-4 px-4">
                            <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                              isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                            }`}>
                              {isActive ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                              {isActive ? 'Activo' : 'Baja Temporal'}
                            </span>
                          </td>

                          <td className="py-4 px-6 text-right">
                            {!isAdmin && (
                              <div className="flex items-center justify-end gap-2">
                                {onImpersonateStudent && isActive && (
                                  <button
                                    onClick={() => onImpersonateStudent(user)}
                                    className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 flex items-center gap-1 transition-all"
                                    title={`Iniciar sesión como ${user.name} con el correo ${user.email}`}
                                  >
                                    <LogIn className="w-3.5 h-3.5" />
                                    <span>Ingresar</span>
                                  </button>
                                )}
                                <button
                                  onClick={() => onToggleUserStatus(user.id)}
                                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all ${
                                    isActive
                                      ? 'text-amber-700 bg-amber-50 border-amber-200 hover:bg-amber-100'
                                      : 'text-emerald-700 bg-emerald-50 border-emerald-200 hover:bg-emerald-100'
                                  }`}
                                  title={isActive ? 'Dar de baja temporal' : 'Reactivar usuario'}
                                >
                                  {isActive ? 'Dar de Baja' : 'Reactivar'}
                                </button>
                                <button
                                  onClick={() => onDeleteUser(user.id)}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors"
                                  title="Eliminar registro"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            )}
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

      {/* SUBTAB 2.5: COMPANY MANAGEMENT */}
      {activeSubtab === 'admin-companies' && (
        <div className="space-y-6">
          {/* APARTADO DE PRÓXIMOS A VENCER EL ACCESO & RECORDATORIOS AUTOMÁTICOS (EMPRESAS) */}
          <ExpiringAccessManager
            users={users}
            companies={companies}
            onUpdateUser={onUpdateUser}
            onUpdateCompany={onUpdateCompany}
            initialFilter="COMPANIES"
            onNotifyToast={onNotifyToast}
          />

          {/* Top Quick Stats for Companies */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold text-slate-500">Empresas Habilitadas</span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-black text-blue-600">{companies.length}</span>
                <span className="text-xs text-emerald-600 font-bold">
                  ({companies.filter(c => c.status === 'ACTIVE').length} activas)
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Con portal y credenciales asignadas</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold text-slate-500">Colaboradores en Empresas</span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-black text-indigo-600">
                  {users.filter(u => u.companyId).length}
                </span>
                <span className="text-xs text-slate-400">estudiantes</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Dados de alta por administradores de empresa</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold text-slate-500">Solicitudes de Capacitación</span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-black text-amber-600">
                  {trainingRequests.length}
                </span>
                {trainingRequests.filter(r => r.status === 'PENDING').length > 0 && (
                  <span className="text-xs text-amber-600 font-bold bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                    {trainingRequests.filter(r => r.status === 'PENDING').length} pendientes
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Temas específicos requeridos por empresas</p>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <span className="text-xs font-semibold text-slate-500">Capacitaciones Disponibles</span>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-black text-emerald-600">{courses.length}</span>
                <span className="text-xs text-slate-400">cursos en catálogo</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">Para habilitar a convenios corporativos</p>
            </div>
          </div>

          {/* Action and Search Bar with Demo Creation and Filter Tabs */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Buscar empresa por nombre, ID tributario, correo o contacto..."
                  value={companySearch}
                  onChange={(e) => setCompanySearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    generateNewDemoPassword();
                    setDemoCompName('');
                    setDemoCompContact('');
                    setDemoCompEmail('');
                    setDemoCompLegalId('');
                    // Preselect first 3 published courses
                    const initialThree = courses.filter(c => c.isPublished).slice(0, 3).map(c => c.id);
                    setDemoSelectedCourseIds(initialThree);
                    setDemoMaxUsers(10);
                    setShowCreateDemoModal(true);
                  }}
                  className="px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-xs font-black rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shadow-md shadow-amber-500/20"
                  title="Crear cuenta de demostración (4 días de vigencia y hasta 3 capacitaciones)"
                >
                  <Sparkles className="w-4 h-4 text-slate-950" />
                  <span>Crear Demostración para Clientes (4 Días - 3 Cursos)</span>
                </button>

                <button
                  onClick={() => {
                    generateNewCompanyPassword();
                    setShowAddCompanyModal(true);
                  }}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
                >
                  <Building2 className="w-4 h-4" />
                  Dar de Alta Empresa Regular
                </button>
              </div>
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-2 pt-2 border-t border-slate-100 overflow-x-auto text-xs">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">Filtrar:</span>
              <button
                type="button"
                onClick={() => setCompanyTypeFilter('ALL')}
                className={`px-3 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
                  companyTypeFilter === 'ALL'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Todas ({companies.length})
              </button>
              <button
                type="button"
                onClick={() => setCompanyTypeFilter('CLIENT')}
                className={`px-3 py-1 rounded-lg font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                  companyTypeFilter === 'CLIENT'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>Clientes Regulares ({companies.filter(c => !c.isDemo).length})</span>
              </button>
              <button
                type="button"
                onClick={() => setCompanyTypeFilter('DEMO')}
                className={`px-3 py-1 rounded-lg font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                  companyTypeFilter === 'DEMO'
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Demostraciones Activas ({companies.filter(c => c.isDemo).length})</span>
              </button>
            </div>
          </div>

          {/* Table of Companies */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-slate-900">Directorio de Empresas con Acceso al Portal</h3>
                <p className="text-xs text-slate-500">Gestión de credenciales maestras corporativas y asignación de cursos permitidos</p>
              </div>
              <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
                {companies.length} empresas registradas
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/75 text-slate-500 border-b border-slate-200">
                    <th className="py-3 px-4 font-bold">Empresa & Razón Social</th>
                    <th className="py-3 px-4 font-bold">Contacto de RRHH</th>
                    <th className="py-3 px-4 font-bold">Credenciales Asignadas</th>
                    <th className="py-3 px-4 font-bold">Colaboradores</th>
                    <th className="py-3 px-4 font-bold">Cursos Asignados</th>
                    <th className="py-3 px-4 font-bold">Vigencia & Estado</th>
                    <th className="py-3 px-4 font-bold text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {companies
                    .filter(c => {
                      if (companyTypeFilter === 'CLIENT' && c.isDemo) return false;
                      if (companyTypeFilter === 'DEMO' && !c.isDemo) return false;
                      const q = companySearch.toLowerCase();
                      if (!q) return true;
                      return (
                        c.name.toLowerCase().includes(q) ||
                        c.email.toLowerCase().includes(q) ||
                        c.contactName.toLowerCase().includes(q) ||
                        (c.legalId && c.legalId.toLowerCase().includes(q))
                      );
                    })
                    .map((comp) => {
                      const compStudents = users.filter(u => u.companyId === comp.id || u.email.endsWith(`@${comp.email.split('@')[1]}`));
                      const isExpired = comp.accessExpiresAt && new Date(comp.accessExpiresAt + 'T00:00:00') < new Date();
                      const isActive = comp.status === 'ACTIVE' && !isExpired;
                      const remaining = comp.accessExpiresAt ? getAccessRemainingStatus(comp.accessExpiresAt) : null;

                      return (
                        <tr key={comp.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center font-black text-xs shrink-0 overflow-hidden shadow-2xs">
                                {comp.logoUrl ? (
                                  <img src={comp.logoUrl} alt={comp.name} className="w-full h-full object-contain p-0.5 rounded-xl bg-white" />
                                ) : (
                                  <Building2 className="w-4 h-4" />
                                )}
                              </div>
                              <div>
                                <p className="font-bold text-slate-900 leading-tight">{comp.name}</p>
                                <p className="text-[11px] text-slate-500 font-mono leading-tight">{comp.legalId || 'ID Pendiente'}</p>
                                {comp.isDemo && (
                                  <span className="mt-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-gradient-to-r from-amber-100 to-amber-200 text-amber-900 border border-amber-300 flex items-center gap-1 w-fit shadow-2xs">
                                    <Sparkles className="w-3 h-3 text-amber-700 animate-pulse" />
                                    <span>DEMO (4 Días - 3 Cursos)</span>
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="font-medium text-slate-800">{comp.contactName}</p>
                            <p className="text-[11px] text-slate-400">Encargado(a)</p>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="bg-slate-50 border border-slate-200 rounded-lg p-1.5 space-y-0.5 max-w-[210px]">
                              <div className="flex items-center justify-between text-[11px] text-slate-700 font-mono truncate" title={comp.email}>
                                <span>{comp.email}</span>
                              </div>
                              <div className="flex items-center justify-between gap-1 text-[11px] pt-0.5 border-t border-slate-200/60 font-mono text-blue-700 font-bold">
                                <span>{comp.temporaryPassword || 'Sin clave'}</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard.writeText(comp.temporaryPassword || '');
                                    setCopiedCompId(comp.id);
                                    setTimeout(() => setCopiedCompId(null), 2000);
                                  }}
                                  className="text-slate-400 hover:text-blue-600 transition-colors cursor-pointer"
                                  title="Copiar contraseña"
                                >
                                  {copiedCompId === comp.id ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  ) : (
                                    <KeyRound className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="font-bold text-slate-800">{compStudents.length} / {comp.maxCollaborators}</span>
                                <span className="text-slate-400 text-[10px]">
                                  {Math.round((compStudents.length / comp.maxCollaborators) * 100)}%
                                </span>
                              </div>
                              <div className="w-24 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                                <div 
                                  className={`h-full rounded-full transition-all ${comp.isDemo ? 'bg-amber-500' : 'bg-blue-600'}`}
                                  style={{ width: `${Math.min(100, Math.round((compStudents.length / comp.maxCollaborators) * 100))}%` }}
                                />
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            {comp.isDemo ? (
                              <div className="space-y-1">
                                <span className="px-2 py-0.5 bg-amber-50 text-amber-900 font-extrabold rounded text-[11px] border border-amber-300 flex items-center gap-1 w-fit">
                                  <Sparkles className="w-3 h-3 text-amber-600" />
                                  <span>Demo ({comp.assignedCourseIds.length} / 3 Cursos)</span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setManagingCompanyCourses(comp);
                                    setCompanySelectedCourseIds([...comp.assignedCourseIds]);
                                  }}
                                  className="text-[10px] text-amber-700 hover:underline font-bold cursor-pointer block"
                                >
                                  Ver 3 Cursos
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 font-bold rounded text-[11px] border border-indigo-200">
                                  {comp.assignedCourseIds.length} habilitadas
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setManagingCompanyCourses(comp);
                                    setCompanySelectedCourseIds([...comp.assignedCourseIds]);
                                  }}
                                  className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded text-[11px] transition-colors cursor-pointer"
                                  title="Seleccionar cursos que esta empresa puede impartir"
                                >
                                  Gestionar
                                </button>
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="space-y-1">
                              {isActive ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  <CheckCircle2 className="w-3 h-3" /> Activa
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                  <XCircle className="w-3 h-3" /> {isExpired ? 'Expirada' : 'Inactiva'}
                                </span>
                              )}
                              {comp.accessExpiresAt && (
                                <p className={`text-[10px] font-bold ${
                                  comp.isDemo ? 'text-amber-700' : 'text-slate-500'
                                }`}>
                                  {remaining?.label || formatSpanishDate(comp.accessExpiresAt)}
                                </p>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5 justify-end flex-wrap">
                              {/* 1-Click WhatsApp / Credential Share for Demo */}
                              {comp.isDemo && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    navigator.clipboard.writeText(getDemoShareText(comp));
                                    setCopiedCompId(comp.id);
                                    setTimeout(() => setCopiedCompId(null), 2500);
                                  }}
                                  className="p-1.5 text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-lg transition-colors cursor-pointer"
                                  title="Copiar accesos de demostración formateados para WhatsApp / Correo"
                                >
                                  {copiedCompId === comp.id ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                                  ) : (
                                    <Share2 className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              )}

                              {/* Extend Demo +4 Days */}
                              {comp.isDemo && (
                                <button
                                  type="button"
                                  onClick={() => handleExtendDemo(comp)}
                                  className="px-2 py-1 text-[10px] font-black text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-lg transition-all cursor-pointer"
                                  title="Extender demostración por 4 días adicionales"
                                >
                                  +4 Días
                                </button>
                              )}

                              {/* Convert Demo to Full Client */}
                              {comp.isDemo && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setUpgradingDemoCompany(comp);
                                    setUpgradeMaxCollaborators(comp.maxCollaborators > 10 ? comp.maxCollaborators : 30);
                                    setUpgradeAccessPeriod('6_MONTHS');
                                  }}
                                  className="px-2 py-1 text-[10px] font-extrabold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-lg transition-all cursor-pointer flex items-center gap-1"
                                  title="Convertir esta demostración en una Empresa Cliente regular con catálogo completo"
                                >
                                  <ArrowUpRight className="w-3 h-3 text-emerald-600" />
                                  <span>Convertir</span>
                                </button>
                              )}

                              {onImpersonateCompany && (
                                <button
                                  type="button"
                                  onClick={() => onImpersonateCompany(comp)}
                                  className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-lg transition-all flex items-center gap-1 text-[11px] border border-blue-200 cursor-pointer"
                                  title="Ingresar al portal con el perfil de esta empresa"
                                >
                                  <LogIn className="w-3 h-3" />
                                  <span>Portal</span>
                                </button>
                              )}

                              {/* Direct Quotation Button */}
                              <button
                                type="button"
                                onClick={() => {
                                  setQuoteTargetCompanyId(comp.id);
                                  onSubtabChange('admin-quotes');
                                }}
                                className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold rounded-lg transition-all flex items-center gap-1 text-[11px] border border-amber-300 cursor-pointer"
                                title="Generar cotización comercial para esta empresa"
                              >
                                <FileText className="w-3 h-3 text-amber-700" />
                                <span>Cotizar</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleOpenEditCompany(comp)}
                                className="p-1.5 text-slate-500 hover:text-blue-700 bg-slate-50 hover:bg-blue-50 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                                title="Editar empresa y actualizar datos"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => onToggleCompanyStatus(comp.id)}
                                className={`px-2 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer ${
                                  comp.status === 'ACTIVE'
                                    ? 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                                    : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                }`}
                              >
                                {comp.status === 'ACTIVE' ? 'Pausar' : 'Activar'}
                              </button>

                              <button
                                type="button"
                                onClick={() => onDeleteCompany(comp.id)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                                title="Eliminar empresa"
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

          {/* TRAINING REQUESTS SECTION */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-base text-slate-900">
                    Buzón de Solicitudes de Capacitación a Medida
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                    {trainingRequests.length} Solicitudes
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Requerimientos de temas específicos solicitados directamente por las empresas clientes al Usuario Maestro.
                </p>
              </div>
            </div>

            {trainingRequests.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-xs">
                No hay solicitudes de capacitación registradas actualmente.
              </div>
            ) : (
              <div className="space-y-4">
                {trainingRequests.map((req) => {
                  const isDemoRequest = 
                    req.topic.toUpperCase().includes('DEMO') || 
                    req.details.toUpperCase().includes('DEMO') ||
                    req.details.toUpperCase().includes('DEMOSTRACIÓN') ||
                    (req.category && req.category.toUpperCase().includes('DEMO'));

                  return (
                    <div 
                      key={req.id} 
                      className={`border rounded-2xl p-5 transition-all ${
                        isDemoRequest 
                          ? 'border-amber-300 bg-gradient-to-br from-amber-50/50 via-white to-amber-50/20 shadow-xs' 
                          : 'border-slate-200 bg-slate-50/40 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                        <div className="space-y-2 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-blue-100 text-blue-800">
                              {req.companyName}
                            </span>
                            <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-200 text-slate-700">
                              {req.category}
                            </span>
                            {isDemoRequest && (
                              <span className="px-2.5 py-0.5 rounded-md text-[11px] font-black bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 border border-amber-600 shadow-xs flex items-center gap-1">
                                <Sparkles className="w-3.5 h-3.5 fill-slate-950" /> Solicitud de Demostración (4 Días • 3 Cursos)
                              </span>
                            )}
                            <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${
                              req.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-800' :
                              req.status === 'IN_REVIEW' ? 'bg-amber-100 text-amber-800' :
                              req.status === 'IN_PROGRESS' ? 'bg-indigo-100 text-indigo-800' :
                              req.status === 'COMPLETED' ? 'bg-purple-100 text-purple-800' :
                              req.status === 'REJECTED' ? 'bg-rose-100 text-rose-800' :
                              'bg-slate-100 text-slate-700'
                            }`}>
                              Estado: {req.status}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              Solicitado el {req.createdAt} por {req.requestedBy}
                            </span>
                          </div>

                          <h4 className="text-base font-black text-slate-900">
                            {req.topic}
                          </h4>

                          <p className="text-xs text-slate-600 leading-relaxed bg-white p-3 rounded-xl border border-slate-200">
                            <strong>Detalle del Requerimiento:</strong> {req.details}
                          </p>

                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs text-slate-500 pt-1">
                            <div><strong>Audiencia Objetivo:</strong> {req.targetAudience}</div>
                            <div><strong>Colaboradores Estimados:</strong> {req.estimatedLearners} personas</div>
                            {req.preferredDeadline && (
                              <div><strong>Plazo Deseado:</strong> {req.preferredDeadline}</div>
                            )}
                          </div>

                          {/* Admin Response editor */}
                          <div className="pt-2">
                            <label className="block text-[11px] font-bold text-slate-700 mb-1">
                              Respuesta & Plan de Propuesta del Usuario Maestro:
                            </label>
                            <textarea
                              rows={2}
                              placeholder="Escribe aquí la respuesta para la empresa (e.g. propuesta de relator, fecha estimada de producción o temario propuesto)..."
                              value={reqResponseDrafts[req.id] !== undefined ? reqResponseDrafts[req.id] : (req.adminResponse || '')}
                              onChange={(e) => setReqResponseDrafts({ ...reqResponseDrafts, [req.id]: e.target.value })}
                              className="w-full p-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                            />
                          </div>
                        </div>

                        {/* Status & Action Buttons */}
                        <div className="flex lg:flex-col gap-2 shrink-0 justify-end">
                          {/* BOTÓN DAR DE ALTA ACCESO DEMO */}
                          <button
                            type="button"
                            onClick={() => handleOpenDemoFromRequest(req)}
                            className="px-3.5 py-2.5 bg-gradient-to-r from-amber-500 via-amber-400 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black rounded-xl text-xs shadow-md shadow-amber-500/20 transition-all cursor-pointer flex items-center justify-center gap-1.5 ring-2 ring-amber-400/50 hover:scale-[1.02]"
                            title="Dar de alta acceso de demostración de 4 días y hasta 3 capacitaciones en base a esta solicitud"
                          >
                            <Sparkles className="w-4 h-4 fill-slate-950 text-slate-950" />
                            <span>Dar de Alta Acceso Demo</span>
                          </button>

                          <div className="flex lg:flex-col gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleUpdateRequestStatus(req, 'APPROVED')}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1"
                            >
                              <Check className="w-3.5 h-3.5" /> Aprobar
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdateRequestStatus(req, 'IN_REVIEW')}
                              className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                            >
                              En Revisión
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdateRequestStatus(req, 'IN_PROGRESS')}
                              className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
                            >
                              En Producción
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdateRequestStatus(req, 'COMPLETED')}
                              className="px-3 py-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
                            >
                              Completada
                            </button>
                            <button
                              type="button"
                              onClick={() => handleUpdateRequestStatus(req, 'REJECTED')}
                              className="px-3 py-1.5 bg-slate-200 hover:bg-rose-100 text-slate-700 hover:text-rose-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                            >
                              Rechazar
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBTAB 2.8: VENCIMIENTOS & RECORDATORIOS AUTOMÁTICOS (10 DÍAS) */}
      {activeSubtab === 'admin-expiring' && (
        <div className="space-y-6">
          <ExpiringAccessManager
            users={users}
            companies={companies}
            onUpdateUser={onUpdateUser}
            onUpdateCompany={onUpdateCompany}
            initialFilter="CRITICAL_10_DAYS"
            onNotifyToast={onNotifyToast}
          />
        </div>
      )}

      {/* SUBTAB 3: COURSE MANAGEMENT */}
      {activeSubtab === 'admin-courses' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-bold text-base text-slate-900">Catálogo General de Capacitaciones</h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center gap-1">
                  <FileVideo className="w-3 h-3 text-indigo-600" />
                  <span>Soporte MP4 HD</span>
                </span>
              </div>
              <p className="text-xs text-slate-500">Crea nuevos contenidos, sube videos en formato MP4 (.mp4), vincula enlaces y configura evaluaciones</p>
            </div>
            <button
              onClick={() => setShowAddCourseModal(true)}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-all shadow-md shadow-emerald-600/20 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Nueva Capacitación (MP4 / Web)
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {courses.map((course) => (
              <div key={course.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-100">
                      {course.category}
                    </span>
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                      course.isPublished ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                    }`}>
                      {course.isPublished ? 'Publicado' : 'Borrador'}
                    </span>
                  </div>

                  <h3 className="font-bold text-slate-900 text-base">{course.title}</h3>
                  <p className="text-xs text-slate-500 line-clamp-2 mt-1">{course.description}</p>
                  
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {course.durationHours} horas lectivas
                    </span>
                    <span className="flex items-center gap-1">
                      <Video className="w-3.5 h-3.5 text-slate-400" />
                      {course.lessons.length} clases multimedia
                    </span>
                    {course.lessons.some(l => l.videoUrl?.startsWith('data:video/') || l.videoUrl?.startsWith('blob:') || l.videoUrl?.toLowerCase().includes('.mp4')) && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center gap-1">
                        <FileVideo className="w-3 h-3 text-indigo-600" />
                        Video MP4
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <FileCheck className="w-3.5 h-3.5 text-slate-400" />
                      Examen &ge; {course.evaluation.passingScore} pts
                    </span>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs text-slate-400">Instructor: {course.instructorName}</span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleStartEditCourse(course)}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                      title="Editar datos generales, módulos multimedia, evaluación o eliminar del catálogo"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Editar</span>
                    </button>
                    <button
                      onClick={() => onToggleCoursePublish(course.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                        course.isPublished 
                          ? 'border-slate-200 text-slate-600 hover:bg-slate-50' 
                          : 'border-emerald-200 text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                      }`}
                    >
                      {course.isPublished ? 'Pausar' : 'Publicar'}
                    </button>
                    <button
                      onClick={() => setCourseToDelete(course)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      title="Eliminar capacitación del catálogo"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUBTAB 4: CERTIFICATES AUDIT & DOWNLOAD */}
      {activeSubtab === 'admin-certs' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-base text-slate-900">Registro de Diplomas y Certificados Emitidos</h2>
              <p className="text-xs text-slate-500">
                Auditoría oficial de certificaciones otorgadas por aprobación al 100%
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => onSubtabChange('admin-diploma-design')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-xs font-black rounded-xl shadow-sm transition-all cursor-pointer"
                title="Personalizar diseño, colores, fuentes y sellos de diplomas"
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Personalizar Diseño de Diplomas</span>
              </button>
              <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100">
                Total {certificates.length} Acreditaciones
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-6">Folio de Verificación</th>
                  <th className="py-3.5 px-4">Estudiante / Titular</th>
                  <th className="py-3.5 px-4">Capacitación</th>
                  <th className="py-3.5 px-4">Calificación</th>
                  <th className="py-3.5 px-4">Fecha Emisión</th>
                  <th className="py-3.5 px-6 text-right">Descargar Diploma</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {certificates.map((cert) => (
                  <tr key={cert.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-4 px-6 font-mono text-xs font-bold text-indigo-700">
                      {cert.certificateCode}
                    </td>
                    <td className="py-4 px-4 font-bold text-slate-900">
                      {cert.studentName}
                    </td>
                    <td className="py-4 px-4 text-xs text-slate-700">
                      {cert.courseTitle}
                    </td>
                    <td className="py-4 px-4">
                      <span className="text-xs font-black text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        {cert.score} / 100
                      </span>
                    </td>
                    <td className="py-4 px-4 text-xs text-slate-500">
                      {cert.issueDate}
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="inline-flex items-center gap-1.5 justify-end">
                        <button
                          id={`btn-admin-view-diploma-${cert.id}`}
                          onClick={() => setAdminSelectedDiplomaCert(cert)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-lg shadow-sm transition-all cursor-pointer"
                          title="Previsualizar y editar campos del diploma"
                        >
                          <Award className="w-3.5 h-3.5" />
                          Ver / Editar
                        </button>
                        <button
                          onClick={() => generateCertificatePDF(cert)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-900 hover:bg-indigo-600 text-white text-xs font-bold rounded-lg shadow-sm transition-all cursor-pointer"
                          title="Descargar copia del diploma en PDF"
                        >
                          <Download className="w-3.5 h-3.5" />
                          PDF Oficial
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUBTAB 5: DIPLOMA DESIGN EDITOR */}
      {activeSubtab === 'admin-diploma-design' && (
        <DiplomaDesignEditor 
          onClose={() => onSubtabChange('admin-certs')}
        />
      )}

      {/* SUBTAB 6: EMAIL MARKETING & PROSPECTING */}
      {activeSubtab === 'admin-email-marketing' && (
        <AdminEmailCampaignManager
          companies={companies}
          users={users}
          courses={courses}
          onOpenQuoteForCompany={(comp) => {
            setQuoteTargetCompanyId(comp.id);
            onSubtabChange('admin-quotes');
          }}
          onNotifyToast={onNotifyToast}
        />
      )}

      {/* SUBTAB 7: COMMERCIAL QUOTATIONS & PROPOSALS */}
      {activeSubtab === 'admin-quotes' && (
        <AdminQuoteManager
          companies={companies}
          courses={courses}
          initialSelectedCompanyId={quoteTargetCompanyId}
          onNotifyToast={onNotifyToast}
        />
      )}

      {/* MODAL: DAR DE ALTA USUARIO */}
      {showAddUserModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center gap-2.5 pb-2 border-b border-slate-100">
              <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-600/20">
                <Plus className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Dar de Alta Nuevo Usuario Estudiante</h3>
                <p className="text-xs text-slate-500">
                  Ingresa los datos para registrar al colaborador y asignar su vigencia de acceso.
                </p>
              </div>
            </div>

            <form onSubmit={handleCreateUser} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nombre Completo del Estudiante:</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Sofía Andrade"
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Correo Electrónico Corporativo:</label>
                <input
                  type="email"
                  required
                  placeholder="sofia.andrade@empresa.com"
                  value={newUserEmail}
                  onChange={(e) => setNewUserEmail(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Departamento / Área:</label>
                <select
                  value={newUserDept}
                  onChange={(e) => setNewUserDept(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                >
                  <option value="Finanzas & Control de Gestión">Finanzas & Control de Gestión</option>
                  <option value="Tecnología & Cloud">Tecnología & Cloud</option>
                  <option value="Recursos Humanos & Talento">Recursos Humanos & Talento</option>
                  <option value="Ventas & Expansión B2B">Ventas & Expansión B2B</option>
                  <option value="Operaciones & Logística">Operaciones & Logística</option>
                  <option value="Mantenimiento">Mantenimiento</option>
                  <option value="Producción">Producción</option>
                  <option value="Ingeniería">Ingeniería</option>
                  <option value="Otro">Otro</option>
                </select>
              </div>

              {/* PERIODO DE TIEMPO DE ACCESO OTORGADO (1 mes, 3 meses, 6 meses, 1 año) */}
              <div className="pt-1">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <CalendarClock className="w-4 h-4 text-indigo-600" />
                    <span>Periodo de Tiempo de Acceso Otorgado: <span className="text-rose-500">*</span></span>
                  </label>
                  <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-full">
                    {formatAccessPeriodLabel(newUserAccessPeriod)}
                  </span>
                </div>
                
                <p className="text-[11px] text-slate-500 mb-2">
                  Selecciona la duración de la vigencia de acceso a capacitaciones, evaluaciones y diplomas:
                </p>

                {/* 4 Opciones: un mes, tres meses, seis meses o un año */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {ACCESS_PERIOD_OPTIONS.map((opt) => {
                    const isSelected = newUserAccessPeriod === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setNewUserAccessPeriod(opt.value)}
                        className={`p-2.5 rounded-xl border text-left transition-all relative flex flex-col justify-between ${
                          isSelected
                            ? 'border-indigo-600 bg-indigo-50/90 shadow-sm ring-2 ring-indigo-500/20'
                            : 'border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className={`text-xs font-black ${isSelected ? 'text-indigo-950' : 'text-slate-800'}`}>
                            {opt.label}
                          </span>
                          <span className={`w-2.5 h-2.5 rounded-full flex items-center justify-center ${
                            isSelected ? 'bg-indigo-600 ring-2 ring-indigo-300' : 'bg-slate-300'
                          }`} />
                        </div>
                        <span className={`text-[10px] mt-1 font-medium leading-tight ${isSelected ? 'text-indigo-700' : 'text-slate-500'}`}>
                          {opt.sublabel}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Banner de Previsualización de Vigencia Calculada */}
                <div className="mt-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2.5 text-[11px]">
                  <Calendar className="w-4 h-4 text-indigo-600 shrink-0" />
                  <div className="text-slate-600">
                    <span className="font-semibold text-slate-800">Vigencia calculada: </span>
                    <span>Desde hoy hasta el </span>
                    <strong className="text-indigo-700 font-bold">
                      {formatSpanishDate(formatDateToISO(calculateExpirationDate(new Date(), newUserAccessPeriod)))}
                    </strong>
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-800">
                    Contraseña que el Usuario Maestro Genera para el Estudiante: <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={generateNewPassword}
                    className="text-[11px] text-indigo-600 font-bold hover:underline cursor-pointer"
                  >
                    Generar otra clave
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    required
                    value={newUserPassword}
                    onChange={(e) => setNewUserPassword(e.target.value)}
                    placeholder="Clave de acceso para el estudiante"
                    className="flex-1 px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <p className="text-[10px] text-slate-500 mt-1">
                  El estudiante deberá ingresar obligatoriamente este correo y esta contraseña para acceder al portal de Estudiantes.
                </p>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddUserModal(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow-sm"
                >
                  Guardar & Dar de Alta
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: DAR DE ALTA EMPRESA CLIENTE */}
      {showAddCompanyModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-600/20">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Dar de Alta Nueva Empresa Cliente</h3>
                <p className="text-xs text-slate-500">
                  Crea una cuenta corporativa con acceso a un portal propio similar al de administración.
                </p>
              </div>
            </div>

            <form onSubmit={handleCreateCompany} className="mt-4 space-y-3.5">
              <div>
                <label className="text-xs font-semibold text-slate-700">Razón Social / Nombre de la Empresa: *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Inversiones Andinas S.A."
                  value={newCompName}
                  onChange={(e) => setNewCompName(e.target.value)}
                  className="mt-1 w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700">ID Tributario:</label>
                  <input
                    type="text"
                    placeholder="Ej: ID Tributario / Tax ID"
                    value={newCompLegalId}
                    onChange={(e) => setNewCompLegalId(e.target.value)}
                    className="mt-1 w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Contacto / Líder RRHH:</label>
                  <input
                    type="text"
                    placeholder="Ej: Patricia Valenzuela"
                    value={newCompContact}
                    onChange={(e) => setNewCompContact(e.target.value)}
                    className="mt-1 w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Correo Electrónico Corporativo de Acceso: *</label>
                <input
                  type="email"
                  required
                  placeholder="Ej: contacto@finanzasandinas.com"
                  value={newCompEmail}
                  onChange={(e) => setNewCompEmail(e.target.value)}
                  className="mt-1 w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* LOGO CORPORATIVO DE LA EMPRESA (JPEG, PNG, GIF, TIFF, BMP, SVG y WEBP) */}
              <div className="pt-2 space-y-2.5 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Image className="w-4 h-4 text-blue-600" />
                    <span>Logo Corporativo de la Empresa</span>
                    <span className="text-[11px] font-normal text-slate-400">(Opcional)</span>
                  </label>
                  {newCompLogoUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setNewCompLogoUrl('');
                        setNewCompLogoFileName('');
                        setNewCompLogoFileSize(null);
                        setNewCompLogoFormat('');
                        setNewCompLogoError(null);
                        if (newCompLogoInputRef.current) {
                          newCompLogoInputRef.current.value = '';
                        }
                      }}
                      className="text-[11px] text-rose-600 hover:text-rose-800 font-bold flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3 h-3" />
                      Quitar Logo
                    </button>
                  )}
                </div>

                {/* Etiquetas de formatos admitidos */}
                <div className="flex items-center gap-1 flex-wrap">
                  <span className="text-[10px] text-slate-500 font-semibold mr-0.5">Formatos admitidos:</span>
                  {SUPPORTED_LOGO_FORMATS.map(fmt => (
                    <span
                      key={fmt}
                      className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200/80 shadow-2xs"
                    >
                      {fmt}
                    </span>
                  ))}
                  <span className="text-[10px] text-slate-400 ml-1">(hasta 10 MB)</span>
                </div>

                {/* Alerta de Error de formato o tamaño */}
                {newCompLogoError && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[11px] flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="font-bold">Error en el archivo:</p>
                      <p>{newCompLogoError}</p>
                    </div>
                  </div>
                )}

                {/* Zona de Arrastrar y Soltar o Explorar */}
                {!newCompLogoUrl ? (
                  <div
                    onDragOver={(e) => { e.preventDefault(); setIsDraggingNewLogo(true); }}
                    onDragLeave={(e) => { e.preventDefault(); setIsDraggingNewLogo(false); }}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDraggingNewLogo(false);
                      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                        handleProcessLogoFile(
                          e.dataTransfer.files[0],
                          setNewCompLogoUrl,
                          setNewCompLogoFileName,
                          setNewCompLogoFileSize,
                          setNewCompLogoFormat,
                          setNewCompLogoError
                        );
                      }
                    }}
                    onClick={() => newCompLogoInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer transition-all duration-200 group ${
                      isDraggingNewLogo
                        ? 'border-blue-500 bg-blue-50 scale-[1.01] shadow-md ring-2 ring-blue-400/30'
                        : 'border-slate-300 hover:border-blue-400 bg-slate-50/70 hover:bg-blue-50/40'
                    }`}
                  >
                    <input
                      ref={newCompLogoInputRef}
                      type="file"
                      accept=".jpeg,.jpg,.png,.gif,.tiff,.tif,.bmp,.svg,.webp,image/jpeg,image/png,image/gif,image/tiff,image/bmp,image/svg+xml,image/webp"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          handleProcessLogoFile(
                            e.target.files[0],
                            setNewCompLogoUrl,
                            setNewCompLogoFileName,
                            setNewCompLogoFileSize,
                            setNewCompLogoFormat,
                            setNewCompLogoError
                          );
                        }
                      }}
                      className="hidden"
                    />
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shadow-xs group-hover:scale-110 transition-transform">
                        <Upload className="w-5 h-5" />
                      </div>
                      <p className="text-xs font-bold text-slate-800">
                        Subir logo de la empresa <span className="text-blue-600 underline">examinando tus archivos</span>
                      </p>
                      <p className="text-[11px] text-slate-500">
                        o arrastra y suelta tu archivo aquí (JPEG, PNG, GIF, TIFF, BMP, SVG o WEBP)
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 bg-gradient-to-br from-white to-slate-50 border border-slate-200 rounded-2xl shadow-xs space-y-2.5">
                    <div className="flex items-center gap-3">
                      {/* Contenedor de previsualización */}
                      <div className="w-16 h-16 rounded-xl border border-slate-200 bg-white flex items-center justify-center p-1.5 overflow-hidden shrink-0 shadow-xs">
                        <img
                          src={newCompLogoUrl}
                          alt="Vista previa logo empresa"
                          className="w-full h-full object-contain"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                            {newCompLogoFormat || 'IMAGEN'}
                          </span>
                          <span className="text-xs font-bold text-slate-900 truncate max-w-[200px]" title={newCompLogoFileName}>
                            {newCompLogoFileName || 'logo_cargado'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {newCompLogoFileSize ? formatImageFileSize(newCompLogoFileSize) : 'Imagen lista'} &bull; Se mostrará en el portal corporativo y directorio
                        </p>

                        <div className="flex items-center gap-2 mt-2">
                          <input
                            ref={newCompLogoInputRef}
                            type="file"
                            accept=".jpeg,.jpg,.png,.gif,.tiff,.tif,.bmp,.svg,.webp,image/jpeg,image/png,image/gif,image/tiff,image/bmp,image/svg+xml,image/webp"
                            onChange={(e) => {
                              if (e.target.files && e.target.files[0]) {
                                handleProcessLogoFile(
                                  e.target.files[0],
                                  setNewCompLogoUrl,
                                  setNewCompLogoFileName,
                                  setNewCompLogoFileSize,
                                  setNewCompLogoFormat,
                                  setNewCompLogoError
                                );
                              }
                            }}
                            className="hidden"
                          />
                          <button
                            type="button"
                            onClick={() => newCompLogoInputRef.current?.click()}
                            className="text-[11px] font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Upload className="w-3 h-3" />
                            Cambiar imagen
                          </button>
                          <span className="text-slate-300">&bull;</span>
                          <button
                            type="button"
                            onClick={() => {
                              setNewCompLogoUrl('');
                              setNewCompLogoFileName('');
                              setNewCompLogoFileSize(null);
                              setNewCompLogoFormat('');
                              setNewCompLogoError(null);
                              if (newCompLogoInputRef.current) {
                                newCompLogoInputRef.current.value = '';
                              }
                            }}
                            className="text-[11px] font-bold text-rose-600 hover:text-rose-800 flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-3 h-3" />
                            Quitar
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Previsualización en Directorio y Portal */}
                    <div className="pt-2 border-t border-slate-200/70 flex items-center justify-between text-[11px]">
                      <span className="text-slate-600 font-semibold flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5 text-blue-600" />
                        Vista en el Directorio:
                      </span>
                      <div className="flex items-center gap-2 bg-white px-2.5 py-1 rounded-xl border border-slate-200 shadow-2xs">
                        <div className="w-6 h-6 rounded-lg bg-blue-50 border border-blue-200 overflow-hidden flex items-center justify-center p-0.5">
                          <img src={newCompLogoUrl} alt="Logo" className="w-full h-full object-contain" />
                        </div>
                        <span className="font-bold text-slate-800 text-[11px] truncate max-w-[140px]">
                          {newCompName || 'Empresa Cliente'}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Alternativa: Enlace directo por URL */}
                <div className="pt-0.5">
                  <button
                    type="button"
                    onClick={() => setShowNewLogoUrlInput(!showNewLogoUrlInput)}
                    className="text-[11px] text-slate-500 hover:text-blue-600 flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Link2 className="w-3 h-3" />
                    <span>{showNewLogoUrlInput ? 'Ocultar entrada por URL' : '¿Prefieres ingresar un enlace web directo de la imagen?'}</span>
                  </button>
                  {showNewLogoUrlInput && (
                    <div className="mt-1.5 flex gap-2">
                      <input
                        type="url"
                        placeholder="https://ejemplo.com/assets/logo.png"
                        value={newCompLogoUrl.startsWith('data:') ? '' : newCompLogoUrl}
                        onChange={(e) => {
                          const val = e.target.value;
                          setNewCompLogoUrl(val);
                          setNewCompLogoFileName(val ? 'enlace_web' : '');
                          setNewCompLogoFormat('URL');
                          setNewCompLogoError(null);
                        }}
                        className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* PERIODO DE TIEMPO DE ACCESO OTORGADO (1 mes, 3 meses, 6 meses, 1 año) */}
              <div className="pt-1">
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <CalendarClock className="w-4 h-4 text-indigo-600" />
                    <span>Periodo de Tiempo de Acceso Otorgado: <span className="text-rose-500">*</span></span>
                  </label>
                  <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-full">
                    {formatAccessPeriodLabel(newCompAccessPeriod)}
                  </span>
                </div>
                
                <p className="text-[11px] text-slate-500 mb-2">
                  Selecciona la duración de la vigencia de acceso a capacitaciones, evaluaciones y diplomas:
                </p>

                {/* 4 Opciones: un mes, tres meses, seis meses o un año */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {ACCESS_PERIOD_OPTIONS.map((opt) => {
                    const isSelected = newCompAccessPeriod === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setNewCompAccessPeriod(opt.value)}
                        className={`p-2.5 rounded-xl border text-left transition-all relative flex flex-col justify-between cursor-pointer ${
                          isSelected
                            ? 'border-indigo-600 bg-indigo-50/90 shadow-sm ring-2 ring-indigo-500/20'
                            : 'border-slate-200 bg-slate-50 hover:bg-slate-100 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className={`text-xs font-black ${isSelected ? 'text-indigo-950' : 'text-slate-800'}`}>
                            {opt.label}
                          </span>
                          <span className={`w-2.5 h-2.5 rounded-full flex items-center justify-center ${
                            isSelected ? 'bg-indigo-600 ring-2 ring-indigo-300' : 'bg-slate-300'
                          }`} />
                        </div>
                        <span className={`text-[10px] mt-1 font-medium leading-tight ${isSelected ? 'text-indigo-700' : 'text-slate-500'}`}>
                          {opt.sublabel}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Banner de Previsualización de Vigencia Calculada */}
                <div className="mt-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2.5 text-[11px]">
                  <Calendar className="w-4 h-4 text-indigo-600 shrink-0" />
                  <div className="text-slate-600">
                    <span className="font-semibold text-slate-800">Vigencia calculada: </span>
                    <span>Desde hoy hasta el </span>
                    <strong className="text-indigo-700 font-bold">
                      {formatSpanishDate(formatDateToISO(calculateExpirationDate(new Date(), newCompAccessPeriod)))}
                    </strong>
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-800">
                    Contraseña que el Usuario Maestro Genera para la Empresa: *
                  </label>
                  <button
                    type="button"
                    onClick={generateNewCompanyPassword}
                    className="text-[11px] text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <KeyRound className="w-3 h-3" />
                    Regenerar Clave
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={newCompPassword}
                  onChange={(e) => setNewCompPassword(e.target.value)}
                  className="w-full p-2.5 bg-blue-50/60 border border-blue-200 rounded-xl text-xs font-mono font-bold text-blue-900 outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  La empresa utilizará este correo corporativo y esta clave para ingresar a su portal corporativo.
                </p>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Cupo Máximo de Colaboradores Estudiantes:</label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={newCompMaxUsers}
                  onChange={(e) => setNewCompMaxUsers(Number(e.target.value) || 25)}
                  className="mt-1 w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Acceso Automático a Todas las Capacitaciones */}
              <div className="p-3.5 bg-blue-50/80 rounded-2xl border border-blue-200 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center shadow-xs">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-black text-blue-950">
                      Acceso Automático a Todo el Catálogo
                    </span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Acceso Total Automático
                  </span>
                </div>
                <p className="text-[11px] text-blue-900 leading-relaxed">
                  Esta empresa tendrá <strong>acceso automático garantizado</strong> a todas las capacitaciones actuales (<strong>{courses.length} programas</strong>) y a <strong>todas las nuevas capacitaciones</strong> que el Usuario Maestro suba a la plataforma en el futuro.
                </p>
                <div className="flex items-center gap-1.5 text-[10px] text-blue-700 font-semibold pt-1 border-t border-blue-200/60">
                  <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
                  <span>Sin restricciones de contenido &bull; Habilitación automática e inmediata</span>
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddCompanyModal(false);
                    resetNewCompanyForm();
                  }}
                  className="px-4 py-2 border border-slate-200 text-slate-600 text-xs font-semibold rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-blue-600/20 cursor-pointer"
                >
                  Dar de Alta Empresa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDITAR EMPRESA CLIENTE & ACTUALIZAR LOGO */}
      {editingCompany && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-600/20">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Editar Empresa Cliente</h3>
                  <p className="text-xs text-slate-500">
                    Modifica los datos generales y actualiza el logotipo oficial corporativo.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingCompany(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 cursor-pointer transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEditCompany} className="mt-4 space-y-3.5">
              <div>
                <label className="text-xs font-semibold text-slate-700">Razón Social / Nombre de la Empresa: *</label>
                <input
                  type="text"
                  required
                  value={editCompName}
                  onChange={(e) => setEditCompName(e.target.value)}
                  className="mt-1 w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-700">ID Tributario:</label>
                  <input
                    type="text"
                    value={editCompLegalId}
                    onChange={(e) => setEditCompLegalId(e.target.value)}
                    className="mt-1 w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700">Contacto / Líder RRHH:</label>
                  <input
                    type="text"
                    value={editCompContact}
                    onChange={(e) => setEditCompContact(e.target.value)}
                    className="mt-1 w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Correo Electrónico Corporativo de Acceso: *</label>
                <input
                  type="email"
                  required
                  value={editCompEmail}
                  onChange={(e) => setEditCompEmail(e.target.value)}
                  className="mt-1 w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* LOGO CORPORATIVO DE LA EMPRESA (JPEG, PNG, GIF, TIFF, BMP, SVG y WEBP) */}
              <div className="pt-2 space-y-2.5 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Image className="w-4 h-4 text-blue-600" />
                    <span>Logo Corporativo de la Empresa</span>
                    <span className="text-[11px] font-normal text-slate-400">(Opcional)</span>
                  </label>
                  {editCompLogoUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditCompLogoUrl('');
                        setEditCompLogoFileName('');
                        setEditCompLogoFileSize(null);
                        setEditCompLogoFormat('');
                        setEditCompLogoError(null);
                        if (editCompLogoInputRef.current) {
                          editCompLogoInputRef.current.value = '';
                        }
                      }}
                      className="text-[11px] text-rose-600 hover:text-rose-800 font-bold flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3 h-3" />
                      Quitar Logo
                    </button>
                  )}
                </div>

                {/* Etiquetas de formatos admitidos */}
                <div className="flex items-center gap-1 flex-wrap">
                  <span className="text-[10px] text-slate-500 font-semibold mr-0.5">Formatos admitidos:</span>
                  {SUPPORTED_LOGO_FORMATS.map(fmt => (
                    <span
                      key={fmt}
                      className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200/80 shadow-2xs"
                    >
                      {fmt}
                    </span>
                  ))}
                  <span className="text-[10px] text-slate-400 ml-1">(hasta 10 MB)</span>
                </div>

                {/* Alerta de Error */}
                {editCompLogoError && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[11px] flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="font-bold">Error en el archivo:</p>
                      <p>{editCompLogoError}</p>
                    </div>
                  </div>
                )}

                {/* Dropzone o Vista Previa */}
                {!editCompLogoUrl ? (
                  <div
                    onDragOver={(e) => { e.preventDefault(); setIsDraggingEditLogo(true); }}
                    onDragLeave={(e) => { e.preventDefault(); setIsDraggingEditLogo(false); }}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDraggingEditLogo(false);
                      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                        handleProcessLogoFile(
                          e.dataTransfer.files[0],
                          setEditCompLogoUrl,
                          setEditCompLogoFileName,
                          setEditCompLogoFileSize,
                          setEditCompLogoFormat,
                          setEditCompLogoError
                        );
                      }
                    }}
                    onClick={() => editCompLogoInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-2xl p-4 text-center cursor-pointer transition-all duration-200 group ${
                      isDraggingEditLogo
                        ? 'border-blue-500 bg-blue-50 scale-[1.01] shadow-md ring-2 ring-blue-400/30'
                        : 'border-slate-300 hover:border-blue-400 bg-slate-50/70 hover:bg-blue-50/40'
                    }`}
                  >
                    <input
                      ref={editCompLogoInputRef}
                      type="file"
                      accept=".jpeg,.jpg,.png,.gif,.tiff,.tif,.bmp,.svg,.webp,image/jpeg,image/png,image/gif,image/tiff,image/bmp,image/svg+xml,image/webp"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          handleProcessLogoFile(
                            e.target.files[0],
                            setEditCompLogoUrl,
                            setEditCompLogoFileName,
                            setEditCompLogoFileSize,
                            setEditCompLogoFormat,
                            setEditCompLogoError
                          );
                        }
                      }}
                      className="hidden"
                    />
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shadow-xs group-hover:scale-110 transition-transform">
                        <Upload className="w-5 h-5" />
                      </div>
                      <p className="text-xs font-bold text-slate-800">
                        Subir nuevo logo de la empresa <span className="text-blue-600 underline">examinando archivos</span>
                      </p>
                      <p className="text-[11px] text-slate-500">
                        o arrastra y suelta tu archivo aquí (JPEG, PNG, GIF, TIFF, BMP, SVG o WEBP)
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 bg-gradient-to-br from-white to-slate-50 border border-slate-200 rounded-2xl shadow-xs space-y-2.5">
                    <div className="flex items-center gap-3">
                      <div className="w-16 h-16 rounded-xl border border-slate-200 bg-white flex items-center justify-center p-1.5 overflow-hidden shrink-0 shadow-xs">
                        <img
                          src={editCompLogoUrl}
                          alt="Vista previa logo empresa"
                          className="w-full h-full object-contain"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                            {editCompLogoFormat || 'IMAGEN'}
                          </span>
                          <span className="text-xs font-bold text-slate-900 truncate max-w-[200px]" title={editCompLogoFileName}>
                            {editCompLogoFileName || 'logo_cargado'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {editCompLogoFileSize ? formatImageFileSize(editCompLogoFileSize) : 'Imagen asignada'} &bull; Se actualizará en el portal y directorio
                        </p>

                        <div className="flex items-center gap-2 mt-2">
                          <input
                            ref={editCompLogoInputRef}
                            type="file"
                            accept=".jpeg,.jpg,.png,.gif,.tiff,.tif,.bmp,.svg,.webp,image/jpeg,image/png,image/gif,image/tiff,image/bmp,image/svg+xml,image/webp"
                            onChange={(e) => {
                              if (e.target.files && e.target.files[0]) {
                                handleProcessLogoFile(
                                  e.target.files[0],
                                  setEditCompLogoUrl,
                                  setEditCompLogoFileName,
                                  setEditCompLogoFileSize,
                                  setEditCompLogoFormat,
                                  setEditCompLogoError
                                );
                              }
                            }}
                            className="hidden"
                          />
                          <button
                            type="button"
                            onClick={() => editCompLogoInputRef.current?.click()}
                            className="text-[11px] font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Upload className="w-3 h-3" />
                            Cambiar imagen
                          </button>
                          <span className="text-slate-300">&bull;</span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditCompLogoUrl('');
                              setEditCompLogoFileName('');
                              setEditCompLogoFileSize(null);
                              setEditCompLogoFormat('');
                              setEditCompLogoError(null);
                              if (editCompLogoInputRef.current) {
                                editCompLogoInputRef.current.value = '';
                              }
                            }}
                            className="text-[11px] font-bold text-rose-600 hover:text-rose-800 flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-3 h-3" />
                            Quitar
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200/70 flex items-center justify-between text-[11px]">
                      <span className="text-slate-600 font-semibold flex items-center gap-1">
                        <Eye className="w-3.5 h-3.5 text-blue-600" />
                        Vista en el Directorio:
                      </span>
                      <div className="flex items-center gap-2 bg-white px-2.5 py-1 rounded-xl border border-slate-200 shadow-2xs">
                        <div className="w-6 h-6 rounded-lg bg-blue-50 border border-blue-200 overflow-hidden flex items-center justify-center p-0.5">
                          <img src={editCompLogoUrl} alt="Logo" className="w-full h-full object-contain" />
                        </div>
                        <span className="font-bold text-slate-800 text-[11px] truncate max-w-[140px]">
                          {editCompName || 'Empresa Cliente'}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                <div className="pt-0.5">
                  <button
                    type="button"
                    onClick={() => setShowEditLogoUrlInput(!showEditLogoUrlInput)}
                    className="text-[11px] text-slate-500 hover:text-blue-600 flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Link2 className="w-3 h-3" />
                    <span>{showEditLogoUrlInput ? 'Ocultar entrada por URL' : '¿Prefieres ingresar un enlace web directo de la imagen?'}</span>
                  </button>
                  {showEditLogoUrlInput && (
                    <div className="mt-1.5 flex gap-2">
                      <input
                        type="url"
                        placeholder="https://ejemplo.com/assets/logo.png"
                        value={editCompLogoUrl.startsWith('data:') ? '' : editCompLogoUrl}
                        onChange={(e) => {
                          const val = e.target.value;
                          setEditCompLogoUrl(val);
                          setEditCompLogoFileName(val ? 'enlace_web' : '');
                          setEditCompLogoFormat('URL');
                          setEditCompLogoError(null);
                        }}
                        className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Contraseña de Acceso:</label>
                <input
                  type="text"
                  value={editCompPassword}
                  onChange={(e) => setEditCompPassword(e.target.value)}
                  className="mt-1 w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700">Cupo Máximo de Colaboradores:</label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={editCompMaxUsers}
                  onChange={(e) => setEditCompMaxUsers(Number(e.target.value) || 25)}
                  className="mt-1 w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingCompany(null)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 text-xs font-semibold rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-blue-600/20 cursor-pointer"
                >
                  Guardar Cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: GESTIONAR CAPACITACIONES DE EMPRESA */}
      {managingCompanyCourses && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-600/20">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Capacitaciones Permitidas: {managingCompanyCourses.name}
                </h3>
                <p className="text-xs text-slate-500">
                  Selecciona los cursos del catálogo que esta empresa puede asignar a sus colaboradores.
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2 max-h-72 overflow-y-auto p-1">
              {courses.filter(c => c.isPublished).map((course) => {
                const isSelected = companySelectedCourseIds.includes(course.id);
                return (
                  <div
                    key={course.id}
                    onClick={() => {
                      if (isSelected) {
                        setCompanySelectedCourseIds(prev => prev.filter(id => id !== course.id));
                      } else {
                        setCompanySelectedCourseIds(prev => [...prev, course.id]);
                      }
                    }}
                    className={`p-3 rounded-xl border flex items-center gap-3 cursor-pointer transition-all ${
                      isSelected
                        ? 'border-blue-500 bg-blue-50/60'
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
                      <p className="text-xs font-bold text-slate-900 truncate">{course.title}</p>
                      <p className="text-[11px] text-slate-500">{course.category} • {course.durationHours} horas</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end gap-2.5 pt-4 mt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setManagingCompanyCourses(null)}
                className="px-4 py-2 border border-slate-200 text-slate-600 text-xs font-semibold rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSaveCompanyCourses}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-blue-600/20 cursor-pointer"
              >
                Guardar Habilitaciones ({companySelectedCourseIds.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CREAR DEMOSTRACIÓN PARA CLIENTES DE EMPRESAS (4 DÍAS - 3 CURSOS) */}
      {showCreateDemoModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 text-slate-950 flex items-center justify-center shadow-md shadow-amber-500/20 shrink-0 font-black">
                <Sparkles className="w-5 h-5 text-slate-950" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-black text-slate-900">
                    Crear Demostración para Clientes de Empresas
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-900 border border-amber-300">
                    Prueba Piloto
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Acceso temporal de <strong>4 días</strong> con límite estricto de hasta <strong>3 capacitaciones</strong> del catálogo.
                </p>
              </div>
            </div>

            {originatingDemoRequest && (
              <div className="p-3.5 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-300 rounded-xl flex items-start gap-2.5">
                <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs">
                  <div className="font-black text-amber-950 flex items-center gap-1.5">
                    <span>Dando de alta desde Solicitud Corporativa</span>
                    <span className="px-1.5 py-0.2 rounded text-[10px] bg-amber-200 text-amber-900 font-bold">1-Click</span>
                  </div>
                  <p className="text-amber-900 mt-0.5 leading-relaxed">
                    Solicitud: <strong className="text-slate-900">"{originatingDemoRequest.topic}"</strong> de <strong>{originatingDemoRequest.companyName}</strong>.
                    Al confirmar, se activará la demostración por 4 días y la solicitud se marcará automáticamente como <strong className="text-emerald-700">Aprobada</strong>.
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={handleCreateDemoSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  Nombre de la Empresa Prospecto / Cliente: <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Corporación Minera del Norte (Demo)"
                  value={demoCompName}
                  onChange={(e) => setDemoCompName(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:ring-2 focus:ring-amber-500 font-semibold"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-800 block mb-1">
                    Contacto / Líder de RRHH: <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Lic. Fernando Morales"
                    value={demoCompContact}
                    onChange={(e) => setDemoCompContact(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-800 block mb-1">
                    ID Tributario / RTN (Opcional):
                  </label>
                  <input
                    type="text"
                    placeholder="Ej. RTN / Tax ID"
                    value={demoCompLegalId}
                    onChange={(e) => setDemoCompLegalId(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  Correo Electrónico Corporativo de Acceso: <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  placeholder="demo.rrhh@empresa.com"
                  value={demoCompEmail}
                  onChange={(e) => setDemoCompEmail(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:ring-2 focus:ring-amber-500 font-mono"
                />
              </div>

              {/* Password auto-generated */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-800">
                    Contraseña Generada para la Demostración: <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={generateNewDemoPassword}
                    className="text-[11px] text-amber-700 hover:text-amber-900 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <KeyRound className="w-3 h-3" />
                    Regenerar Clave
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={demoCompPassword}
                  onChange={(e) => setDemoCompPassword(e.target.value)}
                  className="w-full p-2.5 bg-amber-50/70 border border-amber-300 rounded-xl text-xs font-mono font-black text-amber-950 outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              {/* FIXED 4-DAY PERIOD DISPLAY */}
              <div className="p-3.5 rounded-2xl bg-gradient-to-br from-amber-50 to-amber-100/60 border border-amber-300 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center font-black">
                      <Clock className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-black text-amber-950 uppercase tracking-wide">
                      Periodo de Acceso: 4 Días Exactos
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-200 text-amber-950 border border-amber-400">
                    4 Días (96 Horas)
                  </span>
                </div>
                <p className="text-[11px] text-amber-900">
                  Vigencia de la prueba piloto: Desde hoy hasta el{' '}
                  <strong className="underline decoration-amber-600">
                    {formatSpanishDate(formatDateToISO(calculateExpirationDate(new Date(), '4_DAYS_DEMO')))}
                  </strong>.
                </p>
                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-amber-200/80 text-[11px]">
                  <div>
                    <span className="text-slate-600 block">Cupo Colaboradores Demo:</span>
                    <select
                      value={demoMaxUsers}
                      onChange={(e) => setDemoMaxUsers(Number(e.target.value))}
                      className="mt-0.5 w-full bg-white border border-amber-300 rounded-lg p-1.5 text-xs font-bold text-slate-800"
                    >
                      <option value={5}>5 colaboradores</option>
                      <option value={10}>10 colaboradores (Recomendado)</option>
                      <option value={15}>15 colaboradores</option>
                      <option value={20}>20 colaboradores</option>
                    </select>
                  </div>
                  <div>
                    <span className="text-slate-600 block">Límite de Capacitaciones:</span>
                    <span className="mt-0.5 block font-black text-amber-950 text-xs p-1.5 bg-white/80 rounded-lg border border-amber-300">
                      Exactamente 3 Cursos
                    </span>
                  </div>
                </div>
              </div>

              {/* SELECCIÓN DE HASTA 3 CAPACITACIONES */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4 text-amber-600" />
                    <span>Seleccionar 3 Capacitaciones para la Demostración:</span>
                  </label>
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-black border ${
                    demoSelectedCourseIds.length === 3
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                      : 'bg-amber-100 text-amber-800 border-amber-300'
                  }`}>
                    {demoSelectedCourseIds.length} / 3 Seleccionadas
                  </span>
                </div>

                {demoSelectedCourseIds.length === 3 && (
                  <p className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Has seleccionado las 3 capacitaciones permitidas para la demostración. Desmarca una si deseas cambiarla.</span>
                  </p>
                )}

                <div className="space-y-2 max-h-56 overflow-y-auto p-1 border border-slate-200 rounded-xl bg-slate-50">
                  {courses.filter(c => c.isPublished).map((course) => {
                    const isSelected = demoSelectedCourseIds.includes(course.id);
                    const isLimitReached = demoSelectedCourseIds.length >= 3 && !isSelected;

                    return (
                      <div
                        key={course.id}
                        onClick={() => {
                          if (isSelected) {
                            setDemoSelectedCourseIds(prev => prev.filter(id => id !== course.id));
                          } else {
                            if (demoSelectedCourseIds.length < 3) {
                              setDemoSelectedCourseIds(prev => [...prev, course.id]);
                            }
                          }
                        }}
                        className={`p-2.5 rounded-xl border flex items-center gap-2.5 transition-all ${
                          isSelected
                            ? 'border-amber-500 bg-amber-50 shadow-xs'
                            : isLimitReached
                            ? 'opacity-45 bg-white border-slate-200 cursor-not-allowed'
                            : 'bg-white border-slate-200 hover:border-amber-300 hover:bg-slate-50 cursor-pointer'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          disabled={isLimitReached}
                          onChange={() => {}}
                          className="rounded text-amber-600 focus:ring-amber-500 cursor-pointer"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {course.title}
                          </p>
                          <p className="text-[10px] text-slate-500">
                            {course.category} &bull; {course.durationHours} horas &bull; Relator: {course.instructorName}
                          </p>
                        </div>
                        {isSelected && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500 text-slate-950 shrink-0">
                            Incluido
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateDemoModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 text-xs font-semibold rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={demoSelectedCourseIds.length === 0 || demoSelectedCourseIds.length > 3}
                  className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 text-xs font-black rounded-xl shadow-md shadow-amber-500/20 transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Crear Demostración (4 Días - 3 Cursos)</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: DEMO CREADA CON ÉXITO Y ACCESOS LISTOS PARA COMPARTIR */}
      {createdDemoSuccessModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-amber-300 space-y-4">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 border border-amber-300 text-amber-700 flex items-center justify-center mx-auto shadow-sm">
                <Sparkles className="w-6 h-6 text-amber-600 animate-bounce" />
              </div>
              <h3 className="text-lg font-black text-slate-900">
                ¡Demostración Corporativa Creada con Éxito!
              </h3>
              <p className="text-xs text-slate-600">
                Se habilitó la cuenta de prueba para <strong>{createdDemoSuccessModal.name}</strong> con 4 días de vigencia y 3 capacitaciones.
              </p>
            </div>

            {/* Credential Summary Box */}
            <div className="bg-slate-900 text-slate-100 rounded-2xl p-4 space-y-2.5 font-mono text-xs border border-slate-800">
              <div className="flex items-center justify-between text-amber-400 font-bold border-b border-slate-800 pb-2">
                <span>DATOS DE ACCESO DEMO (4 DÍAS)</span>
                <span className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full border border-amber-400/30">
                  Activa
                </span>
              </div>
              <div className="space-y-1 text-[11.5px]">
                <p><span className="text-slate-400">Empresa:</span> <strong className="text-white">{createdDemoSuccessModal.name}</strong></p>
                <p><span className="text-slate-400">Contacto:</span> {createdDemoSuccessModal.contactName}</p>
                <p><span className="text-slate-400">Portal:</span> <span className="text-blue-400 underline">{typeof window !== 'undefined' ? window.location.origin : ''}/#company-login</span></p>
                <p><span className="text-slate-400">Correo:</span> <strong className="text-emerald-400">{createdDemoSuccessModal.email}</strong></p>
                <p><span className="text-slate-400">Contraseña:</span> <strong className="text-amber-300">{createdDemoSuccessModal.temporaryPassword}</strong></p>
                <p><span className="text-slate-400">Vigencia:</span> 4 Días (Vence el {formatSpanishDate(createdDemoSuccessModal.accessExpiresAt)})</p>
                <p><span className="text-slate-400">Cursos Habilitados (3):</span></p>
                <ul className="pl-4 list-disc text-slate-300 text-[11px] space-y-0.5">
                  {createdDemoSuccessModal.assignedCourseIds.map(id => {
                    const c = courses.find(item => item.id === id);
                    return <li key={id}>{c?.title || id}</li>;
                  })}
                </ul>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-2 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const shareText = getDemoShareText(createdDemoSuccessModal);
                    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`, '_blank');
                  }}
                  className="w-full py-2.5 px-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Enviar por WhatsApp</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const shareText = getDemoShareText(createdDemoSuccessModal);
                    navigator.clipboard.writeText(shareText);
                    setDemoCopiedNotice(true);
                    setTimeout(() => setDemoCopiedNotice(false), 2500);
                  }}
                  className="w-full py-2.5 px-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {demoCopiedNotice ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span>¡Copiado al Portapapeles!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copiar Credenciales</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                {onImpersonateCompany && (
                  <button
                    type="button"
                    onClick={() => {
                      const comp = createdDemoSuccessModal;
                      setCreatedDemoSuccessModal(null);
                      onImpersonateCompany(comp);
                    }}
                    className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Probar Portal Demo Inmediatamente</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setCreatedDemoSuccessModal(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition-colors cursor-pointer ml-auto"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CONVERTIR DEMO A EMPRESA CLIENTE REGULAR */}
      {upgradingDemoCompany && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-emerald-300 space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-black shrink-0">
                <ArrowUpRight className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Convertir a Empresa Cliente Regular
                </h3>
                <p className="text-xs text-slate-500">
                  {upgradingDemoCompany.name}
                </p>
              </div>
            </div>

            <div className="space-y-3.5 text-xs">
              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-900 space-y-1">
                <p className="font-bold flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Desbloqueo de Todo el Catálogo</span>
                </p>
                <p className="text-[11px] text-emerald-800">
                  La empresa pasará de 3 capacitaciones de demo a tener habilitado <strong>el catálogo corporativo completo ({courses.length} capacitaciones)</strong> y nuevos lanzamientos.
                </p>
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">
                  Selecciona la Duración de la Membresía Contratada:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {ACCESS_PERIOD_OPTIONS.filter(o => o.value !== '4_DAYS_DEMO').map(opt => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setUpgradeAccessPeriod(opt.value)}
                      className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                        upgradeAccessPeriod === opt.value
                          ? 'border-emerald-600 bg-emerald-50/80 shadow-xs ring-1 ring-emerald-500'
                          : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                      }`}
                    >
                      <p className="font-black text-slate-900">{opt.label}</p>
                      <p className="text-[10px] text-slate-500">{opt.sublabel}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">
                  Cupo Máximo de Colaboradores:
                </label>
                <input
                  type="number"
                  min={5}
                  max={500}
                  value={upgradeMaxCollaborators}
                  onChange={(e) => setUpgradeMaxCollaborators(Number(e.target.value) || 30)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  Nueva vigencia: Desde hoy hasta el{' '}
                  <strong className="text-slate-900">
                    {formatSpanishDate(formatDateToISO(calculateExpirationDate(new Date(), upgradeAccessPeriod)))}
                  </strong>
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setUpgradingDemoCompany(null)}
                className="px-4 py-2 border border-slate-200 text-slate-600 text-xs font-semibold rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmUpgradeDemo}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-600/20 transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Confirmar Conversión</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: MODIFICAR / EXTENDER PERIODO DE ACCESO */}
      {editingAccessUser && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-fadeIn">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600">
                <CalendarClock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Modificar Periodo de Acceso</h3>
                <p className="text-xs text-slate-500">{editingAccessUser.name} &bull; {editingAccessUser.email}</p>
              </div>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Selecciona el nuevo periodo de tiempo:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {ACCESS_PERIOD_OPTIONS.map((opt) => {
                    const isSelected = editingAccessPeriod === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setEditingAccessPeriod(opt.value)}
                        className={`p-2.5 rounded-xl border text-left transition-all ${
                          isSelected
                            ? 'border-indigo-600 bg-indigo-50/90 shadow-sm ring-2 ring-indigo-500/20'
                            : 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className={`text-xs font-black ${isSelected ? 'text-indigo-950' : 'text-slate-800'}`}>
                            {opt.label}
                          </span>
                          <span className={`w-2 h-2 rounded-full ${isSelected ? 'bg-indigo-600' : 'bg-slate-300'}`} />
                        </div>
                        <p className={`text-[10px] mt-1 ${isSelected ? 'text-indigo-700 font-medium' : 'text-slate-500'}`}>
                          {opt.sublabel}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 space-y-1">
                <p className="font-semibold text-slate-800 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                  Nueva fecha de vencimiento:
                </p>
                <p className="text-indigo-700 font-bold pl-5 text-sm">
                  {formatSpanishDate(formatDateToISO(
  calculateExpirationDate(
    (() => {
      const now = new Date();

      const currentExpiry = editingAccessUser.accessExpiresAt
        ? new Date(editingAccessUser.accessExpiresAt + 'T00:00:00')
        : null;

      return currentExpiry &&
        !isNaN(currentExpiry.getTime()) &&
        currentExpiry > now
          ? currentExpiry
          : now;
    })(),
    editingAccessPeriod
  )
))}
                </p>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingAccessUser(null)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onUpdateUser && editingAccessUser) {
                      const now = new Date();

const currentExpiry = editingAccessUser.accessExpiresAt
  ? new Date(editingAccessUser.accessExpiresAt + 'T00:00:00')
  : null;

const renewalStart =
  currentExpiry &&
  !isNaN(currentExpiry.getTime()) &&
  currentExpiry > now
    ? currentExpiry
    : now;

const newExpiry = calculateExpirationDate(
  renewalStart,
  editingAccessPeriod
);
                      const updatedUser: User = {
                        ...editingAccessUser,
                        accessDuration: editingAccessPeriod,
                        accessExpiresAt: formatDateToISO(newExpiry),
                      };
                      onUpdateUser(updatedUser);
                      setEditingAccessUser(null);
                    }
                  }}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow-sm"
                >
                  Actualizar Periodo
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CREAR CAPACITACIÓN */}
      {showAddCourseModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto">
            <h3 className="text-lg font-bold text-slate-900">Crear Nueva Capacitación</h3>
            <p className="text-xs text-slate-500 mt-1">
              Configura el plan de estudios, video de clase y enlace de evaluación de Google Forms.
            </p>

            <form onSubmit={handleCreateCourse} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Título de la Capacitación:</label>
                <input
                  type="text"
                  required
                  placeholder="Ej. Inteligencia Artificial Aplicada a la Productividad Empresarial"
                  value={newCourseTitle}
                  onChange={(e) => setNewCourseTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Área / Categoría:</label>
                  <select
                    value={newCourseCategory}
                    onChange={(e: any) => setNewCourseCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                  >
                    <option value="Liderazgo">Liderazgo</option>
                    <option value="Tecnología">Tecnología</option>
                    <option value="Cumplimiento">Cumplimiento</option>
                    <option value="Habilidades Blandas">Habilidades Blandas</option>
                    <option value="Operaciones">Operaciones</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Horas Lectivas:</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={newCourseHours}
                    onChange={(e) => setNewCourseHours(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Instructor / Especialista Titular:</label>
                <input
                  type="text"
                  placeholder="Ej. Ing. Daniel Salazar, Ph.D."
                  value={newCourseInstructor}
                  onChange={(e) => setNewCourseInstructor(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Descripción Ejecutiva:</label>
                <textarea
                  rows={2}
                  placeholder="Objetivos de aprendizaje y alcance corporativo..."
                  value={newCourseDesc}
                  onChange={(e) => setNewCourseDesc(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Módulos y Lecciones Multimedia (Soporta Múltiples Lecciones y Carga de Videos MP4) */}
              <div className="p-4 sm:p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-200">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-indigo-950 uppercase tracking-wider flex items-center gap-1.5">
                        <Video className="w-4 h-4 text-indigo-600" />
                        Plan de Lecciones y Clases Multimedia
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-100 text-indigo-800 border border-indigo-200">
                        {newCourseLessons.length} {newCourseLessons.length === 1 ? 'lección' : 'lecciones'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Agrega tantas lecciones como requiera el curso con videos MP4 locales o enlaces web.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddNewCourseLesson}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Agregar Lección</span>
                  </button>
                </div>

                {/* List of registered lessons */}
                <div className="space-y-3.5">
                  {newCourseLessons.map((lesson, idx) => (
                    <div
                      key={lesson.id}
                      className="p-4 bg-white rounded-xl border border-slate-200 shadow-xs space-y-3 relative group"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-1">
                          <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white text-xs font-black flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <span className="text-xs font-bold text-slate-800">
                            Módulo #{idx + 1}
                          </span>
                        </div>

                        {newCourseLessons.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveNewCourseLesson(lesson.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Eliminar esta lección"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Título de la Lección #{idx + 1}: <span className="text-rose-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={lesson.title}
                            onChange={(e) => handleUpdateNewCourseLessonField(lesson.id, 'title', e.target.value)}
                            placeholder={`Ej. Módulo ${idx + 1}: Fundamentos y Metodología Práctica`}
                            className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Duración (minutos):
                          </label>
                          <input
                            type="number"
                            min="1"
                            max="300"
                            value={lesson.durationMinutes}
                            onChange={(e) => handleUpdateNewCourseLessonField(lesson.id, 'durationMinutes', Number(e.target.value) || 10)}
                            className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          />
                        </div>
                      </div>

                      {/* Video Uploader for this specific lesson */}
                      <Mp4VideoUploader
                        videoUrl={lesson.videoUrl}
                        onVideoChange={(url) => handleUpdateNewCourseLessonField(lesson.id, 'videoUrl', url)}
                        label={`Video de la Lección #${idx + 1} (Subir MP4 o Enlace Web)`}
                        subtitle="Sube tu archivo .mp4 o introduce una URL embed."
                      />
                    </div>
                  ))}
                </div>

                {/* Bottom Add More Lessons Action Button */}
                <button
                  type="button"
                  onClick={handleAddNewCourseLesson}
                  className="w-full py-3 px-4 rounded-xl border-2 border-dashed border-indigo-300 hover:border-indigo-500 bg-indigo-50/40 hover:bg-indigo-50 text-indigo-700 font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs"
                >
                  <Plus className="w-4 h-4 text-indigo-600" />
                  <span>+ Agregar Otra Lección a esta Capacitación</span>
                </button>
              </div>

              {/* Google Form Evaluation Link */}
              <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-200/80 space-y-2">
                <span className="text-xs font-bold text-amber-900 block">Evaluación de Conocimiento (Google Forms):</span>
                <div>
                  <label className="block text-[11px] text-slate-600 mb-1">URL de Formulario Externo (Google Forms):</label>
                  <input
                    type="url"
                    value={newCourseFormUrl}
                    onChange={(e) => setNewCourseFormUrl(e.target.value)}
                    className="w-full px-3 py-1.5 border border-amber-300 rounded-lg text-xs font-mono"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <label className="text-[11px] text-slate-600">Puntaje mínimo aprobatorio (0-100 pts):</label>
                  <input
                    type="number"
                    min="50"
                    max="100"
                    value={newCoursePassingScore}
                    onChange={(e) => setNewCoursePassingScore(Number(e.target.value))}
                    className="w-20 px-2 py-1 border border-amber-300 rounded-lg text-xs font-bold text-center"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddCourseModal(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-sm"
                >
                  Publicar Capacitación
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Interactive Official Diploma Document Modal for Admin */}
      {adminSelectedDiplomaCert && (
        <DiplomaModal
          certificate={adminSelectedDiplomaCert}
          isOpen={!!adminSelectedDiplomaCert}
          onClose={() => setAdminSelectedDiplomaCert(null)}
          canEdit={true}
        />
      )}

      {/* MODAL: EDITAR CAPACITACIÓN COMPLETA */}
      {editingCourse && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] animate-fadeIn">
            
            {/* Modal Header */}
            <div className="p-5 sm:p-6 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-600/30">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base sm:text-lg font-bold text-white">Editar Capacitación</h3>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      editingCourse.isPublished ? 'bg-emerald-950 text-emerald-300 border border-emerald-700/60' : 'bg-slate-800 text-slate-400 border border-slate-700'
                    }`}>
                      {editingCourse.isPublished ? 'Publicado' : 'Borrador'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 line-clamp-1 max-w-lg mt-0.5">
                    {editingCourse.title}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingCourse(null)}
                className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                title="Cerrar sin guardar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Sub-Tabs Nav: Datos Generales, Contenido & Lecciones, Evaluación & Forms, Peligro */}
            <div className="flex items-center border-b border-slate-200 bg-slate-50 px-4 sm:px-6 overflow-x-auto shrink-0">
              <button
                type="button"
                onClick={() => setCourseEditTab('data')}
                className={`py-3 px-3.5 text-xs font-bold border-b-2 flex items-center gap-2 whitespace-nowrap transition-all cursor-pointer ${
                  courseEditTab === 'data'
                    ? 'border-indigo-600 text-indigo-700 bg-white shadow-xs'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Datos Generales</span>
              </button>
              <button
                type="button"
                onClick={() => setCourseEditTab('lessons')}
                className={`py-3 px-3.5 text-xs font-bold border-b-2 flex items-center gap-2 whitespace-nowrap transition-all cursor-pointer ${
                  courseEditTab === 'lessons'
                    ? 'border-indigo-600 text-indigo-700 bg-white shadow-xs'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <Video className="w-3.5 h-3.5" />
                <span>Contenido & Lecciones ({editingCourse.lessons.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setCourseEditTab('evaluation')}
                className={`py-3 px-3.5 text-xs font-bold border-b-2 flex items-center gap-2 whitespace-nowrap transition-all cursor-pointer ${
                  courseEditTab === 'evaluation'
                    ? 'border-indigo-600 text-indigo-700 bg-white shadow-xs'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileCheck className="w-3.5 h-3.5" />
                <span>Evaluación & Forms</span>
              </button>
              <button
                type="button"
                onClick={() => setCourseEditTab('danger')}
                className={`py-3 px-3.5 text-xs font-bold border-b-2 flex items-center gap-2 whitespace-nowrap transition-all cursor-pointer ${
                  courseEditTab === 'danger'
                    ? 'border-rose-600 text-rose-700 bg-white shadow-xs'
                    : 'border-transparent text-slate-500 hover:text-rose-600'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Eliminar del Catálogo</span>
              </button>
            </div>

            {/* Modal Body (Scrollable) */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
              
              {/* TAB 1: DATOS GENERALES */}
              {courseEditTab === 'data' && (
                <div className="space-y-4 animate-fadeIn">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Título Oficial de la Capacitación: <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={editingCourse.title}
                      onChange={(e) => setEditingCourse({ ...editingCourse, title: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Subtítulo o Lema Formativo:
                    </label>
                    <input
                      type="text"
                      value={editingCourse.subtitle || ''}
                      onChange={(e) => setEditingCourse({ ...editingCourse, subtitle: e.target.value })}
                      placeholder="Ej. Programa ejecutivo oficial de TalentUp Academy by Optimun Talent"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Área / Categoría:
                      </label>
                      <select
                        value={editingCourse.category}
                        onChange={(e: any) => setEditingCourse({ ...editingCourse, category: e.target.value })}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none font-medium"
                      >
                        <option value="Liderazgo">Liderazgo</option>
                        <option value="Tecnología">Tecnología</option>
                        <option value="Cumplimiento">Cumplimiento</option>
                        <option value="Habilidades Blandas">Habilidades Blandas</option>
                        <option value="Operaciones">Operaciones</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Horas Lectivas Acreditadas:
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          min="1"
                          max="120"
                          value={editingCourse.durationHours}
                          onChange={(e) => setEditingCourse({ ...editingCourse, durationHours: Number(e.target.value) || 1 })}
                          className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none font-semibold"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-medium">horas</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Instructor / Relator Titular:
                      </label>
                      <input
                        type="text"
                        value={editingCourse.instructorName}
                        onChange={(e) => setEditingCourse({ ...editingCourse, instructorName: e.target.value })}
                        placeholder="Ej. Ing. Daniel Salazar, Ph.D."
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Cargo o Especialidad del Instructor:
                      </label>
                      <input
                        type="text"
                        value={editingCourse.instructorRole || ''}
                        onChange={(e) => setEditingCourse({ ...editingCourse, instructorRole: e.target.value })}
                        placeholder="Ej. Especialista Senior de Área"
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Descripción Ejecutiva y Objetivos de Aprendizaje:
                    </label>
                    <textarea
                      rows={3}
                      value={editingCourse.description}
                      onChange={(e) => setEditingCourse({ ...editingCourse, description: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none leading-relaxed"
                    />
                  </div>

                  {/* Portada / Thumbnail URL with preview */}
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      URL de Imagen de Portada / Banner:
                    </label>
                    <div className="flex gap-3 items-center">
                      <div className="w-16 h-12 rounded-xl bg-slate-100 border border-slate-300 overflow-hidden shrink-0 flex items-center justify-center">
                        {editingCourse.thumbnailUrl ? (
                          <img
                            src={editingCourse.thumbnailUrl}
                            alt="Preview"
                            className="w-full h-full object-cover"
                            onError={(e: any) => { e.target.style.display = 'none'; }}
                          />
                        ) : (
                          <Image className="w-5 h-5 text-slate-400" />
                        )}
                      </div>
                      <input
                        type="url"
                        value={editingCourse.thumbnailUrl}
                        onChange={(e) => setEditingCourse({ ...editingCourse, thumbnailUrl: e.target.value })}
                        placeholder="https://images.unsplash.com/..."
                        className="flex-1 px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Publicado status toggle */}
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-800">Estado de Publicación en el Catálogo</p>
                      <p className="text-[11px] text-slate-500">
                        {editingCourse.isPublished 
                          ? 'Visible y accesible para todos los estudiantes con membresía vigente.' 
                          : 'Oculto en modo borrador / pausado para los estudiantes.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingCourse({ ...editingCourse, isPublished: !editingCourse.isPublished })}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        editingCourse.isPublished 
                          ? 'bg-emerald-600 text-white shadow-xs' 
                          : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                      }`}
                    >
                      {editingCourse.isPublished ? 'Publicado (Activo)' : 'Pausado (Borrador)'}
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 2: CONTENIDO & LECCIONES */}
              {courseEditTab === 'lessons' && (
                <div className="space-y-4 animate-fadeIn">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">Módulos y Clases de Video</h4>
                      <p className="text-xs text-slate-500">
                        Gestiona las clases multimedia que componen el temario de la capacitación.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAddLessonForm(!showAddLessonForm)}
                      className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{showAddLessonForm ? 'Cerrar Formulario' : 'Agregar Módulo'}</span>
                    </button>
                  </div>

                  {/* Add Lesson Form */}
                  {showAddLessonForm && (
                    <form onSubmit={handleAddLessonToCourse} className="p-4 bg-indigo-50/70 border border-indigo-200 rounded-2xl space-y-3 animate-fadeIn">
                      <div className="flex items-center justify-between border-b border-indigo-100 pb-2">
                        <span className="text-xs font-bold text-indigo-900 flex items-center gap-1.5">
                          <Plus className="w-4 h-4 text-indigo-600" />
                          Nuevo Módulo (Clase #{editingCourse.lessons.length + 1})
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Título de la Clase: <span className="text-rose-500">*</span></label>
                          <input
                            type="text"
                            required
                            placeholder="Ej. Módulo 3: Casos Prácticos y Simulación"
                            value={newLessonData.title}
                            onChange={(e) => setNewLessonData({ ...newLessonData, title: e.target.value })}
                            className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Duración (minutos):</label>
                          <input
                            type="number"
                            min="1"
                            max="300"
                            value={newLessonData.durationMinutes}
                            onChange={(e) => setNewLessonData({ ...newLessonData, durationMinutes: Number(e.target.value) || 10 })}
                            className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs"
                          />
                        </div>
                      </div>
                      <div>
                        <Mp4VideoUploader
                          videoUrl={newLessonData.videoUrl}
                          onVideoChange={(url) => setNewLessonData({ ...newLessonData, videoUrl: url })}
                          label="Video del Módulo (Subir MP4 o Enlace Web)"
                          subtitle="Sube tu archivo de video .mp4 o vincula una URL externa (YouTube/Vimeo)."
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">Descripción del Módulo:</label>
                        <textarea
                          rows={2}
                          placeholder="Contenidos clave abordados en esta sesión..."
                          value={newLessonData.description}
                          onChange={(e) => setNewLessonData({ ...newLessonData, description: e.target.value })}
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs"
                        />
                      </div>
                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setShowAddLessonForm(false)}
                          className="px-3 py-1.5 border border-slate-300 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-100 cursor-pointer"
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer"
                        >
                          Guardar Módulo
                        </button>
                      </div>
                    </form>
                  )}

                  {/* List of Existing Lessons */}
                  {editingCourse.lessons.length === 0 ? (
                    <div className="p-8 text-center bg-slate-50 border border-dashed border-slate-300 rounded-2xl text-slate-500 text-xs">
                      No hay módulos registrados en esta capacitación. Haz clic en "Agregar Módulo" para añadir la primera clase de video.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {editingCourse.lessons.map((lesson, idx) => (
                        <div
                          key={lesson.id || idx}
                          className="p-4 bg-white border border-slate-200 rounded-2xl shadow-xs space-y-3 hover:border-slate-300 transition-all"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2 flex-1">
                              <span className="w-6 h-6 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-extrabold flex items-center justify-center shrink-0">
                                {idx + 1}
                              </span>
                              <input
                                type="text"
                                value={lesson.title}
                                onChange={(e) => handleUpdateLessonField(lesson.id, 'title', e.target.value)}
                                className="font-bold text-xs text-slate-900 border-b border-transparent hover:border-slate-300 focus:border-indigo-500 focus:outline-none px-1 py-0.5 rounded flex-1"
                              />
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {/* Reorder Buttons */}
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleMoveLesson(idx, 'up')}
                                className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
                                title="Mover arriba"
                              >
                                <ChevronUp className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === editingCourse.lessons.length - 1}
                                onClick={() => handleMoveLesson(idx, 'down')}
                                className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer"
                                title="Mover abajo"
                              >
                                <ChevronDown className="w-4 h-4" />
                              </button>
                              {/* Delete Lesson Button */}
                              <button
                                type="button"
                                onClick={() => handleDeleteLessonFromCourse(lesson.id)}
                                className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors ml-1 cursor-pointer"
                                title="Eliminar lección"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                            <div className="sm:col-span-2 space-y-1.5">
                              <div className="flex items-center justify-between">
                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                                  Video de la Clase:
                                </label>
                                {(lesson.videoUrl?.startsWith('data:video/') || 
                                  lesson.videoUrl?.startsWith('blob:') || 
                                  lesson.videoUrl?.toLowerCase().includes('.mp4')) ? (
                                  <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-200 flex items-center gap-1">
                                    <FileVideo className="w-3 h-3 text-indigo-600" />
                                    <span>Formato MP4</span>
                                  </span>
                                ) : (
                                  <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200 flex items-center gap-1">
                                    <Link2 className="w-3 h-3" />
                                    <span>Embed / Web</span>
                                  </span>
                                )}
                              </div>
                              <div className="flex gap-2">
                                <input
                                  type="text"
                                  value={lesson.videoUrl}
                                  onChange={(e) => handleUpdateLessonField(lesson.id, 'videoUrl', e.target.value)}
                                  placeholder="URL o archivo de video..."
                                  className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-700 focus:bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                />
                                <label 
                                  className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
                                  title="Subir archivo de video MP4 desde tu equipo"
                                >
                                  <Upload className="w-3.5 h-3.5" />
                                  <span className="hidden sm:inline">Subir MP4</span>
                                  <input
                                    type="file"
                                    accept="video/mp4,video/*"
                                    className="hidden"
                                    onChange={(e) => {
                                      if (e.target.files && e.target.files[0]) {
                                        handleProcessMp4File(
                                          e.target.files[0],
                                          (url) => handleUpdateLessonField(lesson.id, 'videoUrl', url),
                                          (err) => alert(err)
                                        );
                                      }
                                    }}
                                  />
                                </label>
                                {lesson.videoUrl && (
                                  <a
                                    href={lesson.videoUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="px-2 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg flex items-center shrink-0"
                                    title="Probar enlace o abrir video"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                  </a>
                                )}
                              </div>
                            </div>
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Duración (min):</label>
                              <input
                                type="number"
                                min="1"
                                max="300"
                                value={lesson.durationMinutes}
                                onChange={(e) => handleUpdateLessonField(lesson.id, 'durationMinutes', Number(e.target.value) || 10)}
                                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Descripción del Módulo:</label>
                            <textarea
                              rows={1}
                              value={lesson.description}
                              onChange={(e) => handleUpdateLessonField(lesson.id, 'description', e.target.value)}
                              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 focus:bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: EVALUACIÓN & GOOGLE FORMS */}
              {courseEditTab === 'evaluation' && (
                <div className="space-y-4 animate-fadeIn">
                  <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-2xl space-y-3">
                    <div className="flex items-center gap-2">
                      <FileCheck className="w-4 h-4 text-amber-700" />
                      <h4 className="text-xs font-bold text-amber-900">Configuración de Evaluación Final (Google Forms)</h4>
                    </div>
                    <p className="text-[11px] text-amber-800 leading-relaxed">
                      El estudiante responde este examen una vez completadas las clases. Al superar el puntaje mínimo, el sistema le genera de forma automática su diploma oficial acreditado por TalentUp Academy by Optimun Talent.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Título de la Evaluación:
                    </label>
                    <input
                      type="text"
                      value={editingCourse.evaluation.title}
                      onChange={(e) => setEditingCourse({
                        ...editingCourse,
                        evaluation: { ...editingCourse.evaluation, title: e.target.value }
                      })}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none font-medium"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Enlace de Examen Externo (Google Forms / Typeform / Microsoft Forms):
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="url"
                        value={editingCourse.evaluation.externalFormUrl}
                        onChange={(e) => setEditingCourse({
                          ...editingCourse,
                          evaluation: { ...editingCourse.evaluation, externalFormUrl: e.target.value }
                        })}
                        placeholder="https://forms.google.com/..."
                        className="flex-1 px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      />
                      {editingCourse.evaluation.externalFormUrl && (
                        <a
                          href={editingCourse.evaluation.externalFormUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shrink-0"
                          title="Abrir formulario en nueva pestaña"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Probar Link</span>
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Puntaje Mínimo Aprobatorio (0 - 100 pts):
                      </label>
                      <input
                        type="number"
                        min="50"
                        max="100"
                        value={editingCourse.evaluation.passingScore}
                        onChange={(e) => setEditingCourse({
                          ...editingCourse,
                          evaluation: { ...editingCourse.evaluation, passingScore: Number(e.target.value) || 80 }
                        })}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Total de Preguntas en el Examen:
                      </label>
                      <input
                        type="number"
                        min="1"
                        max="100"
                        value={editingCourse.evaluation.totalQuestions}
                        onChange={(e) => setEditingCourse({
                          ...editingCourse,
                          evaluation: { ...editingCourse.evaluation, totalQuestions: Number(e.target.value) || 10 }
                        })}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: ZONA DE PELIGRO / ELIMINAR */}
              {courseEditTab === 'danger' && (
                <div className="p-5 bg-rose-50/70 border border-rose-200 rounded-2xl space-y-4 animate-fadeIn">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-rose-100 border border-rose-300 flex items-center justify-center text-rose-700 shrink-0">
                      <AlertTriangle className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-rose-950">Eliminar Capacitación del Catálogo</h4>
                      <p className="text-xs text-rose-800 leading-relaxed mt-1">
                        Esta acción dará de baja de forma definitiva la capacitación <strong>"{editingCourse.title}"</strong> del catálogo general de TalentUp Academy by Optimun Talent.
                      </p>
                    </div>
                  </div>

                  <ul className="text-xs text-rose-800 space-y-1.5 list-disc list-inside bg-white/70 p-3 rounded-xl border border-rose-200">
                    <li>La capacitación ya no estará disponible para nuevos estudiantes.</li>
                    <li>Se removerán los módulos y clases de video asociadas a este curso.</li>
                    <li>Los certificados oficiales ya emitidos a estudiantes se mantendrán archivados con su código para auditoría.</li>
                  </ul>

                  <div className="pt-2 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        const toDel = editingCourse;
                        setEditingCourse(null);
                        setCourseToDelete(toDel);
                      }}
                      className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-md shadow-rose-600/20 flex items-center gap-2 transition-all cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Eliminar Capacitación del Catálogo</span>
                    </button>
                  </div>
                </div>
              )}

            </div>

            {/* Modal Footer */}
            <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const toDel = editingCourse;
                  setEditingCourse(null);
                  setCourseToDelete(toDel);
                }}
                className="px-3 py-2 text-rose-600 hover:bg-rose-50 rounded-xl text-xs font-bold border border-rose-200 flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Eliminar del Catálogo</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingCourse(null)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 text-xs font-semibold rounded-xl hover:bg-white transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSaveCourseChanges}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow-md shadow-indigo-600/20 flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Guardar Cambios</span>
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* CONFIRM DELETE MODAL */}
      {courseToDelete && (
        <div className="fixed inset-0 z-55 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-rose-200 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 border border-rose-200 flex items-center justify-center text-rose-600 mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1.5">
              <h3 className="text-base font-bold text-slate-900">¿Eliminar Capacitación del Catálogo?</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Estás a punto de eliminar la capacitación:
              </p>
              <p className="text-xs font-extrabold text-rose-600 bg-rose-50 px-3 py-1.5 rounded-lg border border-rose-200">
                "{courseToDelete.title}"
              </p>
              <p className="text-[11px] text-slate-500 mt-2">
                Esta acción removerá el curso del catálogo general y de la vista de los estudiantes.
              </p>
            </div>

            <div className="pt-2 flex justify-center gap-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setCourseToDelete(null)}
                className="px-4 py-2 border border-slate-300 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-md shadow-rose-600/20 transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Sí, Eliminar Capacitación</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
