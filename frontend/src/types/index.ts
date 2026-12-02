// ============================================================
// API RESPONSE ENVELOPE
// ============================================================
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
  totalElements: number | null;
  totalPages: number | null;
}

export interface PageData<T> {
  content: T[];
  pageable: {
    pageNumber: number;
    pageSize: number;
  };
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
  numberOfElements: number;
  sort: { sorted: boolean };
}

// ============================================================
// ENUMS
// ============================================================
export type UserRole = 'JOB_SEEKER' | 'COMPANY' | 'ADMIN';
export type AccountStatus = 'active' | 'inactive' | 'suspended';
export type OtpPurpose = 'PHONE_VERIFICATION' | 'EMAIL_VERIFICATION' | 'LOGIN' | 'PASSWORD_RESET';
export type EmployerRole = 'admin' | 'recruiter' | 'viewer';
export type EmployerStatus = 'pending' | 'active' | 'inactive' | 'suspended';
export type CompanySize = 'SIZE_1_10' | 'SIZE_11_50' | 'SIZE_51_200' | 'SIZE_201_500' | 'SIZE_500_PLUS';
export type JobType = 'full_time' | 'part_time' | 'contract' | 'internship';
export type WorkMode = 'remote' | 'hybrid' | 'onsite';
export type JobStatus = 'draft' | 'active' | 'closed' | 'paused' | 'expired';
export type SeniorityLevel = 'entry' | 'mid' | 'senior' | 'lead' | 'manager';
export type EducationLevel = 'high_school' | 'bachelors' | 'masters' | 'phd';
export type NoticePeriod = 'immediate' | 'days15' | 'days30' | 'days60' | 'days90';
export type ProficiencyLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT';
export type ApplicationStatus =
  | 'applied'
  | 'reviewing'
  | 'shortlisted'
  | 'interview'
  | 'offered'
  | 'rejected'
  | 'withdrawn';
export type DocumentType =
  | 'AADHAAR'
  | 'PAN'
  | 'DRIVING_LICENSE'
  | 'VOTER_ID'
  | 'PASSPORT'
  | 'GST_CERTIFICATE'
  | 'INCORPORATION_CERTIFICATE'
  | 'BUSINESS_PAN'
  | 'UDYAM_CERTIFICATE'
  | 'OTHER';
export type VerificationType = 'IDENTITY' | 'COMPANY';
export type VerificationStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'RESUBMIT_REQUIRED';

