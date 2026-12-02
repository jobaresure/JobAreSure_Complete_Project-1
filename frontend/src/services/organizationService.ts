import axiosInstance, { extractData } from '../api/axiosInstance';
import {
  OrganizationResponse,
  OrganizationListResponse,
  PageData,
  CreateOrganizationRequest,
  UpdateOrganizationRequest,
  PaginationParams,
} from '../types';

export const organizationService = {
  createOrg: async (data: CreateOrganizationRequest): Promise<OrganizationResponse> => {
    const res = await axiosInstance.post('/organizations', data);
    return extractData<OrganizationResponse>(res);
  },

  getOrg: async (id: string): Promise<OrganizationResponse> => {
    const res = await axiosInstance.get(`/organizations/${id}`);
    return extractData<OrganizationResponse>(res);
  },

  listOrgs: async (params?: PaginationParams): Promise<PageData<OrganizationListResponse>> => {
    const res = await axiosInstance.get('/organizations', { params });
    return extractData<PageData<OrganizationListResponse>>(res);
  },

  updateOrg: async (id: string, data: UpdateOrganizationRequest): Promise<OrganizationResponse> => {
    const res = await axiosInstance.put(`/organizations/${id}`, data);
    return extractData<OrganizationResponse>(res);
  },

  deleteOrg: async (id: string): Promise<void> => {
    await axiosInstance.delete(`/organizations/${id}`);
  },

  verifyOrg: async (id: string): Promise<OrganizationResponse> => {
    const res = await axiosInstance.patch(`/organizations/${id}/verify`);
    return extractData<OrganizationResponse>(res);
  },

  checkCompanyName: async (companyName: string): Promise<boolean> => {
    const res = await axiosInstance.get('/organizations/check', {
      params: { companyName },
    });
    return extractData<boolean>(res);
  },
};
