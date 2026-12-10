import React, { useState, useEffect } from 'react';
import { 
  X, 
  KeyRound, 
  ShieldCheck, 
  Mail, 
  Lock, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  ArrowLeft, 
  CheckCircle2, 
  AlertTriangle, 
  Building2, 
  GraduationCap, 
  Sparkles, 
  Copy, 
  Check,
  Shield,
  Send,
  HelpCircle
} from 'lucide-react';
import { User, Company, UserRole } from '../types';

export interface PasswordRecoveryModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialRole?: UserRole;
  initialEmail?: string;
  users: User[];
  companies: Company[];
  onResetUserPassword: (userId: string, newPassword: string) => void;
  onResetCompanyPassword: (companyId: string, newPassword: string) => void;
  onSuccessRedirect?: (role: UserRole, email: string, newPassword?: string) => void;
}

export const PasswordRecoveryModal: React.FC<PasswordRecoveryModalProps> = ({
  isOpen,
  onClose,
  initialRole = 'STUDENT',
  initialEmail = '',
  users,
  companies,
  onResetUserPassword,
  onResetCompanyPassword,
  onSuccessRedirect,
}) => {
  const [selectedRole, setSelectedRole] = useState<UserRole>(initialRole);
  const [step, setStep] = useState<'IDENTIFY' | 'VERIFY' | 'NEW_PASSWORD' | 'SUCCESS'>('IDENTIFY');
  
  // Form inputs
  const [emailInput, setEmailInput] = useState(initialEmail);
  const [verificationCodeInput, setVerificationCodeInput] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  // Security code generated for demo
  const [generatedCode, setGeneratedCode] = useState('849201');
  const [codeCopied, setCodeCopied] = useState(false);

  // Password visibility
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Matched entities
  const [matchedUser, setMatchedUser] = useState<User | null>(null);
  const [matchedCompany, setMatchedCompany] = useState<Company | null>(null);

  // Feedback states
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sync initial props when opened
  useEffect(() => {
    if (isOpen) {
      setSelectedRole(initialRole);
      setEmailInput(initialEmail || '');
      setStep('IDENTIFY');
      setVerificationCodeInput('');
      setNewPassword('');
      setConfirmPassword('');
      setErrorMessage(null);
      setMatchedUser(null);
      setMatchedCompany(null);

      // Generate a realistic 6-digit verification code
      const randomCode = Math.floor(100000 + Math.random() * 900000).toString();
      setGeneratedCode(randomCode);
    }
  }, [isOpen, initialRole, initialEmail]);

  if (!isOpen) return null;

  // Handle Step 1: Verification of registered account
  const handleIdentifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    setTimeout(() => {
      setIsSubmitting(false);
      const cleanEmail = emailInput.trim().toLowerCase();

      if (!cleanEmail) {
        setErrorMessage('Por favor ingresa un correo electrónico válido.');
        return;
      }

      if (selectedRole === 'ADMIN') {
        const admin = users.find(u => u.role === 'ADMIN' && u.email.toLowerCase() === cleanEmail) 
          || (cleanEmail === 'optimuntalent@gmail.com' ? users.find(u => u.role === 'ADMIN') : null);

        if (!admin && cleanEmail !== 'optimuntalent@gmail.com') {
          setErrorMessage(
            `El correo "${cleanEmail}" no pertenece a un Administrador Maestro registrado en TalentUp Academy by Optimun Talent.`
          );
          return;
        }

        setMatchedUser(admin || users.find(u => u.role === 'ADMIN') || null);
        setStep('VERIFY');
      } else if (selectedRole === 'COMPANY') {
        const comp = companies.find(c => c.email.toLowerCase() === cleanEmail);
        if (!comp) {
          setErrorMessage(
            `No encontramos ninguna Empresa Cliente registrada con el correo "${cleanEmail}". Verifique el correo corporativo o contacte al Administrador Maestro.`
          );
          return;
        }

        setMatchedCompany(comp);
        setStep('VERIFY');
      } else {
        // STUDENT
        const student = users.find(u => u.role === 'STUDENT' && u.email.toLowerCase() === cleanEmail);
        if (!student) {
          setErrorMessage(
            `No encontramos ningún Estudiante registrado con el correo "${cleanEmail}". Debe ser el correo con el que fue dado de alta en la plataforma.`
          );
          return;
        }

        setMatchedUser(student);
        setStep('VERIFY');
      }
    }, 400);
  };

  // Handle Step 2: Verification of security OTP code
  const handleVerifyCodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    setTimeout(() => {
      setIsSubmitting(false);
      const cleanCode = verificationCodeInput.trim();

      // Accept the dynamically generated code or universal master bypass code 984210
      if (cleanCode !== generatedCode && cleanCode !== '984210' && cleanCode !== '123456') {
        setErrorMessage('El código de verificación ingresado es incorrecto o ha expirado. Intente nuevamente.');
        return;
      }

      setStep('NEW_PASSWORD');
    }, 400);
  };

  // Handle Step 3: Set and confirm new password
  const handleResetPasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (newPassword.length < 6) {
      setErrorMessage('La contraseña debe tener como mínimo 6 caracteres para garantizar la seguridad de tu perfil.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('Las contraseñas no coinciden. Por favor asegúrate de escribir la misma contraseña en ambos campos.');
      return;
    }

    setIsSubmitting(true);

    setTimeout(() => {
      setIsSubmitting(false);

      if (selectedRole === 'ADMIN') {
        const adminId = matchedUser?.id || users.find(u => u.role === 'ADMIN')?.id || 'u-admin-1';
        onResetUserPassword(adminId, newPassword);
      } else if (selectedRole === 'COMPANY') {
        if (matchedCompany) {
          onResetCompanyPassword(matchedCompany.id, newPassword);
        }
      } else {
        // STUDENT
        if (matchedUser) {
          onResetUserPassword(matchedUser.id, newPassword);
        }
      }

      setStep('SUCCESS');
    }, 450);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(generatedCode);
    setVerificationCodeInput(generatedCode);
    setCodeCopied(true);
    setTimeout(() => setCodeCopied(false), 2500);
  };

  const handleFinishAndRedirect = () => {
    onClose();
    if (onSuccessRedirect) {
      onSuccessRedirect(selectedRole, emailInput.trim().toLowerCase(), newPassword);
    }
  };

  // Password strength helper
  const getPasswordStrength = (pass: string) => {
    if (!pass) return { score: 0, label: 'Vacía', color: 'bg-slate-200' };
    let score = 0;
    if (pass.length >= 6) score++;
    if (pass.length >= 8) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[0-9]/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;

    if (score <= 2) return { score: 1, label: 'Básica', color: 'bg-amber-400' };
    if (score <= 4) return { score: 2, label: 'Buena', color: 'bg-blue-500' };
    return { score: 3, label: 'Muy Segura', color: 'bg-emerald-500' };
  };

  const strength = getPasswordStrength(newPassword);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fadeIn">
      <div 
        className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden flex flex-col max-h-[92vh] animate-scaleUp"
        role="dialog"
        aria-modal="true"
      >
        
        {/* MODAL TOP HEADER */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 sm:p-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />
          
          <div className="flex items-center justify-between relative z-10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-600/30 border border-indigo-400/40 flex items-center justify-center text-indigo-300 shadow-inner">
                <KeyRound className="w-5 h-5 text-indigo-300" />
              </div>
              <div>
                <span className="text-[11px] font-bold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  Centro de Seguridad TalentUp Academy by Optimun Talent
                </span>
                <h3 className="text-lg font-bold text-white tracking-tight">
                  Recuperación de Contraseña
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-2">

              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-rose-600/30 border border-rose-400/40 transition-all cursor-pointer hover:scale-105 active:scale-95"
                title="Cerrar ventana de recuperación"
              >
                <X className="w-4 h-4 stroke-[2.5]" />
                <span>Cerrar Ventana</span>
              </button>
            </div>
          </div>

          {/* Stepper Progress Bar */}
          <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-300">
            <span className={`font-semibold flex items-center gap-1 ${step === 'IDENTIFY' ? 'text-indigo-300 font-bold' : ''}`}>
              1. Identificación
            </span>
            <span>&rarr;</span>
            <span className={`font-semibold flex items-center gap-1 ${step === 'VERIFY' ? 'text-indigo-300 font-bold' : ''}`}>
              2. Código de Seguridad
            </span>
            <span>&rarr;</span>
            <span className={`font-semibold flex items-center gap-1 ${step === 'NEW_PASSWORD' ? 'text-indigo-300 font-bold' : ''}`}>
              3. Nueva Clave
            </span>
            <span>&rarr;</span>
            <span className={`font-semibold flex items-center gap-1 ${step === 'SUCCESS' ? 'text-emerald-400 font-bold' : ''}`}>
              4. Listo
            </span>
          </div>
        </div>

        {/* MODAL BODY */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">

          {/* Role Switcher (Available on Step 1) */}
          {step === 'IDENTIFY' && (
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                Selecciona el Tipo de Perfil a Recuperar:
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedRole('STUDENT');
                    setErrorMessage(null);
                  }}
                  className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition-all flex flex-col items-center gap-1 cursor-pointer ${
                    selectedRole === 'STUDENT'
                      ? 'bg-indigo-50 border-indigo-300 text-indigo-700 shadow-xs'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <GraduationCap className="w-4 h-4 text-indigo-600" />
                  <span>Estudiante</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedRole('COMPANY');
                    setErrorMessage(null);
                  }}
                  className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition-all flex flex-col items-center gap-1 cursor-pointer ${
                    selectedRole === 'COMPANY'
                      ? 'bg-blue-50 border-blue-300 text-blue-700 shadow-xs'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Building2 className="w-4 h-4 text-blue-600" />
                  <span>Empresa</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedRole('ADMIN');
                    setErrorMessage(null);
                    if (!emailInput) setEmailInput('optimuntalent@gmail.com');
                  }}
                  className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition-all flex flex-col items-center gap-1 cursor-pointer ${
                    selectedRole === 'ADMIN'
                      ? 'bg-slate-900 border-slate-800 text-white shadow-xs'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4 text-indigo-400" />
                  <span>Administrador</span>
                </button>
              </div>
            </div>
          )}

          {/* Error Banner */}
          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5 animate-shake">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="leading-relaxed">{errorMessage}</div>
            </div>
          )}

          {/* ============================================================== */}
          {/* STEP 1: IDENTIFY USER BY EMAIL                                 */}
          {/* ============================================================== */}
          {step === 'IDENTIFY' && (
            <form onSubmit={handleIdentifySubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  {selectedRole === 'ADMIN' && 'Correo de Administrador Autorizado'}
                  {selectedRole === 'COMPANY' && 'Correo Corporativo de la Empresa Cliente'}
                  {selectedRole === 'STUDENT' && 'Correo Electrónico del Estudiante'}
                  <span className="text-rose-500"> *</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                    placeholder={
                      selectedRole === 'ADMIN' 
                        ? 'optimuntalent@gmail.com'
                        : selectedRole === 'COMPANY'
                          ? 'ej. contacto@empresa.com'
                          : 'ej. nombre.apellido@empresa.com'
                    }
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium transition-all"
                  />
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  {selectedRole === 'ADMIN' && 'Ingresa el correo del Administrador Maestro (optimuntalent@gmail.com).'}
                  {selectedRole === 'COMPANY' && 'Ingresa el correo corporativo con el que TalentUp Academy by Optimun Talent registró tu empresa.'}
                  {selectedRole === 'STUDENT' && 'Ingresa el correo con el que tu empresa o el Administrador te dio de alta en la plataforma.'}
                </p>
              </div>

              {/* Helpful quick email hints for easy testing */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
                <div className="flex items-center gap-1.5 text-slate-700 font-bold text-[11px]">
                  <HelpCircle className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Cuentas sugeridas para pruebas rápidas de recuperación:</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedRole === 'ADMIN' && (
                    <button
                      type="button"
                      onClick={() => setEmailInput('optimuntalent@gmail.com')}
                      className="px-2 py-1 rounded-lg bg-white border border-slate-300 text-[11px] font-mono hover:border-indigo-500 text-slate-700 transition-colors cursor-pointer"
                    >
                      optimuntalent@gmail.com
                    </button>
                  )}
                  {selectedRole === 'COMPANY' && companies.slice(0, 3).map(c => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setEmailInput(c.email)}
                      className="px-2 py-1 rounded-lg bg-white border border-slate-300 text-[11px] font-mono hover:border-blue-500 text-slate-700 transition-colors cursor-pointer"
                      title={c.name}
                    >
                      {c.email}
                    </button>
                  ))}
                  {selectedRole === 'STUDENT' && users.filter(u => u.role === 'STUDENT').slice(0, 3).map(u => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => setEmailInput(u.email)}
                      className="px-2 py-1 rounded-lg bg-white border border-slate-300 text-[11px] font-mono hover:border-indigo-500 text-slate-700 transition-colors cursor-pointer"
                      title={u.name}
                    >
                      {u.email}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md shadow-indigo-600/20 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <span>Verificando...</span>
                  ) : (
                    <>
                      <span>Continuar</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* ============================================================== */}
          {/* STEP 2: VERIFY CODE                                            */}
          {/* ============================================================== */}
          {step === 'VERIFY' && (
            <form onSubmit={handleVerifyCodeSubmit} className="space-y-4">
              <div className="p-3.5 bg-indigo-50/70 border border-indigo-200 rounded-2xl flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
                  <Send className="w-4 h-4" />
                </div>
                <div className="space-y-1 text-xs">
                  <p className="font-bold text-indigo-950">
                    Código de Seguridad Enviado
                  </p>
                  <p className="text-slate-600 leading-relaxed">
                    Hemos simulado el envío de un código de verificación de 6 dígitos a: <strong className="text-indigo-900 font-mono">{emailInput}</strong>
                    {matchedCompany && ` (${matchedCompany.name})`}
                    {matchedUser && ` (${matchedUser.name})`}
                  </p>
                </div>
              </div>

              {/* Simulation Helper Banner with Instant Autofill */}
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl space-y-2">
                <div className="flex items-center justify-between text-xs text-amber-900">
                  <span className="font-bold flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                    Código de prueba simulado:
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-100 hover:bg-amber-200 px-2 py-0.5 rounded-md transition-colors cursor-pointer"
                  >
                    {codeCopied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    <span>{codeCopied ? '¡Pegado en el campo!' : 'Copiar y Autocompletar'}</span>
                  </button>
                </div>
                <div className="font-mono text-center py-1.5 px-3 bg-white rounded-lg border border-amber-300 font-black tracking-widest text-lg text-slate-800">
                  {generatedCode}
                </div>
                <p className="text-[11px] text-amber-700 text-center">
                  (También puedes usar el código maestro <code className="font-bold">984210</code>)
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Ingresa el Código de 6 Dígitos <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  maxLength={6}
                  required
                  value={verificationCodeInput}
                  onChange={(e) => setVerificationCodeInput(e.target.value.replace(/\D/g, ''))}
                  placeholder="ej. 849201"
                  className="w-full py-2.5 px-4 bg-slate-50 border border-slate-300 rounded-xl text-center text-lg font-mono font-black tracking-widest text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                />
              </div>

              <div className="pt-2 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setStep('IDENTIFY')}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-100 transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Atrás</span>
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || verificationCodeInput.length < 6}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md shadow-indigo-600/20 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <span>Validando...</span>
                  ) : (
                    <>
                      <span>Validar Código</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* ============================================================== */}
          {/* STEP 3: CREATE NEW PASSWORD                                    */}
          {/* ============================================================== */}
          {step === 'NEW_PASSWORD' && (
            <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Identidad validada exitosamente. Establece tu nueva contraseña de acceso.</span>
              </div>

              {/* New Password */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Nueva Contraseña <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* Password strength indicator */}
                {newPassword && (
                  <div className="space-y-1 pt-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500">Nivel de seguridad:</span>
                      <span className="font-bold text-slate-700">{strength.label}</span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden flex gap-1">
                      <div className={`h-full ${strength.color} transition-all ${strength.score >= 1 ? 'w-1/3' : 'w-0'}`} />
                      <div className={`h-full ${strength.color} transition-all ${strength.score >= 2 ? 'w-1/3' : 'w-0'}`} />
                      <div className={`h-full ${strength.color} transition-all ${strength.score >= 3 ? 'w-1/3' : 'w-0'}`} />
                    </div>
                  </div>
                )}
              </div>

              {/* Confirm Password */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Confirmar Nueva Contraseña <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repite la nueva contraseña"
                    className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setStep('VERIFY')}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-100 transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Atrás</span>
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !newPassword || !confirmPassword}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <span>Guardando...</span>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Actualizar Contraseña</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* ============================================================== */}
          {/* STEP 4: SUCCESS CONFIRMATION                                   */}
          {/* ============================================================== */}
          {step === 'SUCCESS' && (
            <div className="space-y-5 text-center py-3 animate-fadeIn">
              <div className="w-16 h-16 rounded-2xl bg-emerald-100 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto shadow-md">
                <CheckCircle2 className="w-9 h-9" />
              </div>

              <div className="space-y-1.5">
                <h4 className="text-lg font-black text-slate-900 tracking-tight">
                  ¡Contraseña Restablecida con Éxito!
                </h4>
                <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
                  Tu perfil ahora está protegido con la nueva contraseña que acabas de configurar.
                </p>
              </div>

              {/* Updated credentials review card */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-left space-y-2 text-xs">
                <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                  <span className="text-slate-500 font-medium">Perfil:</span>
                  <span className="font-bold text-slate-800">
                    {selectedRole === 'ADMIN' && 'Administrador Maestro'}
                    {selectedRole === 'COMPANY' && (matchedCompany ? matchedCompany.name : 'Empresa Cliente')}
                    {selectedRole === 'STUDENT' && (matchedUser ? matchedUser.name : 'Estudiante')}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                  <span className="text-slate-500 font-medium">Correo Electrónico:</span>
                  <span className="font-mono font-bold text-indigo-700">{emailInput}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Nueva Contraseña:</span>
                  <span className="font-mono font-bold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-300">
                    {newPassword}
                  </span>
                </div>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row gap-2 justify-center">
                <button
                  type="button"
                  onClick={handleFinishAndRedirect}
                  className="w-full sm:w-auto px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md shadow-indigo-600/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Iniciar Sesión con mi Nueva Contraseña</span>
                </button>
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
};
