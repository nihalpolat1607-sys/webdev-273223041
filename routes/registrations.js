const express = require('express');

const { registerForEvent } = require('../services/registrations');

function requireAuth(req, res, next) {
  if (!req.session || !req.session.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  return next();
}

function createRegistrationsRouter({ pool, registerForEventService = registerForEvent } = {}) {
  const router = express.Router();

  router.post('/:eventId/registrations', requireAuth, async (req, res) => {
    const eventId = Number(req.params.eventId);
    if (!Number.isInteger(eventId) || eventId <= 0) {
      return res.status(404).json({ error: 'Event not found' });
    }

    try {
      const registration = await registerForEventService(
        pool,
        eventId,
        req.session.user.id
      );
      return res.status(201).json({ registration });
    } catch (error) {
      if (error.code === 'EVENT_FULL') {
        return res.status(409).json({ error: 'This event is full' });
      }
      if (error.code === 'ALREADY_REGISTERED') {
        return res.status(409).json({ error: 'Already registered for this event' });
      }
      if (error.code === 'EVENT_NOT_FOUND') {
        return res.status(404).json({ error: 'Event not found' });
      }
      return res.status(500).json({ error: 'Database error' });
    }
  });

  return router;
}

module.exports = { createRegistrationsRouter, requireAuth };
