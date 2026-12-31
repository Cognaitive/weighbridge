/// Bridge PC LAN address. On tablet use the PC's IP, e.g. http://192.168.1.50:3100
const String apiBaseUrl = String.fromEnvironment(
  'API_BASE_URL',
  defaultValue: 'http://10.0.2.2:3100',
);