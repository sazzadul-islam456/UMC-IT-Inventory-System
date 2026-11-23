
 // AUTHORIZE ROLES MIDDLEWARE - Search: AUTHORIZE ROLES MIDDLEWARE

const authorizeRoles = (...allowedRoles) => {
    return (req, res, next) => {
        try {
            if (!req.user) {
                return res.status(401).json({
                    message: 'Authentication required'
                });
            }

            if (!allowedRoles.includes(req.user.role)) {
                return res.status(403).json({
                    message: 'You do not have permission to access this resource'
                });
            }

            next();

        } catch (error) {
            return res.status(500).json({
                message: 'Role authorization failed',
                error: error.message
            });
        }
    };
};

export default authorizeRoles;
