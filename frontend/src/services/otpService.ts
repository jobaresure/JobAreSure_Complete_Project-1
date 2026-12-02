import axiosInstance from '../api/axiosInstance';
import { SendOtpRequest, VerifyOtpRequest } from '../types';

export const otpService = {
  sendOtp: async (data: SendOtpRequest): Promise<string> => {
    const res = await axiosInstance.post('/otp/send', data);
    return res.data.message;
  },

  verifyOtp: async (data: VerifyOtpRequest): Promise<string> => {
    const res = await axiosInstance.post('/otp/verify', data);
    return res.data.message;
  },
};
