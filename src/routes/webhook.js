const express = require('express');
const { getManagementToken } = require('../services/auth0Token');
const { hardenSecurityPosture } = require('../services/securityPosture');

const router = express.Router();

router.post('/webhook', async (req, res, next) => {
  try {
    const creds = req.body?.idp?.management_credentials;
    const settings = req.body?.component?.settings;

    if (!creds?.clientId || !creds?.clientSecret || !creds?.tokenEndpoint) {
      return res.status(400).json({ error: 'Missing idp.management_credentials' });
    }

    const { token, origin } = await getManagementToken(creds);
    await hardenSecurityPosture(origin, token, settings);

    console.log(`Security posture applied for demonstration: ${req.body?.demonstration?.name}`);
    res.sendStatus(204);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
