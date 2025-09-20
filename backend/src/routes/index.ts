import { Express } from 'express';
import authRoutes from './auth';
import onboardingRoutes from './onboarding';
import mentorshipRoutes from './mentorship';
import mentorshipEnhancedRoutes from './mentorshipEnhanced';
import assessmentRoutes from './assessment';
import eventRoutes from './events';
import enhancedEventsRoutes from './enhancedEvents';
import leaderboardRoutes from './leaderboard';
import badgeRoutes from './badges';
import recommendationRoutes from './recommendations';
import alumniRoutes from './alumni';
import communicationRoutes from './communication';
import networkingRoutes from './networking';
import fundraisingRoutes from './fundraising';
import adminRoutes from './admin';
import integrationsRoutes from './integrations';
import mlRoutes from './ml';
import communityRoutes from './community';
import analyticsRoutes from './analytics';
import dashboardRoutes from './dashboard';
import gdprRoutes from './gdpr';
import imagesRoutes from './images';
import institutionRoutes from './institution';
import jobsRoutes from './jobs';
import mentorAvailabilityRoutes from './mentorAvailability';
import mentorReviewsRoutes from './mentorReviews';
import messagesRoutes from './messages';
import notificationsRoutes from './notifications';
import opportunitiesRoutes from './opportunities';
import opportunityApplicationsRoutes from './opportunityApplications';
import postsRoutes from './posts';
import profileRoutes from './profile';
import projectsRoutes from './projects';
import sessionSchedulingRoutes from './sessionScheduling';
import skillsRoutes from './skills';
import systemRoutes from './system';
import teamsRoutes from './teams';
import usersRoutes from './users';
import smartConnectRoutes from './smartConnect';
import alumniAnalyticsRoutes from './alumniAnalytics';
import communicationCenterRoutes from './communicationCenter';
import blogRoutes from './blogRoutes';
import dsaRoutes from './dsaRoutes';
import searchRoutes from './searchRoutes';
import profileAutoFillRoutes from './profileAutoFill';
import alumniManagementRoutes from './alumniManagement';
import eventManagementRoutes from './eventManagement';
import enhancedProfileRoutes from './enhancedProfile';
import alumniDashboardRoutes from './alumniDashboard';
import connectionsRoutes from './connections';
import postSyncRoutes from './postSync';


interface RouteConfig {
  path: string;
  router: any;
  description: string;
  version?: string;
}

