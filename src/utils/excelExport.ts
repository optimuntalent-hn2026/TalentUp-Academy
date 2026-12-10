import * as XLSX from 'xlsx';
import { Company, User, Course, Certificate, Enrollment } from '../types';

export interface EmployeeDashboardReport {
  user: User;
  course: Course;
  enrollment?: Enrollment;
  certificate?: Certificate;
  progressPercentage: number;
  completedLessons: number;
  totalLessons: number;
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED';
  score?: number;
  evaluationStatus: 'PASSED' | 'FAILED' | 'PENDING' | 'NOT_TAKEN' | 'NONE';
  evaluationDate?: string;
}

export interface CourseStatItem {
  course: Course;
  assignedCount: number;
  completedCount: number;
  inProgressCount: number;
  notStartedCount: number;
  complianceRate: number;
  avgScore: number | null;
  passedCount: number;
  failedCount: number;
}

export interface DashboardExecutiveKPIs {
  companyName: string;
  planDurationLabel: string;
  totalPlanDays: number;
  daysRemaining: number;
  daysElapsed: number;
  percentElapsed: number;
  startDateStr: string;
  expiresAtStr: string;
  globalComplianceRate: number;
  totalAssignedAssignments: number;
  completedAssignments: number;
  inProgressAssignments: number;
  notStartedAssignments: number;
  averageGrade: number;
  gradedReportsCount: number;
  passRate: number;
  passedEvaluationsCount: number;
  failedEvaluationsCount: number;
  totalCertificatesCount: number;
  totalTrainingHoursCompleted: number;
}

// Helper to auto-fit column widths
function autoFitColumns(data: Record<string, any>[]): { wch: number }[] {
  if (!data || data.length === 0) return [];
  const keys = Object.keys(data[0]);
  return keys.map((key) => {
    let maxLen = key.length;
    data.forEach((row) => {
      const val = row[key];
      if (val !== undefined && val !== null) {
        const str = String(val);
        if (str.length > maxLen) {
          maxLen = Math.min(60, str.length);
        }
      }
    });
    return { wch: Math.max(maxLen + 3, 12) };
  });
}

/**
 * 1. Export Full Consolidated Multi-Sheet Excel Workbook
 */
