import axiosInstance, { extractData } from '../api/axiosInstance';
import { VerificationResponse, SubmitVerificationRequest } from '../types';

export const verificationService = {
  submitIdentityVerification: async (data: SubmitVerificationRequest): Promise<VerificationResponse> => {
    const res = await axiosInstance.post('/verifications/identity', data);
    return extractData<VerificationResponse>(res);
  },

  submitCompanyVerification: async (data: SubmitVerificationRequest): Promise<VerificationResponse> => {
    const res = await axiosInstance.post('/verifications/company', data);
    return extractData<VerificationResponse>(res);
  },

  getMyVerifications: async (): Promise<VerificationResponse[]> => {
    const res = await axiosInstance.get('/verifications/me');
    return extractData<VerificationResponse[]>(res);
  },
};
