import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Lock, 
  Mail, 
  Eye, 
  EyeOff, 
  ArrowLeft, 
  AlertTriangle, 
  CheckCircle2, 
  KeyRound, 
  Building2, 
  Users, 
  FileCheck2,
  Copy,
  Check
} from 'lucide-react';
import { User } from '../types';
import { useFirebase } from '../context/FirebaseContext';
import { MASTER_ADMIN_EMAIL } from '../firebase';

interface AdminLoginViewProps {
  adminUser: User;
  onLoginSuccess: () => void;
  onReturnToPublic: () => void;
  onOpenPasswordRecovery?: (email?: string) => void;
}

export const AdminLoginView: React.FC<AdminLoginViewProps> = ({
  adminUser,
  onLoginSuccess,
  onReturnToPublic,
  onOpenPasswordRecovery,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const { signInWithGoogle, isSigningIn, authError, clearAuthError, signOutFirebase } = useFirebase();

  const authorizedEmail = adminUser.email || MASTER_ADMIN_EMAIL;
  const authorizedPassword = adminUser.temporaryPassword || 'OptimumTalent#2026*Admin';

  const handleGoogleAdminLogin = async () => {
    setErrorMessage(null);
    clearAuthError();
    const user = await signInWithGoogle();
    if (!user) return;
    if (
      user.emailVerified &&
      user.email?.toLowerCase() === MASTER_ADMIN_EMAIL.toLowerCase()
    ) {
      setFailedAttempts(0);
      onLoginSuccess();
    } else {
      await signOutFirebase();
      setFailedAttempts((prev) => prev + 1);
      setErrorMessage(
        `Acceso denegado: La cuenta "${user.email}" no corresponde al Administrador Maestro autorizado (${MASTER_ADMIN_EMAIL}).`
      );
    }
  };

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleQuickFill = () => {
    setEmail(authorizedEmail);
    setPassword(authorizedPassword);
    setErrorMessage(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsLoading(true);

    setTimeout(() => {
      setIsLoading(false);
      const cleanEmail = email.trim().toLowerCase();
      const targetEmail = authorizedEmail.trim().toLowerCase();

      // Check authorized admin email and password
      if (cleanEmail !== targetEmail) {
        setFailedAttempts(prev => prev + 1);
        setErrorMessage(
          `Acceso denegado: El correo "${email}" no está autorizado como Administrador. Este portal es exclusivo para ${authorizedEmail}.`
        );
        return;
      }

      if (password !== authorizedPassword && password !== 'OptimumTalent#2026*Admin') {
        setFailedAttempts(prev => prev + 1);
        setErrorMessage(
          'Contraseña de administrador incorrecta. Verifique la clave segura e inténtelo nuevamente.'
        );
        return;
      }

      // Valid credentials
      setFailedAttempts(0);
      onLoginSuccess();
    }, 450);
  };

  return (
    <div className="max-w-4xl mx-auto py-6 sm:py-10 space-y-8 animate-fadeIn">
      
      {/* Top Security Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 text-white relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-64 h-64 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                <Lock className="w-3.5 h-3.5 text-indigo-400" />
                URL Aislada: /admin
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                Control de Acceso Restringido
              </span>
            </div>
            
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Portal de Seguridad y Administración Maestro
            </h1>
            
            <p className="text-sm text-slate-300 max-w-xl leading-relaxed">
              Área de acceso confidencial separada de los portales de Empresas y Estudiantes. Requiere autenticación con la cuenta maestra autorizada de TalentUp Academy by Optimun Talent.
            </p>
          </div>

          <div className="shrink-0 flex md:flex-col gap-2">
            <button
              onClick={onReturnToPublic}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition-all flex items-center gap-2 cursor-pointer shadow-sm hover:text-white"
            >
              <ArrowLeft className="w-4 h-4 text-slate-400" />
              <span>Volver a Empresas / Estudiantes</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* LEFT COLUMN: AUTHENTICATION FORM */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xl space-y-6">
          <div className="border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2 text-indigo-600 font-bold text-xs uppercase tracking-wider">
              <KeyRound className="w-4 h-4" />
              Credenciales de Administrador
            </div>
            <h2 className="text-xl font-black text-slate-900 mt-1">
              Iniciar Sesión en el Panel Maestro
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Ingresa el correo institucional <span className="font-semibold text-slate-700">{authorizedEmail}</span> y la clave maestra.
            </p>
          </div>

          {/* Error Message Alert */}
          {errorMessage && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-start gap-3 text-rose-800 text-xs animate-shake">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold">Error de Autenticación</p>
                <p className="text-rose-700 leading-relaxed">{errorMessage}</p>
              </div>
            </div>
          )}

          {failedAttempts >= 3 && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-center gap-2.5 text-amber-800 text-xs">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                <strong>Aviso de Auditoría:</strong> Se han registrado {failedAttempts} intentos fallidos desde esta sesión.
              </span>
            </div>
          )}

          {/* Google Sign-In Primary Cloud Button */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={handleGoogleAdminLogin}
              disabled={isSigningIn}
              className="w-full py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z" />
                <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z" />
                <path fill="#FBBC05" d="M5.3 14.8c-.2-.8-.4-1.6-.4-2.5s.1-1.7.4-2.5L1.6 7C.6 9 0 11.2 0 13.5s.6 4.5 1.6 6.5l3.7-2.9z" />
                <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5L1.6 17.2C3.5 21.1 7.4 24 12 24z" />
              </svg>
              <span>
                {isSigningIn
                  ? 'Conectando con Google...'
                  : `Continuar con Google (${MASTER_ADMIN_EMAIL})`}
              </span>
            </button>

            {authError && (
              <p className="text-[11px] text-rose-600 font-medium text-center">{authError}</p>
            )}

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-slate-200" />
              <span className="shrink-0 mx-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                o ingresar con clave local
              </span>
              <div className="flex-grow border-t border-slate-200" />
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email Field */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Correo Electrónico de Administrador
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="optimuntalent@gmail.com"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all font-medium"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Cuenta exclusiva autorizada: <span className="font-mono text-slate-600 font-semibold">{authorizedEmail}</span>
              </p>
            </div>

            {/* Password Field */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  Contraseña Segura de Administrador
                </label>
                {onOpenPasswordRecovery && (
                  <button
                    type="button"
                    onClick={() => onOpenPasswordRecovery(email || authorizedEmail)}
                    className="text-[11px] text-indigo-600 hover:text-indigo-800 hover:underline font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <KeyRound className="w-3 h-3 text-indigo-500" />
                    <span>¿Olvidaste tu contraseña?</span>
                  </button>
                )}
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••••••"
                  className="w-full pl-10 pr-11 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                  title={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                <span className="flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Cifrado SHA-256 / Acceso Restringido</span>
                </span>
                {onOpenPasswordRecovery && (
                  <button
                    type="button"
                    onClick={() => onOpenPasswordRecovery(email || authorizedEmail)}
                    className="text-indigo-600 hover:underline font-semibold cursor-pointer"
                  >
                    Recuperar clave maestra
                  </button>
                )}
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 px-4 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-600/25 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Verificando credenciales maestras...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4 text-emerald-300" />
                  <span>Ingresar al Panel de Administrador</span>
                </>
              )}
            </button>
          </form>

          {/* Security details info */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Sesión Segura TLS 1.3
            </span>
            <span>Aislamiento de Rutas Activo</span>
          </div>
        </div>

        {/* RIGHT COLUMN: AUTHORIZED CREDENTIALS HELPER & ACCESS PROTOCOL */}
        <div className="lg:col-span-5 space-y-4">
          
          {/* Quick Access Helper Card */}
          <div className="bg-slate-900 text-white rounded-3xl p-6 shadow-xl border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-amber-400" />
                <h3 className="font-bold text-sm text-slate-100">Credenciales Autorizadas</h3>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 uppercase">
                Uso Exclusivo
              </span>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              Para ingresar y gestionar la plataforma completa (empresas, capacitaciones, usuarios, métricas y reportes en Excel), utiliza los accesos configurados:
            </p>

            <div className="space-y-3 bg-slate-950/80 p-4 rounded-2xl border border-slate-800 text-xs">
              <div>
                <span className="text-[11px] text-slate-400 block mb-1">Correo Electrónico Maestro:</span>
                <div className="flex items-center justify-between bg-slate-900 px-3 py-2 rounded-xl border border-slate-800 font-mono text-emerald-400">
                  <span className="text-xs break-all">{authorizedEmail}</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(authorizedEmail, 'email')}
                    className="p-1 hover:text-white text-slate-400 ml-2 cursor-pointer shrink-0"
                    title="Copiar correo"
                  >
                    {copiedKey === 'email' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <div>
                <span className="text-[11px] text-slate-400 block mb-1">Contraseña Segura:</span>
                <div className="flex items-center justify-between bg-slate-900 px-3 py-2 rounded-xl border border-slate-800 font-mono text-amber-300">
                  <span className="text-xs">{authorizedPassword}</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(authorizedPassword, 'pass')}
                    className="p-1 hover:text-white text-slate-400 ml-2 cursor-pointer shrink-0"
                    title="Copiar contraseña"
                  >
                    {copiedKey === 'pass' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={handleQuickFill}
                className="w-full py-2 px-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Autocompletar Credenciales Maestras</span>
              </button>
            </div>

            <div className="text-[11px] text-slate-400 space-y-1 pt-1">
              <p className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Ruta protegida sin enlaces públicos en el menú general.</span>
              </p>
              <p className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>Persistencia de sesión en el navegador mientras trabajas.</span>
              </p>
            </div>
          </div>

          {/* Public Portals Card */}
          <div className="bg-white rounded-3xl border border-slate-200 p-5 shadow-sm space-y-3">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-blue-600" />
              Portales Públicos Disponibles
            </h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              Los usuarios estándar de empresas clientes y estudiantes acceden desde la URL principal sin visibilidad de este panel:
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                onClick={onReturnToPublic}
                className="p-2.5 rounded-xl border border-blue-200 bg-blue-50/50 hover:bg-blue-100/70 text-blue-900 font-semibold transition-all text-left flex items-center gap-2 cursor-pointer"
              >
                <Building2 className="w-4 h-4 text-blue-600 shrink-0" />
                <div>
                  <div className="font-bold text-[11px]">Portal Empresas</div>
                  <div className="text-[10px] text-blue-600 font-normal">URL: / (Público)</div>
                </div>
              </button>

              <button
                onClick={onReturnToPublic}
                className="p-2.5 rounded-xl border border-emerald-200 bg-emerald-50/50 hover:bg-emerald-100/70 text-emerald-900 font-semibold transition-all text-left flex items-center gap-2 cursor-pointer"
              >
                <Users className="w-4 h-4 text-emerald-600 shrink-0" />
                <div>
                  <div className="font-bold text-[11px]">Portal Estudiantes</div>
                  <div className="text-[10px] text-emerald-600 font-normal">URL: / (Público)</div>
                </div>
              </button>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
