import api from './api';

export async function getQueuesRequest() {
  const response = await api.get('/queues');
  return response.data;
}

export async function joinQueueRequest(queueId) {
  const response = await api.post(`/queues/${queueId}/join`);
  return response.data;
}

export async function getMyTokensRequest() {
  const response = await api.get('/tokens/my');
  return response.data;
}

export async function cancelTokenRequest(tokenId) {
  const response = await api.patch(`/tokens/${tokenId}/cancel`);
  return response.data;
}
