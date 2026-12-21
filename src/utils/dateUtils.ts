export type AccessPeriod = '4_DAYS_DEMO' | '1_MONTH' | '3_MONTHS' | '6_MONTHS' | '1_YEAR';

export interface AccessPeriodOption {
  value: AccessPeriod;
  label: string;
  sublabel: string;
  months: number;
  badgeColor: string;
}

export const ACCESS_PERIOD_OPTIONS: AccessPeriodOption[] = [
  {
    value: '4_DAYS_DEMO',
    label: 'Demo 4 Días',
    sublabel: 'Prueba de 4 días (máx. 3 cursos)',
    months: 0.13,
    badgeColor: 'bg-amber-100 text-amber-800 border-amber-300 font-bold',
  },
  {
    value: '1_MONTH',
    label: '1 Mes',
    sublabel: '30 días de vigencia',
    months: 1,
    badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  {
    value: '3_MONTHS',
    label: '3 Meses',
    sublabel: 'Plan Trimestral (90 días)',
    months: 3,
    badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    value: '6_MONTHS',
    label: '6 Meses',
    sublabel: 'Plan Semestral (180 días)',
    months: 6,
    badgeColor: 'bg-purple-50 text-purple-700 border-purple-200',
  },
  {
    value: '1_YEAR',
    label: '1 Año',
    sublabel: 'Plan Anual Completo (365 días)',
    months: 12,
    badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
  },
];

export function calculateExpirationDate(
  startDate: Date | string,
  period: AccessPeriod
): Date {
  const d =
    typeof startDate === 'string'
      ? new Date(startDate + 'T00:00:00')
      : new Date(startDate);

  if (isNaN(d.getTime())) {
    throw new Error('Fecha de inicio inválida');
  }

  const result = new Date(d);

  if (period === '4_DAYS_DEMO') {
    result.setDate(result.getDate() + 4);
    return result;
  }

  const monthsToAdd: Record<AccessPeriod, number> = {
    '4_DAYS_DEMO': 0,
    '1_MONTH': 1,
    '3_MONTHS': 3,
    '6_MONTHS': 6,
    '1_YEAR': 12,
  };

  const months = monthsToAdd[period];

  if (months === undefined) {
    throw new Error('Período de acceso inválido');
  }

  const originalDay = result.getDate();

  result.setDate(1);
  result.setMonth(result.getMonth() + months);

  const lastDayOfTargetMonth = new Date(
    result.getFullYear(),
    result.getMonth() + 1,
    0
  ).getDate();

  result.setDate(
    Math.min(originalDay, lastDayOfTargetMonth)
  );

  return result;
}

export function formatDateToISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDateOffsetISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return formatDateToISO(d);
}

export function formatAccessPeriodLabel(period?: AccessPeriod | string): string {
  switch (period) {
    case '4_DAYS_DEMO':
      return 'Demostración (4 Días)';
    case '1_MONTH':
      return '1 Mes';
    case '3_MONTHS':
      return '3 Meses';
    case '6_MONTHS':
      return '6 Meses';
    case '1_YEAR':
      return '1 Año';
    default:
      return 'Acceso Activo';
  }
}

export function formatSpanishDate(dateStr?: string): string {
  if (!dateStr) return 'Sin fecha límite';
  try {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10);
      const day = parseInt(parts[2], 10);
      const months = [
        'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
        'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
      ];
      return `${day} de ${months[month - 1] || month}, ${year}`;
    }
    const d = new Date(dateStr);
    return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
  } catch {
    return dateStr;
  }
}

export function getAccessRemainingStatus(expiresAt?: string): {
  isExpired: boolean;
  daysRemaining: number;
  label: string;
  badgeClass: string;
  isWithin10Days: boolean;
} {
  if (!expiresAt) {
    return {
      isExpired: false,
      daysRemaining: 999,
      label: 'Acceso Activo',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      isWithin10Days: false,
    };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const expiry = new Date(expiresAt + 'T00:00:00');
  expiry.setHours(0, 0, 0, 0);

  const diffTime = expiry.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  const isWithin10Days = diffDays >= 0 && diffDays <= 10;

  if (diffDays < 0) {
    return {
      isExpired: true,
      daysRemaining: diffDays,
      label: 'Acceso Expirado',
      badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
      isWithin10Days: false,
    };
  } else if (diffDays <= 3) {
    return {
      isExpired: false,
      daysRemaining: diffDays,
      label: diffDays === 0 ? 'Vence Hoy' : `Vence en ${diffDays} día${diffDays === 1 ? '' : 's'}`,
      badgeClass: 'bg-rose-100 text-rose-800 border-rose-300 font-bold animate-pulse',
      isWithin10Days: true,
    };
  } else if (diffDays <= 10) {
    return {
      isExpired: false,
      daysRemaining: diffDays,
      label: `Vence en ${diffDays} días (≤ 10 días)`,
      badgeClass: 'bg-amber-100 text-amber-800 border-amber-300 font-semibold',
      isWithin10Days: true,
    };
  } else {
    return {
      isExpired: false,
      daysRemaining: diffDays,
      label: `Vigente (${diffDays} días)`,
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      isWithin10Days: false,
    };
  }
}
