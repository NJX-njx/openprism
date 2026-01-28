const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

interface FetchOptions extends RequestInit {
  token?: string;
}

async function fetchAPI<T>(endpoint: string, options: FetchOptions = {}): Promise<T> {
  const { token, ...fetchOptions } = options;

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...fetchOptions,
    headers,
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: 'Request failed' }));
    throw new Error(error.detail || 'Request failed');
  }

  return res.json();
}

// Auth API
export const authAPI = {
  login: (email: string, password: string) =>
    fetchAPI<{ access_token: string }>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (name: string, email: string, password: string) =>
    fetchAPI<{ access_token: string }>('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    }),

  getMe: (token: string) =>
    fetchAPI<{ id: string; email: string; name: string }>('/api/v1/auth/me', { token }),
};

// Projects API
export const projectsAPI = {
  list: (token: string) =>
    fetchAPI<any[]>('/api/v1/projects/', { token }),

  get: (projectId: string, token: string) =>
    fetchAPI<any>(`/api/v1/projects/${projectId}`, { token }),

  create: (name: string, description: string | undefined, token: string) =>
    fetchAPI<any>('/api/v1/projects/', {
      method: 'POST',
      token,
      body: JSON.stringify({ name, description }),
    }),

  update: (projectId: string, data: any, token: string) =>
    fetchAPI<any>(`/api/v1/projects/${projectId}`, {
      method: 'PUT',
      token,
      body: JSON.stringify(data),
    }),

  delete: (projectId: string, token: string) =>
    fetchAPI<void>(`/api/v1/projects/${projectId}`, {
      method: 'DELETE',
      token,
    }),
};

// Files API
export const filesAPI = {
  listByProject: (projectId: string, token: string) =>
    fetchAPI<any[]>(`/api/v1/files/project/${projectId}`, { token }),

  get: (fileId: string, token: string) =>
    fetchAPI<any>(`/api/v1/files/${fileId}`, { token }),

  create: (projectId: string, data: any, token: string) =>
    fetchAPI<any>(`/api/v1/files/project/${projectId}`, {
      method: 'POST',
      token,
      body: JSON.stringify(data),
    }),

  update: (fileId: string, content: string, token: string) =>
    fetchAPI<any>(`/api/v1/files/${fileId}`, {
      method: 'PUT',
      token,
      body: JSON.stringify({ content }),
    }),

  delete: (fileId: string, token: string) =>
    fetchAPI<void>(`/api/v1/files/${fileId}`, {
      method: 'DELETE',
      token,
    }),
};

// Compile API
export const compileAPI = {
  compile: (projectId: string, mainFile: string, token: string) =>
    fetchAPI<{ success: boolean; pdf_url?: string; error?: string; log?: string }>(
      '/api/v1/compile/',
      {
        method: 'POST',
        token,
        body: JSON.stringify({ project_id: projectId, main_file: mainFile }),
      }
    ),
};

// AI API
export const aiAPI = {
  chat: (projectId: string, message: string, context: string | undefined, token: string) =>
    fetchAPI<{ response: string }>('/api/v1/ai/chat', {
      method: 'POST',
      token,
      body: JSON.stringify({ project_id: projectId, message, context }),
    }),

  proofread: (projectId: string, content: string, token: string) =>
    fetchAPI<{ suggestions: any[]; corrected_text?: string }>('/api/v1/ai/proofread', {
      method: 'POST',
      token,
      body: JSON.stringify({ project_id: projectId, content }),
    }),

  imageToLatex: (projectId: string, imageUrl: string, token: string) =>
    fetchAPI<{ latex: string }>('/api/v1/ai/image-to-latex', {
      method: 'POST',
      token,
      body: JSON.stringify({ project_id: projectId, image_url: imageUrl }),
    }),
};
