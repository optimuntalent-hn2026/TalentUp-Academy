import React, { useState, useEffect } from 'react';
import { 
  X, 
  Download, 
  Printer, 
  Award, 
  CheckCircle2, 
  Edit3, 
  RotateCcw, 
  ShieldCheck, 
  QrCode, 
  Sparkles,
  ExternalLink
} from 'lucide-react';
import { Certificate, DiplomaDesignConfig } from '../types';
import { generateCertificatePDF } from '../utils/pdfGenerator';
import { getDiplomaDesignConfig, formatSignatureName, splitInstitutionBrandLines } from '../utils/diplomaDesignStorage';

interface DiplomaModalProps {
  certificate: Certificate;
  isOpen: boolean;
  onClose: () => void;
  canEdit?: boolean;
  designConfig?: DiplomaDesignConfig;
}

export const DiplomaModal: React.FC<DiplomaModalProps> = ({
  certificate,
  isOpen,
  onClose,
  canEdit = true,
  designConfig,
}) => {
  const [design, setDesign] = useState<DiplomaDesignConfig>(() => designConfig || getDiplomaDesignConfig());

  // Listen to live updates from DiplomaDesignEditor
  useEffect(() => {
    if (designConfig) {
      setDesign(designConfig);
      return;
    }
    const handleUpdate = (e: any) => {
      if (e.detail) {
        setDesign(e.detail);
      }
    };
    window.addEventListener('optimum-diploma-design-updated', handleUpdate);
    return () => window.removeEventListener('optimum-diploma-design-updated', handleUpdate);
  }, [designConfig]);

  // State for editable fields
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [studentName, setStudentName] = useState<string>(certificate.studentName || 'Nombre completo');
  const [courseTitle, setCourseTitle] = useState<string>(certificate.courseTitle || 'Seguridad Industrial e Higiene');
  const [durationHours, setDurationHours] = useState<number>(certificate.durationHours || 2);
  const [score, setScore] = useState<number>(certificate.score || 95);
  const [issueDate, setIssueDate] = useState<string>(certificate.issueDate || '13 de Julio de 2026');
  const [instructorName, setInstructorName] = useState<string>(certificate.instructorName || 'NOMBRE COMPLETO');
  const [directorName, setDirectorName] = useState<string>(design.directorName || 'HECTOR J. SUAZO');
  const [directorTitle, setDirectorTitle] = useState<string>(design.directorTitle || 'Gerente General');
  const [certificateCode, setCertificateCode] = useState<string>(certificate.certificateCode || 'OPT-2026-SIH');

  if (!isOpen) return null;

  // Build current certificate data object for export
  const activeCertificate: Certificate = {
    ...certificate,
    studentName,
    courseTitle,
    durationHours: Number(durationHours) || certificate.durationHours,
    score: Number(score) || certificate.score,
    issueDate,
    instructorName,
    certificateCode,
  };

  const handleDownloadPDF = () => {
    generateCertificatePDF(activeCertificate, { 
      directorName, 
      directorTitle,
      designConfig: design,
    });
  };

  const handlePrint = () => {
    window.print();
  };

  const handleResetToOriginal = () => {
    setStudentName(certificate.studentName || 'Nombre completo');
    setCourseTitle(certificate.courseTitle || 'Seguridad Industrial e Higiene');
    setDurationHours(certificate.durationHours || 2);
    setScore(certificate.score || 95);
    setIssueDate(certificate.issueDate || '13 de Julio de 2026');
    setInstructorName(certificate.instructorName || 'NOMBRE COMPLETO');
    setDirectorName(design.directorName || 'HECTOR J. SUAZO');
    setDirectorTitle(design.directorTitle || 'Gerente General');
    setCertificateCode(certificate.certificateCode || 'OPT-2026-SIH');
    setIsEditing(false);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 lg:p-6 print:p-0 print:bg-white">
      <div className="relative w-full max-w-5xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col text-slate-100 max-h-[96vh] print:max-h-none print:border-none print:shadow-none print:bg-white print:text-black">
        
        {/* Top Control Bar (Hidden on print) */}
        <div className="print:hidden px-5 py-3.5 bg-slate-950/90 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm sm:text-base text-white">
                  Documento Oficial de Diploma • TalentUp Academy by Optimun Talent
                </h3>
                <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  Aprobado
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                Campos editables marcados en <strong>negrita y subrayado</strong> según plantilla institucional.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {canEdit && (
              <button
                id="btn-toggle-edit-diploma"
                onClick={() => setIsEditing(!isEditing)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all ${
                  isEditing 
                    ? 'bg-amber-500 text-slate-950 font-bold shadow-lg shadow-amber-500/20' 
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                }`}
                title="Personalizar campos editables subrayados"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{isEditing ? 'Ocultar Edición' : 'Editar Campos'}</span>
              </button>
            )}

            {isEditing && (
              <button
                onClick={handleResetToOriginal}
                className="px-2.5 py-1.5 rounded-xl text-xs font-medium text-slate-400 hover:text-white bg-slate-800/80 hover:bg-slate-700 flex items-center gap-1"
                title="Restablecer valores originales"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Restablecer</span>
              </button>
            )}

            <button
              onClick={handlePrint}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold border border-slate-700 flex items-center gap-1.5 transition-all"
              title="Imprimir documento"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Imprimir</span>
            </button>

            <button
              id="btn-download-diploma-modal"
              onClick={handleDownloadPDF}
              className="px-3.5 py-1.5 bg-gradient-to-r from-indigo-600 to-teal-600 hover:from-indigo-500 hover:to-teal-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-600/20 flex items-center gap-1.5 transition-all"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Descargar PDF</span>
            </button>

            {/* Botón para cerrar la ventana resaltado */}
            <button
              id="btn-close-diploma-modal"
              onClick={onClose}
              className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-rose-600/30 border border-rose-400/40 flex items-center gap-1.5 transition-all cursor-pointer hover:scale-105 active:scale-95"
              title="Cerrar ventana de diploma"
            >
              <X className="w-4 h-4 stroke-[2.5]" />
              <span>Cerrar Ventana</span>
            </button>
          </div>
        </div>

        {/* Editing Drawer Panel (Visible when editing is toggled) */}
        {isEditing && (
          <div className="print:hidden bg-slate-950/95 border-b border-amber-500/30 p-4 transition-all animate-fadeIn">
            <div className="flex items-center gap-2 mb-3 text-amber-400 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-4 h-4" />
              Edición de Campos Subrayados y en Negrita del Diploma
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-medium">
                  Nombre del Estudiante <span className="text-amber-400 font-bold">*</span>
                </label>
                <input
                  type="text"
                  value={studentName}
                  onChange={e => setStudentName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-bold focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">
                  Nombre de la Capacitación <span className="text-amber-400 font-bold">*</span>
                </label>
                <input
                  type="text"
                  value={courseTitle}
                  onChange={e => setCourseTitle(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-bold focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">
                  Horas Lectivas <span className="text-amber-400 font-bold">*</span>
                </label>
                <input
                  type="number"
                  min="1"
                  max="500"
                  value={durationHours}
                  onChange={e => setDurationHours(parseInt(e.target.value, 10) || 0)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-bold focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">
                  Calificación (pts / 100) <span className="text-amber-400 font-bold">*</span>
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={score}
                  onChange={e => setScore(parseInt(e.target.value, 10) || 0)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-bold focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">
                  Fecha de Emisión <span className="text-amber-400 font-bold">*</span>
                </label>
                <input
                  type="text"
                  value={issueDate}
                  onChange={e => setIssueDate(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-bold focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">
                  Nombre del Instructor <span className="text-amber-400 font-bold">*</span>
                </label>
                <input
                  type="text"
                  value={instructorName}
                  onChange={e => setInstructorName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-bold focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">
                  Gerente General <span className="text-amber-400 font-bold">*</span>
                </label>
                <input
                  type="text"
                  value={directorName}
                  onChange={e => setDirectorName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-bold focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">
                  Cargo / Título <span className="text-amber-400 font-bold">*</span>
                </label>
                <input
                  type="text"
                  value={directorTitle}
                  onChange={e => setDirectorTitle(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-bold focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">
                  Código de Registro / Folio <span className="text-amber-400 font-bold">*</span>
                </label>
                <input
                  type="text"
                  value={certificateCode}
                  onChange={e => setCertificateCode(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono font-bold focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>
          </div>
        )}

        {/* Scrollable Diploma Canvas Container */}
        <div className="overflow-y-auto p-4 sm:p-6 lg:p-8 flex items-center justify-center bg-slate-950/60 print:p-0 print:bg-white">
          
          {/* THE DIPLOMA ITSELF - Dynamic according to designConfig */}
          <div 
            id="printable-diploma-sheet"
            className="relative w-full max-w-4xl text-slate-900 shadow-2xl overflow-hidden select-none print:shadow-none print:w-full print:max-w-none transition-colors duration-200"
            style={{
              aspectRatio: '1.414 / 1', // standard A4 landscape proportions
              minHeight: '520px',
              backgroundColor: design.backgroundColor || '#FFFFFF',
            }}
          >
            {/* 1. Geometric Sidebar style */}
            {design.borderStyle === 'GEOMETRIC_SIDEBAR' && (
              <svg 
                className="absolute top-0 left-0 w-[30%] sm:w-[28%] md:w-[27%] h-full pointer-events-none z-0 overflow-hidden" 
                viewBox="0 0 280 707" 
                preserveAspectRatio="none"
                fill="none" 
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  <radialGradient id="goldRosetteGradModal" cx="35%" cy="35%" r="65%">
                    <stop offset="0%" stopColor="#FFF7D6" />
                    <stop offset="25%" stopColor={design.secondaryColor || "#F5D075"} />
                    <stop offset="55%" stopColor="#D49B35" />
                    <stop offset="85%" stopColor="#9C620B" />
                    <stop offset="100%" stopColor="#E2AB44" />
                  </radialGradient>
                  <linearGradient id="goldRibbon1Modal" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#FDE18A" />
                    <stop offset="50%" stopColor={design.secondaryColor || "#C48827"} />
                    <stop offset="100%" stopColor="#875107" />
                  </linearGradient>
                  <linearGradient id="goldRibbon2Modal" x1="100%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#FEEBB2" />
                    <stop offset="50%" stopColor={design.secondaryColor || "#D99E39"} />
                    <stop offset="100%" stopColor="#975D0A" />
                  </linearGradient>
                </defs>

                {/* Dark Midnight Base Shape */}
                <path 
                  d="M 0 0 L 0 707 L 210 707 C 250 707 275 675 270 635 L 260 370 C 252 320 220 280 180 250 L 0 100 Z" 
                  fill="#0A1823" 
                  opacity="0.95"
                />

                {/* Primary colored curve */}
                <path 
                  d="M 0 0 L 140 0 C 175 0 205 18 225 50 L 282 220 C 308 280 295 345 255 395 L 125 675 C 105 700 70 707 30 707 L 0 707 Z" 
                  fill={design.primaryColor || "#133C4E"} 
                />

                {/* Rosette Medal */}
                {design.showRosetteMedal && (
                  <g transform="translate(105, 140)">
                    <polygon points="-24,15 -42,95 -24,80 -6,95 -16,15" fill="url(#goldRibbon1Modal)" stroke="#B87B1D" strokeWidth="0.5" />
                    <polygon points="12,15 4,95 22,80 40,95 26,15" fill="url(#goldRibbon2Modal)" stroke="#B87B1D" strokeWidth="0.5" />
                    <path 
                      d="M 0 -48 L 9 -44 L 18 -45 L 25 -38 L 34 -34 L 38 -25 L 45 -18 L 44 -9 L 48 0 L 44 9 L 45 18 L 38 25 L 34 34 L 25 38 L 18 45 L 9 44 L 0 48 L -9 44 L -18 45 L -25 38 L -34 34 L -38 25 L -45 18 L -44 9 L -48 0 L -44 -9 L -45 -18 L -38 -25 L -34 -34 L -25 -38 L -18 -45 L -9 -44 Z" 
                      fill="url(#goldRosetteGradModal)" 
                      stroke="#9C620B" 
                      strokeWidth="0.75"
                    />
                    <circle r="36" fill="none" stroke="#FFF7D6" strokeWidth="1.2" opacity="0.9" />
                    <circle r="33" fill="none" stroke="#8E5406" strokeWidth="0.8" opacity="0.8" />
                    <circle r="28" fill="url(#goldRosetteGradModal)" stroke="#FFE396" strokeWidth="0.5" />
                    <circle r="20" fill={design.secondaryColor || "#E6AF46"} opacity="0.65" />
                    <polygon points="0,-22 14,-14 22,0 14,14 0,22 -14,14 -22,0 -14,-14" fill="#FFF2B2" opacity="0.45" />
                    <circle r="12" fill="url(#goldRosetteGradModal)" />
                  </g>
                )}
              </svg>
            )}

            {/* 2. Double Gold Border style */}
            {design.borderStyle === 'DOUBLE_GOLD_BORDER' && (
              <div className="absolute inset-3 sm:inset-4 border-2 pointer-events-none rounded-none" style={{ borderColor: design.secondaryColor }}>
                <div className="absolute inset-1.5 sm:inset-2 border pointer-events-none" style={{ borderColor: design.primaryColor, opacity: 0.6 }} />
                {/* Corner Accents */}
                <div className="absolute -top-1 -left-1 w-4 h-4 border-t-2 border-l-2" style={{ borderColor: design.secondaryColor }} />
                <div className="absolute -top-1 -right-1 w-4 h-4 border-t-2 border-r-2" style={{ borderColor: design.secondaryColor }} />
                <div className="absolute -bottom-1 -left-1 w-4 h-4 border-b-2 border-l-2" style={{ borderColor: design.secondaryColor }} />
                <div className="absolute -bottom-1 -right-1 w-4 h-4 border-b-2 border-r-2" style={{ borderColor: design.secondaryColor }} />
              </div>
            )}

            {/* 3. Ornate Frame style */}
            {design.borderStyle === 'ORNATE_FRAME' && (
              <div className="absolute inset-3 sm:inset-5 border-4 pointer-events-none" style={{ borderColor: design.primaryColor }}>
                <div className="absolute inset-2 border-2 pointer-events-none" style={{ borderColor: design.secondaryColor }} />
                <div className="absolute top-2 left-2 w-8 h-8 border-t-2 border-l-2" style={{ borderColor: design.secondaryColor }} />
                <div className="absolute top-2 right-2 w-8 h-8 border-t-2 border-r-2" style={{ borderColor: design.secondaryColor }} />
                <div className="absolute bottom-2 left-2 w-8 h-8 border-b-2 border-l-2" style={{ borderColor: design.secondaryColor }} />
                <div className="absolute bottom-2 right-2 w-8 h-8 border-b-2 border-r-2" style={{ borderColor: design.secondaryColor }} />
              </div>
            )}

            {/* 4. Clean Minimal style */}
            {design.borderStyle === 'CLEAN_MINIMAL' && (
              <>
                <div className="absolute top-0 left-0 right-0 h-2.5 sm:h-3" style={{ backgroundColor: design.primaryColor }} />
                <div className="absolute top-2.5 sm:top-3 left-0 right-0 h-1" style={{ backgroundColor: design.secondaryColor }} />
                <div className="absolute bottom-0 left-0 right-0 h-2.5 sm:h-3" style={{ backgroundColor: design.primaryColor }} />
                <div className="absolute bottom-2.5 sm:bottom-3 left-0 right-0 h-1" style={{ backgroundColor: design.secondaryColor }} />
              </>
            )}

            {/* Diploma Main Content Layer */}
            <div 
              className={`relative z-10 h-full flex flex-col justify-between py-6 sm:py-8 md:py-10 text-center ${
                design.borderStyle === 'GEOMETRIC_SIDEBAR'
                  ? 'pl-[27%] sm:pl-[29%] md:pl-[30%] pr-4 sm:pr-8 md:pr-12'
                  : 'px-6 sm:px-12 md:px-16'
              }`}
            >
              
              {/* Header Titles */}
              <div className="pt-1 sm:pt-2">
                <h1 
                  className="font-black text-3xl sm:text-4xl md:text-5xl lg:text-[52px] tracking-[0.14em] uppercase leading-none"
                  style={{ 
                    fontFamily: design.fontFamily === 'CINZEL' ? "'Cinzel', serif" : design.fontFamily === 'MONTSERRAT' ? "system-ui, sans-serif" : "'Playfair Display', serif",
                    color: design.primaryColor || '#0f172a'
                  }}
                >
                  {design.mainTitle || 'CERTIFICADO'}
                </h1>
                <h2 
                  className="font-bold text-xs sm:text-base md:text-lg lg:text-xl tracking-[0.26em] uppercase mt-2 sm:mt-2.5 mb-2 sm:mb-4"
                  style={{ 
                    letterSpacing: '0.26em',
                    color: design.secondaryColor || '#C8933E'
                  }}
                >
                  {design.subtitle || 'DE RECONOCIMIENTO'}
                </h2>

                <p className="font-serif italic text-slate-600 text-xs sm:text-sm md:text-base mt-2 mb-1">
                  {design.presentedToText || 'Otorgado a'}
                </p>

                {/* Student Name in Script Calligraphy */}
                <div className="my-1 sm:my-2">
                  <div className="inline-block relative">
                    <span 
                      className="text-3xl sm:text-4xl md:text-5xl lg:text-[52px] text-slate-900 px-4 border-b-2 pb-0.5 inline-block leading-tight font-normal"
                      style={{ 
                        fontFamily: design.fontFamily === 'MONTSERRAT' ? "system-ui, sans-serif" : "'Great Vibes', cursive",
                        borderColor: design.primaryColor || '#0f172a'
                      }}
                    >
                      {studentName}
                    </span>
                    {isEditing && (
                      <span className="absolute -top-3 -right-2 text-[9px] bg-amber-500 text-slate-950 font-bold px-1 rounded shadow">
                        Editable
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Body Text */}
              <div className="my-2 sm:my-3 max-w-xl mx-auto text-slate-800 text-[11px] sm:text-xs md:text-[13.5px] leading-relaxed font-sans">
                <p>
                  {design.completionText || 'Por haber completado satisfactoriamente la capacitación'}
                </p>
                <p className="mt-0.5 sm:mt-1">
                  de <strong className="font-black underline decoration-slate-950 underline-offset-2" style={{ color: design.primaryColor || '#0f172a' }}>{courseTitle}</strong> {design.modalityText || 'en la modalidad virtual'}
                </p>
                <p className="mt-0.5 sm:mt-1">
                  con duración de <strong className="font-black underline decoration-slate-950 underline-offset-2" style={{ color: design.primaryColor || '#0f172a' }}>{durationHours} horas</strong>
                </p>

                {/* Date */}
                <p className="font-bold text-xs sm:text-sm md:text-base mt-3 sm:mt-4 font-sans" style={{ color: design.secondaryColor || '#C8933E' }}>
                  {issueDate}
                </p>
              </div>

              {/* Signatures, Institutional Emblem & QR */}
              <div className="grid grid-cols-3 items-end gap-2 sm:gap-4 lg:gap-8 pt-1">
                {/* Left: Capacitador */}
                <div className="text-center relative">
                  {/* Handwritten signature in Photograph Signature font style above the name */}
                  <div className="h-7 sm:h-9 flex items-center justify-center -mb-1 px-1">
                    <span 
                      className="font-photograph-signature text-2xl sm:text-3xl md:text-[34px] leading-none select-none inline-block transform -rotate-2"
                      style={{ 
                        fontFamily: "'Photograph Signature', 'Herr Von Muellerhoff', 'Allura', 'Alex Brush', 'Sacramento', 'Great Vibes', cursive",
                        color: design.primaryColor || '#0f172a'
                      }}
                    >
                      {formatSignatureName(instructorName)}
                    </span>
                  </div>
                  <div className="w-24 sm:w-36 md:w-44 h-[1.5px] mx-auto mb-1.5" style={{ backgroundColor: design.secondaryColor || '#C8933E' }} />
                  <p className="text-[10px] sm:text-xs md:text-[13px] font-black uppercase tracking-wide underline decoration-slate-950 underline-offset-2" style={{ color: design.primaryColor || '#0f172a' }}>
                    {instructorName}
                  </p>
                  <p className="text-[9px] sm:text-[11px] text-slate-600 font-medium mt-0.5">
                    {design.instructorTitleLabel || 'Capacitador'}
                  </p>
                </div>

                {/* Center: Institutional Emblem */}
                <div className="flex flex-col items-center justify-center">
                  <div className="w-10 h-10 sm:w-13 sm:h-13 flex items-center justify-center mb-0.5">
                    <img
                      src="/logo_ot.jpg"
                      alt="Logo TalentUp Academy by Optimun Talent"
                      className="max-h-full max-w-full object-contain"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="text-center leading-tight">
                    {(() => {
                      const [line1, line2] = splitInstitutionBrandLines(design.institutionName);
                      return (
                        <>
                          <p className="text-[7.5px] sm:text-[9px] font-black tracking-widest uppercase" style={{ color: design.primaryColor || '#133C4E' }}>
                            {line1}
                          </p>
                          <p className="text-[7px] sm:text-[8.5px] font-black tracking-widest uppercase -mt-0.5" style={{ color: design.secondaryColor || '#C8933E' }}>
                            {line2}
                          </p>
                        </>
                      );
                    })()}
                  </div>
                  {design.showQrCode && (
                    <div className="mt-1 flex items-center gap-1 text-[8px] text-slate-500 font-mono">
                      <QrCode className="w-3.5 h-3.5 text-slate-700" />
                      <span>{certificateCode}</span>
                    </div>
                  )}
                </div>

                {/* Right: Gerente General */}
                <div className="text-center relative">
                  {/* Handwritten signature in Photograph Signature font style above the name */}
                  <div className="h-7 sm:h-9 flex items-center justify-center -mb-1 px-1 relative">
                    <span 
                      className="font-photograph-signature text-2xl sm:text-3xl md:text-[34px] leading-none select-none inline-block transform -rotate-1"
                      style={{ 
                        fontFamily: "'Photograph Signature', 'Herr Von Muellerhoff', 'Allura', 'Alex Brush', 'Sacramento', 'Great Vibes', cursive",
                        color: design.primaryColor || '#0f172a'
                      }}
                    >
                      {formatSignatureName(directorName)}
                    </span>
                    {design.showSignatureCurve && (
                      <div className="absolute inset-0 flex items-center justify-center opacity-30 pointer-events-none">
                        <svg viewBox="0 0 160 36" className="w-24 sm:w-32 h-6 overflow-visible">
                          <path
                            d="M 12 28 C 25 8 38 4 44 26 C 50 14 62 8 74 24 C 90 2 108 8 116 28 C 124 16 135 12 148 24"
                            fill="none"
                            stroke={design.primaryColor || '#0f172a'}
                            strokeWidth="1.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </div>
                    )}
                  </div>
                  <div className="w-24 sm:w-36 md:w-44 h-[1.5px] mx-auto mb-1.5" style={{ backgroundColor: design.secondaryColor || '#C8933E' }} />
                  <p className="text-[10px] sm:text-xs md:text-[13px] font-black uppercase tracking-wide" style={{ color: design.primaryColor || '#0f172a' }}>
                    {directorName}
                  </p>
                  <p className="text-[9px] sm:text-[11px] text-slate-600 font-medium mt-0.5">
                    {directorTitle}
                  </p>
                </div>
              </div>

            </div>
          </div>
        </div>

        {/* Footer Notes (Hidden on print) */}
        <div className="print:hidden px-5 py-2.5 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>Documento oficial con validez curricular y código de autenticidad emitido para la República de Honduras.</span>
          </div>
          <span className="font-mono text-[11px] text-slate-500">
            ID: {certificate.id}
          </span>
        </div>

      </div>
    </div>
  );
};
