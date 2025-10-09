"""
Main FORGE Python SDK class
"""

import asyncio
import json
from typing import Dict, List, Optional, Any, Callable, AsyncGenerator
import requests
import websockets
from pydantic import BaseModel

from .types import Job, Run, Project, Credential, CreateJobRequest, CreateCredentialRequest


class Forge:
    """FORGE AI Data Engineer Python SDK"""
    
    def __init__(self, api_key: str, base_url: str = "http://localhost:8000"):
        self.api_key = api_key
        self.base_url = base_url.rstrip('/')
        self.session = requests.Session()
        self.session.headers.update({
            'Authorization': f'Bearer {api_key}',
            'Content-Type': 'application/json',
        })
    
    def _make_request(self, method: str, endpoint: str, **kwargs) -> requests.Response:
        """Make an HTTP request to the FORGE API"""
        url = f"{self.base_url}/api/v1{endpoint}"
        response = self.session.request(method, url, **kwargs)
        response.raise_for_status()
        return response
    
    # Job management
    def create_job(self, request: CreateJobRequest) -> Job:
        """Create a new job"""
        response = self._make_request('POST', '/jobs', json=request.dict())
        return Job(**response.json())
    
    def get_job(self, job_id: str) -> Job:
        """Get a job by ID"""
        response = self._make_request('GET', f'/jobs/{job_id}')
        return Job(**response.json())
    
    def list_jobs(self, project_id: Optional[str] = None) -> List[Job]:
        """List jobs, optionally filtered by project"""
        params = {'projectId': project_id} if project_id else {}
        response = self._make_request('GET', '/jobs', params=params)
        data = response.json()
        return [Job(**job) for job in data.get('jobs', [])]
    
    def cancel_job(self, job_id: str) -> None:
        """Cancel a job"""
        self._make_request('POST', f'/jobs/{job_id}/cancel')
    
    # Run management
    def get_run(self, run_id: str) -> Run:
        """Get a run by ID"""
        response = self._make_request('GET', f'/runs/{run_id}')
        return Run(**response.json())
    
    def get_job_runs(self, job_id: str) -> List[Run]:
        """Get all runs for a job"""
        response = self._make_request('GET', f'/runs/job/{job_id}')
        return [Run(**run) for run in response.json()]
    
    def approve_run(self, run_id: str, approval_id: str) -> None:
        """Approve a run"""
        self._make_request('POST', f'/runs/{run_id}/approve', json={'approvalId': approval_id})
    
    # Project management
    def create_project(self, name: str, env: str = 'DEV') -> Project:
        """Create a new project"""
        response = self._make_request('POST', '/projects', json={'name': name, 'env': env})
        return Project(**response.json())
    
    def get_project(self, project_id: str) -> Project:
        """Get a project by ID"""
        response = self._make_request('GET', f'/projects/{project_id}')
        return Project(**response.json())
    
    def list_projects(self) -> List[Project]:
        """List all projects"""
        response = self._make_request('GET', '/projects')
        return [Project(**project) for project in response.json()]
    
    # Credential management
    def create_credential(self, request: CreateCredentialRequest) -> Credential:
        """Create a new credential"""
        response = self._make_request('POST', '/credentials', json=request.dict())
        return Credential(**response.json())
    
    def get_credential(self, credential_id: str) -> Credential:
        """Get a credential by ID"""
        response = self._make_request('GET', f'/credentials/{credential_id}')
        return Credential(**response.json())
    
    def list_credentials(self) -> List[Credential]:
        """List all credentials"""
        response = self._make_request('GET', '/credentials')
        return [Credential(**credential) for credential in response.json()]
    
    def test_credential(self, credential_id: str) -> Dict[str, Any]:
        """Test a credential connection"""
        response = self._make_request('POST', '/credentials/test', json={'credentialId': credential_id})
        return response.json()
    
    # Events
    async def events(self) -> AsyncGenerator[Dict[str, Any], None]:
        """Stream events from FORGE"""
        ws_url = self.base_url.replace('http', 'ws') + '/api/v1/events'
        
        async with websockets.connect(
            ws_url,
            extra_headers={'Authorization': f'Bearer {self.api_key}'}
        ) as websocket:
            async for message in websocket:
                yield json.loads(message)
    
    def subscribe(self, event_type: str, callback: Callable[[Dict[str, Any]], None]) -> None:
        """Subscribe to events (blocking)"""
        async def _subscribe():
            async for event in self.events():
                if event.get('type') == event_type:
                    callback(event)
        
        asyncio.run(_subscribe())
    
    # Utility methods
    def health(self) -> Dict[str, Any]:
        """Check API health"""
        response = self._make_request('GET', '/health')
        return response.json()
    
    def metrics(self) -> Dict[str, Any]:
        """Get API metrics"""
        response = self._make_request('GET', '/health/metrics')
        return response.json()
