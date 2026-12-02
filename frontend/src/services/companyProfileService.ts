import axiosInstance, { extractData } from '../api/axiosInstance';
import {
  CompanyProfileResponse,
  UpdateCompanyProfileRequest,
  EmployerProfileDto,
  UpdateEmployerProfileRequest,
} from '../types';

export const companyProfileService = {
  getCompanyProfile: async (): Promise<CompanyProfileResponse> => {
    const res = await axiosInstance.get('/company/me');
    return extractData<CompanyProfileResponse>(res);
  },

  updateCompanyProfile: async (data: UpdateCompanyProfileRequest): Promise<CompanyProfileResponse> => {
    const res = await axiosInstance.put('/company/me', data);
    return extractData<CompanyProfileResponse>(res);
  },

  getMyEmployer: async (): Promise<EmployerProfileDto> => {
    const res = await axiosInstance.get('/company/me/employer');
    return extractData<EmployerProfileDto>(res);
  },

  updateMyEmployer: async (data: UpdateEmployerProfileRequest): Promise<EmployerProfileDto> => {
    const res = await axiosInstance.put('/company/me/employer', data);
    return extractData<EmployerProfileDto>(res);
  },
};
