'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import axios from 'axios'; // 👈 Added for firing the backend web logout
import { useUserStore } from '~/store/user-metadata-store';
import { api } from '~/trpc/react'; // 👈 for invalidation
import { useToast } from './ToastProvider';

type BackendNotification = {
  type: string;
  message: string;
  complaintId?: string | undefined;
};

// 👈 Typed the payload coming from your architecture document
type SessionRevokedPayload = {
  activeSessionId: string;
};

type SocketContextType = {
  socket: Socket | null;
  notifications: BackendNotification[];
};

const SocketContext = createContext<SocketContextType>({
  socket: null,
  notifications: [],
});

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }: { children: React.ReactNode }) => {
  const { addToast } = useToast();
  const metadata = useUserStore((state) => state.metadata);
  const clearMetadata = useUserStore((state) => state.clearMetadata);
  const user = metadata?.user;
  const [socket, setSocket] = useState<Socket | null>(null);
  const [notifications, setNotifications] = useState<BackendNotification[]>([]);
  const utils = api.useUtils();

  const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL!;

  const playNotificationSound = () => {
    const audio = new Audio('/notification.mp3');
    audio.play().catch((err) => {
      // Ignore playback errors (e.g., user gesture required)
    });
  };

  useEffect(() => {
    if (!metadata) return;

    const s = io(SOCKET_URL, { transports: ['websocket'] });

    s.on('connect', () => {
      if (user?.id) {  // ← guard here
        s.emit('registerUser', user.id);
      }
    });

    // If already connected when user becomes available
    if (s.connected && user?.id) {
      s.emit('registerUser', user.id);
    }

    // 🔴 Global Kill Switch Listener
    s.on('SESSION_REVOKED', async (payload: SessionRevokedPayload) => {

      const { activeSessionId } = payload;
      const mySessionId = localStorage.getItem('clientSessionId');

      // If this device's ID does NOT match the newest active ID, this session is dead.
      if (mySessionId !== activeSessionId) {

        // 1. Purge client session storage
        localStorage.removeItem('clientSessionId');

        // 2. Hit backend logout endpoint to clear httpOnly cookies
        try {
          await fetch('/api/auth/logout', { method: 'POST' });
          clearMetadata();
          // Clear team cookie on logout
          document.cookie = 'selected_team_id=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
          window.location.href = '/signin';
        } catch (e) {
        }

        // reloading the app to ensure all state is cleared and user is redirected to login
        window.location.reload();
      }
    });

    s.on('notification', async (notif: BackendNotification) => {
      const { complaintId } = notif;

      await utils.notifications.getNotifications.invalidate();

      switch (notif.type) {
        case 'COMPLAINT_CREATED':
          addToast(notif.message, 'info', 'New Complaint Created');
          playNotificationSound();
          await utils.dash.getComplainsEmp.invalidate();
          await utils.managerDash.getTeamComplaints.invalidate();

          break;

        case 'COMPLAINT_ASSIGNED':
          addToast(notif.message, 'info', 'Complaint Assigned');
          await utils.workerDash.getWorkerTickets.invalidate();
          await utils.dash.getComplainsEmp.invalidate();
          await utils.managerDash.getTeamComplaints.invalidate();
          if (complaintId) {
            await utils.complaints.getComplainInfo.invalidate({ id: complaintId });
            await utils.complaints.getComplaintLogs.invalidate({ complaintId: complaintId });
          }
          break;

        case 'COMPLAINT_RESOLVED':
          addToast(notif.message, 'info', 'Complaint Resolved');
          await utils.workerDash.getWorkerTickets.invalidate();
          await utils.managerDash.getTeamComplaints.invalidate();
          if (complaintId) {
            await utils.complaints.getComplainInfo.invalidate({ id: complaintId });
            await utils.complaints.getComplaintLogs.invalidate({ complaintId: complaintId });
          }
          break;

        case 'COMPLAINT_CLOSED':
          addToast(notif.message, 'info', 'Complaint Closed');
          await utils.managerDash.getTeamComplaints.invalidate();
          await utils.workerDash.getWorkerTickets.invalidate();

          if (complaintId) {
            await utils.complaints.getComplainInfo.invalidate({ id: complaintId });
            await utils.complaints.getComplaintLogs.invalidate({ complaintId: complaintId });
          }
          break;

        case 'COMPLAINT_REOPENED':
          addToast(notif.message, 'info', 'Complaint Reopened');
          await utils.dash.getComplainsEmp.invalidate();
          await utils.managerDash.getTeamComplaints.invalidate();
          if (complaintId) {
            await utils.complaints.getComplainInfo.invalidate({ id: complaintId });
            await utils.complaints.getComplaintLogs.invalidate({ complaintId: complaintId });
          }
          break;

        case 'COMMENT_ADDED':
          addToast(notif.message, 'info', 'Comment Added');
          if (complaintId) {
            await utils.complaints.getComplainInfo.invalidate({ id: complaintId });
            await utils.complaints.getComplaintLogs.invalidate({ complaintId: complaintId });
          }
          break;

        case 'FEEDBACK_SUBMITTED':
          addToast(notif.message, 'info', 'Feedback Submitted');
          if (complaintId) {
            await utils.complaints.getComplainInfo.invalidate({ id: complaintId });
            await utils.complaints.getComplaintLogs.invalidate({ complaintId: complaintId });
          }
          break;

        case 'COMPLAINT_STATUS_CHANGED':
          addToast(notif.message, 'info', 'Complaint Status Changed');
          await utils.managerDash.getTeamComplaints.invalidate();
          await utils.workerDash.getWorkerTickets.invalidate();
          await utils.dash.getComplainsEmp.invalidate();
          if (complaintId) {
            await utils.complaints.getComplainInfo.invalidate({ id: complaintId });
            await utils.complaints.getComplaintLogs.invalidate({ complaintId: complaintId });
          }
          break;

        case 'WORKER_CHANGED':
          addToast(notif.message, 'info', 'Worker Changed');
          await utils.managerDash.getTeamComplaints.invalidate();
          await utils.workerDash.getWorkerTickets.invalidate();
          await utils.dash.getComplainsEmp.invalidate();
          if (complaintId) {
            await utils.complaints.getComplainInfo.invalidate({ id: complaintId });
            await utils.complaints.getComplaintLogs.invalidate({ complaintId: complaintId });
          }
          break;
        case 'COMPLAINT_FORWARDED':
          addToast(notif.message, 'info', 'Complaint Forwarded');
          await utils.managerDash.getTeamComplaints.invalidate();
          if (complaintId) {
            await utils.complaints.getComplainInfo.invalidate({ id: complaintId });
            await utils.complaints.getComplaintLogs.invalidate({ complaintId: complaintId });
          }
          break;
        case 'COMPLAINT_DELETED':
          addToast(notif.message, 'info', 'Complaint Deleted');
          await utils.managerDash.getTeamComplaints.invalidate();
          await utils.dash.getComplainsEmp.invalidate();
          if (complaintId) {
            await utils.complaints.getComplainInfo.invalidate({ id: complaintId });
            await utils.complaints.getComplaintLogs.invalidate({ complaintId: complaintId });
          }
          break;

        case 'COMPLAINT_ACTIVATED':
          addToast(notif.message, 'info', 'Complaint Activated');
          await utils.managerDash.getTeamComplaints.invalidate();
          await utils.dash.getComplainsEmp.invalidate();
          await utils.dash.getComplainsWorker.invalidate();
          if (complaintId) {
            await utils.complaints.getComplainInfo.invalidate({ id: complaintId });
            await utils.complaints.getComplaintLogs.invalidate({ complaintId: complaintId });
          }
          break;

        case 'COMPLAINT_REJECTED':
          addToast(notif.message, 'info', 'Complaint Rejected');
          await utils.managerDash.getTeamComplaints.invalidate();
          await utils.dash.getComplainsEmp.invalidate();
          if (complaintId) {
            await utils.complaints.getComplainInfo.invalidate({ id: complaintId });
            await utils.complaints.getComplaintLogs.invalidate({ complaintId: complaintId });
          }
          break;

          case 'NEW_COMMENT':
            addToast(notif.message, 'info', 'New Comment Added');
            if (complaintId) {
              await utils.complaints.getComplainInfo.invalidate({ id: complaintId });
              await utils.complaints.getComplaintLogs.invalidate({ complaintId: complaintId });
            }
            break;

        default:
      }

      // Save for UI
      setNotifications(prev => [notif, ...prev]);
    });

    setSocket(s);

    return () => {
      s.off('SESSION_REVOKED'); // 👈 Clean up the kill switch event listener
      s.disconnect();
    };
  }, [metadata, SOCKET_URL]);

  return (
    <SocketContext.Provider value={{ socket, notifications }}>
      {children}
    </SocketContext.Provider>
  );
};