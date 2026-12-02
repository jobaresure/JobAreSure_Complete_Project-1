import axiosInstance, { extractData } from '../api/axiosInstance';
import {
  EmployerResponse,
  EmployerListResponse,
  PageData,
  CreateEmployerRequest,
  UpdateEmployerRequest,
  EmployerStatus,
  EmployerRole,
  PaginationParams,
} from '../types';

export const employerService = {
  createEmployer: async (orgId: string, data: CreateEmployerRequest): Promise<EmployerResponse> => {
    const res = await axiosInstance.post(`/organizations/${orgId}/employers`, data);
    return extractData<EmployerResponse>(res);
  },

  getEmployer: async (id: string): Promise<EmployerResponse> => {
    const res = await axiosInstance.get(`/employers/${id}`);
    return extractData<EmployerResponse>(res);
  },

  listEmployers: async (params?: PaginationParams): Promise<PageData<EmployerListResponse>> => {
    const res = await axiosInstance.get('/employers', { params });
    return extractData<PageData<EmployerListResponse>>(res);
  },

  listOrgEmployers: async (
    orgId: string,
    params?: PaginationParams
  ): Promise<PageData<EmployerListResponse>> => {
    const res = await axiosInstance.get(`/organizations/${orgId}/employers`, { params });
    return extractData<PageData<EmployerListResponse>>(res);
  },

  updateEmployer: async (id: string, data: UpdateEmployerRequest): Promise<EmployerResponse> => {
    const res = await axiosInstance.put(`/employers/${id}`, data);
    return extractData<EmployerResponse>(res);
  },

  deleteEmployer: async (id: string): Promise<void> => {
    await axiosInstance.delete(`/employers/${id}`);
  },

  patchStatus: async (id: string, status: EmployerStatus): Promise<EmployerResponse> => {
    const res = await axiosInstance.patch(`/employers/${id}/status`, { status });
    return extractData<EmployerResponse>(res);
  },

  patchRole: async (id: string, role: EmployerRole): Promise<EmployerResponse> => {
    const res = await axiosInstance.patch(`/employers/${id}/role`, { role });
    return extractData<EmployerResponse>(res);
  },

  setPrimary: async (id: string): Promise<EmployerResponse> => {
    const res = await axiosInstance.patch(`/employers/${id}/primary`);
    return extractData<EmployerResponse>(res);
  },

  checkEmail: async (email: string): Promise<boolean> => {
    const res = await axiosInstance.get('/employers/check', { params: { email } });
    return extractData<boolean>(res);
  },

  updateLastLogin: async (id: string): Promise<void> => {
    await axiosInstance.patch(`/employers/${id}/last-login`);
  },
};
