// Environment values ek hi jagah se. Baqi code import.meta.env seedha nahi chhoota, sirf yahan se `env` leta hai.
// VITE_API_URL .env mein hota hai (dev mein '/api/v1', Vite proxy usay server tak pohanchata hai).

export const env = {
  // Server ka base path. Agar .env mein na ho to default '/api/v1'.
  API_URL: import.meta.env.VITE_API_URL || '/api/v1',
};
