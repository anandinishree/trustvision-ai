import type { AppPreferences, ResearcherProfile } from '../types/forensics';

export const DEFAULT_RESEARCHER_PROFILE: ResearcherProfile = {
  fullName: '',
  role: 'Digital Media Forensics Investigator',
  institution: '',
  email: '',
  avatarUrl: '/src/assets/images/researcher_avatar_1796973888482.jpg',
};

export const DEFAULT_PREFERENCES: AppPreferences = {
  apiBaseUrl: import.meta.env.PROD ? '' : import.meta.env.VITE_API_BASE_URL || '',
  defaultReportFormat: 'json',
  autoComputeSha256: true,
  reducedMotion: false,
};

export const HERO_LAB_IMAGE_URL = '/src/assets/images/hero_forensics_lab_1796973887114.jpg';
export const CYBER_LOADING_IMAGE_URL = '/src/assets/images/cyber_security_loading_1797560455853.jpg';
export const CYBER_404_IMAGE_URL = '/src/assets/images/cyber_security_404_1797560456372.jpg';
