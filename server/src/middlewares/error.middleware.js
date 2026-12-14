function errorMiddleware(err, req, res, next) {
  const step = `${req.method} ${req.originalUrl}`;
  console.error(`server error [${step}]: ${err.message}`);
  if (err.name === 'MulterError') {
    return res.status(400).json({ success: false, error: `Upload error: ${err.message}` });
  }
  const status = err.statusCode || err.status || 500;
  res.status(status).json({
    success: false,
    error: err.message || `Unhandled error at ${step}`,
  });
}

module.exports = { errorMiddleware };
