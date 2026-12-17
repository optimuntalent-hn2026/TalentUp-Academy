import React, { useState, useMemo, useEffect } from 'react';
import { 
  Mail, 
  Send, 
  Users, 
  Building2, 
  Sparkles, 
  CheckCircle2, 
  Clock, 
  Filter, 
  Plus, 
  Trash2, 
  Eye, 
  Copy, 
  Check, 
  Calendar, 
  ExternalLink,
  Search,
  BookOpen,
  Award,
  ShieldCheck,
  AlertCircle,
  FileText,
  RotateCcw
} from 'lucide-react';
import { Company, User, Course, EmailCampaign } from '../types';
import { useFirebase } from '../context/FirebaseContext';
import { fetchEmailCampaignsAdmin, saveEmailCampaignDoc } from '../services/firestoreLmsService';
import { sendAutomatedEmail } from '../services/emailService';

interface AdminEmailCampaignManagerProps {
  companies: Company[];
  users: User[];
  courses: Course[];
  onOpenQuoteForCompany?: (company: Company) => void;
  onNotifyToast?: (msg: string, type?: 'success' | 'error') => void;
}

export const AdminEmailCampaignManager: React.FC<AdminEmailCampaignManagerProps> = ({
  companies,
  users,
  courses,
  onOpenQuoteForCompany,
  onNotifyToast,
}) => {
  const { isVerifiedAdminUser } = useFirebase();
  // Target audience selection
  const [audienceFilter, setAudienceFilter] = useState<'ALL_COMPANIES' | 'ACTIVE_COMPANIES' | 'DEMO_COMPANIES' | 'EXPIRING_COMPANIES' | 'ALL_STUDENTS' | 'CUSTOM_PROSPECTS'>('ALL_COMPANIES');
  const [selectedRecipientEmails, setSelectedRecipientEmails] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Custom prospects text input
  const [customProspectsInput, setCustomProspectsInput] = useState(
    'rrhh@corporacionnorte.com, talento@bancoatlantida.hn, direccion@inversionespacific.com, gerencia@grupofinanciero.hn'
  );

  // Selected Template
  const [selectedTemplateId, setSelectedTemplateId] = useState<'PROSPECT_B2B' | 'ACCESS_PERIODS' | 'DEMO_INVITATION' | 'NEW_COURSES' | 'CUSTOM'>('PROSPECT_B2B');
  
  // Email content editor
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  
  // Sending state and history
  const [isSending, setIsSending] = useState(false);
  const [sendProgress, setSendProgress] = useState<number>(0);
  const [sendSuccessNotice, setSendSuccessNotice] = useState<{ message: string; isError?: boolean } | null>(null);
  const [copiedBccNotice, setCopiedBccNotice] = useState(false);
  const [previewTab, setPreviewTab] = useState<'EDIT' | 'PREVIEW'>('PREVIEW');
  const [campaignHistory, setCampaignHistory] = useState<EmailCampaign[]>([
    {
      id: 'camp-1',
      campaignName: 'Prospección Trimestral B2B - Sector Financiero & Retail',
      subject: 'TalentUp Academy by Optimun Talent: Plataforma de Capacitación Corporativa y Periodos de Acceso 2026',
      targetCategory: 'Empresas Prospecto',
      recipientsCount: 24,
      recipients: [
        { email: 'rrhh@bancofinanciero.hn', name: 'Lic. Fernando Valle', company: 'Banco Financiero' },
        { email: 'talento@retailcenter.hn', name: 'Licda. Carolina Meza', company: 'Retail Center' },
      ],
      sentAt: '2026-11-04 10:30',
      templateId: 'PROSPECT_B2B',
      previewText: 'Invitación corporativa a conocer la plataforma, catálogo y periodos de membresía...',
      content: 'Estimados líderes de Gestión del Talento Humano...',
      status: 'SENT',
    },
    {
      id: 'camp-2',
      campaignName: 'Invitación a Demostración de 4 Días (3 Cursos)',
      subject: 'Pruébalo sin costo: 4 Días de Acceso Piloto para tu Equipo en TalentUp Academy by Optimun Talent',
      targetCategory: 'Empresas en Prospección',
      recipientsCount: 18,
      recipients: [
        { email: 'capacitacion@miningcorp.hn', name: 'Ing. Roberto Paz', company: 'Mining Corp' },
      ],
      sentAt: '2026-10-28 15:45',
      templateId: 'DEMO_INVITATION',
      previewText: 'Habilita hasta 3 cursos del catálogo con 4 días de acceso para tus líderes...',
      content: 'Te invitamos a probar gratuitamente nuestra metodología...',
      status: 'SENT',
    }
  ]);

  // Derived available recipients based on audience filter
  const audienceList = useMemo(() => {
    if (audienceFilter === 'ALL_COMPANIES') {
      return companies.map(c => ({
        id: c.id,
        name: c.contactName || c.name,
        company: c.name,
        email: c.email,
        type: c.isDemo ? 'DEMO (4 Días)' : 'EMPRESA ACTIVA',
        expiresAt: c.accessExpiresAt,
      }));
    }
    if (audienceFilter === 'ACTIVE_COMPANIES') {
      return companies.filter(c => !c.isDemo && c.status === 'ACTIVE').map(c => ({
        id: c.id,
        name: c.contactName || c.name,
        company: c.name,
        email: c.email,
        type: 'EMPRESA ACTIVA',
        expiresAt: c.accessExpiresAt,
      }));
    }
    if (audienceFilter === 'DEMO_COMPANIES') {
      return companies.filter(c => c.isDemo).map(c => ({
        id: c.id,
        name: c.contactName || c.name,
        company: c.name,
        email: c.email,
        type: 'DEMO (4 Días)',
        expiresAt: c.accessExpiresAt,
      }));
    }
    if (audienceFilter === 'EXPIRING_COMPANIES') {
      const now = new Date();
      return companies.filter(c => {
        if (!c.accessExpiresAt) return false;
        const diff = (new Date(c.accessExpiresAt).getTime() - now.getTime()) / (1000 * 3600 * 24);
        return diff >= 0 && diff <= 15;
      }).map(c => ({
        id: c.id,
        name: c.contactName || c.name,
        company: c.name,
        email: c.email,
        type: 'POR VENCER (Renovación)',
        expiresAt: c.accessExpiresAt,
      }));
    }
    if (audienceFilter === 'ALL_STUDENTS') {
      return users.filter(u => u.role === 'STUDENT').map(u => ({
        id: u.id,
        name: u.name,
        company: u.companyName || 'Estudiante Independiente',
        email: u.email,
        type: 'ESTUDIANTE',
        expiresAt: u.accessExpiresAt,
      }));
    }
    // CUSTOM_PROSPECTS
    const parsedEmails = customProspectsInput
      .split(/[\n,;]+/)
      .map(e => e.trim())
      .filter(e => e.includes('@'));
    return parsedEmails.map((email, idx) => ({
      id: `prospect-${idx}`,
      name: 'Líder de Talento / Prospecto',
      company: 'Empresa Prospecto',
      email: email,
      type: 'NUEVO PROSPECTO',
      expiresAt: undefined,
    }));
  }, [audienceFilter, companies, users, customProspectsInput]);

  // Filtered by search query
  const filteredAudienceList = useMemo(() => {
    if (!searchQuery.trim()) return audienceList;
    const q = searchQuery.toLowerCase();
    return audienceList.filter(item => 
      item.name.toLowerCase().includes(q) ||
      item.company.toLowerCase().includes(q) ||
      item.email.toLowerCase().includes(q)
    );
  }, [audienceList, searchQuery]);

  // Auto-select all filtered when audience changes
  const handleSelectAll = () => {
    setSelectedRecipientEmails(filteredAudienceList.map(item => item.email));
  };

  const handleDeselectAll = () => {
    setSelectedRecipientEmails([]);
  };

  const handleToggleRecipient = (email: string) => {
    if (selectedRecipientEmails.includes(email)) {
      setSelectedRecipientEmails(prev => prev.filter(e => e !== email));
    } else {
      setSelectedRecipientEmails(prev => [...prev, email]);
    }
  };

  // Templates Definitions
  const templates = useMemo(() => ({
    PROSPECT_B2B: {
      name: 'Prospección Corporativa B2B & Presentación Institucional',
      subject: 'TalentUp Academy by Optimun Talent: Plataforma de Capacitación Corporativa, Catálogo y Periodos de Acceso 2026',
      body: `Estimado(a) {NOMBRE_DESTINATARIO} y Equipo Directivo de {EMPRESA},

Reciba un cordial saludo de parte de la Dirección Académica de TalentUp Academy by Optimun Talent.

Nos dirigimos a usted con el propósito de presentarle nuestra Plataforma Integral de Formación Continua y Capacitación Corporativa, diseñada para potenciar las competencias técnicas, directivas y operativas de su talento humano.

📌 ¿POR QUÉ ELEGIR TALENTUP ACADEMY BY OPTIMUN TALENT PARA SU EMPRESA?
• Catálogo Multidisciplinario: Cursos oficiales en Tecnología & Nube, Liderazgo Estratégico, Cumplimiento Normativo, Habilidades Blandas y Optimización Operativa.
• Modalidad 100% Virtual Asincrónica: Acceso 24/7 desde cualquier dispositivo (computadora o móvil), permitiendo a sus colaboradores aprender a su propio ritmo sin interrumpir la operación.
• Evaluaciones en Línea & Diplomas Verificables: Evaluaciones formativas automatizadas y emisión de Diplomas Oficiales con código QR único de autenticidad curricular y doble firma institucional (Capacitador y Gerencia General).
• Panel de Gestión y Control para RRHH: Supervisión en tiempo real del progreso, porcentaje de avance, horas acumuladas y notas por departamento, con exportación de reportes a Excel.

⏱️ PERIODOS DE ACCESO Y MEMBRESÍAS CORPORATIVAS:
Para adaptarnos a los presupuestos y cronogramas de su organización, disponemos de los siguientes esquemas de contratación:
1. Acceso de Demostración (4 Días • 3 Cursos): Prueba piloto institucional sin costo para que sus directivos evalúen la plataforma.
2. Membresía Mensual Intensiva (30 Días): Ideal para planes de onboarding rápido y refuerzo temático inmediato.
3. Membresía Trimestral (3 Meses): Diseñada para programas formativos departamentales con metas a mediano plazo.
4. Membresía Semestral (6 Meses - Plan Más Recomendado): Formación integral con reportes de impacto semestral y asignación flexible.
5. Membresía Anual Corporativa (12 Meses): Tarifa preferencial con cupos ampliados, relatoría personalizada y creación de capacitaciones a medida.

🤝 PRÓXIMOS PASOS:
Podemos habilitar una Demostración Institucional de 4 Días con 3 capacitaciones seleccionadas por ustedes o agendar una llamada virtual para coordinar una propuesta económica personalizada.

Quedamos a su entera disposición para impulsar juntos el crecimiento de su organización.

Atentamente,

LIC. HÉCTOR J. SUAZO
Gerente General & Dirección Académica
TalentUp Academy by Optimun Talent - Desarrollo y Talento Humano
Plataforma Oficial: https://optimuntalent-hn2026.github.io/TalentUp-Academy/
WhatsApp Oficial: +504 8790-1466
Correo: optimuntalent@gmail.com`,
    },
    ACCESS_PERIODS: {
      name: 'Detalle de Periodos de Acceso, Membresías y Tarifas',
      subject: 'Guía de Membresías Corporativas y Periodos de Acceso: TalentUp Academy by Optimun Talent',
      body: `Estimado(a) {NOMBRE_DESTINATARIO} de {EMPRESA},

A continuación compartimos el detalle oficial de nuestros Periodos de Acceso y Esquemas de Membresía para la formación de sus colaboradores:

📊 ESQUEMAS DE PERIODO DE ACCESO DISPONIBLES:

1️⃣ ACCESO DE DEMOSTRACIÓN (4 DÍAS EXACTOS / 96 HORAS)
• Sin costo institucional.
• Acceso a hasta 3 capacitaciones completas del catálogo general.
• Cupo para 5 a 20 evaluadores (Directores, Líderes de RRHH y Supervisores).
• Ideal para verificar la calidad audiovisual y temática antes de contratar.

2️⃣ MEMBRESÍA MENSUAL (30 DÍAS DE VIGENCIA)
• Acceso ilimitado durante 1 mes calendario.
• Certificación curricular al completar evaluaciones.
• Recomendado para inducciones, onboarding y cumplimiento normativo urgente.

3️⃣ MEMBRESÍA TRIMESTRAL (90 DÍAS)
• Acceso continuo durante 3 meses.
• Asignación personalizada de cursos por área.
• Reporte de avance y expediente de notas a la mitad del periodo.

4️⃣ MEMBRESÍA SEMESTRAL (6 MESES - RECOMENDADO B2B)
• Tarifas corporativas con descuento por volumen.
• Panel completo de administración para su empresa.
• Permite reasignar cupos ante rotación de personal.

5️⃣ MEMBRESÍA ANUAL CORPORATIVA (365 DÍAS)
• Máximo ahorro por colaborador.
• Posibilidad de solicitar diseño de capacitaciones a la medida de su empresa.
• Soporte académico prioritario y personalización de diplomas.

¿Desea recibir una cotización formal prediseñada adaptada a la cantidad de colaboradores de su empresa? Responda a este correo o escríbanos a nuestro WhatsApp oficial (+504 8790-1466).

Atentamente,
TalentUp Academy by Optimun Talent
Plataforma: https://optimuntalent-hn2026.github.io/TalentUp-Academy/`,
    },
    DEMO_INVITATION: {
      name: 'Invitación a Demostración Gratuita de 4 Días (3 Cursos)',
      subject: 'Invitación Especial: 4 Días de Demostración Gratuita en TalentUp Academy by Optimun Talent para {EMPRESA}',
      body: `Estimado(a) {NOMBRE_DESTINATARIO},

En TalentUp Academy by Optimun Talent creemos que la mejor manera de comprobar la calidad de nuestra formación corporativa es experimentándola directamente.

Por ello, queremos extenderle una cordial invitación para habilitar a su empresa {EMPRESA} un Acceso de Demostración Gratuito por 4 Días (96 horas) con acceso completo a 3 capacitaciones de su elección del catálogo oficial.

🎯 ¿QUÉ INCLUYE ESTA DEMOSTRACIÓN CORPORATIVA?
• Acceso para hasta 10 o 15 colaboradores de su equipo directivo y de RRHH.
• 3 Cursos completos con clases en video HD, material de apoyo y examen final.
• Emisión de diploma de prueba con código QR verificable.
• Acceso al portal de métricas empresariales para ver el reporte de calificaciones.

Sin compromisos ni costos de instalación. Simplemente indíquenos los 3 temas de su interés o responda con "ACTIVAR DEMO" para enviarle sus credenciales institucionales de inmediato.

Atentamente,
Dirección Académica | TalentUp Academy by Optimun Talent
Plataforma: https://optimuntalent-hn2026.github.io/TalentUp-Academy/
WhatsApp: +504 8790-1466`,
    },
    NEW_COURSES: {
      name: 'Novedades y Nuevas Capacitaciones en el Catálogo',
      subject: 'Nuevas Capacitaciones Disponibles en TalentUp Academy by Optimun Talent para Fortalecer a su Equipo',
      body: `Estimados aliados de {EMPRESA},

Nos complace anunciar la incorporación de nuevos programas formativos a nuestro catálogo general de TalentUp Academy by Optimun Talent, diseñados bajo las últimas exigencias del mercado laboral y normativo:

🚀 NOVEDADES DESTACADAS DEL MES:
• Inteligencia Artificial Generativa aplicada a Procesos Empresariales y Productividad.
• Ciberseguridad Bancaria, Gestión de Riesgos y Prevención de Phishing Financiero.
• Liderazgo Ágil y Gestión de Equipos de Alto Rendimiento en Entornos Híbridos.
• Cumplimiento Normativo Corporativo y Prevención de Fraude.

Todos nuestros cursos incluyen diploma digital con código QR de verificación curricular y doble firma institucional.

Le invitamos a ingresar a la plataforma o solicitar la asignación de estas nuevas capacitaciones a sus colaboradores.

Cordialmente,
TalentUp Academy by Optimun Talent
https://optimuntalent-hn2026.github.io/TalentUp-Academy/`,
    },
    CUSTOM: {
      name: 'Plantilla en Blanco / Personalizada',
      subject: 'Comunicado Oficial de TalentUp Academy by Optimun Talent para {EMPRESA}',
      body: `Estimado(a) {NOMBRE_DESTINATARIO} de {EMPRESA},

[Escribe aquí tu mensaje personalizado para tus clientes o prospectos...]

Atentamente,
Lic. Héctor J. Suazo
Gerente General & Dirección Académica
TalentUp Academy by Optimun Talent`,
    }
  }), []);

  // Update subject and body when template changes
  const applyTemplate = (templateKey: keyof typeof templates) => {
    setSelectedTemplateId(templateKey);
    setEmailSubject(templates[templateKey].subject);
    setEmailBody(templates[templateKey].body);
  };

  // Initialize template on mount if empty & load campaigns from Firestore
  useEffect(() => {
    if (!emailSubject && !emailBody) {
      applyTemplate('PROSPECT_B2B');
    }
    setSelectedRecipientEmails(audienceList.map(a => a.email));
  }, []);

  useEffect(() => {
    if (!isVerifiedAdminUser) return;
    let cancelled = false;
    fetchEmailCampaignsAdmin()
      .then((remoteCampaigns) => {
        if (!cancelled && remoteCampaigns.length > 0) {
          setCampaignHistory(remoteCampaigns);
        }
      })
      .catch((err) => {
        console.error('Error loading email campaigns from Firestore:', err);
      });
    return () => {
      cancelled = true;
    };
  }, [isVerifiedAdminUser]);

  // Sync recipient selection when audienceFilter changes
  const handleAudienceFilterChange = (filter: typeof audienceFilter) => {
    setAudienceFilter(filter);
    // select all by default in new filter
    setTimeout(() => {
      setSelectedRecipientEmails(audienceList.map(a => a.email));
    }, 50);
  };

  // Preview formatted text with sample replacements
  const sampleCompany = companies[0]?.name || 'Corporación Financiera del Norte';
  const sampleContact = companies[0]?.contactName || 'Lic. Fernando Morales';
  const previewSubject = emailSubject
    .replace('{EMPRESA}', sampleCompany)
    .replace('{NOMBRE_DESTINATARIO}', sampleContact);

  const previewBody = emailBody
    .replace(/{EMPRESA}/g, sampleCompany)
    .replace(/{NOMBRE_DESTINATARIO}/g, sampleContact)
    .replace(/{FECHA_HOY}/g, new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }));

  // Mailto Bcc Link Generation
  const mailtoBccUrl = useMemo(() => {
    if (selectedRecipientEmails.length === 0) return '#';
    const bccList = selectedRecipientEmails.join(',');
    const encodedSubject = encodeURIComponent(emailSubject.replace('{EMPRESA}', 'su Organización'));
    const encodedBody = encodeURIComponent(emailBody.replace(/{EMPRESA}/g, 'su Organización').replace(/{NOMBRE_DESTINATARIO}/g, 'Estimado(a) Colaborador(a) / Líder de RRHH'));
    return `mailto:optimuntalent@gmail.com?bcc=${encodeURIComponent(bccList)}&subject=${encodedSubject}&body=${encodedBody}`;
  }, [selectedRecipientEmails, emailSubject, emailBody]);

  // Copy BCC list to clipboard
  const handleCopyBccList = () => {
    if (selectedRecipientEmails.length === 0) return;
    navigator.clipboard.writeText(selectedRecipientEmails.join(', '));
    setCopiedBccNotice(true);
    setTimeout(() => setCopiedBccNotice(false), 3000);
  };

  // Execute Bulk Dispatch via EmailJS without blocking campaign persistence
  const handleExecuteSend = async () => {
    if (selectedRecipientEmails.length === 0) {
      onNotifyToast?.('Por favor selecciona al menos un destinatario para enviar el correo masivo.', 'error');
      setSendSuccessNotice({ message: 'Por favor selecciona al menos un destinatario para enviar el correo masivo.', isError: true });
      return;
    }
    if (!emailSubject.trim() || !emailBody.trim()) {
      onNotifyToast?.('Por favor completa el asunto y cuerpo del mensaje.', 'error');
      setSendSuccessNotice({ message: 'Por favor completa el asunto y cuerpo del mensaje.', isError: true });
      return;
    }

    setIsSending(true);
    setSendProgress(0);

    const total = selectedRecipientEmails.length;
    const todayFormatted = new Date().toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    let sentCount = 0;
    let failedCount = 0;
    let lastError = '';

    for (let idx = 0; idx < total; idx++) {
      const email = selectedRecipientEmails[idx];
      const recipientInfo = audienceList.find((a) => a.email === email);
      const recipientName = recipientInfo?.name || 'Estimado(a) Contacto';
      const recipientCompany = recipientInfo?.company || 'su Organización';

      const personalizedSubject = emailSubject
        .replace(/{EMPRESA}/g, recipientCompany)
        .replace(/{NOMBRE_DESTINATARIO}/g, recipientName)
        .replace(/{FECHA_HOY}/g, todayFormatted);

      const personalizedMessage = emailBody
        .replace(/{EMPRESA}/g, recipientCompany)
        .replace(/{NOMBRE_DESTINATARIO}/g, recipientName)
        .replace(/{FECHA_HOY}/g, todayFormatted);

      try {
        const res = await sendAutomatedEmail({
          to_email: email,
          user_name: recipientName,
          subject: personalizedSubject,
          message: personalizedMessage,
        });
        if (res.success) {
          sentCount += 1;
        } else {
          failedCount += 1;
          lastError = res.error || 'Error al enviar';
        }
      } catch (err: any) {
        failedCount += 1;
        lastError = err?.message || 'Error inesperado';
      }

      setSendProgress(Math.round(((idx + 1) / total) * 100));
    }

    setIsSending(false);

    const newCampaign: EmailCampaign = {
      id: `camp-${Date.now()}`,
      campaignName: templates[selectedTemplateId]?.name || 'Campaña Personalizada',
      subject: emailSubject,
      targetCategory: audienceFilter,
      recipientsCount: total,
      recipients: selectedRecipientEmails.map(email => ({
        email,
        name: audienceList.find(a => a.email === email)?.name || 'Contacto',
        company: audienceList.find(a => a.email === email)?.company || 'Organización',
      })),
      sentAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
      templateId: selectedTemplateId,
      previewText: emailBody.substring(0, 90) + '...',
      content: emailBody,
      status: 'SENT',
    };

    setCampaignHistory(prev => [newCampaign, ...prev]);
    if (isVerifiedAdminUser) {
      saveEmailCampaignDoc(newCampaign).catch((err) => {
        console.error('Error saving email campaign to Firestore:', err);
      });
    }

    if (failedCount === 0) {
      const msg = `¡Campaña enviada con éxito por correo a ${sentCount} destinatarios!`;
      setSendSuccessNotice({ message: msg, isError: false });
      onNotifyToast?.(msg, 'success');
    } else if (sentCount > 0) {
      const msg = `Campaña completada parcialmente: ${sentCount} correos enviados, ${failedCount} fallidos (${lastError}).`;
      setSendSuccessNotice({ message: msg, isError: true });
      onNotifyToast?.(msg, 'error');
    } else {
      const msg = `No se pudieron enviar los correos de la campaña (${lastError}). La campaña se guardó en el historial.`;
      setSendSuccessNotice({ message: msg, isError: true });
      onNotifyToast?.(msg, 'error');
    }
    setTimeout(() => setSendSuccessNotice(null), 8000);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white p-6 rounded-3xl border border-slate-800 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold border border-blue-400/30">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Centro de Prospección B2B & Mensajería Masiva</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Envío Masivo de Correos & Prospección de Clientes
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              Difunde la plataforma de TalentUp Academy by Optimun Talent, presenta los <strong>5 periodos de acceso</strong> (Demo 4 días, Mensual, Trimestral, Semestral y Anual), contacta nuevos prospectos y envía comunicados institucionales de forma masiva o segmentada.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="p-3 bg-white/10 backdrop-blur-md rounded-2xl border border-white/10 text-center min-w-[110px]">
              <span className="block text-2xl font-black text-amber-400">{companies.length}</span>
              <span className="text-[10px] text-slate-300 font-bold uppercase tracking-wider">Empresas en Base</span>
            </div>
            <div className="p-3 bg-white/10 backdrop-blur-md rounded-2xl border border-white/10 text-center min-w-[110px]">
              <span className="block text-2xl font-black text-emerald-400">{selectedRecipientEmails.length}</span>
              <span className="text-[10px] text-slate-300 font-bold uppercase tracking-wider">Destinatarios Listos</span>
            </div>
          </div>
        </div>
      </div>

      {/* Dispatch Result Notice (Success or Error) */}
      {sendSuccessNotice && (
        <div className={`p-4 rounded-2xl flex items-center justify-between gap-3 shadow-sm animate-fadeIn border ${
          sendSuccessNotice.isError
            ? 'bg-rose-50 border-rose-300 text-rose-950'
            : 'bg-emerald-50 border-emerald-300 text-emerald-950'
        }`}>
          <div className="flex items-center gap-3">
            {sendSuccessNotice.isError ? (
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            )}
            <span className="text-xs font-bold">{sendSuccessNotice.message}</span>
          </div>
          <button
            onClick={() => setSendSuccessNotice(null)}
            className={`text-xs font-bold ${sendSuccessNotice.isError ? 'text-rose-700 hover:text-rose-950' : 'text-emerald-700 hover:text-emerald-950'}`}
          >
            Cerrar
          </button>
        </div>
      )}

      {/* Main Grid: 2 Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: AUDIENCE & RECIPIENTS (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          
          {/* Audience Filter Card */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-black text-slate-900">1. Segmentación de Audiencia</h3>
              </div>
              <span className="text-[11px] font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-200">
                {selectedRecipientEmails.length} Seleccionados
              </span>
            </div>

            {/* Segment Buttons */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => handleAudienceFilterChange('ALL_COMPANIES')}
                className={`p-2.5 rounded-xl border text-left font-bold transition-all cursor-pointer flex flex-col gap-0.5 ${
                  audienceFilter === 'ALL_COMPANIES'
                    ? 'border-blue-600 bg-blue-50 text-blue-900 shadow-xs ring-1 ring-blue-500'
                    : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-black">
                    <Building2 className="w-3.5 h-3.5" /> Todas las Empresas
                  </span>
                  <span className="text-[10px] bg-slate-200 px-1.5 py-0.2 rounded font-bold">{companies.length}</span>
                </div>
                <span className="text-[10px] text-slate-500 font-normal">Base completa corporativa</span>
              </button>

              <button
                type="button"
                onClick={() => handleAudienceFilterChange('DEMO_COMPANIES')}
                className={`p-2.5 rounded-xl border text-left font-bold transition-all cursor-pointer flex flex-col gap-0.5 ${
                  audienceFilter === 'DEMO_COMPANIES'
                    ? 'border-amber-500 bg-amber-50 text-amber-950 shadow-xs ring-1 ring-amber-400'
                    : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-black text-amber-900">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Empresas en Demo
                  </span>
                  <span className="text-[10px] bg-amber-200 text-amber-950 px-1.5 py-0.2 rounded font-bold">
                    {companies.filter(c => c.isDemo).length}
                  </span>
                </div>
                <span className="text-[10px] text-amber-800/80 font-normal">Pruebas piloto de 4 días</span>
              </button>

              <button
                type="button"
                onClick={() => handleAudienceFilterChange('EXPIRING_COMPANIES')}
                className={`p-2.5 rounded-xl border text-left font-bold transition-all cursor-pointer flex flex-col gap-0.5 ${
                  audienceFilter === 'EXPIRING_COMPANIES'
                    ? 'border-rose-500 bg-rose-50 text-rose-950 shadow-xs ring-1 ring-rose-400'
                    : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-black text-rose-900">
                    <Clock className="w-3.5 h-3.5 text-rose-500" /> Próximas a Vencer
                  </span>
                  <span className="text-[10px] bg-rose-200 text-rose-950 px-1.5 py-0.2 rounded font-bold">
                    {companies.filter(c => {
                      if (!c.accessExpiresAt) return false;
                      const diff = (new Date(c.accessExpiresAt).getTime() - new Date().getTime()) / (1000 * 3600 * 24);
                      return diff >= 0 && diff <= 15;
                    }).length}
                  </span>
                </div>
                <span className="text-[10px] text-rose-800/80 font-normal">Propuesta de renovación</span>
              </button>

              <button
                type="button"
                onClick={() => handleAudienceFilterChange('CUSTOM_PROSPECTS')}
                className={`p-2.5 rounded-xl border text-left font-bold transition-all cursor-pointer flex flex-col gap-0.5 ${
                  audienceFilter === 'CUSTOM_PROSPECTS'
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-950 shadow-xs ring-1 ring-indigo-500'
                    : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 font-black text-indigo-900">
                    <Plus className="w-3.5 h-3.5 text-indigo-600" /> Nuevos Prospectos
                  </span>
                  <span className="text-[10px] bg-indigo-200 text-indigo-950 px-1.5 py-0.2 rounded font-bold">Lista</span>
                </div>
                <span className="text-[10px] text-indigo-800/80 font-normal">Pegar correos externos</span>
              </button>
            </div>

            {/* Custom Prospects Input Area if selected */}
            {audienceFilter === 'CUSTOM_PROSPECTS' && (
              <div className="space-y-2 p-3 bg-indigo-50/60 border border-indigo-200 rounded-xl">
                <label className="block text-xs font-bold text-indigo-950">
                  Pegar correos electrónicos de empresas prospecto (separados por coma o salto de línea):
                </label>
                <textarea
                  rows={3}
                  value={customProspectsInput}
                  onChange={(e) => setCustomProspectsInput(e.target.value)}
                  placeholder="ejemplo1@empresa.com, rrhh@corporacion.hn, talento@banco.com"
                  className="w-full p-2.5 bg-white border border-indigo-200 rounded-xl text-xs font-mono text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <p className="text-[10px] text-indigo-800">
                  Total de prospectos detectados en el texto: <strong>{audienceList.length} correos</strong>.
                </p>
              </div>
            )}

            {/* Search within audience */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3 pointer-events-none" />
              <input
                type="text"
                placeholder="Buscar por empresa, contacto o email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Select/Deselect buttons */}
            <div className="flex items-center justify-between text-xs pt-1">
              <span className="text-[11px] text-slate-500">
                Mostrando {filteredAudienceList.length} destinatarios
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="text-[11px] text-blue-600 hover:text-blue-800 font-bold cursor-pointer"
                >
                  Marcar Todos
                </button>
                <span className="text-slate-300">|</span>
                <button
                  type="button"
                  onClick={handleDeselectAll}
                  className="text-[11px] text-slate-500 hover:text-slate-800 font-semibold cursor-pointer"
                >
                  Desmarcar
                </button>
              </div>
            </div>

            {/* Recipients Scrollable List */}
            <div className="space-y-1.5 max-h-72 overflow-y-auto p-1 border border-slate-200 rounded-xl bg-slate-50">
              {filteredAudienceList.length === 0 ? (
                <div className="text-center py-6 text-slate-400 text-xs">
                  No se encontraron destinatarios con los criterios seleccionados.
                </div>
              ) : (
                filteredAudienceList.map((item) => {
                  const isChecked = selectedRecipientEmails.includes(item.email);
                  return (
                    <div
                      key={item.id}
                      onClick={() => handleToggleRecipient(item.email)}
                      className={`p-2.5 rounded-xl border flex items-center justify-between gap-2.5 cursor-pointer transition-all ${
                        isChecked
                          ? 'border-blue-400 bg-blue-50/70 shadow-xs'
                          : 'border-slate-200 bg-white hover:bg-slate-100/70'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}}
                          className="rounded text-blue-600 focus:ring-blue-500 cursor-pointer shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {item.company}
                          </p>
                          <p className="text-[10px] text-slate-500 truncate">
                            {item.name} &bull; <span className="font-mono">{item.email}</span>
                          </p>
                        </div>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[9px] font-black shrink-0 ${
                        item.type.includes('DEMO')
                          ? 'bg-amber-100 text-amber-900 border border-amber-300'
                          : item.type.includes('VENCER')
                          ? 'bg-rose-100 text-rose-900 border border-rose-200'
                          : item.type.includes('PROSPECTO')
                          ? 'bg-indigo-100 text-indigo-900 border border-indigo-200'
                          : 'bg-slate-100 text-slate-700'
                      }`}>
                        {item.type}
                      </span>
                    </div>
                  );
                })
              )}
            </div>

            {/* Quick Actions with Selected Emails */}
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={handleCopyBccList}
                disabled={selectedRecipientEmails.length === 0}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                title="Copiar lista de correos separados por coma para Outlook o Gmail"
              >
                {copiedBccNotice ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedBccNotice ? '¡Correos Copiados!' : 'Copiar Lista (BCC)'}</span>
              </button>

              <a
                href={mailtoBccUrl}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold rounded-lg transition-colors flex items-center gap-1.5"
                title="Abrir tu cliente de correo (Gmail/Outlook) con copia oculta"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Abrir en Gmail/Outlook</span>
              </a>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: TEMPLATES & EMAIL COMPOSER (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          
          {/* Template Selection Tabs */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-black text-slate-900">2. Plantilla Prediseñada & Redacción</h3>
              </div>
              
              {/* Tab Edit / Preview */}
              <div className="flex bg-slate-100 p-0.5 rounded-xl text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setPreviewTab('PREVIEW')}
                  className={`px-3 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                    previewTab === 'PREVIEW'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5 text-blue-600" />
                  <span>Vista Previa</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab('EDIT')}
                  className={`px-3 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1 ${
                    previewTab === 'EDIT'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>Editar Texto</span>
                </button>
              </div>
            </div>

            {/* Template Selector Pills */}
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(templates) as Array<keyof typeof templates>).map((key) => {
                const tmpl = templates[key];
                const isActive = selectedTemplateId === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => applyTemplate(key)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      isActive
                        ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-xs font-black'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                    }`}
                  >
                    <span>{tmpl.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Form Fields: Subject */}
            <div className="space-y-1">
              <label className="block text-xs font-bold text-slate-800">
                Asunto del Correo Electrónico:
              </label>
              <input
                type="text"
                value={emailSubject}
                onChange={(e) => setEmailSubject(e.target.value)}
                placeholder="Escribe el asunto formal del correo..."
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Tab: EDIT */}
            {previewTab === 'EDIT' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-800">
                    Cuerpo del Mensaje (Soporta variables dinámicas):
                  </label>
                  <div className="flex gap-1.5 text-[10px] text-slate-500">
                    <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded cursor-pointer" onClick={() => setEmailBody(prev => prev + ' {NOMBRE_DESTINATARIO}')}>+ {'{NOMBRE_DESTINATARIO}'}</span>
                    <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded cursor-pointer" onClick={() => setEmailBody(prev => prev + ' {EMPRESA}')}>+ {'{EMPRESA}'}</span>
                    <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded cursor-pointer" onClick={() => setEmailBody(prev => prev + ' {FECHA_HOY}')}>+ {'{FECHA_HOY}'}</span>
                  </div>
                </div>
                <textarea
                  rows={14}
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 font-mono leading-relaxed outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}

            {/* Tab: PREVIEW (Corporate Email Mockup) */}
            {previewTab === 'PREVIEW' && (
              <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-xs bg-slate-50">
                
                {/* Email Client Header bar */}
                <div className="bg-slate-200/80 px-4 py-2 border-b border-slate-300 flex items-center justify-between text-[11px] text-slate-600">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                    <span className="font-bold text-slate-700 ml-1">Vista Previa de Correo Institucional</span>
                  </div>
                  <span className="font-mono text-[10px] text-slate-500">De: optimuntalent@gmail.com</span>
                </div>

                {/* Email Subject preview bar */}
                <div className="bg-white px-4 py-2.5 border-b border-slate-100">
                  <p className="text-xs text-slate-500">
                    <strong>Asunto:</strong> <span className="font-black text-slate-900">{previewSubject}</span>
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    <strong>Para:</strong> {sampleContact} &lt;rrhh@{sampleCompany.toLowerCase().replace(/[^a-z]/g, '')}.com&gt; ({selectedRecipientEmails.length} destinatarios en campaña)
                  </p>
                </div>

                {/* Email HTML Template Body */}
                <div className="p-5 bg-white text-slate-800 space-y-4">
                  
                  {/* Institutional Brand Header in Email */}
                  <div className="p-4 bg-gradient-to-r from-slate-900 via-[#133C4E] to-slate-900 text-white rounded-2xl flex items-center justify-between border-b-2 border-[#C8933E]">
                    <div className="flex items-center gap-3">
                      <img
                        src="/logo_ot.jpg"
                        alt="TalentUp Academy by Optimun Talent Logo"
                        className="w-10 h-10 rounded-xl object-cover border border-[#C8933E] shadow-sm shrink-0"
                      />
                      <div>
                        <h4 className="font-black tracking-wider text-sm text-white">TALENTUP ACADEMY</h4>
                        <p className="text-[10px] text-amber-300 font-bold uppercase tracking-wider">by Optimun Talent &bull; Capacitación Corporativa</p>
                      </div>
                    </div>
                    <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded-full text-slate-200 hidden sm:inline-block">
                      WhatsApp: +504 8790-1466
                    </span>
                  </div>

                  {/* Body Content */}
                  <div className="p-2 text-xs leading-relaxed text-slate-700 whitespace-pre-line font-sans">
                    {previewBody}
                  </div>

                  {/* Signature block */}
                  <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs bg-slate-50 p-4 rounded-xl">
                    <div>
                      <p className="font-serif italic text-base text-slate-800" style={{ fontFamily: 'Playfair Display, Georgia, serif' }}>
                        Lic. Héctor J. Suazo
                      </p>
                      <p className="text-[11px] font-black text-[#133C4E] uppercase tracking-wider">
                        Gerente General &bull; TalentUp Academy by Optimun Talent
                      </p>
                      <p className="text-[10px] text-slate-500">
                        Capacitación Virtual 24/7 &bull; Diplomas Oficiales con Código QR Verificable
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <span className="px-2 py-1 bg-amber-100 text-amber-900 border border-amber-300 rounded text-[10px] font-black">
                        5 Periodos de Acceso
                      </span>
                      <span className="px-2 py-1 bg-emerald-100 text-emerald-900 border border-emerald-300 rounded text-[10px] font-black">
                        Demo de 4 Días
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SEND ACTION BUTTONS */}
            <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs text-slate-500">
                Se enviará a <strong>{selectedRecipientEmails.length}</strong> clientes y prospectos seleccionados.
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => applyTemplate(selectedTemplateId)}
                  className="px-3 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold rounded-xl text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                  title="Restablecer texto original de la plantilla"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restablecer</span>
                </button>

                <button
                  type="button"
                  onClick={handleExecuteSend}
                  disabled={isSending || selectedRecipientEmails.length === 0}
                  className="px-5 py-2.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-500 hover:to-indigo-500 text-white font-black rounded-xl text-xs shadow-md shadow-blue-600/25 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50 hover:scale-[1.02]"
                >
                  <Send className="w-4 h-4" />
                  <span>
                    {isSending
                      ? `Enviando masivo (${sendProgress}%)...`
                      : `Enviar Correo Masivo (${selectedRecipientEmails.length})`}
                  </span>
                </button>
              </div>
            </div>

            {/* Progress bar during sending */}
            {isSending && (
              <div className="space-y-1.5 pt-2 animate-fadeIn">
                <div className="flex justify-between text-xs font-bold text-blue-900">
                  <span>Procesando despacho masivo de correos...</span>
                  <span>{sendProgress}%</span>
                </div>
                <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-blue-600 to-indigo-600 h-full transition-all duration-100"
                    style={{ width: `${sendProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* CAMPAIGN HISTORY SECTION */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-indigo-600" />
            <h3 className="text-sm font-black text-slate-900">
              Historial de Campañas de Correo Masivo & Prospección B2B
            </h3>
          </div>
          <span className="text-xs text-slate-400">
            {campaignHistory.length} campañas registradas
          </span>
        </div>

        <div className="space-y-3">
          {campaignHistory.map((camp) => (
            <div
              key={camp.id}
              className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:border-slate-300 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-emerald-100 text-emerald-800">
                    Despachada (100% Entregada)
                  </span>
                  <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-200 text-slate-700">
                    {camp.targetCategory}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {camp.sentAt}
                  </span>
                </div>
                <h4 className="text-sm font-black text-slate-900">{camp.campaignName}</h4>
                <p className="text-xs text-slate-600 font-medium">
                  <strong>Asunto:</strong> {camp.subject}
                </p>
                <p className="text-[11px] text-slate-500 italic">
                  "{camp.previewText}"
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right">
                  <span className="block text-base font-black text-slate-900">{camp.recipientsCount}</span>
                  <span className="text-[10px] text-slate-400 uppercase font-bold">Destinatarios</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEmailSubject(camp.subject);
                    setEmailBody(camp.content);
                    setPreviewTab('PREVIEW');
                    window.scrollTo({ top: 300, behavior: 'smooth' });
                  }}
                  className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-xl transition-all shadow-xs flex items-center gap-1 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-blue-600" />
                  <span>Reutilizar</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
