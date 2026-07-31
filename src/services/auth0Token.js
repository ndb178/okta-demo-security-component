const axios = require('axios');


function deriveOrigin(tokenEndpoint) {
  const raw = /^https?:\/\//.test(tokenEndpoint) ? tokenEndpoint : `https://${tokenEndpoint}`;
  return new URL(raw).origin;
}

async function getManagementToken({ tokenEndpoint, clientId, clientSecret }) {
  const origin = deriveOrigin(tokenEndpoint);
  const { data } = await axios.post(`${origin}/oauth/token`, {
    grant_type: 'client_credentials',
    client_id: clientId,
    client_secret: clientSecret,
    audience: `${origin}/api/v2/`,
  });
  return { token: data.access_token, origin };
}

module.exports = { getManagementToken, deriveOrigin };