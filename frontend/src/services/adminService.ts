import axiosInstance, { extractData } from '../api/axiosInstance';
import {
  VerificationResponse,
  ReviewVerificationRequest,
  PageData,
  VerificationStatus,
  PaginationParams,
} from '../types';

export const adminService = {
  listVerifications: async (
    params?: { status?: VerificationStatus } & PaginationParams
  ): Promise<PageData<VerificationResponse>> => {
    const res = await axiosInstance.get('/admin/verifications', { params });
    return extractData<PageData<VerificationResponse>>(res);
  },

  reviewVerification: async (
    id: string,
    data: ReviewVerificationRequest
  ): Promise<VerificationResponse> => {
    const res = await axiosInstance.patch(`/admin/verifications/${id}/review`, data);
    return extractData<VerificationResponse>(res);
  },
};
