import api from './api';

export async function getAdminOverviewRequest() {
  const response = await api.get('/admin/overview');
  return response.data;
}

export async function getAdminQueuesRequest() {
  const response = await api.get('/admin/queues');
  return response.data;
}

export async function createQueueRequest(payload) {
  const response = await api.post('/queues', payload);
  return response.data;
}

export async function updateQueueRequest(queueId, payload) {
  const response = await api.patch(`/admin/queues/${queueId}`, payload);
  return response.data;
}

export async function pauseQueueRequest(queueId) {
  const response = await api.patch(`/queues/${queueId}/pause`);
  return response.data;
}

export async function resumeQueueRequest(queueId) {
  const response = await api.patch(`/queues/${queueId}/resume`);
  return response.data;
}

export async function closeQueueRequest(queueId) {
  const response = await api.patch(`/queues/${queueId}/close`);
  return response.data;
}

export async function getStaffDirectoryRequest() {
  const response = await api.get('/admin/staff');
  return response.data;
}

export async function createStaffRequest(payload) {
  const response = await api.post('/admin/staff', payload);
  return response.data;
}

export async function updateStaffRequest(staffId, payload) {
  const response = await api.patch(`/admin/staff/${staffId}`, payload);
  return response.data;
}

export async function getCustomerDirectoryRequest() {
  const response = await api.get('/admin/customers');
  return response.data;
}

export async function updateCustomerRequest(customerId, payload) {
  const response = await api.patch(`/admin/customers/${customerId}`, payload);
  return response.data;
}
