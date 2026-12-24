const express = require('express');

const { registerForEvent, listEventRegistrations } = require('../services/registrations');

function requireAuth(req, res, next) {
  if (!req.session || !req.session.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  return next();
}

function requireRegistrationRole(req, res, next) {
  if (!['member', 'organizer'].includes(req.session.user.role)) {
    return res.status(403).json({ error: 'Forbidden' });
  }
  return next();
}

function requireOrganizer(req, res, next) {
  if (req.session.user.role !== 'organizer') {
    return res.status(403).json({ error: 'Organizer role required' });
  }
  return next();
}

function createRegistrationsRouter({
  pool,
  registerForEventService = registerForEvent,
  listEventRegistrationsService = listEventRegistrations,
} = {}) {
  const router = express.Router();

  router.get('/:eventId/registrations', requireAuth, requireOrganizer, async (req, res) => {
    const eventId = Number(req.params.eventId);
    if (!Number.isInteger(eventId) || eventId <= 0) {
      return res.status(404).json({ error: 'Event not found' });
    }

    try {
      const registrations = await listEventRegistrationsService(pool, eventId);
      return res.status(200).json({ registrations });
    } catch (_error) {
      return res.status(500).json({ error: 'Database error' });
    }
  });

  router.post('/:eventId/registrations', requireAuth, requireRegistrationRole, async (req, res) => {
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
