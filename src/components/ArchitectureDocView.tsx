import React, { useState } from 'react';
import { 
  Database, 
  Network, 
  Code2, 
  ShieldAlert, 
  Copy, 
  Check, 
  Terminal, 
  FileText, 
  Layers, 
  Server, 
  KeyRound, 
  Lock,
  ExternalLink
} from 'lucide-react';

export const ArchitectureDocView: React.FC = () => {
  const [copiedSection, setCopiedSection] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'sql' | 'api' | 'code' | 'security'>('sql');

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(id);
    setTimeout(() => setCopiedSection(null), 2500);
  };

  const sqlSchemaCode = `-- ====================================================================
-- PLATAFORMA LMS TALENTUP ACADEMY BY OPTIMUN TALENT - ESQUEMA RELACIONAL (POSTGRESQL 15+)
-- Arquitectura de Base de Datos para Cursos, Evaluaciones y Certificados
-- ====================================================================

-- 1. Extensiones necesarias para UUIDs y funciones criptográficas
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Enumeradores de Rol y Estados
CREATE TYPE user_role_enum AS ENUM ('ADMIN', 'STUDENT');
CREATE TYPE user_status_enum AS ENUM ('ACTIVE', 'INACTIVE', 'SUSPENDED');
CREATE TYPE enrollment_status_enum AS ENUM ('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED');
CREATE TYPE evaluation_status_enum AS ENUM ('PENDING', 'PASSED', 'FAILED');

-- 3. Tabla: USUARIOS (users)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    role user_role_enum NOT NULL DEFAULT 'STUDENT',
    department VARCHAR(100),
    avatar_url TEXT,
    status user_status_enum NOT NULL DEFAULT 'ACTIVE',
    force_password_change BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Tabla: CURSOS / CAPACITACIONES (courses)
CREATE TABLE courses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(200) NOT NULL,
    subtitle VARCHAR(300),
    description TEXT,
    category VARCHAR(50) NOT NULL,
    duration_hours NUMERIC(5,2) NOT NULL DEFAULT 1.0,
    thumbnail_url TEXT,
    instructor_name VARCHAR(120) NOT NULL,
    instructor_role VARCHAR(120),
    is_published BOOLEAN NOT NULL DEFAULT FALSE,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Tabla: LECCIONES / CONTENIDOS MULTIMEDIA (lessons)
CREATE TABLE lessons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    duration_minutes INT NOT NULL DEFAULT 10,
    video_url TEXT NOT NULL,
    video_provider VARCHAR(30) DEFAULT 'STREAM_S3', -- 'YOUTUBE', 'VIMEO', 'S3_SIGNED'
    order_index INT NOT NULL DEFAULT 1,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_course_lesson_order UNIQUE (course_id, order_index)
);

-- 6. Tabla: CONFIGURACIÓN DE EVALUACIONES (evaluations)
CREATE TABLE evaluations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL UNIQUE REFERENCES courses(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    external_form_url TEXT NOT NULL, -- Enlace a Google Forms
    passing_score NUMERIC(5,2) NOT NULL DEFAULT 80.00, -- Mínimo aprobatorio
    total_questions INT DEFAULT 10,
    webhook_secret VARCHAR(64), -- Token secreto para sincronización de respuestas
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Tabla: INSCRIPCIONES Y PROGRESO (enrollments)
CREATE TABLE enrollments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    status enrollment_status_enum NOT NULL DEFAULT 'NOT_STARTED',
    progress_percentage INT NOT NULL DEFAULT 0 CHECK (progress_percentage BETWEEN 0 AND 100),
    enrolled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    CONSTRAINT uq_user_course_enrollment UNIQUE (user_id, course_id)
);

-- 8. Tabla: REGISTRO DE LECCIONES COMPLETADAS (lesson_progress)
CREATE TABLE lesson_progress (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    enrollment_id UUID NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
    lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_enrollment_lesson UNIQUE (enrollment_id, lesson_id)
);

-- 9. Tabla: RESULTADOS DE EVALUACIONES (evaluation_results)
CREATE TABLE evaluation_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    enrollment_id UUID NOT NULL REFERENCES enrollments(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    evaluation_id UUID NOT NULL REFERENCES evaluations(id) ON DELETE CASCADE,
    score NUMERIC(5,2) NOT NULL CHECK (score BETWEEN 0 AND 100),
    status evaluation_status_enum NOT NULL,
    external_submission_id VARCHAR(100), -- ID de respuesta de Google Forms
    attempt_number INT NOT NULL DEFAULT 1,
    evaluated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Tabla: CERTIFICADOS / DIPLOMAS OFICIALES (certificates)
CREATE TABLE certificates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    certificate_code VARCHAR(50) UNIQUE NOT NULL, -- Ej: OPT-2026-X892
    enrollment_id UUID NOT NULL UNIQUE REFERENCES enrollments(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    student_name VARCHAR(150) NOT NULL,
    course_title VARCHAR(200) NOT NULL,
    score NUMERIC(5,2) NOT NULL,
    duration_hours NUMERIC(5,2) NOT NULL,
    issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
    pdf_storage_url TEXT, -- URL en Cloud Storage / S3
    qr_verification_url TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Índices Estratégicos para Rendimiento
CREATE INDEX idx_enrollments_user ON enrollments(user_id);
CREATE INDEX idx_enrollments_course ON enrollments(course_id);
CREATE INDEX idx_certificates_code ON certificates(certificate_code);
CREATE INDEX idx_evaluation_results_enrollment ON evaluation_results(enrollment_id);
CREATE INDEX idx_lessons_course_order ON lessons(course_id, order_index);`;

  const backendPdfCode = `// ====================================================================
// BACKEND: SERVICIO DE GENERACIÓN DE DIPLOMAS DINÁMICOS EN PDF
// Node.js + Express + PDFKit (o compatible con Serverless / Docker)
// ====================================================================

import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import { Request, Response } from 'express';
import { db } from '../db'; // Conexión a Base de Datos PostgreSQL

interface CertificateData {
  certificateCode: string;
  studentName: string;
  courseTitle: string;
  durationHours: number;
  score: number;
  issueDate: string;
  instructorName: string;
}

export async function generateCertificatePdfController(req: Request, res: Response) {
  try {
    const { certificateId } = req.params;
    const userId = req.user.id; // Del middleware de autenticación JWT

    // 1. Consultar certificado con validación de permisos
    const certQuery = \`
      SELECT 
        c.certificate_code AS "certificateCode",
        c.student_name AS "studentName",
        c.course_title AS "courseTitle",
        c.duration_hours AS "durationHours",
        c.score,
        TO_CHAR(c.issue_date, 'DD "de" TMMonth "de" YYYY') AS "issueDate",
        co.instructor_name AS "instructorName"
      FROM certificates c
      INNER JOIN courses co ON co.id = c.course_id
      WHERE c.id = $1 AND (c.user_id = $2 OR $3 = 'ADMIN')
    \`;
    const result = await db.query(certQuery, [certificateId, userId, req.user.role]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Certificado no encontrado o no autorizado' });
    }

    const cert: CertificateData = result.rows[0];

    // 2. Generar código QR para verificación pública
    const verifyUrl = \`https://optimumtalent.com/verify/\${cert.certificateCode}\`;
    const qrDataUrl = await QRCode.toDataURL(verifyUrl, { width: 90, margin: 1 });

    // 3. Crear documento PDFKit en orientación Horizontal (A4 Landscape)
    const doc = new PDFDocument({
      layout: 'landscape',
      size: 'A4',
      margins: { top: 0, bottom: 0, left: 0, right: 0 }
    });

    const filename = \`Certificado_OptimumTalent_\${cert.certificateCode}.pdf\`;

    // 4. Configurar cabeceras de respuesta HTTP
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', \`attachment; filename="\${filename}"\`);

    // Conectar el stream del PDF directamente a la respuesta
    doc.pipe(res);

    const docWidth = 841.89;  // A4 ancho en puntos
    const docHeight = 595.28; // A4 alto en puntos

    // Fondo marfil sutil
    doc.rect(0, 0, docWidth, docHeight).fill('#fafbfe');

    // Marco exterior Azul Marino Corporativo
    doc.rect(25, 25, docWidth - 50, docHeight - 50)
       .lineWidth(5)
       .stroke('#0f172a');

    // Marco interior Dorado Elegante
    doc.rect(34, 34, docWidth - 68, docHeight - 68)
       .lineWidth(1.5)
       .stroke('#d97706');

    // Encabezado Corporativo
    doc.font('Helvetica-Bold')
       .fontSize(24)
       .fillColor('#0f172a')
       .text('TALENTUP ACADEMY BY OPTIMUN TALENT', 0, 75, { align: 'center' });

    doc.font('Helvetica')
       .fontSize(10)
       .fillColor('#64748b')
       .text('PLATAFORMA CORPORATIVA DE CAPACITACIÓN & DESARROLLO EJECUTIVO', 0, 105, { align: 'center' });

    // Título Central del Diploma
    doc.font('Times-Bold')
       .fontSize(30)
       .fillColor('#1e293b')
       .text('CERTIFICADO DE EXCELENCIA & APROBACIÓN', 0, 150, { align: 'center' });

    doc.font('Helvetica-Oblique')
       .fontSize(12)
       .fillColor('#475569')
       .text('El Comité Académico y de Certificación de TalentUp Academy by Optimun Talent otorga la presente distinción a:', 0, 195, { align: 'center' });

    // Nombre del Estudiante (Destacado)
    doc.font('Times-Bold')
       .fontSize(32)
       .fillColor('#0f172a')
       .text(cert.studentName.toUpperCase(), 0, 230, { align: 'center' });

    // Texto de Acreditación y Curso
    doc.font('Helvetica')
       .fontSize(12)
       .fillColor('#334155')
       .text('Por haber completado con éxito el 100% del plan de estudios y aprobado la evaluación oficial de:', 0, 280, { align: 'center' });

    doc.font('Helvetica-Bold')
       .fontSize(20)
       .fillColor('#4f46e5')
       .text(\`"\${cert.courseTitle}"\`, 0, 310, { align: 'center' });

    doc.font('Helvetica')
       .fontSize(11)
       .fillColor('#64748b')
       .text(\`Carga horaria: \${cert.durationHours} horas pedagógicas | Calificación oficial obtenida: \${cert.score} / 100 pts\`, 0, 345, { align: 'center' });

    // Código QR Dinámico en la esquina inferior izquierda
    const qrBuffer = Buffer.from(qrDataUrl.split(',')[1], 'base64');
    doc.image(qrBuffer, 65, docHeight - 145, { width: 75 });

    doc.font('Helvetica')
       .fontSize(7.5)
       .fillColor('#64748b')
       .text('Escanear para verificar autenticidad', 60, docHeight - 65, { width: 85, align: 'center' });

    // Firmas de Autoridad
    // Firma 1: Gerente General
    doc.moveTo(250, docHeight - 110).lineTo(430, docHeight - 110).lineWidth(1).stroke('#94a3b8');
    doc.font('Helvetica-Bold').fontSize(11).fillColor('#0f172a').text('Lic. Hector Suazo', 250, docHeight - 100, { width: 180, align: 'center' });
    doc.font('Helvetica-Bold').fontSize(9).fillColor('#000000').text('Gerente General', 250, docHeight - 85, { width: 180, align: 'center' });

    // Firma 2: Instructor Titular
    doc.moveTo(docWidth - 430, docHeight - 110).lineTo(docWidth - 250, docHeight - 110).lineWidth(1).stroke('#94a3b8');
    doc.font('Helvetica-Bold').fontSize(11).fillColor('#0f172a').text(cert.instructorName, docWidth - 430, docHeight - 100, { width: 180, align: 'center' });
    doc.font('Helvetica').fontSize(9).fillColor('#64748b').text('Especialista e Instructor Líder', docWidth - 430, docHeight - 85, { width: 180, align: 'center' });

    // Pie de página con Folio Hash y Fecha
    doc.font('Courier-Bold')
       .fontSize(9)
       .fillColor('#334155')
       .text(\`FOLIO REGISTRAL: \${cert.certificateCode} | FECHA: \${cert.issueDate}\`, 0, docHeight - 45, { align: 'center' });

    // Finalizar el documento
    doc.end();

  } catch (error) {
    console.error('Error generando diploma PDF:', error);
    res.status(500).json({ error: 'Fallo interno al compilar el certificado' });
  }
}`;

  const securityGuidelines = `## ARQUITECTURA DE SEGURIDAD Y DESPLIEGUE - TALENTUP ACADEMY BY OPTIMUN TALENT

### 1. Modelo de Autenticación y Autorización (JWT + RBAC)
* **Tokens Seguros:**
  - \`Access Token\`: firmado con algoritmo \`RS256\` (clave asimétrica) o \`HS256\` con secret de alta entropía. Expiración estricta de 15 minutos.
  - \`Refresh Token\`: vida útil de 7 días, almacenado exclusivamente en una cookie \`HttpOnly\`, \`Secure\`, \`SameSite=Strict\`, para mitigar ataques XSS.
* **Middleware de Roles (RBAC):**
  - Decorador \`@RequireRole(['ADMIN'])\` aplicado a rutas sensibles (altas de usuarios, publicación de capacitaciones, auditoría).
  - Cada endpoint valida la concordancia de pertenencia (\`req.user.id === resource.userId\` o rol \`ADMIN\`).

### 2. Protección de Contenidos Multimedia (Videos sin Descarga No Autorizada)
* **URLs Firmadas (Signed URLs):**
  - Los videos no se almacenan como archivos estáticos públicos.
  - Se utilizan buckets privados en **AWS S3** o **Google Cloud Storage** con distribución mediante CDN (**CloudFront** o **Cloudflare Stream**).
  - El backend genera URLs firmadas temporales con un TTL de 60 a 120 minutos (\`AWS.CloudFront.Signer\`).
* **Streaming HLS (HTTP Live Streaming):**
  - Los videos se transcodifican en trozos \`.ts\` con lista de reproducción \`.m3u8\`.
  - Dificulta la piratería o descarga directa en comparación con archivos crudos \`.mp4\`.

### 3. Integración Segura con Google Forms & Webhooks
* **Sincronización Automatizada:**
  - Cada formulario de Google incluye un script de Google Apps Script (\`onFormSubmit\`).
  - Al recibir una respuesta con el correo del estudiante y el puntaje, el Apps Script emite un \`POST\` al webhook del LMS:
    \`POST /api/v1/webhooks/google-forms\`
  - La petición incluye un encabezado \`X-Hub-Signature-256\` calculado mediante HMAC-SHA256 con la clave secreta compartida de la evaluación (\`evaluations.webhook_secret\`).
  - Si el puntaje es \`>= passing_score\` y el avance es \`100%\`, el backend crea atómicamente el registro en \`certificates\`.

### 4. Despliegue en Producción y Alta Disponibilidad
* **Contenedores:** Dockerfile multi-stage con Node.js 20 LTS Alpine.
* **Base de Datos:** PostgreSQL administrado (Amazon RDS / Google Cloud SQL) con réplica de lectura y copias de seguridad automáticas con retención de 30 días.
* **Headers de Seguridad:** Implementación de \`Helmet\`:
  - \`Content-Security-Policy\` estricto para controlar orígenes de iframes (Google Forms, YouTube, Vimeo).
  - \`HSTS\` (Strict-Transport-Security) forzando HTTPS permanente.`;

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Blueprint Header */}
      <div className="bg-slate-900 text-white p-6 sm:p-8 rounded-3xl border border-slate-800 shadow-xl">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold border border-amber-500/30 mb-3">
          <Layers className="w-4 h-4" />
          Blueprint Técnico & Arquitectura de Software
        </div>
        <h1 className="text-2xl sm:text-3xl font-black">
          Especificación de Arquitectura: TalentUp Academy by Optimun Talent
        </h1>
        <p className="text-slate-400 text-sm mt-2 max-w-3xl leading-relaxed">
          Documento técnico estructurado para el equipo de desarrollo e ingeniería. Incluye el modelo relacional SQL (PostgreSQL), la matriz de endpoints RESTful, el servicio backend en Node.js para generación de certificados PDF y las directivas de seguridad para roles, videos y webhooks.
        </p>

        {/* Blueprint sub-nav */}
        <div className="mt-6 flex flex-wrap gap-2">
          <button
            onClick={() => setActiveTab('sql')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'sql'
                ? 'bg-amber-500 text-slate-950 shadow-md font-extrabold'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Database className="w-4 h-4" />
            1. Modelo Relacional SQL (E/R)
          </button>
          <button
            onClick={() => setActiveTab('api')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'api'
                ? 'bg-amber-500 text-slate-950 shadow-md font-extrabold'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Network className="w-4 h-4" />
            2. Endpoints RESTful & Flujos
          </button>
          <button
            onClick={() => setActiveTab('code')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'code'
                ? 'bg-amber-500 text-slate-950 shadow-md font-extrabold'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <Code2 className="w-4 h-4" />
            3. Snippet Backend PDF (Node.js)
          </button>
          <button
            onClick={() => setActiveTab('security')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              activeTab === 'security'
                ? 'bg-amber-500 text-slate-950 shadow-md font-extrabold'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            <ShieldAlert className="w-4 h-4" />
            4. Seguridad, Videos & Despliegue
          </button>
        </div>
      </div>

      {/* TAB 1: SQL SCHEMA */}
      {activeTab === 'sql' && (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-lg">
          <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-300 text-xs font-mono">
              <Terminal className="w-4 h-4 text-emerald-400" />
              <span>schema_optimum_talent.sql (PostgreSQL 15+)</span>
            </div>
            <button
              onClick={() => handleCopy(sqlSchemaCode, 'sql')}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold transition-colors"
            >
              {copiedSection === 'sql' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedSection === 'sql' ? '¡Copiado!' : 'Copiar DDL SQL'}
            </button>
          </div>
          <div className="p-4 overflow-x-auto max-h-[600px] text-xs font-mono text-emerald-300/90 leading-relaxed">
            <pre>{sqlSchemaCode}</pre>
          </div>
        </div>
      )}

      {/* TAB 2: REST API ENDPOINTS */}
      {activeTab === 'api' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-200">
              <h3 className="font-bold text-base text-slate-900">
                Matriz de Endpoints RESTful de TalentUp Academy by Optimun Talent
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Arquitectura de servicios dividida por dominio funcional y controles RBAC.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-4">Método</th>
                    <th className="py-3 px-4">Ruta API</th>
                    <th className="py-3 px-4">Rol Requerido</th>
                    <th className="py-3 px-4">Descripción Funcional</th>
                    <th className="py-3 px-4">Payload / Respuesta Clave</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                  {/* Auth */}
                  <tr className="hover:bg-slate-50">
                    <td className="py-3 px-4"><span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-bold">POST</span></td>
                    <td className="py-3 px-4 font-bold text-slate-800">/api/v1/auth/login</td>
                    <td className="py-3 px-4"><span className="text-slate-500 font-sans">Público</span></td>
                    <td className="py-3 px-4 font-sans text-slate-600">Autenticación con credenciales generadas</td>
                    <td className="py-3 px-4 text-slate-500">&#123; email, password &#125; &rarr; JWT + User</td>
                  </tr>
                  <tr className="hover:bg-slate-50">
                    <td className="py-3 px-4"><span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-bold">POST</span></td>
                    <td className="py-3 px-4 font-bold text-slate-800">/api/v1/auth/refresh</td>
                    <td className="py-3 px-4"><span className="text-slate-500 font-sans">Público (Cookie)</span></td>
                    <td className="py-3 px-4 font-sans text-slate-600">Rotación de Access Token mediante Refresh Token</td>
                    <td className="py-3 px-4 text-slate-500">Cookie HttpOnly &rarr; new token</td>
                  </tr>
                  {/* Admin User Management */}
                  <tr className="hover:bg-slate-50">
                    <td className="py-3 px-4"><span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">POST</span></td>
                    <td className="py-3 px-4 font-bold text-indigo-700">/api/v1/admin/users</td>
                    <td className="py-3 px-4"><span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold font-sans">ADMIN</span></td>
                    <td className="py-3 px-4 font-sans text-slate-600">Alta de colaborador con contraseña provisoria</td>
                    <td className="py-3 px-4 text-slate-500">&#123; fullName, email, department, role &#125;</td>
                  </tr>
                  <tr className="hover:bg-slate-50">
                    <td className="py-3 px-4"><span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold">PATCH</span></td>
                    <td className="py-3 px-4 font-bold text-indigo-700">/api/v1/admin/users/:id/status</td>
                    <td className="py-3 px-4"><span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold font-sans">ADMIN</span></td>
                    <td className="py-3 px-4 font-sans text-slate-600">Dar de baja temporal o reactivar usuario</td>
                    <td className="py-3 px-4 text-slate-500">&#123; status: 'ACTIVE' | 'INACTIVE' &#125;</td>
                  </tr>
                  {/* Courses */}
                  <tr className="hover:bg-slate-50">
                    <td className="py-3 px-4"><span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">POST</span></td>
                    <td className="py-3 px-4 font-bold text-indigo-700">/api/v1/courses</td>
                    <td className="py-3 px-4"><span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold font-sans">ADMIN</span></td>
                    <td className="py-3 px-4 font-sans text-slate-600">Crear curso con metadatos y duración</td>
                    <td className="py-3 px-4 text-slate-500">&#123; title, category, durationHours, ... &#125;</td>
                  </tr>
                  <tr className="hover:bg-slate-50">
                    <td className="py-3 px-4"><span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">POST</span></td>
                    <td className="py-3 px-4 font-bold text-indigo-700">/api/v1/courses/:id/lessons</td>
                    <td className="py-3 px-4"><span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold font-sans">ADMIN</span></td>
                    <td className="py-3 px-4 font-sans text-slate-600">Agregar lección con video multimedia vinculado</td>
                    <td className="py-3 px-4 text-slate-500">&#123; title, videoUrl, durationMinutes &#125;</td>
                  </tr>
                  <tr className="hover:bg-slate-50">
                    <td className="py-3 px-4"><span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">POST</span></td>
                    <td className="py-3 px-4 font-bold text-indigo-700">/api/v1/courses/:id/evaluation</td>
                    <td className="py-3 px-4"><span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold font-sans">ADMIN</span></td>
                    <td className="py-3 px-4 font-sans text-slate-600">Vincular formulario de Google Forms y nota de corte</td>
                    <td className="py-3 px-4 text-slate-500">&#123; externalFormUrl, passingScore: 80 &#125;</td>
                  </tr>
                  {/* Student Classroom & Progress */}
                  <tr className="hover:bg-slate-50">
                    <td className="py-3 px-4"><span className="px-2 py-0.5 rounded bg-purple-100 text-purple-800 font-bold">GET</span></td>
                    <td className="py-3 px-4 font-bold text-slate-800">/api/v1/student/enrollments</td>
                    <td className="py-3 px-4"><span className="text-slate-600 font-sans">STUDENT</span></td>
                    <td className="py-3 px-4 font-sans text-slate-600">Catálogo personal de capacitaciones asignadas</td>
                    <td className="py-3 px-4 text-slate-500">Array de cursos y progreso %</td>
                  </tr>
                  <tr className="hover:bg-slate-50">
                    <td className="py-3 px-4"><span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">POST</span></td>
                    <td className="py-3 px-4 font-bold text-slate-800">/api/v1/enrollments/:id/lessons/:lessonId/complete</td>
                    <td className="py-3 px-4"><span className="text-slate-600 font-sans">STUDENT</span></td>
                    <td className="py-3 px-4 font-sans text-slate-600">Registrar lección vista y recalcular % de avance</td>
                    <td className="py-3 px-4 text-slate-500">&#123; progressPercentage: 100 &#125;</td>
                  </tr>
                  {/* Evaluation Webhook / Submit */}
                  <tr className="hover:bg-slate-50">
                    <td className="py-3 px-4"><span className="px-2 py-0.5 rounded bg-blue-100 text-blue-800 font-bold">POST</span></td>
                    <td className="py-3 px-4 font-bold text-slate-800">/api/v1/webhooks/google-forms</td>
                    <td className="py-3 px-4"><span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold font-sans">HMAC Secret</span></td>
                    <td className="py-3 px-4 font-sans text-slate-600">Recepción de notas desde Google Apps Script</td>
                    <td className="py-3 px-4 text-slate-500">&#123; userEmail, courseId, score &#125;</td>
                  </tr>
                  {/* Certificate */}
                  <tr className="hover:bg-slate-50">
                    <td className="py-3 px-4"><span className="px-2 py-0.5 rounded bg-purple-100 text-purple-800 font-bold">GET</span></td>
                    <td className="py-3 px-4 font-bold text-slate-800">/api/v1/certificates/:id/pdf</td>
                    <td className="py-3 px-4"><span className="text-slate-600 font-sans">Auth User / Admin</span></td>
                    <td className="py-3 px-4 font-sans text-slate-600">Stream binario del diploma generado en PDF</td>
                    <td className="py-3 px-4 text-slate-500">application/pdf (Descarga directa)</td>
                  </tr>
                  <tr className="hover:bg-slate-50">
                    <td className="py-3 px-4"><span className="px-2 py-0.5 rounded bg-purple-100 text-purple-800 font-bold">GET</span></td>
                    <td className="py-3 px-4 font-bold text-slate-800">/api/v1/certificates/verify/:code</td>
                    <td className="py-3 px-4"><span className="text-slate-500 font-sans">Público (QR)</span></td>
                    <td className="py-3 px-4 font-sans text-slate-600">Página de verificación pública de autenticidad</td>
                    <td className="py-3 px-4 text-slate-500">&#123; valid: true, student, course, date &#125;</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CODE SNIPPET (BACKEND PDFKIT) */}
      {activeTab === 'code' && (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-lg">
          <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-300 text-xs font-mono">
              <FileText className="w-4 h-4 text-indigo-400" />
              <span>certificatePdfService.ts (Node.js + Express + PDFKit)</span>
            </div>
            <button
              onClick={() => handleCopy(backendPdfCode, 'code')}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold transition-colors"
            >
              {copiedSection === 'code' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedSection === 'code' ? '¡Copiado!' : 'Copiar Código Node.js'}
            </button>
          </div>
          <div className="p-4 overflow-x-auto max-h-[600px] text-xs font-mono text-indigo-200/90 leading-relaxed">
            <pre>{backendPdfCode}</pre>
          </div>
        </div>
      )}

      {/* TAB 4: SECURITY & DEPLOYMENT */}
      {activeTab === 'security' && (
        <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-6">
          <div className="border-b border-slate-200 pb-4">
            <h3 className="font-bold text-lg text-slate-900">
              Guía de Seguridad, Privacidad de Videos y Despliegue en Producción
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Políticas de autenticación, control de accesos RBAC y almacenamiento de activos multimedia.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200">
              <div className="flex items-center gap-2.5 text-indigo-700 font-bold text-sm mb-3">
                <KeyRound className="w-5 h-5" />
                <span>1. Autenticación y Ciclo de Vida JWT</span>
              </div>
              <ul className="space-y-2 text-xs text-slate-600 leading-relaxed list-disc list-inside">
                <li><strong>Access Token (15 min):</strong> Se envía en encabezado <code className="bg-slate-200 px-1 rounded">Authorization: Bearer</code> para llamadas stateless a la API.</li>
                <li><strong>Refresh Token (7 días):</strong> Resguardado en cookie con atributos <code className="bg-slate-200 px-1 rounded">HttpOnly; Secure; SameSite=Strict</code> para prevenir robo por inyección de scripts (XSS).</li>
                <li><strong>Revocación Inmediata:</strong> Al dar de baja un usuario desde el panel Admin, se incrementa un <code className="bg-slate-200 px-1 rounded">token_version</code> en la base de datos para invalidar sesiones previas al instante.</li>
              </ul>
            </div>

            <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200">
              <div className="flex items-center gap-2.5 text-indigo-700 font-bold text-sm mb-3">
                <Lock className="w-5 h-5" />
                <span>2. Almacenamiento & Streaming Seguro de Videos</span>
              </div>
              <ul className="space-y-2 text-xs text-slate-600 leading-relaxed list-disc list-inside">
                <li><strong>URLs Firmadas (Signed URLs):</strong> Los videos nunca se exponen públicamente. Se generan tokens de acceso temporales con 60 minutos de validez vía AWS CloudFront o Cloudflare Stream.</li>
                <li><strong>Segmentación HLS (HTTP Live Streaming):</strong> Los videos se empaquetan en archivos <code className="bg-slate-200 px-1 rounded">.m3u8</code> y fragmentos <code className="bg-slate-200 px-1 rounded">.ts</code> para impedir descargas directas no autorizadas.</li>
                <li><strong>Marcas de Agua Forenses:</strong> Opcionalmente, se imprime el correo del usuario en el reproductor para disuadir capturas no autorizadas de pantalla.</li>
              </ul>
            </div>

            <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200">
              <div className="flex items-center gap-2.5 text-indigo-700 font-bold text-sm mb-3">
                <Server className="w-5 h-5" />
                <span>3. Integración con Google Forms vía Webhook</span>
              </div>
              <ul className="space-y-2 text-xs text-slate-600 leading-relaxed list-disc list-inside">
                <li><strong>Google Apps Script Trigger:</strong> Se configura un evento <code className="bg-slate-200 px-1 rounded">onFormSubmit</code> en la hoja de cálculo vinculada a Google Forms.</li>
                <li><strong>Firma Criptográfica HMAC:</strong> Cada llamada al webhook del LMS incluye un encabezado <code className="bg-slate-200 px-1 rounded">X-Signature-256</code> con un secreto compartido para verificar que la nota proviene exclusivamente de Google.</li>
                <li><strong>Emisión Atómica de Certificados:</strong> Si la nota es &ge; 80 puntos y las lecciones están al 100%, el sistema genera el código de folio único y habilita la descarga del PDF.</li>
              </ul>
            </div>

            <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200">
              <div className="flex items-center gap-2.5 text-indigo-700 font-bold text-sm mb-3">
                <ShieldAlert className="w-5 h-5" />
                <span>4. Despliegue en Producción & Backup</span>
              </div>
              <ul className="space-y-2 text-xs text-slate-600 leading-relaxed list-disc list-inside">
                <li><strong>Contenedores Docker:</strong> Backend y Frontend encapsulados bajo Docker con proxy inverso Nginx / Cloud Run.</li>
                <li><strong>Base de Datos Relacional:</strong> PostgreSQL 15 en Cloud SQL / Amazon RDS con copias de seguridad continuas y cifrado en reposo (AES-256).</li>
                <li><strong>CORS y Headers Helmet:</strong> Políticas estrictas de <code className="bg-slate-200 px-1 rounded">Content-Security-Policy</code> permitiendo únicamente fuentes legítimas de video y formularios.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
