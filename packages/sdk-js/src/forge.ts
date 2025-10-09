/**
 * Main FORGE SDK class
 */

import axios, { AxiosInstance } from 'axios';
import { EventEmitter } from './events';
import {
  Job,
  Run,
  Project,
  Credential,
  CreateJobRequest,
  CreateCredentialRequest,
  JobOptions,
  EventCallback,
} from './types';

export class Forge {
  private api: AxiosInstance;
  private eventEmitter: EventEmitter;

  constructor(apiKey: string, baseUrl: string = 'http://localhost:8000') {
    this.api = axios.create({
      baseURL: `${baseUrl}/api/v1`,
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    });

    this.eventEmitter = new EventEmitter(baseUrl, apiKey);
  }

  // Job management
  async createJob(request: CreateJobRequest, options?: JobOptions): Promise<Job> {
    const response = await this.api.post('/jobs', request);
    return response.data;
  }

  async getJob(jobId: string): Promise<Job> {
    const response = await this.api.get(`/jobs/${jobId}`);
    return response.data;
  }

  async listJobs(projectId?: string): Promise<Job[]> {
    const params = projectId ? { projectId } : {};
    const response = await this.api.get('/jobs', { params });
    return response.data.jobs || [];
  }

  async cancelJob(jobId: string): Promise<void> {
    await this.api.post(`/jobs/${jobId}/cancel`);
  }

  // Run management
  async getRun(runId: string): Promise<Run> {
    const response = await this.api.get(`/runs/${runId}`);
    return response.data;
  }

  async getJobRuns(jobId: string): Promise<Run[]> {
    const response = await this.api.get(`/runs/job/${jobId}`);
    return response.data;
  }

  async approveRun(runId: string, approvalId: string): Promise<void> {
    await this.api.post(`/runs/${runId}/approve`, { approvalId });
  }

  // Project management
  async createProject(name: string, env: 'DEV' | 'STAGING' | 'PROD' = 'DEV'): Promise<Project> {
    const response = await this.api.post('/projects', { name, env });
    return response.data;
  }

  async getProject(projectId: string): Promise<Project> {
    const response = await this.api.get(`/projects/${projectId}`);
    return response.data;
  }

  async listProjects(): Promise<Project[]> {
    const response = await this.api.get('/projects');
    return response.data;
  }

  // Credential management
  async createCredential(request: CreateCredentialRequest): Promise<Credential> {
    const response = await this.api.post('/credentials', request);
    return response.data;
  }

  async getCredential(credentialId: string): Promise<Credential> {
    const response = await this.api.get(`/credentials/${credentialId}`);
    return response.data;
  }

  async listCredentials(): Promise<Credential[]> {
    const response = await this.api.get('/credentials');
    return response.data;
  }

  async testCredential(credentialId: string): Promise<{ success: boolean; message: string }> {
    const response = await this.api.post('/credentials/test', { credentialId });
    return response.data;
  }

  // Events
  subscribe(eventType: string, callback: EventCallback): void {
    this.eventEmitter.subscribe(eventType, callback);
  }

  unsubscribe(eventType: string, callback: EventCallback): void {
    this.eventEmitter.unsubscribe(eventType, callback);
  }

  // Utility methods
  async health(): Promise<{ status: string; timestamp: string }> {
    const response = await this.api.get('/health');
    return response.data;
  }

  async metrics(): Promise<any> {
    const response = await this.api.get('/health/metrics');
    return response.data;
  }
}
