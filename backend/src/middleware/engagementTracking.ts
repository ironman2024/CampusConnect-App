import AdminAnalyticsService from '../services/AdminAnalyticsService';

// Middleware to track user engagement
export const trackEngagement = (metricType: string) => {
  return async (req: any, res: any, next: any) => {
    try {
      if (req.user && req.user._id) {
        // Track engagement asynchronously to not block the request
        setImmediate(async () => {
          try {
            await AdminAnalyticsService.updateEngagementMetrics(req.user._id, metricType);
          } catch (error) {
            console.error('Error tracking engagement:', error);
          }
        });
      }
      next();
    } catch (error) {
      next();
    }
  };
};

export default trackEngagement;