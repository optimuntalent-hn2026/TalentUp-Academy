import { DiplomaDesignConfig, DiplomaTemplateStyle } from '../types';

export const DIPLOMA_STORAGE_KEY = 'optimum_diploma_design_config_v1';

export const DEFAULT_DIPLOMA_DESIGN: DiplomaDesignConfig = {
  templateStyle: 'CLASSIC_PETROLEUM',
  primaryColor: '#133C4E',
  secondaryColor: '#C8933E',
  accentColor: '#0A1823',
  backgroundColor: '#FFFFFF',
  mainTitle: 'CERTIFICADO',
  subtitle: 'DE RECONOCIMIENTO',
  presentedToText: 'Otorgado a',
  completionText: 'Por haber completado satisfactoriamente la capacitación',
  modalityText: 'en la modalidad virtual',
  durationPrefix: 'con duración de',
  fontFamily: 'GREAT_VIBES',
  borderStyle: 'GEOMETRIC_SIDEBAR',
  showRosetteMedal: true,
  showQrCode: false,
  showSignatureCurve: true,
  directorName: 'HECTOR J. SUAZO',
  directorTitle: 'Gerente General',
  instructorTitleLabel: 'Capacitador',
  validityFooterText: 'Documento oficial con validez curricular y código de autenticidad emitido para la República de Honduras.',
  institutionName: 'TalentUp Academy by Optimun Talent',
  customLogoUrl: '',
};

export interface DiplomaPresetTemplate {
  id: DiplomaTemplateStyle;
  name: string;
  description: string;
  config: Partial<DiplomaDesignConfig>;
}

export const DIPLOMA_PRESET_TEMPLATES: DiplomaPresetTemplate[] = [
  {
    id: 'CLASSIC_PETROLEUM',
    name: 'Clásico Institucional (Petróleo & Oro)',
    description: 'Diseño oficial con geometría lateral azul petróleo y medalla rosetón en oro metálico.',
    config: {
      templateStyle: 'CLASSIC_PETROLEUM',
      primaryColor: '#133C4E',
      secondaryColor: '#C8933E',
      accentColor: '#0A1823',
      backgroundColor: '#FFFFFF',
      borderStyle: 'GEOMETRIC_SIDEBAR',
      showRosetteMedal: true,
      fontFamily: 'GREAT_VIBES',
    },
  },
  {
    id: 'ELEGANT_GOLD',
    name: 'Elegante Ejecutivo (Doble Marco Dorado)',
    description: 'Fondo marfil cálido, marco doble dorado simétrico y tipografía caligráfica de distinción.',
    config: {
      templateStyle: 'ELEGANT_GOLD',
      primaryColor: '#8C6226',
      secondaryColor: '#D4AF37',
      accentColor: '#3A2E1C',
      backgroundColor: '#FCFAF6',
      borderStyle: 'DOUBLE_GOLD_BORDER',
      showRosetteMedal: true,
      fontFamily: 'GREAT_VIBES',
    },
  },
  {
    id: 'ROYAL_NAVY',
    name: 'Royal Navy & Platino (Corporativo Premium)',
    description: 'Azul marino de alta dirección con detalles en azul cerúleo y marco formal ornamentado.',
    config: {
      templateStyle: 'ROYAL_NAVY',
      primaryColor: '#0F2537',
      secondaryColor: '#3B82F6',
      accentColor: '#071520',
      backgroundColor: '#FFFFFF',
      borderStyle: 'ORNATE_FRAME',
      showRosetteMedal: true,
      fontFamily: 'PLAYFAIR',
    },
  },
  {
    id: 'EMERALD_PRESTIGE',
    name: 'Esmeralda Prestigio & Oro',
    description: 'Verde bosque corporativo con acentos en oro quemado y tipografía romana institucional.',
    config: {
      templateStyle: 'EMERALD_PRESTIGE',
      primaryColor: '#064E3B',
      secondaryColor: '#D97706',
      accentColor: '#022C22',
      backgroundColor: '#F9FAF8',
      borderStyle: 'DOUBLE_GOLD_BORDER',
      showRosetteMedal: true,
      fontFamily: 'CINZEL',
    },
  },
  {
    id: 'TECH_MINIMAL',
    name: 'Tech Moderno & Minimalista',
    description: 'Líneas limpias contemporáneas, marco minimalista y espacio optimizado con QR digital.',
    config: {
      templateStyle: 'TECH_MINIMAL',
      primaryColor: '#1E293B',
      secondaryColor: '#4F46E5',
      accentColor: '#0F172A',
      backgroundColor: '#FFFFFF',
      borderStyle: 'CLEAN_MINIMAL',
      showRosetteMedal: false,
      showQrCode: true,
      fontFamily: 'MONTSERRAT',
    },
  },
];

