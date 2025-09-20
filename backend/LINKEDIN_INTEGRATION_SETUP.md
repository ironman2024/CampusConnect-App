# LinkedIn Integration Setup Guide

## Overview
This guide explains how to set up LinkedIn integration for the Campus Connect platform.

## Prerequisites
1. LinkedIn Developer Account
2. LinkedIn App created in LinkedIn Developer Portal

## Setup Steps

### 1. Create LinkedIn App
1. Go to [LinkedIn Developer Portal](https://developer.linkedin.com/)
2. Sign in with your LinkedIn account
3. Click "Create App"
4. Fill in the required information:
   - App name: "Campus Connect"
   - LinkedIn Page: Your organization's LinkedIn page
   - App logo: Upload your app logo
   - Legal agreement: Accept the terms

### 2. Configure App Settings
1. In your LinkedIn app dashboard, go to "Auth" tab
2. Add redirect URLs:
   - Development: `http://localhost:3000/integrations/linkedin/callback`
   - Production: `https://yourdomain.com/integrations/linkedin/callback`
3. Request the following scopes:
   - `r_liteprofile` (to read basic profile info)
   - `r_emailaddress` (to read email address)

### 3. Get Credentials
1. In the "Auth" tab, copy:
   - Client ID
   - Client Secret

### 4. Update Environment Variables
Add the following to your `.env` file:

```env
LINKEDIN_CLIENT_ID=your_actual_client_id_here
LINKEDIN_CLIENT_SECRET=your_actual_client_secret_here
LINKEDIN_REDIRECT_URI=http://localhost:3000/integrations/linkedin/callback
```

### 5. Test Integration
1. Restart your backend server
2. Navigate to the Integrations page in your frontend
3. Click "Connect LinkedIn"
4. You should be redirected to LinkedIn for authorization

## Troubleshooting

### Common Issues

1. **404 Error on auth-url endpoint**
   - Make sure the backend server is running on port 5002
   - Verify the integrations route is properly mounted
   - Check that environment variables are set

2. **LinkedIn Configuration Error**
   - Verify CLIENT_ID and REDIRECT_URI are set in .env
   - Make sure redirect URI matches exactly in LinkedIn app settings

3. **Authorization Failed**
   - Check that the LinkedIn app is in development mode
   - Verify the scopes are properly requested
   - Ensure the redirect URI is whitelisted

## API Endpoints

- `GET /api/integrations/linkedin/auth-url` - Get LinkedIn authorization URL
- `POST /api/integrations/linkedin/callback` - Handle LinkedIn callback
- `POST /api/integrations/linkedin/sync` - Sync LinkedIn profile data
- `GET /api/integrations/status` - Get integration status

## Security Notes

- Never commit actual LinkedIn credentials to version control
- Use environment variables for all sensitive configuration
- Implement proper token refresh logic for production
- Consider implementing rate limiting for API calls