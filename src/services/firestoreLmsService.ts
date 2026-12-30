import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  serverTimestamp,
  Timestamp,
  writeBatch,
  onSnapshot,
  Unsubscribe,
} from 'firebase/firestore';
import { db, auth, handleFirestoreError, OperationType, MASTER_ADMIN_EMAIL } from '../firebase';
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
import {
  sanitizeId,
  sanitizeUserForFirestore,
  sanitizeCompanyForFirestore,
  sanitizeCourseForFirestore,
  sanitizeEnrollmentForFirestore,
  sanitizeCertificateForFirestore,
  sanitizeTrainingRequestForFirestore,
  sanitizeQuoteForFirestore,
  sanitizeEmailCampaignForFirestore,
  sanitizeDiplomaDesignForFirestore,
  stripUndefined,
  clampStr,
} from '../utils/firestoreSanitizers';

export interface ReminderLogEntry {
  id: string;
  targetId: string;
  targetName: string;
  targetType: 'STUDENT' | 'COMPANY';
  email: string;
  sentAt: string;
  daysRemainingAtSend: number;
  type: 'AUTO_10_DAYS' | 'MANUAL';
}

function stripServerMeta<T>(data: Record<string, any>): T {
  const copy = { ...data };
  delete copy.createdTimestamp;
  delete copy.updatedTimestamp;
  delete copy.settingKey;
  return copy as T;
}

// ============================================================================
// PUBLIC CATALOG & INSTITUTIONAL SETTINGS
// ============================================================================