export function exportComprehensiveDashboardExcel(
  company: Company,
  kpis: DashboardExecutiveKPIs,
  perCourseStats: CourseStatItem[],
  reports: EmployeeDashboardReport[],
  certificates: Certificate[]
) {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Resumen Ejecutivo
  const resumenRows = [
    { 'Métrica / Parámetro': 'Empresa Cliente', 'Valor': company.name },
    { 'Métrica / Parámetro': 'Identificador / RFC', 'Valor': company.legalId || 'N/A' },
    { 'Métrica / Parámetro': 'Contacto', 'Valor': `${company.contactName} (${company.email})` },
    { 'Métrica / Parámetro': 'Plan Contratado', 'Valor': `${kpis.planDurationLabel} (${kpis.totalPlanDays} días)` },
    { 'Métrica / Parámetro': 'Fecha Inicio Vigencia', 'Valor': kpis.startDateStr },
    { 'Métrica / Parámetro': 'Fecha Término Vigencia', 'Valor': kpis.expiresAtStr },
    { 'Métrica / Parámetro': 'Días Restantes de Acceso', 'Valor': kpis.daysRemaining },
    { 'Métrica / Parámetro': 'Días Transcurridos', 'Valor': `${kpis.daysElapsed} (${kpis.percentElapsed}%)` },
    { 'Métrica / Parámetro': 'Tasa de Cumplimiento Global', 'Valor': `${kpis.globalComplianceRate}%` },
    { 'Métrica / Parámetro': 'Total Asignaciones Formativas', 'Valor': kpis.totalAssignedAssignments },
    { 'Métrica / Parámetro': 'Capacitaciones Completadas', 'Valor': kpis.completedAssignments },
    { 'Métrica / Parámetro': 'Capacitaciones En Curso', 'Valor': kpis.inProgressAssignments },
    { 'Métrica / Parámetro': 'Capacitaciones Sin Iniciar', 'Valor': kpis.notStartedAssignments },
    { 'Métrica / Parámetro': 'Nota Promedio General del Equipo', 'Valor': `${kpis.averageGrade} / 100 pts` },
    { 'Métrica / Parámetro': 'Total Evaluaciones Rendidas', 'Valor': kpis.gradedReportsCount },
    { 'Métrica / Parámetro': 'Tasa de Aprobación', 'Valor': `${kpis.passRate}%` },
    { 'Métrica / Parámetro': 'Evaluaciones Aprobadas (>= 80 pts)', 'Valor': kpis.passedEvaluationsCount },
    { 'Métrica / Parámetro': 'Evaluaciones Reprobadas (< 80 pts)', 'Valor': kpis.failedEvaluationsCount },
    { 'Métrica / Parámetro': 'Diplomas Oficiales Emitidos', 'Valor': kpis.totalCertificatesCount },
    { 'Métrica / Parámetro': 'Horas Académicas Acumuladas', 'Valor': `${kpis.totalTrainingHoursCompleted} horas` },
    { 'Métrica / Parámetro': 'Fecha Generación de Reporte', 'Valor': new Date().toLocaleString('es-CL') }
  ];
  const wsResumen = XLSX.utils.json_to_sheet(resumenRows);
  wsResumen['!cols'] = autoFitColumns(resumenRows);
  XLSX.utils.book_append_sheet(wb, wsResumen, 'Resumen Ejecutivo');

  // Sheet 2: Rendimiento por Capacitación
  const cursosRows = perCourseStats.map((item) => ({
    'ID Curso': item.course.id,
    'Título de Capacitación': item.course.title,
    'Categoría': item.course.category,
    'Carga Horaria (hrs)': item.course.durationHours,
    'Relator / Instructor': item.course.instructorName,
    'Colaboradores Asignados': item.assignedCount,
    'Completados': item.completedCount,
    'En Curso': item.inProgressCount,
    'Sin Iniciar': item.notStartedCount,
    'Cumplimiento (%)': `${item.complianceRate}%`,
    'Nota Promedio (/100)': item.avgScore !== null ? item.avgScore : 'Pendiente',
    'Aprobados (>=80)': item.passedCount,
    'Reprobados (<80)': item.failedCount
  }));
  const wsCursos = XLSX.utils.json_to_sheet(cursosRows);
  wsCursos['!cols'] = autoFitColumns(cursosRows);
  XLSX.utils.book_append_sheet(wb, wsCursos, 'Por Capacitacion');

  // Sheet 3: Matriz Detallada de Colaboradores
  const matrixRows = reports.map((r) => ({
    'Colaborador': r.user.name,
    'Email': r.user.email,
    'ID / RUT Empleado': r.user.employeeId || 'N/A',
    'Área / Departamento': r.user.department || 'General',
    'Cargo': r.user.jobTitle || 'Colaborador',
    'Capacitación Asignada': r.course.title,
    'Categoría': r.course.category,
    'Horas': r.course.durationHours,
    'Progreso (%)': `${r.progressPercentage}%`,
    'Módulos Completados': r.completedLessons,
    'Módulos Totales': r.totalLessons,
    'Estado Capacitación': r.status === 'COMPLETED' ? 'Completado' : r.status === 'IN_PROGRESS' ? 'En Curso' : 'Sin Iniciar',
    'Nota Oficial (/100)': r.score !== undefined ? r.score : 'Sin Examen',
    'Estado Evaluación': r.evaluationStatus === 'PASSED' ? 'Aprobado' : r.evaluationStatus === 'FAILED' ? 'Reprobado' : r.score !== undefined ? 'Calificado' : 'Pendiente',
    'Fecha de Rendición': r.evaluationDate || 'N/A',
    'Diploma Emitido': r.certificate ? 'Sí' : r.evaluationStatus === 'PASSED' ? 'Acreditado' : 'No',
    'Código Diploma': r.certificate?.certificateCode || 'N/A'
  }));
  const wsMatrix = XLSX.utils.json_to_sheet(matrixRows);
  wsMatrix['!cols'] = autoFitColumns(matrixRows);
  XLSX.utils.book_append_sheet(wb, wsMatrix, 'Matriz Colaboradores');

  // Sheet 4: Diplomas Oficiales
  if (certificates && certificates.length > 0) {
    const certRows = certificates.map((c) => ({
      'Código Verificación': c.certificateCode,
      'Colaborador': c.studentName,
      'Capacitación': c.courseTitle,
      'Empresa': company.name,
      'Fecha Emisión': c.issueDate,
      'Horas Acreditadas': c.durationHours,
      'Calificación Final': `${c.score}/100`,
      'Instructor': c.instructorName,
      'URL Verificación': c.qrVerificationUrl
    }));
    const wsCerts = XLSX.utils.json_to_sheet(certRows);
    wsCerts['!cols'] = autoFitColumns(certRows);
    XLSX.utils.book_append_sheet(wb, wsCerts, 'Diplomas Emitidos');
  }

  const cleanName = company.name.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `Reporte_Integral_Cumplimiento_${cleanName}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(wb, filename);
}

/**
 * 2. Export Rendimiento por Capacitación (Only Courses Breakdown)
 */
export function exportCoursesBreakdownExcel(
  company: Company,
  perCourseStats: CourseStatItem[]
) {
  const wb = XLSX.utils.book_new();

  const rows = perCourseStats.map((item) => ({
    'Capacitación': item.course.title,
    'Categoría / Área': item.course.category,
    'Duración (Horas)': item.course.durationHours,
    'Relator': item.course.instructorName,
    'Colaboradores Asignados': item.assignedCount,
    'Capacitaciones Finalizadas': item.completedCount,
    'En Curso': item.inProgressCount,
    'Sin Iniciar': item.notStartedCount,
    'Tasa de Cumplimiento': `${item.complianceRate}%`,
    'Nota Promedio Obtenida': item.avgScore !== null ? `${item.avgScore} pts` : 'Pendiente',
    'Total Aprobados (>= 80)': item.passedCount,
    'Total Reprobados (< 80)': item.failedCount
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = autoFitColumns(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'Rendimiento Capacitaciones');

  const cleanName = company.name.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `Cumplimiento_Por_Capacitacion_${cleanName}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(wb, filename);
}

