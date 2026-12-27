import { adminApi } from '../api/adminApi';
import { useLoad } from './useLoad';

/** GET /admin/dashboard?year=, for the Overview and Analytics pages. */
export const useDashboard = (year: number | undefined) => useLoad(() => adminApi.dashboard(year), `dashboard|${year ?? ''}`, 'Failed to load dashboard');