// ============================================================
// AUTH
// ============================================================
export interface UserDto {
  id: string;
  email: string;
  phone: string;
  role: UserRole;
  status: AccountStatus;
  emailVerified: boolean;
  phoneVerified: boolean;
  profileId: string | null;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
  user: UserDto;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterJobSeekerRequest {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
}

export interface RegisterCompanyRequest {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  companyName: string;
  companyEmail: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface SendEmailVerificationRequest {
  email: string;
}

export interface VerifyEmailRequest {
  email: string;
  code: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  email: string;
  code: string;
  newPassword: string;
}

// ============================================================
// OTP
// ============================================================
export interface SendOtpRequest {
  phone: string;
  purpose: OtpPurpose;
}

export interface VerifyOtpRequest {
  phone: string;
  code: string;
  purpose: OtpPurpose;
}

// ============================================================
// ORGANIZATIONS
// ============================================================
export interface OrganizationResponse {
  id: string;
  companyName: string;
  companySlug: string;
  emailDomain: string | null;
  companyEmail: string;
  companyPhone: string | null;
  logoUrl: string | null;
  website: string | null;
  industry: string | null;
  companySize: CompanySize | null;
  description: string | null;
  about: string | null;
  headquartersLocation: string | null;
  foundedYear: number | null;
  linkedinUrl: string | null;
  twitterUrl: string | null;
  isVerified: boolean;
  status: AccountStatus;
  activeJobsCount: number;
  employersCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface OrganizationListResponse {
  id: string;
  companyName: string;
  logoUrl: string | null;
  industry: string | null;
  headquartersLocation: string | null;
  isVerified: boolean;
  employersCount: number;
  activeJobsCount: number;
  status: AccountStatus;
  createdAt: string;
}

export interface CreateOrganizationRequest {
  companyName: string;
  companyEmail: string;
  emailDomain?: string;
  website?: string;
  industry?: string;
  headquartersLocation?: string;
  foundedYear?: number;
  description?: string;
  linkedinUrl?: string;
  twitterUrl?: string;
}

export interface UpdateOrganizationRequest {
  companyName?: string;
  companyEmail?: string;
  emailDomain?: string;
  companyPhone?: string;
  website?: string;
  industry?: string;
  companySize?: CompanySize;
  description?: string;
  about?: string;
  headquartersLocation?: string;
  foundedYear?: number;
  linkedinUrl?: string;
  twitterUrl?: string;
  status?: AccountStatus;
}

// ============================================================
// EMPLOYERS
// ============================================================
export interface EmployerResponse {
  id: string;
  userId: string | null;
  organizationId: string;
  organizationName: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string | null;
  profilePicture: string | null;
  jobTitle: string | null;
  department: string | null;
  role: EmployerRole;
  status: EmployerStatus;
  isPrimaryContact: boolean;
  totalJobsPosted: number;
  lastLogin: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface EmployerListResponse {
  id: string;
  fullName: string;
  email: string;
  jobTitle: string | null;
  organizationName: string;
  role: EmployerRole;
  status: EmployerStatus;
  isPrimaryContact: boolean;
  createdAt: string;
}

export interface CreateEmployerRequest {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  jobTitle?: string;
  department?: string;
  role?: EmployerRole;
  profilePicture?: string;
}

export interface UpdateEmployerRequest {
  firstName?: string;
  lastName?: string;
  phone?: string;
  jobTitle?: string;
  department?: string;
  role?: EmployerRole;
  status?: EmployerStatus;
}

// ============================================================
// JOBS
// ============================================================
export interface JobResponse {
  id?: string;
  publicId: string;
  externalJobUrl?: string;
  jobTitle: string;
  organizationPublicId: string;
  organizationName: string;
  postedByPublicId: string;
  postedByName: string;
  jobType: JobType;
  workMode: WorkMode;
  location: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string;
  isSalaryVisible: boolean;
  experienceMin: number | null;
  experienceMax: number | null;
  applicationDeadline: string | null;
  jobDescription: string;
  responsibilities: string | null;
  requirements: string | null;
  preferredQualifications: string | null;
  benefits: string | null;
  applicationInstructions: string | null;
  numberOfOpenings: number;
  department: string | null;
  seniorityLevel: SeniorityLevel | null;
  educationLevel: EducationLevel | null;
  status: JobStatus;
  isFeatured: boolean;
  isUrgent: boolean;
  totalApplications: number;
  viewsCount: number;
  publishedAt: string | null;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface JobListResponse {
  publicId: string;
  jobTitle: string;
  organizationName: string;
  organizationLogoUrl?: string | null;
  location: string | null;
  jobType: JobType;
  workMode: WorkMode;
  salaryMin: number | null;
  salaryMax: number | null;
  isSalaryVisible: boolean;
  experienceMin: number | null;
  experienceMax: number | null;
  status: JobStatus;
  isFeatured: boolean;
  isUrgent: boolean;
  totalApplications: number;
  createdAt: string;
  source_type?: 'RECRUITER' | 'EXTERNAL';
  source_name?: string;
  source_url?: string;
  verification_status?: 'APPROVED' | 'PENDING' | 'REJECTED' | 'REVIEW_NEEDED';
  risk_status?: 'SAFE' | 'LOW_RISK' | 'MEDIUM_RISK' | 'HIGH_RISK';
}


export interface CreateJobRequest {
  jobTitle: string;
  organizationId: string;
  postedBy: string;
  jobType: JobType;
  workMode: WorkMode;
  location?: string;
  jobDescription: string;
  responsibilities?: string;
  requirements?: string;
  preferredQualifications?: string;
  benefits?: string;
  applicationInstructions?: string;
  salaryMin?: number;
  salaryMax?: number;
  salaryCurrency?: string;
  isSalaryVisible?: boolean;
  experienceMin?: number;
  experienceMax?: number;
  applicationDeadline?: string;
  numberOfOpenings?: number;
  department?: string;
  seniorityLevel?: SeniorityLevel;
  educationLevel?: EducationLevel;
  isFeatured?: boolean;
  isUrgent?: boolean;
}

export interface UpdateJobRequest extends Partial<CreateJobRequest> {}

export interface JobSearchCriteria {
  keyword?: string;
  location?: string;
  jobType?: JobType;
  workMode?: WorkMode;
  page?: number;
  size?: number;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
}

export interface PatchJobStatusRequest {
  status: JobStatus;
}

// ============================================================
// JOB SEEKER PROFILE
// ============================================================
export interface WorkExperienceDto {
  id: string;
  jobTitle: string;
  companyName: string;
  location: string | null;
  startDate: string;
  endDate: string | null;
  isCurrent: boolean;
  description: string | null;
}

export interface EducationDto {
  id: string;
  degree: string;
  fieldOfStudy: string;
  institutionName: string;
  location: string | null;
  startDate: string;
  endDate: string | null;
  isCurrent: boolean;
  grade: string | null;
  description: string | null;
}

export interface ApplicantSkillDto {
  id: string;
  skillId: string;
  skillName: string;
  category: string | null;
  proficiency: ProficiencyLevel;
  yearsOfExperience: number | null;
}

export interface JobSeekerProfileResponse {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  profilePicture: string | null;
  headline: string | null;
  bio: string | null;
  currentLocation: string | null;
  totalExperienceYears: number | null;
  currentSalary: number | null;
  expectedSalary: number | null;
  currency: string | null;
  resumeUrl: string | null;
  portfolioUrl: string | null;
  linkedinUrl: string | null;
  githubUrl: string | null;
  noticePeriod: NoticePeriod | null;
  isActivelyLooking: boolean;
  profileCompleted: number;
  identityVerified: boolean;
  status: AccountStatus;
  workExperiences: WorkExperienceDto[];
  educations: EducationDto[];
  skills: ApplicantSkillDto[];
}

export interface UpdateProfileRequest {
  firstName?: string;
  lastName?: string;
  headline?: string;
  bio?: string;
  currentLocation?: string;
  totalExperienceYears?: number;
  currentSalary?: number;
  expectedSalary?: number;
  currency?: string;
  resumeUrl?: string;
  portfolioUrl?: string;
  linkedinUrl?: string;
  githubUrl?: string;
  noticePeriod?: NoticePeriod;
  isActivelyLooking?: boolean;
  profilePicture?: string;
}

export interface AddExperienceRequest {
  jobTitle: string;
  companyName: string;
  location?: string;
  startDate: string;
  endDate?: string;
  isCurrent?: boolean;
  description?: string;
}

export interface AddEducationRequest {
  degree: string;
  fieldOfStudy: string;
  institutionName: string;
  location?: string;
  startDate: string;
  endDate?: string;
  isCurrent?: boolean;
  grade?: string;
  description?: string;
}

export interface AddSkillRequest {
  skillId?: string;
  skillName?: string;
  proficiency: ProficiencyLevel;
  yearsOfExperience?: number;
}

// ============================================================
// COMPANY PROFILE
// ============================================================
export interface EmployerProfileDto {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  profilePicture: string | null;
  jobTitle: string | null;
  department: string | null;
  role: EmployerRole;
  status: EmployerStatus;
  isPrimaryContact: boolean;
}

export interface CompanyProfileResponse extends OrganizationResponse {
  publicId: string;
  currentEmployer: EmployerProfileDto;
}

export interface UpdateCompanyProfileRequest {
  companyName?: string;
  companyPhone?: string;
  website?: string;
  industry?: string;
  companySize?: CompanySize;
  description?: string;
  about?: string;
  headquartersLocation?: string;
  foundedYear?: number;
  linkedinUrl?: string;
  twitterUrl?: string;
}

export interface UpdateEmployerProfileRequest {
  firstName?: string;
  lastName?: string;
  phone?: string;
  jobTitle?: string;
  department?: string;
}

// ============================================================
// SKILLS
// ============================================================
export interface SkillResponse {
  id: string;
  name: string;
  slug: string;
  category: string | null;
}

export interface CreateSkillRequest {
  name: string;
  category?: string;
}

// ============================================================
// VERIFICATION
// ============================================================
export interface SubmitVerificationRequest {
  documentType: DocumentType;
  documentUrl: string;
  documentNumber?: string;
}

export interface VerificationResponse {
  id: string;
  type: VerificationType;
  subjectId: string;
  documentType: DocumentType;
  documentUrl: string;
  documentNumberMasked: string | null;
  status: VerificationStatus;
  reviewNotes: string | null;
  submittedAt: string;
  reviewedAt: string | null;
}

export interface ReviewVerificationRequest {
  decision: VerificationStatus;
  reviewNotes?: string;
}

// ============================================================
// APPLICATIONS
// ============================================================
export interface ApplicationResponse {
  id: string;
  jobId: string;
  jobPublicId?: string;
  jobTitle: string;
  organizationName?: string;
  applicantName: string;
  resumeUrl?: string;
  coverLetter?: string;
  status: ApplicationStatus;
  appliedAt: string;
}

export interface ApplyJobRequest {
  jobId: string;
  resumeUrl?: string;
  coverLetter?: string;
}

export interface UpdateApplicationStatusRequest {
  status: ApplicationStatus;
}

// ============================================================
// PAGINATION PARAMS
// ============================================================
export interface PaginationParams {
  page?: number;
  size?: number;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
}