/**
 * 3. Export Single Course Details (Course Info + Employees Enrolled)
 */
export function exportSingleCourseExcel(
  company: Company,
  courseStat: CourseStatItem,
  reportsForCourse: EmployeeDashboardReport[]
) {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Resumen del Curso
  const summaryRows = [
    { 'Campo': 'Capacitación', 'Valor': courseStat.course.title },
    { 'Campo': 'Categoría', 'Valor': courseStat.course.category },
    { 'Campo': 'Carga Horaria', 'Valor': `${courseStat.course.durationHours} horas` },
    { 'Campo': 'Relator / Instructor', 'Valor': courseStat.course.instructorName },
    { 'Campo': 'Empresa', 'Valor': company.name },
    { 'Campo': 'Colaboradores Asignados', 'Valor': courseStat.assignedCount },
    { 'Campo': 'Completados', 'Valor': courseStat.completedCount },
    { 'Campo': 'En Curso', 'Valor': courseStat.inProgressCount },
    { 'Campo': 'Sin Iniciar', 'Valor': courseStat.notStartedCount },
    { 'Campo': 'Tasa de Cumplimiento', 'Valor': `${courseStat.complianceRate}%` },
    { 'Campo': 'Nota Promedio', 'Valor': courseStat.avgScore !== null ? `${courseStat.avgScore} / 100 pts` : 'Pendiente' },
    { 'Campo': 'Aprobados (>=80 pts)', 'Valor': courseStat.passedCount },
    { 'Campo': 'Reprobados (<80 pts)', 'Valor': courseStat.failedCount },
    { 'Campo': 'Fecha de Exportación', 'Valor': new Date().toLocaleString('es-CL') }
  ];
  const wsSum = XLSX.utils.json_to_sheet(summaryRows);
  wsSum['!cols'] = autoFitColumns(summaryRows);
  XLSX.utils.book_append_sheet(wb, wsSum, 'Resumen Capacitación');

  // Sheet 2: Lista de Colaboradores en este curso
  const empRows = reportsForCourse.map((r) => ({
    'Colaborador': r.user.name,
    'Email': r.user.email,
    'Área / Departamento': r.user.department || 'General',
    'Cargo': r.user.jobTitle || 'Colaborador',
    'Progreso (%)': `${r.progressPercentage}%`,
    'Módulos Completados': `${r.completedLessons} / ${r.totalLessons}`,
    'Estado': r.status === 'COMPLETED' ? 'Completado' : r.status === 'IN_PROGRESS' ? 'En Curso' : 'Sin Iniciar',
    'Nota Oficial (/100)': r.score !== undefined ? r.score : 'Sin Examen',
    'Resultado': r.evaluationStatus === 'PASSED' ? 'Aprobado' : r.evaluationStatus === 'FAILED' ? 'Reprobado' : 'Pendiente',
    'Fecha Examen': r.evaluationDate || 'N/A',
    'Diploma Emitido': r.certificate ? 'Sí' : r.evaluationStatus === 'PASSED' ? 'Acreditado' : 'No',
    'Código Diploma': r.certificate?.certificateCode || 'N/A'
  }));
  const wsEmp = XLSX.utils.json_to_sheet(empRows);
  wsEmp['!cols'] = autoFitColumns(empRows);
  XLSX.utils.book_append_sheet(wb, wsEmp, 'Colaboradores y Notas');

  const cleanCourse = courseStat.course.title.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 30);
  const filename = `Capacitacion_${cleanCourse}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(wb, filename);
}

/**
 * 4. Export Matriz Detallada (Filtered or All)
 */
export function exportMatrixExcel(
  company: Company,
  reports: EmployeeDashboardReport[],
  filterLabel: string = 'Filtrada'
) {
  const wb = XLSX.utils.book_new();

  const rows = reports.map((r) => ({
    'Colaborador': r.user.name,
    'Email': r.user.email,
    'ID / RUT Empleado': r.user.employeeId || 'N/A',
    'Área / Departamento': r.user.department || 'General',
    'Cargo': r.user.jobTitle || 'Colaborador',
    'Capacitación': r.course.title,
    'Categoría': r.course.category,
    'Duración (Horas)': r.course.durationHours,
    'Avance Lecciones (%)': `${r.progressPercentage}%`,
    'Módulos Hechos': r.completedLessons,
    'Módulos Totales': r.totalLessons,
    'Estado Capacitación': r.status === 'COMPLETED' ? 'Completado' : r.status === 'IN_PROGRESS' ? 'En Curso' : 'Sin Iniciar',
    'Nota / Calificación (/100)': r.score !== undefined ? r.score : 'Sin Examen',
    'Resultado Evaluación': r.evaluationStatus === 'PASSED' ? 'Aprobado' : r.evaluationStatus === 'FAILED' ? 'Reprobado' : r.score !== undefined ? 'Calificado' : 'Pendiente',
    'Fecha de Evaluación': r.evaluationDate || 'N/A',
    'Diploma Emitido': r.certificate ? 'Sí' : r.evaluationStatus === 'PASSED' ? 'Acreditado' : 'No',
    'Código de Diploma': r.certificate?.certificateCode || 'N/A'
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = autoFitColumns(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'Matriz Notas y Cumplimiento');

  const cleanName = company.name.replace(/[^a-zA-Z0-9_-]/g, '_');
  const cleanFilter = filterLabel.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `Matriz_Cumplimiento_${cleanName}_${cleanFilter}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(wb, filename);
}

