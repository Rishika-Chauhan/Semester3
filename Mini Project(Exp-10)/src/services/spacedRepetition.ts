import { Flashcard } from '../types';

export type ReviewRating = 'hard' | 'good' | 'easy';

/**
 * SuperMemo SM-2 Algorithm Implementation for Spaced Repetition
 * Rating mapping:
 * - 'hard' -> Grade 2 (incorrect or struggled, reset interval)
 * - 'good' -> Grade 4 (correct with hesitation, standard spacing)
 * - 'easy' -> Grade 5 (perfect recall, accelerated interval)
 */
export function calculateNextReview(card: Flashcard, rating: ReviewRating): Partial<Flashcard> {
  let grade = 4;
  if (rating === 'hard') grade = 2;
  if (rating === 'easy') grade = 5;

  let { repetitionNumber, intervalDays, easeFactor } = card;

  // Update Ease Factor (EF' = EF + (0.1 - (5 - grade) * (0.08 + (5 - grade) * 0.02)))
  // EF cannot fall below 1.3
  const newEaseFactor = Math.max(
    1.3,
    easeFactor + (0.1 - (5 - grade) * (0.08 + (5 - grade) * 0.02))
  );

  let newRepetitions = repetitionNumber;
  let newInterval = intervalDays;
  let newState: Flashcard['state'] = card.state;
  let masteryScore = card.masteryScore || 0;

  if (grade < 3) {
    // Hard / Failed
    newRepetitions = 0;
    newInterval = 1; // review tomorrow
    newState = 'learning';
    masteryScore = Math.max(10, masteryScore - 20);
  } else {
    // Successful recall
    if (newRepetitions === 0) {
      newInterval = 1;
    } else if (newRepetitions === 1) {
      newInterval = rating === 'easy' ? 4 : 2;
    } else {
      const multiplier = rating === 'easy' ? newEaseFactor * 1.3 : newEaseFactor;
      newInterval = Math.round(intervalDays * multiplier);
    }
    newRepetitions += 1;

    if (newRepetitions >= 4 || newInterval >= 21) {
      newState = 'mastered';
      masteryScore = Math.min(100, masteryScore + (rating === 'easy' ? 30 : 20));
    } else {
      newState = 'review';
      masteryScore = Math.min(90, masteryScore + (rating === 'easy' ? 20 : 12));
    }
  }

  const nextDate = new Date();
  nextDate.setDate(nextDate.getDate() + newInterval);

  return {
    repetitionNumber: newRepetitions,
    intervalDays: newInterval,
    easeFactor: Number(newEaseFactor.toFixed(2)),
    nextReviewDate: nextDate.toISOString(),
    lastReviewedDate: new Date().toISOString(),
    masteryScore,
    state: newState,
  };
}

export function isCardDue(card: Flashcard): boolean {
  if (!card.nextReviewDate) return true;
  return new Date(card.nextReviewDate) <= new Date();
}

export function getDeckStats(cards: Flashcard[]) {
  const total = cards.length;
  const due = cards.filter(isCardDue).length;
  const mastered = cards.filter(c => c.state === 'mastered').length;
  const learning = cards.filter(c => c.state === 'learning' || c.state === 'new').length;
  const averageMastery = total > 0 
    ? Math.round(cards.reduce((acc, c) => acc + (c.masteryScore || 0), 0) / total) 
    : 0;

  return { total, due, mastered, learning, averageMastery };
}
