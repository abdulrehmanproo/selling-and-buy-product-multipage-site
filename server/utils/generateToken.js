import jwt from 'jsonwebtoken';

/**
 * Generate JSON Web Token (JWT) signed with user ID and role.
 * 
 * @param {string} id - User MongoDB ObjectId
 * @param {string} role - User role ('user' | 'admin')
 * @returns {string} JWT Token
 */
const generateToken = (id, role = 'user') => {
  const secret = process.env.JWT_SECRET || 'luxemobile_super_secret_jwt_key_2026';
  const expiresIn = process.env.JWT_EXPIRE || '30d';

  return jwt.sign({ id, role }, secret, {
    expiresIn
  });
};

export default generateToken;
