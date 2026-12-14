import { Router } from 'express';
import {
  calculateSimpleInterest,
  calculateInterestByDates,
  solveFocalDateEquivalence,
  verifyPropositions,
  convertSimpleRate,
  convertTime,
} from '../services/simpleInterest.js';
import { BOOK_EXERCISES } from '../data/bookExercises.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'interes-simple-api',
    topic: 'Interés Simple (Unidad 2 - M. Sc. Emir Vargas, UMSS)',
  });
});

router.get('/presets', (_req, res) => {
  res.json({ exercises: BOOK_EXERCISES });
});

router.post('/calculate', (req, res, next) => {
  try {
    const result = calculateSimpleInterest(req.body ?? {});
    res.json(result);
  } catch (err) {
    err.statusCode = 400;
    next(err);
  }
});

router.post('/convert', (req, res, next) => {
  try {
    const { ratePercent, fromUnit, toUnit, timeValue, daysPerYear = 360 } = req.body ?? {};
    const response = {};
    if (typeof ratePercent === 'number' && Number.isFinite(ratePercent)) {
      response.convertedRatePercent = Number(
        (convertSimpleRate(ratePercent / 100, fromUnit, toUnit, daysPerYear) * 100).toFixed(6)
      );
    }
    if (typeof timeValue === 'number' && Number.isFinite(timeValue)) {
      response.convertedTimeValue = Number(
        convertTime(timeValue, fromUnit, toUnit, daysPerYear).toFixed(6)
      );
    }
    res.json({ fromUnit, toUnit, daysPerYear, ...response });
  } catch (err) {
    err.statusCode = 400;
    next(err);
  }
});

router.post('/dates-interest', (req, res, next) => {
  try {
    const result = calculateInterestByDates(req.body ?? {});
    res.json(result);
  } catch (err) {
    err.statusCode = 400;
    next(err);
  }
});

router.post('/focal-date', (req, res, next) => {
  try {
    const result = solveFocalDateEquivalence(req.body ?? {});
    res.json(result);
  } catch (err) {
    err.statusCode = 400;
    next(err);
  }
});

router.post('/verify-equivalence', (req, res, next) => {
  try {
    const result = verifyPropositions(req.body ?? {});
    res.json(result);
  } catch (err) {
    err.statusCode = 400;
    next(err);
  }
});

export default router;
