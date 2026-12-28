import { hasAnswers } from './store.js';

// Whether to tell the visitor where the answers are, and offer an account (decision of 27/11/2026): only someone who has
// answered something has something to lose, and only once: a visitor who closed the message on this device is not told again.
export const shouldOfferAccount = (mode, progress, dismissed) => mode === 'visitor' && !dismissed && Boolean(progress) && hasAnswers(progress);
