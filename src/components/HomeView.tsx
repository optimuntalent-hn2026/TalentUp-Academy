import React, { useState } from 'react';
import { 
  BookOpen, 
  Building2, 
  Users, 
  Award, 
  Clock, 
  CheckCircle2, 
  ArrowRight, 
  Sparkles, 
  ShieldCheck, 
  Target, 
  TrendingUp, 
  FileCheck, 
  Phone, 
  Mail, 
  MapPin, 
  MessageCircle, 
  ExternalLink, 
  Lock, 
  Play, 
  Send, 
  X, 
  KeyRound, 
  GraduationCap, 
  ChevronRight,
  Laptop,
  Check,
  Star,
  Layers,
  HelpCircle,
  Copy,
  Briefcase
} from 'lucide-react';
import { Course, Company, TrainingRequest, User } from '../types';

interface HomeViewProps {
  courses: Course[];
  companies: Company[];
  onExploreCourses: () => void;
  onOpenStudentLogin: () => void;
  onOpenCompanyLogin: () => void;
  onOpenPasswordRecovery: (email?: string) => void;
  onRequestTraining: (request: Partial<TrainingRequest>) => Promise<boolean> | void;
  onSelectCourse?: (course: Course) => void;
  onNavigateToAdmin?: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  courses,
  companies,
  onExploreCourses,
  onOpenStudentLogin,
  onOpenCompanyLogin,
  onOpenPasswordRecovery,
  onRequestTraining,
  onSelectCourse,
  onNavigateToAdmin,
}) => {
  // Category filter for the showcased courses
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  
  // Interactive corporate request modal state
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [topic, setTopic] = useState('');
  const [category, setCategory] = useState<'Liderazgo' | 'Tecnología' | 'Cumplimiento' | 'Habilidades Blandas' | 'Operaciones'>('Liderazgo');
  const [estimatedLearners, setEstimatedLearners] = useState(15);
  const [details, setDetails] = useState('');
  const [requestSubmitted, setRequestSubmitted] = useState(false);

  // Quick Account Register/Info modal
  const [showRegisterModal, setShowRegisterModal] = useState(false);

  // Dedicated Corporate Demo Request Modal state (4 Days - 3 Courses)
  const [showDemoRequestModal, setShowDemoRequestModal] = useState(false);
  const [demoCompName, setDemoCompName] = useState('');
  const [demoContactName, setDemoContactName] = useState('');
  const [demoContactRole, setDemoContactRole] = useState('');
  const [demoContactEmail, setDemoContactEmail] = useState('');
  const [demoContactPhone, setDemoContactPhone] = useState('');
  const [demoEstimatedLearners, setDemoEstimatedLearners] = useState(10);
  const [demoSelectedCourseIds, setDemoSelectedCourseIds] = useState<string[]>([]);
  const [demoNotes, setDemoNotes] = useState('');
  const [demoSubmitted, setDemoSubmitted] = useState(false);

  const handleToggleDemoCourse = (courseId: string) => {
    if (demoSelectedCourseIds.includes(courseId)) {
      setDemoSelectedCourseIds(prev => prev.filter(id => id !== courseId));
    } else {
      if (demoSelectedCourseIds.length >= 3) {
        return; // Maximum 3 courses limit enforced
      }
      setDemoSelectedCourseIds(prev => [...prev, courseId]);
    }
  };

  const handleDemoRequestSubmit = async (e: React.FormEvent, sendToWhatsApp: boolean = false) => {
    e.preventDefault();
    if (!demoCompName.trim() || !demoContactEmail.trim() || !demoContactName.trim()) return;

    const selectedCourseTitles = courses
      .filter(c => demoSelectedCourseIds.includes(c.id))
      .map(c => c.title)
      .join(', ');

    const fullDetails = `[SOLICITUD DE DEMOSTRACIÓN (4 DÍAS - 3 CURSOS)]\n` +
      `Empresa: ${demoCompName.trim()}\n` +
      `Responsable: ${demoContactName.trim()} (${demoContactRole.trim() || 'Líder / Gerente'})\n` +
      `Correo: ${demoContactEmail.trim()}\n` +
      `Teléfono/WhatsApp: ${demoContactPhone.trim() || 'No especificado'}\n` +
      `Colaboradores a evaluar: ${demoEstimatedLearners}\n` +
      `Cursos seleccionados (${demoSelectedCourseIds.length}/3): ${selectedCourseTitles || 'El Usuario Maestro puede recomendar los 3 cursos más convenientes'}\n` +
      `Requisitos o notas: ${demoNotes.trim() || 'Sin notas adicionales'}`;

    const newReq: Partial<TrainingRequest> = {
      companyName: demoCompName.trim(),
      requestedBy: `${demoContactName.trim()} (${demoContactRole.trim() || 'Solicitante Demo'})`,
      contactEmail: demoContactEmail.trim(),
      contactPhone: demoContactPhone.trim(),
      topic: `DEMO 4 DÍAS (3 CURSOS): ${demoCompName.trim()}`,
      category: 'Liderazgo',
      targetAudience: `Equipo de Demostración (${demoEstimatedLearners} colaboradores)`,
      estimatedLearners: Number(demoEstimatedLearners) || 10,
      details: fullDetails,
      status: 'PENDING',
      createdAt: new Date().toISOString().split('T')[0],
      adminResponse: 'Solicitud de Demostración Corporativa de 4 Días recibida. El Usuario Maestro creará el acceso demo con los 3 cursos seleccionados.',
    };

    const result = await onRequestTraining(newReq);
    if (result === false) return;
    setDemoSubmitted(true);

    if (sendToWhatsApp) {
      const waMsg = `¡Hola Usuario Maestro de TalentUp Academy by Optimun Talent! 👋\n\n` +
        `Nos gustaría solicitar una *Demostración Corporativa Gratuita (4 Días • 3 Cursos)* para nuestra empresa.\n\n` +
        `🏢 *Empresa:* ${demoCompName.trim()}\n` +
        `👤 *Contacto:* ${demoContactName.trim()} (${demoContactRole.trim() || 'Responsable'})\n` +
        `📧 *Correo:* ${demoContactEmail.trim()}\n` +
        `📱 *Teléfono:* ${demoContactPhone.trim()}\n` +
        `👥 *Colaboradores de prueba:* ${demoEstimatedLearners}\n` +
        `📚 *Cursos de interés (3):* ${selectedCourseTitles || 'Recomendación académica de TalentUp Academy by Optimun Talent'}\n` +
        (demoNotes.trim() ? `📝 *Notas:* ${demoNotes.trim()}\n\n` : `\n`) +
        `Agradecemos coordinar la habilitación del portal de demostración de 4 días. ¡Muchas gracias!`;

      window.open(`https://api.whatsapp.com/send?phone=50487901466&text=${encodeURIComponent(waMsg)}`, '_blank');
    }

    setTimeout(() => {
      setDemoSubmitted(false);
      setShowDemoRequestModal(false);
      setDemoCompName('');
      setDemoContactName('');
      setDemoContactRole('');
      setDemoContactEmail('');
      setDemoContactPhone('');
      setDemoSelectedCourseIds([]);
      setDemoNotes('');
    }, 3500);
  };

  const publishedCourses = courses.filter(c => c.isPublished);
  const filteredCourses = selectedCategory === 'ALL'
    ? publishedCourses
    : publishedCourses.filter(c => c.category === selectedCategory);

  const handleCorporateRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !contactEmail.trim() || !topic.trim()) return;

    const newReq: Partial<TrainingRequest> = {
      companyName: companyName.trim(),
      requestedBy: contactName.trim() || companyName.trim(),
      contactEmail: contactEmail.trim(),
      contactPhone: contactPhone.trim(),
      topic: topic.trim(),
      category: category,
      targetAudience: 'Colaboradores de la Empresa',
      estimatedLearners: Number(estimatedLearners) || 15,
      details: `${details.trim()} | Teléfono: ${contactPhone.trim()} | Correo: ${contactEmail.trim()}`,
      status: 'PENDING',
      createdAt: new Date().toISOString().split('T')[0],
      adminResponse: 'Solicitud empresarial recibida desde la página principal. Un asesor académico de TalentUp Academy by Optimun Talent se comunicará en breve.',
    };

    const result = await onRequestTraining(newReq);
    if (result === false) return;
    setRequestSubmitted(true);
    setTimeout(() => {
      setRequestSubmitted(false);
      setShowRequestModal(false);
      setCompanyName('');
      setContactName('');
      setContactEmail('');
      setContactPhone('');
      setTopic('');
      setDetails('');
    }, 3000);
  };

  const scrollToCatalog = () => {
    const el = document.getElementById('catalogo-cursos');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    } else {
      onExploreCourses();
    }
  };

  return (
    <div className="space-y-16 sm:space-y-24 animate-fadeIn pb-12">
      
      {/* ============================================================== */}
      {/* 1. HERO PRINCIPAL                                              */}
      {/* ============================================================== */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 text-white border border-slate-800 shadow-2xl">
        {/* Glow ambient backdrops */}
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-600/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 max-w-7xl mx-auto px-6 sm:px-10 lg:px-12 py-12 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            
            {/* Left Content */}
            <div className="lg:col-span-7 space-y-6 text-left">
              
              {/* Badge */}
              <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-slate-800/80 border border-slate-700/80 text-xs text-slate-300 shadow-inner">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="font-semibold tracking-wide text-slate-200">
                  Plataforma de Capacitación & Desarrollo • TalentUp Academy by Optimun Talent
                </span>
              </div>

              {/* Título Principal Requerido */}
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1] text-white">
                Desarrolla el talento que <span className="bg-gradient-to-r from-blue-400 via-indigo-200 to-emerald-400 bg-clip-text text-transparent">impulsa el éxito</span>
              </h1>

              {/* Subtítulo Requerido */}
              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl font-normal">
                Accede a programas de formación diseñados para fortalecer competencias técnicas, administrativas y de liderazgo. Aprende a tu ritmo, desde cualquier lugar y transforma tu potencial en resultados.
              </p>

              {/* Botones de Acción Requeridos */}
              <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
                <button
                  type="button"
                  onClick={scrollToCatalog}
                  className="px-6 py-3.5 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white font-bold text-sm rounded-xl shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center gap-2 cursor-pointer group"
                >
                  <BookOpen className="w-4 h-4 text-blue-200 group-hover:scale-110 transition-transform" />
                  <span>Explorar Cursos</span>
                  <ArrowRight className="w-4 h-4 text-blue-200 group-hover:translate-x-1 transition-transform" />
                </button>

                <button
                  type="button"
                  onClick={() => setShowRequestModal(true)}
                  className="px-6 py-3.5 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-bold text-sm rounded-xl shadow-lg shadow-emerald-600/30 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Building2 className="w-4 h-4 text-emerald-200" />
                  <span>Solicitar Capacitación Empresarial</span>
                </button>
              </div>

              {/* Quick Login Shortcuts */}
              <div className="pt-4 border-t border-slate-800/80 flex items-center gap-6 text-xs text-slate-400 flex-wrap">
                <span className="text-slate-500 font-medium">¿Ya tienes cuenta activa?</span>
                <button
                  type="button"
                  onClick={onOpenStudentLogin}
                  className="text-slate-300 hover:text-white font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Ingreso Estudiantes</span>
                </button>
                <span className="text-slate-700">•</span>
                <button
                  type="button"
                  onClick={onOpenCompanyLogin}
                  className="text-slate-300 hover:text-white font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <Building2 className="w-3.5 h-3.5 text-blue-400" />
                  <span>Portal Empresas</span>
                </button>
              </div>

            </div>

            {/* Right Visual Image Showcase */}
            <div className="lg:col-span-5 relative">
              <div className="relative mx-auto max-w-md lg:max-w-none">
                
                {/* Main Hero Image */}
                <div className="rounded-2xl overflow-hidden border border-slate-700 shadow-2xl relative group">
                  <img
                    src="https://images.unsplash.com/photo-1531482615713-2afd69097998?w=900&auto=format&fit=crop&q=80"
                    alt="Profesionales en sesiones de capacitación y aprendizaje virtual TalentUp Academy by Optimun Talent"
                    className="w-full h-[360px] sm:h-[420px] object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent" />
                  
                  {/* Badge inside image */}
                  <div className="absolute bottom-4 left-4 right-4 p-4 rounded-xl bg-slate-900/90 backdrop-blur-md border border-slate-700/80 text-white flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                        Campus Virtual de Alto Rendimiento
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Clases multimedia, evaluaciones prácticas y diplomas oficiales
                      </p>
                    </div>
                    <span className="px-2 py-1 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">
                      24/7 Activo
                    </span>
                  </div>
                </div>

              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ============================================================== */}
      {/* 2. SECCIÓN: ¿POR QUÉ ELEGIR TALENTUP ACADEMY?                */}
      {/* ============================================================== */}
      <section className="space-y-10">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
            Propuesta de Valor & Metodología
          </span>
          <h2 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
            ¿Por qué elegir TalentUp Academy by Optimun Talent?
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Combinamos tecnología de aprendizaje intuitiva, instructores líderes y rigor metodológico para garantizar que cada capacitación genere un impacto medible en las personas y en sus organizaciones.
          </p>
        </div>

        {/* 6 Requisite Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          
          {/* Card 1: Plataforma disponible 24/7 */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-all space-y-3">
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100 shadow-xs">
              <Clock className="w-6 h-6" />
            </div>
            <div className="flex items-center gap-1.5 text-emerald-600 text-xs font-bold">
              <CheckCircle2 className="w-4 h-4" />
              <span>Disponibilidad Total</span>
            </div>
            <h3 className="text-base font-bold text-slate-900">
              Plataforma disponible 24/7
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Accede a clases multimedia, temarios y evaluaciones en cualquier momento y desde cualquier dispositivo, adaptándose al ritmo de cada usuario.
            </p>
          </div>

          {/* Card 2: Instructores especializados */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-all space-y-3">
            <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100 shadow-xs">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div className="flex items-center gap-1.5 text-emerald-600 text-xs font-bold">
              <CheckCircle2 className="w-4 h-4" />
              <span>Líderes de Industria</span>
            </div>
            <h3 className="text-base font-bold text-slate-900">
              Instructores especializados
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Programas creados y dirigidos por profesionales con amplia experiencia práctica en alta dirección, ciberseguridad, agilidad y gestión empresarial.
            </p>
          </div>

          {/* Card 3: Certificados de finalización */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-all space-y-3">
            <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-100 shadow-xs">
              <Award className="w-6 h-6" />
            </div>
            <div className="flex items-center gap-1.5 text-emerald-600 text-xs font-bold">
              <CheckCircle2 className="w-4 h-4" />
              <span>Validez Curricular</span>
            </div>
            <h3 className="text-base font-bold text-slate-900">
              Certificados de finalización
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Emisión de diplomas oficiales en PDF con folio único, código de verificación e instructor acreditado al aprobar las evaluaciones con 80% o más.
            </p>
          </div>

          {/* Card 4: Formación basada en competencias */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-all space-y-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100 shadow-xs">
              <Target className="w-6 h-6" />
            </div>
            <div className="flex items-center gap-1.5 text-emerald-600 text-xs font-bold">
              <CheckCircle2 className="w-4 h-4" />
              <span>Enfoque Aplicado</span>
            </div>
            <h3 className="text-base font-bold text-slate-900">
              Formación basada en competencias
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Planes de estudio diseñados para potenciar habilidades críticas y medibles que se traducen directamente en productividad y liderazgo laboral.
            </p>
          </div>

          {/* Card 5: Contenido actualizado y práctico */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-all space-y-3">
            <div className="w-12 h-12 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center border border-cyan-100 shadow-xs">
              <Sparkles className="w-6 h-6" />
            </div>
            <div className="flex items-center gap-1.5 text-emerald-600 text-xs font-bold">
              <CheckCircle2 className="w-4 h-4" />
              <span>Metodología Dinámica</span>
            </div>
            <h3 className="text-base font-bold text-slate-900">
              Contenido actualizado y práctico
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Videos interactivos, casos de estudio del mundo real, formularios dinámicos de evaluación y recursos de apoyo constantemente actualizados.
            </p>
          </div>

          {/* Card 6: Capacitación para individuos y empresas */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-all space-y-3">
            <div className="w-12 h-12 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center border border-violet-100 shadow-xs">
              <Building2 className="w-6 h-6" />
            </div>
            <div className="flex items-center gap-1.5 text-emerald-600 text-xs font-bold">
              <CheckCircle2 className="w-4 h-4" />
              <span>Solución Integral</span>
            </div>
            <h3 className="text-base font-bold text-slate-900">
              Capacitación para individuos y empresas
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Flexibilidad para estudiantes independientes que buscan fortalecer su perfil y corporaciones que necesitan capacitar equipos completos a escala.
            </p>
          </div>

        </div>
      </section>

      {/* ============================================================== */}
      {/* 3. SECCIÓN: BENEFICIOS PARA EMPRESAS                           */}
      {/* ============================================================== */}
      <section className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-12 shadow-sm relative overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          
          {/* Left Column: Content */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-2">
              <span className="text-xs font-bold text-blue-700 uppercase tracking-wider bg-blue-50 border border-blue-200 px-3 py-1 rounded-full">
                Soluciones Corporativas B2B
              </span>
              <h2 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
                Impulsa el desempeño de tu organización
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Diseñado para gerentes de talento, directores de recursos humanos y líderes de equipo que buscan transformar las capacidades de sus colaboradores con métricas de avance y certificación.
              </p>
            </div>

            {/* Requisite Checklist for Companies */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
              
              <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <span className="text-xs font-semibold text-slate-800 leading-snug">
                  Capacitación estandarizada para todos los colaboradores.
                </span>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <span className="text-xs font-semibold text-slate-800 leading-snug">
                  Seguimiento del avance de aprendizaje en tiempo real.
                </span>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <span className="text-xs font-semibold text-slate-800 leading-snug">
                  Evaluaciones y medición de competencias laborales.
                </span>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <span className="text-xs font-semibold text-slate-800 leading-snug">
                  Certificación oficial de participantes.
                </span>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <span className="text-xs font-semibold text-slate-800 leading-snug">
                  Programas personalizados según necesidades empresariales.
                </span>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <span className="text-xs font-semibold text-slate-800 leading-snug">
                  Informes de desempeño y cumplimiento exportables a Excel.
                </span>
              </div>

            </div>

            {/* Action Buttons for Companies */}
            <div className="pt-4 space-y-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                {/* SOLICITAR DEMO (4 DÍAS) */}
                <button
                  type="button"
                  onClick={() => setShowDemoRequestModal(true)}
                  className="px-6 py-3.5 bg-gradient-to-r from-amber-500 via-amber-400 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-xs rounded-xl shadow-lg shadow-amber-500/25 transition-all flex items-center justify-center gap-2 cursor-pointer ring-2 ring-amber-400/50 hover:scale-[1.01]"
                  title="Solicitar demostración gratuita de 4 días y hasta 3 cursos"
                >
                  <Sparkles className="w-4 h-4 fill-slate-950 text-slate-950" />
                  <span>Solicitar Demo (4 Días)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowRequestModal(true)}
                  className="px-5 py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Briefcase className="w-4 h-4 text-emerald-200" />
                  <span>Solicitar Capacitación a Medida</span>
                </button>
                
                <button
                  type="button"
                  onClick={onOpenCompanyLogin}
                  className="px-5 py-3.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Building2 className="w-4 h-4 text-blue-400" />
                  <span>Ingresar al Portal Empresa</span>
                </button>
              </div>

              {/* Highlight Card for 4-Day Demo */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-50 via-orange-50/60 to-amber-50 border border-amber-300/80 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0 shadow-sm font-black">
                    <Sparkles className="w-5 h-5 fill-slate-950" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-black text-amber-950 uppercase tracking-wider">
                        Demostración Corporativa Sin Compromiso
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-200/90 text-amber-900 border border-amber-300/80">
                        4 Días &bull; Hasta 3 Cursos Oficiales
                      </span>
                    </div>
                    <p className="text-xs text-amber-900/90 mt-0.5">
                      Evalúa la plataforma y certificados con tus colaboradores antes de contratar. El Usuario Maestro creará las credenciales para tu empresa.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowDemoRequestModal(true)}
                  className="px-4 py-2 bg-slate-950 hover:bg-slate-800 text-amber-300 font-bold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0 border border-amber-400/30"
                >
                  <span>Pedir Demo Ahora</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

          </div>

          {/* Right Column: Corporate Image */}
          <div className="lg:col-span-5 relative">
            <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-xl relative">
              <img
                src="https://images.unsplash.com/photo-1552664730-d307ca884978?w=800&auto=format&fit=crop&q=80"
                alt="Equipos de trabajo en procesos de capacitación corporativa y desarrollo de competencias"
                className="w-full h-[340px] sm:h-[400px] object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
              
              <div className="absolute bottom-4 left-4 right-4 p-4 rounded-xl bg-white/95 backdrop-blur-md border border-slate-200 shadow-md">
                <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                  <span className="flex items-center gap-1.5 text-blue-600">
                    <ShieldCheck className="w-4 h-4" />
                    Gestión Integral B2B
                  </span>
                  <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 text-[10px]">
                    Convenios Activos
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 mt-1">
                  Matriz de notas, alta de colaboradores y solicitudes a medida para la dirección académica.
                </p>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ============================================================== */}
      {/* 4. SECCIÓN: BENEFICIOS PARA PROFESIONALES                      */}
      {/* ============================================================== */}
      <section className="bg-slate-900 text-white rounded-3xl border border-slate-800 p-8 sm:p-12 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          
          {/* Left Column: Image for Professionals */}
          <div className="lg:col-span-5 order-2 lg:order-1 relative">
            <div className="rounded-2xl overflow-hidden border border-slate-700 shadow-xl relative">
              <img
                src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=800&auto=format&fit=crop&q=80"
                alt="Profesionales y estudiantes fortaleciendo competencias laborales y empleabilidad"
                className="w-full h-[340px] sm:h-[400px] object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-transparent" />
              
              <div className="absolute bottom-4 left-4 right-4 p-4 rounded-xl bg-slate-900/90 backdrop-blur-md border border-slate-700 shadow-md text-white">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="flex items-center gap-1.5 text-indigo-400">
                    <Award className="w-4 h-4" />
                    Acreditación Profesional
                  </span>
                  <span className="text-emerald-400 font-mono text-[11px]">
                    PDF Oficial
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 mt-1">
                  Valida tus conocimientos ante reclutadores y empresas con diplomas certificados.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Content */}
          <div className="lg:col-span-7 order-1 lg:order-2 space-y-6">
            <div className="space-y-2">
              <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider bg-indigo-950/70 border border-indigo-700/50 px-3 py-1 rounded-full">
                Para Estudiantes & Profesionales Independientes
              </span>
              <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
                Invierte en tu crecimiento profesional
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Adquiere competencias prácticas que te diferencien en el mercado laboral, prepárate para nuevas responsabilidades y accede a mejores oportunidades de empleo.
              </p>
            </div>

            {/* Requisite Checklist for Professionals */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
              
              <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-800/80 border border-slate-700/60">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <span className="text-xs font-semibold text-slate-200 leading-snug">
                  Aprende a tu propio ritmo sin horarios restrictivos.
                </span>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-800/80 border border-slate-700/60">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <span className="text-xs font-semibold text-slate-200 leading-snug">
                  Acceso desde cualquier dispositivo (computadora o móvil).
                </span>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-800/80 border border-slate-700/60">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <span className="text-xs font-semibold text-slate-200 leading-snug">
                  Mejora tu perfil profesional y tu currículum vitae.
                </span>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-800/80 border border-slate-700/60">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <span className="text-xs font-semibold text-slate-200 leading-snug">
                  Obtén certificaciones verificables con validez laboral.
                </span>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-800/80 border border-slate-700/60">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <span className="text-xs font-semibold text-slate-200 leading-snug">
                  Incrementa tus oportunidades laborales y de ascenso.
                </span>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-800/80 border border-slate-700/60">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <span className="text-xs font-semibold text-slate-200 leading-snug">
                  Desarrolla competencias altamente demandadas en el mercado.
                </span>
              </div>

            </div>

            {/* Action Buttons for Professionals */}
            <div className="pt-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                type="button"
                onClick={onOpenStudentLogin}
                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-md shadow-indigo-600/30 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Users className="w-4 h-4 text-indigo-200" />
                <span>Ingresar al Portal de Estudiantes</span>
              </button>

              <button
                type="button"
                onClick={scrollToCatalog}
                className="px-6 py-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-slate-400" />
                <span>Ver Cursos Disponibles</span>
              </button>
            </div>

          </div>

        </div>
      </section>

      {/* ============================================================== */}
      {/* 5. SECCIÓN INTERACTIVA: CATÁLOGO DE CURSOS DESTACADOS          */}
      {/* ============================================================== */}
      <section id="catalogo-cursos" className="space-y-8 scroll-mt-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <span className="text-xs font-bold text-blue-700 uppercase tracking-wider bg-blue-50 border border-blue-200 px-3 py-1 rounded-full">
              Formación Especializada
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Catálogo de Capacitaciones Disponibles
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-xl">
              Cursos diseñados bajo estándares internacionales para desarrollar competencias en liderazgo, tecnología, cumplimiento y desarrollo humano.
            </p>
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
            {['ALL', 'Liderazgo', 'Tecnología', 'Cumplimiento', 'Habilidades Blandas', 'Operaciones'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {cat === 'ALL' ? 'Todos los Programas' : cat}
              </button>
            ))}
          </div>
        </div>

        {/* Courses Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCourses.slice(0, 6).map((course) => (
            <div
              key={course.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-lg transition-all flex flex-col overflow-hidden group"
            >
              {/* Course Thumbnail */}
              <div className="relative h-44 overflow-hidden bg-slate-900">
                <img
                  src={course.thumbnailUrl || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=600&auto=format&fit=crop&q=80'}
                  alt={course.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
                
                {/* Category & Hours */}
                <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-lg bg-slate-900/90 text-white text-[11px] font-bold border border-slate-700">
                    {course.category}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/90 text-white text-[10px] font-bold">
                    {course.durationHours} hrs
                  </span>
                </div>

                <div className="absolute bottom-3 left-3 right-3 text-white text-xs font-medium flex items-center gap-1.5">
                  <GraduationCap className="w-3.5 h-3.5 text-blue-400" />
                  <span className="truncate">{course.instructorName}</span>
                </div>
              </div>

              {/* Course Body */}
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <h3 className="font-bold text-sm text-slate-900 leading-snug line-clamp-2 group-hover:text-blue-600 transition-colors">
                    {course.title}
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                    {course.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    <BookOpen className="w-3.5 h-3.5 text-slate-400" />
                    <span>{course.lessons.length} lecciones</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <Award className="w-3.5 h-3.5 text-amber-500" />
                    <span>Aprobación &ge; {course.evaluation.passingScore} pts</span>
                  </span>
                </div>

                {/* Course Actions */}
                <div className="pt-2 flex items-center gap-2">
                  {onSelectCourse ? (
                    <button
                      type="button"
                      onClick={() => onSelectCourse(course)}
                      className="w-full py-2.5 px-3 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Ver Temario / Iniciar</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onOpenStudentLogin}
                      className="w-full py-2.5 px-3 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Ingresar para Cursar</span>
                    </button>
                  )}
                </div>
              </div>

            </div>
          ))}
        </div>

        {/* View All Courses Notice */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-blue-600 shrink-0" />
            <span>
              Catálogo activo con <strong>{publishedCourses.length} programas</strong> disponibles para capacitación individual y corporativa.
            </span>
          </div>
          <button
            type="button"
            onClick={onExploreCourses}
            className="text-blue-600 hover:text-blue-800 font-bold flex items-center gap-1 transition-colors cursor-pointer"
          >
            <span>Explorar catálogo completo de asignaturas</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* ============================================================== */}
      {/* 6. IDENTIDAD CORPORATIVA: QUIÉNES SOMOS, MISIÓN Y VISIÓN (PDF)  */}
      {/* ============================================================== */}
      <section className="bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-3xl border border-slate-800 p-8 sm:p-12 shadow-xl space-y-10">
        
        <div className="max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs text-indigo-300 font-bold">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>TalentUp Academy by Optimun Talent</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
            Compromiso con el Desarrollo del Talento Humano
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Reclutamiento, Capacitación & Desarrollo • Soluciones estratégicas con sede en San Pedro Sula, Cortés, para organizaciones de toda la región.
          </p>
        </div>

        {/* 3 Pillars from PDF */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Card: ¿Quiénes somos? (Page 1 PDF) */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-sm space-y-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-300 flex items-center justify-center border border-blue-400/30">
              <Users className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-black text-white">¿Quiénes somos?</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              En TalentUp Academy by Optimun Talent, somos expertos en identificar, desarrollar y maximizar el potencial de tus colaboradores, ofreciendo soluciones integrales de gestión de talento que impulsen a las organizaciones hacia la consecución de sus objetivos organizacionales.
            </p>
            <p className="text-[11px] text-slate-400 leading-relaxed border-t border-white/10 pt-2">
              Con un enfoque en la excelencia y la personalización, nos dedicamos a encontrar y desarrollar a los profesionales para potenciar sus competencias.
            </p>
          </div>

          {/* Card: Misión (Page 2 PDF) */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-sm space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center border border-emerald-400/30">
              <Target className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-black text-white">Misión</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Identificar, desarrollar y potenciar el talento humano para crear equipos de alto rendimiento que impulsen el crecimiento y el éxito sostenible de las organizaciones.
            </p>
            <div className="pt-2 border-t border-white/10 text-[11px] text-emerald-300 flex items-center gap-1.5 font-medium">
              <Check className="w-3.5 h-3.5" />
              <span>Equipos de alto rendimiento & crecimiento</span>
            </div>
          </div>

          {/* Card: Visión (Page 2 PDF) */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-sm space-y-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-300 flex items-center justify-center border border-amber-400/30">
              <TrendingUp className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-black text-white">Visión</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Ser reconocidos como líderes en la gestión y desarrollo del talento, transformando organizaciones a través de la identificación y maximización del potencial humano.
            </p>
            <div className="pt-2 border-t border-white/10 text-[11px] text-amber-300 flex items-center gap-1.5 font-medium">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Liderazgo en gestión del potencial humano</span>
            </div>
          </div>

        </div>

      </section>

      {/* ============================================================== */}
      {/* 7. LLAMADO A LA ACCIÓN FINAL (CTA)                             */}
      {/* ============================================================== */}
      <section className="bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-900 rounded-3xl p-8 sm:p-14 text-white text-center shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-emerald-500/20 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 max-w-3xl mx-auto space-y-6">
          <span className="text-xs font-bold text-blue-200 uppercase tracking-widest bg-white/10 px-3 py-1 rounded-full border border-white/20">
            Formación Continua & Empleabilidad
          </span>

          <h2 className="text-2xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight">
            Comienza hoy tu camino hacia el éxito profesional
          </h2>

          <p className="text-sm sm:text-base text-blue-100 leading-relaxed max-w-2xl mx-auto">
            "Únete a miles de profesionales y organizaciones que confían en TalentUp Academy by Optimun Talent para desarrollar las competencias que demanda el futuro."
          </p>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={() => setShowRegisterModal(true)}
              className="w-full sm:w-auto px-8 py-3.5 bg-white hover:bg-slate-100 text-slate-900 font-extrabold text-sm rounded-xl shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-blue-600" />
              <span>Crear Cuenta / Iniciar Formación</span>
            </button>

            <a
              href="https://wa.me/50487901466"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto px-6 py-3.5 bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-sm rounded-xl shadow-lg shadow-emerald-500/30 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Contactar por WhatsApp (+504 8790-1466)</span>
            </a>
          </div>

          <p className="text-[11px] text-blue-200/80">
            Atención personalizada para empresas en Honduras y Centroamérica • Respuesta inmediata
          </p>
        </div>
      </section>

      {/* ============================================================== */}
      {/* 8. MODAL DE SOLICITUD DE CAPACITACIÓN EMPRESARIAL              */}
      {/* ============================================================== */}
      {showRequestModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-xl w-full overflow-hidden flex flex-col max-h-[92vh]">
            
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white p-5 sm:p-6 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-600/30 border border-blue-400/40 flex items-center justify-center text-blue-300">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Solicitud de Capacitación Empresarial</h3>
                  <p className="text-xs text-blue-200">TalentUp Academy by Optimun Talent</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowRequestModal(false)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 overflow-y-auto">
              {requestSubmitted ? (
                <div className="py-8 text-center space-y-3">
                  <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-9 h-9" />
                  </div>
                  <h4 className="text-lg font-bold text-slate-900">¡Solicitud Enviada con Éxito!</h4>
                  <p className="text-xs text-slate-600 max-w-sm mx-auto">
                    Nuestro equipo corporativo de TalentUp Academy by Optimun Talent revisará tus requerimientos y te contactará a la brevedad con una propuesta formal.
                  </p>
                  <div className="pt-3">
                    <a
                      href="https://wa.me/50487901466"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white text-xs font-bold rounded-xl"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Escribir ahora por WhatsApp</span>
                    </a>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleCorporateRequestSubmit} className="space-y-4">
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-700">
                        Nombre de la Empresa <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="ej. Inversiones Andinas S.A."
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-700">
                        Persona de Contacto <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="ej. Patricia Valenzuela (RRHH)"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-700">
                        Correo Corporativo <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="email"
                        required
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder="contacto@empresa.com"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-700">
                        Teléfono / WhatsApp <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        placeholder="+504 9572-5840"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-700">
                        Área de Especialidad <span className="text-rose-500">*</span>
                      </label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value as any)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="Liderazgo">Liderazgo & Dirección</option>
                        <option value="Tecnología">Tecnología & Ciberseguridad</option>
                        <option value="Cumplimiento">Cumplimiento & Normativa</option>
                        <option value="Habilidades Blandas">Habilidades Blandas & Ventas</option>
                        <option value="Operaciones">Operaciones & Procesos</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-700">
                        Colaboradores Estimados <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={500}
                        required
                        value={estimatedLearners}
                        onChange={(e) => setEstimatedLearners(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-700">
                      Tema o Necesidad de Capacitación <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      placeholder="ej. Taller de Ciberseguridad y Prevención de Phishing"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-700">
                      Detalles o Requisitos Específicos
                    </label>
                    <textarea
                      rows={3}
                      value={details}
                      onChange={(e) => setDetails(e.target.value)}
                      placeholder="Indícanos objetivos específicos, fechas tentativas o dudas que tengas..."
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                    />
                  </div>

                  <div className="pt-2 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowRequestModal(false)}
                      className="px-4 py-2 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/20 flex items-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Enviar Solicitud a TalentUp Academy</span>
                    </button>
                  </div>

                </form>
              )}
            </div>

          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 9. MODAL DE REGISTRO RÁPIDO / CREAR CUENTA                     */}
      {/* ============================================================== */}
      {showRegisterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden p-6 space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900">Crear Cuenta en TalentUp Academy by Optimun Talent</h3>
                  <p className="text-xs text-slate-500">Selecciona el tipo de acceso que necesitas</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowRegisterModal(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Option 1: Estudiante con credenciales */}
              <div 
                onClick={() => {
                  setShowRegisterModal(false);
                  onOpenStudentLogin();
                }}
                className="p-4 rounded-2xl border-2 border-indigo-100 hover:border-indigo-500 bg-indigo-50/40 hover:bg-indigo-50/80 cursor-pointer transition-all space-y-1.5 group"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-indigo-950 flex items-center gap-2">
                    <GraduationCap className="w-4 h-4 text-indigo-600" />
                    Estudiante / Colaborador
                  </span>
                  <ArrowRight className="w-4 h-4 text-indigo-600 group-hover:translate-x-1 transition-transform" />
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Si tu empresa o el Administrador te dio de alta, ingresa con tu correo y contraseña para ver tus cursos y diplomas.
                </p>
              </div>

              {/* Option 2: Empresa B2B */}
              <div 
                onClick={() => {
                  setShowRegisterModal(false);
                  setShowRequestModal(true);
                }}
                className="p-4 rounded-2xl border-2 border-emerald-100 hover:border-emerald-500 bg-emerald-50/40 hover:bg-emerald-50/80 cursor-pointer transition-all space-y-1.5 group"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-emerald-950 flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-emerald-600" />
                    Nueva Empresa Cliente (Convenio Corporativo)
                  </span>
                  <ArrowRight className="w-4 h-4 text-emerald-600 group-hover:translate-x-1 transition-transform" />
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Solicita una cotización o alta corporativa para habilitar accesos para tus colaboradores con seguimiento de notas en Excel.
                </p>
              </div>

              {/* Option 3: WhatsApp Advisor */}
              <a
                href="https://wa.me/50487901466"
                target="_blank"
                rel="noopener noreferrer"
                className="p-4 rounded-2xl border border-slate-200 hover:border-emerald-300 bg-white hover:bg-slate-50 flex items-center justify-between text-xs transition-colors"
              >
                <div className="flex items-center gap-2.5 text-slate-700">
                  <MessageCircle className="w-4 h-4 text-emerald-600" />
                  <span className="font-semibold">¿Prefieres atención personalizada? Escríbenos por WhatsApp</span>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
              </a>
            </div>

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => {
                  setShowRegisterModal(false);
                  onOpenPasswordRecovery();
                }}
                className="text-xs text-indigo-600 hover:underline font-semibold"
              >
                ¿Olvidaste tu contraseña de acceso? Recuperar clave
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 10. MODAL DE SOLICITAR DEMO AL USUARIO MAESTRO (4 DÍAS - 3 CURSOS) */}
      {/* ============================================================== */}
      {showDemoRequestModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-sm animate-fadeIn overflow-y-auto">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden my-6 max-h-[92vh] flex flex-col">
            
            {/* Modal Header */}
            <div className="p-5 sm:p-6 bg-gradient-to-r from-slate-900 via-slate-800 to-amber-950 text-white flex items-center justify-between border-b border-white/10 shrink-0">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 flex items-center justify-center shadow-lg font-black shrink-0">
                  <Sparkles className="w-6 h-6 fill-slate-950" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-400 text-slate-950 uppercase tracking-wider">
                      Demo Corporativa B2B
                    </span>
                    <span className="text-xs text-amber-200 font-bold">
                      4 Días &bull; Hasta 3 Cursos
                    </span>
                  </div>
                  <h3 className="font-black text-lg sm:text-xl text-white mt-0.5 tracking-tight">
                    Solicitar Demostración al Usuario Maestro
                  </h3>
                  <p className="text-xs text-slate-300">
                    Acceso de prueba oficial para evaluar la plataforma y capacitar a tus colaboradores
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowDemoRequestModal(false)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors cursor-pointer"
                title="Cerrar ventana"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-5">
              
              {demoSubmitted ? (
                <div className="py-8 text-center space-y-4 animate-fadeIn">
                  <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
                    <CheckCircle2 className="w-9 h-9" />
                  </div>
                  <div className="space-y-1.5 max-w-md mx-auto">
                    <h4 className="text-xl font-black text-slate-900">
                      ¡Solicitud de Demo Recibida con Éxito!
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      El <strong>Usuario Maestro de TalentUp Academy by Optimun Talent</strong> ha recibido la solicitud para <strong>{demoCompName}</strong>. Se configurará tu periodo de 4 días y recibirás las credenciales en tu correo <strong>({demoContactEmail})</strong> y WhatsApp.
                    </p>
                  </div>

                  <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                    <a
                      href={`https://api.whatsapp.com/send?phone=50487901466&text=${encodeURIComponent(
                        `Hola Usuario Maestro de TalentUp Academy by Optimun Talent, acabo de enviar una solicitud de Demostración de 4 Días para la empresa ${demoCompName}. Saludos, ${demoContactName}.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-2"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Contactar al Maestro por WhatsApp</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => setShowDemoRequestModal(false)}
                      className="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all"
                    >
                      Entendido, Cerrar
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={(e) => handleDemoRequestSubmit(e, false)} className="space-y-4">
                  
                  {/* Demo Conditions Banner */}
                  <div className="p-3.5 rounded-2xl bg-amber-50/80 border border-amber-200/90 flex items-start gap-3 text-xs text-amber-950">
                    <Sparkles className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-amber-900">
                        Condiciones de la Demostración Empresarial:
                      </p>
                      <p className="text-[11px] text-amber-800/90 mt-0.5 leading-relaxed">
                        • <strong>4 Días de validez:</strong> Acceso completo desde la creación para tu empresa.<br />
                        • <strong>Hasta 3 cursos oficiales:</strong> Tu equipo podrá avanzar lecciones, rendir exámenes y generar diplomas de muestra.<br />
                        • <strong>Sin costo ni compromiso:</strong> Si luego decides continuar, el Maestro ampliará el convenio al plan anual o semestral.
                      </p>
                    </div>
                  </div>

                  {/* Company & Contact Name */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-700">
                        Nombre de la Empresa <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={demoCompName}
                        onChange={(e) => setDemoCompName(e.target.value)}
                        placeholder="ej. Compañía Minera del Sur SpA"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-700">
                        Nombre del Solicitante / Responsable <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={demoContactName}
                        onChange={(e) => setDemoContactName(e.target.value)}
                        placeholder="ej. Andrea Valenzuela"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
                      />
                    </div>
                  </div>

                  {/* Role & Email */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-700">
                        Cargo o Departamento
                      </label>
                      <input
                        type="text"
                        value={demoContactRole}
                        onChange={(e) => setDemoContactRole(e.target.value)}
                        placeholder="ej. Gerente de RRHH / Jefe de Capacitación"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-700">
                        Correo Corporativo <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="email"
                        required
                        value={demoContactEmail}
                        onChange={(e) => setDemoContactEmail(e.target.value)}
                        placeholder="ej. avalenzuela@minerasur.cl"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500 font-medium"
                      />
                    </div>
                  </div>

                  {/* Phone & Learners count */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-700">
                        Teléfono / WhatsApp de Contacto <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        value={demoContactPhone}
                        onChange={(e) => setDemoContactPhone(e.target.value)}
                        placeholder="+504 9572-5840 o +56 9 8765 4321"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-bold text-slate-700">
                        Colaboradores para Evaluar la Demo
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={demoEstimatedLearners}
                        onChange={(e) => setDemoEstimatedLearners(Number(e.target.value))}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                      />
                    </div>
                  </div>

                  {/* Course Selection (Up to 3) */}
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-bold text-slate-800">
                        Elige hasta 3 Cursos Oficiales para la Demostración (Opcional):
                      </label>
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                        demoSelectedCourseIds.length === 3 
                          ? 'bg-amber-100 text-amber-800 border border-amber-300' 
                          : 'bg-slate-100 text-slate-600'
                      }`}>
                        {demoSelectedCourseIds.length} de 3 cursos seleccionados
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto p-1 border border-slate-200 rounded-2xl bg-slate-50/50">
                      {publishedCourses.map((c) => {
                        const isSelected = demoSelectedCourseIds.includes(c.id);
                        const canSelectMore = demoSelectedCourseIds.length < 3;

                        return (
                          <div
                            key={`demo-c-${c.id}`}
                            onClick={() => {
                              if (isSelected || canSelectMore) {
                                handleToggleDemoCourse(c.id);
                              }
                            }}
                            className={`p-2.5 rounded-xl border text-xs transition-all flex items-start gap-2.5 cursor-pointer ${
                              isSelected
                                ? 'bg-amber-50 border-amber-400 text-amber-950 font-bold shadow-2xs ring-1 ring-amber-400'
                                : canSelectMore
                                ? 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                                : 'bg-slate-100 border-slate-200 text-slate-400 opacity-60 cursor-not-allowed'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => {}}
                              className="mt-0.5 rounded text-amber-600 focus:ring-amber-500 pointer-events-none"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="line-clamp-1 leading-snug">{c.title}</p>
                              <p className="text-[10px] text-slate-500 font-normal">
                                {c.category} &bull; {c.durationHours} hrs
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <p className="text-[11px] text-slate-500">
                      * Si no seleccionas ningún curso, el Usuario Maestro incluirá las 3 capacitaciones más demandadas en tu sector.
                    </p>
                  </div>

                  {/* Notes / Special requirements */}
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-slate-700">
                      Comentarios o Requerimientos Específicos (Opcional)
                    </label>
                    <textarea
                      rows={2}
                      value={demoNotes}
                      onChange={(e) => setDemoNotes(e.target.value)}
                      placeholder="Indícanos si tienes fechas específicas de inducción, áreas clave a capacitar o dudas adicionales..."
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500 resize-none"
                    />
                  </div>

                  {/* Actions */}
                  <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => setShowDemoRequestModal(false)}
                      className="px-4 py-2.5 border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer order-3 sm:order-1"
                    >
                      Cancelar
                    </button>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 order-1 sm:order-2">
                      <button
                        type="button"
                        onClick={(e) => handleDemoRequestSubmit(e, true)}
                        className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/20 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                        title="Enviar la solicitud y abrir WhatsApp directamente con el Maestro"
                      >
                        <MessageCircle className="w-4 h-4 text-emerald-200" />
                        <span>Pedir Demo por WhatsApp</span>
                      </button>

                      <button
                        type="submit"
                        className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black rounded-xl text-xs shadow-md shadow-amber-500/20 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                      >
                        <Send className="w-4 h-4" />
                        <span>Enviar Solicitud al Usuario Maestro</span>
                      </button>
                    </div>
                  </div>

                </form>
              )}

            </div>

          </div>
        </div>
      )}

    </div>
  );
};