export function getDiplomaDesignConfig(): DiplomaDesignConfig {
  if (typeof window === 'undefined') {
    return DEFAULT_DIPLOMA_DESIGN;
  }
  try {
    const raw = localStorage.getItem(DIPLOMA_STORAGE_KEY);
    if (!raw) return DEFAULT_DIPLOMA_DESIGN;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_DIPLOMA_DESIGN,
      ...parsed,
    };
  } catch (err) {
    console.error('Error loading diploma design config from localStorage', err);
    return DEFAULT_DIPLOMA_DESIGN;
  }
}

export function saveDiplomaDesignConfig(config: DiplomaDesignConfig): DiplomaDesignConfig {
  const updated: DiplomaDesignConfig = {
    ...config,
    updatedAt: new Date().toISOString(),
  };
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(DIPLOMA_STORAGE_KEY, JSON.stringify(updated));
      // Dispatch a custom window event so any open viewers refresh immediately
      window.dispatchEvent(new CustomEvent('optimum-diploma-design-updated', { detail: updated }));
    } catch (err) {
      console.error('Error saving diploma design config to localStorage', err);
    }
  }
  return updated;
}

export function resetDiplomaDesignConfig(): DiplomaDesignConfig {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(DIPLOMA_STORAGE_KEY);
      window.dispatchEvent(new CustomEvent('optimum-diploma-design-updated', { detail: DEFAULT_DIPLOMA_DESIGN }));
    } catch (err) {
      console.error('Error resetting diploma design config', err);
    }
  }
  return DEFAULT_DIPLOMA_DESIGN;
}

/**
 * Converts a raw name (which may be ALL CAPS like 'HECTOR J. SUAZO' or 'DANIEL SALAZAR')
 * into elegant signature case (e.g. 'Hector J. Suazo' or 'Daniel Salazar')
 * so that cursive script fonts like 'Photograph Signature' render naturally.
 */
export const formatSignatureName = (name: string): string => {
  if (!name) return '';
  const trimmed = name.trim();
  const hasLower = /[a-z]/.test(trimmed);
  if (hasLower) return trimmed;

  return trimmed
    .split(/\s+/)
    .map(word => {
      if (word.length === 0) return '';
      if (word.length === 1) return word.toUpperCase();
      if (word.includes('.')) {
        return word
          .split('.')
          .map(part => part ? part.charAt(0).toUpperCase() + part.slice(1).toLowerCase() : '')
          .join('.');
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
};

export const splitInstitutionBrandLines = (institutionName?: string): [string, string] => {
  const raw = (institutionName || 'TalentUp Academy by Optimun Talent').trim();
  const byIndex = raw.toLowerCase().indexOf(' by ');
  if (byIndex !== -1) {
    return [raw.slice(0, byIndex).trim(), raw.slice(byIndex + 1).trim()];
  }
  const parts = raw.split(/\s+/);
  if (parts.length <= 1) {
    return [parts[0] || 'TALENTUP ACADEMY', 'BY OPTIMUN TALENT'];
  }
  return [parts[0], parts.slice(1).join(' ')];
};

