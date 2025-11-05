const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  let token;

  // Verificar si el header Authorization existe y empieza con 'Bearer'
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      // Extraer el token
      token = req.headers.authorization.split(' ')[1];

      // Verificar y decodificar el token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Añadir el usuario a la request (sin la contraseña)
      req.user = await User.findById(decoded.id).select('-password');

      if (!req.user) {
        return res.status(401).json({ message: 'User not found in the system' });
      }

      next();
    } catch (error) {
      console.error('Error during authentication:', error);
      return res.status(401).json({ message: 'Unauthorized, invalid token' });
    }
  }

  if (!token) {
    return res.status(401).json({ message: 'Unauthorized, no token' });
  }
};

module.exports = { protect };