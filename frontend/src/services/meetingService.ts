import { apiClient } from '../api/client';
import { Meeting, MeetingNote, ActionItem } from '../types';

export const meetingService = {
  listMeetings: async (projectId: string): Promise<Meeting[]> => {
    const res = await apiClient.get<Meeting[]>(`/projects/${projectId}/meetings`);
    return res.data;
  },

  createMeeting: async (
    projectId: string,
    data: {
      title: string;
      date: string;
      start_time: string;
      end_time: string;
      location?: string;
      agenda?: string;
    }
  ): Promise<Meeting> => {
    const res = await apiClient.post<Meeting>(`/projects/${projectId}/meetings`, data);
    return res.data;
  },

  addNote: async (meetingId: string, notes: string): Promise<MeetingNote> => {
    const res = await apiClient.post<MeetingNote>(`/meetings/${meetingId}/notes`, null, {
      params: { notes },
    });
    return res.data;
  },

  addActionItem: async (
    meetingId: string,
    description: string,
    assigned_to_id?: string,
    due_date?: string
  ): Promise<ActionItem> => {
    const res = await apiClient.post<ActionItem>(`/meetings/${meetingId}/actions`, null, {
      params: { description, assigned_to_id, due_date },
    });
    return res.data;
  },
};
