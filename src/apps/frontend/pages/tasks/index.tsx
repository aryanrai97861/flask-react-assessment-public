import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';

import Button from 'frontend/components/button';
import Spinner from 'frontend/components/spinner/spinner';
import H2 from 'frontend/components/typography/h2';
import { TaskService } from 'frontend/services';
import { Task } from 'frontend/types';
import { ButtonKind } from 'frontend/types/button';
import { getAccessTokenFromStorage } from 'frontend/utils/storage-util';

import TaskForm from './task-form';

const TaskList: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | undefined>(undefined);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const loadTasks = async () => {
    const accessToken = getAccessTokenFromStorage();
    if (!accessToken) {
      toast.error('You must be logged in');
      return;
    }

    setIsLoading(true);
    try {
      const taskService = new TaskService();
      const response = await taskService.getTasks(accessToken, {
        page: currentPage,
        size: 10,
      });
      setTasks(response.data?.items || []);
      setTotalPages(response.data?.total_pages || 1);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to load tasks');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, [currentPage]);

  const handleCreate = () => {
    setEditingTask(undefined);
    setShowForm(true);
  };

  const handleEdit = (task: Task) => {
    setEditingTask(task);
    setShowForm(true);
  };

  const handleDeleteClick = (task: Task) => {
    setTaskToDelete(task);
    setShowDeleteConfirm(true);
  };

  const handleDeleteConfirm = async () => {
    if (!taskToDelete) return;

    const accessToken = getAccessTokenFromStorage();
    if (!accessToken) {
      toast.error('You must be logged in');
      return;
    }

    setIsDeleting(taskToDelete.id);
    try {
      const taskService = new TaskService();
      await taskService.deleteTask(accessToken, taskToDelete.id);
      toast.success('Task deleted successfully!');
      setShowDeleteConfirm(false);
      setTaskToDelete(null);
      loadTasks();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to delete task');
    } finally {
      setIsDeleting(null);
    }
  };

  const handleFormSuccess = () => {
    setShowForm(false);
    setEditingTask(undefined);
    loadTasks();
  };

  const handleFormCancel = () => {
    setShowForm(false);
    setEditingTask(undefined);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  if (showForm) {
    return (
      <div className="mx-auto max-w-4xl">
        <TaskForm task={editingTask} onSuccess={handleFormSuccess} onCancel={handleFormCancel} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-6 flex items-center justify-between">
        <H2>Tasks</H2>
        <Button onClick={handleCreate}>Create Task</Button>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : tasks.length === 0 ? (
        <div className="rounded-lg bg-white p-12 text-center shadow-lg">
          <p className="mb-4 text-gray-600">No tasks found. Create your first task!</p>
          <Button onClick={handleCreate}>Create Task</Button>
        </div>
      ) : (
        <>
          <div className="overflow-hidden rounded-lg bg-white shadow-lg">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-medium uppercase tracking-wider text-gray-700">
                    Title
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium uppercase tracking-wider text-gray-700">
                    Description
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium uppercase tracking-wider text-gray-700">
                    Status
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-medium uppercase tracking-wider text-gray-700">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {tasks.map((task) => (
                  <tr key={task.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-900">{task.title}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-600">{task.description}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex rounded-full bg-blue-100 px-2 py-1 text-xs font-semibold leading-5 text-blue-800">
                        Active
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <Button kind={ButtonKind.SECONDARY} onClick={() => handleEdit(task)}>
                          Edit
                        </Button>
                        <Button
                          kind={ButtonKind.TERTIARY}
                          onClick={() => handleDeleteClick(task)}
                          isLoading={isDeleting === task.id}
                        >
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-center gap-2">
              <Button
                kind={ButtonKind.SECONDARY}
                disabled={currentPage === 1}
                onClick={() => handlePageChange(currentPage - 1)}
              >
                Previous
              </Button>
              <span className="px-4 py-2 text-sm text-gray-700">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                kind={ButtonKind.SECONDARY}
                disabled={currentPage === totalPages}
                onClick={() => handlePageChange(currentPage + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
            <h3 className="mb-4 text-lg font-semibold text-gray-900">Confirm Delete</h3>
            <p className="mb-6 text-gray-600">
              Are you sure you want to delete the task "{taskToDelete?.title}"? This action cannot
              be undone.
            </p>
            <div className="flex justify-end gap-3">
              <Button
                kind={ButtonKind.SECONDARY}
                onClick={() => {
                  setShowDeleteConfirm(false);
                  setTaskToDelete(null);
                }}
              >
                Cancel
              </Button>
              <Button kind={ButtonKind.TERTIARY} onClick={handleDeleteConfirm}>
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TaskList;
