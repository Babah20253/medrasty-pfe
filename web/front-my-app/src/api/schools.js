import { apiGet } from '../utils/api';

export function getStatistics() {
  return apiGet('/api/schools/statistics/');
}
