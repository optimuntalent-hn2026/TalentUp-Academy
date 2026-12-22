import React, { useState } from 'react';
import { 
  LogIn, 
  Mail, 
  Lock, 
  ShieldAlert, 
  UserCheck, 
  Sparkles, 
  KeyRound, 
  Eye, 
  EyeOff,
  CalendarClock,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Copy,
  Info
} from 'lucide-react';
import { User } from '../types';
import { formatAccessPeriodLabel, formatSpanishDate } from '../utils/dateUtils';
import { useFirebase } from '../context/FirebaseContext';
import { fetchExistingStudentProfile } from '../services/firestoreLmsService';
interface StudentLoginViewProps {
  users: User[];
  onLoginSuccess: (user: User) => void;
  onGoogleLogin?: () => Promise<void>;
  onSwitchToAdmin?: () => void;
  onSwitchToCompany?: () => void;
  onOpenPasswordRecovery?: (email?: string) => void;
}

export const StudentLoginView: React.FC<StudentLoginViewProps> = ({
  users,
  onLoginSuccess,
  onGoogleLogin,
  onSwitchToAdmin,
  onSwitchToCompany,
  onOpenPasswordRecovery,
}) => {
  const {
  isSigningIn,
  authError,
  signInWithEmail,
  signOutFirebase
} = useFirebase();
  const [emailInput, setEmailInput] = useState<string>('');
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Filter students given alta by the admin
  const registeredStudents = users.filter(u => u.role === 'STUDENT');

  const handleLoginSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  setErrorMessage(null);

  const cleanEmail = emailInput.trim().toLowerCase();
  const cleanPassword = passwordInput;

  // 1. Validar campos obligatorios
  if (!cleanEmail) {
    setErrorMessage(
      'Por favor, ingresa tu correo electrónico.'
    );
    return;
  }

  if (!cleanPassword) {
    setErrorMessage(
      'Por favor, ingresa tu contraseña.'
    );
    return;
  }

  try {
    // 2. Autenticar mediante Firebase Authentication
    const firebaseUser = await signInWithEmail(
      cleanEmail,
      cleanPassword
    );

    if (!firebaseUser) {
      setErrorMessage(
        'No fue posible iniciar sesión. Verifica tu correo y contraseña.'
      );
      return;
    }

    // 3. Recuperar el perfil vinculado en Firestore
    const foundUser = await fetchExistingStudentProfile(
  firebaseUser.uid,
  firebaseUser.email || cleanEmail
);

if (!foundUser) {

  await signOutFirebase();

  setErrorMessage(
    'No encontramos un perfil de estudiante autorizado vinculado a esta cuenta. Contacta al administrador.'
  );

  return;
}

    // 4. Comprobar que el perfil corresponde al usuario autenticado
    if (
      foundUser.ownerUid !== firebaseUser.uid ||
      foundUser.email.trim().toLowerCase() !== cleanEmail
    ) {
      await signOutFirebase();
      setErrorMessage(
        'No se pudo verificar la vinculación de tu cuenta. Contacta al administrador.'
      );
      return;
    }

    // 5. Verificar el rol
    if (foundUser.role !== 'STUDENT') {
      await signOutFirebase();
      setErrorMessage(
        'Esta cuenta no corresponde al Portal de Estudiantes.'
      );
      return;
    }

    // 6. Verificar el estado del estudiante
    if (foundUser.status !== 'ACTIVE') {
      await signOutFirebase();
      setErrorMessage(
        'Tu cuenta se encuentra inactiva. Contacta al administrador.'
      );
      return;
    }

    // 7. Verificar la vigencia
    if (foundUser.accessExpiresAt) {
      const expiresAt = new Date(
        `${foundUser.accessExpiresAt}T23:59:59`
      );

      if (
        !Number.isNaN(expiresAt.getTime()) &&
        new Date() > expiresAt
      ) {
        await signOutFirebase();

        setErrorMessage(
          `Tu acceso venció el ${formatSpanishDate(
            foundUser.accessExpiresAt
          )}. Contacta al administrador.`
        );
        return;
      }
    }

    // 8. Iniciar sesión con el perfil existente
    setPasswordInput('');
    onLoginSuccess(foundUser);

  } catch (error) {
    console.error(
      'Error al iniciar sesión:',
      error
    );

    await signOutFirebase();

    setErrorMessage(
      'No se pudo completar el inicio de sesión. Verifica tu cuenta o contacta al administrador.'
    );
  }
};

  const handleFillCredentials = (user: User) => {
    setEmailInput(user.email);
    setPasswordInput(user.temporaryPassword || '');
    setErrorMessage(null);
    setCopiedId(user.id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  return (
    <div className="max-w-4xl mx-auto py-4 sm:py-8 space-y-8 animate-fadeIn">
      {/* Header Banner */}
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold shadow-xs">
          <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
          <span>Acceso al Portal de Estudiantes &bull; TalentUp Academy by Optimun Talent</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          Ingreso de Estudiantes
        </h1>
        <p className="text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
          Para acceder a tus capacitaciones, reproductor de clases y diplomas oficiales, debes ingresar con el <strong className="text-slate-900">correo electrónico</strong> y la <strong className="text-slate-900">contraseña</strong> que el <strong className="text-indigo-600">Usuario Maestro</strong> generó al momento de darte de alta.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* LEFT COLUMN: STRICT LOGIN FORM */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-600/20">
              <LogIn className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-base text-slate-900">Autenticación de Estudiante</h2>
              <p className="text-xs text-slate-500">Credenciales verificadas contra el registro del Administrador Maestro</p>
            </div>
          </div>

          {/* Error Notice */}
          {errorMessage && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-3 animate-shake">
              <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold text-rose-900">Error de Autenticación</p>
                <p className="leading-relaxed">{errorMessage}</p>
              </div>
            </div>
          )}

          {onGoogleLogin && (
            <div className="space-y-3">
              <button
                type="button"
                onClick={onGoogleLogin}
                disabled={isSigningIn}
                className="w-full py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                  <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z" />
                  <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z" />
                  <path fill="#FBBC05" d="M5.3 14.8c-.2-.8-.4-1.6-.4-2.5s.1-1.7.4-2.5L1.6 7C.6 9 0 11.2 0 13.5s.6 4.5 1.6 6.5l3.7-2.9z" />
                  <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5L1.6 17.2C3.5 21.1 7.4 24 12 24z" />
                </svg>
                <span>
                  {isSigningIn ? 'Conectando con Google...' : 'Continuar con Google'}
                </span>
              </button>
              {authError && (
                <p className="text-[11px] text-rose-600 font-medium text-center">{authError}</p>
              )}
              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-slate-200" />
                <span className="shrink-0 mx-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  o con usuario y contraseña
                </span>
                <div className="flex-grow border-t border-slate-200" />
              </div>
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            {/* Email Field */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                Correo Electrónico del Estudiante <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="ej. carlos.mendoza@empresa.com"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium transition-all"
                  required
                />
              </div>
              <p className="text-[11px] text-slate-500">
                Correo corporativo registrado por el Usuario Maestro al darte de alta.
              </p>
            </div>

            {/* Password Field */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-700">
                  Contraseña de Acceso <span className="text-rose-500">*</span>
                </label>
                {onOpenPasswordRecovery && (
                  <button
                    type="button"
                    onClick={() => onOpenPasswordRecovery(emailInput)}
                    className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 hover:underline flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <KeyRound className="w-3 h-3 text-indigo-500" />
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
                  placeholder="Ingresa la contraseña asignada o recuperada"
                  className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium font-mono transition-all"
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
                  <span>Clave asignada o restablecida por el usuario</span>
                </span>
                {onOpenPasswordRecovery && (
                  <button
                    type="button"
                    onClick={() => onOpenPasswordRecovery(emailInput)}
                    className="text-indigo-600 hover:underline font-semibold cursor-pointer"
                  >
                    Recuperar aquí
                  </button>
                )}
              </div>
            </div>

            {/* Submit Button */}
            <button
  type="submit"
  disabled={isSigningIn}
  className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-md shadow-indigo-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
>
  <LogIn className="w-4 h-4" />

  <span>
    {isSigningIn
      ? 'Verificando credenciales...'
      : 'Ingresar con Correo y Contraseña'}
  </span>
</button>
          </form>

          {/* Info callout */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-slate-600 text-xs flex items-start gap-2.5">
            <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
            <p className="text-[11px] leading-relaxed">
              <strong>Nota de Seguridad:</strong> El acceso a capacitaciones está protegido. Solo los estudiantes registrados formalmente por el Usuario Maestro con contraseña vigente pueden ingresar.
            </p>
          </div>

          {/* Switch to Company Helper */}
          {onSwitchToCompany && (
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500">¿Perteneces al área de RRHH o Empresa?</span>
              <button
                type="button"
                onClick={onSwitchToCompany}
                className="text-blue-600 font-bold hover:text-blue-800 transition-colors flex items-center gap-1 cursor-pointer"
              >
                <span>Portal de Empresas</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: MASTER USER REGISTERED STUDENTS & CREDENTIALS INFO */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-md border border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <h3 className="font-bold text-sm text-slate-100">Cuentas Dadas de Alta</h3>
              </div>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-emerald-400 border border-slate-700">
                {registeredStudents.length} Estudiantes
              </span>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              El <strong className="text-slate-200">Usuario Maestro</strong> genera las credenciales al registrar a cada colaborador. Para probar el acceso, puedes copiar o cargar las credenciales asignadas en el formulario:
            </p>

            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {registeredStudents.map((st) => {
                const isActive = st.status === 'ACTIVE';
                const isSelected = copiedId === st.id;

                return (
                  <div
                    key={st.id}
                    className={`p-3.5 rounded-xl border transition-all text-xs flex flex-col gap-2.5 ${
                      isSelected
                        ? 'bg-indigo-950/60 border-indigo-500 ring-2 ring-indigo-500/30'
                        : isActive
                        ? 'bg-slate-800/80 border-slate-700 hover:border-slate-600'
                        : 'bg-rose-950/20 border-rose-900/50 opacity-70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={st.avatarUrl}
                          alt={st.name}
                          className="w-8 h-8 rounded-full object-cover shrink-0 ring-1 ring-slate-600"
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-slate-200 truncate">{st.name}</p>
                          <p className="text-[11px] text-slate-400 truncate">{st.department || 'General'}</p>
                        </div>
                      </div>

                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                        isActive ? 'bg-emerald-950 text-emerald-400 border border-emerald-800' : 'bg-rose-950 text-rose-400 border border-rose-800'
                      }`}>
                        {isActive ? 'Activo' : 'Baja'}
                      </span>
                    </div>

                    {/* Email and Password Info Block */}
                    <div className="bg-slate-950/70 p-2.5 rounded-lg border border-slate-700/60 space-y-1.5 font-mono text-[11px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-400 font-sans text-[10px]">Correo:</span>
                        <span className="text-indigo-300 font-semibold truncate">{st.email}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800">
                        <span className="text-slate-400 font-sans text-[10px]">Contraseña generada:</span>
                        <code className="text-amber-300 font-bold bg-amber-950/40 px-1.5 py-0.5 rounded border border-amber-900/50">
                          {st.temporaryPassword || 'Sin clave'}
                        </code>
                      </div>
                    </div>

                    {st.accessDuration && (
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                        <CalendarClock className="w-3 h-3 text-slate-500 shrink-0" />
                        <span>Vigencia otorgada: <strong className="text-slate-300">{formatAccessPeriodLabel(st.accessDuration)}</strong></span>
                      </div>
                    )}

                    {/* Action button */}
                    <button
                      type="button"
                      onClick={() => handleFillCredentials(st)}
                      className={`w-full py-1.5 px-3 rounded-lg text-[11px] font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                        isSelected
                          ? 'bg-emerald-600 text-white'
                          : 'bg-indigo-600/90 hover:bg-indigo-600 text-white shadow-xs'
                      }`}
                      title="Carga este correo y contraseña en el formulario para iniciar sesión"
                    >
                      {isSelected ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>¡Credenciales cargadas al formulario!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Cargar correo y contraseña al formulario</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
              <span>Registro de Estudiantes</span>
              <span className="text-slate-400 font-medium">Gestionado por su empresa o administración</span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
