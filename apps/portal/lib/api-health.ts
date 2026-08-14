const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://agrivault-api-486y.onrender.com";

let isServerAwake = false;

export async function wakeUpServer(): Promise<boolean> {
  if (isServerAwake) return true;
  
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    
    await fetch(`${API_URL}/health`, { 
      signal: controller.signal,
      cache: 'no-store'
    });
    
    clearTimeout(timeout);
    isServerAwake = true;
    return true;
  } catch (e) {
    return false;
  }
}

export function getApiUrl() {
  return API_URL;
}