/**
 * 5. Export Expediente Individual por Colaborador
 */
export function exportIndividualEmployeeExcel(
  company: Company,
  employee: User,
  employeeReports: EmployeeDashboardReport[],
  certificates: Certificate[]
) {
  const wb = XLSX.utils.book_new();

  const graded = employeeReports.filter(r => r.score !== undefined);
  const avgScore = graded.length > 0
    ? Math.round((graded.reduce((s, r) => s + (r.score || 0), 0) / graded.length) * 10) / 10
    : null;
  const completedCount = employeeReports.filter(r => r.status === 'COMPLETED').length;
  const totalHours = employeeReports.filter(r => r.status === 'COMPLETED').reduce((acc, r) => acc + r.course.durationHours, 0);

  // Sheet 1: Perfil del Colaborador
  const profileRows = [
    { 'Dato': 'Nombre Completo', 'Detalle': employee.name },
    { 'Dato': 'Correo Electrónico', 'Detalle': employee.email },
    { 'Dato': 'ID / RUT de Empleado', 'Detalle': employee.employeeId || 'N/A' },
    { 'Dato': 'Área / Departamento', 'Detalle': employee.department || 'General' },
    { 'Dato': 'Cargo', 'Detalle': employee.jobTitle || 'Colaborador' },
    { 'Dato': 'Estado en Plataforma', 'Detalle': employee.status === 'ACTIVE' ? 'Activo' : 'Inactivo' },
    { 'Dato': 'Empresa Cliente', 'Detalle': company.name },
    { 'Dato': 'Total Capacitaciones Asignadas', 'Detalle': employeeReports.length },
    { 'Dato': 'Capacitaciones Completadas', 'Detalle': completedCount },
    { 'Dato': 'Tasa de Cumplimiento Personal', 'Detalle': employeeReports.length > 0 ? `${Math.round((completedCount / employeeReports.length) * 100)}%` : '0%' },
    { 'Dato': 'Promedio General de Calificaciones', 'Detalle': avgScore !== null ? `${avgScore} / 100 pts` : 'Sin evaluaciones' },
    { 'Dato': 'Evaluaciones Rendidas', 'Detalle': graded.length },
    { 'Dato': 'Horas Académicas Realizadas', 'Detalle': `${totalHours} horas` },
    { 'Dato': 'Diplomas Oficiales Emitidos', 'Detalle': certificates.length },
    { 'Dato': 'Fecha de Emisión del Expediente', 'Detalle': new Date().toLocaleString('es-CL') }
  ];
  const wsProfile = XLSX.utils.json_to_sheet(profileRows);
  wsProfile['!cols'] = autoFitColumns(profileRows);
  XLSX.utils.book_append_sheet(wb, wsProfile, 'Expediente Colaborador');

  // Sheet 2: Desglose de Capacitaciones Asignadas
  const coursesRows = employeeReports.map((r) => ({
    'Capacitación': r.course.title,
    'Categoría': r.course.category,
    'Horas': r.course.durationHours,
    'Relator': r.course.instructorName,
    'Avance Lecciones (%)': `${r.progressPercentage}%`,
    'Módulos': `${r.completedLessons} / ${r.totalLessons}`,
    'Estado': r.status === 'COMPLETED' ? 'Completado' : r.status === 'IN_PROGRESS' ? 'En Curso' : 'Sin Iniciar',
    'Calificación Obtenida (/100)': r.score !== undefined ? r.score : 'Sin Examen',
    'Resultado': r.evaluationStatus === 'PASSED' ? 'Aprobado' : r.evaluationStatus === 'FAILED' ? 'Reprobado' : 'Pendiente',
    'Fecha Evaluación': r.evaluationDate || 'N/A',
    'Diploma Emitido': r.certificate ? 'Sí' : r.evaluationStatus === 'PASSED' ? 'Acreditado' : 'No',
    'Código Diploma': r.certificate?.certificateCode || 'N/A'
  }));
  const wsCourses = XLSX.utils.json_to_sheet(coursesRows);
  wsCourses['!cols'] = autoFitColumns(coursesRows);
  XLSX.utils.book_append_sheet(wb, wsCourses, 'Capacitaciones y Notas');

  const cleanEmp = employee.name.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `Expediente_Academico_${cleanEmp}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(wb, filename);
}

/**
 * 6. Export Resumen Ejecutivo & Métricas Card
 */
export function exportExecutiveKpisExcel(
  company: Company,
  kpis: DashboardExecutiveKPIs
) {
  const wb = XLSX.utils.book_new();

  const rows = [
    { 'Indicador Clave': 'Empresa Cliente', 'Valor': company.name },
    { 'Indicador Clave': 'Vigencia de Acceso Contratada', 'Valor': `${kpis.planDurationLabel} (${kpis.totalPlanDays} días)` },
    { 'Indicador Clave': 'Fecha Inicio Vigencia', 'Valor': kpis.startDateStr },
    { 'Indicador Clave': 'Fecha Término Vigencia', 'Valor': kpis.expiresAtStr },
    { 'Indicador Clave': 'Días Restantes de Acceso', 'Valor': `${kpis.daysRemaining} días` },
    { 'Indicador Clave': 'Días Transcurridos', 'Valor': `${kpis.daysElapsed} días (${kpis.percentElapsed}%)` },
    { 'Indicador Clave': 'Tasa de Cumplimiento Global', 'Valor': `${kpis.globalComplianceRate}%` },
    { 'Indicador Clave': 'Total Asignaciones de Capacitación', 'Valor': kpis.totalAssignedAssignments },
    { 'Indicador Clave': 'Capacitaciones Completadas', 'Valor': kpis.completedAssignments },
    { 'Indicador Clave': 'Capacitaciones En Curso', 'Valor': kpis.inProgressAssignments },
    { 'Indicador Clave': 'Capacitaciones Sin Iniciar', 'Valor': kpis.notStartedAssignments },
    { 'Indicador Clave': 'Nota Promedio General del Equipo', 'Valor': `${kpis.averageGrade} / 100 puntos` },
    { 'Indicador Clave': 'Evaluaciones Oficiales Rendidas', 'Valor': kpis.gradedReportsCount },
    { 'Indicador Clave': 'Tasa de Aprobación', 'Valor': `${kpis.passRate}%` },
    { 'Indicador Clave': 'Total Evaluaciones Aprobadas (>= 80)', 'Valor': kpis.passedEvaluationsCount },
    { 'Indicador Clave': 'Total Evaluaciones Reprobadas (< 80)', 'Valor': kpis.failedEvaluationsCount },
    { 'Indicador Clave': 'Total Diplomas Oficiales Obtenidos', 'Valor': kpis.totalCertificatesCount },
    { 'Indicador Clave': 'Horas Académicas Acumuladas', 'Valor': `${kpis.totalTrainingHoursCompleted} horas` },
    { 'Indicador Clave': 'Fecha de Emisión', 'Valor': new Date().toLocaleString('es-CL') }
  ];

  const ws = XLSX.utils.json_to_sheet(rows);
  ws['!cols'] = autoFitColumns(rows);
  XLSX.utils.book_append_sheet(wb, ws, 'Indicadores Ejecutivos');

  const cleanName = company.name.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `KPIs_Cumplimiento_${cleanName}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(wb, filename);
}
