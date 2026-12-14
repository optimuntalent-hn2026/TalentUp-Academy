import React, { useState, useEffect, useMemo } from 'react';
import { 
  Clock, 
  CalendarClock, 
  Mail, 
  Send, 
  CheckCircle2, 
  AlertTriangle, 
  Building2, 
  Users, 
  Sparkles, 
  Search, 
  Filter, 
  ExternalLink, 
  RefreshCw, 
  ChevronDown, 
  ChevronUp, 
  X, 
  Eye, 
  History, 
  Check, 
  Calendar,
  ShieldAlert,
  ArrowRight
} from 'lucide-react';
import { User, Company, AccessPeriod } from '../types';
import { 
  formatSpanishDate, 
  getAccessRemainingStatus, 
  formatAccessPeriodLabel, 
  calculateExpirationDate, 
  formatDateToISO 
} from '../utils/dateUtils';
import { useFirebase } from '../context/FirebaseContext';
import {
  fetchReminderConfigFromFirestore,
  saveReminderConfigToFirestore,
  fetchReminderLogsAdmin,
  createReminderLogsBatch,
  ReminderLogEntry,
} from '../services/firestoreLmsService';
import { sendAutomatedEmail, PLATFORM_URL } from '../services/emailService';

export interface SentReminderRecord {
  id: string;
  targetId: string;
  targetName: string;
  targetType: 'STUDENT' | 'COMPANY';
  email: string;
  planLabel: string;
  expirationDate: string;
  daysRemaining: number;
  sentAt: string;
  trigger: 'AUTOMATIC_10_DAYS' | 'MANUAL_ADMIN';
  status: 'DELIVERED';
}

interface ExpiringAccessManagerProps {
  users: User[];
  companies: Company[];
  onUpdateUser?: (user: User) => void;
  onUpdateCompany?: (company: Company) => void;
  initialFilter?: 'ALL' | 'STUDENTS' | 'COMPANIES' | 'CRITICAL_10_DAYS';
  compact?: boolean;
  onNotifyToast?: (msg: string, type?: 'success' | 'error') => void;
}

