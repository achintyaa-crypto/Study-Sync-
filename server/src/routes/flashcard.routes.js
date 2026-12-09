import express from 'express';
import { getDecks, createDeck, updateCardMastery, deleteDeck } from '../controllers/flashcard.controller.js';
import { protect, optionalAuth } from '../middleware/authMiddleware.js';

const router = express.Router();

router.route('/')
  .get(optionalAuth, getDecks)
  .post(protect, createDeck);

router.put('/:deckId/cards/:cardId', protect, updateCardMastery);
router.delete('/:id', protect, deleteDeck);

export default router;
