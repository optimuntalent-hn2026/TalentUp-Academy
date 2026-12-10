import React from 'react';
import { 
  Mail, 
  Phone, 
  MapPin, 
  MessageCircle, 
  ExternalLink, 
  Lock, 
  ShieldCheck, 
  BookOpen, 
  Building2, 
  Users, 
  KeyRound, 
  HeartHandshake,
  CheckCircle2
} from 'lucide-react';

interface FooterProps {
  onNavigateToHome?: () => void;
  onNavigateToCourses?: () => void;
  onNavigateToStudentLogin?: () => void;
  onNavigateToCompanyLogin?: () => void;
  onOpenPasswordRecovery?: () => void;
  onNavigateToAdmin?: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onNavigateToHome,
  onNavigateToCourses,
  onNavigateToStudentLogin,
  onNavigateToCompanyLogin,
  onOpenPasswordRecovery,
  onNavigateToAdmin,
}) => {
  return (
    <footer className="mt-auto bg-slate-950 text-slate-300 border-t border-slate-800 text-xs">
      
      {/* Brand Message Banner */}
      <div className="bg-gradient-to-r from-blue-950 via-slate-900 to-indigo-950 border-b border-slate-800/80 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3.5 text-left">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-400 shrink-0 shadow-sm">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <p className="text-white font-bold text-sm tracking-tight">
                TalentUp Academy by Optimun Talent
              </p>
              <p className="text-slate-300 text-xs mt-0.5 leading-relaxed max-w-3xl">
                "TalentUp Academy by Optimun Talent transforma el aprendizaje en resultados, ayudando a personas y organizaciones a desarrollar las competencias necesarias para alcanzar la excelencia, incrementar la productividad y construir un futuro de crecimiento sostenible."
              </p>
            </div>
          </div>

          <a
            href="https://wa.me/50487901466"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-2 shadow-md shadow-emerald-600/30 transition-all shrink-0 cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Chat de WhatsApp (+504 8790-1466)</span>
          </a>
        </div>
      </div>

      {/* Main Footer Links & Contact Info */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          
          {/* Col 1: About Optimum Talent (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl overflow-hidden bg-white p-0.5 border border-slate-700 shrink-0">
                <img
                  src="/logo_ot.jpg"
                  alt="TalentUp Academy by Optimun Talent Logo"
                  className="w-full h-full object-contain rounded-lg"
                />
              </div>
              <div>
                <span className="font-black text-white text-sm sm:text-base tracking-tight block leading-tight">
                  TalentUp Academy
                </span>
                <span className="text-[11px] text-amber-400 font-bold block">
                  by Optimun Talent
                </span>
                <span className="text-[11px] text-slate-400 font-medium">
                  Reclutamiento, Capacitación & Desarrollo
                </span>
              </div>
            </div>

            <p className="text-slate-400 text-xs leading-relaxed">
              Somos expertos en identificar, desarrollar y maximizar el potencial de tus colaboradores, ofreciendo soluciones integrales de gestión de talento que impulsen a las organizaciones hacia la consecución de sus objetivos.
            </p>

            <div className="space-y-1.5 text-slate-400 text-[11px] pt-1">
              <div className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                <span>San Pedro Sula, Cortés, Honduras</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <a href="mailto:optimuntalent@gmail.com" className="hover:text-white transition-colors">
                  optimuntalent@gmail.com
                </a>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                <span>+504 8790-1466 / +504 9572-5840</span>
              </div>
            </div>
          </div>

          {/* Col 2: Navigation & Quick Links (3 cols) */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="font-bold text-white text-sm tracking-tight border-b border-slate-800 pb-2">
              Plataforma LMS
            </h4>
            <ul className="space-y-2 text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={onNavigateToHome}
                  className="hover:text-white transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <span>Inicio & Información General</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onNavigateToCourses}
                  className="hover:text-white transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <span>Catálogo de Capacitaciones</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onNavigateToStudentLogin}
                  className="hover:text-white transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <span>Portal de Estudiantes</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onNavigateToCompanyLogin}
                  className="hover:text-white transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <span>Portal Empresas (B2B)</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenPasswordRecovery}
                  className="text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <KeyRound className="w-3 h-3" />
                  <span>Recuperar Contraseña</span>
                </button>
              </li>
            </ul>
          </div>

          {/* Col 3: Misión & Visión (2 cols) */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="font-bold text-white text-sm tracking-tight border-b border-slate-800 pb-2">
              Propósito Institucional
            </h4>
            <div className="space-y-2.5 text-[11px] text-slate-400 leading-relaxed">
              <div>
                <strong className="text-slate-200 block">Misión:</strong>
                <span>Crear equipos de alto rendimiento que impulsen el crecimiento y éxito sostenible de las organizaciones.</span>
              </div>
              <div>
                <strong className="text-slate-200 block">Visión:</strong>
                <span>Ser líderes en la gestión y desarrollo del talento a través de la maximización del potencial humano.</span>
              </div>
            </div>
          </div>

          {/* Col 4: Redes Sociales & Contacto Oficial (2 cols) */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="font-bold text-white text-sm tracking-tight border-b border-slate-800 pb-2">
              Síguenos
            </h4>
            <div className="space-y-2">
              
              {/* WhatsApp Direct */}
              <a
                href="https://wa.me/50487901466"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 p-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-emerald-500 text-slate-300 hover:text-emerald-400 transition-colors"
                title="Escríbenos por WhatsApp"
              >
                <MessageCircle className="w-4 h-4 text-emerald-400" />
                <span className="font-medium text-[11px]">WhatsApp</span>
              </a>

              {/* LinkedIn */}
              <a
                href="https://www.linkedin.com/company/optimun-talent/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 p-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-blue-500 text-slate-300 hover:text-blue-400 transition-colors"
                title="LinkedIn Oficial"
              >
                <div className="w-4 h-4 rounded-sm bg-[#0077b5] text-white flex items-center justify-center font-bold text-[10px]">
                  in
                </div>
                <span className="font-medium text-[11px]">LinkedIn</span>
              </a>

              {/* Facebook */}
              <a
                href="https://www.facebook.com/share/1CQZuhZgH4/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 p-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-blue-600 text-slate-300 hover:text-blue-500 transition-colors"
                title="Facebook Oficial"
              >
                <div className="w-4 h-4 rounded-full bg-[#1877f2] text-white flex items-center justify-center font-bold text-[10px]">
                  f
                </div>
                <span className="font-medium text-[11px]">Facebook</span>
              </a>

              {/* Instagram */}
              <a
                href="https://www.instagram.com/optimuntalenthn?igsh=MTFuMHR0bTRvZ2U1bQ=="
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 p-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-pink-500 text-slate-300 hover:text-pink-400 transition-colors"
                title="Instagram Oficial"
              >
                <div className="w-4 h-4 rounded-md bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 text-white flex items-center justify-center font-bold text-[10px]">
                  ig
                </div>
                <span className="font-medium text-[11px]">Instagram</span>
              </a>

            </div>
          </div>

        </div>
      </div>

      {/* Bottom Bar with Admin Link */}
      <div className="border-t border-slate-900 bg-slate-950 py-4 px-4 sm:px-6 lg:px-8 text-[11px] text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div>
            &copy; 2026 <strong className="text-slate-400">TalentUp Academy by Optimun Talent</strong>. Todos los derechos reservados. San Pedro Sula, Cortés.
          </div>
          
          <div className="flex items-center gap-4 flex-wrap justify-center sm:justify-end">
            <span>Privacidad & Seguridad TLS</span>
            <span>&bull;</span>
            <span>Acreditaciones Curriculares</span>
            <span>&bull;</span>
            {onNavigateToAdmin && (
              <a
                href="/admin"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigateToAdmin();
                }}
                className="text-slate-600 hover:text-slate-300 transition-colors flex items-center gap-1 cursor-pointer font-medium"
                title="Acceso exclusivo al Portal de Seguridad y Administración"
              >
                <Lock className="w-3 h-3 text-slate-600" />
                <span>Acceso Administrativo (/admin)</span>
              </a>
            )}
          </div>
        </div>
      </div>

    </footer>
  );
};