export async function fetchPublishedCourses(): Promise<Course[]> {
  const path = 'courses';
  try {
    const q = query(collection(db, path), where('isPublished', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => stripServerMeta<Course>(d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllCoursesAdmin(): Promise<Course[]> {
  const path = 'courses';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => stripServerMeta<Course>(d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertCourseDoc(course: Course, isNew: boolean): Promise<void> {
  if (!isNew) {
    return updateCourseDoc(course);
  }
  const id = sanitizeId(course.id, 'c');
  const path = `courses/${id}`;
  try {
    const clean = sanitizeCourseForFirestore({ ...course, id });
    await setDoc(doc(db, 'courses', id), {
      ...clean,
      createdTimestamp: serverTimestamp(),
      updatedTimestamp: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCourseDoc(course: Course): Promise<void> {
  const id = sanitizeId(course.id, 'c');
  const path = `courses/${id}`;
  try {
    const ref = doc(db, 'courses', id);
    const existingSnap = await getDoc(ref);
    const clean = sanitizeCourseForFirestore({ ...course, id });
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        ...clean,
        createdTimestamp: serverTimestamp(),
        updatedTimestamp: serverTimestamp(),
      });
    } else {
      const existingData = existingSnap.data();
      await setDoc(ref, {
        ...clean,
        createdAt: existingData.createdAt || clean.createdAt,
        createdTimestamp: existingData.createdTimestamp || serverTimestamp(),
        updatedTimestamp: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCourseDoc(courseId: string): Promise<void> {
  const id = sanitizeId(courseId, 'c');
  const path = `courses/${id}`;
  try {
    await deleteDoc(doc(db, 'courses', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchDiplomaDesignFromFirestore(): Promise<DiplomaDesignConfig | null> {
  const path = 'settings/diplomaDesign';
  try {
    const snap = await getDoc(doc(db, 'settings', 'diplomaDesign'));
    if (!snap.exists()) return null;
    return stripServerMeta<DiplomaDesignConfig>(snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveDiplomaDesignToFirestore(config: DiplomaDesignConfig): Promise<void> {
  const path = 'settings/diplomaDesign';
  try {
    const clean = sanitizeDiplomaDesignForFirestore(config);
    await setDoc(doc(db, 'settings', 'diplomaDesign'), {
      ...clean,
      updatedTimestamp: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchReminderConfigFromFirestore(): Promise<boolean | null> {
  const path = 'settings/reminderConfig';
  try {
    const snap = await getDoc(doc(db, 'settings', 'reminderConfig'));
    if (!snap.exists()) return null;
    return Boolean(snap.data().autoReminderEnabled);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveReminderConfigToFirestore(enabled: boolean): Promise<void> {
  const path = 'settings/reminderConfig';
  try {
    await setDoc(doc(db, 'settings', 'reminderConfig'), {
      settingKey: 'reminderConfig',
      autoReminderEnabled: enabled,
      updatedTimestamp: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ============================================================================
// USERS & IDENTITY RESOLUTION
// ============================================================================
// Recuperar únicamente estudiantes registrados y vinculados
// con Firebase Authentication.

export async function fetchExistingStudentProfile(
  uid: string,
  email: string
): Promise<User | null> {

  const cleanEmail = email.trim().toLowerCase();

  try {

    const studentQuery = query(
      collection(db, 'users'),
      where('ownerUid', '==', uid),
      limit(2)
    );

    const snapshot = await getDocs(studentQuery);

    if (snapshot.size !== 1) {
      return null;
    }

    const student = stripServerMeta<User>(
      snapshot.docs[0].data()
    );

    // Comprobar identidad y autorización
    if (
      student.ownerUid !== uid ||
      student.email?.trim().toLowerCase() !== cleanEmail ||
      student.role !== 'STUDENT'
    ) {
      return null;
    }

    return student;

  } catch (error) {

    console.error(
      'Error recuperando perfil de estudiante:',
      error
    );

    throw error;
  }
}
export async function fetchAllUsersAdmin(): Promise<User[]> {
  const path = 'users';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => stripServerMeta<User>(d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchUsersForCompany(companyId: string): Promise<User[]> {
  const path = 'users';
  try {
    const q = query(collection(db, path), where('companyId', '==', companyId), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => stripServerMeta<User>(d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function resolveOrCreateUserForGoogleAuth(
  uid: string,
  email: string,
  displayName: string,
  photoUrl: string,
  publishedCourseIds: string[]
): Promise<{ user: User; matchedCompany: Company | null; isNewUser?: boolean }> {
  const cleanEmail = email.trim().toLowerCase();
  const isBootstrapAdmin = cleanEmail === MASTER_ADMIN_EMAIL.toLowerCase();

  // 1. Check if this email matches a registered Company first (for B2B managers)
  let matchedCompany: Company | null = null;
  if (!isBootstrapAdmin) {
    try {
      const compQ = query(collection(db, 'companies'), where('email', '==', cleanEmail), limit(5));
      const compSnap = await getDocs(compQ);
      if (!compSnap.empty) {
        const compDoc = compSnap.docs[0];
        matchedCompany = stripServerMeta<Company>(compDoc.data());
        if (!matchedCompany.ownerUid) {
          await updateDoc(doc(db, 'companies', matchedCompany.id), {
            ownerUid: uid,
            updatedTimestamp: serverTimestamp(),
          });
          matchedCompany = { ...matchedCompany, ownerUid: uid };
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'companies');
    }
  }

  // 2. Check existing user doc by UID or email
  try {
    const directRef = doc(db, 'users', uid);
    const directSnap = await getDoc(directRef);
    if (directSnap.exists()) {
      return { user: stripServerMeta<User>(directSnap.data()), matchedCompany };
    }
  } catch {
    // Doc may not exist yet; proceed to email lookup
  }
// Buscar perfil existente vinculado al UID de Firebase
try {
  const ownerQuery = query(
    collection(db, 'users'),
    where('ownerUid', '==', uid),
    limit(1)
  );

  const ownerSnapshot = await getDocs(ownerQuery);

  if (!ownerSnapshot.empty) {
    const existingUser = stripServerMeta<User>(
      ownerSnapshot.docs[0].data()
    );

    return {
      user: existingUser,
      matchedCompany
    };
  }

} catch (error) {
  handleFirestoreError(
    error,
    OperationType.LIST,
    'users'
  );
}
  try {
    const byEmailQ = query(collection(db, 'users'), where('email', '==', cleanEmail), limit(5));
    const byEmailSnap = await getDocs(byEmailQ);
    if (!byEmailSnap.empty) {
      const existingDoc = byEmailSnap.docs[0];
      const existingUser = stripServerMeta<User>(existingDoc.data());
      if (!existingUser.ownerUid) {
        await updateDoc(doc(db, 'users', existingDoc.id), {
          ownerUid: uid,
          updatedTimestamp: serverTimestamp(),
        });
        return { user: { ...existingUser, ownerUid: uid }, matchedCompany };
      }
      return { user: existingUser, matchedCompany };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }

  // 3. Create new profile document under users/{uid}
  const role: User['role'] = isBootstrapAdmin
    ? 'ADMIN'
    : matchedCompany && matchedCompany.status === 'ACTIVE'
    ? 'COMPANY'
    : 'STUDENT';

  const newUser: User = {
    id: uid,
    ownerUid: uid,
    name: displayName || (matchedCompany ? matchedCompany.contactName : cleanEmail.split('@')[0]),
    email: cleanEmail,
    role,
    companyId: matchedCompany?.id,
    companyName: matchedCompany?.name,
    assignedCourseIds: role === 'STUDENT' ? publishedCourseIds.slice(0, 50) : undefined,
    avatarUrl: photoUrl || undefined,
    status: 'ACTIVE',
    createdAt: new Date().toISOString().split('T')[0],
  };

  const cleanPayload = sanitizeUserForFirestore(newUser, false);
  try {
    await setDoc(doc(db, 'users', uid), {
      ...cleanPayload,
      createdTimestamp: serverTimestamp(),
      updatedTimestamp: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${uid}`);
  }

  return { user: newUser, matchedCompany, isNewUser: true };
}

export async function createUserDoc(user: User): Promise<void> {
  const id = sanitizeId(user.id, 'usr');
  const path = `users/${id}`;
  try {
    const clean = sanitizeUserForFirestore({ ...user, id }, true);
    await setDoc(doc(db, 'users', id), {
      ...clean,
      createdTimestamp: serverTimestamp(),
      updatedTimestamp: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateUserDoc(user: User, isSelfProfileUpdate = false): Promise<void> {
  const id = sanitizeId(user.id, 'usr');
  const path = `users/${id}`;
  try {
    const ref = doc(db, 'users', id);
    if (isSelfProfileUpdate) {
      const updateFields = stripUndefined({
        name: clampStr(user.name, 150, 'Usuario'),
        avatarUrl: user.avatarUrl ? clampStr(user.avatarUrl, 200000) : undefined,
        jobTitle: user.jobTitle !== undefined ? clampStr(user.jobTitle, 120) : undefined,
        department: user.department !== undefined ? clampStr(user.department, 120) : undefined,
        phone: user.phone !== undefined ? clampStr(user.phone, 40) : undefined,
        location: user.location !== undefined ? clampStr(user.location, 150) : undefined,
        employeeId: user.employeeId !== undefined ? clampStr(user.employeeId, 64) : undefined,
        bio: user.bio !== undefined ? clampStr(user.bio, 600) : undefined,
        learningInterests: user.learningInterests?.slice(0, 20),
        notificationPreferences: user.notificationPreferences,
        updatedTimestamp: serverTimestamp(),
      });
      await updateDoc(ref, updateFields);
      return;
    }

    const existingSnap = await getDoc(ref);
    const clean = sanitizeUserForFirestore({ ...user, id }, true);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        ...clean,
        createdTimestamp: serverTimestamp(),
        updatedTimestamp: serverTimestamp(),
      });
    } else {
      const existingData = existingSnap.data();
      await setDoc(ref, {
        ...clean,
        createdAt: existingData.createdAt || clean.createdAt,
        createdTimestamp: existingData.createdTimestamp || serverTimestamp(),
        updatedTimestamp: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateStudentMembershipDoc(
  userId: string,
  status: 'ACTIVE' | 'INACTIVE',
  accessDuration: '4_DAYS_DEMO' | '1_MONTH' | '3_MONTHS' | '6_MONTHS' | '1_YEAR',
  accessExpiresAt: string
): Promise<void> {

  const id = sanitizeId(userId, 'usr');

  const path = `users/${id}`;

    // Validar el formato YYYY-MM-DD
  if (!/^\d{4}-\d{2}-\d{2}$/.test(accessExpiresAt)) {
    throw new Error('Fecha de vencimiento inválida.');
  }

  // Calcular el final del día en Honduras (UTC-6)
  const expirationDate = new Date(
    `${accessExpiresAt}T23:59:59-06:00`
  );

  // Comprobar que la fecha exista realmente
  if (isNaN(expirationDate.getTime())) {
    throw new Error('No se pudo calcular el vencimiento.');
  }

  const accessExpiresTimestamp = Timestamp.fromDate(expirationDate);

  try {
    await updateDoc(
      doc(db, 'users', id),
      {
        status,
        accessDuration,
        accessExpiresAt,
        accessExpiresTimestamp,
        updatedTimestamp: serverTimestamp(),
      }
    );
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      path
    );
  }
}

export async function deleteUserDoc(userId: string): Promise<void> {
  const id = sanitizeId(userId, 'usr');
  const path = `users/${id}`;
  try {
    await deleteDoc(doc(db, 'users', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// COMPANIES
// ============================================================================

export async function fetchAllCompaniesAdmin(): Promise<Company[]> {
  const path = 'companies';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => stripServerMeta<Company>(d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCompanyDoc(company: Company): Promise<void> {
  const id = sanitizeId(company.id, 'comp');
  const path = `companies/${id}`;
  try {
    const clean = sanitizeCompanyForFirestore({ ...company, id });
    await setDoc(doc(db, 'companies', id), {
      ...clean,
      createdTimestamp: serverTimestamp(),
      updatedTimestamp: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCompanyDoc(company: Company): Promise<void> {
  const id = sanitizeId(company.id, 'comp');
  const path = `companies/${id}`;
  try {
    const ref = doc(db, 'companies', id);
    const existingSnap = await getDoc(ref);
    const clean = sanitizeCompanyForFirestore({ ...company, id });
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        ...clean,
        createdTimestamp: serverTimestamp(),
        updatedTimestamp: serverTimestamp(),
      });
    } else {
      const existingData = existingSnap.data();
      await setDoc(ref, {
        ...clean,
        createdAt: existingData.createdAt || clean.createdAt,
        createdTimestamp: existingData.createdTimestamp || serverTimestamp(),
        updatedTimestamp: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCompanyDoc(companyId: string): Promise<void> {
  const id = sanitizeId(companyId, 'comp');
  const path = `companies/${id}`;
  try {
    await deleteDoc(doc(db, 'companies', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// ENROLLMENTS & CERTIFICATES
// ============================================================================

export async function fetchAllEnrollmentsAdmin(): Promise<Enrollment[]> {
  const path = 'enrollments';
  try {
    const q = query(collection(db, path), limit(300));
    const snap = await getDocs(q);
    return snap.docs.map((d) => stripServerMeta<Enrollment>(d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchEnrollmentsForCompany(companyId: string): Promise<Enrollment[]> {
  const path = 'enrollments';
  try {
    const q = query(collection(db, path), where('companyId', '==', companyId), limit(300));
    const snap = await getDocs(q);
    return snap.docs.map((d) => stripServerMeta<Enrollment>(d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMyEnrollments(uid: string, email: string): Promise<Enrollment[]> {
  const path = 'enrollments';
  try {
    const byUidQ = query(collection(db, path), where('ownerUid', '==', uid), limit(100));
    const byEmailQ = query(collection(db, path), where('studentEmail', '==', email.toLowerCase()), limit(100));
    const [uidSnap, emailSnap] = await Promise.all([getDocs(byUidQ), getDocs(byEmailQ)]);
    const map = new Map<string, Enrollment>();
    uidSnap.docs.forEach((d) => map.set(d.id, stripServerMeta<Enrollment>(d.data())));
    emailSnap.docs.forEach((d) => map.set(d.id, stripServerMeta<Enrollment>(d.data())));
    return Array.from(map.values());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertEnrollmentDoc(
  enrollment: Enrollment,
  fallbackOwnerUid?: string
): Promise<void> {

  const id = sanitizeId(enrollment.id, 'enr');
  const path = `enrollments/${id}`;

  try {
    const currentUid = auth.currentUser?.uid;

    if (!currentUid) {
      throw new Error('Debes iniciar sesión para guardar tu avance.');
    }

    const ownerUid = enrollment.ownerUid || fallbackOwnerUid;

    if (ownerUid !== currentUid) {
      throw new Error('La inscripción no corresponde al usuario autenticado.');
    }

    const ref = doc(db, 'enrollments', id);
    const existingSnap = await getDoc(ref);

    const clean = sanitizeEnrollmentForFirestore({
      ...enrollment,
      id,
      ownerUid: currentUid,
    });

    if (!existingSnap.exists()) {

      // Crear inscripción sin calificaciones ni certificados
      const {
        evaluationScore,
        evaluationStatus,
        evaluationDate,
        certificateId,
        ...studentEnrollment
      } = clean;

      await setDoc(ref, {
        ...studentEnrollment,
        createdTimestamp: serverTimestamp(),
        updatedTimestamp: serverTimestamp(),
      });

    } else {

      // Verificar que la inscripción pertenece al estudiante
      const existingData = existingSnap.data();

      if (
        existingData.ownerUid !== currentUid &&
        existingData.studentEmail?.toLowerCase() !==
          auth.currentUser?.email?.toLowerCase()
      ) {
        throw new Error(
          'No tienes autorización para modificar esta inscripción.'
        );
      }

      // Actualizar únicamente el progreso académico
      await updateDoc(ref, {
        ownerUid: currentUid,
        status: clean.status,
        progressPercentage: clean.progressPercentage,
        completedLessonIds: clean.completedLessonIds,
        updatedTimestamp: serverTimestamp(),
      });
    }

  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      path
    );
  }
}

export async function fetchAllCertificatesAdmin(): Promise<Certificate[]> {
  const path = 'certificates';
  try {
    const q = query(collection(db, path), limit(300));
    const snap = await getDocs(q);
    return snap.docs.map((d) => stripServerMeta<Certificate>(d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchCertificatesForCompany(companyId: string): Promise<Certificate[]> {
  const path = 'certificates';
  try {
    const q = query(collection(db, path), where('companyId', '==', companyId), limit(300));
    const snap = await getDocs(q);
    return snap.docs.map((d) => stripServerMeta<Certificate>(d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMyCertificates(uid: string, email: string): Promise<Certificate[]> {
  const path = 'certificates';
  try {
    const byUidQ = query(collection(db, path), where('ownerUid', '==', uid), limit(100));
    const byEmailQ = query(collection(db, path), where('studentEmail', '==', email.toLowerCase()), limit(100));
    const [uidSnap, emailSnap] = await Promise.all([getDocs(byUidQ), getDocs(byEmailQ)]);
    const map = new Map<string, Certificate>();
    uidSnap.docs.forEach((d) => map.set(d.id, stripServerMeta<Certificate>(d.data())));
    emailSnap.docs.forEach((d) => map.set(d.id, stripServerMeta<Certificate>(d.data())));
    return Array.from(map.values());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertCertificateDoc(cert: Certificate, fallbackOwnerUid?: string): Promise<void> {
  const id = sanitizeId(cert.id, 'cert');
  const path = `certificates/${id}`;
  try {
    const ref = doc(db, 'certificates', id);
    const existingSnap = await getDoc(ref);
    const ownerUid = cert.ownerUid || fallbackOwnerUid || auth.currentUser?.uid;
    const clean = sanitizeCertificateForFirestore({ ...cert, id, ownerUid });

    if (!existingSnap.exists()) {
      await setDoc(ref, {
        ...clean,
        createdTimestamp: serverTimestamp(),
        updatedTimestamp: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        studentName: clean.studentName,
        ownerUid: clean.ownerUid,
        updatedTimestamp: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ============================================================================
// TRAINING REQUESTS (B2B & 4-DAY DEMO)
// ============================================================================

export async function fetchAllTrainingRequestsAdmin(): Promise<TrainingRequest[]> {
  const path = 'trainingRequests';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => stripServerMeta<TrainingRequest>(d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchTrainingRequestsForCompany(companyId: string): Promise<TrainingRequest[]> {
  const path = 'trainingRequests';
  try {
    const q = query(collection(db, path), where('companyId', '==', companyId), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => stripServerMeta<TrainingRequest>(d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createTrainingRequestDoc(req: TrainingRequest, ownerUid: string): Promise<void> {
  const id = sanitizeId(req.id, 'req');
  const path = `trainingRequests/${id}`;
  try {
    const clean = sanitizeTrainingRequestForFirestore({ ...req, id }, ownerUid);
    await setDoc(doc(db, 'trainingRequests', id), {
      ...clean,
      createdTimestamp: serverTimestamp(),
      updatedTimestamp: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTrainingRequestDoc(req: TrainingRequest): Promise<void> {
  const id = sanitizeId(req.id, 'req');
  const path = `trainingRequests/${id}`;
  try {
    const ref = doc(db, 'trainingRequests', id);
    const existingSnap = await getDoc(ref);
    const fallbackOwner = existingSnap.exists()
      ? existingSnap.data().ownerUid
      : auth.currentUser?.uid || 'admin';
    const clean = sanitizeTrainingRequestForFirestore({ ...req, id }, fallbackOwner);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        ...clean,
        createdTimestamp: serverTimestamp(),
        updatedTimestamp: serverTimestamp(),
      });
    } else {
      const existingData = existingSnap.data();
      await setDoc(ref, {
        ...clean,
        ownerUid: existingData.ownerUid || clean.ownerUid,
        createdAt: existingData.createdAt || clean.createdAt,
        createdTimestamp: existingData.createdTimestamp || serverTimestamp(),
        updatedTimestamp: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeTrainingRequestsAdmin(
  onData: (reqs: TrainingRequest[]) => void
): Unsubscribe {
  const path = 'trainingRequests';
  const q = query(collection(db, path), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => stripServerMeta<TrainingRequest>(d.data())));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

// ============================================================================
// COMMERCIAL QUOTES, EMAIL CAMPAIGNS & REMINDER LOGS (ADMIN ONLY)
// ============================================================================

export async function fetchQuotesAdmin(): Promise<CommercialQuote[]> {
  const path = 'quotes';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => stripServerMeta<CommercialQuote>(d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveQuoteDoc(quote: CommercialQuote): Promise<void> {
  const id = sanitizeId(quote.id, 'quote');
  const path = `quotes/${id}`;
  try {
    const ref = doc(db, 'quotes', id);
    const existingSnap = await getDoc(ref);
    const clean = sanitizeQuoteForFirestore({ ...quote, id });
    await setDoc(ref, {
      ...clean,
      createdTimestamp: existingSnap.exists()
        ? existingSnap.data().createdTimestamp || serverTimestamp()
        : serverTimestamp(),
      updatedTimestamp: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchEmailCampaignsAdmin(): Promise<EmailCampaign[]> {
  const path = 'emailCampaigns';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => stripServerMeta<EmailCampaign>(d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveEmailCampaignDoc(campaign: EmailCampaign): Promise<void> {
  const id = sanitizeId(campaign.id, 'camp');
  const path = `emailCampaigns/${id}`;
  try {
    const ref = doc(db, 'emailCampaigns', id);
    const existingSnap = await getDoc(ref);
    const clean = sanitizeEmailCampaignForFirestore({ ...campaign, id });
    await setDoc(ref, {
      ...clean,
      createdTimestamp: existingSnap.exists()
        ? existingSnap.data().createdTimestamp || serverTimestamp()
        : serverTimestamp(),
      updatedTimestamp: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchReminderLogsAdmin(): Promise<ReminderLogEntry[]> {
  const path = 'reminderLogs';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => stripServerMeta<ReminderLogEntry>(d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createReminderLogsBatch(entries: ReminderLogEntry[]): Promise<void> {
  const path = 'reminderLogs';
  try {
    const batch = writeBatch(db);
    entries.slice(0, 50).forEach((entry) => {
      const id = sanitizeId(entry.id, 'rem');
      batch.set(doc(db, 'reminderLogs', id), {
        id,
        targetId: sanitizeId(entry.targetId, 'target'),
        targetName: clampStr(entry.targetName, 200, 'Usuario'),
        targetType: entry.targetType,
        email: clampStr(entry.email, 200, ''),
        sentAt: clampStr(entry.sentAt, 60, ''),
        daysRemainingAtSend: Number(entry.daysRemainingAtSend) || 0,
        type: entry.type,
        createdTimestamp: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ============================================================================
// EXPLICIT ONE-TIME DEMO SEEDING (ADMIN ACTION ONLY, BATCHED)
// ============================================================================

export async function seedLmsCatalogAndDemoData(params: {
  courses: Course[];
  companies: Company[];
  users: User[];
  enrollments: Enrollment[];
  certificates: Certificate[];
  trainingRequests: TrainingRequest[];
  diplomaDesign: DiplomaDesignConfig;
}): Promise<void> {
  const uid = auth.currentUser?.uid || 'admin';
  const batch1 = writeBatch(db);

  // 1. Seed Diploma Design
  const designClean = sanitizeDiplomaDesignForFirestore(params.diplomaDesign);
  batch1.set(doc(db, 'settings', 'diplomaDesign'), {
    ...designClean,
    updatedTimestamp: serverTimestamp(),
  });

  // 2. Seed Courses
  params.courses.slice(0, 10).forEach((course) => {
    const id = sanitizeId(course.id, 'c');
    batch1.set(doc(db, 'courses', id), {
      ...sanitizeCourseForFirestore({ ...course, id }),
      createdTimestamp: serverTimestamp(),
      updatedTimestamp: serverTimestamp(),
    });
  });

  // 3. Seed Companies
  params.companies.slice(0, 10).forEach((comp) => {
    const id = sanitizeId(comp.id, 'comp');
    batch1.set(doc(db, 'companies', id), {
      ...sanitizeCompanyForFirestore({ ...comp, id }),
      createdTimestamp: serverTimestamp(),
      updatedTimestamp: serverTimestamp(),
    });
  });

  // 4. Seed Users (omitting Admin password)
  params.users.slice(0, 15).forEach((u) => {
    const id = sanitizeId(u.id, 'usr');
    batch1.set(doc(db, 'users', id), {
      ...sanitizeUserForFirestore({ ...u, id }, true),
      createdTimestamp: serverTimestamp(),
      updatedTimestamp: serverTimestamp(),
    });
  });

  try {
    await batch1.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batchSeedStage1');
  }

  const batch2 = writeBatch(db);

  // 5. Seed Enrollments (depends on /courses existing)
  params.enrollments.slice(0, 20).forEach((enr) => {
    const id = sanitizeId(enr.id, 'enr');
    const matchedUser = params.users.find((u) => u.id === enr.userId);
    batch2.set(doc(db, 'enrollments', id), {
      ...sanitizeEnrollmentForFirestore({
        ...enr,
        id,
        studentEmail: matchedUser?.email.toLowerCase(),
        companyId: matchedUser?.companyId,
      }),
      createdTimestamp: serverTimestamp(),
      updatedTimestamp: serverTimestamp(),
    });
  });

  // 6. Seed Certificates (depends on /courses existing)
  params.certificates.slice(0, 20).forEach((cert) => {
    const id = sanitizeId(cert.id, 'cert');
    const matchedUser = params.users.find((u) => u.id === cert.userId);
    batch2.set(doc(db, 'certificates', id), {
      ...sanitizeCertificateForFirestore({
        ...cert,
        id,
        studentEmail: matchedUser?.email.toLowerCase(),
        companyId: matchedUser?.companyId,
      }),
      createdTimestamp: serverTimestamp(),
      updatedTimestamp: serverTimestamp(),
    });
  });

  // 7. Seed Training Requests
  params.trainingRequests.slice(0, 10).forEach((req) => {
    const id = sanitizeId(req.id, 'req');
    batch2.set(doc(db, 'trainingRequests', id), {
      ...sanitizeTrainingRequestForFirestore({ ...req, id }, uid),
      createdTimestamp: serverTimestamp(),
      updatedTimestamp: serverTimestamp(),
    });
  });

  try {
    await batch2.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batchSeedStage2');
  }
}
