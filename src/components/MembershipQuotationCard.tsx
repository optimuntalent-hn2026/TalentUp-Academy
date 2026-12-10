import React, { useState } from 'react';
import { 
  Building2, 
  GraduationCap, 
  Users, 
  Clock, 
  CheckCircle2, 
  Sparkles, 
  ExternalLink, 
  ShieldCheck, 
  Award, 
  CalendarClock,
  ArrowRight,
  PhoneCall
} from 'lucide-react';
import { User, Company } from '../types';

interface MembershipQuotationCardProps {
  type: 'STUDENT' | 'COMPANY';
  studentUser?: User;
  company?: Company;
  compact?: boolean;
}

export const MembershipQuotationCard: React.FC<MembershipQuotationCardProps> = ({
  type,
  studentUser,
  company,
  compact = false,
}) => {
  // WhatsApp official contact number
  const WHATSAPP_NUMBER = '50487901466';
  const WHATSAPP_DISPLAY = '+504 8790-1466';

  // Student specific state
  const [selectedStudentPlan, setSelectedStudentPlan] = useState<'MENSUAL' | 'SEMESTRAL' | 'ANUAL'>('SEMESTRAL');
  const [studentCustomNote, setStudentCustomNote] = useState('');

  // Company specific state
  const [selectedCompanyTier, setSelectedCompanyTier] = useState<'PYME' | 'BUSINESS' | 'ENTERPRISE'>('BUSINESS');
  const [collaboratorsCount, setCollaboratorsCount] = useState<number>(company?.maxCollaborators || 25);
  const [companyPlanDuration, setCompanyPlanDuration] = useState<'3_MESES' | '6_MESES' | '12_MESES'>('6_MESES');
  const [companySpecificNeeds, setCompanySpecificNeeds] = useState('');

  // Generate Student WhatsApp link
  const getStudentWhatsAppUrl = () => {
    const planLabels = {
      MENSUAL: 'Membresía Individual Mensual (30 días)',
      SEMESTRAL: 'Membresía Individual Semestral (6 meses - Recomendada)',
      ANUAL: 'Membresía Individual Anual (12 meses - Master VIP)',
    };

    const studentName = studentUser?.name || 'Estudiante';
    const studentEmail = studentUser?.email || '';
    const studentId = studentUser?.employeeId || studentUser?.id || '';

    let text = `¡Hola TalentUp Academy by Optimun Talent! 👋\n\n`;
    text += `Soy el estudiante *${studentName}*.\n`;
    if (studentEmail) text += `📧 Correo registrado: ${studentEmail}\n`;
    if (studentId) text += `🆔 ID de usuario: ${studentId}\n`;
    text += `\nQuisiera cotizar los precios y consultar promociones para la *${planLabels[selectedStudentPlan]}*.\n`;
    text += `Me interesa acceder al catálogo completo de capacitaciones virtuales y obtener mis diplomas con validez curricular.\n`;
    
    if (studentCustomNote.trim()) {
      text += `\n📌 Nota adicional: ${studentCustomNote.trim()}\n`;
    }

    text += `\n¿Podrían brindarme información sobre tarifas vigentes y métodos de pago? ¡Muchas gracias!`;

    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
  };

  // Generate Company WhatsApp link
  const getCompanyWhatsAppUrl = () => {
    const tierLabels = {
      PYME: 'Plan Pyme (5 - 15 colaboradores)',
      BUSINESS: 'Plan Business (16 - 50 colaboradores - Más Solicitado)',
      ENTERPRISE: 'Plan Enterprise Corporativo (50+ colaboradores a medida)',
    };

    const durationLabels = {
      '3_MESES': '3 meses',
      '6_MESES': '6 meses',
      '12_MESES': '12 meses (1 año)',
    };

    const companyName = company?.name || 'Nuestra Empresa';
    const contactPerson = company?.contactName || '';
    const companyEmail = company?.email || '';

    let text = `¡Hola equipo de TalentUp Academy by Optimun Talent! 🏢\n\n`;
    text += `Represento a la empresa *${companyName}*.\n`;
    if (contactPerson) text += `👤 Contacto: ${contactPerson}\n`;
    if (companyEmail) text += `📧 Correo corporativo: ${companyEmail}\n`;
    text += `\nEstamos interesados en cotizar una *Membresía Corporativa de Capacitación*:\n`;
    text += `• Nivel seleccionado: *${tierLabels[selectedCompanyTier]}*\n`;
    text += `• Cantidad estimada de colaboradores: *${collaboratorsCount} personas*\n`;
    text += `• Duración requerida: *${durationLabels[companyPlanDuration]}*\n`;

    if (companySpecificNeeds.trim()) {
      text += `• Áreas o temas prioritarios: ${companySpecificNeeds.trim()}\n`;
    }

    text += `\n¿Podrían compartirnos su propuesta comercial formal, tarifas corporativas y beneficios para colaboradores? ¡Quedamos atentos!`;

    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      
      {/* Top Header Banner */}
      <div className="p-6 bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-400/30">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                Cotización Inmediata por WhatsApp
              </span>
              <span className="text-xs font-bold text-slate-300 bg-white/10 px-2.5 py-1 rounded-full">
                {WHATSAPP_DISPLAY}
              </span>
            </div>
            
            <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              {type === 'COMPANY' 
                ? 'Cotiza tu Membresía Corporativa para Equipos' 
                : 'Cotiza tu Membresía de Formación Profesional'}
            </h3>
            
            <p className="text-xs sm:text-sm text-emerald-100/80 max-w-2xl leading-relaxed">
              {type === 'COMPANY'
                ? 'Solicita tarifas personalizadas para capacitar a tus colaboradores con acceso ilimitado a cursos certificados, panel de métricas y diplomas verificables.'
                : 'Elige tu plan de estudio y consulta en tiempo real con un asesor de TalentUp Academy by Optimun Talent las mejores tarifas y promociones vía WhatsApp.'}
            </p>
          </div>

          <div className="shrink-0 flex items-center">
            <a
              href={type === 'COMPANY' ? getCompanyWhatsAppUrl() : getStudentWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs sm:text-sm shadow-lg shadow-emerald-500/30 transition-all flex items-center gap-2 hover:scale-105 active:scale-95 cursor-pointer"
            >
              <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.312.045-.698.077-1.11-.059-.413-.136-.951-.314-1.637-.613-1.442-.628-2.378-2.094-2.45-2.19-.071-.097-.584-.778-.584-1.484 0-.706.368-1.053.5-.1.196.131.144.292.144.42 0 .129.014.238.014.341 0 .103-.014.24-.071.378-.058.137-.367.886-.407.962-.04.075-.084.156-.036.239.049.083.218.361.468.584.321.287.593.376.677.417.083.042.132.036.182-.022.05-.058.214-.249.271-.335.057-.086.115-.072.193-.043.078.029.497.234.582.277.086.042.143.064.164.1.021.036.021.208-.123.613zm-3.392-10.416c-4.408 0-7.994 3.587-7.996 7.996 0 1.41.368 2.784 1.066 3.993l-1.134 4.141 4.236-1.111c1.163.634 2.476.974 3.824.975 4.409 0 7.995-3.587 7.996-7.996 0-4.41-3.587-7.998-7.992-7.998zm0 14.537c-1.194 0-2.36-.32-3.377-.925l-.242-.144-2.508.658.67-2.446-.158-.251c-.664-1.056-1.015-2.277-1.015-3.53 0-3.606 2.934-6.541 6.542-6.541 3.609 0 6.542 2.934 6.543 6.541 0 3.608-2.934 6.542-6.542 6.542z"/>
              </svg>
              <span>Abrir WhatsApp Ahora</span>
            </a>
          </div>
        </div>
      </div>

      {/* Main Body: Interactive Plan Selector */}
      <div className="p-6 space-y-6">
        
        {/* ============================================================== */}
        {/* STUDENT PLAN SELECTOR                                         */}
        {/* ============================================================== */}
        {type === 'STUDENT' && (
          <div className="space-y-6">
            <div>
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-indigo-600" />
                <span>1. Selecciona la Membresía Individual que deseas cotizar:</span>
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Al seleccionar un plan, el enlace de WhatsApp se configurará automáticamente con tu consulta.
              </p>
            </div>

            {/* 3 Student Plans Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              
              {/* PLAN 1: MENSUAL */}
              <div 
                onClick={() => setSelectedStudentPlan('MENSUAL')}
                className={`p-4 rounded-2xl border-2 transition-all cursor-pointer relative flex flex-col justify-between ${
                  selectedStudentPlan === 'MENSUAL'
                    ? 'border-indigo-600 bg-indigo-50/40 shadow-sm'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                      Plan Flex
                    </span>
                    <input 
                      type="radio" 
                      name="studentPlan" 
                      checked={selectedStudentPlan === 'MENSUAL'} 
                      onChange={() => setSelectedStudentPlan('MENSUAL')}
                      className="text-indigo-600 w-4 h-4" 
                    />
                  </div>
                  <h5 className="font-extrabold text-base text-slate-900">Membresía Mensual</h5>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Ideal para profesionales que desean actualizar competencias específicas a su propio ritmo.
                  </p>
                  
                  <ul className="text-xs text-slate-600 space-y-1.5 pt-2">
                    <li className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Acceso ilimitado por 30 días</span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Evaluaciones y Diplomas oficiales</span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Soporte técnico y plataforma 24/7</span>
                    </li>
                  </ul>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between text-xs font-bold text-indigo-700">
                  <span>Consulta precio por WhatsApp</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>

              {/* PLAN 2: SEMESTRAL (RECOMENDADO) */}
              <div 
                onClick={() => setSelectedStudentPlan('SEMESTRAL')}
                className={`p-4 rounded-2xl border-2 transition-all cursor-pointer relative flex flex-col justify-between ${
                  selectedStudentPlan === 'SEMESTRAL'
                    ? 'border-emerald-600 bg-emerald-50/40 shadow-md ring-2 ring-emerald-500/20'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="absolute -top-3 right-4 bg-emerald-600 text-white text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow-sm flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Más Solicitado
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md">
                      Plan Pro (6 Meses)
                    </span>
                    <input 
                      type="radio" 
                      name="studentPlan" 
                      checked={selectedStudentPlan === 'SEMESTRAL'} 
                      onChange={() => setSelectedStudentPlan('SEMESTRAL')}
                      className="text-emerald-600 w-4 h-4" 
                    />
                  </div>
                  <h5 className="font-extrabold text-base text-slate-900">Membresía Semestral</h5>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    6 meses de formación integral para fortalecer tu perfil laboral y ascender profesionalmente.
                  </p>
                  
                  <ul className="text-xs text-slate-600 space-y-1.5 pt-2">
                    <li className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Acceso por 180 días a todo el catálogo</span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Diplomas verificables ilimitados</span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Tarifa preferencial con descuento semestral</span>
                    </li>
                  </ul>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between text-xs font-bold text-emerald-800">
                  <span>Cotizar oferta especial WhatsApp</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>

              {/* PLAN 3: ANUAL */}
              <div 
                onClick={() => setSelectedStudentPlan('ANUAL')}
                className={`p-4 rounded-2xl border-2 transition-all cursor-pointer relative flex flex-col justify-between ${
                  selectedStudentPlan === 'ANUAL'
                    ? 'border-indigo-600 bg-indigo-50/40 shadow-sm'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-purple-700 bg-purple-100 px-2 py-0.5 rounded-md">
                      Plan Master VIP (12 Meses)
                    </span>
                    <input 
                      type="radio" 
                      name="studentPlan" 
                      checked={selectedStudentPlan === 'ANUAL'} 
                      onChange={() => setSelectedStudentPlan('ANUAL')}
                      className="text-indigo-600 w-4 h-4" 
                    />
                  </div>
                  <h5 className="font-extrabold text-base text-slate-900">Membresía Anual</h5>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    1 año completo de aprendizaje continuo, acceso prioritario a nuevos cursos y certificaciones.
                  </p>
                  
                  <ul className="text-xs text-slate-600 space-y-1.5 pt-2">
                    <li className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>365 días de capacitación continua</span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Nuevos cursos incluidos sin costo extra</span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Máximo ahorro en tarifa por mes</span>
                    </li>
                  </ul>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between text-xs font-bold text-indigo-700">
                  <span>Consulta precio por WhatsApp</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>

            </div>

            {/* Custom Question input */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                ¿Tienes alguna consulta específica o tema de interés particular? (Opcional):
              </label>
              <input
                type="text"
                placeholder="Ej. Me interesa certificarme en Ciberseguridad o Liderazgo de Equipos..."
                value={studentCustomNote}
                onChange={(e) => setStudentCustomNote(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* COMPANY PLAN SELECTOR & CALCULATOR                            */}
        {/* ============================================================== */}
        {type === 'COMPANY' && (
          <div className="space-y-6">
            <div>
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-blue-600" />
                <span>1. Configura la Cotización de tu Membresía Corporativa:</span>
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Calcula la cobertura deseada y haz clic en el botón de WhatsApp para recibir una propuesta formal y personalizada.
              </p>
            </div>

            {/* Corporate Tier Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              
              {/* TIER 1: PYME */}
              <div 
                onClick={() => {
                  setSelectedCompanyTier('PYME');
                  setCollaboratorsCount(15);
                }}
                className={`p-4 rounded-2xl border-2 transition-all cursor-pointer relative flex flex-col justify-between ${
                  selectedCompanyTier === 'PYME'
                    ? 'border-blue-600 bg-blue-50/40 shadow-sm'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                      Hasta 15 Colaboradores
                    </span>
                    <input 
                      type="radio" 
                      name="compTier" 
                      checked={selectedCompanyTier === 'PYME'} 
                      onChange={() => setSelectedCompanyTier('PYME')}
                      className="text-blue-600 w-4 h-4" 
                    />
                  </div>
                  <h5 className="font-extrabold text-base text-slate-900">Plan PYME & Startups</h5>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Especial para empresas en crecimiento que requieren estandarizar competencias clave.
                  </p>
                  
                  <ul className="text-xs text-slate-600 space-y-1.5 pt-2">
                    <li className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Catálogo completo de cursos</span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Seguimiento de avance y notas</span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Certificación oficial verificable</span>
                    </li>
                  </ul>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between text-xs font-bold text-blue-700">
                  <span>Cotizar Plan Pyme</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>

              {/* TIER 2: BUSINESS */}
              <div 
                onClick={() => {
                  setSelectedCompanyTier('BUSINESS');
                  setCollaboratorsCount(35);
                }}
                className={`p-4 rounded-2xl border-2 transition-all cursor-pointer relative flex flex-col justify-between ${
                  selectedCompanyTier === 'BUSINESS'
                    ? 'border-emerald-600 bg-emerald-50/40 shadow-md ring-2 ring-emerald-500/20'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="absolute -top-3 right-4 bg-emerald-600 text-white text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow-sm flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Opción Más Popular
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md">
                      16 a 50 Colaboradores
                    </span>
                    <input 
                      type="radio" 
                      name="compTier" 
                      checked={selectedCompanyTier === 'BUSINESS'} 
                      onChange={() => setSelectedCompanyTier('BUSINESS')}
                      className="text-emerald-600 w-4 h-4" 
                    />
                  </div>
                  <h5 className="font-extrabold text-base text-slate-900">Plan Business Corporativo</h5>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Ideal para medianas y grandes organizaciones que buscan trazabilidad analítica de KPIs.
                  </p>
                  
                  <ul className="text-xs text-slate-600 space-y-1.5 pt-2">
                    <li className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Panel ejecutivo con exportación a Excel</span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Métricas de aprobación por departamento</span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Buzón de solicitudes de temas a medida</span>
                    </li>
                  </ul>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between text-xs font-bold text-emerald-800">
                  <span>Cotizar Plan Business</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>

              {/* TIER 3: ENTERPRISE */}
              <div 
                onClick={() => {
                  setSelectedCompanyTier('ENTERPRISE');
                  setCollaboratorsCount(100);
                }}
                className={`p-4 rounded-2xl border-2 transition-all cursor-pointer relative flex flex-col justify-between ${
                  selectedCompanyTier === 'ENTERPRISE'
                    ? 'border-indigo-600 bg-indigo-50/40 shadow-sm'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-purple-700 bg-purple-100 px-2 py-0.5 rounded-md">
                      50+ Colaboradores
                    </span>
                    <input 
                      type="radio" 
                      name="compTier" 
                      checked={selectedCompanyTier === 'ENTERPRISE'} 
                      onChange={() => setSelectedCompanyTier('ENTERPRISE')}
                      className="text-indigo-600 w-4 h-4" 
                    />
                  </div>
                  <h5 className="font-extrabold text-base text-slate-900">Plan Enterprise A Medida</h5>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Solución de alto impacto corporativo con contenidos exclusivos y asesoría pedagógica.
                  </p>
                  
                  <ul className="text-xs text-slate-600 space-y-1.5 pt-2">
                    <li className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Cursos exclusivos según necesidades</span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Informes de auditoría y cumplimiento</span>
                    </li>
                    <li className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Ejecutivo de cuenta y soporte preferente</span>
                    </li>
                  </ul>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between text-xs font-bold text-indigo-700">
                  <span>Cotizar Plan Enterprise</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>

            </div>

            {/* Collaborators & Duration Selectors */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Número Estimado de Colaboradores a Capacitar:
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min="1"
                    max="5000"
                    value={collaboratorsCount}
                    onChange={(e) => setCollaboratorsCount(Math.max(1, Number(e.target.value) || 1))}
                    className="w-28 px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 text-center"
                  />
                  <input
                    type="range"
                    min="5"
                    max="200"
                    step="5"
                    value={collaboratorsCount}
                    onChange={(e) => setCollaboratorsCount(Number(e.target.value))}
                    className="flex-1 accent-emerald-600"
                  />
                  <span className="text-xs font-bold text-slate-700 min-w-[70px]">
                    {collaboratorsCount} personas
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Duración Deseada del Plan Corporativo:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setCompanyPlanDuration('3_MESES')}
                    className={`py-2 px-2 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                      companyPlanDuration === '3_MESES'
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    3 Meses
                  </button>
                  <button
                    type="button"
                    onClick={() => setCompanyPlanDuration('6_MESES')}
                    className={`py-2 px-2 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                      companyPlanDuration === '6_MESES'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    6 Meses
                  </button>
                  <button
                    type="button"
                    onClick={() => setCompanyPlanDuration('12_MESES')}
                    className={`py-2 px-2 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                      companyPlanDuration === '12_MESES'
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    12 Meses
                  </button>
                </div>
              </div>
            </div>

            {/* Specific needs */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                Temas prioritarios o requerimientos específicos para tu empresa (Opcional):
              </label>
              <input
                type="text"
                placeholder="Ej. Ciberseguridad bancaria, Liderazgo directivo, Normas ISO o Atención al Cliente..."
                value={companySpecificNeeds}
                onChange={(e) => setCompanySpecificNeeds(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>
        )}

        {/* BOTTOM ACTION BUTTON & OFFICIAL ADVICE BANNER */}
        <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-emerald-600/20">
              <PhoneCall className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-xs sm:text-sm text-emerald-950">
                  Canal Oficial de Atención Comercial TalentUp Academy by Optimun Talent
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-200/80 text-emerald-800">
                  Respuesta Rápida
                </span>
              </div>
              <p className="text-[11px] text-emerald-800 mt-0.5">
                Número de contacto directo: <strong>{WHATSAPP_DISPLAY}</strong> &bull; Lunes a Viernes 8:00 AM - 6:00 PM (GMT-6)
              </p>
            </div>
          </div>

          <a
            href={type === 'COMPANY' ? getCompanyWhatsAppUrl() : getStudentWhatsAppUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs sm:text-sm font-black shadow-md shadow-emerald-600/30 transition-all flex items-center justify-center gap-2 hover:scale-105 active:scale-95 shrink-0 cursor-pointer text-center"
          >
            <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
              <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.312.045-.698.077-1.11-.059-.413-.136-.951-.314-1.637-.613-1.442-.628-2.378-2.094-2.45-2.19-.071-.097-.584-.778-.584-1.484 0-.706.368-1.053.5-.1.196.131.144.292.144.42 0 .129.014.238.014.341 0 .103-.014.24-.071.378-.058.137-.367.886-.407.962-.04.075-.084.156-.036.239.049.083.218.361.468.584.321.287.593.376.677.417.083.042.132.036.182-.022.05-.058.214-.249.271-.335.057-.086.115-.072.193-.043.078.029.497.234.582.277.086.042.143.064.164.1.021.036.021.208-.123.613zm-3.392-10.416c-4.408 0-7.994 3.587-7.996 7.996 0 1.41.368 2.784 1.066 3.993l-1.134 4.141 4.236-1.111c1.163.634 2.476.974 3.824.975 4.409 0 7.995-3.587 7.996-7.996 0-4.41-3.587-7.998-7.992-7.998zm0 14.537c-1.194 0-2.36-.32-3.377-.925l-.242-.144-2.508.658.67-2.446-.158-.251c-.664-1.056-1.015-2.277-1.015-3.53 0-3.606 2.934-6.541 6.542-6.541 3.609 0 6.542 2.934 6.543 6.541 0 3.608-2.934 6.542-6.542 6.542z"/>
            </svg>
            <span>{type === 'COMPANY' ? 'Cotizar Membresía Corporativa por WhatsApp' : 'Cotizar Membresía por WhatsApp'}</span>
          </a>
        </div>

      </div>

    </div>
  );
};
