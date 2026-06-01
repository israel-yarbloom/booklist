// API client for backend communication
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8001/api/v1';

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: {
    id: number;
    email: string;
    username: string;
    full_name: string;
    profile_picture: string | null;
    is_active: boolean;
    auth_provider: string;
    created_at: string;
  };
}

export interface User {
  id: number;
  email: string;
  username: string;
  full_name: string;
  profile_picture: string | null;
  is_active: boolean;
  auth_provider: string;
  created_at: string;
}

export interface Event {
  id: number;
  artist_id: number;
  customer_name: string;
  event_date: string;
  event_time: string | null;
  event_duration: number | null;
  city: string;
  venue: string | null;
  status: 'pending' | 'confirmed' | 'approved' | 'rejected' | 'cancelled';
  price: string;
  special_requests: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Artist {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  genre: string | null;
  biography: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ArtistCreate {
  name: string;
  phone?: string;
  email?: string;
  genre?: string;
  biography?: string;
}

export interface EventCreate {
  artist_id: number;
  customer_name: string;
  event_date: string;
  event_time?: string;
  event_duration?: number;
  city: string;
  venue?: string;
  price: string;
  special_requests?: string;
  notes?: string;
}

class APIClient {
  private token: string | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('token');
    }
  }

  setToken(token: string) {
    this.token = token;
    if (typeof window !== 'undefined') {
      localStorage.setItem('token', token);
    }
  }

  getToken(): string | null {
    return this.token;
  }

  clearToken() {
    this.token = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token');
    }
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    try {
      const headers = new Headers(options.headers);
      headers.set('Content-Type', 'application/json');

      if (this.token) {
        headers.set('Authorization', `Bearer ${this.token}`);
      }

      const url = `${API_URL}${endpoint}`;
      console.log(`📡 API Request: ${options.method || 'GET'} ${url}`);
      
      const response = await fetch(url, {
        ...options,
        headers,
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        console.error(`❌ API Error: ${response.status}`, error);
        throw new Error(error.detail || `HTTP ${response.status}`);
      }

      if (response.status === 204) {
        return undefined as T;
      }

      const data = await response.json();
      console.log(`✅ API Response: ${response.status}`, data);
      return data;
    } catch (error) {
      console.error('❌ Request failed:', error);
      throw error;
    }
  }

  // Auth endpoints
  async register(
    email: string,
    username: string,
    password: string,
    fullName: string
  ): Promise<AuthResponse> {
    return this.request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        email,
        username,
        password,
        full_name: fullName,
      }),
    });
  }

  async login(email: string, password: string): Promise<AuthResponse> {
    return this.request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  async loginWithGoogle(idToken: string): Promise<AuthResponse> {
    return this.request<AuthResponse>('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ id_token: idToken }),
    });
  }

  async verifyToken(token: string): Promise<User> {
    return this.request<User>(`/auth/verify-token?token=${encodeURIComponent(token)}`, {
      method: 'GET',
    });
  }

  // Artists endpoints
  async getArtists(skip = 0, limit = 10, isActive = true): Promise<Artist[]> {
    return this.request<Artist[]>(
      `/artists?skip=${skip}&limit=${limit}&is_active=${isActive}`
    );
  }

  async getArtist(id: number): Promise<Artist> {
    return this.request<Artist>(`/artists/${id}`);
  }

  async createArtist(data: ArtistCreate): Promise<Artist> {
    return this.request<Artist>('/artists/', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateArtist(id: number, data: Partial<ArtistCreate>): Promise<Artist> {
    return this.request<Artist>(`/artists/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteArtist(id: number): Promise<void> {
    await this.request<void>(`/artists/${id}`, {
      method: 'DELETE',
    });
  }

  // Events endpoints
  async getEvents(
    skip = 0,
    limit = 10,
    filters?: { artist_id?: number; status?: string; event_date?: string }
  ): Promise<Event[]> {
    const params = new URLSearchParams({ skip: String(skip), limit: String(limit) });
    if (filters?.artist_id) params.append('artist_id', String(filters.artist_id));
    if (filters?.status) params.append('status', filters.status);
    if (filters?.event_date) params.append('event_date', filters.event_date);

    return this.request<Event[]>(`/events?${params.toString()}`);
  }

  async getEvent(id: number): Promise<Event> {
    return this.request<Event>(`/events/${id}`);
  }

  async createEvent(data: EventCreate): Promise<Event> {
    return this.request<Event>('/events/', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateEventStatus(
    id: number,
    status: 'confirmed' | 'approved' | 'rejected' | 'cancelled'
  ): Promise<Event> {
    return this.request<Event>(`/events/${id}/status?new_status=${status}`, {
      method: 'PATCH',
    });
  }

  async deleteEvent(id: number): Promise<void> {
    await this.request<void>(`/events/${id}`, {
      method: 'DELETE',
    });
  }

  // Unavailable dates endpoints
  async getUnavailableDates(artistId: number): Promise<any[]> {
    return this.request<any[]>(`/unavailable-dates/artist/${artistId}`);
  }

  async checkAvailability(
    artistId: number,
    date: string
  ): Promise<{ available: boolean }> {
    return this.request<{ available: boolean }>(
      `/unavailable-dates/check/${artistId}/${date}`
    );
  }
}

export const api = new APIClient();
