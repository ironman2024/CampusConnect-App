import Event from '../models/Event';
import EventFeedback from '../models/EventFeedback';
import EventMedia from '../models/EventMedia';
import RecurringEvent from '../models/RecurringEvent';
import EventAttendance from '../models/EventAttendance';
import Notification from '../models/Notification';

class EnhancedEventService {
  // Submit event feedback
  async submitFeedback(eventId: string, attendeeId: string, feedbackData: any) {
    const feedback = new EventFeedback({
      event: eventId,
      attendee: attendeeId,
      ...feedbackData
    });

    await feedback.save();
    return feedback;
  }

  // Get event feedback summary
  async getFeedbackSummary(eventId: string) {
    const feedbacks = await EventFeedback.find({ event: eventId });
    
    if (feedbacks.length === 0) {
      return { averageRating: 0, totalFeedbacks: 0, categoryAverages: {}, recommendations: 0 };
    }

    const averageRating = feedbacks.reduce((sum, f) => sum + f.rating, 0) / feedbacks.length;
    const recommendations = feedbacks.filter(f => f.wouldRecommend).length;
    
    const categoryAverages = {
      content: feedbacks.reduce((sum, f) => sum + (f.categories?.content || 0), 0) / feedbacks.length,
      organization: feedbacks.reduce((sum, f) => sum + (f.categories?.organization || 0), 0) / feedbacks.length,
      venue: feedbacks.reduce((sum, f) => sum + (f.categories?.venue || 0), 0) / feedbacks.length,
      networking: feedbacks.reduce((sum, f) => sum + (f.categories?.networking || 0), 0) / feedbacks.length
    };

    return {
      averageRating,
      totalFeedbacks: feedbacks.length,
      categoryAverages,
      recommendations,
      recommendationRate: (recommendations / feedbacks.length) * 100
    };
  }

  // Check in attendee
  async checkInAttendee(eventId: string, attendeeId: string) {
    const event = await Event.findById(eventId);
    if (!event) throw new Error('Event not found');

    const registration = event.registrations.find(r => 
      r.leader.toString() === attendeeId || 
      r.members.some(m => m.toString() === attendeeId)
    );

    if (!registration) throw new Error('Attendee not registered');

    registration.attendanceStatus = 'attended';
    registration.checkInTime = new Date();
    await event.save();

    // Update EventAttendance model
    await EventAttendance.findOneAndUpdate(
      { event: eventId, attendee: attendeeId },
      { status: 'attended', attendedAt: new Date() },
      { upsert: true }
    );

    return registration;
  }

  // Upload event media
  async uploadMedia(eventId: string, uploaderId: string, mediaData: any) {
    const media = new EventMedia({
      event: eventId,
      uploader: uploaderId,
      ...mediaData
    });

    await media.save();
    return media;
  }

  // Get event media
  async getEventMedia(eventId: string, approvedOnly = true) {
    const query: any = { event: eventId };
    if (approvedOnly) query.isApproved = true;

    return EventMedia.find(query)
      .populate('uploader', 'name avatar')
      .sort({ createdAt: -1 });
  }

  // Approve media
  async approveMedia(mediaId: string, approverId: string) {
    return EventMedia.findByIdAndUpdate(
      mediaId,
      { isApproved: true, approvedBy: approverId },
      { new: true }
    );
  }

  // Create recurring event
  async createRecurringEvent(recurringData: any, creatorId: string) {
    const recurringEvent = new RecurringEvent({
      ...recurringData,
      createdBy: creatorId
    });

    await recurringEvent.save();
    await this.generateRecurringEvents(recurringEvent._id);
    return recurringEvent;
  }

  // Generate events from recurring pattern
  async generateRecurringEvents(recurringEventId: string) {
    const recurringEvent = await RecurringEvent.findById(recurringEventId);
    if (!recurringEvent) throw new Error('Recurring event not found');

    const events = [];
    const pattern = recurringEvent.recurrencePattern;
    const template = recurringEvent.eventTemplate;
    
    let currentDate = new Date();
    let count = 0;
    const maxOccurrences = pattern.occurrences || 52; // Default to 1 year

    while (count < maxOccurrences) {
      if (pattern.endDate && currentDate > pattern.endDate) break;

      const eventDate = this.calculateNextDate(currentDate, pattern, count);
      
      const event = new Event({
        title: recurringEvent.title,
        description: recurringEvent.description,
        organizer: recurringEvent.createdBy,
        date: eventDate,
        location: template.location,
        type: template.category,
        capacity: template.maxAttendees || 100,
        recurringEventId: recurringEvent._id,
        feedbackEnabled: true,
        mediaEnabled: true
      });

      await event.save();
      events.push(event._id);
      count++;
    }

    recurringEvent.generatedEvents = events;
    await recurringEvent.save();

    return events;
  }

  // Calculate next occurrence date
  private calculateNextDate(baseDate: Date, pattern: any, occurrence: number): Date {
    const date = new Date(baseDate);
    
    switch (pattern.type) {
      case 'daily':
        date.setDate(date.getDate() + (pattern.interval * occurrence));
        break;
      case 'weekly':
        date.setDate(date.getDate() + (7 * pattern.interval * occurrence));
        break;
      case 'monthly':
        date.setMonth(date.getMonth() + (pattern.interval * occurrence));
        if (pattern.dayOfMonth) {
          date.setDate(pattern.dayOfMonth);
        }
        break;
      case 'yearly':
        date.setFullYear(date.getFullYear() + (pattern.interval * occurrence));
        break;
    }

    return date;
  }

  // Get attendance statistics
  async getAttendanceStats(eventId: string) {
    const event = await Event.findById(eventId);
    if (!event) throw new Error('Event not found');

    const totalRegistrations = event.registrations.length;
    const attended = event.registrations.filter(r => r.attendanceStatus === 'attended').length;
    const noShows = event.registrations.filter(r => r.attendanceStatus === 'no_show').length;

    return {
      totalRegistrations,
      attended,
      noShows,
      attendanceRate: totalRegistrations > 0 ? (attended / totalRegistrations) * 100 : 0
    };
  }

  // Send feedback reminder
  async sendFeedbackReminder(eventId: string) {
    const event = await Event.findById(eventId);
    if (!event || !event.feedbackEnabled) return;

    const attendees = event.registrations
      .filter(r => r.attendanceStatus === 'attended')
      .map(r => r.leader);

    const notifications = attendees.map(attendeeId => ({
      recipient: attendeeId,
      type: 'general' as const,
      title: 'Event Feedback Request',
      message: `Please share your feedback for "${event.title}"`
    }));

    await Notification.insertMany(notifications);
  }
}

export default new EnhancedEventService();