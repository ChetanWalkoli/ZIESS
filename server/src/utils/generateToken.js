const jwt = require('jsonwebtoken');

function generateToken(user) {
  const secret = process.env.JWT_SECRET || 'zeiss_dev_jwt_secret_change_in_production_2026';
  return jwt.sign(
    {
      id: String(user._id),
      email: user.email,
      isAdmin: Boolean(user.isAdmin),
    },
    secret,
    { expiresIn: '7d' }
  );
}

function verifyToken(token) {
  const secret = process.env.JWT_SECRET || 'zeiss_dev_jwt_secret_change_in_production_2026';
  return jwt.verify(token, secret);
}

module.exports = { generateToken, verifyToken };
