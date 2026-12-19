import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import { 
  X, 
  Play, 
  CheckCircle2, 
  Circle, 
  ExternalLink, 
  Award, 
  Download, 
  FileText, 
  Clock, 
  AlertCircle,
  HelpCircle,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { Course, Enrollment, Certificate, Lesson } from '../types';
import { generateCertificatePDF } from '../utils/pdfGenerator';
import { DiplomaModal } from './DiplomaModal';
const getVideoEmbedUrl = (url: string): string => {
  if (!url) return '';

  // Detectar enlaces de Google Drive
  const driveMatch = url.match(
    /drive\.google\.com\/file\/d\/([^/?#]+)/
  );

  if (driveMatch) {
    return `https://drive.google.com/file/d/${driveMatch[1]}/preview`;
  }

  // Detectar enlaces de YouTube
  const youtubeMatch = url.match(
    /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&#?/]+)/
  );

  if (youtubeMatch) {
    return `https://www.youtube.com/embed/${youtubeMatch[1]}`;
  }

  return url;
};

interface CoursePlayerModalProps {
  course: Course;
  enrollment?: Enrollment;
  studentName: string;
  studentId: string;
  onClose: () => void;
  onUpdateEnrollment: (updated: Enrollment) => Promise<boolean>;
  onIssueCertificate: (cert: Certificate) => void;
  certificates: Certificate[];
}

export const CoursePlayerModal: React.FC<CoursePlayerModalProps> = ({
  course,
  enrollment,
  studentName,
  studentId,
  onClose,
  onUpdateEnrollment,
  onIssueCertificate,
  certificates,
}) => {
  // Current active lesson
  const [selectedLessonIndex, setSelectedLessonIndex] = useState<number>(0);
  const activeLesson: Lesson = course.lessons[selectedLessonIndex] || course.lessons[0];

  // Completed lessons state
  const [completedLessonIds, setCompletedLessonIds] = useState<string[]>(
    enrollment?.completedLessonIds || []
  );
const [isSavingProgress, setIsSavingProgress] = useState(false);
const [progressError, setProgressError] = useState<string | null>(null);
  // Evaluation modal/view state
  const [showEvaluationView, setShowEvaluationView] = useState<boolean>(false);
  const [showDiplomaModal, setShowDiplomaModal] = useState<boolean>(false);
  const [evalSubmitted, setEvalSubmitted] = useState<boolean>(
    typeof enrollment?.evaluationScore === 'number'
  );
  const [evalScore, setEvalScore] = useState<number | null>(
    enrollment?.evaluationScore ?? null
  );

  // Evaluation questions state
  const [userAnswers, setUserAnswers] = useState<Record<number, number>>({
    0: 0,
    1: 1,
    2: 2,
    3: 0,
  });

  const evaluationQuestions = [
    {
      question: `1. En el marco metodológico de "${course.title}", ¿cuál es el principio primordial para garantizar la excelencia operativa?`,
      options: [
        'Alinear los objetivos estratégicos con indicadores clave de desempeño (KPIs) y feedback continuo.',
        'Imponer controles rígidos sin considerar el contexto situacional del colaborador.',
        'Delegar sin seguimiento ni criterios de aceptación establecidos previamente.',
      ],
      correctAnswerIndex: 0,
    },
    {
      question: '2. Ante una discrepancia o punto de bloqueo en el proyecto, la mejor práctica directiva consiste en:',
      options: [
        'Escalar de inmediato sin evaluar alternativas internas con el equipo.',
        'Generar un espacio de seguridad psicológica, analizar causas raíz y pactar compromisos de mejora.',
        'Posponer la resolución hasta el final del ciclo lectivo o sprint.',
      ],
      correctAnswerIndex: 1,
    },
    {
      question: '3. Para asegurar la conformidad según los estándares corporativos de TalentUp Academy by Optimun Talent, la evidencia de cumplimiento debe ser:',
      options: [
        'Únicamente verbal y comunicada en reuniones informales.',
        'Opcional en auditorías de control interno.',
        'Trazable, documentada y verificable mediante registros de auditoría y métricas.',
      ],
      correctAnswerIndex: 2,
    },
    {
      question: '4. ¿Qué porcentaje mínimo de acierto es requerido en las evaluaciones oficiales de TalentUp Academy by Optimun Talent para la emisión del diploma?',
      options: [
        '80% de rendimiento global aprobatorio.',
        '50% de rendimiento básico.',
        '60% con dispensa discrecional.',
      ],
      correctAnswerIndex: 0,
    },
  ];

  // Calculate lesson progress percentage
  const totalLessons = course.lessons.length;
  const progressPercent = totalLessons > 0 
    ? Math.round((completedLessonIds.length / totalLessons) * 100)
    : 0;

  const isCourse100Complete = progressPercent === 100;
  const existingCert = certificates.find(c => c.courseId === course.id);

  // Toggle mark lesson as complete
const handleToggleCompleteLesson = async (
  lessonId: string
): Promise<void> => {

  if (isSavingProgress) return;

  setIsSavingProgress(true);
  setProgressError(null);

  const newCompleted = completedLessonIds.includes(lessonId)
    ? completedLessonIds.filter(id => id !== lessonId)
    : [...completedLessonIds, lessonId];

  const newProgress = totalLessons > 0
    ? Math.round((newCompleted.length / totalLessons) * 100)
    : 0;

  const updatedEnrollment: Enrollment = {
    id: enrollment?.id || `enr-${studentId}-${course.id}`,
    userId: studentId,
    courseId: course.id,
    enrolledAt:
      enrollment?.enrolledAt ||
      new Date().toISOString().split('T')[0],
    status: newProgress === 100
      ? 'COMPLETED'
      : 'IN_PROGRESS',
    progressPercentage: newProgress,
    completedLessonIds: newCompleted,
    evaluationScore:
      evalScore ?? enrollment?.evaluationScore,
    evaluationStatus:
      enrollment?.evaluationStatus || 'PENDING',
    evaluationDate: enrollment?.evaluationDate,
    certificateId: enrollment?.certificateId,
  };

  try {
    const saved = await onUpdateEnrollment(updatedEnrollment);

    if (saved) {
      setCompletedLessonIds(newCompleted);
    } else {
      setProgressError(
        'No se pudo guardar el avance. Intenta nuevamente.'
      );
    }

  } catch (error) {
    console.error('Error al guardar avance:', error);

    setProgressError(
      'Ocurrió un error al guardar el avance académico.'
    );

  } finally {
    setIsSavingProgress(false);
  }
};

  // Submit Evaluation
  const handleSubmitEvaluation = () => {
    let correctCount = 0;
    evaluationQuestions.forEach((q, idx) => {
      if (userAnswers[idx] === q.correctAnswerIndex) {
        correctCount++;
      }
    });

    const calculatedScore = Math.round((correctCount / evaluationQuestions.length) * 100);
    const passed = calculatedScore >= course.evaluation.passingScore;
    setEvalScore(calculatedScore);
    setEvalSubmitted(true);

    const todayStr = new Date().toLocaleDateString('es-ES', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });

    let certId = enrollment?.certificateId;

    if (passed) {
      // Trigger confetti celebration!
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 },
        colors: ['#4f46e5', '#d97706', '#10b981', '#6366f1']
      });

      // Generate certificate if not already created
      if (!existingCert) {
        const certCode = `OPT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
        const newCert: Certificate = {
          id: `cert-${Date.now()}`,
          certificateCode: certCode,
          userId: studentId,
          studentName: studentName,
          courseId: course.id,
          courseTitle: course.title,
          instructorName: course.instructorName,
          issueDate: todayStr,
          score: calculatedScore,
          durationHours: course.durationHours,
          qrVerificationUrl: `https://optimumtalent.com/verify/${certCode}`,
        };
        certId = newCert.id;
        onIssueCertificate(newCert);
      }

      // Open Diploma view immediately upon passing to deliver the document
      setShowDiplomaModal(true);
    }

    const updatedEnrollment: Enrollment = {
      id: enrollment?.id || `enr-${Date.now()}`,
      userId: studentId,
      courseId: course.id,
      enrolledAt: enrollment?.enrolledAt || new Date().toISOString().split('T')[0],
      status: 'COMPLETED',
      progressPercentage: 100,
      completedLessonIds: course.lessons.map(l => l.id),
      evaluationScore: calculatedScore,
      evaluationStatus: passed ? 'PASSED' : 'FAILED',
      evaluationDate: new Date().toISOString().split('T')[0],
      certificateId: certId,
    };
    onUpdateEnrollment(updatedEnrollment);
  };

  const getOrBuildCertificate = (): Certificate => {
    return existingCert || {
      id: `cert-${Date.now()}`,
      certificateCode: `OPT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      userId: studentId,
      studentName: studentName,
      courseId: course.id,
      courseTitle: course.title,
      instructorName: course.instructorName,
      issueDate: 'Hoy',
      score: evalScore || 90,
      durationHours: course.durationHours,
      qrVerificationUrl: `https://optimumtalent.com/verify/OPT-sample`,
    };
  };

  const handleDownloadDiploma = () => {
    generateCertificatePDF(getOrBuildCertificate());
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
      <div className="relative w-full max-w-6xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[95vh] text-white">
        
        {/* Top Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/90">
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold px-2.5 py-0.5 rounded bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
              {course.category}
            </span>
            <h2 className="text-base sm:text-lg font-bold truncate max-w-xl text-slate-100">
              {course.title}
            </h2>
          </div>

          <div className="flex items-center gap-4">
            {/* Progress bar in header */}
            <div className="hidden sm:flex items-center gap-2">
              <span className="text-xs text-slate-400">Progreso:</span>
              <div className="w-24 bg-slate-800 rounded-full h-2 overflow-hidden border border-slate-700">
                <div 
                  className={`h-full transition-all duration-300 ${progressPercent === 100 ? 'bg-emerald-500' : 'bg-indigo-500'}`}
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <span className="text-xs font-bold text-slate-200">{progressPercent}%</span>
            </div>

            {/* Botón de cerrar ventana resaltado */}
            <button
              id="btn-close-course-modal"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-rose-600/30 border border-rose-400/40 transition-all cursor-pointer hover:scale-105 active:scale-95"
              title="Cerrar ventana de capacitación"
            >
              <X className="w-4 h-4 stroke-[2.5]" />
              <span>Cerrar Ventana</span>
            </button>
          </div>
        </div>

        {/* Modal Main Body: 2 Columns */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 overflow-hidden">
          
          {/* Left / Center: Interactive Classroom & Video / Eval (2 cols) */}
          <div className="lg:col-span-2 flex flex-col overflow-y-auto p-4 sm:p-6 space-y-4 border-b lg:border-b-0 lg:border-r border-slate-800 bg-slate-950">
            
            {!showEvaluationView ? (
              <>
                {/* Video Player Container */}
<div className="relative aspect-video w-full rounded-xl overflow-hidden bg-slate-900 border border-slate-800 shadow-inner group">

  {!activeLesson.videoUrl ? (

    <div className="flex items-center justify-center h-full text-slate-400 text-sm">
      Esta lección todavía no tiene un video asignado.
    </div>

  ) : (
    activeLesson.videoUrl.startsWith('data:video/') ||
    activeLesson.videoUrl.startsWith('blob:') ||
    activeLesson.videoUrl.toLowerCase().includes('.mp4')
  ) ? (

    <video
      key={activeLesson.videoUrl}
      src={activeLesson.videoUrl}
      controls
      controlsList="nodownload"
      className="w-full h-full object-contain bg-black"
      playsInline
    >
      Tu navegador no soporta reproducción de video MP4.
    </video>

  ) : (

    <iframe
      key={activeLesson.videoUrl}
      className="w-full h-full"
      src={getVideoEmbedUrl(activeLesson.videoUrl)}
      title={activeLesson.title}
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
    />

  )}

</div>

                {/* Lesson Details & Action */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                  <div>
                    <span className="text-xs font-semibold text-indigo-400">
                      Lección {selectedLessonIndex + 1} de {totalLessons}
                    </span>
                    <h3 className="text-lg font-bold text-white mt-0.5">
                      {activeLesson.title}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 max-w-xl">
                      {activeLesson.description}
                    </p>
                  </div>

                 <button
  id="btn-toggle-complete-lesson"
  onClick={() => handleToggleCompleteLesson(activeLesson.id)}
  disabled={isSavingProgress}
  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-md shrink-0 disabled:opacity-50 disabled:cursor-not-allowed ${
    completedLessonIds.includes(activeLesson.id)
      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
      : 'bg-indigo-600 hover:bg-indigo-500 text-white'
  }`}
>
  <CheckCircle2 className="w-4 h-4" />

  {isSavingProgress
    ? 'Guardando avance...'
    : completedLessonIds.includes(activeLesson.id)
      ? 'Completada ✓'
      : 'Marcar como Completada'}
</button>

                  {progressError && (
  <p role="alert" className="text-xs text-rose-400">
    {progressError}
  </p>
)}
                </div>

                {/* Instructor & Lesson Context */}
                <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800/80 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-indigo-600/20 text-indigo-400 flex items-center justify-center font-bold text-xs border border-indigo-500/30">
                      {course.instructorName.charAt(0)}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-200">{course.instructorName}</p>
                      <p className="text-[11px] text-slate-400">{course.instructorRole}</p>
                    </div>
                  </div>
                  <span className="text-xs text-slate-400 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {activeLesson.durationMinutes} minutos de cátedra
                  </span>
                </div>

                {/* Evaluation Callout Banner */}
                <div className={`p-4 rounded-xl border transition-all ${
                  isCourse100Complete
                    ? 'bg-gradient-to-r from-indigo-950/60 to-emerald-950/50 border-emerald-500/30'
                    : 'bg-slate-900/40 border-slate-800'
                }`}>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className={`p-2 rounded-lg mt-0.5 ${
                        isCourse100Complete ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-400'
                      }`}>
                        <Award className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                          Evaluación Final de Conocimientos (Google Forms / Examen)
                          {isCourse100Complete && (
                            <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-500/30">
                              Desbloqueada
                            </span>
                          )}
                        </h4>
                        <p className="text-xs text-slate-400 mt-1">
                          {isCourse100Complete
                            ? `Has completado el 100% de las clases. Rinde la evaluación para obtener tu Certificado Oficial (Mínimo: ${course.evaluation.passingScore} pts).`
                            : `Completa las ${totalLessons} lecciones del curso para habilitar el examen de certificación.`}
                        </p>
                      </div>
                    </div>

                    <button
                      id="btn-open-eval-view"
                      disabled={!isCourse100Complete}
                      onClick={() => setShowEvaluationView(true)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition-all ${
                        isCourse100Complete
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md font-extrabold cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700/50'
                      }`}
                    >
                      Rendir Evaluación
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </>
            ) : (
              /* EVALUATION VIEW: GOOGLE FORMS INTEGRATION / QUESTIONNAIRE */
              <div className="space-y-6">
                {/* Back to video button */}
                <button
                  onClick={() => setShowEvaluationView(false)}
                  className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1 font-semibold"
                >
                  &larr; Volver al reproductor de video
                </button>

                <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
                    <div>
                      <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">
                        Evaluación Oficial de Conocimiento
                      </span>
                      <h3 className="text-xl font-black text-white mt-1">
                        {course.evaluation.title}
                      </h3>
                      <p className="text-xs text-slate-400 mt-1">
                        Puntaje para aprobar: <strong className="text-white">{course.evaluation.passingScore} / 100 puntos</strong>
                      </p>
                    </div>

                    {/* External Google Form Link button */}
                    <a
                      href={course.evaluation.externalFormUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-300 border border-slate-700 transition-colors"
                      title="Abrir formulario externo de Google Forms"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-amber-400" />
                      Google Forms Externo
                    </a>
                  </div>

                  {/* Submission result banner if submitted */}
                  {evalSubmitted && (
                    <div className={`mt-6 p-4 rounded-xl border flex items-center justify-between gap-4 ${
                      (evalScore || 0) >= course.evaluation.passingScore
                        ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                        : 'bg-rose-950/40 border-rose-500/40 text-rose-200'
                    }`}>
                      <div className="flex items-center gap-3">
                        {(evalScore || 0) >= course.evaluation.passingScore ? (
                          <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                            <Sparkles className="w-5 h-5" />
                          </div>
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-rose-500/20 flex items-center justify-center text-rose-400 shrink-0">
                            <AlertCircle className="w-5 h-5" />
                          </div>
                        )}
                        <div>
                          <p className="text-sm font-bold">
                            {(evalScore || 0) >= course.evaluation.passingScore
                              ? '¡Felicidades! Has Aprobado la Capacitación'
                              : 'Examen Reprobado (Requiere reintento)'}
                          </p>
                          <p className="text-xs opacity-90">
                            Calificación obtenida: <strong className="text-white text-sm">{evalScore} / 100 pts</strong> (Umbral: {course.evaluation.passingScore} pts).
                          </p>
                        </div>
                      </div>

                      {(evalScore || 0) >= course.evaluation.passingScore ? (
                        <div className="flex items-center gap-2">
                          <button
                            id="btn-view-diploma-eval"
                            onClick={() => setShowDiplomaModal(true)}
                            className="flex items-center gap-1.5 px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-xl text-xs font-bold shadow-lg transition-all"
                            title="Ver documento oficial de diploma con campos editables"
                          >
                            <Award className="w-4 h-4" />
                            Ver Diploma Oficial
                          </button>
                          <button
                            id="btn-download-diploma-eval"
                            onClick={handleDownloadDiploma}
                            className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-lg transition-all"
                          >
                            <Download className="w-4 h-4" />
                            Descargar PDF
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => {
                            setEvalSubmitted(false);
                            setEvalScore(null);
                          }}
                          className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-bold"
                        >
                          Reintentar Examen
                        </button>
                      )}
                    </div>
                  )}

                  {/* Interactive Questions Form */}
                  <div className="mt-6 space-y-6">
                    {evaluationQuestions.map((q, qIndex) => (
                      <div key={qIndex} className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                        <p className="text-sm font-semibold text-slate-200 mb-3">
                          {q.question}
                        </p>
                        <div className="space-y-2">
                          {q.options.map((opt, optIndex) => {
                            const isSelected = userAnswers[qIndex] === optIndex;
                            return (
                              <label
                                key={optIndex}
                                className={`flex items-start gap-3 p-3 rounded-lg border text-xs cursor-pointer transition-all ${
                                  isSelected
                                    ? 'bg-indigo-950/60 border-indigo-500 text-white'
                                    : 'bg-slate-900 border-slate-800/80 text-slate-300 hover:bg-slate-800/50'
                                }`}
                              >
                                <input
                                  type="radio"
                                  name={`question-${qIndex}`}
                                  checked={isSelected}
                                  onChange={() => {
                                    if (!evalSubmitted) {
                                      setUserAnswers(prev => ({ ...prev, [qIndex]: optIndex }));
                                    }
                                  }}
                                  disabled={evalSubmitted}
                                  className="mt-0.5 text-indigo-600 focus:ring-indigo-500"
                                />
                                <span className="leading-relaxed">{opt}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    ))}

                    {!evalSubmitted && (
                      <div className="pt-2 flex justify-end">
                        <button
                          id="btn-submit-eval"
                          onClick={handleSubmitEvaluation}
                          className="px-6 py-2.5 bg-gradient-to-r from-indigo-600 to-amber-500 hover:from-indigo-500 hover:to-amber-400 text-white font-bold rounded-xl text-xs shadow-lg transition-all"
                        >
                          Enviar y Calificar Evaluación
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Lessons Curriculum Navigation (1 col) */}
          <div className="flex flex-col overflow-y-auto bg-slate-900 p-4 sm:p-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Plan de Estudio
              </span>
              <span className="text-xs text-slate-400">
                {completedLessonIds.length} / {totalLessons} vistas
              </span>
            </div>

            {/* List of lessons */}
            <div className="mt-3 space-y-2 flex-1">
              {course.lessons.map((lesson, idx) => {
                const isCurrent = idx === selectedLessonIndex && !showEvaluationView;
                const isCompleted = completedLessonIds.includes(lesson.id);

                return (
                  <button
                    key={lesson.id}
                    id={`btn-lesson-${idx}`}
                    onClick={() => {
                      setSelectedLessonIndex(idx);
                      setShowEvaluationView(false);
                    }}
                    className={`w-full text-left p-3 rounded-xl border transition-all flex items-start gap-3 ${
                      isCurrent
                        ? 'bg-indigo-950/70 border-indigo-500/80 text-white shadow-sm'
                        : 'bg-slate-950/50 border-slate-800/80 text-slate-300 hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="mt-0.5 shrink-0">
                      {isCompleted ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      ) : isCurrent ? (
                        <Play className="w-4 h-4 text-indigo-400 fill-indigo-400" />
                      ) : (
                        <Circle className="w-4 h-4 text-slate-600" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] text-slate-400 font-medium">
                          Módulo {idx + 1}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          {lesson.durationMinutes} min
                        </span>
                      </div>
                      <p className="text-xs font-semibold truncate text-slate-200 mt-0.5">
                        {lesson.title}
                      </p>
                    </div>
                  </button>
                );
              })}

              {/* Evaluation as final curriculum step */}
              <button
                id="btn-curriculum-eval-step"
                onClick={() => setShowEvaluationView(true)}
                className={`w-full text-left p-3 rounded-xl border transition-all flex items-start gap-3 mt-4 ${
                  showEvaluationView
                    ? 'bg-amber-950/60 border-amber-500 text-white'
                    : 'bg-slate-950/40 border-slate-800/80 text-slate-300 hover:bg-slate-800/50'
                }`}
              >
                <div className="mt-0.5 shrink-0">
                  <Award className={`w-4 h-4 ${evalSubmitted && (evalScore || 0) >= 80 ? 'text-emerald-400' : 'text-amber-400'}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] text-amber-400 font-bold uppercase">
                      Certificación
                    </span>
                    {evalSubmitted && (
                      <span className={`text-[10px] font-bold ${
                        (evalScore || 0) >= 80 ? 'text-emerald-400' : 'text-rose-400'
                      }`}>
                        {evalScore}/100 pts
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-semibold truncate text-slate-200 mt-0.5">
                    Evaluación Final de Conocimientos
                  </p>
                </div>
              </button>
            </div>

            {/* Certificate Quick Card if issued */}
            {(existingCert || (evalSubmitted && (evalScore || 0) >= 80)) && (
              <div className="mt-4 p-3 rounded-xl bg-gradient-to-tr from-amber-950/40 via-slate-900 to-indigo-950/50 border border-amber-500/30">
                <div className="flex items-center gap-2 text-amber-400 text-xs font-bold">
                  <Award className="w-4 h-4" />
                  Diploma Oficial Emitido
                </div>
                <p className="text-[11px] text-slate-300 mt-1">
                  Tu acreditación está lista con folio digital verificado.
                </p>
                <div className="mt-2 space-y-1.5">
                  <button
                    onClick={() => setShowDiplomaModal(true)}
                    className="w-full py-1.5 px-3 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-sm"
                  >
                    <Award className="w-3.5 h-3.5" />
                    Ver Diploma Oficial
                  </button>
                  <button
                    onClick={handleDownloadDiploma}
                    className="w-full py-1.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-all"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Descargar PDF
                  </button>
                </div>
              </div>
            )}
          </div>

        </div>

      </div>

      {/* Interactive Official Diploma Document Modal */}
      {showDiplomaModal && (
        <DiplomaModal
          certificate={getOrBuildCertificate()}
          isOpen={showDiplomaModal}
          onClose={() => setShowDiplomaModal(false)}
          canEdit={true}
        />
      )}
    </div>
  );
};
