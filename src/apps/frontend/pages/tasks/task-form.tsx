import { FormikErrors } from 'formik';
import React, { useState } from 'react';
import toast from 'react-hot-toast';

import Button from 'frontend/components/button';
import FormControl from 'frontend/components/form-control';
import Input from 'frontend/components/input';
import H2 from 'frontend/components/typography/h2';
import { TaskService } from 'frontend/services';
import { CreateTaskPayload, Task, UpdateTaskPayload } from 'frontend/types';
import { ButtonKind, ButtonType } from 'frontend/types/button';
import { getAccessTokenFromStorage } from 'frontend/utils/storage-util';

interface TaskFormProps {
  task?: Task;
  onSuccess: () => void;
  onCancel: () => void;
}

interface TaskFormValues {
  title: string;
  description: string;
}

const TaskForm: React.FC<TaskFormProps> = ({ task, onSuccess, onCancel }) => {
  const [values, setValues] = useState<TaskFormValues>({
    title: task?.title || '',
    description: task?.description || '',
  });
  const [errors, setErrors] = useState<FormikErrors<TaskFormValues>>({});
  const [isLoading, setIsLoading] = useState(false);

  const validate = (): boolean => {
    const newErrors: FormikErrors<TaskFormValues> = {};

    if (!values.title.trim()) {
      newErrors.title = 'Title is required';
    }

    if (!values.description.trim()) {
      newErrors.description = 'Description is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) {
      return;
    }

    const accessToken = getAccessTokenFromStorage();
    if (!accessToken) {
      toast.error('You must be logged in');
      return;
    }

    setIsLoading(true);

    try {
      const taskService = new TaskService();
      const payload: CreateTaskPayload | UpdateTaskPayload = {
        title: values.title.trim(),
        description: values.description.trim(),
      };

      if (task) {
        // Update existing task
        await taskService.updateTask(accessToken, task.id, payload);
        toast.success('Task updated successfully!');
      } else {
        // Create new task
        await taskService.createTask(accessToken, payload);
        toast.success('Task created successfully!');
      }

      onSuccess();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'An error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    // Clear error for this field when user types
    if (errors[name as keyof TaskFormValues]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  };

  return (
    <div className="rounded-lg bg-white p-6 shadow-lg">
      <H2>{task ? 'Edit Task' : 'Create New Task'}</H2>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <FormControl error={errors.title} label="Title">
          <Input
            autoFocus
            id="title"
            name="title"
            placeholder="Enter task title"
            type="text"
            value={values.title}
            onChange={handleChange}
          />
        </FormControl>

        <FormControl error={errors.description} label="Description">
          <textarea
            id="description"
            name="description"
            placeholder="Enter task description"
            value={values.description}
            onChange={handleChange}
            className="w-full rounded-lg border border-stroke bg-transparent px-5 py-3 text-black outline-none transition focus:border-primary active:border-primary disabled:cursor-default disabled:bg-whiter dark:border-form-strokedark dark:bg-form-input dark:text-white dark:focus:border-primary"
            rows={4}
          />
        </FormControl>

        <div className="flex gap-3">
          <Button type={ButtonType.SUBMIT} isLoading={isLoading}>
            {task ? 'Update Task' : 'Create Task'}
          </Button>
          <Button type={ButtonType.BUTTON} kind={ButtonKind.TERTIARY} onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
};

export default TaskForm;
