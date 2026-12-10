import React, { useState, useRef } from 'react';
import { 
  User as UserIcon, 
  Camera, 
  Trash2, 
  Upload, 
  Mail, 
  Building2, 
  Briefcase, 
  Phone, 
  MapPin, 
  CheckCircle2, 
  Shield, 
  Award, 
  FileText, 
  Bell, 
  AlertCircle, 
  Save, 
  RotateCcw,
  Sparkles,
  Lock,
  Tag,
  CalendarClock,
  LogOut,
  KeyRound,
  ShieldCheck,
  MessageCircle
} from 'lucide-react';
import { User, Certificate, Enrollment } from '../types';
import { formatAccessPeriodLabel, formatSpanishDate, getAccessRemainingStatus } from '../utils/dateUtils';
import { MembershipQuotationCard } from './MembershipQuotationCard';

interface StudentProfileViewProps {
  user: User;
  certificates: Certificate[];
  enrollments: Enrollment[];
  onUpdateProfile: (updatedUser: User) => void;
  onGoToCourses: () => void;
  onLogout?: () => void;
  onOpenPasswordRecovery?: (email?: string) => void;
}

// Preset corporate avatars for quick selection
const AVATAR_PRESETS = [
  { label: 'Avatar 1', url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80' },
  { label: 'Avatar 2', url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80' },
  { label: 'Avatar 3', url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80' },
  { label: 'Avatar 4', url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80' },
  { label: 'Avatar 5', url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80' },
];

const AVAILABLE_INTERESTS = [
  'Liderazgo & Gestión de Equipos',
  'Ciberseguridad & Datos',
  'Finanzas & Control de Gestión',
  'Habilidades Blandas & Comunicación',
  'Scrum & Metodologías Ágiles',
  'Inteligencia Artificial Aplicada',
  'Cumplimiento & Normativa ISO',
  'Innovación & Transformación Digital'
];

export const StudentProfileView: React.FC<StudentProfileViewProps> = ({
  user,
  certificates,
  enrollments,
  onUpdateProfile,
  onGoToCourses,
  onLogout,
  onOpenPasswordRecovery,
}) => {
  // Form state initialized from user props
  const [name, setName] = useState(user.name || '');
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl || '');
  const [jobTitle, setJobTitle] = useState(user.jobTitle || 'Colaborador');
  const [department, setDepartment] = useState(user.department || 'Operaciones');
  const [phone, setPhone] = useState(user.phone || '');
  const [location, setLocation] = useState(user.location || '');
  const [employeeId, setEmployeeId] = useState(user.employeeId || '');
  const [bio, setBio] = useState(user.bio || '');
  const [learningInterests, setLearningInterests] = useState<string[]>(
    user.learningInterests || ['Liderazgo & Gestión de Equipos', 'Ciberseguridad & Datos']
  );
  const [notificationPreferences, setNotificationPreferences] = useState({
    emailReminders: user.notificationPreferences?.emailReminders ?? true,
    courseAnnouncements: user.notificationPreferences?.courseAnnouncements ?? true,
    diplomaNotifications: user.notificationPreferences?.diplomaNotifications ?? true,
  });

  const [savedSuccess, setSavedSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Completed courses count
  const completedCoursesCount = enrollments.filter(e => e.progressPercentage === 100).length;

  // Toggle learning interest
  const handleToggleInterest = (interest: string) => {
    setLearningInterests(prev => 
      prev.includes(interest) 
        ? prev.filter(i => i !== interest)
        : [...prev, interest]
    );
  };

  // Handle image upload from computer (Base64 DataURL)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMessage('Por favor selecciona un archivo de imagen válido (JPG, PNG, WebP).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage('La imagen supera el límite máximo de 5MB.');
      return;
    }

    setErrorMessage(null);
    const reader = new FileReader();
    reader.onload = (event) => {
      if (typeof event.target?.result === 'string') {
        setAvatarUrl(event.target.result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Remove photo
  const handleRemovePhoto = () => {
    setAvatarUrl('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Reset form to current user values
  const handleResetForm = () => {
    setName(user.name);
    setAvatarUrl(user.avatarUrl || '');
    setJobTitle(user.jobTitle || 'Colaborador');
    setDepartment(user.department || 'Operaciones');
    setPhone(user.phone || '');
    setLocation(user.location || '');
    setEmployeeId(user.employeeId || '');
    setBio(user.bio || '');
    setLearningInterests(user.learningInterests || []);
    setNotificationPreferences({
      emailReminders: user.notificationPreferences?.emailReminders ?? true,
      courseAnnouncements: user.notificationPreferences?.courseAnnouncements ?? true,
      diplomaNotifications: user.notificationPreferences?.diplomaNotifications ?? true,
    });
    setErrorMessage(null);
  };

  // Save changes
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      setErrorMessage('El nombre del estudiante es obligatorio para la acreditación en diplomas.');
      return;
    }

    const updatedUser: User = {
      ...user,
      name: name.trim(),
      avatarUrl: avatarUrl.trim() || undefined,
      jobTitle: jobTitle.trim(),
      department: department.trim(),
      phone: phone.trim(),
      location: location.trim(),
      employeeId: employeeId.trim(),
      bio: bio.trim(),
      learningInterests,
      notificationPreferences,
    };

    onUpdateProfile(updatedUser);
    setSavedSuccess(true);
    setErrorMessage(null);
    setTimeout(() => setSavedSuccess(false), 3500);
  };

  // Helper for Initials
  const getInitials = (str: string) => {
    return str
      .split(' ')
      .map(part => part[0])
      .filter(Boolean)
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Top Banner Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-1 rounded-md uppercase tracking-wider flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" />
              Gestión de Cuenta Estudiante
            </span>
            <span className="text-xs font-mono font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
              {employeeId || 'ID: EMP-ACTIVO'}
            </span>
            {user.accessDuration && (
              <span className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md flex items-center gap-1.5">
                <CalendarClock className="w-3.5 h-3.5 text-emerald-600" />
                Vigencia: {formatAccessPeriodLabel(user.accessDuration)}
                {user.accessExpiresAt && (
                  <span className="font-normal text-emerald-700">&bull; Hasta: {formatSpanishDate(user.accessExpiresAt)}</span>
                )}
              </span>
            )}
          </div>
          <h1 className="text-2xl font-black text-slate-900 mt-2">
            Editar Perfil de Usuario
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl leading-relaxed">
            Actualiza tu fotografía institucional, tu nombre para la emisión de diplomas oficiales y tus preferencias académicas en TalentUp Academy by Optimun Talent.
          </p>
        </div>

        {/* Quick Academic Summary Chips & Logout */}
        <div className="flex items-center gap-3 shrink-0 flex-wrap">
          <div className="text-center px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-lg font-black text-slate-900">{certificates.length}</p>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Diplomas</p>
          </div>
          <div className="text-center px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-lg font-black text-indigo-600">{completedCoursesCount}</p>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Completados</p>
          </div>
          <a
            href="#cotizar-membresia-whatsapp"
            className="px-3.5 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
            title="Cotizar planes y membresías por WhatsApp"
          >
            <MessageCircle className="w-4 h-4 text-emerald-600" />
            <span>Cotizar Membresía WhatsApp</span>
          </a>
          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="px-3.5 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 active:bg-rose-200 text-rose-700 border border-rose-200 text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
              title="Cerrar sesión de estudiante y desconectar cuenta"
            >
              <LogOut className="w-4 h-4" />
              <span>Cerrar Sesión</span>
            </button>
          )}
        </div>
      </div>

      {/* Success Notification Alert */}
      {savedSuccess && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 p-4 rounded-2xl flex items-center gap-3 text-xs sm:text-sm font-semibold shadow-sm animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <div className="flex-1">
            <p className="font-bold">¡Perfil actualizado correctamente!</p>
            <p className="text-xs text-emerald-700 font-normal mt-0.5">
              Tus cambios se reflejarán de inmediato en la barra superior, en tus cursos y en tus diplomas oficiales.
            </p>
          </div>
        </div>
      )}

      {/* Error Message Alert */}
      {errorMessage && (
        <div className="bg-rose-50 border border-rose-300 text-rose-800 p-4 rounded-2xl flex items-center gap-3 text-xs sm:text-sm font-semibold shadow-sm">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* SECTION 1: PROFILE PICTURE / AVATAR */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Camera className="w-4 h-4 text-indigo-600" />
                Fotografía de Perfil
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Esta imagen se mostrará en tu perfil, foros y actividades virtuales. Puedes subir tu foto o elegir un avatar corporativo.
              </p>
            </div>
            {avatarUrl && (
              <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Foto activa
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            {/* Avatar Preview */}
            <div className="relative group shrink-0">
              <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl ring-4 ring-slate-100 overflow-hidden bg-slate-100 flex items-center justify-center shadow-inner border border-slate-200">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={name || 'Estudiante'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-indigo-500 to-indigo-700 flex flex-col items-center justify-center text-white">
                    <span className="text-3xl font-black tracking-wider">
                      {getInitials(name || 'Estudiante')}
                    </span>
                    <span className="text-[10px] font-semibold opacity-80 mt-1">Sin Foto</span>
                  </div>
                )}
              </div>
            </div>

            {/* Avatar Controls */}
            <div className="flex-1 space-y-3 text-center sm:text-left">
              <div>
                <p className="text-xs font-bold text-slate-800">
                  {avatarUrl ? 'Cambiar o remover tu imagen' : 'Agrega una imagen personal'}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Formatos soportados: JPG, PNG o WebP. Tamaño sugerido: 400x400 px (máx. 5MB).
                </p>
              </div>

              {/* Upload & Remove Buttons */}
              <div className="flex items-center justify-center sm:justify-start gap-2.5 flex-wrap">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png, image/jpeg, image/webp"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="student-avatar-file-input"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Subir Fotografía</span>
                </button>

                {avatarUrl && (
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all"
                    title="Quitar foto y usar avatar con iniciales"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Quitar Fotografía</span>
                  </button>
                )}
              </div>

              {/* Quick Presets Selection */}
              <div className="pt-2">
                <span className="text-[11px] font-semibold text-slate-400 block mb-1.5">
                  O elige un avatar sugerido:
                </span>
                <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                  {AVATAR_PRESETS.map((preset, idx) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => setAvatarUrl(preset.url)}
                      className={`w-9 h-9 rounded-xl overflow-hidden border-2 transition-all hover:scale-105 ${
                        avatarUrl === preset.url
                          ? 'border-indigo-600 ring-2 ring-indigo-500/30'
                          : 'border-slate-200 hover:border-indigo-400 opacity-70 hover:opacity-100'
                      }`}
                      title={`Seleccionar ${preset.label}`}
                    >
                      <img src={preset.url} alt={preset.label} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>

            </div>
          </div>
        </div>

        {/* SECTION 2: GENERAL PERSONAL & CORPORATE DETAILS */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
          <div className="pb-4 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <UserIcon className="w-4 h-4 text-indigo-600" />
              Datos Generales & Acreditación Institucional
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Información requerida para la emisión oficial de diplomas y gestión del plan de capacitación.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Student Full Name */}
            <div>
              <label htmlFor="student-profile-name" className="block text-xs font-bold text-slate-700 mb-1">
                Nombre Completo <span className="text-rose-500">*</span>
              </label>
              <input
                id="student-profile-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="Ej. Carlos Mendoza Silva"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 focus:border-indigo-500 rounded-xl text-xs sm:text-sm text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              <p className="text-[11px] text-amber-600 font-medium mt-1 flex items-center gap-1">
                <Award className="w-3 h-3 shrink-0" />
                Este nombre aparecerá impreso en tus Diplomas y Certificados oficiales en PDF.
              </p>
            </div>

            {/* Institutional Email (Read-Only / Managed by Admin) */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="student-profile-email" className="block text-xs font-bold text-slate-700">
                  Correo Electrónico Institucional
                </label>
                <span className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                  <Lock className="w-3 h-3 text-slate-400" />
                  Alta por Administrador
                </span>
              </div>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="student-profile-email"
                  type="email"
                  value={user.email}
                  disabled
                  className="w-full pl-10 pr-3.5 py-2.5 bg-slate-100 border border-slate-200 text-slate-500 font-mono text-xs rounded-xl cursor-not-allowed select-none"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Por seguridad de auditoría y Single Sign-On, las modificaciones de correo las gestiona el Administrador del LMS.
              </p>
            </div>

            {/* Department / Area */}
            <div>
              <label htmlFor="student-profile-dept" className="block text-xs font-bold text-slate-700 mb-1">
                Departamento o Área Corporativa
              </label>
              <div className="relative">
                <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="student-profile-dept"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 focus:border-indigo-500 rounded-xl text-xs sm:text-sm text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="Finanzas & Control de Gestión">Finanzas & Control de Gestión</option>
                  <option value="Tecnología & Arquitectura Cloud">Tecnología & Arquitectura Cloud</option>
                  <option value="Recursos Humanos & Talento">Recursos Humanos & Talento</option>
                  <option value="Operaciones & Logística">Operaciones & Logística</option>
                  <option value="Ventas Corporativas & B2B">Ventas Corporativas & B2B</option>
                  <option value="Auditoría & Cumplimiento">Auditoría & Cumplimiento</option>
                  <option value="Marketing & Comunicación">Marketing & Comunicación</option>
                </select>
              </div>
            </div>

            {/* Job Title / Role */}
            <div>
              <label htmlFor="student-profile-job" className="block text-xs font-bold text-slate-700 mb-1">
                Cargo / Puesto Actual
              </label>
              <div className="relative">
                <Briefcase className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="student-profile-job"
                  type="text"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="Ej. Analista Senior, Coordinador, Desarrollador..."
                  className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 focus:border-indigo-500 rounded-xl text-xs sm:text-sm text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            {/* Phone / Extension */}
            <div>
              <label htmlFor="student-profile-phone" className="block text-xs font-bold text-slate-700 mb-1">
                Teléfono o Anexo Corporativo
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="student-profile-phone"
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+56 9 1234 5678 o Anexo 402"
                  className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 focus:border-indigo-500 rounded-xl text-xs sm:text-sm text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            {/* Location / Office Branch */}
            <div>
              <label htmlFor="student-profile-location" className="block text-xs font-bold text-slate-700 mb-1">
                Sede o Ciudad de Trabajo
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="student-profile-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Ej. Sede Corporativa Santiago, Remoto..."
                  className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 focus:border-indigo-500 rounded-xl text-xs sm:text-sm text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            {/* Employee ID / RUT */}
            <div>
              <label htmlFor="student-profile-empid" className="block text-xs font-bold text-slate-700 mb-1">
                ID de Colaborador / RUT / DNI
              </label>
              <input
                id="student-profile-empid"
                type="text"
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                placeholder="Ej. EMP-2024-042 o 18.234.567-9"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 focus:border-indigo-500 rounded-xl text-xs sm:text-sm text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Identificador para correlación de legajo en Recursos Humanos.
              </p>
            </div>

            {/* Professional Bio */}
            <div className="md:col-span-2">
              <label htmlFor="student-profile-bio" className="block text-xs font-bold text-slate-700 mb-1">
                Resumen Profesional / Sobre Mí
              </label>
              <textarea
                id="student-profile-bio"
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Escribe una breve reseña de tu trayectoria, funciones actuales o tus metas de crecimiento profesional dentro de la empresa..."
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 focus:border-indigo-500 rounded-xl text-xs sm:text-sm text-slate-900 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>
        </div>

        {/* SECTION 3: LEARNING INTERESTS & SKILLS */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="pb-3 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Tag className="w-4 h-4 text-indigo-600" />
              Temas & Áreas de Interés de Aprendizaje
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Selecciona las competencias que deseas priorizar. Ayuda a tu jefatura y a RRHH a asignarte capacitaciones pertinentes.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            {AVAILABLE_INTERESTS.map((interest) => {
              const isSelected = learningInterests.includes(interest);
              return (
                <button
                  key={interest}
                  type="button"
                  onClick={() => handleToggleInterest(interest)}
                  className={`text-xs px-3 py-1.5 rounded-xl border font-medium transition-all flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-indigo-600 border-indigo-600 text-white font-bold shadow-sm'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-700'
                  }`}
                >
                  {isSelected && <CheckCircle2 className="w-3.5 h-3.5" />}
                  <span>{interest}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* SECTION 4: NOTIFICATION PREFERENCES & DATA PRIVACY COMPLIANCE */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
          <div className="pb-3 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Bell className="w-4 h-4 text-indigo-600" />
              Preferencias de Notificaciones Académicas
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Configura cómo deseas recibir avisos sobre tus cursos y evaluaciones pendientes.
            </p>
          </div>

          <div className="space-y-3">
            <label className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100 hover:bg-slate-100/70 cursor-pointer transition-colors">
              <input
                type="checkbox"
                checked={notificationPreferences.emailReminders}
                onChange={(e) => setNotificationPreferences(p => ({ ...p, emailReminders: e.target.checked }))}
                className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
              />
              <div className="flex-1 text-xs">
                <p className="font-bold text-slate-900">Recordatorios de lecciones y evaluaciones</p>
                <p className="text-slate-500 text-[11px]">Recibir alertas periódicas sobre capacitaciones con fecha de término próxima.</p>
              </div>
            </label>

            <label className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100 hover:bg-slate-100/70 cursor-pointer transition-colors">
              <input
                type="checkbox"
                checked={notificationPreferences.diplomaNotifications}
                onChange={(e) => setNotificationPreferences(p => ({ ...p, diplomaNotifications: e.target.checked }))}
                className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
              />
              <div className="flex-1 text-xs">
                <p className="font-bold text-slate-900">Notificación al emitir un nuevo Diploma Oficial PDF</p>
                <p className="text-slate-500 text-[11px]">Aviso con enlace de descarga inmediata en cuanto apruebes la evaluación (≥80 pts).</p>
              </div>
            </label>

            <label className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100 hover:bg-slate-100/70 cursor-pointer transition-colors">
              <input
                type="checkbox"
                checked={notificationPreferences.courseAnnouncements}
                onChange={(e) => setNotificationPreferences(p => ({ ...p, courseAnnouncements: e.target.checked }))}
                className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
              />
              <div className="flex-1 text-xs">
                <p className="font-bold text-slate-900">Nuevos cursos publicados en el catálogo</p>
                <p className="text-slate-500 text-[11px]">Informarte cuando el Administrador agregue nuevos programas a tu área.</p>
              </div>
            </label>
          </div>

          {/* Privacy Note */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3 text-xs text-slate-600">
            <Shield className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <strong className="text-slate-800">Protección de Datos & Políticas de Privacidad LMS:</strong> Los datos personales y académicos recopilados en TalentUp Academy by Optimun Talent se utilizan exclusivamente para el seguimiento de capacitaciones laborales, expedición de acreditaciones y reportes internos de cumplimiento. No se comparten con terceras partes externas.
            </div>
          </div>
        </div>

        {/* SECTION 4.5: COTIZACIÓN DE PRECIOS DE MEMBRESÍAS POR WHATSAPP */}
        <div id="cotizar-membresia-whatsapp" className="scroll-mt-6">
          <MembershipQuotationCard type="STUDENT" studentUser={user} />
        </div>

        {/* SECTION 5: ACCOUNT SECURITY & SESSION LOGOUT */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <LogOut className="w-4 h-4 text-rose-600" />
                Seguridad & Control de Sesión
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Gestiona tu sesión activa o desconéctate para proteger tu cuenta de estudiante.
              </p>
            </div>
            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              Sesión Activa
            </span>
          </div>

          {/* Password Recovery & Security Card */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-indigo-600" />
                <p className="text-xs font-bold text-slate-900">
                  Contraseña de Acceso al Portal
                </p>
                <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-full border border-emerald-300">
                  Activa & Protegida
                </span>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Si olvidaste o deseas renovar tu clave de acceso a las capacitaciones, puedes solicitar la recuperación inmediata con validación por código.
              </p>
            </div>

            {onOpenPasswordRecovery && (
              <button
                type="button"
                onClick={() => onOpenPasswordRecovery(user.email)}
                className="px-4 py-2.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-xs transition-all shrink-0 cursor-pointer"
                title="Recuperar o cambiar contraseña"
              >
                <KeyRound className="w-4 h-4 text-indigo-600" />
                <span>Recuperar / Cambiar Contraseña</span>
              </button>
            )}
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-bold text-slate-900">
                Conectado como: <span className="text-indigo-600 font-mono font-semibold">{user.email}</span> ({user.name})
              </p>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Al desconectarte se cerrará la sesión en este navegador y volverás a la pantalla de autenticación con correo y contraseña.
              </p>
            </div>

            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="px-4 py-2.5 bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-all shrink-0 cursor-pointer"
                title="Cerrar sesión de estudiante"
              >
                <LogOut className="w-4 h-4" />
                <span>Desconectar / Log Out</span>
              </button>
            )}
          </div>
        </div>

        {/* BOTTOM ACTION BAR */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3 sticky bottom-4 z-20">
          <div className="flex items-center gap-2 order-2 sm:order-1 flex-wrap">
            <button
              type="button"
              onClick={onGoToCourses}
              className="text-xs text-slate-500 hover:text-slate-800 font-semibold px-3 py-2 transition-colors cursor-pointer"
            >
              &larr; Volver a Mis Capacitaciones
            </button>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                title="Cerrar sesión"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Log Out</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto order-1 sm:order-2">
            <button
              type="button"
              onClick={handleResetForm}
              className="flex-1 sm:flex-initial px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Descartar Cambios</span>
            </button>
            <button
              type="submit"
              className="flex-1 sm:flex-initial px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-md transition-all"
            >
              <Save className="w-4 h-4" />
              <span>Guardar Perfil</span>
            </button>
          </div>
        </div>

      </form>
    </div>
  );
};
