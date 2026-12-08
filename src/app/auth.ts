const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export type AuthUser = {
  id: string;
  full_name: string;
  email: string;
};

export type PersonalInformation = {
  name: string;
  email: string;
  phone: string;
  location: string;
  degree: string;
  university: string;
  gradDate: string;
  internshipRole: string;
  internshipCompany: string;
  internshipDuration: string;
};

export type CareerPreferences = {
  targetRole: string;
  industry: string;
  location: string;
  expectedSalary: string;
  workArrangement: string;
  openTo: string;
};

export type UserProfile = {
  personal_information: PersonalInformation;
  career_preferences: CareerPreferences;
};

type AuthResponse = {
  access_token: string;
  token_type: string;
  user: AuthUser;
};

export class AuthApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = "AuthApiError";
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, options);
  } catch {
    throw new AuthApiError("Unable to reach the CareerIQ server. Check that the backend is running.", 0);
  }

  if (!response.ok) {
    let message = "Authentication request failed.";
    try {
      const body: { detail?: string | { msg?: string }[] } = await response.json();
      if (typeof body.detail === "string") {
        message = body.detail;
      } else if (Array.isArray(body.detail)) {
        message = body.detail.map((issue) => issue.msg).filter(Boolean).join(". ") || message;
      }
    } catch {
      message = `Authentication request failed (${response.status}).`;
    }
    throw new AuthApiError(message, response.status);
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export async function authenticate(
  mode: "signup" | "login",
  data: { full_name?: string; email: string; password: string },
): Promise<AuthResponse> {
  return request<AuthResponse>(`/api/auth/${mode}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function getCurrentUser(token: string): Promise<AuthUser> {
  return request<AuthUser>("/api/auth/me", {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function getProfile(token: string): Promise<UserProfile> {
  return request<UserProfile>("/api/auth/profile", {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function saveProfile(token: string, profile: UserProfile): Promise<UserProfile> {
  return request<UserProfile>("/api/auth/profile", {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(profile),
  });
}

export async function logout(token: string): Promise<void> {
  await request<void>("/api/auth/logout", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
  });
}
