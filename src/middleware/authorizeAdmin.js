export const authorizeAdmin = (req, res, next) => {
    try {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                error: 'Authentication required'
            });
        }

        // Check if user has admin role
        if (req.user.role !== 'admin' && req.user.role !== 'ADMIN') {
            return res.status(403).json({
                success: false,
                error: 'Access denied. Admin privileges required.'
            });
        }

        next();
    } catch (error) {
        console.error('Authorization error:', error);
        res.status(403).json({
            success: false,
            error: 'Access denied'
        });
    }
};
