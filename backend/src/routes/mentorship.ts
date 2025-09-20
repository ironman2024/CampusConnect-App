import express from 'express';
import auth from '../middleware/auth';
import {
  createProgram,
  enrollInProgram,
  scheduleSession,
  submitFeedback,
  getMentorshipAnalytics,
  getMyMentorships,
  getMentors,
  getMentorDetails,
  getPendingRequests,
  getAchievements,
  getBadges,
  getLeaderboard,
  getUserRank,
  createMentorshipRequest,
  updateMentorshipRequest,
  getMyMentorshipRequests
} from '../controllers/mentorshipController';

interface AuthRequest extends express.Request {
  user?: {
    id: string;
    _id: string;
    role: string;
  };
}

const router = express.Router();

router.post('/programs', auth, createProgram);
router.post('/programs/:programId/enroll', auth, enrollInProgram);
router.post('/matches/:matchId/sessions', auth, scheduleSession);
router.put('/matches/:matchId/sessions/:sessionId/feedback', auth, submitFeedback);
router.get('/analytics', auth, getMentorshipAnalytics);
router.get('/my-mentorships', auth, getMyMentorships);
router.get('/mentors', auth, getMentors);
router.get('/mentor/:id', auth, getMentorDetails);
router.get('/requests', auth, getPendingRequests);
router.get('/achievements', auth, getAchievements);
router.get('/badges', auth, getBadges);
router.get('/leaderboard', auth, getLeaderboard);
router.get('/rank', auth, getUserRank);

// Mentorship request endpoints
router.post('/request', auth, createMentorshipRequest);
router.get('/my-requests', auth, getMyMentorshipRequests);

router.post('/rate/:mentorId', auth, async (req: AuthRequest, res) => {
  try {
    const { rating } = req.body;
    const newRating = Math.min(5, Math.max(1, rating));
    
    res.json({ 
      success: true, 
      newRating: newRating,
      message: 'Rating submitted successfully' 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error submitting rating', error });
  }
});

router.patch('/requests/:requestId/update', auth, updateMentorshipRequest);

export default router;