import axiosInstance, { extractData } from '../api/axiosInstance';
import {
  AuthResponse,
  UserDto,
  LoginRequest,
  RegisterJobSeekerRequest,
  RegisterCompanyRequest,
  RefreshTokenRequest,
  SendEmailVerificationRequest,
  VerifyEmailRequest,
  ForgotPasswordRequest,
  ResetPasswordRequest,
} from '../types';

export const authService = {
  registerJobSeeker: async (data: RegisterJobSeekerRequest): Promise<AuthResponse> => {
    const res = await axiosInstance.post('/auth/register/job-seeker', data);
    return extractData<AuthResponse>(res);
  },

  registerCompany: async (data: RegisterCompanyRequest): Promise<AuthResponse> => {
    const res = await axiosInstance.post('/auth/register/company', data);
    return extractData<AuthResponse>(res);
  },

  login: async (data: LoginRequest): Promise<AuthResponse> => {
    const res = await axiosInstance.post('/auth/login', data);
    return extractData<AuthResponse>(res);
  },

  refresh: async (data: RefreshTokenRequest): Promise<AuthResponse> => {
    const res = await axiosInstance.post('/auth/refresh', data);
    return extractData<AuthResponse>(res);
  },

  getMe: async (): Promise<UserDto> => {
    const res = await axiosInstance.get('/auth/me');
    return extractData<UserDto>(res);
  },

  sendEmailVerification: async (data: SendEmailVerificationRequest): Promise<string> => {
    const res = await axiosInstance.post('/auth/email/send-verification', data);
    return res.data.message;
  },

  verifyEmail: async (data: VerifyEmailRequest): Promise<string> => {
    const res = await axiosInstance.post('/auth/email/verify', data);
    return res.data.message;
  },

  forgotPassword: async (data: ForgotPasswordRequest): Promise<string> => {
    const res = await axiosInstance.post('/auth/password/forgot', data);
    return res.data.message;
  },

  resetPassword: async (data: ResetPasswordRequest): Promise<string> => {
    const res = await axiosInstance.post('/auth/password/reset', data);
    return res.data.message;
  },
};
