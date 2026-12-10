import React, { useState } from 'react';
import { 
  Building2, 
  Mail, 
  Lock, 
  ShieldAlert, 
  CheckCircle2, 
  ArrowRight, 
  Sparkles, 
  KeyRound, 
  Eye, 
  EyeOff, 
  CalendarClock, 
  Copy, 
  Info, 
  Users, 
  BookOpen, 
  FileQuestion,
  ShieldCheck
} from 'lucide-react';
import { Company } from '../types';
import { formatSpanishDate } from '../utils/dateUtils';

interface CompanyLoginViewProps {
  companies: Company[];
  onLoginSuccess: (company: Company) => void;
  onSwitchToAdmin?: () => void;
  onSwitchToStudent: () => void;
  onOpenPasswordRecovery?: (email?: string) => void;
}

export const CompanyLoginView: React.FC<CompanyLoginViewProps> = ({
  companies,
  onLoginSuccess,
  onSwitchToAdmin,
  onSwitchToStudent,
  onOpenPasswordRecovery,
}) => {
  const [emailInput, setEmailInput] = useState<string>('');
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeCompanies = companies.filter(c => c.status === 'ACTIVE');

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanEmail = emailInput.trim().toLowerCase();
    const cleanPassword = passwordInput.trim();

    if (!cleanEmail) {
      setErrorMessage('Por favor, ingresa el correo corporativo de la empresa.');
      return;
    }

    if (!cleanPassword) {
      setErrorMessage('Por favor, ingresa la contraseña generada por el Usuario Maestro al dar de alta la empresa.');
      return;
    }

    const foundCompany = companies.find(c => c.email.trim().toLowerCase() === cleanEmail);

    if (!foundCompany) {
      setErrorMessage(
        `La empresa con correo "${cleanEmail}" no está dada de alta. Contacta a la Dirección de TalentUp Academy by Optimun Talent para registrar tu cuenta corporativa.`
      );
      return;
    }

    if (foundCompany.status === 'INACTIVE') {
      setErrorMessage(
        `La cuenta de la empresa "${foundCompany.name}" se encuentra temporalmente inactiva. Contacta al Administrador Maestro para renovar el convenio.`
      );
      return;
    }

    if (foundCompany.accessExpiresAt) {
      const now = new Date();
      const expiresAt = new Date(foundCompany.accessExpiresAt);
      if (now > expiresAt) {
        setErrorMessage(
          `El contrato corporativo de la empresa venció el ${formatSpanishDate(foundCompany.accessExpiresAt)}. Contacta a tu ejecutivo de TalentUp Academy by Optimun Talent.`
        );
        return;
      }
    }

    const expectedPassword = (foundCompany.temporaryPassword || '').trim();
    if (cleanPassword !== expectedPassword) {
      setErrorMessage(
        'Contraseña corporativa incorrecta. Ingresa exactamente la clave que el Usuario Maestro asignó al dar de alta tu empresa.'
      );
      return;
    }

    onLoginSuccess(foundCompany);
  };

  const handleFillCredentials = (company: Company) => {
    setEmailInput(company.email);
    setPasswordInput(company.temporaryPassword || '');
    setErrorMessage(null);
    setCopiedId(company.id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  return (
    <div className="max-w-4xl mx-auto py-4 sm:py-8 space-y-8 animate-fadeIn">
      {/* Header Banner */}
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-xs font-bold shadow-xs">
          <Building2 className="w-3.5 h-3.5 text-blue-600" />
          <span>Portal Corporativo B2B &bull; TalentUp Academy by Optimun Talent</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          Ingreso para Empresas Clientes
        </h1>
        <p className="text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
          Accede al panel corporativo donde podrás dar de alta a tus colaboradores, asignarles capacitaciones oficiales y solicitar al Usuario Maestro cursos a medida para tu equipo.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN: COMPANY LOGIN FORM */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-600/20">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-base text-slate-900">Autenticación de Empresa</h2>
              <p className="text-xs text-slate-500">Credenciales generadas por el Administrador Maestro</p>
            </div>
          </div>

          {errorMessage && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-3 animate-shake">
              <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold text-rose-900">Acceso No Autorizado</p>
                <p className="leading-relaxed">{errorMessage}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                Correo Corporativo de la Empresa <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="ej. contacto@finanzasandinas.com"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium transition-all"
                  required
                />
              </div>
              <p className="text-[11px] text-slate-500">
                Registrado por TalentUp Academy by Optimun Talent al habilitar el convenio empresarial.
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-700">
                  Contraseña de Empresa <span className="text-rose-500">*</span>
                </label>
                {onOpenPasswordRecovery && (
                  <button
                    type="button"
                    onClick={() => onOpenPasswordRecovery(emailInput)}
                    className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 hover:underline flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <KeyRound className="w-3 h-3 text-blue-500" />
                    <span>¿Olvidaste tu contraseña?</span>
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Clave de empresa entregada o restablecida"
                  className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium font-mono transition-all"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                  title={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500">
                <span className="flex items-center gap-1">
                  <KeyRound className="w-3 h-3 text-amber-500" />
                  <span>Clave corporativa asignada o recuperada</span>
                </span>
                {onOpenPasswordRecovery && (
                  <button
                    type="button"
                    onClick={() => onOpenPasswordRecovery(emailInput)}
                    className="text-blue-600 hover:underline font-semibold cursor-pointer"
                  >
                    Recuperar clave
                  </button>
                )}
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-md shadow-blue-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Building2 className="w-4 h-4" />
              <span>Ingresar al Portal Empresa</span>
            </button>
          </form>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-slate-600 text-xs flex items-start gap-2.5">
            <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <p className="text-[11px] leading-relaxed">
              <strong>Capacidades de la Empresa:</strong> Podrás crear y dar acceso a tus colaboradores, asignarles los cursos contratados, monitorear sus diplomas y solicitar cursos a medida al Usuario Maestro.
            </p>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs flex-wrap gap-2">
            <button
              type="button"
              onClick={onSwitchToStudent}
              className="text-slate-600 hover:text-indigo-600 font-semibold transition-colors flex items-center gap-1 cursor-pointer"
            >
              <span>&larr; ¿Eres Colaborador / Estudiante? Ingresar al Portal de Capacitaciones</span>
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN: REGISTERED COMPANIES & QUICK TEST CREDENTIALS */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-md border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-blue-400" />
                <h3 className="font-bold text-sm text-slate-100">Empresas Dadas de Alta</h3>
              </div>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-blue-400 border border-slate-700">
                {companies.length} Empresas
              </span>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              El <strong className="text-slate-200">Usuario Maestro</strong> registra a las empresas clientes. Haz clic para cargar las credenciales y probar el portal:
            </p>

            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {companies.map((comp) => {
                const isActive = comp.status === 'ACTIVE';
                const isSelected = copiedId === comp.id;

                return (
                  <div
                    key={comp.id}
                    className={`p-3.5 rounded-xl border transition-all text-xs flex flex-col gap-2.5 ${
                      isSelected
                        ? 'bg-blue-950/60 border-blue-500 ring-2 ring-blue-500/30'
                        : isActive
                        ? 'bg-slate-800/80 border-slate-700 hover:border-slate-600'
                        : 'bg-rose-950/20 border-rose-900/50 opacity-70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={comp.logoUrl || 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=150'}
                          alt={comp.name}
                          className="w-8 h-8 rounded-xl object-cover shrink-0 ring-1 ring-slate-600"
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-slate-200 truncate">{comp.name}</p>
                          <p className="text-[11px] text-slate-400 truncate">{comp.contactName}</p>
                        </div>
                      </div>

                      {comp.isDemo ? (
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full shrink-0 bg-amber-400 text-slate-950 flex items-center gap-1 shadow-xs">
                          <Sparkles className="w-2.5 h-2.5 fill-slate-950" />
                          DEMO (4 Días)
                        </span>
                      ) : (
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                          isActive ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' : 'bg-rose-950 text-rose-400 border border-rose-800'
                        }`}>
                          {isActive ? 'Activo' : 'Inactivo'}
                        </span>
                      )}
                    </div>

                    <div className="bg-slate-950/70 p-2.5 rounded-lg border border-slate-700/60 space-y-1.5 font-mono text-[11px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-400 font-sans text-[10px]">Correo:</span>
                        <span className="text-blue-300 font-semibold truncate">{comp.email}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800">
                        <span className="text-slate-400 font-sans text-[10px]">Clave generada:</span>
                        <code className="text-amber-300 font-bold bg-amber-950/40 px-1.5 py-0.5 rounded border border-amber-900/50">
                          {comp.temporaryPassword || 'Sin clave'}
                        </code>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span className="flex items-center gap-1">
                        <Users className="w-3 h-3 text-slate-500" />
                        Cupo: {comp.maxCollaborators} colaboradores
                      </span>
                      <span className="flex items-center gap-1">
                        <BookOpen className="w-3 h-3 text-slate-500" />
                        {comp.isDemo ? (
                          <span className="text-amber-300 font-semibold">{comp.assignedCourseIds.length} / 3 cursos demo</span>
                        ) : (
                          <span>{comp.assignedCourseIds.length} capacitaciones</span>
                        )}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleFillCredentials(comp)}
                      className={`w-full py-1.5 px-3 rounded-lg text-[11px] font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                        isSelected
                          ? 'bg-emerald-600 text-white'
                          : 'bg-blue-600 hover:bg-blue-500 text-white shadow-xs'
                      }`}
                      title="Carga este correo y contraseña para iniciar sesión como empresa"
                    >
                      {isSelected ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>¡Credenciales cargadas al formulario!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Cargar credenciales al formulario</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
              <span>Directorio Corporativo</span>
              <span className="text-slate-400 font-medium">Acceso para empresas registradas</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
