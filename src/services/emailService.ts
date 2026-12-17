import emailjs from '@emailjs/browser';

export const EMAILJS_SERVICE_ID = 'service_jn3ty0z';
export const EMAILJS_TEMPLATE_ID = 'template_1jo57yf';
export const EMAILJS_PUBLIC_KEY = 'obc3VNdGfFgw8pKwb';
export const PLATFORM_URL = 'https://optimuntalent-hn2026.github.io/TalentUp-Academy/';

emailjs.init({
  publicKey: EMAILJS_PUBLIC_KEY,
});

export interface EmailTemplateParams {
  to_email: string;
  user_name: string;
  subject: string;
  message: string;
}

export interface EmailSendResult {
  success: boolean;
  error?: string;
}

/**
 * Envía un correo automático vía @emailjs/browser sin bloquear el flujo principal.
 * Siempre captura errores internamente y devuelve un objeto EmailSendResult.
 */
export async function sendAutomatedEmail(
  params: EmailTemplateParams
): Promise<EmailSendResult> {
  const cleanEmail = (params.to_email || '').trim();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return {
      success: false,
      error: 'Correo electrónico de destinatario no válido.',
    };
  }

  const rawMessage = (params.message || '').trim();
  const messageWithUrl = rawMessage.includes('optimuntalent-hn2026.github.io/TalentUp-Academy')
    ? rawMessage
    : `${rawMessage}\n\nIngresa a la plataforma en: ${PLATFORM_URL}`;

  const templateParams: Record<string, string> = {
    to_email: cleanEmail,
    user_name: (params.user_name || '').trim() || 'Usuario',
    subject: (params.subject || '').trim() || 'Notificación de TalentUp Academy by Optimun Talent',
    message: messageWithUrl,
  };

  try {
    await emailjs.send(
      EMAILJS_SERVICE_ID,
      EMAILJS_TEMPLATE_ID,
      templateParams,
      { publicKey: EMAILJS_PUBLIC_KEY }
    );
    return { success: true };
  } catch (err: any) {
    const detail =
      err?.text ||
      err?.message ||
      'No se pudo conectar con el servicio de correo EmailJS.';
    console.error('Error al enviar correo con EmailJS:', err);
    return {
      success: false,
      error: String(detail),
    };
  }
}
