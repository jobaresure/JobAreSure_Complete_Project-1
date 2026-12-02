import axiosInstance, { extractData } from '../api/axiosInstance';
import { SkillResponse, CreateSkillRequest, PageData } from '../types';

export const skillService = {
  listSkills: async (params?: {
    keyword?: string;
    page?: number;
    size?: number;
  }): Promise<PageData<SkillResponse>> => {
    const res = await axiosInstance.get('/skills', { params });
    return extractData<PageData<SkillResponse>>(res);
  },

  createSkill: async (data: CreateSkillRequest): Promise<SkillResponse> => {
    const res = await axiosInstance.post('/skills', data);
    return extractData<SkillResponse>(res);
  },
};
