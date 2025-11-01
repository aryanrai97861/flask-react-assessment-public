import APIService from 'frontend/services/api.service';
import {
  AccessToken,
  ApiResponse,
  CreateTaskPayload,
  PaginatedTasksResponse,
  PaginationParams,
  Task,
  UpdateTaskPayload,
} from 'frontend/types';

export default class TaskService extends APIService {
  getTasks = async (
    userAccessToken: AccessToken,
    params?: PaginationParams,
  ): Promise<ApiResponse<PaginatedTasksResponse>> => {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.size) queryParams.append('size', params.size.toString());

    const queryString = queryParams.toString();
    const url = `/accounts/${userAccessToken.accountId}/tasks${queryString ? `?${queryString}` : ''}`;

    return this.apiClient.get(url, {
      headers: {
        Authorization: `Bearer ${userAccessToken.token}`,
      },
    });
  };

  getTask = async (
    userAccessToken: AccessToken,
    taskId: string,
  ): Promise<ApiResponse<Task>> =>
    this.apiClient.get(`/accounts/${userAccessToken.accountId}/tasks/${taskId}`, {
      headers: {
        Authorization: `Bearer ${userAccessToken.token}`,
      },
    });

  createTask = async (
    userAccessToken: AccessToken,
    payload: CreateTaskPayload,
  ): Promise<ApiResponse<Task>> =>
    this.apiClient.post(`/accounts/${userAccessToken.accountId}/tasks`, payload, {
      headers: {
        Authorization: `Bearer ${userAccessToken.token}`,
      },
    });

  updateTask = async (
    userAccessToken: AccessToken,
    taskId: string,
    payload: UpdateTaskPayload,
  ): Promise<ApiResponse<Task>> =>
    this.apiClient.patch(`/accounts/${userAccessToken.accountId}/tasks/${taskId}`, payload, {
      headers: {
        Authorization: `Bearer ${userAccessToken.token}`,
      },
    });

  deleteTask = async (
    userAccessToken: AccessToken,
    taskId: string,
  ): Promise<ApiResponse<void>> =>
    this.apiClient.delete(`/accounts/${userAccessToken.accountId}/tasks/${taskId}`, {
      headers: {
        Authorization: `Bearer ${userAccessToken.token}`,
      },
    });
}
