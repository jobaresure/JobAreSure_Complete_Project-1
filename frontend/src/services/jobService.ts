import axiosInstance, { extractData } from '../api/axiosInstance';
import {
  JobResponse,
  JobListResponse,
  PageData,
  CreateJobRequest,
  UpdateJobRequest,
  PatchJobStatusRequest,
  JobSearchCriteria,
  PaginationParams,
} from '../types';

export const jobService = {
  createJob: async (data: CreateJobRequest): Promise<JobResponse> => {
    const res = await axiosInstance.post('/jobs', data);
    return extractData<JobResponse>(res);
  },

  getJob: async (publicId: string): Promise<JobResponse> => {
    const res = await axiosInstance.get(`/jobs/${publicId}`);
    return extractData<JobResponse>(res);
  },

  listJobs: async (params?: PaginationParams): Promise<PageData<JobListResponse>> => {
    const res = await axiosInstance.get('/jobs', { params });
    return extractData<PageData<JobListResponse>>(res);
  },

  updateJob: async (publicId: string, data: UpdateJobRequest): Promise<JobResponse> => {
    const res = await axiosInstance.put(`/jobs/${publicId}`, data);
    return extractData<JobResponse>(res);
  },

  patchJobStatus: async (publicId: string, data: PatchJobStatusRequest): Promise<JobResponse> => {
    const res = await axiosInstance.patch(`/jobs/${publicId}/status`, data);
    return extractData<JobResponse>(res);
  },

  deleteJob: async (publicId: string): Promise<void> => {
    await axiosInstance.delete(`/jobs/${publicId}`);
  },

  searchJobs: async (criteria: JobSearchCriteria): Promise<PageData<JobListResponse>> => {
    const res = await axiosInstance.get('/jobs/search', { params: criteria });
    return extractData<PageData<JobListResponse>>(res);
  },
};
