import React, { useState, useEffect } from 'react';
import { 
  Palette, 
  Award, 
  RotateCcw, 
  Save, 
  Download, 
  CheckCircle2, 
  Sparkles, 
  Layout, 
  Type, 
  FileCheck, 
  ShieldCheck, 
  QrCode, 
  PenTool, 
  Building2, 
  Eye, 
  Check, 
  ChevronRight,
  Printer,
  Sliders,
  Maximize2
} from 'lucide-react';
import { 
  DiplomaDesignConfig, 
  DiplomaTemplateStyle, 
  DiplomaFontFamily, 
  DiplomaBorderStyle,
  Certificate 
} from '../types';
import { 
  getDiplomaDesignConfig, 
  saveDiplomaDesignConfig, 
  resetDiplomaDesignConfig,
  formatSignatureName,
  splitInstitutionBrandLines,
  DIPLOMA_PRESET_TEMPLATES, 
  DEFAULT_DIPLOMA_DESIGN 
} from '../utils/diplomaDesignStorage';
import { generateCertificatePDF } from '../utils/pdfGenerator';
import { saveDiplomaDesignToFirestore } from '../services/firestoreLmsService';
import { useFirebase } from '../context/FirebaseContext';

interface DiplomaDesignEditorProps {
  onNotifyToast?: (msg: string) => void;
  onClose?: () => void;
}

