import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'ADMIN' | 'COMPANY' | 'STUDENT';

export type AccessPeriod = '4_DAYS_DEMO' | '1_MONTH' | '3_MONTHS' | '6_MONTHS' | '1_YEAR';

export interface Company {
  id: string;
  ownerUid?: string;
  name: string; // Corporate name
  legalId?: string; // ID Tributario / Tax ID / RFC
  contactName: string; // Contact manager
  email: string;
  temporaryPassword?: string;
  logoUrl?: string;
  status: 'ACTIVE' | 'INACTIVE';
  maxCollaborators: number;
  assignedCourseIds: string[];
  createdAt: string;
  accessDuration?: AccessPeriod;
  accessExpiresAt?: string;
  isDemo?: boolean; // Whether company is in a 4-day demo trial
  maxDemoCourses?: number; // Maximum courses allowed in demo (strictly 3)
  demoStartedAt?: string;
}

export interface TrainingRequest {
  id: string;
  ownerUid?: string;
  companyId: string;
  companyName: string;
  requestedBy: string; // contact person
  topic: string; // Title / Topic required
  category: 'Liderazgo' | 'Tecnología' | 'Cumplimiento' | 'Habilidades Blandas' | 'Operaciones' | 'Demostración';
  targetAudience: string; // Department or target team
  estimatedLearners: number; // Number of collaborators
  preferredDeadline?: string;
  details: string; // Specifications and requirements
  status: 'PENDING' | 'IN_REVIEW' | 'APPROVED' | 'IN_PROGRESS' | 'COMPLETED' | 'REJECTED';
  createdAt: string;
  adminResponse?: string;
  contactEmail?: string;
  contactPhone?: string;
}

export interface User {
  id: string;
  ownerUid?: string;
  name: string;
  email: string;
  role: UserRole;
  department?: string;
  companyId?: string;
  companyName?: string;
  assignedCourseIds?: string[];
  avatarUrl?: string;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  accessDuration?: AccessPeriod;
  accessExpiresAt?: string;
  accessExpiresTimestamp?: Timestamp;
  assignedCoursesCount?: number;
  temporaryPassword?: string;
  // Professional & LMS Profile Details
  jobTitle?: string;
  phone?: string;
  location?: string;
  bio?: string;
  employeeId?: string;
  learningInterests?: string[];
  notificationPreferences?: {
    emailReminders: boolean;
    courseAnnouncements: boolean;
    diplomaNotifications: boolean;
  };
}

export interface Lesson {
  id: string;
  courseId: string;
  title: string;
  description: string;
  durationMinutes: number;
  videoUrl: string; // e.g. embed or stream url
  orderIndex: number;
  isCompleted?: boolean;
}

export interface EvaluationConfig {
  id: string;
  courseId: string;
  title: string;
  externalFormUrl: string; // Google Form URL
  passingScore: number; // e.g. 80 out of 100
  totalQuestions: number;
}

export interface Course {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  category: 'Liderazgo' | 'Tecnología' | 'Cumplimiento' | 'Habilidades Blandas' | 'Operaciones';
  durationHours: number;
  thumbnailUrl: string;
  isPublished: boolean;
  instructorName: string;
  instructorRole: string;
  lessons: Lesson[];
  evaluation: EvaluationConfig;
  createdAt: string;
}

export interface Enrollment {
  id: string;
  userId: string;
  ownerUid?: string;
  studentEmail?: string;
  companyId?: string;
  courseId: string;
  enrolledAt: string;
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED';
  progressPercentage: number;
  completedLessonIds: string[];
  evaluationScore?: number; // 0 to 100
  evaluationStatus?: 'PENDING' | 'PASSED' | 'FAILED';
  evaluationDate?: string;
  certificateId?: string;
}

