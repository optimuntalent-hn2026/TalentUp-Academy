import React, { useState } from 'react';
import { 
  Play, 
  Award, 
  Download, 
  CheckCircle2, 
  Clock, 
  BookOpen, 
  Sparkles, 
  AlertCircle, 
  Filter, 
  Search, 
  X, 
  Tag, 
  Compass, 
  UserCog, 
  CalendarDays, 
  Flame,
  CalendarClock,
  MessageCircle,
  LogOut
} from 'lucide-react';
import { Course, Enrollment, Certificate, User } from '../types';
import { generateCertificatePDF } from '../utils/pdfGenerator';
import { formatAccessPeriodLabel, formatSpanishDate, getAccessRemainingStatus } from '../utils/dateUtils';
import { DiplomaModal } from './DiplomaModal';
import { WhatsAppMembershipModal } from './WhatsAppMembershipModal';
import { MembershipQuotationCard } from './MembershipQuotationCard';

interface StudentDashboardProps {
  courses: Course[];
  enrollments: Enrollment[];
  certificates: Certificate[];
  studentName: string;
  studentUser?: User;
  onOpenCourse: (course: Course) => void;
  onGoToStats: () => void;
  onGoToProfile?: () => void;
  onLogout?: () => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  courses,
  enrollments,
  certificates,
  studentName,
  studentUser,
  onOpenCourse,
  onGoToStats,
  onGoToProfile,
  onLogout,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('TODOS');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDiplomaCert, setSelectedDiplomaCert] = useState<Certificate | null>(null);

  // Collect unique categories dynamically from the catalog
  const dynamicCategories = Array.from(new Set(courses.map(c => c.category)));
  const categories = ['TODOS', ...dynamicCategories];

  // Topics of interest for quick discovery
  const suggestedTopics = [
    'Liderazgo',
    'Ciberseguridad',
    'Comunicación',
    'Inteligencia Emocional',
    'Cumplimiento',
    'Equipos'
  ];

  const filteredCourses = courses.filter(c => {
    // Category filter
    const matchesCategory = selectedCategory === 'TODOS' || c.category === selectedCategory;
    if (!matchesCategory) return false;

    // Search query filter
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();

    const inTitle = c.title.toLowerCase().includes(q);
    const inDesc = c.description.toLowerCase().includes(q);
    const inCategory = c.category.toLowerCase().includes(q);
    const inInstructor = c.instructorName.toLowerCase().includes(q) || c.instructorRole.toLowerCase().includes(q);
    const inLessons = c.lessons.some(l => l.title.toLowerCase().includes(q));

    return inTitle || inDesc || inCategory || inInstructor || inLessons;
  });

  // Recent courses sorted by creation date (newest first)
  const recentCourses = [...courses]
    .sort((a, b) => new Date(b.createdAt || '').getTime() - new Date(a.createdAt || '').getTime())
    .slice(0, 3);

  const formatPublishedDate = (dateStr: string) => {
    if (!dateStr) return 'Reciente';
    try {
      const [year, month, day] = dateStr.split('-');
      const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
      const monthIdx = parseInt(month, 10) - 1;
      return `${parseInt(day, 10)} ${months[monthIdx] || month}, ${year}`;
    } catch {
      return dateStr;
    }
  };

  const getEnrollmentForCourse = (courseId: string): Enrollment | undefined => {
    return enrollments.find(e => e.courseId === courseId);
  };

  const getCertificateForCourse = (courseId: string): Certificate | undefined => {
    return certificates.find(cert => cert.courseId === courseId);
  };

  const handleDownload = (courseId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const cert = getCertificateForCourse(courseId);
    if (cert) {
      generateCertificatePDF(cert);
    }
  };

  const clearAllFilters = () => {
    setSearchQuery('');
    setSelectedCategory('TODOS');
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Student Welcome Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 border border-slate-800 shadow-xl">
        <div className="relative z-10 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              Plan de Formación Ejecutivo 2026
            </div>
            {studentUser?.accessDuration && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-semibold">
                <CalendarClock className="w-3.5 h-3.5 text-emerald-400" />
                <span>Periodo de Acceso: <strong>{formatAccessPeriodLabel(studentUser.accessDuration)}</strong></span>
                {studentUser.accessExpiresAt && (
                  <span className="text-emerald-200 opacity-90">&bull; Vence el {formatSpanishDate(studentUser.accessExpiresAt)}</span>
                )}
              </div>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Bienvenido, {studentName}
          </h1>
          <p className="text-slate-300 text-sm mt-2 leading-relaxed">
  Tu membresía activa de TalentUp Academy by Optimum Talent te permite acceder libremente a todas las capacitaciones disponibles en nuestro catálogo. Aprende a tu ritmo, completa el 100% de las lecciones y aprueba la evaluación oficial con una calificación mínima de 80/100 puntos para obtener tus diplomas.
</p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              onClick={onGoToStats}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-md transition-all flex items-center gap-1.5"
            >
              <Award className="w-4 h-4 text-amber-300" />
              Ver Mis Notas & Gráficos
            </button>
            {onGoToProfile && (
              <button
                onClick={onGoToProfile}
                className="px-4 py-2 bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-slate-200 hover:text-white font-bold text-xs rounded-xl transition-all flex items-center gap-1.5"
                title="Editar mi fotografía, nombre y datos de perfil"
              >
                <UserCog className="w-4 h-4 text-indigo-400" />
                Editar Mi Perfil
              </button>
            )}
            {onLogout && (
              <button
                id="btn-student-banner-logout"
                type="button"
                onClick={onLogout}
                className="px-4 py-2 bg-rose-950/70 hover:bg-rose-900 border border-rose-500/40 text-rose-200 hover:text-white font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
                title="Cerrar sesión de estudiante"
              >
                <LogOut className="w-4 h-4" />
                Cerrar Sesión
              </button>
            )}
            <span className="text-xs text-slate-400">
              {certificates.length} de {enrollments.length} programas acreditados con diploma
            </span>
          </div>
        </div>

        {/* Decorative corner background shape */}
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* SEARCH AND TOPIC EXPLORER SECTION */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
              <Search className="w-4 h-4 text-indigo-600" />
              Búsqueda de Capacitaciones & Temas de Interés
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Busca por nombre de curso, palabras clave de lecciones, habilidades o instructor
            </p>
          </div>
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="self-start sm:self-auto text-xs text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
              <span>Limpiar texto</span>
            </button>
          )}
        </div>

        {/* Search Input Field */}
        <div className="relative">
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="student-search-input"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Escribe el tema de tu interés (ej. Liderazgo, Seguridad, Inteligencia Emocional, Scrum, Auditoría)..."
            className="w-full pl-11 pr-10 py-3 bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 focus:border-indigo-500 rounded-xl text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all font-medium"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 rounded-full hover:bg-slate-200 transition-colors"
              title="Borrar búsqueda"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Quick Topics of Interest Tags */}
        <div className="flex items-center gap-2 flex-wrap pt-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
            <Tag className="w-3 h-3 text-slate-400" />
            Temas sugeridos:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {suggestedTopics.map((topic) => {
              const isSelected = searchQuery.toLowerCase() === topic.toLowerCase();
              return (
                <button
                  key={topic}
                  type="button"
                  onClick={() => setSearchQuery(isSelected ? '' : topic)}
                  className={`text-xs px-2.5 py-1 rounded-lg border transition-all ${
                    isSelected
                      ? 'bg-indigo-600 border-indigo-600 text-white font-bold shadow-sm'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-700'
                  }`}
                >
                  #{topic}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* RECENT COURSES SECTION */}
      {recentCourses.length > 0 && (
        <section className="space-y-4 pt-1">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  Novedades del Catálogo
                </span>
                <span className="text-[11px] font-medium text-slate-400">
                  Actualizado en 2026
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 mt-1 flex items-center gap-2">
                Capacitaciones Más Recientes
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Los programas formativos y certificaciones incorporados recientemente a TalentUp Academy by Optimun Talent
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="hidden sm:inline">&bull;</span>
              <span>{recentCourses.length} cursos nuevos disponibles</span>
            </div>
          </div>

          {/* Recent Courses Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {recentCourses.map((course) => {
              const enr = getEnrollmentForCourse(course.id);
              const cert = getCertificateForCourse(course.id);
              const progress = enr?.progressPercentage || 0;
              const isPassed = enr?.evaluationStatus === 'PASSED';
              const isFailed = enr?.evaluationStatus === 'FAILED';

              return (
                <div
                  key={`recent-${course.id}`}
                  onClick={() => onOpenCourse(course)}
                  className="group bg-white rounded-2xl border border-slate-200 hover:border-indigo-300 hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col cursor-pointer"
                >
                  {/* Thumbnail Banner with Badges */}
                  <div className="relative aspect-video w-full overflow-hidden bg-slate-100">
                    <img
                      src={course.thumbnailUrl}
                      alt={course.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />

                    {/* Top tags */}
                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 flex-wrap">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-amber-500 text-slate-950 shadow-sm flex items-center gap-1 uppercase tracking-wider">
                        <Sparkles className="w-3 h-3 fill-slate-950" />
                        Nuevo
                      </span>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-900/90 text-indigo-200 backdrop-blur-sm border border-indigo-500/20">
                        {course.category}
                      </span>
                    </div>

                    {/* Published Date */}
                    <div className="absolute bottom-2.5 left-2.5 text-white text-[11px] font-medium flex items-center gap-1.5">
                      <CalendarDays className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>Publicado: {formatPublishedDate(course.createdAt)}</span>
                    </div>

                    {/* Progress / Passed badge overlay */}
                    {isPassed ? (
                      <div className="absolute top-2.5 right-2.5">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500 text-white shadow-sm flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Aprobado
                        </span>
                      </div>
                    ) : progress > 0 ? (
                      <div className="absolute top-2.5 right-2.5">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-600 text-white shadow-sm">
                          {progress}%
                        </span>
                      </div>
                    ) : null}
                  </div>

                  {/* Card Details */}
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <h3 className="font-bold text-sm text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-2">
                        {course.title}
                      </h3>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                        {course.subtitle || course.description}
                      </p>

                      <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-slate-600">
                        <span className="font-semibold text-slate-700">{course.instructorName}</span>
                      </div>
                    </div>

                    {/* Bottom stats and CTA */}
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div className="text-[11px] text-slate-500 flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>{course.durationHours} hrs &bull; {course.lessons.length} módulos</span>
                      </div>

                      {isPassed && cert ? (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedDiplomaCert(cert);
                            }}
                            className="px-2.5 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-bold transition-all flex items-center gap-1 shadow-sm"
                            title="Ver Diploma Oficial de Capacitación"
                          >
                            <Award className="w-3.5 h-3.5" />
                            <span>Diploma</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenCourse(course);
                            }}
                            className="px-2.5 py-1.5 bg-slate-900 group-hover:bg-indigo-600 text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-1 shadow-sm"
                          >
                            <Play className="w-3 h-3 fill-current" />
                            <span>Repasar</span>
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenCourse(course);
                          }}
                          className="px-3 py-1.5 bg-slate-900 group-hover:bg-indigo-600 text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 shadow-sm shrink-0"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>{progress === 0 ? 'Iniciar' : 'Continuar'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Category Filter bar and Counter */}
      <div className="flex items-center justify-between flex-wrap gap-4 pb-2 border-b border-slate-200">
        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="w-4 h-4 text-slate-400" />
          <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            Filtrar por Área:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                  selectedCategory === cat
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="text-xs text-slate-500 font-medium flex items-center gap-2">
          {searchQuery ? (
            <span>
              Encontrados <strong className="text-slate-900">{filteredCourses.length}</strong> cursos para &ldquo;<strong className="text-indigo-600">{searchQuery}</strong>&rdquo;
            </span>
          ) : (
            <span>Mostrando {filteredCourses.length} capacitaciones disponibles</span>
          )}

          {(searchQuery || selectedCategory !== 'TODOS') && (
            <button
              onClick={clearAllFilters}
              className="text-[11px] text-slate-400 hover:text-rose-600 font-semibold underline ml-1"
            >
              Restablecer filtros
            </button>
          )}
        </div>
      </div>

      {/* Course Catalog Grid or Empty State */}
      {filteredCourses.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-4">
          <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto">
            <Search className="w-7 h-7" />
          </div>
          <div className="max-w-md mx-auto space-y-1">
            <h3 className="text-base font-bold text-slate-900">
              No se encontraron capacitaciones para tu búsqueda
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              No se hallaron resultados para &ldquo;<strong className="text-slate-800">{searchQuery || selectedCategory}</strong>&rdquo;. Intenta con términos más amplios (ej. &ldquo;Liderazgo&rdquo;, &ldquo;Seguridad&rdquo;, &ldquo;Comunicación&rdquo;) o presiona el botón inferior para ver todo el catálogo.
            </p>
          </div>
          <div className="pt-2">
            <button
              onClick={clearAllFilters}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition-all shadow-sm"
            >
              Ver todas las capacitaciones
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCourses.map((course) => {
            const enr = getEnrollmentForCourse(course.id);
            const cert = getCertificateForCourse(course.id);
            const progress = enr?.progressPercentage || 0;
            const isPassed = enr?.evaluationStatus === 'PASSED';
            const isFailed = enr?.evaluationStatus === 'FAILED';
            const hasScore = typeof enr?.evaluationScore === 'number';

            return (
              <div
                key={course.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col group cursor-pointer"
                onClick={() => onOpenCourse(course)}
              >
                {/* Thumbnail with overlay badges */}
                <div className="relative aspect-video w-full overflow-hidden bg-slate-100">
                  <img
                    src={course.thumbnailUrl}
                    alt={course.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />
                  
                  {/* Category tag */}
                  <div className="absolute top-3 left-3">
                    <span className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-slate-900/90 text-indigo-300 border border-indigo-500/30 backdrop-blur-sm">
                      {course.category}
                    </span>
                  </div>

                  {/* Duration Badge */}
                  <div className="absolute bottom-3 left-3 text-white text-xs font-medium flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-amber-400" />
                    <span>{course.durationHours} hrs lectivas &bull; {course.lessons.length} módulos</span>
                  </div>

                  {/* Status indicator badge */}
                  <div className="absolute top-3 right-3">
                    {isPassed && (
                      <span className="flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-500 text-white shadow-sm">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Aprobado ({enr?.evaluationScore}%)
                      </span>
                    )}
                    {isFailed && (
                      <span className="flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-rose-500 text-white shadow-sm">
                        <AlertCircle className="w-3.5 h-3.5" /> Reprobado ({enr?.evaluationScore}%)
                      </span>
                    )}
                    {!isPassed && !isFailed && progress > 0 && (
                      <span className="px-2 py-0.5 rounded-md text-xs font-bold bg-indigo-600 text-white">
                        En Curso ({progress}%)
                      </span>
                    )}
                  </div>
                </div>

                {/* Card Content */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-bold text-base text-slate-900 line-clamp-2 group-hover:text-indigo-600 transition-colors">
                      {course.title}
                    </h3>
                    <p className="text-xs text-slate-500 line-clamp-2 mt-1.5 leading-relaxed">
                      {course.description}
                    </p>
                    
                    <div className="mt-3 flex items-center gap-2 text-xs text-slate-600">
                      <span className="font-semibold text-slate-700">{course.instructorName}</span>
                      <span className="text-slate-300">&bull;</span>
                      <span className="text-slate-400 truncate">{course.instructorRole}</span>
                    </div>
                  </div>

                  {/* Progress bar and actions */}
                  <div className="mt-5 pt-4 border-t border-slate-100">
                    <div className="flex justify-between items-center text-xs mb-1.5">
                      <span className="font-semibold text-slate-700">Progreso del Alumno:</span>
                      <span className="font-bold text-indigo-600">{progress}%</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          progress === 100 ? 'bg-emerald-500' : 'bg-indigo-600'
                        }`}
                        style={{ width: `${progress}%` }}
                      />
                    </div>

                    {/* Primary CTA Buttons */}
                    <div className="mt-4 flex items-center gap-2">
                      <button
                        id={`btn-open-classroom-${course.id}`}
                        onClick={() => onOpenCourse(course)}
                        className="flex-1 py-2 px-3 bg-slate-900 hover:bg-indigo-600 text-white text-xs font-bold rounded-xl transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        {progress === 0 ? 'Iniciar Curso' : 'Continuar Aula Virtual'}
                      </button>

                      {/* Download & View Diploma buttons if eligible */}
                      {isPassed && cert && (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            id={`btn-view-card-diploma-${course.id}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedDiplomaCert(cert);
                            }}
                            className="py-2 px-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1 shadow-sm"
                            title="Ver Diploma Oficial"
                          >
                            <Award className="w-3.5 h-3.5" />
                            <span>Ver Diploma</span>
                          </button>
                          <button
                            id={`btn-download-card-cert-${course.id}`}
                            onClick={(e) => handleDownload(course.id, e)}
                            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-all flex items-center justify-center shadow-sm"
                            title="Descargar Diploma en PDF"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Interactive Official Diploma Document Modal */}
      {selectedDiplomaCert && (
        <DiplomaModal
          certificate={selectedDiplomaCert}
          isOpen={!!selectedDiplomaCert}
          onClose={() => setSelectedDiplomaCert(null)}
          canEdit={false}
        />
      )}
    </div>
  );
};
