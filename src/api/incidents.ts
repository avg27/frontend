import { getBackendSrv } from '@grafana/runtime';
import { lastValueFrom } from 'rxjs';
import pluginJson from '../plugin.json';

export interface Incident {
  id: number;
  environment: string;
  service: string;
  alertName: string;
  status: string;
  startedAt: string;
  alertResolvedAt: string | null;
  alertCount: number;
}

/** plugin.json의 routes를 거쳐 백엔드 GET /incidents를 불러요. */
export async function fetchIncidents(): Promise<Incident[]> {
  const response = await lastValueFrom(
    getBackendSrv().fetch<Incident[]>({
      url: `/api/plugin-proxy/${pluginJson.id}/incidents`,
      showErrorAlert: false,
    })
  );
  return response.data;
}