export interface Certificate {
  id: string;
  certificateCode: string; // e.g. OPT-2026-X892
  userId: string;
  ownerUid?: string;
  studentEmail?: string;
  companyId?: string;
  studentName: string;
  courseId: string;
  courseTitle: string;
  instructorName: string;
  issueDate: string;
  score: number;
  durationHours: number;
  qrVerificationUrl: string;
}

export type DiplomaTemplateStyle = 
  | 'CLASSIC_PETROLEUM' 
  | 'ELEGANT_GOLD' 
  | 'ROYAL_NAVY' 
  | 'EMERALD_PRESTIGE' 
  | 'TECH_MINIMAL';

export type DiplomaFontFamily = 
  | 'GREAT_VIBES' 
  | 'PLAYFAIR' 
  | 'CINZEL' 
  | 'MONTSERRAT';

export type DiplomaBorderStyle = 
  | 'GEOMETRIC_SIDEBAR' 
  | 'DOUBLE_GOLD_BORDER' 
  | 'ORNATE_FRAME' 
  | 'CLEAN_MINIMAL';

export interface DiplomaDesignConfig {
  templateStyle: DiplomaTemplateStyle;
  primaryColor: string; // ej. #133C4E
  secondaryColor: string; // ej. #C8933E (oro institucional)
  accentColor: string; // ej. #0A1823
  backgroundColor: string; // ej. #FFFFFF o #FCFAF7
  mainTitle: string; // ej. 'CERTIFICADO'
  subtitle: string; // ej. 'DE RECONOCIMIENTO'
  presentedToText: string; // ej. 'Otorgado a'
  completionText: string; // ej. 'Por haber completado satisfactoriamente la capacitación'
  modalityText: string; // ej. 'en la modalidad virtual'
  durationPrefix: string; // ej. 'con duración de'
  fontFamily: DiplomaFontFamily;
  borderStyle: DiplomaBorderStyle;
  showRosetteMedal: boolean;
  showQrCode: boolean;
  showSignatureCurve: boolean;
  directorName: string; // ej. 'HECTOR J. SUAZO'
  directorTitle: string; // ej. 'Gerente General'
  instructorTitleLabel: string; // ej. 'Capacitador'
  validityFooterText: string; // Leyenda de validez
  institutionName: string; // 'TalentUp Academy by Optimun Talent'
  customLogoUrl?: string;
  updatedAt?: string;
}

export interface QuoteItem {
  id: string;
  concept: string;
  detail: string;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
  subtotal: number;
}

export interface CommercialQuote {
  id: string;
  quoteNumber: string; // ej. 'COT-2026-084'
  companyId?: string;
  companyName: string;
  contactName: string;
  contactEmail: string;
  contactPhone?: string;
  legalId?: string; // RTN / Tax ID
  issueDate: string; // YYYY-MM-DD
  validUntilDate: string; // YYYY-MM-DD
  currency: 'USD' | 'HNL';
  planTier: 'DEMO' | 'MENSUAL' | 'TRIMESTRAL' | 'SEMESTRAL' | 'ANUAL' | 'CUSTOM';
  planTitle: string;
  collaboratorsCount: number;
  includedCourseIds: string[];
  includedCoursesSummary: string;
  items: QuoteItem[];
  subtotal: number;
  discountAmount: number;
  taxPercent: number; // e.g. 15 or 0
  taxAmount: number;
  totalAmount: number;
  paymentTerms: string;
  benefitsList: string[];
  status: 'DRAFT' | 'SENT' | 'ACCEPTED' | 'EXPIRED';
  sentAt?: string;
  lastSentEmail?: string;
  directorName: string;
  directorTitle: string;
  notes?: string;
}

export interface EmailCampaign {
  id: string;
  campaignName: string;
  subject: string;
  targetCategory: string;
  recipientsCount: number;
  recipients: { email: string; name: string; company?: string }[];
  sentAt: string;
  templateId: string;
  previewText: string;
  content: string;
  status: 'SENT' | 'DRAFT';
}
