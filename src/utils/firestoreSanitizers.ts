import {
  User,
  Company,
  Course,
  Enrollment,
  Certificate,
  TrainingRequest,
  CommercialQuote,
  EmailCampaign,
  DiplomaDesignConfig,
} from '../types';

const VALID_ID_REGEX = /^[a-zA-Z0-9_\-]+$/;

export function sanitizeId(raw: string | undefined, fallbackPrefix = 'doc'): string {
  const cleaned = (raw || '').replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 128);
  if (cleaned && VALID_ID_REGEX.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}-${Date.now()}`;
}

export function clampStr(val: string | undefined, maxLength: number, fallback = ''): string {
  const s = (val ?? fallback).toString();
  return s.length > maxLength ? s.slice(0, maxLength) : s;
}

export function sanitizeImageUrl(url: string | undefined, maxLength = 200000): string {
  const val = (url || '').trim();
  if (!val) return '';
  if (val.length <= maxLength) return val;
  console.warn('Image URL exceeds Firestore limit; omitting oversized data URL.');
  return '';
}

export function sanitizeStringList(list: string[] | undefined, maxItems: number, maxItemLen: number): string[] {
  if (!Array.isArray(list)) return [];
  return list
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .slice(0, maxItems)
    .map((item) => item.slice(0, maxItemLen));
}

export function stripUndefined<T extends Record<string, any>>(obj: T): Record<string, any> {
  const clean: Record<string, any> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      clean[k] = v;
    }
  }
  return clean;
}

export function sanitizeUserForFirestore(user: User, includePassword = false): Record<string, any> {
  const id = sanitizeId(user.id, 'usr');
  const payload: Record<string, any> = {
    id,
    name: clampStr(user.name, 150, 'Usuario').trim() || 'Usuario',
    email: clampStr(user.email, 200).trim().toLowerCase(),
    role: user.role,
    status: user.status,
    createdAt: clampStr(user.createdAt, 40, new Date().toISOString().split('T')[0]),
  };

  if (user.ownerUid) payload.ownerUid = sanitizeId(user.ownerUid, 'uid');
  if (user.department !== undefined) payload.department = clampStr(user.department, 120);
  if (user.companyId !== undefined) payload.companyId = user.companyId ? sanitizeId(user.companyId, 'comp') : '';
  if (user.companyName !== undefined) payload.companyName = clampStr(user.companyName, 200);
  if (user.assignedCourseIds !== undefined) {
    payload.assignedCourseIds = sanitizeStringList(user.assignedCourseIds, 50, 128);
  }
  if (user.avatarUrl !== undefined) {
    const safeAvatar = sanitizeImageUrl(user.avatarUrl, 200000);
    if (safeAvatar) payload.avatarUrl = safeAvatar;
  }
  if (user.accessDuration !== undefined) payload.accessDuration = user.accessDuration;
  if (user.accessExpiresAt !== undefined) payload.accessExpiresAt = clampStr(user.accessExpiresAt, 40);
  if (user.assignedCoursesCount !== undefined) {
    payload.assignedCoursesCount = Math.max(0, Math.min(500, Number(user.assignedCoursesCount) || 0));
  }
  // Never store the master admin password in Firestore
  if (includePassword && user.role !== 'ADMIN' && user.temporaryPassword !== undefined) {
    payload.temporaryPassword = clampStr(user.temporaryPassword, 128);
  }
  if (user.jobTitle !== undefined) payload.jobTitle = clampStr(user.jobTitle, 120);
  if (user.phone !== undefined) payload.phone = clampStr(user.phone, 40);
  if (user.location !== undefined) payload.location = clampStr(user.location, 150);
  if (user.bio !== undefined) payload.bio = clampStr(user.bio, 600);
  if (user.employeeId !== undefined) payload.employeeId = clampStr(user.employeeId, 64);
  if (user.learningInterests !== undefined) {
    payload.learningInterests = sanitizeStringList(user.learningInterests, 20, 80);
  }
  if (user.notificationPreferences) {
    payload.notificationPreferences = {
      emailReminders: Boolean(user.notificationPreferences.emailReminders),
      courseAnnouncements: Boolean(user.notificationPreferences.courseAnnouncements),
      diplomaNotifications: Boolean(user.notificationPreferences.diplomaNotifications),
    };
  }
  return stripUndefined(payload);
}

export function sanitizeCompanyForFirestore(company: Company): Record<string, any> {
  const id = sanitizeId(company.id, 'comp');
  const payload: Record<string, any> = {
    id,
    name: clampStr(company.name, 200, 'Empresa').trim() || 'Empresa',
    contactName: clampStr(company.contactName, 150, 'Contacto').trim() || 'Contacto',
    email: clampStr(company.email, 200).trim().toLowerCase(),
    status: company.status,
    maxCollaborators: Math.max(1, Math.min(10000, Number(company.maxCollaborators) || 10)),
    assignedCourseIds: sanitizeStringList(company.assignedCourseIds, 50, 128),
    createdAt: clampStr(company.createdAt, 40, new Date().toISOString().split('T')[0]),
  };

  if (company.ownerUid) payload.ownerUid = sanitizeId(company.ownerUid, 'uid');
  if (company.legalId !== undefined) payload.legalId = clampStr(company.legalId, 64);
  if (company.temporaryPassword !== undefined) {
    payload.temporaryPassword = clampStr(company.temporaryPassword, 128);
  }
  if (company.logoUrl !== undefined) {
    const safeLogo = sanitizeImageUrl(company.logoUrl, 200000);
    if (safeLogo) payload.logoUrl = safeLogo;
  }
  if (company.accessDuration !== undefined) payload.accessDuration = company.accessDuration;
  if (company.accessExpiresAt !== undefined) payload.accessExpiresAt = clampStr(company.accessExpiresAt, 40);
  if (company.isDemo !== undefined) payload.isDemo = Boolean(company.isDemo);
  if (company.maxDemoCourses !== undefined) {
    payload.maxDemoCourses = Math.max(1, Math.min(10, Number(company.maxDemoCourses) || 3));
  }
  if (company.demoStartedAt !== undefined) payload.demoStartedAt = clampStr(company.demoStartedAt, 40);
  return stripUndefined(payload);
}

export function sanitizeCourseForFirestore(course: Course): Record<string, any> {
  const id = sanitizeId(course.id, 'c');
  const sanitizedLessons = (course.lessons || []).slice(0, 30).map((l, idx) => ({
    id: sanitizeId(l.id, `les-${idx + 1}`),
    courseId: id,
    title: clampStr(l.title, 200, `Lección ${idx + 1}`),
    description: clampStr(l.description, 1000, ''),
    durationMinutes: Math.max(1, Math.min(1000, Number(l.durationMinutes) || 15)),
    // Never write multi-MB base64 video blobs into Firestore documents
    videoUrl: l.videoUrl?.startsWith('data:') && l.videoUrl.length > 2000
      ? 'https://www.youtube.com/embed/fW8amMCVAJQ'
      : clampStr(l.videoUrl, 2000, 'https://www.youtube.com/embed/fW8amMCVAJQ'),
    orderIndex: Number(l.orderIndex) || idx + 1,
  }));

  return {
    id,
    title: clampStr(course.title, 200, 'Capacitación').trim() || 'Capacitación',
    subtitle: clampStr(course.subtitle, 300, ''),
    description: clampStr(course.description, 2000, ''),
    category: course.category,
    durationHours: Math.max(0.5, Math.min(500, Number(course.durationHours) || 2)),
    thumbnailUrl: clampStr(course.thumbnailUrl, 2000, 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=80'),
    isPublished: Boolean(course.isPublished),
    instructorName: clampStr(course.instructorName, 150, 'Equipo Académico').trim() || 'Equipo Académico',
    instructorRole: clampStr(course.instructorRole, 150, 'Especialista'),
    lessons: sanitizedLessons,
    evaluation: {
      id: sanitizeId(course.evaluation?.id, `eval-${id}`),
      courseId: id,
      title: clampStr(course.evaluation?.title, 200, 'Evaluación Final'),
      externalFormUrl: clampStr(course.evaluation?.externalFormUrl, 1000, 'https://forms.google.com/'),
      passingScore: Math.max(50, Math.min(100, Number(course.evaluation?.passingScore) || 80)),
      totalQuestions: Math.max(1, Math.min(200, Number(course.evaluation?.totalQuestions) || 10)),
    },
    createdAt: clampStr(course.createdAt, 40, new Date().toISOString().split('T')[0]),
  };
}

export function sanitizeEnrollmentForFirestore(enrollment: Enrollment): Record<string, any> {
  const payload: Record<string, any> = {
    id: sanitizeId(enrollment.id, 'enr'),
    userId: sanitizeId(enrollment.userId, 'usr'),
    courseId: sanitizeId(enrollment.courseId, 'c'),
    enrolledAt: clampStr(enrollment.enrolledAt, 40, new Date().toISOString().split('T')[0]),
    status: enrollment.status,
    progressPercentage: Math.max(0, Math.min(100, Number(enrollment.progressPercentage) || 0)),
    completedLessonIds: sanitizeStringList(enrollment.completedLessonIds, 50, 128),
  };
  if (enrollment.ownerUid) payload.ownerUid = sanitizeId(enrollment.ownerUid, 'uid');
  if (enrollment.studentEmail) payload.studentEmail = clampStr(enrollment.studentEmail, 200).toLowerCase();
  if (enrollment.companyId) payload.companyId = sanitizeId(enrollment.companyId, 'comp');
  if (enrollment.evaluationScore !== undefined) {
    payload.evaluationScore = Math.max(0, Math.min(100, Number(enrollment.evaluationScore) || 0));
  }
  if (enrollment.evaluationStatus !== undefined) payload.evaluationStatus = enrollment.evaluationStatus;
  if (enrollment.evaluationDate !== undefined) payload.evaluationDate = clampStr(enrollment.evaluationDate, 40);
  if (enrollment.certificateId !== undefined) payload.certificateId = clampStr(enrollment.certificateId, 128);
  return stripUndefined(payload);
}

export function sanitizeCertificateForFirestore(cert: Certificate): Record<string, any> {
  const payload: Record<string, any> = {
    id: sanitizeId(cert.id, 'cert'),
    certificateCode: clampStr(cert.certificateCode, 64, `OPT-${Date.now()}`),
    userId: sanitizeId(cert.userId, 'usr'),
    studentName: clampStr(cert.studentName, 150, 'Estudiante'),
    courseId: sanitizeId(cert.courseId, 'c'),
    courseTitle: clampStr(cert.courseTitle, 200, 'Capacitación'),
    instructorName: clampStr(cert.instructorName, 150, 'Instructor'),
    issueDate: clampStr(cert.issueDate, 60, new Date().toLocaleDateString('es-ES')),
    score: Math.max(0, Math.min(100, Number(cert.score) || 80)),
    durationHours: Math.max(0.5, Math.min(500, Number(cert.durationHours) || 2)),
    qrVerificationUrl: clampStr(cert.qrVerificationUrl, 500, 'https://optimumtalent.com/verify/OPT'),
  };
  if (cert.ownerUid) payload.ownerUid = sanitizeId(cert.ownerUid, 'uid');
  if (cert.studentEmail) payload.studentEmail = clampStr(cert.studentEmail, 200).toLowerCase();
  if (cert.companyId) payload.companyId = sanitizeId(cert.companyId, 'comp');
  return stripUndefined(payload);
}

export function sanitizeTrainingRequestForFirestore(req: TrainingRequest, fallbackOwnerUid: string): Record<string, any> {
  const payload: Record<string, any> = {
    id: sanitizeId(req.id, 'req'),
    ownerUid: sanitizeId(req.ownerUid || fallbackOwnerUid, 'uid'),
    companyId: sanitizeId(req.companyId, 'comp'),
    companyName: clampStr(req.companyName, 200, 'Empresa'),
    requestedBy: clampStr(req.requestedBy, 150, 'Contacto'),
    topic: clampStr(req.topic, 250, 'Capacitación Corporativa'),
    category: req.category,
    targetAudience: clampStr(req.targetAudience, 200, 'Colaboradores'),
    estimatedLearners: Math.max(1, Math.min(10000, Number(req.estimatedLearners) || 10)),
    details: clampStr(req.details, 2000, ''),
    status: req.status,
    createdAt: clampStr(req.createdAt, 40, new Date().toISOString().split('T')[0]),
  };
  if (req.preferredDeadline) payload.preferredDeadline = clampStr(req.preferredDeadline, 40);
  if (req.adminResponse !== undefined) payload.adminResponse = clampStr(req.adminResponse, 1000);
  return stripUndefined(payload);
}

export function sanitizeQuoteForFirestore(quote: CommercialQuote): Record<string, any> {
  const payload: Record<string, any> = {
    id: sanitizeId(quote.id, 'quote'),
    quoteNumber: clampStr(quote.quoteNumber, 64, 'COT-2026-001'),
    companyName: clampStr(quote.companyName, 200, 'Empresa'),
    contactName: clampStr(quote.contactName, 150, ''),
    contactEmail: clampStr(quote.contactEmail, 200, ''),
    issueDate: clampStr(quote.issueDate, 40, ''),
    validUntilDate: clampStr(quote.validUntilDate, 40, ''),
    currency: quote.currency,
    planTier: quote.planTier,
    planTitle: clampStr(quote.planTitle, 200, ''),
    collaboratorsCount: Math.max(1, Math.min(10000, Number(quote.collaboratorsCount) || 1)),
    items: (quote.items || []).slice(0, 30).map((it, idx) => ({
      id: clampStr(it.id, 64, `it-${idx + 1}`),
      concept: clampStr(it.concept, 250, ''),
      detail: clampStr(it.detail, 500, ''),
      quantity: Number(it.quantity) || 1,
      unitPrice: Number(it.unitPrice) || 0,
      discountPercent: Number(it.discountPercent) || 0,
      subtotal: Number(it.subtotal) || 0,
    })),
    subtotal: Number(quote.subtotal) || 0,
    discountAmount: Number(quote.discountAmount) || 0,
    taxPercent: Number(quote.taxPercent) || 0,
    taxAmount: Number(quote.taxAmount) || 0,
    totalAmount: Number(quote.totalAmount) || 0,
    paymentTerms: clampStr(quote.paymentTerms, 600, ''),
    benefitsList: sanitizeStringList(quote.benefitsList, 25, 300),
    status: quote.status,
    directorName: clampStr(quote.directorName, 150, ''),
    directorTitle: clampStr(quote.directorTitle, 150, ''),
  };
  if (quote.companyId !== undefined) payload.companyId = clampStr(quote.companyId, 128);
  if (quote.contactPhone !== undefined) payload.contactPhone = clampStr(quote.contactPhone, 40);
  if (quote.legalId !== undefined) payload.legalId = clampStr(quote.legalId, 64);
  if (quote.includedCourseIds !== undefined) {
    payload.includedCourseIds = sanitizeStringList(quote.includedCourseIds, 50, 128);
  }
  if (quote.includedCoursesSummary !== undefined) {
    payload.includedCoursesSummary = clampStr(quote.includedCoursesSummary, 500);
  }
  if (quote.sentAt !== undefined) payload.sentAt = clampStr(quote.sentAt, 60);
  if (quote.lastSentEmail !== undefined) payload.lastSentEmail = clampStr(quote.lastSentEmail, 200);
  if (quote.notes !== undefined) payload.notes = clampStr(quote.notes, 1000);
  return stripUndefined(payload);
}

export function sanitizeEmailCampaignForFirestore(camp: EmailCampaign): Record<string, any> {
  return {
    id: sanitizeId(camp.id, 'camp'),
    campaignName: clampStr(camp.campaignName, 200, 'Campaña'),
    subject: clampStr(camp.subject, 250, 'Asunto'),
    targetCategory: clampStr(camp.targetCategory, 150, 'Empresas'),
    recipientsCount: Math.max(0, Math.min(5000, Number(camp.recipientsCount) || 0)),
    recipients: (camp.recipients || []).slice(0, 200).map((r) => ({
      email: clampStr(r.email, 200, ''),
      name: clampStr(r.name, 150, ''),
      company: clampStr(r.company, 200, ''),
    })),
    sentAt: clampStr(camp.sentAt, 60, ''),
    templateId: clampStr(camp.templateId, 80, 'CUSTOM'),
    previewText: clampStr(camp.previewText, 400, ''),
    content: clampStr(camp.content, 8000, ''),
    status: camp.status,
  };
}

export function sanitizeDiplomaDesignForFirestore(config: DiplomaDesignConfig): Record<string, any> {
  const payload: Record<string, any> = {
    settingKey: 'diplomaDesign',
    templateStyle: config.templateStyle,
    primaryColor: clampStr(config.primaryColor, 32, '#133C4E'),
    secondaryColor: clampStr(config.secondaryColor, 32, '#C8933E'),
    accentColor: clampStr(config.accentColor, 32, '#0A1823'),
    backgroundColor: clampStr(config.backgroundColor, 32, '#FFFFFF'),
    mainTitle: clampStr(config.mainTitle, 120, 'CERTIFICADO'),
    subtitle: clampStr(config.subtitle, 120, 'DE RECONOCIMIENTO'),
    presentedToText: clampStr(config.presentedToText, 120, 'Otorgado a'),
    completionText: clampStr(config.completionText, 300, ''),
    modalityText: clampStr(config.modalityText, 120, ''),
    durationPrefix: clampStr(config.durationPrefix, 80, ''),
    fontFamily: config.fontFamily,
    borderStyle: config.borderStyle,
    showRosetteMedal: Boolean(config.showRosetteMedal),
    showQrCode: Boolean(config.showQrCode),
    showSignatureCurve: Boolean(config.showSignatureCurve),
    directorName: clampStr(config.directorName, 150, 'HECTOR J. SUAZO'),
    directorTitle: clampStr(config.directorTitle, 150, 'Gerente General'),
    instructorTitleLabel: clampStr(config.instructorTitleLabel, 120, 'Capacitador'),
    validityFooterText: clampStr(config.validityFooterText, 300, ''),
    institutionName: clampStr(config.institutionName, 150, 'TalentUp Academy by Optimun Talent'),
    updatedAt: clampStr(config.updatedAt, 60, new Date().toISOString()),
  };
  if (config.customLogoUrl) {
    const safe = sanitizeImageUrl(config.customLogoUrl, 200000);
    if (safe) payload.customLogoUrl = safe;
  }
  return stripUndefined(payload);
}
