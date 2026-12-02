import axiosInstance, { extractData } from '../api/axiosInstance';
import {
  ApplicationResponse,
  ApplyJobRequest,
  UpdateApplicationStatusRequest,
  PageData,
  PaginationParams,
} from '../types';

export const applicationService = {
  applyToJob: async (data: ApplyJobRequest): Promise<ApplicationResponse> => {
    const res = await axiosInstance.post('/applications', data);
    return extractData<ApplicationResponse>(res);
  },

  getMyApplications: async (): Promise<ApplicationResponse[]> => {
    const res = await axiosInstance.get('/applications/me');
    return extractData<ApplicationResponse[]>(res);
  },

  withdrawApplication: async (id: string): Promise<ApplicationResponse> => {
    const res = await axiosInstance.patch(`/applications/${id}/withdraw`);
    return extractData<ApplicationResponse>(res);
  },

  getJobApplications: async (
    jobPublicId: string,
    params?: PaginationParams
  ): Promise<PageData<ApplicationResponse>> => {
    const res = await axiosInstance.get(`/applications/job/${jobPublicId}`, { params });
    return extractData<PageData<ApplicationResponse>>(res);
  },

  updateApplicationStatus: async (
    id: string,
    data: UpdateApplicationStatusRequest
  ): Promise<ApplicationResponse> => {
    const res = await axiosInstance.patch(`/applications/${id}/status`, data);
    return extractData<ApplicationResponse>(res);
  },
};
