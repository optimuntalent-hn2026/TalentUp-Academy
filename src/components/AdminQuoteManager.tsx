import React, { useState, useMemo, useEffect } from 'react';
import { 
  FileText, 
  Send, 
  Download, 
  Printer, 
  Building2, 
  Users, 
  CheckCircle2, 
  Calendar, 
  DollarSign, 
  Percent, 
  Plus, 
  Trash2, 
  Copy, 
  Check, 
  ExternalLink, 
  Eye, 
  Edit3, 
  MessageCircle, 
  ShieldCheck, 
  Clock, 
  Sparkles,
  Award,
  RefreshCw,
  Search,
  ChevronDown,
  AlertCircle
} from 'lucide-react';
import { Company, Course, CommercialQuote, QuoteItem, AccessPeriod } from '../types';
import { useFirebase } from '../context/FirebaseContext';
import { fetchQuotesAdmin, saveQuoteDoc } from '../services/firestoreLmsService';
import { sendAutomatedEmail } from '../services/emailService';

interface AdminQuoteManagerProps {
  companies: Company[];
  courses: Course[];
  initialSelectedCompanyId?: string;
  onNotifyToast?: (msg: string, type?: 'success' | 'error') => void;
}

export const AdminQuoteManager: React.FC<AdminQuoteManagerProps> = ({
  companies,
  courses,
  initialSelectedCompanyId,
  onNotifyToast,
}) => {
  const { isVerifiedAdminUser } = useFirebase();
  const WHATSAPP_NUMBER = '50487901466';

  // State: Selected pre-existing company or custom
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>(
    initialSelectedCompanyId || (companies[0]?.id || 'custom')
  );

  // Quote Header details
  const [quoteNumber, setQuoteNumber] = useState<string>(`COT-2026-${Math.floor(100 + Math.random() * 900)}`);
  const [issueDate, setIssueDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [validUntilDate, setValidUntilDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 15);
    return d.toISOString().split('T')[0];
  });

  // Client Details
  const selectedCompany = useMemo(() => companies.find(c => c.id === selectedCompanyId), [companies, selectedCompanyId]);
  
  const [companyName, setCompanyName] = useState<string>(selectedCompany?.name || 'Corporación Financiera del Norte S.A.');
  const [contactName, setContactName] = useState<string>(selectedCompany?.contactName || 'Lic. Fernando Morales');
  const [contactEmail, setContactEmail] = useState<string>(selectedCompany?.email || 'fmorales@corpfinanciera.hn');
  const [contactPhone, setContactPhone] = useState<string>('+504 9876-5432');
  const [legalId, setLegalId] = useState<string>(selectedCompany?.legalId || '0801-1988-12345');

  // Plan Tier & Period
  const [planTier, setPlanTier] = useState<'DEMO' | 'MENSUAL' | 'TRIMESTRAL' | 'SEMESTRAL' | 'ANUAL' | 'CUSTOM'>('SEMESTRAL');
  const [planTitle, setPlanTitle] = useState<string>('Membresía Corporativa Semestral (6 Meses)');
  const [currency, setCurrency] = useState<'USD' | 'HNL'>('USD');
  const [collaboratorsCount, setCollaboratorsCount] = useState<number>(selectedCompany?.maxCollaborators || 25);

  // Currency symbol
  const currSymbol = currency === 'USD' ? '$' : 'L';

  // Items in Quote
  const [items, setItems] = useState<QuoteItem[]>([
    {
      id: 'item-1',
      concept: 'Licencias Corporativas de Formación Virtual 24/7 (Periodo Semestral)',
      detail: 'Acceso ilimitado a capacitaciones en Tecnología, Liderazgo, Cumplimiento y Operaciones con evaluaciones en línea y diplomas con código QR.',
      quantity: 25,
      unitPrice: 24,
      discountPercent: 15,
      subtotal: 510,
    },
    {
      id: 'item-2',
      concept: 'Portal de Gestión y Supervisión para RRHH con Reporte en Excel',
      detail: 'Seguimiento en tiempo real de avance porcentual, tiempo invertido y expedientes académicos.',
      quantity: 1,
      unitPrice: 0,
      discountPercent: 0,
      subtotal: 0,
    }
  ]);

  // Tax and financial summary
  const [taxPercent, setTaxPercent] = useState<number>(15);
  const [paymentTerms, setPaymentTerms] = useState<string>(
    '50% al confirmar la orden y alta de cuentas corporativas, y 50% a los 30 días posteriores. Transferencia bancaria nacional o internacional.'
  );

  // List of benefits in proposal
  const [benefitsList, setBenefitsList] = useState<string[]>([
    'Acceso 24/7 a todas las capacitaciones virtuales desde cualquier dispositivo móvil o de escritorio.',
    'Diplomas de acreditación curricular con código QR verificable en línea y doble firma oficial.',
    'Panel exclusivo de control para Líderes de RRHH con monitoreo de notas y exportación a Excel.',
    'Acompañamiento pedagógico y soporte técnico directo para todos los colaboradores.',
    'Posibilidad de solicitar módulos complementarios y temarios específicos para su organización.'
  ]);

  // Modal: Semi-automatic Email Dispatch
  const [showEmailDispatchModal, setShowEmailDispatchModal] = useState(false);
  const [emailSubjectDraft, setEmailSubjectDraft] = useState('');
  const [emailBodyDraft, setEmailBodyDraft] = useState('');
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [quoteSentNotice, setQuoteSentNotice] = useState<{ message: string; isError?: boolean } | null>(null);

  // Quote History
  const [quoteHistory, setQuoteHistory] = useState<CommercialQuote[]>([
    {
      id: 'q-demo-1',
      quoteNumber: 'COT-2026-081',
      companyId: companies[0]?.id,
      companyName: companies[0]?.name || 'Banco Financiero de Honduras',
      contactName: companies[0]?.contactName || 'Lic. Fernando Valle',
      contactEmail: companies[0]?.email || 'rrhh@bancofinanciero.hn',
      contactPhone: '+504 9876-1234',
      legalId: '0801-1990-44211',
      issueDate: '2026-11-02',
      validUntilDate: '2026-11-17',
      currency: 'USD',
      planTier: 'SEMESTRAL',
      planTitle: 'Membresía Corporativa Semestral (6 Meses)',
      collaboratorsCount: 30,
      includedCourseIds: ['c-1', 'c-2'],
      includedCoursesSummary: 'Catálogo General Completo (Tecnología, Liderazgo y Cumplimiento)',
      items: [
        {
          id: 'it-1',
          concept: 'Membresía Corporativa Semestral (30 Colaboradores)',
          detail: 'Acceso 24/7 con diplomas QR',
          quantity: 30,
          unitPrice: 22,
          discountPercent: 10,
          subtotal: 594,
        }
      ],
      subtotal: 660,
      discountAmount: 66,
      taxPercent: 15,
      taxAmount: 89.1,
      totalAmount: 683.1,
      paymentTerms: '50% inicio, 50% a 30 días.',
      benefitsList: ['Acceso 24/7', 'Diplomas QR', 'Panel RRHH'],
      status: 'SENT',
      sentAt: '2026-11-02 11:20',
      lastSentEmail: 'rrhh@bancofinanciero.hn',
      directorName: 'Lic. Héctor J. Suazo',
      directorTitle: 'Gerente General',
    }
  ]);

  useEffect(() => {
    if (!isVerifiedAdminUser) return;
    let cancelled = false;
    fetchQuotesAdmin()
      .then((remoteQuotes) => {
        if (!cancelled && remoteQuotes.length > 0) {
          setQuoteHistory(remoteQuotes);
        }
      })
      .catch((err) => {
        console.error('Error loading quotes from Firestore:', err);
      });
    return () => {
      cancelled = true;
    };
  }, [isVerifiedAdminUser]);

  // Recalculate totals
  const subtotal = useMemo(() => {
    return items.reduce((acc, item) => acc + (item.quantity * item.unitPrice), 0);
  }, [items]);

  const discountAmount = useMemo(() => {
    return items.reduce((acc, item) => {
      const gross = item.quantity * item.unitPrice;
      return acc + (gross * (item.discountPercent / 100));
    }, 0);
  }, [items]);

  const baseAfterDiscount = subtotal - discountAmount;
  const taxAmount = useMemo(() => {
    return baseAfterDiscount * (taxPercent / 100);
  }, [baseAfterDiscount, taxPercent]);

  const totalAmount = baseAfterDiscount + taxAmount;

  // Sync with company change
  const handleSelectCompany = (compId: string) => {
    setSelectedCompanyId(compId);
    if (compId === 'custom') {
      setCompanyName('');
      setContactName('');
      setContactEmail('');
      setLegalId('');
      return;
    }
    const c = companies.find(item => item.id === compId);
    if (c) {
      setCompanyName(c.name);
      setContactName(c.contactName || '');
      setContactEmail(c.email);
      setLegalId(c.legalId || '');
      setCollaboratorsCount(c.maxCollaborators || 20);
      
      // Update first item quantity
      setItems(prev => prev.map((item, idx) => idx === 0 ? {
        ...item,
        quantity: c.maxCollaborators || 20,
        subtotal: (c.maxCollaborators || 20) * item.unitPrice * (1 - item.discountPercent / 100),
      } : item));
    }
  };

  // Quick 1-Click Presets
  const applyPreset = (presetType: 'PYME_6M' | 'BUSINESS_6M' | 'ENTERPRISE_12M' | 'DEMO_4D') => {
    if (presetType === 'PYME_6M') {
      setPlanTier('SEMESTRAL');
      setPlanTitle('Plan Pyme Starter (6 Meses)');
      setCollaboratorsCount(10);
      setItems([
        {
          id: 'item-1',
          concept: 'Membresía Pyme de Capacitación Virtual (6 Meses)',
          detail: 'Acceso para 10 colaboradores al catálogo de capacitaciones con evaluaciones y diplomas QR.',
          quantity: 10,
          unitPrice: 28,
          discountPercent: 10,
          subtotal: 252,
        },
        {
          id: 'item-2',
          concept: 'Panel de Seguimiento para RRHH',
          detail: 'Dashboard de calificaciones y reportes en Excel.',
          quantity: 1,
          unitPrice: 0,
          discountPercent: 0,
          subtotal: 0,
        }
      ]);
    } else if (presetType === 'BUSINESS_6M') {
      setPlanTier('SEMESTRAL');
      setPlanTitle('Plan Business Corporativo (6 Meses - Más Solicitado)');
      setCollaboratorsCount(25);
      setItems([
        {
          id: 'item-1',
          concept: 'Membresía Business de Capacitación Virtual (6 Meses)',
          detail: 'Acceso para 25 colaboradores con cupos reasignables, evaluaciones y diplomas oficiales.',
          quantity: 25,
          unitPrice: 24,
          discountPercent: 15,
          subtotal: 510,
        },
        {
          id: 'item-2',
          concept: 'Taller Virtual Exclusivo de Inducción para Líderes de RRHH',
          detail: 'Sesión de orientación metodológica para directivos.',
          quantity: 1,
          unitPrice: 0,
          discountPercent: 0,
          subtotal: 0,
        }
      ]);
    } else if (presetType === 'ENTERPRISE_12M') {
      setPlanTier('ANUAL');
      setPlanTitle('Plan Enterprise Anual (12 Meses - Máximo Descuento)');
      setCollaboratorsCount(50);
      setItems([
        {
          id: 'item-1',
          concept: 'Membresía Enterprise Anual Ilimitada (12 Meses)',
          detail: 'Formación continua durante 1 año calendario para 50 colaboradores, diseño de capacitaciones a medida y soporte VIP.',
          quantity: 50,
          unitPrice: 38,
          discountPercent: 25,
          subtotal: 1425,
        },
        {
          id: 'item-2',
          concept: 'Diseño de Capacitación a la Medida de la Empresa',
          detail: 'Elaboración de temario, clases en video y evaluación adaptadas a la directriz corporativa.',
          quantity: 1,
          unitPrice: 0,
          discountPercent: 0,
          subtotal: 0,
        }
      ]);
    } else if (presetType === 'DEMO_4D') {
      setPlanTier('DEMO');
      setPlanTitle('Acceso de Demostración Institucional (4 Días • 3 Cursos)');
      setCollaboratorsCount(10);
      setItems([
        {
          id: 'item-1',
          concept: 'Prueba Piloto Institucional (4 Días de Vigencia / 96 Horas)',
          detail: 'Habilitación de hasta 3 capacitaciones seleccionadas para evaluación de líderes y directivos.',
          quantity: 10,
          unitPrice: 0,
          discountPercent: 0,
          subtotal: 0,
        }
      ]);
      setTaxPercent(0);
    }
  };

  // Item management
  const handleAddItem = () => {
    const newItem: QuoteItem = {
      id: `item-${Date.now()}`,
      concept: 'Capacitación o Servicio Adicional',
      detail: 'Descripción del servicio o módulo formativo complementario.',
      quantity: 1,
      unitPrice: 50,
      discountPercent: 0,
      subtotal: 50,
    };
    setItems(prev => [...prev, newItem]);
  };

  const handleUpdateItem = (id: string, field: keyof QuoteItem, value: any) => {
    setItems(prev => prev.map(item => {
      if (item.id !== id) return item;
      const updated = { ...item, [field]: value };
      const gross = (field === 'quantity' ? Number(value) : item.quantity) * (field === 'unitPrice' ? Number(value) : item.unitPrice);
      const disc = field === 'discountPercent' ? Number(value) : item.discountPercent;
      updated.subtotal = Math.round(gross * (1 - disc / 100) * 100) / 100;
      return updated;
    }));
  };

  const handleDeleteItem = (id: string) => {
    if (items.length <= 1) {
      alert('La cotización debe contener al menos un ítem.');
      return;
    }
    setItems(prev => prev.filter(i => i.id !== id));
  };

  // Prepare Semi-automatic Email Dispatch
  const handleOpenEmailDispatch = () => {
    const defaultSubject = `[Cotización Oficial TalentUp Academy] Propuesta Comercial de Capacitación para ${companyName} (Ref: ${quoteNumber})`;
    
    let defaultBody = `Estimado(a) ${contactName || 'Líder de Gestión Humana'},\n`;
    defaultBody += `Equipo Directivo de ${companyName},\n\n`;
    defaultBody += `Es un placer saludarle de parte de TalentUp Academy by Optimun Talent. Adjuntamos y presentamos nuestra propuesta económica oficial para el fortalecimiento y desarrollo de su equipo de trabajo:\n\n`;
    defaultBody += `📄 DETALLE DE LA PROPUESTA (Ref: ${quoteNumber}):\n`;
    defaultBody += `• Plan Propuesto: ${planTitle}\n`;
    defaultBody += `• Colaboradores Estimados: ${collaboratorsCount} personas\n`;
    defaultBody += `• Vigencia de la Oferta: Hasta el ${validUntilDate}\n\n`;
    defaultBody += `💰 RESUMEN FINANCIERO:\n`;
    defaultBody += `• Subtotal Bruto: ${currSymbol} ${subtotal.toFixed(2)}\n`;
    if (discountAmount > 0) {
      defaultBody += `• Descuento Corporativo: -${currSymbol} ${discountAmount.toFixed(2)}\n`;
    }
    if (taxPercent > 0) {
      defaultBody += `• Impuesto (${taxPercent}%): ${currSymbol} ${taxAmount.toFixed(2)}\n`;
    }
    defaultBody += `• TOTAL DE INVERSIÓN: ${currSymbol} ${totalAmount.toFixed(2)} ${currency}\n\n`;
    defaultBody += `⭐ BENEFICIOS PRINCIPALES INCLUIDOS:\n`;
    benefitsList.slice(0, 4).forEach((b, i) => {
      defaultBody += `  ${i + 1}. ${b}\n`;
    });
    defaultBody += `\n💳 CONDICIONES COMERCIALES:\n`;
    defaultBody += `${paymentTerms}\n\n`;
    defaultBody += `Para confirmar la aceptación de esta propuesta o coordinar el alta inmediata de su empresa, puede responder directamente a este correo o escribir a nuestro WhatsApp Oficial de Atención Corporativa (+504 8790-1466).\n\n`;
    defaultBody += `Atentamente,\n\n`;
    defaultBody += `LIC. HÉCTOR J. SUAZO\n`;
    defaultBody += `Gerente General & Dirección Académica\n`;
    defaultBody += `TalentUp Academy by Optimun Talent - Formación Corporativa Integral\n`;
    defaultBody += `Plataforma Oficial: https://optimuntalent-hn2026.github.io/TalentUp-Academy/\n`;
    defaultBody += `optimuntalent@gmail.com | +504 8790-1466\n`;

    setEmailSubjectDraft(defaultSubject);
    setEmailBodyDraft(defaultBody);
    setShowEmailDispatchModal(true);
  };

  // Execute Dispatch via EmailJS without blocking quote record persistence
  const handleConfirmSendEmail = async () => {
    setIsSendingEmail(true);

    const newQuoteRecord: CommercialQuote = {
      id: `quote-${Date.now()}`,
      quoteNumber,
      companyId: selectedCompany?.id,
      companyName,
      contactName,
      contactEmail,
      contactPhone,
      legalId,
      issueDate,
      validUntilDate,
      currency,
      planTier,
      planTitle,
      collaboratorsCount,
      includedCourseIds: [],
      includedCoursesSummary: 'Capacitaciones corporativas según catálogo acordado',
      items,
      subtotal,
      discountAmount,
      taxPercent,
      taxAmount,
      totalAmount,
      paymentTerms,
      benefitsList,
      status: 'SENT',
      sentAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
      lastSentEmail: contactEmail,
      directorName: 'Lic. Héctor J. Suazo',
      directorTitle: 'Gerente General',
    };

    try {
      const emailResult = await sendAutomatedEmail({
        to_email: contactEmail,
        user_name: contactName || companyName || 'Cliente',
        subject: emailSubjectDraft,
        message: emailBodyDraft,
      });

      if (emailResult.success) {
        const msg = `¡Cotización ${quoteNumber} enviada por correo con éxito a ${contactEmail}!`;
        setQuoteSentNotice({ message: msg, isError: false });
        onNotifyToast?.(msg, 'success');
      } else {
        const errMsg = `Cotización ${quoteNumber} guardada, pero hubo un error al enviar el correo a ${contactEmail}: ${emailResult.error || 'Error de EmailJS'}`;
        setQuoteSentNotice({ message: errMsg, isError: true });
        onNotifyToast?.(errMsg, 'error');
      }
    } catch (err: any) {
      const errMsg = `Cotización ${quoteNumber} guardada, pero falló el envío automático de correo: ${err?.message || 'Error inesperado'}`;
      setQuoteSentNotice({ message: errMsg, isError: true });
      onNotifyToast?.(errMsg, 'error');
    } finally {
      setIsSendingEmail(false);
      setShowEmailDispatchModal(false);

      setQuoteHistory(prev => [newQuoteRecord, ...prev]);
      if (isVerifiedAdminUser) {
        saveQuoteDoc(newQuoteRecord).catch((err) => {
          console.error('Error saving quote to Firestore:', err);
        });
      }
      setTimeout(() => setQuoteSentNotice(null), 7000);
    }
  };

  // WhatsApp Link for quote
  const whatsappQuoteUrl = useMemo(() => {
    let msg = `¡Hola ${contactName || 'Estimado Cliente'}! 👋\n\n`;
    msg += `Comparto la *Cotización Oficial de Capacitación* de *TalentUp Academy by Optimun Talent* para *${companyName}*:\n\n`;
    msg += `📄 *Folio:* ${quoteNumber}\n`;
    msg += `📦 *Plan:* ${planTitle}\n`;
    msg += `👥 *Cupos:* ${collaboratorsCount} colaboradores\n`;
    msg += `💵 *Inversión Total:* *${currSymbol} ${totalAmount.toFixed(2)} ${currency}*\n`;
    msg += `📅 *Validez de Oferta:* ${validUntilDate}\n\n`;
    msg += `Quedo atento(a) para coordinar el alta de sus colaboradores en la plataforma virtual. ¡Saludos cordiales!`;
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
  }, [contactName, companyName, quoteNumber, planTitle, collaboratorsCount, currSymbol, totalAmount, currency, validUntilDate]);

  // Mailto Link for manual client
  const mailtoQuoteUrl = useMemo(() => {
    const encSubject = encodeURIComponent(emailSubjectDraft);
    const encBody = encodeURIComponent(emailBodyDraft);
    return `mailto:${contactEmail}?subject=${encSubject}&body=${encBody}`;
  }, [contactEmail, emailSubjectDraft, emailBodyDraft]);

  return (
    <div className="space-y-6 animate-fadeIn">
      
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-[#133C4E] to-slate-900 text-white p-6 rounded-3xl border border-slate-800 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-[#C8933E]/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#C8933E]/20 text-amber-300 text-xs font-bold border border-[#C8933E]/40">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Emisión de Propuestas Comerciales & Cotizaciones</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Generador & Envío Semi-Automático de Cotizaciones
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              Crea propuestas comerciales prediseñadas en formato formal de TalentUp Academy by Optimun Talent, edita valores, calcula subtotales e impuestos, y <strong>envía cotizaciones de manera semi-automática al correo electrónico</strong> de tus clientes en 1 clic.
            </p>
          </div>

          {/* Quick Presets */}
          <div className="flex flex-col gap-2 shrink-0">
            <span className="text-[11px] font-bold text-amber-300 uppercase tracking-wider">Plantillas Rápidas:</span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => applyPreset('PYME_6M')}
                className="px-2.5 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-bold transition-all border border-white/10"
              >
                Pyme (10 colab • 6M)
              </button>
              <button
                type="button"
                onClick={() => applyPreset('BUSINESS_6M')}
                className="px-2.5 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 rounded-xl text-xs font-bold transition-all border border-amber-500/30"
              >
                Business (25 colab • 6M)
              </button>
              <button
                type="button"
                onClick={() => applyPreset('ENTERPRISE_12M')}
                className="px-2.5 py-1.5 bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-300 rounded-xl text-xs font-bold transition-all border border-indigo-500/30"
              >
                Enterprise (50 colab • 1A)
              </button>
              <button
                type="button"
                onClick={() => applyPreset('DEMO_4D')}
                className="px-2.5 py-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 rounded-xl text-xs font-bold transition-all border border-emerald-500/30"
              >
                Demo 4 Días ($0)
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Email Dispatch Notice (Success or Error) */}
      {quoteSentNotice && (
        <div className={`p-4 rounded-2xl flex items-center justify-between gap-3 shadow-sm animate-fadeIn border ${
          quoteSentNotice.isError
            ? 'bg-rose-50 border-rose-300 text-rose-950'
            : 'bg-emerald-50 border-emerald-300 text-emerald-950'
        }`}>
          <div className="flex items-center gap-3">
            {quoteSentNotice.isError ? (
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            )}
            <span className="text-xs font-bold">{quoteSentNotice.message}</span>
          </div>
          <button
            onClick={() => setQuoteSentNotice(null)}
            className={`text-xs font-bold ${quoteSentNotice.isError ? 'text-rose-700 hover:text-rose-950' : 'text-emerald-700 hover:text-emerald-950'}`}
          >
            Cerrar
          </button>
        </div>
      )}

      {/* Main Grid: Controls & Live Document Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: EDIT CONTROLS (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          
          {/* Client Selection Card */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3.5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-black text-slate-900">1. Datos del Cliente / Empresa</h3>
              </div>
              <span className="text-[10px] bg-blue-50 text-blue-700 font-bold px-2 py-0.5 rounded-md">
                Pre-llenado 1-Clic
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Cargar Empresa Registrada:</label>
              <select
                value={selectedCompanyId}
                onChange={(e) => handleSelectCompany(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="custom">-- Ingresar Nuevo Cliente Prospecto Manualmente --</option>
                {companies.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.isDemo ? '(Demo 4 Días)' : `(${c.maxCollaborators} cupos)`}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Nombre de la Empresa: *</label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Ej. Banco Continental S.A."
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Contacto / Líder de RRHH: *</label>
                <input
                  type="text"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Ej. Lic. Claudia Reyes"
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Correo Electrónico (Para Envío): *</label>
                <input
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="rrhh@empresa.com"
                  className="w-full p-2 bg-blue-50/60 border border-blue-200 rounded-xl font-mono text-blue-950 font-bold"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Teléfono / WhatsApp:</label>
                <input
                  type="text"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="+504 9999-0000"
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Folio Cotización:</label>
                <input
                  type="text"
                  value={quoteNumber}
                  onChange={(e) => setQuoteNumber(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-mono font-black text-slate-800"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Válida Hasta:</label>
                <input
                  type="date"
                  value={validUntilDate}
                  onChange={(e) => setValidUntilDate(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-semibold"
                />
              </div>
            </div>
          </div>

          {/* Items & Financial Breakdown Card */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-black text-slate-900">2. Ítems & Desglose Financiero</h3>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="font-bold text-slate-600">Moneda:</span>
                <select
                  value={currency}
                  onChange={(e: any) => setCurrency(e.target.value)}
                  className="p-1 border border-slate-300 rounded-lg font-black text-slate-800 bg-white"
                >
                  <option value="USD">USD ($)</option>
                  <option value="HNL">HNL (L)</option>
                </select>
              </div>
            </div>

            {/* List of Items Editor */}
            <div className="space-y-3">
              {items.map((item, index) => (
                <div key={item.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black text-slate-800">Ítem #{index + 1}</span>
                    <button
                      type="button"
                      onClick={() => handleDeleteItem(item.id)}
                      className="text-slate-400 hover:text-rose-600 p-1"
                      title="Eliminar este ítem"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <input
                    type="text"
                    value={item.concept}
                    onChange={(e) => handleUpdateItem(item.id, 'concept', e.target.value)}
                    placeholder="Concepto del servicio..."
                    className="w-full p-1.5 bg-white border border-slate-200 rounded-lg font-bold text-slate-900"
                  />

                  <textarea
                    rows={2}
                    value={item.detail}
                    onChange={(e) => handleUpdateItem(item.id, 'detail', e.target.value)}
                    placeholder="Detalle o especificación..."
                    className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-[11px] text-slate-600"
                  />

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <span className="block text-[10px] font-bold text-slate-500">Cantidad:</span>
                      <input
                        type="number"
                        min={1}
                        value={item.quantity}
                        onChange={(e) => handleUpdateItem(item.id, 'quantity', Number(e.target.value))}
                        className="w-full p-1 bg-white border border-slate-200 rounded-lg font-bold text-center"
                      />
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold text-slate-500">Precio Unit ({currSymbol}):</span>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        value={item.unitPrice}
                        onChange={(e) => handleUpdateItem(item.id, 'unitPrice', Number(e.target.value))}
                        className="w-full p-1 bg-white border border-slate-200 rounded-lg font-bold text-center"
                      />
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold text-slate-500">Desc. (%):</span>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={item.discountPercent}
                        onChange={(e) => handleUpdateItem(item.id, 'discountPercent', Number(e.target.value))}
                        className="w-full p-1 bg-white border border-slate-200 rounded-lg font-bold text-center text-emerald-700"
                      />
                    </div>
                  </div>

                  <div className="text-right text-[11px] font-bold text-slate-800 pt-1">
                    Subtotal Ítem: <span className="font-black text-slate-900">{currSymbol} {item.subtotal.toFixed(2)}</span>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={handleAddItem}
                className="w-full py-2 border border-dashed border-slate-300 hover:border-slate-400 bg-white hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Agregar Otro Concepto a la Cotización</span>
              </button>
            </div>

            {/* Financial Totals */}
            <div className="p-3.5 bg-slate-100/80 rounded-xl space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal Bruto:</span>
                <span className="font-bold">{currSymbol} {subtotal.toFixed(2)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-bold">
                  <span>Descuento Corporativo:</span>
                  <span>-{currSymbol} {discountAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between items-center text-slate-600 pt-1 border-t border-slate-200">
                <div className="flex items-center gap-1">
                  <span>Impuesto / ISV:</span>
                  <select
                    value={taxPercent}
                    onChange={(e) => setTaxPercent(Number(e.target.value))}
                    className="p-0.5 bg-white border border-slate-300 rounded text-[11px] font-bold"
                  >
                    <option value={0}>0% (Exento)</option>
                    <option value={15}>15% (Estándar)</option>
                    <option value={18}>18% (Servicios)</option>
                  </select>
                </div>
                <span className="font-bold">{currSymbol} {taxAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm font-black text-slate-900 pt-1.5 border-t border-slate-300">
                <span>TOTAL FINAL:</span>
                <span className="text-base text-blue-900">{currSymbol} {totalAmount.toFixed(2)} {currency}</span>
              </div>
            </div>

            {/* Commercial terms & payment */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Condiciones de Pago & Términos Comerciales:
              </label>
              <textarea
                rows={2}
                value={paymentTerms}
                onChange={(e) => setPaymentTerms(e.target.value)}
                className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
              />
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: PREVIEW OF OFFICIAL QUOTATION (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          
          {/* Action Header above Preview */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-amber-600" />
              <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
                Formato Prediseñado Oficial &bull; Vista de Impresión / Envío
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* WhatsApp Share */}
              <a
                href={whatsappQuoteUrl}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5"
                title="Compartir cotización por WhatsApp"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </a>

              {/* Print / PDF */}
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                title="Imprimir o guardar como PDF"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Imprimir / PDF</span>
              </button>

              {/* SEMI-AUTOMATIC EMAIL BUTTON (HIGHLIGHTED) */}
              <button
                type="button"
                onClick={handleOpenEmailDispatch}
                className="px-4 py-2 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-500 hover:to-indigo-500 text-white font-black rounded-xl text-xs shadow-md shadow-blue-600/20 transition-all flex items-center gap-2 cursor-pointer hover:scale-[1.02]"
              >
                <Send className="w-4 h-4" />
                <span>Enviar al Correo del Cliente</span>
              </button>
            </div>
          </div>

          {/* OFFICIAL CORPORATE QUOTATION SHEET (PREDESIGNED DOCUMENT) */}
          <div id="print-quote-document" className="bg-white rounded-3xl border-2 border-slate-200 shadow-md p-8 text-slate-900 space-y-6 relative overflow-hidden">
            
            {/* Top Ornamental Bar */}
            <div className="absolute top-0 left-0 right-0 h-3 bg-gradient-to-r from-[#133C4E] via-[#C8933E] to-[#133C4E]" />

            {/* Document Header */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pt-2 border-b border-slate-200 pb-6">
              
              {/* Brand Logo & Info */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-3">
                  <img
                    src="/logo_ot.jpg"
                    alt="TalentUp Academy by Optimun Talent Logo"
                    className="w-12 h-12 rounded-2xl object-cover border-2 border-[#C8933E] shadow-sm shrink-0"
                  />
                  <div>
                    <h1 className="text-lg font-black text-[#133C4E] tracking-tight font-serif leading-tight">
                      TALENTUP ACADEMY
                    </h1>
                    <p className="text-[11px] font-bold text-[#C8933E] tracking-wide">
                      by Optimun Talent
                    </p>
                  </div>
                </div>
                <div className="text-[11px] text-slate-500 space-y-0.5 pt-1">
                  <p>Honduras &bull; Centroamérica</p>
                  <p>Correo Oficial: <span className="text-slate-800 font-semibold">optimuntalent@gmail.com</span></p>
                  <p>WhatsApp Corporativo: <span className="text-slate-800 font-semibold">+504 8790-1466</span></p>
                </div>
              </div>

              {/* Quote Folio Box */}
              <div className="bg-gradient-to-br from-slate-50 to-slate-100 p-4 rounded-2xl border border-slate-200 text-right min-w-[200px] shadow-xs">
                <span className="text-[11px] font-black uppercase text-[#133C4E] tracking-wider block">
                  Propuesta Comercial
                </span>
                <span className="text-xl font-mono font-black text-[#C8933E] block">
                  {quoteNumber}
                </span>
                <div className="text-[10px] text-slate-500 pt-2 space-y-0.5">
                  <p><strong>Fecha de Emisión:</strong> {issueDate}</p>
                  <p><strong>Vigencia de Oferta:</strong> {validUntilDate}</p>
                </div>
              </div>
            </div>

            {/* Client Info Banner */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-[10px] font-black uppercase text-slate-400 block tracking-wider">
                  Cotizado Para:
                </span>
                <h3 className="text-sm font-black text-slate-900 mt-0.5">{companyName || 'Empresa Cliente'}</h3>
                {contactName && <p className="text-slate-600 mt-0.5"><strong>Atención:</strong> {contactName}</p>}
                {legalId && <p className="text-slate-500 font-mono text-[11px]"><strong>RTN / ID:</strong> {legalId}</p>}
              </div>

              <div className="sm:text-right">
                <span className="text-[10px] font-black uppercase text-slate-400 block tracking-wider">
                  Datos de Entrega:
                </span>
                <p className="font-mono text-blue-900 font-bold mt-0.5">{contactEmail}</p>
                {contactPhone && <p className="text-slate-600 font-mono text-[11px]">{contactPhone}</p>}
                <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-900 border border-amber-300">
                  {planTitle}
                </span>
              </div>
            </div>

            {/* Official Items Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border border-slate-200 rounded-xl overflow-hidden">
                <thead className="bg-[#133C4E] text-white text-[11px] uppercase tracking-wider font-bold">
                  <tr>
                    <th className="py-2.5 px-3">#</th>
                    <th className="py-2.5 px-3">Concepto & Alcance del Servicio</th>
                    <th className="py-2.5 px-3 text-center">Cant.</th>
                    <th className="py-2.5 px-3 text-right">Precio Unit.</th>
                    <th className="py-2.5 px-3 text-right">Desc.</th>
                    <th className="py-2.5 px-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item, idx) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3 text-slate-400 font-mono text-[11px]">{idx + 1}</td>
                      <td className="py-3 px-3 max-w-sm">
                        <p className="font-bold text-slate-900">{item.concept}</p>
                        <p className="text-[11px] text-slate-500 leading-relaxed mt-0.5">{item.detail}</p>
                      </td>
                      <td className="py-3 px-3 text-center font-bold text-slate-800">{item.quantity}</td>
                      <td className="py-3 px-3 text-right font-mono text-slate-700">{currSymbol} {item.unitPrice.toFixed(2)}</td>
                      <td className="py-3 px-3 text-right font-mono text-emerald-700 font-bold">
                        {item.discountPercent > 0 ? `${item.discountPercent}%` : '-'}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-black text-slate-900">
                        {currSymbol} {item.subtotal.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Financial Summary Box */}
            <div className="flex flex-col sm:flex-row justify-between gap-6 pt-2">
              <div className="space-y-2 max-w-sm text-xs">
                <span className="font-bold text-[#133C4E] block text-[11px] uppercase tracking-wider">
                  Condiciones Comerciales & Forma de Pago:
                </span>
                <p className="text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-200 leading-relaxed text-[11px]">
                  {paymentTerms}
                </p>
              </div>

              <div className="w-full sm:w-64 space-y-1.5 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal:</span>
                  <span className="font-bold font-mono">{currSymbol} {subtotal.toFixed(2)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-bold">
                    <span>Descuento Aplicado:</span>
                    <span className="font-mono">-{currSymbol} {discountAmount.toFixed(2)}</span>
                  </div>
                )}
                {taxPercent > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>Impuesto ({taxPercent}%):</span>
                    <span className="font-bold font-mono">{currSymbol} {taxAmount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-black text-[#133C4E] pt-2 border-t-2 border-slate-300">
                  <span>TOTAL A PAGAR:</span>
                  <span className="font-mono text-[#C8933E]">{currSymbol} {totalAmount.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Benefits Included in Quote */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-50/50 to-orange-50/50 border border-amber-200 space-y-2">
              <span className="text-[11px] font-black uppercase text-amber-950 flex items-center gap-1.5 tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                Valores Agregados & Beneficios Institucionales Incluidos:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-amber-950">
                {benefitsList.map((b, idx) => (
                  <div key={idx} className="flex items-start gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{b}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Formal Signature & Closing */}
            <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row sm:items-end justify-between gap-6 text-xs">
              <div className="space-y-1">
                {/* Signature typography */}
                <div className="font-serif italic text-2xl text-slate-900 border-b border-slate-400 pb-1 w-64" style={{ fontFamily: 'Playfair Display, Georgia, serif' }}>
                  Héctor J. Suazo
                </div>
                <p className="font-black text-slate-900 text-xs">LIC. HÉCTOR J. SUAZO</p>
                <p className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">Gerente General &bull; TalentUp Academy by Optimun Talent</p>
              </div>

              <div className="text-right text-[10px] text-slate-400 space-y-0.5">
                <p>Propuesta emitida conforme a las políticas de TalentUp Academy by Optimun Talent.</p>
                <p>Validez oficial para contratación de membresías corporativas y servicios B2B.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL: SEMI-AUTOMATIC EMAIL SENDER */}
      {showEmailDispatchModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto space-y-4">
            
            {/* Modal Header */}
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-blue-600/20 shrink-0">
                <Send className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base font-black text-slate-900">
                  Enviar Cotización por Correo Electrónico
                </h3>
                <p className="text-xs text-slate-500">
                  Formato prediseñado y editable listo para enviar al cliente
                </p>
              </div>
            </div>

            {/* Recipient summary */}
            <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-2xl flex items-center justify-between gap-3 text-xs">
              <div>
                <span className="text-slate-500 block text-[10px] font-bold uppercase">Destinatario Oficial:</span>
                <span className="font-black text-blue-950">{contactName} &bull; {companyName}</span>
                <span className="font-mono text-blue-800 block text-[11px]">{contactEmail}</span>
              </div>
              <span className="px-2.5 py-1 rounded-full text-xs font-black bg-blue-600 text-white shadow-xs">
                Ref: {quoteNumber}
              </span>
            </div>

            {/* Editable Subject */}
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Asunto del Correo:
              </label>
              <input
                type="text"
                value={emailSubjectDraft}
                onChange={(e) => setEmailSubjectDraft(e.target.value)}
                className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Editable Body */}
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                Cuerpo del Correo con la Cotización (Editable):
              </label>
              <textarea
                rows={12}
                value={emailBodyDraft}
                onChange={(e) => setEmailBodyDraft(e.target.value)}
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-800 leading-relaxed outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Modal Actions */}
            <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <a
                href={mailtoQuoteUrl}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors flex items-center gap-1.5"
                title="Abrir este correo en Gmail o Outlook de tu computadora"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Abrir en Gmail / Outlook</span>
              </a>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowEmailDispatchModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-700 font-semibold rounded-xl text-xs hover:bg-slate-50 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleConfirmSendEmail}
                  disabled={isSendingEmail}
                  className="px-5 py-2.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-500 hover:to-indigo-500 text-white font-black rounded-xl text-xs shadow-md shadow-blue-600/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  <span>{isSendingEmail ? 'Enviando...' : 'Confirmar Envío al Cliente'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* QUOTE HISTORY LIST */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-black text-slate-900">
              Historial de Cotizaciones Emitidas & Enviadas
            </h3>
          </div>
          <span className="text-xs text-slate-400">
            {quoteHistory.length} cotizaciones registradas
          </span>
        </div>

        <div className="space-y-3">
          {quoteHistory.map((q) => (
            <div
              key={q.id}
              className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 hover:border-slate-300 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-md text-[11px] font-mono font-black bg-blue-100 text-blue-900">
                    {q.quoteNumber}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-emerald-100 text-emerald-800">
                    Enviada por Correo
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Emitida el {q.issueDate} &bull; Enviada: {q.sentAt || 'Reciente'}
                  </span>
                </div>
                <h4 className="text-sm font-black text-slate-900">{q.companyName}</h4>
                <p className="text-xs text-slate-600">
                  <strong>Plan:</strong> {q.planTitle} &bull; <strong>Destinatario:</strong> {q.contactEmail} ({q.contactName})
                </p>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <div className="text-right">
                  <span className="block text-base font-black text-slate-900 font-mono">
                    {q.currency === 'USD' ? '$' : 'L'} {q.totalAmount.toFixed(2)}
                  </span>
                  <span className="text-[10px] text-slate-400 uppercase font-bold">{q.currency} Total</span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setQuoteNumber(q.quoteNumber);
                    setCompanyName(q.companyName);
                    setContactName(q.contactName);
                    setContactEmail(q.contactEmail);
                    setContactPhone(q.contactPhone || '');
                    setCurrency(q.currency);
                    setPlanTitle(q.planTitle);
                    setCollaboratorsCount(q.collaboratorsCount);
                    setItems(q.items);
                    setTaxPercent(q.taxPercent);
                    setPaymentTerms(q.paymentTerms);
                    window.scrollTo({ top: 400, behavior: 'smooth' });
                  }}
                  className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs rounded-xl transition-all shadow-xs flex items-center gap-1 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-blue-600" />
                  <span>Cargar en Editor</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