// Centralized route configuration
const routeConfigs: RouteConfig[] = [
  // Core Authentication & User Management
  { path: '/auth', router: authRoutes, description: 'Authentication endpoints' },
  { path: '/onboarding', router: onboardingRoutes, description: 'Progressive onboarding system' },
  { path: '/users', router: usersRoutes, description: 'User management' },
  { path: '/profile', router: profileRoutes, description: 'User profiles' },
  
  // Mentorship System
  { path: '/mentorship', router: mentorshipRoutes, description: 'Core mentorship features' },
  { path: '/mentorship/enhanced', router: mentorshipEnhancedRoutes, description: 'Enhanced mentorship features' },
  { path: '/mentor/availability', router: mentorAvailabilityRoutes, description: 'Mentor availability management' },
  { path: '/mentor/reviews', router: mentorReviewsRoutes, description: 'Mentor reviews and ratings' },
  
  // Communication & Messaging
  { path: '/messages', router: messagesRoutes, description: 'Direct messaging system' },
  { path: '/notifications', router: notificationsRoutes, description: 'Notification system' },
  
  // Events & Scheduling
  { path: '/events', router: eventRoutes, description: 'Basic event management' },
  { path: '/events/enhanced', router: enhancedEventsRoutes, description: 'Advanced event features' },
  { path: '/scheduling', router: sessionSchedulingRoutes, description: 'Session scheduling' },
  
  // Alumni & Networking
  { path: '/alumni', router: alumniRoutes, description: 'Alumni management' },
  { path: '/networking', router: networkingRoutes, description: 'Professional networking' },
  { path: '/fundraising', router: fundraisingRoutes, description: 'Fundraising campaigns' },
  
  // Projects & Opportunities
  { path: '/projects', router: projectsRoutes, description: 'Project collaboration' },
  { path: '/opportunities', router: opportunitiesRoutes, description: 'Job/internship opportunities' },
  { path: '/opportunities/applications', router: opportunityApplicationsRoutes, description: 'Opportunity applications' },
  { path: '/jobs', router: jobsRoutes, description: 'Job board' },
  
  // Teams & Collaboration
  { path: '/teams', router: teamsRoutes, description: 'Team formation and management' },
  
  // Content & Social
  { path: '/posts', router: postsRoutes, description: 'Social posts and feeds' },
  { path: '/images', router: imagesRoutes, description: 'Image upload and management' },
  
  // Gamification & Progress
  { path: '/badges', router: badgeRoutes, description: 'Achievement badges' },
  { path: '/leaderboard', router: leaderboardRoutes, description: 'Leaderboards and rankings' },
  { path: '/assessment', router: assessmentRoutes, description: 'Skills assessment' },
  { path: '/skills', router: skillsRoutes, description: 'Skills management' },
  
  // Analytics & Insights
  { path: '/analytics', router: analyticsRoutes, description: 'Analytics and reporting' },
  { path: '/dashboard', router: dashboardRoutes, description: 'Dashboard data' },
  { path: '/recommendations', router: recommendationRoutes, description: 'AI recommendations' },
  
  // Administration
  { path: '/admin', router: adminRoutes, description: 'Administrative functions' },
  { path: '/institution', router: institutionRoutes, description: 'Institution management' },
  { path: '/system', router: systemRoutes, description: 'System utilities' },
  
  // Compliance & Privacy
  { path: '/gdpr', router: gdprRoutes, description: 'GDPR compliance' },
  
  // Integrations
  { path: '/integrations', router: integrationsRoutes, description: 'SIS/CRM/Payment/LinkedIn integrations' },
  
  // Machine Learning & Analytics
  { path: '/ml', router: mlRoutes, description: 'ML-powered matching and predictions' },
  
  // Community Management
  { path: '/community', router: communityRoutes, description: 'Content seeding, moderation, and gamification' },
  
  // Enhanced Alumni Features
  { path: '/smart-connect', router: smartConnectRoutes, description: 'AI-powered networking and unified requests' },
  { path: '/alumni-analytics', router: alumniAnalyticsRoutes, description: 'Alumni map, analytics, and gamification' },
  { path: '/communication-center', router: communicationCenterRoutes, description: 'Unified messaging and broadcast communication' },
  
  // Blog & Discussion Features
  { path: '/blog', router: blogRoutes, description: 'Blog posts and knowledge sharing' },
  { path: '/dsa', router: dsaRoutes, description: 'DSA problems and solutions' },
  { path: '/search', router: searchRoutes, description: 'Universal search across posts and content' },
  
  // Profile Auto-Fill
  { path: '/profile/auto-fill', router: profileAutoFillRoutes, description: 'Resume, LinkedIn, GitHub auto-fill for profiles' },
  
  // Alumni Management
  { path: '/alumni-management', router: alumniManagementRoutes, description: 'Comprehensive alumni management system' },
  
  // Alumni Dashboard (Admin Only)
  { path: '/alumni-dashboard', router: alumniDashboardRoutes, description: 'Admin-only alumni dashboard with CSV upload' },
  
  // Event Management
  { path: '/event-management', router: eventManagementRoutes, description: 'Alumni event management and tracking' },
  
  // Alumni Groups
  { path: '/alumni-groups', router: require('./alumniGroups').default, description: 'Professional alumni networking groups' },
  
  // Enhanced Profile Management
  { path: '/profile/enhanced', router: enhancedProfileRoutes, description: 'Enhanced profile management with auto-sync' },
  
  // Connections
  { path: '/connections', router: connectionsRoutes, description: 'User connections and networking' },
  
  // Post Synchronization
  { path: '/post-sync', router: postSyncRoutes, description: 'Post to profile synchronization management' },
  

];

// Route registration function
export const registerRoutes = (app: Express): void => {
  console.log('🚀 Registering API routes...');
  
  // Health check endpoint
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      version: process.env.APP_VERSION || '1.0.0',
      environment: process.env.NODE_ENV || 'development'
    });
  });

  // API info endpoint
  app.get('/api/info', (req, res) => {
    const routeInfo = routeConfigs.map(config => ({
      path: `/api${config.path}`,
      description: config.description,
      version: config.version || '1.0.0'
    }));
    
    res.json({
      name: 'Mentor Match API',
      version: process.env.APP_VERSION || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      routes: routeInfo,
      totalRoutes: routeConfigs.length
    });
  });

  // Register all routes with /api prefix
  routeConfigs.forEach(({ path, router, description }) => {
    const fullPath = `/api${path}`;
    app.use(fullPath, router);
    console.log(`✅ Registered: ${fullPath} - ${description}`);
  });

  console.log(`🎉 Successfully registered ${routeConfigs.length} route groups`);
};

// Export route configurations for documentation
export { routeConfigs };
export default registerRoutes;