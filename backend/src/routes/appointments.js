const express = require('express');
const Appointment = require('../models/Appointment');
const router = express.Router();

// Get all appointments
router.get('/', async(req, res) => {
    try {
        const appointments = await Appointment.find()
            .populate('patientId', 'firstName lastName email')
            .populate('doctorId', 'specialization department');

        res.json({
            success: true,
            data: appointments,
            count: appointments.length
        });
    } catch (error) {
        console.error('Appointment fetch error:', error);
        res.status(500).json({ success: false, message: 'Server Error' });
    }
});

// Create new appointment
router.post('/', async(req, res) => {
    try {
        const { doctorId, patientId, appointmentDate, timeSlot, consultationFee, symptoms, status } = req.body;

        const appointment = await Appointment.create({
            doctorId,
            patientId,
            appointmentDate,
            timeSlot,
            consultationFee,
            symptoms,
            status: status || 'scheduled'
        });

        res.status(201).json({
            success: true,
            data: appointment,
            message: 'Appointment created successfully'
        });
    } catch (error) {
        console.error('Appointment create error:', error);
        res.status(500).json({ success: false, message: 'Server Error' });
    }
});

module.exports = router;