export const ExpiringAccessManager: React.FC<ExpiringAccessManagerProps> = ({
  users,
  companies,
  onUpdateUser,
  onUpdateCompany,
  initialFilter = 'ALL',
  compact = false,
  onNotifyToast,
}) => {
  // WhatsApp Contact for renewals
  const WHATSAPP_NUMBER = '50487901466';

  // State: Filter by type
  const [filterType, setFilterType] = useState<'ALL' | 'CRITICAL_10_DAYS' | 'STUDENTS' | 'COMPANIES' | 'NOTIFIED'>(initialFilter);
  const [searchQuery, setSearchQuery] = useState('');

  // Automatic Email Reminder Settings
  const [isAutoReminderActive, setIsAutoReminderActive] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('optimum_auto_reminder_enabled');
      return saved !== null ? saved === 'true' : true; // Default enabled
    }
    return true;
  });

  // Sent Reminders Audit Log
  const [sentReminders, setSentReminders] = useState<SentReminderRecord[]>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('optimum_sent_reminders_log');
        if (saved) return JSON.parse(saved);
      } catch (e) {
        console.error('Error loading sent reminders log', e);
      }
    }
    return [];
  });

  const { isVerifiedAdminUser } = useFirebase();

  useEffect(() => {
    if (!isVerifiedAdminUser) return;
    let cancelled = false;
    fetchReminderConfigFromFirestore()
      .then((enabled) => {
        if (!cancelled && enabled !== null) {
          setIsAutoReminderActive(enabled);
          if (typeof window !== 'undefined') {
            localStorage.setItem('optimum_auto_reminder_enabled', String(enabled));
          }
        }
      })
      .catch((err) => console.error('Error loading reminder config from Firestore:', err));

    fetchReminderLogsAdmin()
      .then((logs) => {
        if (!cancelled && logs.length > 0) {
          const mapped: SentReminderRecord[] = logs.map((l) => ({
            id: l.id,
            targetId: l.targetId,
            targetName: l.targetName,
            targetType: l.targetType,
            email: l.email,
            planLabel: 'Membresía LMS',
            expirationDate: '',
            daysRemaining: l.daysRemainingAtSend,
            sentAt: l.sentAt,
            trigger: l.type === 'AUTO_10_DAYS' ? 'AUTOMATIC_10_DAYS' : 'MANUAL_ADMIN',
            status: 'DELIVERED',
          }));
          setSentReminders(mapped);
        }
      })
      .catch((err) => console.error('Error loading reminder logs from Firestore:', err));

    return () => {
      cancelled = true;
    };
  }, [isVerifiedAdminUser]);

  // Save auto-reminder state
  const handleToggleAutoReminder = (enabled: boolean) => {
    setIsAutoReminderActive(enabled);
    if (typeof window !== 'undefined') {
      localStorage.setItem('optimum_auto_reminder_enabled', String(enabled));
    }
    if (isVerifiedAdminUser) {
      saveReminderConfigToFirestore(enabled).catch((err) =>
        console.error('Error saving reminder config to Firestore:', err)
      );
    }
    if (onNotifyToast) {
      onNotifyToast(
        enabled 
          ? 'Sistema de envío automático activado: se enviarán recordatorios por correo a quienes falten 10 días para vencer.' 
          : 'Sistema de envío automático pausado.'
      );
    }
  };

  // Save sent reminders log to localStorage & Firestore
  const saveSentReminders = (newLog: SentReminderRecord[], newlyCreatedEntries: SentReminderRecord[] = []) => {
    setSentReminders(newLog);
    if (typeof window !== 'undefined') {
      localStorage.setItem('optimum_sent_reminders_log', JSON.stringify(newLog));
    }
    if (isVerifiedAdminUser && newlyCreatedEntries.length > 0) {
      const firestoreEntries: ReminderLogEntry[] = newlyCreatedEntries.map((r) => ({
        id: r.id,
        targetId: r.targetId,
        targetName: r.targetName,
        targetType: r.targetType,
        email: r.email,
        sentAt: r.sentAt,
        daysRemainingAtSend: r.daysRemaining,
        type: r.trigger === 'AUTOMATIC_10_DAYS' ? 'AUTO_10_DAYS' : 'MANUAL',
      }));
      createReminderLogsBatch(firestoreEntries).catch((err) =>
        console.error('Error saving reminder logs batch to Firestore:', err)
      );
    }
  };

  // Modals state
  const [previewEmailTarget, setPreviewEmailTarget] = useState<{
    id: string;
    name: string;
    type: 'STUDENT' | 'COMPANY';
    email: string;
    expirationDate: string;
    daysRemaining: number;
    planLabel: string;
  } | null>(null);

  const [renewingTarget, setRenewingTarget] = useState<{
    id: string;
    name: string;
    type: 'STUDENT' | 'COMPANY';
    currentPeriod: AccessPeriod;
    currentExpiry: string;
  } | null>(null);
  const [selectedRenewPeriod, setSelectedRenewPeriod] = useState<AccessPeriod>('6_MONTHS');

  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showConfigTemplateModal, setShowConfigTemplateModal] = useState(false);

  // Template custom fields
  const [emailSubjectTemplate, setEmailSubjectTemplate] = useState(
    '[Recordatorio de Renovación] Tu membresía de capacitación en TalentUp Academy by Optimun Talent vence en {DIAS} días'
  );
  const [emailCustomNote, setEmailCustomNote] = useState(
    'Para garantizar la continuidad de tu formación, conservar el acceso a tus clases grabadas y poder emitir tus diplomas oficiales, te recomendamos gestionar tu renovación con anticipación.'
  );

  // Unify expiring users and companies
  const allExpiringEntries = useMemo(() => {
    const list: Array<{
      id: string;
      name: string;
      type: 'STUDENT' | 'COMPANY';
      email: string;
      subtitle: string;
      accessDuration: AccessPeriod;
      accessExpiresAt?: string;
      daysRemaining: number;
      isExpired: boolean;
      isWithin10Days: boolean;
      label: string;
      badgeClass: string;
      rawUser?: User;
      rawCompany?: Company;
    }> = [];

    // Process students
    users
      .filter(u => u.role === 'STUDENT' && u.accessExpiresAt)
      .forEach(user => {
        const status = getAccessRemainingStatus(user.accessExpiresAt);
        list.push({
          id: user.id,
          name: user.name,
          type: 'STUDENT',
          email: user.email,
          subtitle: user.companyName ? `Empresa: ${user.companyName}` : (user.department || 'Estudiante Independiente'),
          accessDuration: user.accessDuration || '6_MONTHS',
          accessExpiresAt: user.accessExpiresAt,
          daysRemaining: status.daysRemaining,
          isExpired: status.isExpired,
          isWithin10Days: status.isWithin10Days,
          label: status.label,
          badgeClass: status.badgeClass,
          rawUser: user,
        });
      });

    // Process companies
    companies
      .filter(c => c.accessExpiresAt)
      .forEach(comp => {
        const status = getAccessRemainingStatus(comp.accessExpiresAt);
        list.push({
          id: comp.id,
          name: comp.name,
          type: 'COMPANY',
          email: comp.email,
          subtitle: `Contacto: ${comp.contactName} (${comp.maxCollaborators} colaboradores)`,
          accessDuration: comp.accessDuration || '1_YEAR',
          accessExpiresAt: comp.accessExpiresAt,
          daysRemaining: status.daysRemaining,
          isExpired: status.isExpired,
          isWithin10Days: status.isWithin10Days,
          label: status.label,
          badgeClass: status.badgeClass,
          rawCompany: comp,
        });
      });

    // Sort: items expiring soonest first (including urgent <= 10 days at top)
    return list.sort((a, b) => a.daysRemaining - b.daysRemaining);
  }, [users, companies]);

  // Accounts that trigger the 10-day renewal rule (0 <= daysRemaining <= 10)
  const critical10DaysEntries = useMemo(() => {
    return allExpiringEntries.filter(item => item.isWithin10Days);
  }, [allExpiringEntries]);

  // Check if an item has been notified recently (last 7 days)
  const getLatestSentReminder = (targetId: string): SentReminderRecord | undefined => {
    return sentReminders
      .filter(r => r.targetId === targetId)
      .sort((a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime())[0];
  };

  // Run automatic batch dispatch for all accounts with <= 10 days left
  const handleRunAutomaticDispatch = async (isSilent = false) => {
    const formattedDate = new Date().toLocaleString('es-ES', { 
      day: 'numeric', 
      month: 'short', 
      year: 'numeric', 
      hour: '2-digit', 
      minute: '2-digit' 
    });

    const pendingCritical = critical10DaysEntries.filter(item => {
      const latest = getLatestSentReminder(item.id);
      if (!latest) return true;
      // If already sent more than 5 days ago and still within <= 10 days, allow re-notification
      const diffMs = new Date().getTime() - new Date(latest.sentAt).getTime();
      const diffDays = diffMs / (1000 * 60 * 60 * 24);
      return diffDays > 5;
    });

    if (pendingCritical.length === 0) {
      if (!isSilent && onNotifyToast) {
        onNotifyToast('Todos los usuarios y empresas que vencen en los próximos 10 días ya tienen su recordatorio al día.', 'success');
      }
      return;
    }

    const newRecords: SentReminderRecord[] = pendingCritical.map(item => ({
      id: `rem-${Date.now()}-${item.id}`,
      targetId: item.id,
      targetName: item.name,
      targetType: item.type,
      email: item.email,
      planLabel: formatAccessPeriodLabel(item.accessDuration),
      expirationDate: item.accessExpiresAt || '',
      daysRemaining: item.daysRemaining,
      sentAt: formattedDate,
      trigger: 'AUTOMATIC_10_DAYS',
      status: 'DELIVERED',
    }));

    const updatedLog = [...newRecords, ...sentReminders];
    saveSentReminders(updatedLog, newRecords);

    let sentOk = 0;
    let sentFail = 0;
    let lastError = '';

    for (const item of pendingCritical) {
      const subject = emailSubjectTemplate.replace('{DIAS}', String(item.daysRemaining));
      const message = `Estimado/a ${item.name},\n\n` +
        `Te recordamos desde TalentUp Academy by Optimun Talent que tu membresía (${formatAccessPeriodLabel(item.accessDuration)}) vence el ${formatSpanishDate(item.accessExpiresAt)} (${item.daysRemaining} días restantes).\n\n` +
        `${emailCustomNote}\n\n` +
        `Ingresa a la plataforma en: ${PLATFORM_URL}\n\n` +
        `Atentamente,\nDirección Académica | TalentUp Academy by Optimun Talent\nWhatsApp: +504 8790-1466`;

      try {
        const res = await sendAutomatedEmail({
          to_email: item.email,
          user_name: item.name,
          subject,
          message,
        });
        if (res.success) {
          sentOk += 1;
        } else {
          sentFail += 1;
          lastError = res.error || 'Error al enviar';
        }
      } catch (err: any) {
        sentFail += 1;
        lastError = err?.message || 'Error inesperado';
      }
    }

    if (onNotifyToast && !isSilent) {
      if (sentFail === 0) {
        onNotifyToast(
          `¡Envío automático completado! Se enviaron ${sentOk} correos de recordatorio por EmailJS.`,
          'success'
        );
      } else {
        onNotifyToast(
          `Recordatorios procesados (${sentOk} enviados, ${sentFail} con error: ${lastError}).`,
          'error'
        );
      }
    }
  };

  // Trigger auto-check once on component mount if enabled
  useEffect(() => {
    if (isAutoReminderActive && critical10DaysEntries.length > 0) {
      // Find items needing automatic reminder
      const unnotified = critical10DaysEntries.filter(item => !getLatestSentReminder(item.id));
      if (unnotified.length > 0) {
        // Auto-run silently
        void handleRunAutomaticDispatch(true);
      }
    }
  }, [isAutoReminderActive]);

  // Send single reminder email
  const handleSendSingleEmail = async (entry: typeof allExpiringEntries[0]) => {
    const formattedDate = new Date().toLocaleString('es-ES', { 
      day: 'numeric', 
      month: 'short', 
      year: 'numeric', 
      hour: '2-digit', 
      minute: '2-digit' 
    });

    const record: SentReminderRecord = {
      id: `rem-${Date.now()}-${entry.id}`,
      targetId: entry.id,
      targetName: entry.name,
      targetType: entry.type,
      email: entry.email,
      planLabel: formatAccessPeriodLabel(entry.accessDuration),
      expirationDate: entry.accessExpiresAt || '',
      daysRemaining: entry.daysRemaining,
      sentAt: formattedDate,
      trigger: 'MANUAL_ADMIN',
      status: 'DELIVERED',
    };

    saveSentReminders([record, ...sentReminders], [record]);
    setPreviewEmailTarget(null);

    const subject = emailSubjectTemplate.replace('{DIAS}', String(entry.daysRemaining));
    const message = `Estimado/a ${entry.name},\n\n` +
      `Te contactamos de TalentUp Academy by Optimun Talent para recordarte que tu acceso (${formatAccessPeriodLabel(entry.accessDuration)}) tiene fecha límite el ${formatSpanishDate(entry.accessExpiresAt)} (${entry.daysRemaining} días restantes).\n\n` +
      `${emailCustomNote}\n\n` +
      `Ingresa a la plataforma en: ${PLATFORM_URL}\n\n` +
      `Atentamente,\nDirección Académica | TalentUp Academy by Optimun Talent\nWhatsApp: +504 8790-1466`;

    try {
      const res = await sendAutomatedEmail({
        to_email: entry.email,
        user_name: entry.name,
        subject,
        message,
      });
      if (onNotifyToast) {
        if (res.success) {
          onNotifyToast(`Correo de recordatorio de renovación enviado con éxito a ${entry.email}.`, 'success');
        } else {
          onNotifyToast(`Recordatorio registrado, pero hubo un error al enviar a ${entry.email}: ${res.error || 'Error EmailJS'}`, 'error');
        }
      }
    } catch (err: any) {
      onNotifyToast?.(`Recordatorio registrado, pero falló el envío de correo: ${err?.message || 'Error inesperado'}`, 'error');
    }
  };

  // Generate WhatsApp renewal link
  const getWhatsAppRenewalUrl = (item: typeof allExpiringEntries[0]) => {
    const daysText = item.daysRemaining <= 0 
      ? 'ha expirado' 
      : `vence en ${item.daysRemaining} día${item.daysRemaining === 1 ? '' : 's'} (el ${formatSpanishDate(item.accessExpiresAt)})`;
    
    let text = `¡Hola ${item.name}! 👋\n\n`;
    text += `Te contactamos de la Dirección Académica de *TalentUp Academy by Optimun Talent*.\n\n`;
    text += `Te recordamos que tu acceso al portal de capacitación (${formatAccessPeriodLabel(item.accessDuration)}) *${daysText}*.\n\n`;
    text += `Queremos brindarte asistencia para coordinar la renovación de tu membresía y que continúes disfrutando de tus clases virtuales y diplomas con validez oficial sin interrupciones.\n\n`;
    text += `¿Deseas que te enviemos las opciones de renovación disponibles? ¡Quedamos atentos! 🎓`;

    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
  };

  // Handle access renewal action
  const handleExecuteRenewal = () => {
    if (!renewingTarget) return;

    // Calculate new expiration date from today or from current expiry
    const baseDate = new Date();
    const newExpiryDate = calculateExpirationDate(baseDate, selectedRenewPeriod);
    const newExpiryISO = formatDateToISO(newExpiryDate);

    if (renewingTarget.type === 'STUDENT' && onUpdateUser) {
      const userToUpdate = users.find(u => u.id === renewingTarget.id);
      if (userToUpdate) {
        onUpdateUser({
          ...userToUpdate,
          accessDuration: selectedRenewPeriod,
          accessExpiresAt: newExpiryISO,
          status: 'ACTIVE',
        });
      }
    } else if (renewingTarget.type === 'COMPANY' && onUpdateCompany) {
      const companyToUpdate = companies.find(c => c.id === renewingTarget.id);
      if (companyToUpdate) {
        onUpdateCompany({
          ...companyToUpdate,
          accessDuration: selectedRenewPeriod,
          accessExpiresAt: newExpiryISO,
          status: 'ACTIVE',
        });
      }
    }

    if (onNotifyToast) {
      onNotifyToast(
        `Acceso renovado exitosamente para ${renewingTarget.name}. Nueva fecha de vencimiento: ${formatSpanishDate(newExpiryISO)}.`
      );
    }

    setRenewingTarget(null);
  };

  // Filtered entries
  const filteredEntries = useMemo(() => {
    return allExpiringEntries.filter(item => {
      // Filter Type
      if (filterType === 'CRITICAL_10_DAYS' && !item.isWithin10Days) return false;
      if (filterType === 'STUDENTS' && item.type !== 'STUDENT') return false;
      if (filterType === 'COMPANIES' && item.type !== 'COMPANY') return false;
      if (filterType === 'NOTIFIED') {
        const sent = getLatestSentReminder(item.id);
        if (!sent) return false;
      }

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = item.name.toLowerCase().includes(q);
        const matchesEmail = item.email.toLowerCase().includes(q);
        const matchesSubtitle = item.subtitle.toLowerCase().includes(q);
        if (!matchesName && !matchesEmail && !matchesSubtitle) return false;
      }

      return true;
    });
  }, [allExpiringEntries, filterType, searchQuery, sentReminders]);

  return (
    <div className="space-y-6">
      
      {/* ============================================================== */}
      {/* 1. HERO AUTOMATION & CONTROL PANEL BANNER                       */}
      {/* ============================================================== */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-6 sm:p-7 text-white shadow-xl border border-indigo-900/40 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-amber-400 text-slate-950 shadow-sm">
                <Clock className="w-3.5 h-3.5 fill-slate-950" />
                Control de Vencimientos LMS
              </span>
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                isAutoReminderActive 
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30' 
                  : 'bg-slate-700/50 text-slate-300 border-slate-600'
              }`}>
                <span className={`w-2 h-2 rounded-full ${isAutoReminderActive ? 'bg-emerald-400 animate-pulse' : 'bg-slate-400'}`} />
                {isAutoReminderActive ? 'Recordatorios Automáticos Activos' : 'Envío Automático en Pausa'}
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Monitoreo de Cuentas Próximas a Vencer & Recordatorios de Renovación
            </h2>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Supervisa la vigencia de acceso para estudiantes y empresas. El sistema cuenta con 
              <strong> regla de envío automático de correo 10 días antes del vencimiento</strong> para 
              notificar preventivamente y coordinar renovaciones de membresías.
            </p>
          </div>

          {/* Quick Automation Actions Box */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/15 flex flex-col gap-3 min-w-[280px]">
            <div className="flex items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-white block">Envío Automático (10 días)</span>
                <span className="text-[11px] text-slate-300">Notificar a los 10 días restantes</span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={isAutoReminderActive}
                  onChange={(e) => handleToggleAutoReminder(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
              </label>
            </div>

            <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => handleRunAutomaticDispatch(false)}
                className="flex-1 py-2 px-3 bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-slate-950 font-black text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                title="Despachar inmediatamente los correos a todas las cuentas que vencen en 10 días o menos"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Ejecutar Envío Masivo</span>
              </button>

              <button
                type="button"
                onClick={() => setShowConfigTemplateModal(true)}
                className="py-2 px-2.5 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl border border-white/15 transition-all flex items-center justify-center cursor-pointer"
                title="Ver y configurar plantilla de correo"
              >
                <Eye className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setShowHistoryModal(true)}
                className="py-2 px-2.5 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl border border-white/15 transition-all flex items-center justify-center cursor-pointer"
                title="Ver historial de correos enviados"
              >
                <History className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 2. STATS KPI CARDS                                             */}
      {/* ============================================================== */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Critical <= 10 Days */}
        <div 
          onClick={() => setFilterType('CRITICAL_10_DAYS')}
          className={`p-5 rounded-2xl border transition-all cursor-pointer ${
            filterType === 'CRITICAL_10_DAYS'
              ? 'bg-amber-500/10 border-amber-500 shadow-md ring-2 ring-amber-500/20'
              : 'bg-white border-slate-200 hover:border-amber-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-800 uppercase tracking-wider">
              Vencen en ≤ 10 Días
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-black text-amber-600">{critical10DaysEntries.length}</span>
            <span className="text-xs text-amber-700 font-semibold">Cuentas en rango</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Objetivo prioritario para envío de recordatorio automático
          </p>
        </div>

        {/* Card 2: Expiring in 11 - 30 days */}
        <div 
          onClick={() => setFilterType('ALL')}
          className={`p-5 rounded-2xl border transition-all cursor-pointer ${
            filterType === 'ALL'
              ? 'bg-indigo-50 border-indigo-400 shadow-md ring-2 ring-indigo-500/20'
              : 'bg-white border-slate-200 hover:border-indigo-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-indigo-800 uppercase tracking-wider">
              Total Monitoreados
            </span>
            <Users className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-black text-indigo-600">{allExpiringEntries.length}</span>
            <span className="text-xs text-slate-500 font-medium">cuentas activas</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Estudiantes y empresas con vigencia configurada
          </p>
        </div>

        {/* Card 3: Dispatched Reminders */}
        <div 
          onClick={() => setFilterType('NOTIFIED')}
          className={`p-5 rounded-2xl border transition-all cursor-pointer ${
            filterType === 'NOTIFIED'
              ? 'bg-emerald-50 border-emerald-400 shadow-md ring-2 ring-emerald-500/20'
              : 'bg-white border-slate-200 hover:border-emerald-300'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider">
              Recordatorios Enviados
            </span>
            <Mail className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-black text-emerald-600">{sentReminders.length}</span>
            <span className="text-xs text-emerald-700 font-semibold">notificaciones</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Correos despachados (automáticos y manuales)
          </p>
        </div>

        {/* Card 4: Already Expired */}
        <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-rose-800 uppercase tracking-wider">
              Accesos Expirados
            </span>
            <ShieldAlert className="w-4 h-4 text-rose-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-black text-rose-600">
              {allExpiringEntries.filter(i => i.isExpired).length}
            </span>
            <span className="text-xs text-rose-700 font-semibold">cuentas</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Requieren renovación para recuperar acceso
          </p>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 3. SEARCH & SEGMENTED FILTER BAR                               */}
      {/* ============================================================== */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Buscar por nombre, correo o empresa..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-indigo-500 outline-none"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          <button
            type="button"
            onClick={() => setFilterType('ALL')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
              filterType === 'ALL'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Todos ({allExpiringEntries.length})
          </button>

          <button
            type="button"
            onClick={() => setFilterType('CRITICAL_10_DAYS')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1 cursor-pointer ${
              filterType === 'CRITICAL_10_DAYS'
                ? 'bg-amber-500 text-slate-950 font-black shadow-xs'
                : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Vencen en ≤ 10 días ({critical10DaysEntries.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setFilterType('STUDENTS')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
              filterType === 'STUDENTS'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Estudiantes ({allExpiringEntries.filter(i => i.type === 'STUDENT').length})
          </button>

          <button
            type="button"
            onClick={() => setFilterType('COMPANIES')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
              filterType === 'COMPANIES'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Empresas ({allExpiringEntries.filter(i => i.type === 'COMPANY').length})
          </button>

          <button
            type="button"
            onClick={() => setFilterType('NOTIFIED')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
              filterType === 'NOTIFIED'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Notificados ({sentReminders.length})
          </button>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 4. EXPIRING ACCOUNTS TABLE                                     */}
      {/* ============================================================== */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {filteredEntries.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
            <h4 className="font-bold text-slate-900 text-sm">
              No hay cuentas coincidentes con este filtro
            </h4>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Todas las cuentas evaluadas se encuentran vigentes o no hay registros que coincidan con la búsqueda.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Tipo / Perfil</th>
                  <th className="py-3 px-4">Usuario o Empresa</th>
                  <th className="py-3 px-4">Plan & Vigencia</th>
                  <th className="py-3 px-4">Fecha de Término</th>
                  <th className="py-3 px-4">Estado & Días Restantes</th>
                  <th className="py-3 px-4">Recordatorio Automático</th>
                  <th className="py-3 px-4 text-right">Acciones Directas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredEntries.map((entry) => {
                  const latestReminder = getLatestSentReminder(entry.id);
                  const isCritical = entry.isWithin10Days;

                  return (
                    <tr 
                      key={`${entry.type}-${entry.id}`} 
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isCritical ? 'bg-amber-50/30' : ''
                      }`}
                    >
                      {/* Tipo / Badge */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {entry.type === 'STUDENT' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                            <Users className="w-3 h-3" />
                            Estudiante
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                            <Building2 className="w-3 h-3" />
                            Empresa
                          </span>
                        )}
                      </td>

                      {/* Nombre & Correo */}
                      <td className="py-3.5 px-4">
                        <div className="min-w-[160px]">
                          <p className="font-bold text-slate-900 leading-snug">{entry.name}</p>
                          <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                            <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                            <span>{entry.email}</span>
                          </p>
                          <p className="text-[10px] text-slate-400 mt-0.5">{entry.subtitle}</p>
                        </div>
                      </td>

                      {/* Plan & Duración */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="font-semibold text-slate-700">
                          {formatAccessPeriodLabel(entry.accessDuration)}
                        </span>
                      </td>

                      {/* Fecha de Término */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 text-slate-700 font-medium">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>{formatSpanishDate(entry.accessExpiresAt)}</span>
                        </div>
                      </td>

                      {/* Días Restantes & Badge */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${entry.badgeClass}`}>
                          {isCritical && <Clock className="w-3 h-3 animate-spin" />}
                          <span>{entry.label}</span>
                        </span>
                      </td>

                      {/* Estado de Recordatorio */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {latestReminder ? (
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                              <Check className="w-3 h-3 text-emerald-600" />
                              Enviado ({latestReminder.trigger === 'AUTOMATIC_10_DAYS' ? 'Automático' : 'Manual'})
                            </span>
                            <p className="text-[10px] text-slate-400">{latestReminder.sentAt}</p>
                          </div>
                        ) : isCritical ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                            <Clock className="w-3 h-3 text-amber-600" />
                            Pendiente (Envío a los 10 días)
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400">
                            Programado para los 10 días
                          </span>
                        )}
                      </td>

                      {/* Acciones */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Send Email Reminder Button */}
                          <button
                            type="button"
                            onClick={() => setPreviewEmailTarget({
                              id: entry.id,
                              name: entry.name,
                              type: entry.type,
                              email: entry.email,
                              expirationDate: entry.accessExpiresAt || '',
                              daysRemaining: entry.daysRemaining,
                              planLabel: formatAccessPeriodLabel(entry.accessDuration),
                            })}
                            className="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 transition-colors cursor-pointer"
                            title="Previsualizar y enviar correo de recordatorio de renovación"
                          >
                            <Mail className="w-4 h-4" />
                          </button>

                          {/* WhatsApp Renewal Button */}
                          <a
                            href={getWhatsAppRenewalUrl(entry)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 transition-colors cursor-pointer inline-flex items-center"
                            title="Contactar para cotizar renovación por WhatsApp"
                          >
                            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                              <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.312.045-.698.077-1.11-.059-.413-.136-.951-.314-1.637-.613-1.442-.628-2.378-2.094-2.45-2.19-.071-.097-.584-.778-.584-1.484 0-.706.368-1.053.5-.1.196.131.144.292.144.42 0 .129.014.238.014.341 0 .103-.014.24-.071.378-.058.137-.367.886-.407.962-.04.075-.084.156-.036.239.049.083.218.361.468.584.321.287.593.376.677.417.083.042.132.036.182-.022.05-.058.214-.249.271-.335.057-.086.115-.072.193-.043.078.029.497.234.582.277.086.042.143.064.164.1.021.036.021.208-.123.613zm-3.392-10.416c-4.408 0-7.994 3.587-7.996 7.996 0 1.41.368 2.784 1.066 3.993l-1.134 4.141 4.236-1.111c1.163.634 2.476.974 3.824.975 4.409 0 7.995-3.587 7.996-7.996 0-4.41-3.587-7.998-7.992-7.998zm0 14.537c-1.194 0-2.36-.32-3.377-.925l-.242-.144-2.508.658.67-2.446-.158-.251c-.664-1.056-1.015-2.277-1.015-3.53 0-3.606 2.934-6.541 6.542-6.541 3.609 0 6.542 2.934 6.543 6.541 0 3.608-2.934 6.542-6.542 6.542z"/>
                            </svg>
                          </a>

                          {/* Quick Renew Button */}
                          <button
                            type="button"
                            onClick={() => setRenewingTarget({
                              id: entry.id,
                              name: entry.name,
                              type: entry.type,
                              currentPeriod: entry.accessDuration,
                              currentExpiry: entry.accessExpiresAt || '',
                            })}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] transition-colors cursor-pointer flex items-center gap-1"
                            title="Renovar o extender acceso"
                          >
                            <RefreshCw className="w-3 h-3" />
                            <span>Renovar</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ============================================================== */}
      {/* MODAL 1: PREVIEW & DISPATCH EMAIL REMINDER                     */}
      {/* ============================================================== */}
      {previewEmailTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto space-y-4">
            
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 mb-1">
                  <Mail className="w-3.5 h-3.5" />
                  Recordatorio Preventivo de Renovación
                </div>
                <h3 className="text-lg font-bold text-slate-900 leading-snug">
                  Enviar Correo a {previewEmailTarget.name}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Destinatario oficial: <strong className="text-slate-800">{previewEmailTarget.email}</strong>
                </p>
              </div>

              <button
                type="button"
                onClick={() => setPreviewEmailTarget(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Email Meta Card */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Remitente:</span>
                <span className="font-semibold text-slate-800">Dirección Académica &bull; capacitaciones@optimumtalent.com</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Destinatario:</span>
                <span className="font-semibold text-indigo-700">{previewEmailTarget.email}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Asunto:</span>
                <span className="font-bold text-slate-900">
                  {emailSubjectTemplate.replace('{DIAS}', String(previewEmailTarget.daysRemaining))}
                </span>
              </div>
            </div>

            {/* Email Body Simulation Preview */}
            <div className="border border-slate-200 rounded-2xl p-5 bg-white space-y-4 text-xs text-slate-700 leading-relaxed shadow-xs">
              <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                <div className="font-black text-sm text-indigo-900 tracking-tight">
                  TALENTUP ACADEMY BY OPTIMUN TALENT
                </div>
                <span className="text-[10px] text-amber-700 font-bold bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                  Vence en {previewEmailTarget.daysRemaining} días
                </span>
              </div>

              <p className="font-bold text-slate-900 text-sm">
                Estimado/a {previewEmailTarget.name},
              </p>

              <p>
                Esperamos que estés aprovechando al máximo los contenidos y capacitaciones asignadas en TalentUp Academy by Optimun Talent.
              </p>

              <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200/80 space-y-1">
                <p className="font-bold text-amber-900">
                  Resumen de tu cuenta:
                </p>
                <p className="text-[11px] text-amber-800">
                  &bull; <strong>Tipo de Cuenta:</strong> {previewEmailTarget.type === 'STUDENT' ? 'Estudiante / Colaborador' : 'Empresa Corporativa'}
                </p>
                <p className="text-[11px] text-amber-800">
                  &bull; <strong>Membresía actual:</strong> {previewEmailTarget.planLabel}
                </p>
                <p className="text-[11px] text-amber-800">
                  &bull; <strong>Fecha límite de acceso:</strong> {formatSpanishDate(previewEmailTarget.expirationDate)}
                </p>
                <p className="text-[11px] text-amber-800">
                  &bull; <strong>Tiempo restante:</strong> {previewEmailTarget.daysRemaining} días
                </p>
              </div>

              <p>
                {emailCustomNote}
              </p>

              <div className="pt-2 flex items-center gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex-1">
                  <span className="font-bold text-slate-900 block text-xs">Beneficios de Renovar:</span>
                  <ul className="text-[11px] text-slate-600 mt-1 space-y-0.5 list-disc list-inside">
                    <li>Acceso continuo a aulas virtuales y lecciones grabadas en video HD.</li>
                    <li>Emisión ilimitada de diplomas PDF oficiales con código único de validación.</li>
                    <li>Soporte y acompañamiento del equipo de capacitaciones.</li>
                  </ul>
                </div>
              </div>

              <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                Atentamente,<br />
                <strong>Dirección de Capacitación & Desarrollo</strong><br />
                TalentUp Academy by Optimun Talent &bull; optimuntalent@gmail.com &bull; +504 8790-1466
              </p>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between gap-3 pt-2">
              <span className="text-[11px] text-slate-500">
                Al despachar, se registrará en la bitácora oficial de auditoría.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewEmailTarget(null)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => handleSendSingleEmail(allExpiringEntries.find(e => e.id === previewEmailTarget.id)!)}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Confirmar & Enviar Correo Ahora</span>
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 2: RENEW ACCESS QUICK EXTENDER                           */}
      {/* ============================================================== */}
      {renewingTarget && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 mb-1">
                  <RefreshCw className="w-3.5 h-3.5" />
                  Extensión & Renovación de Acceso
                </div>
                <h3 className="text-base font-bold text-slate-900 leading-snug">
                  Renovar Membresía de {renewingTarget.name}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Vigencia actual: {formatSpanishDate(renewingTarget.currentExpiry)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setRenewingTarget(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <label className="font-bold text-slate-800 block">
                Selecciona el nuevo periodo de vigencia:
              </label>

              <div className="grid grid-cols-2 gap-2">
                {[
                  { value: '1_MONTH', label: '1 Mes', days: '30 días' },
                  { value: '3_MONTHS', label: '3 Meses', days: '90 días' },
                  { value: '6_MONTHS', label: '6 Meses', days: '180 días (Recomendado)' },
                  { value: '1_YEAR', label: '1 Año', days: '365 días' },
                ].map(p => (
                  <div
                    key={p.value}
                    onClick={() => setSelectedRenewPeriod(p.value as AccessPeriod)}
                    className={`p-3 rounded-xl border-2 cursor-pointer transition-all ${
                      selectedRenewPeriod === p.value
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-950 font-bold'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold">{p.label}</span>
                      <input 
                        type="radio" 
                        name="renewPeriod" 
                        checked={selectedRenewPeriod === p.value} 
                        onChange={() => {}} 
                        className="text-emerald-600 w-3.5 h-3.5"
                      />
                    </div>
                    <span className="text-[10px] text-slate-500 block mt-0.5">{p.days}</span>
                  </div>
                ))}
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-[11px] text-slate-600 leading-relaxed">
                Nueva fecha estimada de vencimiento: <strong className="text-emerald-700">
                  {formatSpanishDate(formatDateToISO(calculateExpirationDate(new Date(), selectedRenewPeriod)))}
                </strong> (calculada a partir de hoy).
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setRenewingTarget(null)}
                className="px-4 py-2 border border-slate-300 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleExecuteRenewal}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Aplicar Renovación</span>
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 3: AUDIT HISTORY OF SENT REMINDERS                      */}
      {/* ============================================================== */}
      {showHistoryModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[85vh] overflow-y-auto space-y-4">
            
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 mb-1">
                  <History className="w-3.5 h-3.5" />
                  Bitácora de Auditoría
                </div>
                <h3 className="text-base font-bold text-slate-900 leading-snug">
                  Historial de Correos de Recordatorio Despachados
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Registro de notificaciones de vencimiento enviadas automáticamente y por administradores.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {sentReminders.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 space-y-2">
                <Mail className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="font-semibold">Aún no se han enviado correos de recordatorio en esta sesión.</p>
                <p>Usa el botón "Ejecutar Envío Masivo" para notificar a quienes vencen en 10 días o menos.</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[50vh] overflow-y-auto p-1">
                {sentReminders.map(rec => (
                  <div 
                    key={rec.id}
                    className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{rec.targetName}</span>
                        <span className="text-[10px] text-slate-500 font-mono">({rec.email})</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          rec.trigger === 'AUTOMATIC_10_DAYS'
                            ? 'bg-amber-100 text-amber-800 border-amber-300'
                            : 'bg-indigo-100 text-indigo-800 border-indigo-300'
                        }`}>
                          {rec.trigger === 'AUTOMATIC_10_DAYS' ? 'Automático (Regla 10 días)' : 'Manual Maestro'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Plan: {rec.planLabel} &bull; Vencimiento: {formatSpanishDate(rec.expirationDate)} ({rec.daysRemaining} días restantes)
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-300">
                        {rec.status}
                      </span>
                      <p className="text-[10px] text-slate-400 mt-1">{rec.sentAt}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
              <span className="text-slate-400">Total: {sentReminders.length} notificaciones</span>
              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl"
              >
                Cerrar Bitácora
              </button>
            </div>

          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL 4: CONFIGURE TEMPLATE                                   */}
      {/* ============================================================== */}
      {showConfigTemplateModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 mb-1">
                  <Mail className="w-3.5 h-3.5" />
                  Personalizar Plantilla Oficial
                </div>
                <h3 className="text-base font-bold text-slate-900 leading-snug">
                  Configuración del Correo de Recordatorio (10 Días)
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setShowConfigTemplateModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-800 block mb-1">
                  Asunto del Correo:
                </label>
                <input
                  type="text"
                  value={emailSubjectTemplate}
                  onChange={(e) => setEmailSubjectTemplate(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Usa <code className="bg-slate-100 px-1 py-0.5 rounded text-indigo-600">{'{DIAS}'}</code> para insertar dinámicamente los días restantes.
                </span>
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">
                  Mensaje Central de Recomendación:
                </label>
                <textarea
                  rows={4}
                  value={emailCustomNote}
                  onChange={(e) => setEmailCustomNote(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-[11px] text-amber-900 leading-relaxed">
                <strong>Regla de Ejecución Automática:</strong> El sistema analiza cada día las cuentas con vencimiento activo y envía este mensaje exactamente 10 días antes de la fecha límite para evitar pérdidas de acceso.
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowConfigTemplateModal(false)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-sm"
              >
                Guardar Plantilla
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
