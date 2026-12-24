import api from './api';

export async function getAssignedQueuesRequest() {
  const response = await api.get('/staff/queues');
  return response.data;
}

export async function getAssignedQueueDetailsRequest(queueId) {
  const response = await api.get(`/staff/queues/${queueId}`);
  return response.data;
}

export async function callNextTokenRequest(queueId) {
  const response = await api.post(`/staff/queues/${queueId}/call-next`);
  return response.data;
}

export async function serveCurrentTokenRequest(queueId) {
  const response = await api.patch(`/staff/queues/${queueId}/serve-current`);
  return response.data;
}

export async function skipCurrentTokenRequest(queueId) {
  const response = await api.patch(`/staff/queues/${queueId}/skip-current`);
  return response.data;
}

export async function recallCurrentTokenRequest(queueId) {
  const response = await api.post(`/staff/queues/${queueId}/recall-current`);
  return response.data;
}

export async function pauseAssignedQueueRequest(queueId) {
  const response = await api.patch(`/staff/queues/${queueId}/pause`);
  return response.data;
}

export async function resumeAssignedQueueRequest(queueId) {
  const response = await api.patch(`/staff/queues/${queueId}/resume`);
  return response.data;
}