export const DiplomaDesignEditor: React.FC<DiplomaDesignEditorProps> = ({
  onNotifyToast,
  onClose,
}) => {
  // Current working configuration state
  const [config, setConfig] = useState<DiplomaDesignConfig>(() => getDiplomaDesignConfig());
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'presets' | 'colors' | 'layout' | 'typography' | 'signatures'>('presets');

  // Sample certificate for the live preview
  const [previewStudentName, setPreviewStudentName] = useState<string>('Carlos Mendoza');
  const [previewCourseTitle, setPreviewCourseTitle] = useState<string>('Liderazgo y Gestión de Equipos de Alto Rendimiento');
  const [previewDurationHours, setPreviewDurationHours] = useState<number>(12);
  const [previewIssueDate, setPreviewIssueDate] = useState<string>('15 de Febrero de 2026');
  const [previewInstructorName, setPreviewInstructorName] = useState<string>('Dra. Claudia Benítez');
  const [previewCode, setPreviewCode] = useState<string>('OPT-2026-X892');

  const sampleCert: Certificate = {
    id: 'cert-sample-preview',
    certificateCode: previewCode,
    userId: 'u-sample',
    studentName: previewStudentName,
    courseId: 'c-sample',
    courseTitle: previewCourseTitle,
    instructorName: previewInstructorName,
    issueDate: previewIssueDate,
    score: 96,
    durationHours: previewDurationHours,
    qrVerificationUrl: 'https://optimumtalent.com/verificar/OPT-2026-X892',
  };

  const handleUpdate = <K extends keyof DiplomaDesignConfig>(key: K, value: DiplomaDesignConfig[K]) => {
    setConfig(prev => ({ ...prev, [key]: value }));
    setHasUnsavedChanges(true);
  };

  const handleApplyPreset = (presetId: DiplomaTemplateStyle) => {
    const preset = DIPLOMA_PRESET_TEMPLATES.find(p => p.id === presetId);
    if (!preset) return;
    setConfig(prev => ({
      ...prev,
      ...preset.config,
    }));
    setHasUnsavedChanges(true);
    if (onNotifyToast) {
      onNotifyToast(`Plantilla "${preset.name}" aplicada a la previsualización.`);
    }
  };

  const { isVerifiedAdminUser } = useFirebase();

  const handleSave = async () => {
    const saved = saveDiplomaDesignConfig(config);
    setConfig(saved);
    setHasUnsavedChanges(false);
    if (isVerifiedAdminUser) {
      try {
        await saveDiplomaDesignToFirestore(saved);
      } catch (err) {
        console.error('Error saving diploma design to Firestore:', err);
      }
    }
    if (onNotifyToast) {
      onNotifyToast('¡Diseño institucional de diplomas guardado con éxito! Se aplicará a todos los certificados de la plataforma.');
    }
  };

  const handleReset = async () => {
    if (window.confirm('¿Deseas restablecer el formato de diploma al diseño predeterminado de TalentUp Academy by Optimun Talent?')) {
      const reset = resetDiplomaDesignConfig();
      setConfig(reset);
      setHasUnsavedChanges(false);
      if (isVerifiedAdminUser) {
        try {
          await saveDiplomaDesignToFirestore(reset);
        } catch (err) {
          console.error('Error resetting diploma design in Firestore:', err);
        }
      }
      if (onNotifyToast) {
        onNotifyToast('Formato de diploma restablecido a los valores institucionales de fábrica.');
      }
    }
  };

  const handleTestDownloadPDF = () => {
    generateCertificatePDF(sampleCert, {
      directorName: config.directorName,
      directorTitle: config.directorTitle,
      designConfig: config,
    });
    if (onNotifyToast) {
      onNotifyToast('Descargando archivo PDF de prueba con el diseño actual...');
    }
  };

  return (
    <div className="space-y-6">
      
      {/* ============================================================== */}
      {/* 1. TOP HEADER BANNER                                           */}
      {/* ============================================================== */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-6 sm:p-7 text-white shadow-xl border border-indigo-900/40 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-amber-400 text-slate-950 shadow-sm">
                <Palette className="w-3.5 h-3.5 fill-slate-950" />
                Editor Maestro de Diplomas
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-white/10 text-slate-200 border border-white/15">
                <Award className="w-3.5 h-3.5 text-amber-300" />
                Acreditación Oficial Honduras
              </span>
              {hasUnsavedChanges && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-400/30 animate-pulse">
                  Cambios pendientes de guardar
                </span>
              )}
            </div>

            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Personalización del Formato & Diseño de Diplomas
            </h2>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Define el estilo visual, marco perimetral, paleta cromática, tipografías manuscritas, 
              sellos y firmas institucionales que recibirán los alumnos y colaboradores al aprobar sus capacitaciones.
            </p>
          </div>

          {/* Quick Header Actions */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={handleTestDownloadPDF}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 active:scale-95 text-white font-bold text-xs rounded-xl border border-slate-700 transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
              title="Descargar una muestra en PDF de alta fidelidad con este diseño"
            >
              <Download className="w-4 h-4 text-emerald-400" />
              <span>Probar Descarga PDF</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="px-3.5 py-2.5 bg-slate-800/80 hover:bg-rose-900/40 text-slate-300 hover:text-rose-200 font-semibold text-xs rounded-xl border border-slate-700 transition-all flex items-center gap-1.5 cursor-pointer"
              title="Restablecer valores de diseño originales"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restablecer</span>
            </button>

            <button
              type="button"
              onClick={handleSave}
              className={`px-5 py-2.5 rounded-xl font-black text-xs shadow-lg transition-all flex items-center gap-1.5 cursor-pointer ${
                hasUnsavedChanges
                  ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-amber-400/20 scale-105 animate-pulse'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/20'
              }`}
            >
              <Save className="w-4 h-4" />
              <span>Guardar Formato Institucional</span>
            </button>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 2. SPLIT LAYOUT: CONTROLS (LEFT) + LIVE PREVIEW (RIGHT)        */}
      {/* ============================================================== */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: DESIGN CONTROLS (5 cols on xl) */}
        <div className="xl:col-span-5 space-y-4">
          
          {/* Subtabs for Controls */}
          <div className="bg-white p-2 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-1 overflow-x-auto text-xs font-bold">
            <button
              type="button"
              onClick={() => setActiveTab('presets')}
              className={`flex-1 py-2 px-3 rounded-xl transition-all whitespace-nowrap flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'presets'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Plantillas</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('colors')}
              className={`flex-1 py-2 px-3 rounded-xl transition-all whitespace-nowrap flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'colors'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Colores</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('layout')}
              className={`flex-1 py-2 px-3 rounded-xl transition-all whitespace-nowrap flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'layout'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Layout className="w-3.5 h-3.5" />
              <span>Marco & Sellos</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('typography')}
              className={`flex-1 py-2 px-3 rounded-xl transition-all whitespace-nowrap flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'typography'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Type className="w-3.5 h-3.5" />
              <span>Textos</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('signatures')}
              className={`flex-1 py-2 px-3 rounded-xl transition-all whitespace-nowrap flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'signatures'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <PenTool className="w-3.5 h-3.5" />
              <span>Firmas</span>
            </button>
          </div>

          {/* TAB 1: PRESET TEMPLATES */}
          {activeTab === 'presets' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <div>
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>Plantillas Prediseñadas (1 Clic)</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Selecciona una plantilla base y luego afina los detalles cromáticos o textos.
                </p>
              </div>

              <div className="space-y-3">
                {DIPLOMA_PRESET_TEMPLATES.map((preset) => {
                  const isSelected = config.templateStyle === preset.id;
                  return (
                    <div
                      key={preset.id}
                      onClick={() => handleApplyPreset(preset.id)}
                      className={`p-3.5 rounded-xl border-2 transition-all cursor-pointer relative flex flex-col justify-between ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-50/40 shadow-xs ring-2 ring-indigo-500/10'
                          : 'border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-xs text-slate-900">{preset.name}</h4>
                            {isSelected && (
                              <span className="text-[10px] font-black uppercase tracking-wider bg-indigo-600 text-white px-2 py-0.2 rounded-full">
                                Activo
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                            {preset.description}
                          </p>
                        </div>

                        {/* Color swatches preview */}
                        <div className="flex items-center gap-1 shrink-0 pt-0.5">
                          <span 
                            className="w-4 h-4 rounded-full border border-slate-300 shadow-xs" 
                            style={{ backgroundColor: preset.config.primaryColor }}
                            title="Color Primario"
                          />
                          <span 
                            className="w-4 h-4 rounded-full border border-slate-300 shadow-xs" 
                            style={{ backgroundColor: preset.config.secondaryColor }}
                            title="Color Secundario / Oro"
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: COLORS */}
          {activeTab === 'colors' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <div>
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Palette className="w-4 h-4 text-indigo-600" />
                  <span>Paleta Cromática del Diploma</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configura los colores corporativos para fondos, acentos y líneas oficiales.
                </p>
              </div>

              <div className="space-y-3.5 text-xs">
                {/* Primary Color */}
                <div>
                  <label className="font-bold text-slate-800 block mb-1">
                    Color Primario (Estructura y Títulos):
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={config.primaryColor}
                      onChange={e => handleUpdate('primaryColor', e.target.value)}
                      className="w-10 h-10 rounded-lg border border-slate-200 cursor-pointer p-0.5"
                    />
                    <input
                      type="text"
                      value={config.primaryColor}
                      onChange={e => handleUpdate('primaryColor', e.target.value)}
                      className="flex-1 font-mono uppercase bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold"
                    />
                  </div>
                </div>

                {/* Secondary / Gold Color */}
                <div>
                  <label className="font-bold text-slate-800 block mb-1">
                    Color Secundario / Acento Dorado (Subtítulos y Líneas):
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={config.secondaryColor}
                      onChange={e => handleUpdate('secondaryColor', e.target.value)}
                      className="w-10 h-10 rounded-lg border border-slate-200 cursor-pointer p-0.5"
                    />
                    <input
                      type="text"
                      value={config.secondaryColor}
                      onChange={e => handleUpdate('secondaryColor', e.target.value)}
                      className="flex-1 font-mono uppercase bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold"
                    />
                  </div>
                </div>

                {/* Accent Color */}
                <div>
                  <label className="font-bold text-slate-800 block mb-1">
                    Color de Acento Profundo (Base sombreada o marco):
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={config.accentColor}
                      onChange={e => handleUpdate('accentColor', e.target.value)}
                      className="w-10 h-10 rounded-lg border border-slate-200 cursor-pointer p-0.5"
                    />
                    <input
                      type="text"
                      value={config.accentColor}
                      onChange={e => handleUpdate('accentColor', e.target.value)}
                      className="flex-1 font-mono uppercase bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold"
                    />
                  </div>
                </div>

                {/* Background Color */}
                <div>
                  <label className="font-bold text-slate-800 block mb-1">
                    Color de Fondo del Documento:
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={config.backgroundColor}
                      onChange={e => handleUpdate('backgroundColor', e.target.value)}
                      className="w-10 h-10 rounded-lg border border-slate-200 cursor-pointer p-0.5"
                    />
                    <input
                      type="text"
                      value={config.backgroundColor}
                      onChange={e => handleUpdate('backgroundColor', e.target.value)}
                      className="flex-1 font-mono uppercase bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 mt-2">
                    {[
                      { label: 'Blanco Puro', val: '#FFFFFF' },
                      { label: 'Marfil Clásico', val: '#FCFAF6' },
                      { label: 'Hueso Cálido', val: '#F9FAF8' },
                      { label: 'Crema Suave', val: '#FFFDF9' },
                    ].map(bg => (
                      <button
                        key={bg.val}
                        type="button"
                        onClick={() => handleUpdate('backgroundColor', bg.val)}
                        className={`text-[10px] px-2 py-1 rounded border font-medium cursor-pointer ${
                          config.backgroundColor.toUpperCase() === bg.val.toUpperCase()
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {bg.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: LAYOUT & SEALS */}
          {activeTab === 'layout' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <div>
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Layout className="w-4 h-4 text-indigo-600" />
                  <span>Estilo de Marco & Elementos Gráficos</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Elige la geometría perimetral y los sellos de seguridad del diploma.
                </p>
              </div>

              {/* Border Styles */}
              <div className="space-y-2 text-xs">
                <label className="font-bold text-slate-800 block">
                  Estilo de Geometría / Borde:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'GEOMETRIC_SIDEBAR', label: 'Geometría Lateral', desc: 'Franja lateral azul petróleo con medalla' },
                    { id: 'DOUBLE_GOLD_BORDER', label: 'Doble Marco Dorado', desc: 'Marco perimetral simétrico de gala' },
                    { id: 'ORNATE_FRAME', label: 'Marco Ornamental', desc: 'Borde institucional formal en tono primario' },
                    { id: 'CLEAN_MINIMAL', label: 'Minimalista Tech', desc: 'Franja superior elegante y marco limpio' },
                  ].map(b => (
                    <div
                      key={b.id}
                      onClick={() => handleUpdate('borderStyle', b.id as DiplomaBorderStyle)}
                      className={`p-3 rounded-xl border-2 cursor-pointer transition-all ${
                        config.borderStyle === b.id
                          ? 'border-indigo-600 bg-indigo-50/50 text-indigo-950 font-bold'
                          : 'border-slate-200 hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      <span className="font-bold block text-xs">{b.label}</span>
                      <span className="text-[10px] text-slate-500 block mt-0.5">{b.desc}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Toggles */}
              <div className="pt-2 border-t border-slate-100 space-y-3 text-xs">
                {/* Rosette Medal */}
                <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 hover:bg-slate-100/70 cursor-pointer transition-colors">
                  <div>
                    <span className="font-bold text-slate-900 block">Medallón / Rosetón Dorado</span>
                    <span className="text-[11px] text-slate-500">Muestra el medallón de honor metálico dorado</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.showRosetteMedal}
                    onChange={e => handleUpdate('showRosetteMedal', e.target.checked)}
                    className="w-4 h-4 text-indigo-600 rounded border-slate-300"
                  />
                </label>

                {/* QR Code */}
                <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 hover:bg-slate-100/70 cursor-pointer transition-colors">
                  <div>
                    <span className="font-bold text-slate-900 block">Código QR de Verificación</span>
                    <span className="text-[11px] text-slate-500">Incorpora recuadro QR con código único de registro</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.showQrCode}
                    onChange={e => handleUpdate('showQrCode', e.target.checked)}
                    className="w-4 h-4 text-indigo-600 rounded border-slate-300"
                  />
                </label>

                {/* Signature Curve */}
                <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 hover:bg-slate-100/70 cursor-pointer transition-colors">
                  <div>
                    <span className="font-bold text-slate-900 block">Rúbrica Manuscrita Digital</span>
                    <span className="text-[11px] text-slate-500">Muestra trazo de firma caligráfica sobre la línea</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={config.showSignatureCurve}
                    onChange={e => handleUpdate('showSignatureCurve', e.target.checked)}
                    className="w-4 h-4 text-indigo-600 rounded border-slate-300"
                  />
                </label>
              </div>
            </div>
          )}

          {/* TAB 4: TYPOGRAPHY & TEXTS */}
          {activeTab === 'typography' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3.5 text-xs">
              <div>
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <Type className="w-4 h-4 text-indigo-600" />
                  <span>Textos & Tipografías Oficiales</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Personaliza los enunciados y la caligrafía del nombre del estudiante.
                </p>
              </div>

              {/* Font Family for Name */}
              <div>
                <label className="font-bold text-slate-800 block mb-1">
                  Estilo de Fuente para Nombre del Alumno:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'GREAT_VIBES', label: 'Caligráfica Script', font: "'Great Vibes', cursive" },
                    { id: 'PLAYFAIR', label: 'Playfair Serif', font: "'Playfair Display', serif" },
                    { id: 'CINZEL', label: 'Cinzel Romana', font: "'Cinzel', serif" },
                    { id: 'MONTSERRAT', label: 'Moderna Sans', font: "'Montserrat', sans-serif" },
                  ].map(f => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => handleUpdate('fontFamily', f.id as DiplomaFontFamily)}
                      className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                        config.fontFamily === f.id
                          ? 'border-indigo-600 bg-indigo-50/70 text-indigo-950 font-bold'
                          : 'border-slate-200 hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      <span className="text-[11px] block">{f.label}</span>
                      <span className="text-base block mt-0.5" style={{ fontFamily: f.font }}>Carlos Mendoza</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Main Title & Subtitle */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div>
                  <label className="font-bold text-slate-800 block mb-1">Título Principal:</label>
                  <input
                    type="text"
                    value={config.mainTitle}
                    onChange={e => handleUpdate('mainTitle', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 font-bold uppercase text-xs"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-800 block mb-1">Subtítulo de Honor:</label>
                  <input
                    type="text"
                    value={config.subtitle}
                    onChange={e => handleUpdate('subtitle', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 font-bold uppercase text-xs"
                  />
                </div>
              </div>

              {/* Presented To & Body Texts */}
              <div>
                <label className="font-bold text-slate-800 block mb-1">Texto Introductorio:</label>
                <input
                  type="text"
                  value={config.presentedToText}
                  onChange={e => handleUpdate('presentedToText', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs"
                />
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">Texto de Cumplimiento:</label>
                <input
                  type="text"
                  value={config.completionText}
                  onChange={e => handleUpdate('completionText', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-800 block mb-1">Modalidad:</label>
                  <input
                    type="text"
                    value={config.modalityText}
                    onChange={e => handleUpdate('modalityText', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-800 block mb-1">Prefijo de Duración:</label>
                  <input
                    type="text"
                    value={config.durationPrefix}
                    onChange={e => handleUpdate('durationPrefix', e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-800 block mb-1">Leyenda Oficial de Pie de Página:</label>
                <textarea
                  rows={2}
                  value={config.validityFooterText}
                  onChange={e => handleUpdate('validityFooterText', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs"
                />
              </div>
            </div>
          )}

          {/* TAB 5: SIGNATURES & INSTITUTION */}
          {activeTab === 'signatures' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4 text-xs">
              <div>
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <PenTool className="w-4 h-4 text-indigo-600" />
                  <span>Firmas & Autoridades Institucionales</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Establece las firmas que certificarán la autenticidad académica.
                </p>
              </div>

              {/* Institution Name */}
              <div>
                <label className="font-bold text-slate-800 block mb-1">Nombre Institucional Central:</label>
                <input
                  type="text"
                  value={config.institutionName}
                  onChange={e => handleUpdate('institutionName', e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 font-bold uppercase text-xs"
                />
              </div>

              {/* Signature 1: Capacitador */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <span className="font-black text-slate-900 block uppercase tracking-wider text-[11px]">
                  Firma Izquierda (Docente / Relator)
                </span>
                <div>
                  <label className="text-slate-600 block mb-1 font-medium">Cargo / Rol:</label>
                  <input
                    type="text"
                    value={config.instructorTitleLabel}
                    onChange={e => handleUpdate('instructorTitleLabel', e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs"
                  />
                </div>
              </div>

              {/* Signature 2: Gerente General */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <span className="font-black text-slate-900 block uppercase tracking-wider text-[11px]">
                  Firma Derecha (Dirección General)
                </span>
                <div>
                  <label className="text-slate-600 block mb-1 font-medium">Nombre de Autoridad:</label>
                  <input
                    type="text"
                    value={config.directorName}
                    onChange={e => handleUpdate('directorName', e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg p-2 font-bold text-xs"
                  />
                </div>
                <div>
                  <label className="text-slate-600 block mb-1 font-medium">Cargo:</label>
                  <input
                    type="text"
                    value={config.directorTitle}
                    onChange={e => handleUpdate('directorTitle', e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs"
                  />
                </div>
              </div>
            </div>
          )}

        </div>

        {/* RIGHT COLUMN: LIVE WYSIWYG PREVIEW CANVAS (7 cols on xl) */}
        <div className="xl:col-span-7 space-y-3 sticky top-4">
          
          {/* Preview Controls Bar */}
          <div className="bg-slate-900 text-white px-4 py-3 rounded-2xl border border-slate-800 flex items-center justify-between gap-3 shadow-md flex-wrap">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-bold text-xs text-slate-200">
                Previsualización en Tiempo Real
              </span>
              <span className="text-[10px] text-slate-400 bg-slate-800 px-2 py-0.5 rounded-md">
                Proporción A4 Horizontal
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTestDownloadPDF}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Descargar PDF</span>
              </button>
            </div>
          </div>

          {/* DIPLOMA SHEET PREVIEW CONTAINER */}
          <div className="p-3 sm:p-5 rounded-3xl bg-slate-950/80 border border-slate-800 shadow-2xl overflow-hidden flex items-center justify-center">
            
            <div
              id="diploma-live-preview-sheet"
              className="relative w-full max-w-2xl shadow-2xl overflow-hidden select-none transition-all duration-300"
              style={{
                aspectRatio: '1.414 / 1',
                backgroundColor: config.backgroundColor || '#FFFFFF',
                color: '#0F172A',
              }}
            >
              {/* 1. GRAPHICS & BORDERS ACCORDING TO BORDER STYLE */}

              {/* STYLE A: GEOMETRIC SIDEBAR */}
              {config.borderStyle === 'GEOMETRIC_SIDEBAR' && (
                <svg 
                  className="absolute top-0 left-0 w-[28%] h-full pointer-events-none z-0 overflow-hidden" 
                  viewBox="0 0 280 707" 
                  preserveAspectRatio="none"
                  fill="none" 
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <defs>
                    <radialGradient id="previewGoldRosette" cx="35%" cy="35%" r="65%">
                      <stop offset="0%" stopColor="#FFF7D6" />
                      <stop offset="25%" stopColor="#F5D075" />
                      <stop offset="55%" stopColor={config.secondaryColor} />
                      <stop offset="100%" stopColor="#9C620B" />
                    </radialGradient>
                  </defs>

                  {/* Dark Accent Shape */}
                  <path 
                    d="M 0 0 L 0 707 L 210 707 C 250 707 275 675 270 635 L 260 370 C 252 320 220 280 180 250 L 0 100 Z" 
                    fill={config.accentColor || '#0A1823'} 
                  />

                  {/* Primary Color Main Shape */}
                  <path 
                    d="M 0 0 L 140 0 C 175 0 205 18 225 50 L 282 220 C 308 280 295 345 255 395 L 125 675 C 105 700 70 707 30 707 L 0 707 Z" 
                    fill={config.primaryColor || '#133C4E'} 
                  />

                  {/* Golden Rosette Medal */}
                  {config.showRosetteMedal && (
                    <g transform="translate(105, 140)">
                      <polygon points="-24,15 -42,95 -24,80 -6,95 -16,15" fill={config.secondaryColor} />
                      <polygon points="12,15 4,95 22,80 40,95 26,15" fill={config.secondaryColor} />
                      <path 
                        d="M 0 -48 L 9 -44 L 18 -45 L 25 -38 L 34 -34 L 38 -25 L 45 -18 L 44 -9 L 48 0 L 44 9 L 45 18 L 38 25 L 34 34 L 25 38 L 18 45 L 9 44 L 0 48 L -9 44 L -18 45 L -25 38 L -34 34 L -38 25 L -45 18 L -44 9 L -48 0 L -44 -9 L -45 -18 L -38 -25 L -34 -34 L -25 -38 L -18 -45 L -9 -44 Z" 
                        fill="url(#previewGoldRosette)" 
                        stroke="#9C620B" 
                        strokeWidth="0.75"
                      />
                      <circle r="36" fill="none" stroke="#FFF7D6" strokeWidth="1.2" />
                      <circle r="28" fill="url(#previewGoldRosette)" />
                      <circle r="12" fill={config.secondaryColor} />
                    </g>
                  )}
                </svg>
              )}

              {/* STYLE B: DOUBLE GOLD BORDER */}
              {config.borderStyle === 'DOUBLE_GOLD_BORDER' && (
                <div className="absolute inset-2.5 sm:inset-3 border-2 pointer-events-none z-0" style={{ borderColor: config.secondaryColor }}>
                  <div className="absolute inset-1 border pointer-events-none" style={{ borderColor: config.secondaryColor }}>
                    {/* 4 Corner diamonds */}
                    <div className="absolute top-0 left-0 w-3 h-3 -translate-x-1/2 -translate-y-1/2 rotate-45" style={{ backgroundColor: config.secondaryColor }} />
                    <div className="absolute top-0 right-0 w-3 h-3 translate-x-1/2 -translate-y-1/2 rotate-45" style={{ backgroundColor: config.secondaryColor }} />
                    <div className="absolute bottom-0 left-0 w-3 h-3 -translate-x-1/2 translate-y-1/2 rotate-45" style={{ backgroundColor: config.secondaryColor }} />
                    <div className="absolute bottom-0 right-0 w-3 h-3 translate-x-1/2 translate-y-1/2 rotate-45" style={{ backgroundColor: config.secondaryColor }} />
                  </div>
                </div>
              )}

              {/* STYLE C: ORNATE FRAME */}
              {config.borderStyle === 'ORNATE_FRAME' && (
                <div className="absolute inset-2 sm:inset-2.5 border-[4px] pointer-events-none z-0" style={{ borderColor: config.primaryColor }}>
                  <div className="absolute inset-1 border pointer-events-none" style={{ borderColor: config.secondaryColor }} />
                </div>
              )}

              {/* STYLE D: CLEAN MINIMAL */}
              {config.borderStyle === 'CLEAN_MINIMAL' && (
                <>
                  <div className="absolute top-0 left-0 right-0 h-1.5" style={{ backgroundColor: config.primaryColor }} />
                  <div className="absolute top-1.5 left-0 right-0 h-0.5" style={{ backgroundColor: config.secondaryColor }} />
                  <div className="absolute inset-2.5 border border-slate-200 pointer-events-none" />
                </>
              )}

              {/* DIPLOMA CONTENT BODY */}
              <div 
                className={`relative z-10 h-full flex flex-col justify-between py-4 sm:py-6 text-center ${
                  config.borderStyle === 'GEOMETRIC_SIDEBAR'
                    ? 'pl-[29%] pr-4 sm:pr-8'
                    : 'px-5 sm:px-10'
                }`}
              >
                {/* Header Titles */}
                <div>
                  <h1 
                    className="font-serif font-black text-xl sm:text-2xl md:text-3xl tracking-[0.14em] uppercase leading-none"
                    style={{ 
                      color: config.primaryColor || '#0A1823',
                      fontFamily: "'Playfair Display', 'Cinzel', serif" 
                    }}
                  >
                    {config.mainTitle || 'CERTIFICADO'}
                  </h1>

                  <h2 
                    className="font-bold text-[10px] sm:text-xs md:text-sm tracking-[0.24em] uppercase mt-1 sm:mt-1.5 mb-1"
                    style={{ color: config.secondaryColor || '#C8933E' }}
                  >
                    {config.subtitle || 'DE RECONOCIMIENTO'}
                  </h2>

                  <p className="font-serif italic text-slate-500 text-[10px] sm:text-xs">
                    {config.presentedToText || 'Otorgado a'}
                  </p>

                  {/* Student Name */}
                  <div className="my-1 sm:my-1.5">
                    <span 
                      className="text-xl sm:text-2xl md:text-3xl text-slate-900 px-3 border-b border-slate-900 pb-0.5 inline-block leading-tight font-normal"
                      style={{ 
                        fontFamily: config.fontFamily === 'MONTSERRAT' 
                          ? "'Montserrat', sans-serif"
                          : config.fontFamily === 'CINZEL'
                          ? "'Cinzel', serif"
                          : config.fontFamily === 'PLAYFAIR'
                          ? "'Playfair Display', serif"
                          : "'Great Vibes', cursive" 
                      }}
                    >
                      {previewStudentName}
                    </span>
                  </div>
                </div>

                {/* Body Text */}
                <div className="max-w-md mx-auto text-slate-700 text-[9px] sm:text-[11px] leading-relaxed">
                  <p>{config.completionText || 'Por haber completado satisfactoriamente la capacitación'}</p>
                  <p className="mt-0.5">
                    de <strong className="font-bold text-slate-950 underline decoration-slate-950 underline-offset-1">{previewCourseTitle}</strong> {config.modalityText || 'en la modalidad virtual'}
                  </p>
                  <p className="mt-0.5">
                    {config.durationPrefix || 'con duración de'} <strong className="font-bold text-slate-950 underline decoration-slate-950 underline-offset-1">{previewDurationHours} horas</strong>
                  </p>
                  <p className="font-bold text-[10px] sm:text-xs mt-1.5" style={{ color: config.secondaryColor || '#C8933E' }}>
                    {previewIssueDate}
                  </p>
                </div>

                {/* Signatures and Emblem */}
                <div className="grid grid-cols-3 items-end gap-2 pt-1">
                  {/* Left: Capacitador */}
                  <div className="text-center relative">
                    <div className="h-5 sm:h-6 flex items-center justify-center -mb-0.5 px-0.5">
                      <span 
                        className="font-photograph-signature text-lg sm:text-xl md:text-2xl leading-none select-none inline-block transform -rotate-2"
                        style={{ 
                          fontFamily: "'Photograph Signature', 'Herr Von Muellerhoff', 'Allura', 'Alex Brush', 'Sacramento', 'Great Vibes', cursive",
                          color: config.primaryColor || '#0f172a'
                        }}
                      >
                        {formatSignatureName(previewInstructorName)}
                      </span>
                    </div>
                    <div className="w-16 sm:w-28 h-[1px] mx-auto mb-1" style={{ backgroundColor: config.secondaryColor || '#C8933E' }} />
                    <p className="text-[8px] sm:text-[10px] font-black text-slate-950 uppercase tracking-wide underline decoration-slate-950 underline-offset-1">
                      {previewInstructorName}
                    </p>
                    <p className="text-[7.5px] sm:text-[9px] text-slate-500 font-medium">
                      {config.instructorTitleLabel || 'Capacitador'}
                    </p>
                  </div>

                  {/* Center: Institution Emblem */}
                  <div className="flex flex-col items-center justify-center">
                    <div className="w-7 h-7 sm:w-9 sm:h-9 flex items-center justify-center mb-0.5">
                      <img
                        src="/logo_ot.jpg"
                        alt="Logo"
                        className="max-h-full max-w-full object-contain"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <div className="text-center leading-tight">
                      {(() => {
                        const [line1, line2] = splitInstitutionBrandLines(config.institutionName);
                        return (
                          <>
                            <p className="text-[6.5px] sm:text-[8px] font-black tracking-widest uppercase" style={{ color: config.primaryColor }}>
                              {line1}
                            </p>
                            <p className="text-[6px] sm:text-[7.5px] font-black tracking-widest uppercase -mt-0.5" style={{ color: config.secondaryColor }}>
                              {line2}
                            </p>
                          </>
                        );
                      })()}
                    </div>
                  </div>

                  {/* Right: Gerente General */}
                  <div className="text-center relative">
                    <div className="h-5 sm:h-6 flex items-center justify-center -mb-0.5 px-0.5 relative">
                      <span 
                        className="font-photograph-signature text-lg sm:text-xl md:text-2xl leading-none select-none inline-block transform -rotate-1"
                        style={{ 
                          fontFamily: "'Photograph Signature', 'Herr Von Muellerhoff', 'Allura', 'Alex Brush', 'Sacramento', 'Great Vibes', cursive",
                          color: config.primaryColor || '#0f172a'
                        }}
                      >
                        {formatSignatureName(config.directorName || 'HECTOR J. SUAZO')}
                      </span>
                      {config.showSignatureCurve && (
                        <div className="absolute inset-0 flex items-center justify-center opacity-30 pointer-events-none">
                          <svg viewBox="0 0 160 36" className="w-16 sm:w-20 h-4 overflow-visible">
                            <path
                              d="M 12 28 C 25 8 38 4 44 26 C 50 14 62 8 74 24 C 90 2 108 8 116 28 C 124 16 135 12 148 24"
                              fill="none"
                              stroke={config.primaryColor || '#0f172a'}
                              strokeWidth="1.2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </div>
                      )}
                    </div>
                    <div className="w-16 sm:w-28 h-[1px] mx-auto mb-1" style={{ backgroundColor: config.secondaryColor || '#C8933E' }} />
                    <p className="text-[8px] sm:text-[10px] font-black text-slate-950 uppercase tracking-wide">
                      {config.directorName || 'HECTOR J. SUAZO'}
                    </p>
                    <p className="text-[7.5px] sm:text-[9px] text-slate-500 font-medium">
                      {config.directorTitle || 'Gerente General'}
                    </p>
                  </div>
                </div>

                {/* Optional QR Code */}
                {config.showQrCode && (
                  <div className="absolute bottom-2 right-2 p-1 bg-white/90 border border-slate-200 rounded shadow-xs text-[6px] text-slate-500 font-mono flex items-center gap-1">
                    <QrCode className="w-3.5 h-3.5 text-slate-800" />
                    <span>{previewCode}</span>
                  </div>
                )}

              </div>
            </div>

          </div>

          {/* Quick Mock Sample Data Changer */}
          <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between text-xs gap-3">
            <span className="text-slate-500 text-[11px] font-medium">
              Datos simulados de prueba para la previsualización:
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setPreviewStudentName('Valeria Morales');
                  setPreviewCourseTitle('Ciberseguridad y Protección de Datos');
                  setPreviewDurationHours(16);
                }}
                className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[10px] font-bold"
              >
                Muestra 2
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewStudentName('Carlos Mendoza');
                  setPreviewCourseTitle('Liderazgo y Gestión de Equipos de Alto Rendimiento');
                  setPreviewDurationHours(12);
                }}
                className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[10px] font-bold"
              >
                Muestra 1
              </button>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
