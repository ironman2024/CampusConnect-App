import { google } from 'googleapis';
import Integration from '../models/Integration';
import Event from '../models/Event';

class CalendarService {
  private oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );

  // Get Google Calendar authorization URL
  getGoogleAuthUrl() {
    return this.oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: ['https://www.googleapis.com/auth/calendar']
    });
  }

  // Exchange code for tokens
  async exchangeCodeForTokens(code: string) {
    try {
      const { tokens } = await this.oauth2Client.getToken(code);
      return tokens;
    } catch (error) {
      throw new Error('Failed to exchange code for tokens');
    }
  }

  // Create calendar event
  async createCalendarEvent(userId: string, eventData: any) {
    try {
      const integration = await Integration.findOne({ 
        user: userId, 
        platform: 'google',
        isActive: true 
      });

      if (!integration) {
        throw new Error('Google Calendar not connected');
      }

      this.oauth2Client.setCredentials({
        access_token: integration.accessToken,
        refresh_token: integration.refreshToken
      });

      const calendar = google.calendar({ version: 'v3', auth: this.oauth2Client });

      const event = {
        summary: eventData.title,
        description: eventData.description,
        location: eventData.location,
        start: {
          dateTime: new Date(eventData.date).toISOString(),
          timeZone: 'UTC'
        },
        end: {
          dateTime: new Date(new Date(eventData.date).getTime() + 2 * 60 * 60 * 1000).toISOString(),
          timeZone: 'UTC'
        },
        attendees: eventData.attendees?.map((email: string) => ({ email })) || []
      };

      const response = await calendar.events.insert({
        calendarId: 'primary',
        requestBody: event
      });

      return response.data;
    } catch (error) {
      throw new Error('Failed to create calendar event');
    }
  }

  // Sync platform events to calendar
  async syncEventToCalendar(eventId: string, userId: string) {
    try {
      const event = await Event.findById(eventId);
      if (!event) throw new Error('Event not found');

      const calendarEvent = await this.createCalendarEvent(userId, {
        title: event.title,
        description: event.description,
        location: event.location,
        date: event.date,
        attendees: []
      });

      return calendarEvent;
    } catch (error) {
      throw new Error('Failed to sync event to calendar');
    }
  }

  // Generate ICS file for calendar import
  generateICSFile(eventData: any) {
    const startDate = new Date(eventData.date);
    const endDate = new Date(startDate.getTime() + 2 * 60 * 60 * 1000);

    const formatDate = (date: Date) => {
      return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    };

    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Campus Connect//Event//EN',
      'BEGIN:VEVENT',
      `UID:${eventData._id}@campusconnect.com`,
      `DTSTART:${formatDate(startDate)}`,
      `DTEND:${formatDate(endDate)}`,
      `SUMMARY:${eventData.title}`,
      `DESCRIPTION:${eventData.description}`,
      `LOCATION:${eventData.location}`,
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');

    return icsContent;
  }
}

export default new CalendarService();