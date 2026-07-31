const axios = require('axios');

async function hardenSecurityPosture(origin, token, settings = {}) {
  const api = axios.create({
    baseURL: `${origin}/api/v2`,
    headers: { Authorization: `Bearer ${token}` },
  });

  const { breachedPasswords = true, bruteForce = true, adaptiveMfa = true } = settings;

   if (breachedPasswords) {
    await api.patch('/attack-protection/breached-password-detection', {
      enabled: true,
      shields: ['block'],
      method: 'standard',
       });
  }
   if (bruteForce) {
    await api.patch('/attack-protection/brute-force-protection', { enabled: true });
  }

   if (adaptiveMfa) {
    await api.put('/guardian/factors/otp', { enabled: true });
    await api.put('/guardian/policies', ['confidence-score']);
  }
}

module.exports = { hardenSecurityPosture };
