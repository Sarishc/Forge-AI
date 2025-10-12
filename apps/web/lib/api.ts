import axios, { AxiosInstance } from 'axios'
import { Job, Run, Approval, Credential, Project, Policy } from './schemas'

const API_URL = process.env.NEXT_PUBLIC_FORGE_API_URL || 'http://localhost:8000'

class ApiClient {
  private client: AxiosInstance

  constructor() {
    this.client = axios.create({
      baseURL: API_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    })

    // Add auth interceptor
    this.client.interceptors.request.use((config) => {
      const token = typeof window !== 'undefined' ? localStorage.getItem('forge_token') : null
      if (token) {
        config.headers.Authorization = `Bearer ${token}`
      }
      return config
    })

    // Add response interceptor for errors
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          if (typeof window !== 'undefined') {
            localStorage.removeItem('forge_token')
            window.location.href = '/login'
          }
        }
        return Promise.reject(error)
      }
    )
  }

  // Auth
  async login(email: string, password: string) {
    const { data } = await this.client.post('/api/auth/login', { email, password })
    if (data.token) {
      localStorage.setItem('forge_token', data.token)
    }
    return data
  }

  async logout() {
    localStorage.removeItem('forge_token')
  }

  // Jobs
  async getJobs(projectId?: string): Promise<Job[]> {
    const { data } = await this.client.get('/api/jobs', {
      params: projectId ? { projectId } : undefined,
    })
    return data.data || data
  }

  async getJob(id: string): Promise<Job> {
    const { data } = await this.client.get(`/api/jobs/${id}`)
    return data.data || data
  }

  async createJob(job: Partial<Job>): Promise<Job> {
    const { data } = await this.client.post('/api/jobs', job)
    return data.data || data
  }

  async updateJob(id: string, updates: Partial<Job>): Promise<Job> {
    const { data } = await this.client.patch(`/api/jobs/${id}`, updates)
    return data.data || data
  }

  async deleteJob(id: string): Promise<void> {
    await this.client.delete(`/api/jobs/${id}`)
  }

  // Runs
  async getRuns(jobId?: string): Promise<Run[]> {
    const { data } = await this.client.get('/api/runs', {
      params: jobId ? { jobId } : undefined,
    })
    return data.data || data
  }

  async getRun(id: string): Promise<Run> {
    const { data } = await this.client.get(`/api/runs/${id}`)
    return data.data || data
  }

  async createRun(jobId: string): Promise<Run> {
    const { data } = await this.client.post('/api/runs', { jobId })
    return data.data || data
  }

  async approveRun(id: string, notes?: string): Promise<Run> {
    const { data } = await this.client.post(`/api/runs/${id}/approve`, { notes })
    return data.data || data
  }

  async rejectRun(id: string, notes?: string): Promise<Run> {
    const { data } = await this.client.post(`/api/runs/${id}/reject`, { notes })
    return data.data || data
  }

  // Approvals
  async getApprovals(): Promise<Approval[]> {
    const { data } = await this.client.get('/api/approvals')
    return data.data || data
  }

  async getApproval(id: string): Promise<Approval> {
    const { data } = await this.client.get(`/api/approvals/${id}`)
    return data.data || data
  }

  async respondToApproval(id: string, status: 'approved' | 'rejected', notes?: string): Promise<Approval> {
    const { data } = await this.client.post(`/api/approvals/${id}/respond`, { status, notes })
    return data.data || data
  }

  // Credentials
  async getCredentials(): Promise<Credential[]> {
    const { data } = await this.client.get('/api/credentials')
    return data.data || data
  }

  async getCredential(id: string): Promise<Credential> {
    const { data } = await this.client.get(`/api/credentials/${id}`)
    return data.data || data
  }

  async createCredential(credential: Partial<Credential>): Promise<Credential> {
    const { data } = await this.client.post('/api/credentials', credential)
    return data.data || data
  }

  async updateCredential(id: string, updates: Partial<Credential>): Promise<Credential> {
    const { data } = await this.client.patch(`/api/credentials/${id}`, updates)
    return data.data || data
  }

  async deleteCredential(id: string): Promise<void> {
    await this.client.delete(`/api/credentials/${id}`)
  }

  async testCredential(id: string): Promise<{ success: boolean; message: string }> {
    const { data } = await this.client.post(`/api/credentials/${id}/test`)
    return data
  }

  // Projects
  async getProjects(): Promise<Project[]> {
    const { data } = await this.client.get('/api/projects')
    return data.data || data
  }

  async getProject(id: string): Promise<Project> {
    const { data } = await this.client.get(`/api/projects/${id}`)
    return data.data || data
  }

  async createProject(project: Partial<Project>): Promise<Project> {
    const { data } = await this.client.post('/api/projects', project)
    return data.data || data
  }

  // Policies
  async getPolicies(): Promise<Policy[]> {
    const { data } = await this.client.get('/api/policies')
    return data.data || data
  }

  async updatePolicy(category: string, updates: Partial<Policy>): Promise<Policy> {
    const { data} = await this.client.patch(`/api/policies/${category}`, updates)
    return data.data || data
  }
}

export const api = new ApiClient()

