/**
 * AuthService
 * Handles user authentication state and logic.
 * Currently uses localStorage for mock authentication.
 */
class AuthService {
  static STORAGE_KEY = 'userLoggedIn';
  static USER_DATA_KEY = 'userProfile';

  static isLoggedIn() {
    return localStorage.getItem(this.STORAGE_KEY) === 'true';
  }

  static login(email, password) {
    // Mock login logic
    if (email && password) {
      localStorage.setItem(this.STORAGE_KEY, 'true');
      localStorage.setItem(this.USER_DATA_KEY, JSON.stringify({ email }));
      return true;
    }
    return false;
  }

  static createAccount(name, email, password) {
    // Mock account creation logic
    if (name && email && password) {
      localStorage.setItem(this.STORAGE_KEY, 'true');
      localStorage.setItem(this.USER_DATA_KEY, JSON.stringify({ name, email }));
      return true;
    }
    return false;
  }

  static logout() {
    localStorage.removeItem(this.STORAGE_KEY);
    localStorage.removeItem(this.USER_DATA_KEY);
  }

  static getCurrentUser() {
    try {
      const data = localStorage.getItem(this.USER_DATA_KEY);
      return data ? JSON.parse(data) : null;
    } catch (e) {
      return null;
    }
  }
}

window.AuthService = AuthService;
