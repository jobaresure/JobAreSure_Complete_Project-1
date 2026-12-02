import axiosInstance, { extractData } from '../api/axiosInstance';
import {
  JobSeekerProfileResponse,
  UpdateProfileRequest,
  WorkExperienceDto,
  AddExperienceRequest,
  EducationDto,
  AddEducationRequest,
  ApplicantSkillDto,
  AddSkillRequest,
} from '../types';

export const profileService = {
  getMyProfile: async (): Promise<JobSeekerProfileResponse> => {
    const res = await axiosInstance.get('/profile/me');
    return extractData<JobSeekerProfileResponse>(res);
  },

  updateMyProfile: async (data: UpdateProfileRequest): Promise<JobSeekerProfileResponse> => {
    const res = await axiosInstance.put('/profile/me', data);
    return extractData<JobSeekerProfileResponse>(res);
  },

  addExperience: async (data: AddExperienceRequest): Promise<WorkExperienceDto> => {
    const res = await axiosInstance.post('/profile/me/experiences', data);
    return extractData<WorkExperienceDto>(res);
  },

  updateExperience: async (id: string, data: AddExperienceRequest): Promise<WorkExperienceDto> => {
    const res = await axiosInstance.put(`/profile/me/experiences/${id}`, data);
    return extractData<WorkExperienceDto>(res);
  },

  deleteExperience: async (id: string): Promise<void> => {
    await axiosInstance.delete(`/profile/me/experiences/${id}`);
  },

  addEducation: async (data: AddEducationRequest): Promise<EducationDto> => {
    const res = await axiosInstance.post('/profile/me/educations', data);
    return extractData<EducationDto>(res);
  },

  updateEducation: async (id: string, data: AddEducationRequest): Promise<EducationDto> => {
    const res = await axiosInstance.put(`/profile/me/educations/${id}`, data);
    return extractData<EducationDto>(res);
  },

  deleteEducation: async (id: string): Promise<void> => {
    await axiosInstance.delete(`/profile/me/educations/${id}`);
  },

  addSkill: async (data: AddSkillRequest): Promise<ApplicantSkillDto> => {
    const res = await axiosInstance.post('/profile/me/skills', data);
    return extractData<ApplicantSkillDto>(res);
  },

  removeSkill: async (applicantSkillId: string): Promise<void> => {
    await axiosInstance.delete(`/profile/me/skills/${applicantSkillId}`);
  },
};
