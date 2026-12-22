import express from 'express';
import { servicesData } from '../data/servicesData.js';

const router = express.Router();

// Get all services
router.get('/', (req, res) => {
    res.json({
        success: true,
        count: servicesData.length,
        data: servicesData
    });
});

// Get single service by ID
router.get('/:id', (req, res) => {
    const service = servicesData.find(s => s.id === req.params.id);

    if (!service) {
        return res.status(404).json({
            success: false,
            error: 'Service not found'
        });
    }

    res.json({
        success: true,
        data: service
    });
});

// Get sub-services for a service
router.get('/:id/sub-services', (req, res) => {
    const service = servicesData.find(s => s.id === req.params.id);

    if (!service) {
        return res.status(404).json({
            success: false,
            error: 'Service not found'
        });
    }

    res.json({
        success: true,
        serviceId: service.id,
        serviceName: service.name,
        count: service.subServices.length,
        data: service.subServices
    });
});

export default router;
