module.exports = (err, req, res, next) => {
  const upstreamStatus = err.response?.status;
  console.error(JSON.stringify({
    level: 'error',
    msg: 'security posture configuration failed',
    upstreamStatus,
    detail: err.response?.data?.message || err.message,
  }));
  res.status(upstreamStatus ? 502 : 500).json({ error: 'Failed to configure security posture' });
};