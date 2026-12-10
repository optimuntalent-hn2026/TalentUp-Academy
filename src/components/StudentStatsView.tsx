import React, { useState } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  ReferenceLine,
  Cell,
  PieChart,
  Pie,
  Legend
} from 'recharts';
import { 
  Award, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Download, 
  TrendingUp,
  GraduationCap
} from 'lucide-react';
import { Course, Enrollment, Certificate } from '../types';
import { generateCertificatePDF } from '../utils/pdfGenerator';
import { DiplomaModal } from './DiplomaModal';

interface StudentStatsViewProps {
  courses: Course[];
  enrollments: Enrollment[];
  certificates: Certificate[];
  studentName: string;
}

export const StudentStatsView: React.FC<StudentStatsViewProps> = ({
  courses,
  enrollments,
  certificates,
  studentName,
}) => {
  const [selectedDiplomaCert, setSelectedDiplomaCert] = useState<Certificate | null>(null);

  // Compute analytics
  const totalEnrolled = enrollments.length;
  const completedCourses = enrollments.filter(e => e.status === 'COMPLETED').length;
  const inProgressCourses = enrollments.filter(e => e.status === 'IN_PROGRESS').length;
  
  const evaluatedEnrollments = enrollments.filter(e => typeof e.evaluationScore === 'number');
  const passedCount = enrollments.filter(e => e.evaluationStatus === 'PASSED').length;
  const failedCount = enrollments.filter(e => e.evaluationStatus === 'FAILED').length;
  const pendingEvaluationCount = totalEnrolled - (passedCount + failedCount);

  const averageScore = evaluatedEnrollments.length > 0
    ? Math.round(evaluatedEnrollments.reduce((acc, curr) => acc + (curr.evaluationScore || 0), 0) / evaluatedEnrollments.length)
    : 0;

  // Chart 1 Data: Scores by Course
  const scoresChartData = enrollments.map(enr => {
    const course = courses.find(c => c.id === enr.courseId);
    return {
      courseName: course ? (course.title.length > 25 ? course.title.substring(0, 22) + '...' : course.title) : 'Curso',
      fullTitle: course?.title || '',
      score: enr.evaluationScore ?? 0,
      passingScore: course?.evaluation.passingScore || 80,
      status: enr.evaluationStatus || 'PENDING',
      hasTakenEval: typeof enr.evaluationScore === 'number',
    };
  });

  // Chart 2 Data: Status Distribution (Donut)
  const statusPieData = [
    { name: 'Aprobadas', value: passedCount, color: '#10b981' },
    { name: 'Reprobadas', value: failedCount, color: '#f43f5e' },
    { name: 'En Progreso', value: inProgressCourses, color: '#6366f1' },
  ].filter(item => item.value > 0);

  const handleDownloadCert = (courseId: string) => {
    const cert = certificates.find(c => c.courseId === courseId);
    if (cert) {
      generateCertificatePDF(cert);
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Top Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold tracking-wider uppercase text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-100">
            Módulo Analítico Individual
          </span>
          <h1 className="text-2xl font-black text-slate-900 mt-2">
            Rendimiento & Calificaciones de {studentName}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Registro consolidado de progreso lectivo, evaluaciones rendidas y emisión de diplomas.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-50 px-4 py-2.5 rounded-xl border border-slate-200">
          <GraduationCap className="w-5 h-5 text-indigo-600" />
          <div className="text-right">
            <span className="text-xs text-slate-500 block">Certificados Obtenidos</span>
            <span className="text-lg font-bold text-slate-800">{certificates.length} Acreditados</span>
          </div>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Capacitaciones Tomadas</span>
            <span className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">{totalEnrolled}</span>
            <span className="text-xs text-slate-500">inscripciones</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            {completedCourses} completadas ({Math.round((completedCourses / (totalEnrolled || 1)) * 100)}%)
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Cursos Aprobados</span>
            <span className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-emerald-600">{passedCount}</span>
            <span className="text-xs text-slate-500">evaluaciones</span>
          </div>
          <p className="text-[11px] text-emerald-600 font-medium mt-1">
            Nota &ge; 80 pts requerida
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Cursos Reprobados</span>
            <span className="p-2 rounded-lg bg-rose-50 text-rose-600">
              <XCircle className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-rose-600">{failedCount}</span>
            <span className="text-xs text-slate-500">para reintento</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Requiere rendir nuevo examen
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Promedio Obtenido</span>
            <span className="p-2 rounded-lg bg-amber-50 text-amber-600">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-slate-900">{averageScore}</span>
            <span className="text-xs text-slate-500">/ 100 pts</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            En {evaluatedEnrollments.length} evaluaciones rendidas
          </p>
        </div>
      </div>

      {/* Visual Charts: Recharts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Chart 1: Scores per Course (2 cols) */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Puntuaciones Obtenidas por Evaluación
              </h2>
              <p className="text-xs text-slate-500">
                Línea roja discontinua indica el puntaje mínimo de aprobación (80 puntos)
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="flex items-center gap-1.5 text-emerald-700 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Aprobado (&ge;80)
              </span>
              <span className="flex items-center gap-1.5 text-rose-700 font-medium">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span> Reprobado (&lt;80)
              </span>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={scoresChartData}
                margin={{ top: 20, right: 20, left: -10, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="courseName" 
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickLine={false}
                  axisLine={{ stroke: '#e2e8f0' }}
                />
                <YAxis 
                  domain={[0, 100]} 
                  ticks={[0, 20, 40, 60, 80, 100]}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickLine={false}
                  axisLine={{ stroke: '#e2e8f0' }}
                />
                <Tooltip
                  formatter={(value: any) => [`${value} / 100 pts`, 'Calificación']}
                  labelFormatter={(label: any) => `Curso: ${label}`}
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '12px',
                    border: 'none',
                    padding: '8px 12px'
                  }}
                />
                {/* Reference Line for Passing Grade */}
                <ReferenceLine 
                  y={80} 
                  stroke="#ef4444" 
                  strokeDasharray="4 4" 
                  label={{ 
                    value: 'Mínimo Aprobatorio (80)', 
                    position: 'top', 
                    fill: '#ef4444', 
                    fontSize: 10,
                    fontWeight: 'bold' 
                  }} 
                />
                <Bar dataKey="score" radius={[6, 6, 0, 0]} maxBarSize={48}>
                  {scoresChartData.map((entry, index) => {
                    let fillColor = '#94a3b8'; // default gray if pending
                    if (entry.hasTakenEval) {
                      fillColor = entry.score >= 80 ? '#10b981' : '#f43f5e';
                    }
                    return <Cell key={`cell-${index}`} fill={fillColor} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Donut Status Breakdown (1 col) */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Distribución de Estado
            </h2>
            <p className="text-xs text-slate-500">
              Relación de cursos aprobados, reprobados y en progreso
            </p>
          </div>

          <div className="h-52 w-full flex items-center justify-center my-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusPieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={75}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {statusPieData.map((entry, index) => (
                    <Cell key={`pie-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  formatter={(val: any, name: any) => [`${val} curso(s)`, name]}
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '12px',
                    border: 'none',
                  }}
                />
                <Legend 
                  verticalAlign="bottom" 
                  height={36} 
                  iconType="circle"
                  formatter={(val) => <span className="text-xs text-slate-600">{val}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-xs text-slate-600">
            <p className="font-semibold text-slate-800">Estatus Académico:</p>
            <p className="mt-0.5">
              {passedCount} de {totalEnrolled} cursos con certificado emitido y acreditado.
            </p>
          </div>
        </div>

      </div>

      {/* Detailed Table: Academic Record */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Registro Histórico de Capacitaciones & Evaluaciones
            </h2>
            <p className="text-xs text-slate-500">
              Historial detallado de avance, fecha de examen, nota final y descarga de diploma
            </p>
          </div>
          <div className="text-xs text-slate-400">
            Total {enrollments.length} programas registrados
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-6">Capacitación</th>
                <th className="py-3.5 px-4">Avance Lecciones</th>
                <th className="py-3.5 px-4">Fecha Examen</th>
                <th className="py-3.5 px-4">Calificación</th>
                <th className="py-3.5 px-4">Estado Final</th>
                <th className="py-3.5 px-6 text-right">Diploma PDF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {enrollments.map((enr) => {
                const course = courses.find(c => c.id === enr.courseId);
                const isPassed = enr.evaluationStatus === 'PASSED';
                const isFailed = enr.evaluationStatus === 'FAILED';
                const isPending = !enr.evaluationStatus || enr.evaluationStatus === 'PENDING';
                const hasCert = certificates.some(cert => cert.courseId === enr.courseId);

                return (
                  <tr key={enr.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-4 px-6">
                      <p className="font-bold text-slate-900">{course?.title || 'Curso Desconocido'}</p>
                      <p className="text-xs text-slate-500">{course?.category} &bull; {course?.durationHours} hrs lectivas</p>
                    </td>

                    <td className="py-4 px-4">
                      <div className="w-28">
                        <div className="flex justify-between text-xs font-semibold mb-1 text-slate-700">
                          <span>{enr.progressPercentage}%</span>
                          <span className="text-slate-400 text-[11px]">{enr.completedLessonIds.length}/{course?.lessons.length}</span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                          <div 
                            className={`h-1.5 rounded-full ${enr.progressPercentage === 100 ? 'bg-emerald-500' : 'bg-indigo-600'}`}
                            style={{ width: `${enr.progressPercentage}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-4 text-xs text-slate-600">
                      {enr.evaluationDate || <span className="text-slate-400 italic">Pendiente</span>}
                    </td>

                    <td className="py-4 px-4">
                      {typeof enr.evaluationScore === 'number' ? (
                        <div className="flex items-baseline gap-1">
                          <span className={`text-base font-black ${isPassed ? 'text-emerald-600' : 'text-rose-600'}`}>
                            {enr.evaluationScore}
                          </span>
                          <span className="text-xs text-slate-400">/ 100</span>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400 italic">Sin rendir</span>
                      )}
                    </td>

                    <td className="py-4 px-4">
                      {isPassed && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Aprobado
                        </span>
                      )}
                      {isFailed && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-100 text-rose-800">
                          <XCircle className="w-3.5 h-3.5" /> Reprobado
                        </span>
                      )}
                      {isPending && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                          <Clock className="w-3.5 h-3.5" /> En Curso
                        </span>
                      )}
                    </td>

                    <td className="py-4 px-6 text-right">
                      {isPassed && hasCert ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            id={`btn-view-stats-diploma-${enr.courseId}`}
                            onClick={() => {
                              const cert = certificates.find(c => c.courseId === enr.courseId);
                              if (cert) setSelectedDiplomaCert(cert);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-amber-900 bg-amber-400 hover:bg-amber-300 transition-colors shadow-sm"
                            title="Ver documento oficial de diploma"
                          >
                            <Award className="w-3.5 h-3.5" />
                            Ver Diploma
                          </button>
                          <button
                            id={`btn-download-cert-${enr.courseId}`}
                            onClick={() => handleDownloadCert(enr.courseId)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 transition-colors shadow-sm"
                            title="Descargar Diploma en PDF"
                          >
                            <Download className="w-3.5 h-3.5" />
                            PDF
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400 italic">
                          {isFailed ? 'Requiere reintento' : 'No disponible'}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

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
